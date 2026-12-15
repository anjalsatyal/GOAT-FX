// The matte and pixel passes share one deterministic grid in source coordinates.
// Paths are evaluated live, so timing changes never require baking new keyframes.
function pixelScanPath(pass) {
    return [
        "var pass=" + pass + ", rig=" + (pass ? "thisLayer.parent" : "thisLayer") + ";",
        "var w=rig.parent.width,h=rig.parent.height,dir=Math.round(rig.effect('Direction (1-4)')(1).value);",
        "var vertical=dir===3||dir===4,reverse=dir===2||dir===4,len=vertical?h:w,span=vertical?w:h;",
        "var side=Math.max(1,Math.round(rig.effect('Pixel size')(1).value),Math.ceil(span/240));",
        "var t=(time-rig.inPoint)/thisComp.frameDuration-rig.effect('Delay (frames)')(1).value;",
        "var p=clamp((Math.round(t*1000000)/1000000)/Math.max(1,rig.effect('Duration (frames)')(1).value),0,1);",
        "if(rig.effect('Scan out')(1).value>0)p=1-p;",
        "var spread=clamp(rig.effect('Scatter')(1).value,0,10),pts=[];",
        "function point(x,y){if(reverse)x=len-x;pts.push(vertical?[y,x]:[x,y]);}",
        "function hash(n){var k=Math.sin(n*12.9898+78.233)*43758.5453;return k-Math.floor(k);}",
        "var front=p*len/side,cell=Math.floor(front);",
        "var stroke=Math.max(.5,side*.075),starts=[];",
        // Opposite winding cuts a transparent window. Retrace the joins so no diagonal lines render.
        "function box(l,y,r,b,inset){",
        " starts.push(pts.length);point(l,y);point(r,y);point(r,b);point(l,b);point(l,y);",
        " if(inset>0&&r-l>2*inset&&b-y>2*inset){",
        "  point(l+inset,y+inset);point(l+inset,b-inset);point(r-inset,b-inset);point(r-inset,y+inset);point(l+inset,y+inset);point(l,y);",
        " }",
        "}",
        "if(p>=1&&!pass){point(0,0);point(len,0);point(len,span);point(0,span);}",
        "else if(p>0&&p<1){",
        " if(!pass)point(0,0);",
        " for(var i=0;i*side<span;i++){",
        "  var y=i*side,b=Math.min(span,y+side),n=i+cell*251;",
        "  var x=clamp(Math.round(front+(hash(n)-.5)*spread*4*p*(1-p))*side,0,len);",
        "  if(!pass){point(x,y);point(x,b);}",
        "  else if(x>0){",
        "   var l=Math.max(0,x-side),r=x-(1+Math.floor(hash(n+123)*3))*side;",
        "   if(pass===1)box(l,y,x,b,stroke);",
        "   if(pass===2&&r>0&&hash(n+4321)<.66)box(Math.max(0,r-side),y,r,b,stroke);",
        "   if(pass===3&&hash(n+711)<.28)box(l,y,x,b,0);",
        "   if(pass===4&&hash(n+991)<.68)box(Math.max(0,l-stroke*2),y,l,b,0);",
        "  }",
        " }",
        " if(!pass)point(0,span);",
        " else{for(var j=starts.length-2;j>=0;j--)pts.push(pts[starts[j]]);}",
        "}",
        "if(!pts.length)pts=[[0,0],[0,0],[0,0]];",
        "createPath(pts,[],[],true);"
    ].join("\n");
}

function pixelScanExpression(prop, code) {
    prop.expression = code;
    if (prop.expressionError) { throw new Error(prop.expressionError); }
}

function pixelScanPass(layer, pass) {
    var group = layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    group.name = ["Reveal", "Glass edge", "Trail outlines", "Spark", "Violet fringe"][pass];
    var contents = group.property("ADBE Vectors Group");
    var path = contents.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape");
    pixelScanExpression(path, pixelScanPath(pass));
    var fill = contents.addProperty("ADBE Vector Graphic - Fill");
    if (pass) {
        var colors = ["", "Edge color", "Trail color", "Spark color", "Fringe color"];
        pixelScanExpression(fill.property("ADBE Vector Fill Color"), "parent.effect('" + colors[pass] + "')(1);");
        fill.property("ADBE Vector Fill Opacity").setValue([100,68,57,72,63][pass]);
    }
}

function pixelScanControl(layer, name, value, type) {
    var fx = layer.property("ADBE Effect Parade").addProperty(type || "ADBE Slider Control");
    fx.name = name;
    fx.property(1).setValue(value);
}

function pixelScanShape(comp, parent, name, created) {
    var layer = comp.layers.addShape();
    created.push(layer);
    layer.name = "Pixel Scan / " + name;
    layer.moveBefore(parent);
    layer.threeDLayer = parent.threeDLayer;
    layer.setParentWithJump(parent);
    var tr = layer.property("ADBE Transform Group"), origin = layer.threeDLayer ? [0,0,0] : [0,0];
    tr.property("ADBE Anchor Point").setValue(origin);
    tr.property("ADBE Position").setValue(origin);
    layer.inPoint = parent.inPoint;
    layer.outPoint = parent.outPoint;
    return layer;
}

