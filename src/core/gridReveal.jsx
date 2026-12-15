// All tiles share two scene samples. No footage copies per tile.
function gridSurface(sequence,name) {
    var layer = sequence.layers.addShape();
    layer.name = name;
    layer.startTime = 0;
    layer.inPoint = 0;
    layer.outPoint = sequence.duration;
    bcMotionProperty(layer,"ADBE Anchor Point").setValue([0,0]);
    bcMotionProperty(layer,"ADBE Position").setValue([0,0]);
    return layer;
}

function gridRectangle(layer,x,y,w,h,color) {
    var group = layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var contents = group.property("ADBE Vectors Group");
    var rect = contents.addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").setValue([w,h]);
    rect.property("ADBE Vector Rect Position").setValue([x+w/2,y+h/2]);
    var fill = contents.addProperty("ADBE Vector Graphic - Fill");
    fill.property("ADBE Vector Fill Color").setValue(color);
    return fill.property("ADBE Vector Fill Opacity");
}

function buildGridReveal(c,overlay,seq,scene,o,cut) {
    var w=seq.width, h=seq.height, f=seq.frameDuration, frames=Math.round(seq.duration/f);
    var layout=GoatFXTransitionData.gridLayout(w,h,c.pixelAspect,o.density,o.style);
    var i, cell, x, y, right, bottom, start, mask, shape, opacity, lines;
    var black=[0.02,0.025,0.035,1], thickness=Math.max(1,Math.round(Math.min(w,h)/540));
    // Hold the opposite shot at the original edit while CUT moves the reveal midpoint.
    filmImage(seq,scene,filmSourceClock(c,overlay,"Math.min(sampleTime,"+Math.max(0,cut-f)+")"),"Grid / Outgoing");
    var incoming=filmImage(seq,scene,filmSourceClock(c,overlay,"Math.max(sampleTime,"+cut+")"),"Grid / Incoming");
    var flashes=o.amount ? gridSurface(seq,"Grid / Flashes") : null;
    for (i=0; i<layout.cells.length; i++) {
        cell=layout.cells[i];
        x=Math.round(w*cell.x/layout.cols); right=Math.round(w*(cell.x+1)/layout.cols);
        y=Math.round(h*cell.y/layout.rows); bottom=Math.round(h*(cell.y+1)/layout.rows);
        start=(1+Math.round(cell.phase*(frames-3)))*f;
        mask=incoming.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        mask.name="Tile "+(cell.id+1);
        mask.maskMode=MaskMode.ADD;
        shape=new Shape();
        shape.vertices=[[x,y],[right,y],[right,bottom],[x,bottom]];
        shape.closed=true;
        shape.inTangents=[[0,0],[0,0],[0,0],[0,0]];
        shape.outTangents=shape.inTangents;
        mask.property("ADBE Mask Shape").setValue(shape);
        opacity=mask.property("ADBE Mask Opacity");
        filmHold(opacity,0,0);
        filmHold(opacity,start,100);
        if (flashes) {
            opacity=gridRectangle(flashes,x,y,right-x,bottom-y,[1,1,1,1]);
            filmHold(opacity,0,0);
            opacity.setValueAtTime(start,o.amount);
            opacity.setValueAtTime(Math.min(seq.duration-f,start+Math.max(1,Math.round(frames/10))*f),0);
        }
    }
    if (o.lines) {
        lines=gridSurface(seq,"Grid / Lines");
        for (i=1; i<layout.cols; i++) {
            gridRectangle(lines,Math.round(w*i/layout.cols)-thickness/2,0,thickness,h,black);
        }
        for (i=1; i<layout.rows; i++) {
            gridRectangle(lines,0,Math.round(h*i/layout.rows)-thickness/2,w,thickness,black);
        }
        opacity=bcMotionProperty(lines,"ADBE Opacity");
        opacity.setValueAtTime(0,0);
        opacity.setValueAtTime(f,52);
        opacity.setValueAtTime(seq.duration-2*f,52);
        opacity.setValueAtTime(seq.duration-f,0);
    }
}

// Layer effect: the matte follows the source transform, including text and shape offsets.
function gridFadeTile(prop, start, length, phase, softness, outgoing, frame) {
    var fade = Math.max(frame,Math.min(length,length*softness/100));
    var at = start + phase*(length-fade);
    prop.setValueAtTime(at,outgoing ? 100 : 0);
    prop.setValueAtTime(at+fade,outgoing ? 0 : 100);
}

