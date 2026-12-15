// CEP can preload host.jsx without setting $.fileName to the extension path.
var flashHostRoot = typeof File !== "undefined" && $.fileName ? new File($.fileName).parent.fsName : "";

function flashSound(name, root, imports) {
    var roots = [root, flashHostRoot], file, i, item;
    for (i = 0; i < roots.length; i++) {
        if (typeof roots[i] !== "string" || !roots[i]) { continue; }
        file = new File(roots[i].replace(/[\\\/]+$/, "") + "/assets/" + name + ".wav");
        if (file.exists) { break; }
    }
    if (!file || !file.exists) { return null; }
    for (i = 1; i <= app.project.numItems; i++) {
        item = app.project.item(i);
        if (item instanceof FootageItem && item.file && item.file.fsName === file.fsName && !item.footageMissing) { return item; }
    }
    item = app.project.importFile(new ImportOptions(file));
    imports.push(item);
    return item;
}

function flashCue(name, root, imports, skipped) {
    var item;
    try { item = flashSound("flash-" + name, root, imports); }
    catch (error) { /* A failed optional audio import must not cancel the stills. */ }
    if (!item) { skipped.push(name); }
    return item;
}

// Sample the same quick cubic ease-out for motion, exposure and highlights.
function flashRamp(prop, start, duration, from, to, steps) {
    var i, t, mix, value, key;
    if (!prop || !prop.canVaryOverTime) { throw new Error("Flash Slide needs editable Lumetri and Transform controls."); }
    for (i = 0; i <= steps; i++) {
        t = i / steps;
        mix = 1 - Math.pow(1 - t, 3);
        if (typeof from === "number") {
            value = from + (to - from) * mix;
        } else {
            value = [from[0] + (to[0] - from[0]) * mix, from[1] + (to[1] - from[1]) * mix];
        }
        key = start + t * duration;
        prop.setValueAtTime(key, value);
        prop.setInterpolationTypeAtKey(prop.nearestKeyIndex(key), KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    }
}

function flashStill(sequence, scene, index, capture, start, end, settings) {
    var still = sequence.layers.add(scene), frame = sequence.frameDuration;
    var w = sequence.width, h = sequence.height, sign = index % 2 ? -1 : 1;
    var scale = settings.crop, room = (scale / 100 - 1) / 2;
    var x = w * (0.5 + room * [0.48,-0.51,0.06][index]);
    var y = h * (0.5 + room * [-0.22,0.34,-0.53][index]);
    var group, fx, amount, remap, k, count = Math.round((end - start) / frame);
    var steps = Math.min(7, count - 2, Math.round(count * 0.7));
    still.name = "Detail " + (index + 1);
    if (still.hasAudio) { still.audioEnabled = false; }
    still.timeRemapEnabled = true;
    remap = still.property("ADBE Time Remapping");
    // One time-remap key freezes the frame and stays editable in the precomp.
    while (remap.numKeys > 1) { remap.removeKey(remap.numKeys); }
    remap.setValueAtTime(remap.keyTime(1), capture);
    still.startTime = start;
    still.inPoint = start;
    still.outPoint = end;
    still.motionBlur = true;
    var size = bcMotionProperty(still, "ADBE Scale");
    size.setValue(size.value.length === 3 ? [scale,scale,100] : [scale,scale]);
    flashRamp(bcMotionProperty(still, "ADBE Position"), start, steps * frame,
        [x - sign * w * Math.min(room * 0.55, 0.085),y], [x,y], steps);
    group = still.property("ADBE Effect Parade");
    if (!group || !group.canAddProperty("ADBE Lumetri") || !group.canAddProperty("ADBE Noise")) {
        throw new Error("Flash Slide requires Lumetri Color and Noise.");
    }
    fx = group.addProperty("ADBE Lumetri");
    flashRamp(fx.property("ADBE Lumetri-0011"), start, steps * frame, 3.5, 0, steps);
    flashRamp(fx.property("ADBE Lumetri-0013"), start, steps * frame, 95, 0, steps);
    if (index === settings.stills - 1) {
        // A final white flash dissolves into the live composition.
        k = Math.max(start + steps * frame, end - 3 * frame);
        fx.property("ADBE Lumetri-0011").setValueAtTime(k, 0);
        fx.property("ADBE Lumetri-0011").setValueAtTime(end - frame, 4.5);
        fx.property("ADBE Lumetri-0013").setValueAtTime(k, 0);
        fx.property("ADBE Lumetri-0013").setValueAtTime(end - frame, 100);
    }
    amount = group.addProperty("ADBE Noise").property("ADBE Noise-0001");
    if (!amount) { throw new Error("Noise amount is unavailable."); }
    amount.setValue(settings.noise);
}

function buildFlashSlide(sequence, scene, start, settings, imports, skipped) {
    var frame = sequence.frameDuration, i, first, last, capture, audio, shutter, printer;
    var length = Math.round(sequence.duration / frame);
    sequence.motionBlur = true;
    sequence.shutterAngle = 360;
    sequence.shutterPhase = -180;
    if (settings.sound) {
        shutter = flashCue("shutter", settings.extensionRoot, imports, skipped);
        printer = flashCue("printer", settings.extensionRoot, imports, skipped);
    }
    for (i = 0; i < settings.stills; i++) {
        first = Math.round(i * length / settings.stills);
        last = Math.round((i + 1) * length / settings.stills);
        capture = Math.min(scene.duration - frame, start + Math.floor((first + last) / 2) * frame);
        flashStill(sequence, scene, i, capture, first * frame, last * frame, settings);
        if (shutter) {
            audio = sequence.layers.add(shutter);
            audio.startTime = first * frame;
            audio.audioEnabled = true;
        }
    }
    if (printer) {
        audio = sequence.layers.add(printer);
        audio.startTime = Math.max(0, sequence.duration - printer.duration);
        audio.audioEnabled = true;
    }
}
