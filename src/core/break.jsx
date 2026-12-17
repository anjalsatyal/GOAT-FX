// Keep the original available for re-editing. Only the duplicate enters the precomp.
function breakTarget() {
    var c=getActiveComp(),layers=getSelectedLayers(c),l=layers[0];
    if (layers.length!==1 || !l.enabled || l.nullLayer || l.adjustmentLayer || !l.property("ADBE Mask Parade") || l.hasVideo===false) {
        throw new Error("Select one visible image, video, text or shape layer.");
    }
    if (l.hasTrackMatte || l.isTrackMatte || l.threeDLayer || l.parent || l.solo) {
        throw new Error("Pre-compose the object first and select its unparented 2D layer without a matte or solo.");
    }
    if (c.time<l.inPoint || c.time>=l.outPoint) { throw new Error("Move the playhead inside the selected layer."); }
    return l;
}

function breakStarter() {
    return runAction("Add Break mask",function () {
        var l=breakTarget(),r=l.sourceRectAtTime(getActiveComp().time,false),mask,shape;
        var x=r.left+r.width*.68,y=r.top+r.height*.44,w=r.width*.31,h=r.height*.37;
        if (!(w>0 && h>0)) { throw new Error("The layer has no visible bounds."); }
        try {
            mask=l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mask.name="Break Area";
            mask.maskMode=MaskMode.NONE;
            shape=new Shape();
            shape.closed=true;
            shape.vertices=[[x,y-h],[x+w,y],[x,y+h],[x-w,y]];
            shape.inTangents=[[-w*.552,0],[0,-h*.552],[w*.552,0],[0,h*.552]];
            shape.outTangents=[[w*.552,0],[0,h*.552],[-w*.552,0],[0,-h*.552]];
            mask.property("ADBE Mask Shape").setValue(shape);
            mask.selected=true;
            return {message:"Break Area added. Press M, reshape the mask, then click Apply Break."};
        } catch (err) { if (mask) { mask.remove(); } throw err; }
    });
}

function breakRegions(l,time) {
    var group=l.property("ADBE Mask Parade"),chosen=[],named=[],all=[],i,j,m,s,regions=[];
    for (i=1;i<=group.numProperties;i++) {
        m=group.property(i);
        all.push(i);
        if (/^Break Area( [0-9]+)?$/.test(m.name)) { named.push(i); }
        if (m.selected || m.property("ADBE Mask Shape").selected) { chosen.push(i); }
    }
    var indices=chosen.length ? chosen : (named.length ? named : all);
    if (!indices.length) { throw new Error("Draw a closed mask with the Pen tool or click Add Break Mask first."); }
    if (indices.length>8) { throw new Error("Select up to eight break masks."); }
    for (i=0;i<indices.length;i++) {
        m=group.property(indices[i]);
        s=m.property("ADBE Mask Shape").valueAtTime(time,false);
        if (!s.closed || s.vertices.length<2) { throw new Error("Close the outline of "+m.name+" before breaking it."); }
        var box=[Infinity,Infinity,-Infinity,-Infinity],v=s.vertices,ins=s.inTangents,outs=s.outTangents;
        // The Bezier control hull covers curves that extend past their vertices.
        for (j=0;j<v.length;j++) {
            var x=v[j][0],y=v[j][1],a=ins && ins[j] || [0,0],b=outs && outs[j] || [0,0];
            box[0]=Math.min(box[0],x,x+a[0],x+b[0]);box[1]=Math.min(box[1],y,y+a[1],y+b[1]);
            box[2]=Math.max(box[2],x,x+a[0],x+b[0]);box[3]=Math.max(box[3],y,y+a[1],y+b[1]);
        }
        if (box[2]-box[0]<1 || box[3]-box[1]<1) { throw new Error("Draw a larger break mask."); }
        regions.push({index:indices[i],shape:s,box:box});
    }
    return regions;
}

function breakMask(layer,shape,mode,name) {
    var mask=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    mask.maskMode=mode;
    mask.name=name;
    mask.property("ADBE Mask Shape").setValue(shape);
}

function breakFragment(layer,piece,unit,o) {
    var shape=new Shape(),zeros=[],i;
    for (i=0;i<piece.vertices.length;i++) { zeros.push([0,0]); }
    shape.vertices=piece.vertices;shape.closed=true;
    shape.inTangents=zeros;shape.outTangents=zeros;
    breakMask(layer,shape,MaskMode.INTERSECT,"Fragment");
    var tr=layer.property("ADBE Transform Group");
    var timing='var base=thisComp.layer("Break / Remainder");\n'+
        'var t=clamp((base.effect("Break progress")(1)/100-'+piece.delay+')/'+(1-piece.delay)+',0,1);\n'+
        'var u=1-Math.pow(1-t,2);\n';
    // Compensate for the moving pivot without changing any source keyframes.
    var move=timing+'var dx=('+piece.x+'-transform.anchorPoint[0])*'+unit.aspect+',dy='+piece.y+'-transform.anchorPoint[1];\n'+
        'function pivot(tr){var r=degreesToRadians(tr.rotation),x=dx*tr.scale[0]/100,y=dy*tr.scale[1]/100;return [x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];}\n'+
        'var a=pivot(base.transform),b=pivot(transform);\n'+
        '[value[0]+a[0]-b[0]+('+piece.dx+')*u*'+unit.distance+',value[1]+a[1]-b[1]+('+piece.dy+')*u*'+unit.distance+'+t*t*'+unit.gravity+'];';
    tasExpression(tr.property("ADBE Rotate Z"),timing+'value+('+piece.spin+')*t;');
    tasExpression(tr.property("ADBE Scale"),timing+'value*(1-u*'+piece.shrink+');');
    tasExpression(tr.property("ADBE Position"),move);
    if (o.fade) { tasExpression(tr.property("ADBE Opacity"),timing+'value*(1-ease(t,.52,1,0,1));'); }
    layer.motionBlur=true;
}