function pixelScanNumber(value, low, high, label) {
    var n = Number(value);
    if (value === "" || !isFinite(n) || n < low || n > high) {
        throw new Error(label + " must be between " + low + " and " + high + ".");
    }
    return Math.round(n);
}

function pixelScanColor(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) { throw new Error("Choose a valid scan color."); }
    return [parseInt(hex.substr(1,2),16)/255,parseInt(hex.substr(3,2),16)/255,parseInt(hex.substr(5,2),16)/255,1];
}

function applyPixelScan(o) {
    return runAction("Apply Pixel Scan", function () {
        var comp = getActiveComp(), layers = getSelectedLayers(comp), targets = [], created = [], linked = [];
        var duration = pixelScanNumber(o.frames, 1, 600, "Duration");
        var size = pixelScanNumber(o.size, 1, 1024, "Pixel size");
        var scatter = pixelScanNumber(o.scatter, 0, 10, "Scatter");
        var glow = pixelScanNumber(o.glow, 0, 500, "Glow");
        var edge = pixelScanColor(o.edge), trail = pixelScanColor(o.trail);
        var direction = {Right:1,Left:2,Down:3,Up:4}[o.direction];
        var i, src, rig, pixels, fx, start, enabled;
        if (typeof direction !== "number") { throw new Error("Choose a scan direction."); }
        for (i = 0; i < layers.length; i++) {
            src = layers[i];
            if (!src.source || !src.hasVideo || src.nullLayer || src.adjustmentLayer || src.hasTrackMatte || src.isTrackMatte || !src.enabled) { continue; }
            if (!src.setTrackMatte) { throw new Error("Pixel Scan requires After Effects 23 or newer."); }
            start = o.playhead ? comp.time : src.inPoint;
            if (start < src.inPoint || start >= src.outPoint) { continue; }
            targets.push(src);
        }
        if (!targets.length) { throw new Error("Select visible image or video layers without existing track mattes. For matted footage, pre-compose it first. Check the start time is inside the layer."); }
        try {
            for (i = 0; i < targets.length; i++) {
                src = targets[i];
                rig = pixelScanShape(comp, src, "Controls · " + src.name, created);
                pixelScanControl(rig, "Duration (frames)", duration);
                pixelScanControl(rig, "Delay (frames)", o.playhead ? (comp.time-src.inPoint)/comp.frameDuration : 0);
                pixelScanControl(rig, "Direction (1-4)", direction);
                pixelScanControl(rig, "Scan out", o.out ? 1 : 0, "ADBE Checkbox Control");
                pixelScanControl(rig, "Pixel size", size);
                pixelScanControl(rig, "Scatter", scatter);
                pixelScanControl(rig, "Spark color", edge, "ADBE Color Control");
                pixelScanControl(rig, "Fringe color", [0.52,0.32,1,1], "ADBE Color Control");
                pixelScanControl(rig, "Edge color", [0.67,1,0.86,1], "ADBE Color Control");
                pixelScanControl(rig, "Trail color", trail, "ADBE Color Control");
                pixelScanControl(rig, "Glow (%)", glow);
                pixelScanPass(rig, 0);
                pixels = pixelScanShape(comp, rig, "Light · " + src.name, created);
                pixelScanPass(pixels, 1);
                pixelScanPass(pixels, 2);
                pixelScanPass(pixels, 3);
                pixelScanPass(pixels, 4);
                fx = pixels.property("ADBE Effect Parade").addProperty("ADBE Glo2");
                fx.property("ADBE Glo2-0002").setValue(15);
                pixelScanExpression(fx.property("ADBE Glo2-0003"), "Math.max(1,parent.effect('Pixel size')(1)*1.15);");
                pixelScanExpression(fx.property("ADBE Glo2-0004"), "Math.max(0,parent.effect('Glow (%)')(1)/165);");
                // Clip light to the moving footage alpha, including holes in transparent PNGs.
                enabled = src.enabled;
                src.setTrackMatte(rig, TrackMatteType.ALPHA);
                linked.push(src);
                rig.enabled = false;
                try { pixels.setTrackMatte(src, TrackMatteType.ALPHA); }
                finally { src.enabled = enabled; }
                src.selected = false;
                pixels.selected = false;
            }
            for (i = 0; i < created.length; i += 2) { created[i].selected = true; }
        } catch (error) {
            for (i = linked.length-1; i >= 0; i--) { linked[i].removeTrackMatte(); linked[i].selected = true; }
            for (i = created.length-1; i >= 0; i--) { created[i].remove(); }
            throw error;
        }
        return {message:"Pixel Scan applied to " + targets.length + " layer(s). Edit the Controls layer in Effect Controls." +
            (targets.length < layers.length ? " Skipped " + (layers.length-targets.length) + " incompatible layer(s)." : "")};
    });
}
