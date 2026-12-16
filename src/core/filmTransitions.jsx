// The compact precomp plays the effect and its cue on the shared CUT clock.
// Invert that clock for the image layers so scene frames stay in sync with
// the underlying timeline, even after a trim or an off-center CUT.
function filmSourceClock(comp, overlay, limit) {
    var owner = "comp(" + JSON.stringify(comp.name) + ").layer(" + JSON.stringify(overlay.name) + ")";
    return transitionClock(owner) +
        "var phase = Math.max(0, Math.min(1, time / thisComp.duration));\n" +
        "var left = phase < 0.5, d = Math.abs(phase - 0.5);\n" +
        "var side = left ? cut-first : last-cut, r = side/(last-first);\n" +
        "var u = 2*d/(r+Math.sqrt(Math.max(0,r*r+4*(0.5-r)*d)));\n" +
        "var sampleTime = Math.max(0, Math.min(thisLayer.source.duration-thisComp.frameDuration, cut+(left ? -side : side)*u));\n" +
        (limit || "sampleTime") + ";";
}

function filmImage(sequence, scene, clock, name) {
    var image = sequence.layers.add(scene);
    image.name = name;
    if (image.hasAudio) { image.audioEnabled = false; }
    image.timeRemapEnabled = true;
    image.startTime = 0;
    image.inPoint = 0;
    image.outPoint = sequence.duration;
    transitionExpression(image.property("ADBE Time Remapping"), clock);
    return image;
}

function filmEffect(layer, id, label) {
    var group = layer.property("ADBE Effect Parade");
    if (!group.canAddProperty(id)) { throw new Error(label + " is unavailable in this version of After Effects."); }
    var effect = group.addProperty(id);
    effect.name = label;
    return effect;
}

