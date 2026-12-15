// The two precomps keep the source render separate from the refracted alpha rim.
function pixelScanNumber(value, low, high, label) {
    var n = Number(value);
    if (value === "" || !isFinite(n) || n < low || n > high) {
        throw new Error(label + " must be between " + low + " and " + high + ".");
    }
    return Math.round(n);
}

function pixelScanEffect(layer, id, settings) {
    var effects = layer.property("ADBE Effect Parade"), i, prop;
    if (!effects.canAddProperty(id)) { throw new Error("Required effect unavailable: " + id); }
    var fx = effects.addProperty(id);
    for (i = 0; i < settings.length; i += 2) {
        prop = fx.property(settings[i]);
        if (!prop) { throw new Error("Missing " + id + " parameter " + settings[i]); }
        try { prop.setValue(settings[i+1]); }
        catch (error) { throw new Error(id + " / " + prop.name + " (" + prop.matchName + ") — " + error.toString()); }
    }
    return fx;
}

// Fill can expose an extra numeric mask option before Color. Locate vector
// parameters by their native value type instead of assuming a panel position.
function pixelScanVector(fx, value) {
    var i, prop, type;
    for (i = 1; i <= fx.numProperties; i++) {
        prop = fx.property(i);
        type = prop.propertyValueType;
        if (value.length === 4 ? type === PropertyValueType.COLOR :
                (type === PropertyValueType.TwoD || type === PropertyValueType.TwoD_SPATIAL)) {
            prop.setValue(value);
            return;
        }
    }
    throw new Error("Missing " + (value.length === 4 ? "color" : "point") + " control in " + fx.matchName);
}

function pixelScanMatte(comp, source, o) {
    var matte = comp.layers.addShape(), w = comp.width, h = comp.height;
    matte.startTime = 0;
    matte.inPoint = 0;
    matte.outPoint = comp.duration;
    var body = matte.property("ADBE Root Vectors Group");
    var rect = body.addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").setValue([w,h]);
    body.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([1,1,1,1]);
    matte.name = "Pixel Scan / Sweep";
    var tr = matte.property("ADBE Transform Group"), pos = tr.property("ADBE Position");
    tr.property("ADBE Anchor Point").setValue([0,0]);
    var center = [w/2,h/2], off = [w/2,h/2];
    if (o.direction === "Left" || o.direction === "Right") { off[0] += o.direction === "Right" ? -w : w; }
    else { off[1] += o.direction === "Down" ? -h : h; }
    pos.setValueAtTime(0, o.out ? center : off);
    pos.setValueAtTime(comp.duration, o.out ? [w-off[0],h-off[1]] : center);
    // Leave Turbulent, Pin All and Low at their native defaults.
    pixelScanVector(pixelScanEffect(matte,"ADBE Turbulent Displace",[2,o.amount,3,25,5,10]),center);
    pixelScanEffect(matte,"ADBE Mosaic",[1,o.columns,2,o.rows,3,0]);
    source.setTrackMatte(matte,TrackMatteType.ALPHA);
    matte.enabled = false;
}

function pixelScanRim(comp, logo) {
    var bottom = comp.layers.add(logo), top = comp.layers.add(logo);
    bottom.startTime = 0;
    top.startTime = 0;
    bottom.inPoint = top.inPoint = 0;
    bottom.outPoint = top.outPoint = comp.duration;
    bottom.name = "White silhouette";
    top.name = "Alpha maximum";
    pixelScanVector(pixelScanEffect(bottom,"ADBE Fill",[]),[1,1,1,1]);
    pixelScanVector(pixelScanEffect(top,"ADBE Fill",[]),[1,1,1,1]);
    pixelScanEffect(top,"ADBE Minimax",[1,2,2,1,3,6,4,1]);
    bottom.setTrackMatte(top,TrackMatteType.ALPHA_INVERTED);
    top.enabled = false;
}

// AE represents checkboxes and popup menus as OneD. A popup cannot accept zero.
function pixelScanSwitch(prop) {
    return prop.propertyValueType === PropertyValueType.OneD &&
        (!prop.hasMin || prop.minValue === 0) && (!prop.hasMax || prop.maxValue === 1);
}

function pixelScanColor(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) { throw new Error("Choose a valid Pixel Scan color."); }
    return colorToRGB(parseInt(hex.substring(1),16)).concat([1]);
}

