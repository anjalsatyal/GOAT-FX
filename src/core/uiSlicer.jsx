// Coordinates are always in source pixels. AE applies the source transform after masking.
function uiSliceSource() {
    var comp=getActiveComp(), selected=comp.selectedLayers, layer=selected[0];
    if (selected.length!==1 || layer.locked || !layer.enabled || layer.nullLayer || layer.adjustmentLayer) {
        throw new Error("Select one unlocked, visible screenshot layer.");
    }
    var item=layer.source;
    if (!item || !item.file || !item.file.exists || !item.mainSource || !item.mainSource.isStill ||
            !/\.(png|jpe?g|webp|bmp)$/i.test(item.file.name) || item.useProxy) {
        throw new Error("Select a local PNG, JPEG, WebP or BMP still without a proxy.");
    }
    if (layer.hasTrackMatte || layer.isTrackMatte || layer.property("ADBE Mask Parade").numProperties) {
        throw new Error("Use a screenshot without existing masks or track mattes.");
    }
    return {path:item.file.fsName,width:item.width,height:item.height,
        token:[comp.id,layer.id || layer.index,item.id,item.width,item.height,item.file.fsName].join("|")};
}

function uiSliceMask(layer,box,subtract) {
    var mask=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var shape=new Shape();
    shape.closed=true;
    shape.vertices=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]];
    shape.inTangents=[[0,0],[0,0],[0,0],[0,0]];
    shape.outTangents=shape.inTangents;
    mask.name=subtract ? "Cutout" : "Element";
    mask.maskMode=subtract ? MaskMode.SUBTRACT : MaskMode.ADD;
    mask.property("ADBE Mask Shape").setValue(shape);
}

// Keep animated transforms untouched. Static 2D copies pivot around their own element.
function uiSlicePivot(layer,box) {
    if (layer.threeDLayer || layer.parent || layer.source.pixelAspect!==1 || layer.containingComp.pixelAspect!==1) { return; }
    var tr=layer.property("ADBE Transform Group"), a=tr.property("ADBE Anchor Point"), p=tr.property("ADBE Position");
    var s=tr.property("ADBE Scale"), r=tr.property("ADBE Rotate Z");
    if (!a || !p || !s || !r || p.dimensionsSeparated || a.numKeys || p.numKeys || s.numKeys || r.numKeys ||
            a.expressionEnabled || p.expressionEnabled || s.expressionEnabled || r.expressionEnabled) { return; }
    var x=(box[0]+box[2])/2, y=(box[1]+box[3])/2, angle=r.value*Math.PI/180;
    var dx=(x-a.value[0])*s.value[0]/100, dy=(y-a.value[1])*s.value[1]/100;
    var pos=p.value, anchor=a.value;
    pos[0]+=dx*Math.cos(angle)-dy*Math.sin(angle);
    pos[1]+=dx*Math.sin(angle)+dy*Math.cos(angle);
    anchor[0]=x;anchor[1]=y;
    a.setValue(anchor);p.setValue(pos);
}

function applyUiSlices(request) {
    return runAction("Split UI screenshot",function () {
        var info=uiSliceSource(), src=getActiveComp().selectedLayers[0], boxes=request.boxes;
        var i,j,b,other,layer,made=[],background;
        if (info.token!==request.token) { throw new Error("Selection changed. Scan the screenshot again."); }
        if (!boxes || !boxes.length || boxes.length>200) { throw new Error("Select 1–200 elements."); }
        for (i=0;i<boxes.length;i++) {
            b=boxes[i];
            if (!b || b.length!==4) { throw new Error("Invalid element bounds."); }
            for (j=0;j<4;j++) {
                if (typeof b[j]!=="number" || !isFinite(b[j])) { throw new Error("Invalid element coordinates."); }
            }
            if (b[0]<0 || b[1]<0 || b[2]>info.width || b[3]>info.height || b[2]<=b[0] || b[3]<=b[1]) {
                throw new Error("Element outside the screenshot.");
            }
        }
        // Smaller elements own shared pixels, so labels can move independently of a panel.
        boxes.sort(function (a,b) {return (a[2]-a[0])*(a[3]-a[1])-(b[2]-b[0])*(b[3]-b[1]);});
        try {
            if (request.background) {
                background=src.duplicate();made.push(background);
                background.name="UI / Background";
            }
            for (i=0;i<boxes.length;i++) {
                b=boxes[i];
                layer=src.duplicate();made.push(layer);
                layer.name="UI "+(i+1)+" / "+(b[2]-b[0])+" × "+(b[3]-b[1]);
                uiSliceMask(layer,b,false);
                for (j=0;j<i;j++) {
                    other=boxes[j];
                    if (other[0]<b[2] && other[2]>b[0] && other[1]<b[3] && other[3]>b[1]) {
                        uiSliceMask(layer,other,true);
                    }
                }
                uiSlicePivot(layer,b);
                if (background) { uiSliceMask(background,b,true); }
            }
            // AE inserts each duplicate immediately above the source. Keep the background
            // underneath all pieces so animated elements remain visible when moved.
            if (background) { background.moveBefore(src); }
            src.selected=false;
            src.enabled=false;
            for (i=0;i<made.length;i++) { made[i].selected=made[i]!==background; }
        } catch (error) {
            for (i=made.length-1;i>=0;i--) { try { made[i].remove(); } catch (ignored) {} }
            src.enabled=true;src.selected=true;
            throw error;
        }
        return {message:"Created "+boxes.length+" masked UI layers. The original is hidden. Undo once to restore."};
    });
}
