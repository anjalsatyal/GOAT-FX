// The compact precomp plays the effect and its cue on the shared CUT clock.
// Invert that clock for the image layers so scene frames stay in sync with
// the underlying timeline, even after a trim or an off-center CUT.
function filmSourceClock(comp, overlay) {
    var owner = "comp(" + JSON.stringify(comp.name) + ").layer(" + JSON.stringify(overlay.name) + ")";
    return transitionClock(owner) +
        "var phase = Math.max(0, Math.min(1, time / thisComp.duration));\n" +
        "var left = phase < 0.5, d = Math.abs(phase - 0.5);\n" +
        "var side = left ? cut-first : last-cut, r = side/(last-first);\n" +
        "var u = 2*d/(r+Math.sqrt(Math.max(0,r*r+4*(0.5-r)*d)));\n" +
        "Math.max(0, Math.min(thisLayer.source.duration-thisComp.frameDuration, cut+(left ? -side : side)*u));";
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

function buildFilmTransition(c, overlay, sequence, scene, preset, settings, imports, skipped) {
    var clock = filmSourceClock(c, overlay);
    filmImage(sequence, scene, clock, "Scene");
    if (preset.id === "shutterBlur") { buildShutterBlur(sequence, scene, clock, settings.amount); }
    else { buildFilmBurn(sequence, scene, clock, settings.amount); }
    if (settings.sound) {
        var cue = flashCue(preset.cue, settings.extensionRoot, imports, skipped);
        if (cue) {
            var audio = sequence.layers.add(cue);
            audio.startTime = (sequence.duration - cue.duration) / 2;
            audio.audioEnabled = true;
        }
    }
}