function pixelScanFinish(light, glow, palette) {
    // CC Glass includes a Surface group header before the bump source.
    var id = light.index, i, p, q, phase = 0, modify = false;
    var glass = pixelScanEffect(light,"CC Glass",[]);
    for (i = 1; i <= glass.numProperties; i++) {
        if (glass.property(i).propertyValueType === PropertyValueType.LAYER_INDEX) { break; }
    }
    glass.property(i).setValue(id);
    glass.property(i+1).setValue(4);
    glass.property(i+2).setValue(1);
    glass.property(i+3).setValue(-50);
    glass.property(i+4).setValue(200);
    pixelScanEffect(light,"ADBE Displacement Map",[1,id,2,1,3,100,4,2,5,0,6,1,7,0,8,1]);
    pixelScanEffect(light,"ADBE Displacement Map",[1,id,2,1,3,-200,4,2,5,0,6,1,7,0,8,1]);
    var color = pixelScanEffect(light,"APC Colorama",[]);
    // Find Add Phase before Mask Layer, then the paired Modify Alpha / Change Empty Pixels
    // switches. Palette controls and group markers can vary between host versions.
    for (i = 1; i < color.numProperties; i++) {
        p = color.property(i);
        if (!phase && p.propertyValueType === PropertyValueType.LAYER_INDEX) {
            p.setValue(id);
            phase = i;
        }
        // Skip Add Phase From, Add Mode and Phase Shift even if AE omits their ranges.
        if (!phase || i <= phase+3 || i+2 > color.numProperties || p.propertyValueType !== PropertyValueType.OneD) { continue; }
        q = color.property(i+1);
        if (pixelScanSwitch(q) && pixelScanSwitch(color.property(i+2)) &&
                (p.hasMax ? p.maxValue > 4 : color.property(i-1).propertyValueType !== PropertyValueType.OneD)) {
            q.setValue(0);
            color.property(i+2).setValue(0);
            modify = true;
            break;
        }
    }
    if (!phase || !modify) { throw new Error("Could not identify Colorama phase and alpha controls in this version of After Effects."); }
    // Map only the rim before both glows, preserving the original footage.
    var tint = pixelScanEffect(light,"ADBE Tritone",[1,palette.high,2,palette.mid,3,palette.low]);
    tint.name = "Pixel Scan Colors";
    tint.enabled = palette.enabled;
    pixelScanEffect(light,"ADBE Glo2",[2,60,3,80,4,glow/100]);
    pixelScanEffect(light,"ADBE Glo2",[2,60,3,200,4,glow/100]);
}

// Approximate a linear amplitude fade using editable stereo dB keyframes.
function pixelScanLevels(cue, mix, frameDuration) {
    var levels = cue.property("ADBE Audio Group").property("ADBE Audio Levels");
    var start = cue.inPoint, end = cue.outPoint;
    var unit = Math.min(frameDuration,(end-start)/Math.max(1,mix.fadeIn+mix.fadeOut));
    function stereo(fraction) {
        var gain = mix.volume*fraction/100;
        var db = gain > 0 ? Math.max(-96,20*Math.log(gain)/Math.LN10) : -96;
        return [db,db];
    }
    function ramp(time, span) {
        var steps = Math.min(8,Math.max(1,Math.round(Math.abs(span)/frameDuration))), j;
        for (j = 0; j <= steps; j++) {
            levels.setValueAtTime(time+span*j/steps,stereo(j/steps));
        }
    }
    if (!mix.fadeIn && !mix.fadeOut) { levels.setValue(stereo(1)); return; }
    if (mix.fadeIn) { ramp(start,mix.fadeIn*unit); }
    if (mix.fadeOut) { ramp(end,-mix.fadeOut*unit); }
}

// One independent sound layer per start time, even when multiple images scan together.
function pixelScanAudio(comp, windows, raw, mix, outputs) {
    var imports = [], sound, cue, starts = {}, i, start, duration, key, missed = false;
    try { sound = flashSound("pixel-scan-readout",raw.extensionRoot,imports); }
    catch (error) { return false; }
    if (!sound) { return false; }
    for (i = 0; i < windows.length; i++) {
        start = windows[i].start;
        duration = windows[i].duration;
        key = String(Math.round(start/comp.frameDuration));
        if (starts[key]) { continue; }
        cue = null;
        try {
            cue = outputs[i].source.layers.add(sound);
            cue.name = "Pixel Scan / Sound";
            cue.stretch = Math.max(1, Math.min(9900,100*duration/sound.duration));
            cue.startTime = 0;
            cue.inPoint = 0;
            cue.outPoint = duration;
            pixelScanLevels(cue,mix,comp.frameDuration);
            cue.audioEnabled = true;
            cue.selected = false;
            outputs[i].audioEnabled = true;
            starts[key] = true;
        } catch (error) {
            missed = true;
            if (cue) { try { cue.remove(); } catch (ignored) {} }
        }
    }
    for (i = imports.length-1; i >= 0; i--) {
        try { if (!imports[i].usedIn.length) { imports[i].remove(); } } catch (ignoredImport) {}
    }
    return !missed;
}

// Hide the source only on the unrevealed side of the scan. A separate effect
// leaves the original trim, audio, opacity keys and expressions intact.
function pixelScanVisibility(src, window, out, made) {
    var boundary = out ? window.start : window.end;
    if (out ? boundary <= src.inPoint : boundary >= src.outPoint) {
        src.enabled = false;
        return;
    }
    if (src.effectsActive === false) { throw new Error("Enable effects on " + src.name + " before applying Pixel Scan."); }
    var gate = pixelScanEffect(src,"ADBE Linear Wipe",[]);
    made.push(gate);
    gate.name = "Pixel Scan / Source visibility";
    var completion = gate.property(1);
    completion.setValueAtTime(src.inPoint,out ? 0 : 100);
    completion.setValueAtTime(boundary,out ? 100 : 0);
    completion.setInterpolationTypeAtKey(1,KeyframeInterpolationType.HOLD,KeyframeInterpolationType.HOLD);
}