function applyBreak(o) {
    return runAction("Apply Break",function () {
        var src=breakTarget(),c=getActiveComp(),start=c.time,i,j,k,prop;
        if (!o || typeof o.style!=="string" || typeof o.direction!=="string" || !/^(Crumble|Glass|Tiles|Strips)$/.test(o.style) || !/^(Outward|Up|Down|Left|Right)$/.test(o.direction) ||
                typeof o.fade!=="boolean") { throw new Error("Choose a break style and direction."); }
        var limits={amount:[1,100],pieces:[8,240],duration:[.1,10],force:[0,200],gravity:[0,200],seed:[1,9999]};
        for (k in limits) {
            if (typeof o[k]!=="number" || !isFinite(o[k]) || o[k]<limits[k][0] || o[k]>limits[k][1] ||
                    ((k==="pieces" || k==="seed") && Math.floor(o[k])!==o[k])) { throw new Error("Check the break "+k+" setting."); }
        }
        var end=start+o.duration;
        if (end>Math.min(src.outPoint,c.duration)+c.frameDuration/1000) { throw new Error("Move the playhead earlier or shorten the break duration."); }
        var names=["ADBE Position","ADBE Rotate Z","ADBE Scale","ADBE Opacity"];
        for (i=0;i<names.length;i++) {
            prop=bcMotionProperty(src,names[i]);
            if (!prop || prop.expressionEnabled || (!i && prop.dimensionsSeparated)) { throw new Error("Pre-compose the layer first to preserve its transform expressions or separated dimensions."); }
        }
        var regions=breakRegions(src,start),copy,comp,output,base,before,part,maskGroup,fx,template;
        var size=Math.min(c.width,c.height);
        var unit={aspect:((src.source && src.source.pixelAspect)||1)/c.pixelAspect,distance:size*.48,gravity:o.gravity*size*.005};
        if (o.pieces<regions.length*2) { throw new Error("Choose at least two pieces per mask."); }
        var count=0,oldSelected=src.selected;
        try {
            copy=src.duplicate();
            if (copy.hasAudio) { copy.audioEnabled=false; }
            maskGroup=copy.property("ADBE Mask Parade");
            for (i=regions.length-1;i>=0;i--) {
                var mask=maskGroup.property(regions[i].index);
                mask.locked=false;mask.remove();
            }
            var index=copy.index;
            comp=c.layers.precompose([index],"Break / "+o.style+" · "+src.name,true);
            copy=null;
            output=c.layer(index);
            output.inPoint=src.inPoint;output.outPoint=src.outPoint;
            base=comp.layer(1);
            if (base.inPoint<start) {
                before=base.duplicate();before.name="Before break";before.outPoint=start;
            }
            base.inPoint=start;
            template=base.duplicate();
            template.name="Break / Template";
            base.name="Break / Remainder";
            fx=tasEffects(base).addProperty("ADBE Slider Control");
            fx.name="Break progress";
            tasKeys(fx.property(1),[[start,0],[end,o.amount]],"Linear");
            for (i=0;i<regions.length;i++) {
                breakMask(base,regions[i].shape,MaskMode.SUBTRACT,"Break area "+(i+1));
                var cells=GoatFXBreakData.layout(regions[i].box,Math.max(2,Math.floor(o.pieces/regions.length)+(i<o.pieces%regions.length?1:0)),o,o.seed+i*313);
                for (j=0;j<cells.length;j++) {
                    part=template.duplicate();
                    part.name=o.style+" / "+(++count);
                    var existing=part.property("ADBE Mask Parade").numProperties;
                    breakMask(part,regions[i].shape,existing ? MaskMode.INTERSECT : MaskMode.ADD,"Break area");
                    for (k=0;k<i;k++) { breakMask(part,regions[k].shape,MaskMode.SUBTRACT,"Overlap"); }
                    breakFragment(part,cells[j],unit,o);
                }
            }
            template.remove();
            src.selected=false;src.enabled=false;
            output.selected=true;
            return {message:"Created "+count+" fragments in one Break precomp. The original layer is disabled. Undo once to revise the mask."};
        } catch (err) {
            try { if (output) { output.remove(); } } catch (ignoreOutput) {}
            try { if (comp) { comp.remove(); } } catch (ignoreComp) {}
            try { if (copy) { copy.remove(); } } catch (ignoreCopy) {}
            src.enabled=true;src.selected=oldSelected;
            throw err;
        }
    });
}