function filmHold(prop, time, value) {
    prop.setValueAtTime(time, value);
    prop.setInterpolationTypeAtKey(prop.nearestKeyIndex(time), KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
}

// A small lateral separation of the red and blue highlights at the cut.
function filmFringe(sequence, scene, clock, sign, steps) {
    var layer = filmImage(sequence, scene, clock, sign < 0 ? "Red fringe" : "Blue fringe");
    var tint = filmEffect(layer, "ADBE Tint", "Highlight tint");
    var rgb = sign < 0 ? [1,0,0,1] : [0,0.32,1,1];
    tint.property("ADBE Tint-0002").setValue(rgb);
    layer.blendingMode = BlendingMode.SCREEN;
    var position = bcMotionProperty(layer, "ADBE Position"), center = position.value;
    var i, t;
    for (i = 0; i < steps.length; i++) {
        t = sequence.duration * i / 10;
        filmHold(position, t, [center[0]+sign*sequence.width*0.004*steps[i],center[1]]);
        filmHold(bcMotionProperty(layer, "ADBE Opacity"), t, 27 * steps[i]);
    }
}

function buildShutterBlur(sequence, scene, clock, peak) {
    var highlights = filmImage(sequence, scene, clock, "Shutter / Highlights");
    var group = highlights.property("ADBE Effect Parade"), fx, i, t;
    // Screen keeps dark areas clear even on hosts without the legacy keyer.
    highlights.blendingMode = BlendingMode.SCREEN;
    if (group.canAddProperty("ADBE Luma Key")) {
        fx = filmEffect(highlights, "ADBE Luma Key", "Luma Key");
        fx.property("ADBE Luma Key-0001").setValue(1);
        fx.property("ADBE Luma Key-0002").setValue(55);
    }
    fx = filmEffect(highlights, "ADBE Motion Blur", "Directional Blur");
    fx.property("ADBE Motion Blur-0001").setValue(0);
    var steps = [0,0.12,0.24,0.45,0.72,1,0.68,0.38,0.18,0.06,0];
    for (i = 0; i < steps.length; i++) {
        t = sequence.duration * i / 10;
        filmHold(fx.property("ADBE Motion Blur-0002"), t, peak * steps[i]);
        filmHold(bcMotionProperty(highlights,"ADBE Opacity"), t, 93 * Math.sqrt(steps[i]));
    }
    fx = filmEffect(highlights, "ADBE Channel Blur", "Chromatic fringe");
    fx.property("ADBE Channel Blur-0001").setValue(12);
    fx.property("ADBE Channel Blur-0003").setValue(3);
    fx = filmEffect(highlights, "ADBE Brightness & Contrast 2", "Highlight contrast");
    fx.property("ADBE Brightness & Contrast 2-0001").setValue(18);
    fx.property("ADBE Brightness & Contrast 2-0002").setValue(44);
    filmFringe(sequence, scene, clock, -1, steps);
    filmFringe(sequence, scene, clock, 1, steps);
}

function buildFilmBurn(sequence, scene, clock, noise) {
    var burn = filmImage(sequence, scene, clock, "Film / Negative");
    var mid = sequence.duration / 2, w = sequence.width, h = sequence.height;
    // Reverse the tonal palette: black becomes amber, highlights become deep red.
    var fx = filmEffect(burn, "ADBE Tritone", "Amber negative");
    fx.property("ADBE Tritone-0001").setValue([0.16,0.018,0.04,1]);
    fx.property("ADBE Tritone-0002").setValue([0.84,0.12,0.032,1]);
    fx.property("ADBE Tritone-0003").setValue([1,0.56,0.055,1]);
    filmEffect(burn, "ADBE Noise", "Film grain").property("ADBE Noise-0001").setValue(noise);
    burn.outPoint = mid;
    var leak = filmImage(sequence, scene, clock, "Film / Light leak");
    leak.blendingMode = BlendingMode.SCREEN;
    fx = filmEffect(leak, "ADBE Ramp", "Warm flare");
    fx.property("ADBE Ramp-0001").setValueAtTime(0, [w * 1.2,h * 0.06]);
    fx.property("ADBE Ramp-0001").setValueAtTime(mid, [w * 0.72,h * 0.22]);
    fx.property("ADBE Ramp-0002").setValue([1,0.86,0.49,1]);
    fx.property("ADBE Ramp-0003").setValue([w * 0.03,h * 0.96]);
    fx.property("ADBE Ramp-0004").setValue([0,0,0,1]);
    fx.property("ADBE Ramp-0005").setValue(2);
    var opacity = bcMotionProperty(leak,"ADBE Opacity");
    opacity.setValueAtTime(0, 3);
    opacity.setValueAtTime(mid * 2 / 3, 36);
    opacity.setValueAtTime(mid, 100);
    opacity.setValueAtTime(mid * 4 / 3, 8);
    opacity.setValueAtTime(sequence.duration, 0);
}

function buildFilmTransition(c, overlay, sequence, scene, preset, settings, imports, skipped, cut) {
    var clock = filmSourceClock(c, overlay);
    if (preset.id === "gridReveal") {
        buildGridReveal(c,overlay,sequence,scene,settings,cut);
    } else {
        filmImage(sequence, scene, clock, "Scene");
        if (preset.scan) { buildFilmScan(sequence,preset,settings.amount); }
        else if (preset.steps) { buildFrameCuts(sequence,scene,clock,preset,settings.amount); }
        else if (preset.id === "shutterBlur") { buildShutterBlur(sequence, scene, clock, settings.amount); }
        else { buildFilmBurn(sequence, scene, clock, settings.amount); }
    }
    if (settings.sound) {
        var cue = flashCue(preset.cue, settings.extensionRoot, imports, skipped);
        if (cue) {
            transitionSoundLayer(sequence,cue,0,sequence.duration);
        }
    }
}

// One editable slice per beat. The parent sequence maps the whole pattern to CUT.
function buildFrameCuts(sequence, scene, clock, preset, amount) {
    var w = sequence.width, h = sequence.height, f = sequence.frameDuration, strength = amount/100;
    var blocks = [0.67,0.11,0.44,0.81,0.25];
    var crops = [[0.45,-0.55,0.2],[1.4,0.4,-0.42],[2.5,-0.2,-0.55],
                 [1.7,0.25,0.6],[1.1,-0.65,-0.18],[0.42,0.28,0.35]];
    var i, image, mask, shape, x, zoom, crop, blur, fx, angle, invert, scale;
    for (i = 0; i < preset.frames; i++) {
        image = filmImage(sequence,scene,clock,preset.name + " / " + (i+1));
        image.inPoint = i*f;
        image.outPoint = (i+1)*f;
        if (preset.id === "flashBlock") {
            x = blocks[i]*w;
            mask = image.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mask.maskMode = MaskMode.ADD;
            shape = new Shape();
            shape.vertices = [[x,0],[x+w*0.19,0],[x+w*0.19,h],[x,h]];
            shape.closed = true;
            shape.inTangents = [[0,0],[0,0],[0,0],[0,0]];
            shape.outTangents = shape.inTangents;
            mask.property("ADBE Mask Shape").setValue(shape);
            filmEffect(image,"ADBE Lumetri","Block exposure").property("ADBE Lumetri-0011").setValue(4*strength);
            continue;
        }
        if (preset.id === "invertStrobe") {
            blur = i < 3 ? 0.32 : 0;
            angle = 48;
            invert = i === 0 || i === 3;
            if (i === 2) { filmEffect(image,"ADBE Tint","Monochrome").property("ADBE Tint-0003").setValue(amount); }
        } else {
            crop = crops[i];
            zoom = 1+crop[0]*strength;
            scale = bcMotionProperty(image,"ADBE Scale");
            scale.setValue(scale.value.length === 3 ? [zoom*100,zoom*100,100] : [zoom*100,zoom*100]);
            bcMotionProperty(image,"ADBE Position").setValue([w*(1+crop[1]*(zoom-1))/2,h*(1+crop[2]*(zoom-1))/2]);
            blur = i === 1 || i === 3 ? 0.06 : 0;
            angle = i === 1 ? 65 : -45;
            invert = i === 0 || i === 4;
        }
        if (blur) {
            fx = filmEffect(image,"ADBE Motion Blur","Directional Blur");
            fx.property("ADBE Motion Blur-0001").setValue(angle);
            fx.property("ADBE Motion Blur-0002").setValue(Math.min(1000,Math.min(w,h)*blur*strength));
        }
        if (invert) { filmEffect(image,"ADBE Invert","Negative").property("ADBE Invert-0002").setValue(100-amount); }
    }
}

// Use native shapes for hard film-gate edges and a soft blue halo beneath.
function buildFilmScan(seq,preset,amount) {
    var frames=GoatFXTransitionData.scanFrames(preset.scan), w=seq.width, h=seq.height;
    var f=seq.frameDuration, size=Math.min(w,h), i,j,layer,band,halo,code;
    function expose(item) {
        item.inPoint=i*f;
        item.outPoint=(i+1)*f;
        item.blendingMode=BlendingMode.SCREEN;
        bcMotionProperty(item,"ADBE Opacity").setValue(amount);
    }
    for (i=0;i<frames.length;i++) {
        if (!frames[i].bands.length) { continue; }
        halo=gridSurface(seq,"Blue spill / "+(i+1));
        layer=gridSurface(seq,"Film gate / "+(i+1));
        expose(halo);
        expose(layer);
        for (j=0;j<frames[i].bands.length;j++) {
            band=frames[i].bands[j];
            gridRectangle(halo,w*band[0],h*band[1],w*band[2],h*band[3],[.18,.39,1,1]).setValue(90*band[4]);
            gridRectangle(layer,w*band[0],h*band[1],w*band[2],h*band[3],[.95,.99,1,1]).setValue(100*band[4]);
        }
        filmEffect(halo,"ADBE Gaussian Blur 2","Blue bloom").property("ADBE Gaussian Blur 2-0001").setValue(Math.min(400,size*.065));
        code=frames[i].code;
        if (code) {
            layer=seq.layers.addText("00A");
            layer.name="Film number / "+(i+1);
            expose(layer);
            layer.blendingMode=BlendingMode.NORMAL;
            var text=layer.property("ADBE Text Properties").property("ADBE Text Document"), doc=text.value;
            doc.fontSize=Math.max(1,Math.min(1296,size*.25));
            doc.applyFill=true;
            doc.applyStroke=false;
            doc.fillColor=[.08,.16,.42];
            text.setValue(doc);
            var bounds=layer.sourceRectAtTime(i*f,false);
            bcMotionProperty(layer,"ADBE Anchor Point").setValue([bounds.left+bounds.width/2,bounds.top+bounds.height/2]);
            bcMotionProperty(layer,"ADBE Position").setValue([w*code[0],h*code[1]]);
            bcMotionProperty(layer,"ADBE Opacity").setValue(amount*code[2]);
            filmEffect(layer,"ADBE Gaussian Blur 2","Soft print").property("ADBE Gaussian Blur 2-0001").setValue(Math.min(200,size*.023));
        }
    }
}