function applyPixelScan(raw) {
    return runAction("Apply Pixel Scan", function () {
        var comp = getActiveComp(), layers = getSelectedLayers(comp), targets = [], made = [], outputs = [];
        var o = {
            palette:{
                enabled:raw.customColors === true,
                high:pixelScanColor(raw.high || "#dcff82"),
                mid:pixelScanColor(raw.mid || "#34eaff"),
                low:pixelScanColor(raw.low || "#6534ce")
            },
            frames:pixelScanNumber(raw.frames,1,600,"Duration"),
            amount:pixelScanNumber(raw.amount,0,1000,"Turbulence"),
            columns:pixelScanNumber(raw.columns,1,1000,"Horizontal blocks"),
            rows:pixelScanNumber(raw.rows,1,1000,"Vertical blocks"),
            glow:pixelScanNumber(raw.glow,0,500,"Glow"), out:raw.out, direction:raw.direction
        };
        var mix = raw.sound === true ? {
            volume:pixelScanNumber(raw.volume === undefined ? 100 : raw.volume,0,100,"Volume"),
            fadeIn:pixelScanNumber(raw.fadeIn === undefined ? 3 : raw.fadeIn,0,600,"Fade in"),
            fadeOut:pixelScanNumber(raw.fadeOut === undefined ? 6 : raw.fadeOut,0,600,"Fade out")
        } : null;
        var i, src, start, end, copy, index, logo, rim, base, light, inside, windows = [];
        if (!/^(Right|Left|Down|Up)$/.test(o.direction)) { throw new Error("Choose a scan direction."); }
        for (i = 0; i < layers.length; i++) {
            src = layers[i];
            if (!src.source || !src.hasVideo || src.nullLayer || src.adjustmentLayer || src.hasTrackMatte || src.isTrackMatte || !src.enabled) { continue; }
            if (!src.setTrackMatte) { throw new Error("Pixel Scan requires After Effects 23 or newer."); }
            start = raw.playhead ? comp.time : src.inPoint;
            end = Math.min(src.outPoint,comp.duration,start + o.frames*comp.frameDuration);
            if (start < src.inPoint || end-start < comp.frameDuration-0.000001) { continue; }
            windows.push({start:start,end:end,duration:end-start});
            targets.push(src);
        }
        if (!targets.length) { throw new Error("Select visible image or video layers without existing track mattes. Check the start time is inside the layer."); }
        try {
            for (i = 0; i < targets.length; i++) {
                src = targets[i];
                start = windows[i].start;
                end = windows[i].end;
                copy = src.duplicate();
                made.push(copy);
                if (copy.hasAudio) { copy.audioEnabled = false; }
                index = copy.index;
                logo = comp.layers.precompose([index],"Logo 1 · " + src.name,true);
                made.pop();
                made.push(logo);
                base = comp.layer(index);
                made.push(base);
                // Both generated comps use local zero for the first frame of the scan.
                inside = logo.layer(1);
                inside.startTime = inside.startTime - start;
                inside.inPoint = 0;
                inside.outPoint = windows[i].duration;
                logo.workAreaStart = 0;
                logo.workAreaDuration = windows[i].duration;
                logo.duration = windows[i].duration;
                base.startTime = start;
                base.inPoint = start;
                base.outPoint = end;
                pixelScanMatte(logo,inside,o);
                rim = app.project.items.addComp("Logo 2 · " + src.name,comp.width,comp.height,comp.pixelAspect,windows[i].duration,comp.frameRate);
                made.push(rim);
                pixelScanRim(rim,logo);
                light = comp.layers.add(rim);
                made.push(light);
                light.moveBefore(base);
                light.startTime = start;
                light.inPoint = start;
                light.outPoint = end;
                pixelScanFinish(light,o.glow,o.palette);
                outputs.push(light);
            }
            for (i = 0; i < targets.length; i++) {
                pixelScanVisibility(targets[i],windows[i],o.out,made);
                targets[i].selected = false;
                outputs[i].selected = true;
            }
        } catch (error) {
            for (i = made.length-1; i >= 0; i--) { try { made[i].remove(); } catch (ignored) {} }
            for (i = 0; i < targets.length; i++) { targets[i].enabled = true; targets[i].selected = true; }
            throw error;
        }
        var silent = mix && mix.volume > 0 && !pixelScanAudio(comp,windows,raw,mix,outputs);
        return {message:"Pixel Scan applied to " + targets.length + " layer(s). Edit Sweep in Logo 1 and the effects on Logo 2." +
            (silent ? " Scan sound unavailable for one or more layers." : "") +
            (targets.length < layers.length ? " Skipped " + (layers.length-targets.length) + " incompatible layer(s)." : "")};
    });
}