function applyGridEffect(raw) {
    return runAction("Apply Grid Reveal",function () {
        var comp=getActiveComp(), layers=getSelectedLayers(comp), frame=comp.frameDuration;
        var o=GoatFXTransitionData.sequenceSettings({id:"gridReveal",amount:0}, {density:Number(raw.density),style:raw.style});
        var frames=Number(raw.frames), softness=Number(raw.softness);
        var both=raw.mode==="Show + Hide", hide=raw.mode==="Hide";
        if (!both && !hide && raw.mode!=="Show") { throw new Error("Choose Show, Hide or Show + Hide."); }
        if (!isFinite(frames) || frames!==Math.floor(frames) || frames<2 || frames>600 ||
                !isFinite(softness) || softness<0 || softness>100 || raw.softness==="") {
            throw new Error("Use 2–600 frames and 0–100% softness.");
        }
        var i,j,src,first,last,length,r,layout,cell,matte,origin,tr,opacity,x,y,w,h,phase;
        var created=[],linked=[],skipped=0;
        try {
            for (i=0;i<layers.length;i++) {
                src=layers[i];
                if (!src.hasVideo || !src.enabled || src.nullLayer || src.adjustmentLayer || src.hasTrackMatte || src.isTrackMatte) {
                    skipped++; continue;
                }
                if (!src.setTrackMatte) { throw new Error("Grid Reveal needs After Effects 23 or newer."); }
                first=Math.max(0,src.inPoint);
                last=Math.min(comp.duration,src.outPoint);
                if (raw.playhead) {
                    if (comp.time<first || comp.time>=last) { skipped++; continue; }
                    first=comp.time;
                }
                // The final key must land on a visible frame, before the exclusive out-point.
                last-=frame;
                if (last-first < (both ? 2 : 1)*frame-0.000001) { skipped++; continue; }
                length=Math.min((frames-1)*frame,(last-first)/(both ? 2 : 1));
                if (hide && !raw.playhead) { first=last-length; }
                r=bcMotionBounds(src,first);
                layout=GoatFXTransitionData.gridLayout(Math.ceil(r.width),Math.ceil(r.height),
                    (src.source && src.source.pixelAspect) || comp.pixelAspect,o.density,o.style);
                matte=comp.layers.addShape();
                created.push(matte);
                matte.name="Grid Reveal / "+o.style+" · "+src.name;
                matte.moveBefore(src);
                matte.threeDLayer=src.threeDLayer;
                matte.setParentWithJump(src);
                origin=src.threeDLayer ? [0,0,0] : [0,0];
                tr=matte.property("ADBE Transform Group");
                tr.property("ADBE Anchor Point").setValue(origin);
                tr.property("ADBE Position").setValue(origin);
                matte.startTime=src.inPoint;
                matte.inPoint=src.inPoint;
                matte.outPoint=src.outPoint;
                w=r.width/layout.cols; h=r.height/layout.rows;
                for (j=0;j<layout.cells.length;j++) {
                    cell=layout.cells[j];
                    phase=raw.reverse ? 1-cell.phase : cell.phase;
                    x=r.left+cell.x*w; y=r.top+cell.y*h;
                    // Overlap by one source pixel so anti-aliasing cannot leave a visible seam.
                    opacity=gridRectangle(matte,x-0.5,y-0.5,w+1,h+1,[1,1,1,1]);
                    gridFadeTile(opacity,first,length,phase,softness,hide,frame);
                    if (both) { gridFadeTile(opacity,last-length,length,1-phase,softness,true,frame); }
                }
                src.setTrackMatte(matte,TrackMatteType.ALPHA);
                linked.push(src);
                matte.enabled=false;
                matte.selected=false;
            }
            if (!linked.length) { throw new Error("Select visible layers with enough frames and no existing track matte. Pre-compose matted layers first."); }
            for (i=0;i<linked.length;i++) { linked[i].selected=true; }
        } catch (error) {
            for (i=linked.length-1;i>=0;i--) { try { linked[i].removeTrackMatte(); } catch (unlinkError) {} }
            for (i=created.length-1;i>=0;i--) { try { created[i].remove(); } catch (removeError) {} }
            throw error;
        }
        return {message:"Grid Reveal applied to "+linked.length+" layer(s)."+(skipped ? " Skipped "+skipped+" incompatible layer(s)." : "")};
    });
}
