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
