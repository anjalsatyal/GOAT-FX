// Plan both sides before writing any native keys. No layer moves or trim changes.
function transitionTransform(layer, name, times, incoming, offset) {
    var prop = bcMotionProperty(layer, name);
    if (!prop || (name === "ADBE Position" && prop.dimensionsSeparated) || prop.numKeys || prop.expressionEnabled || prop.expression) {
        throw new Error(layer.name + ": choose an unanimated, combined " + name.substring(5) + " property.");
    }
    var base = prop.value, edge = 0;
    if (name === "ADBE Position") {
        var sign = incoming ? -1 : 1;
        edge = [base[0] + sign * offset[0], base[1] + sign * offset[1]];
    } else if (name === "ADBE Scale") {
        edge = base.slice(0);
        edge[0] *= 1.35;
        edge[1] *= 1.35;
    }
    return {layer:layer, name:name, times:times, values:incoming ? [edge, base] : [base, edge]};
}

function transitionEffect(layer, preset, times, incoming, pushBlur) {
    var dip = preset.id === "dip", id = dip ? "ADBE Tint" : "ADBE Gaussian Blur 2";
    var group = layer.property("ADBE Effect Parade"), name = "GOAT FX / " + preset.name;
    if (!group || !group.canAddProperty(id) || layer.effectsActive === false) {
        throw new Error(layer.name + ": enable effects and check that " + id + " is available.");
    }
    if (group.property(name)) { throw new Error(layer.name + ": undo or remove the existing " + name + " first."); }
    var peak = dip ? 100 : 45, params = [];
    if (dip) {
        params.push({key:id+"-0001", value:[0,0,0,1]});
        params.push({key:id+"-0002", value:[0,0,0,1]});
    } else {
        params.push({key:id+"-0003", value:true});
    }
    var values = incoming ? [peak,0] : [0,peak];
    if (preset.id === "push") { values = [0,pushBlur,0]; }
    params.push({key:id+(dip ? "-0003" : "-0001"), times:times, values:values});
    return {layer:layer, id:id, name:name, index:0, params:params};
}

function planPushFrame(c, a, b, preset, options, start, end, plans, effects) {
    var direction = GoatFXTransitionData.pushVector(options.direction);
    var offset = [direction[0] * c.width, direction[1] * c.height];
    var times = [start,end], fade;
    plans.push(transitionTransform(a, "ADBE Position", times, false, offset));
    plans.push(transitionTransform(b, "ADBE Position", times, true, offset));
    if (options.fadeIn) {
        fade = transitionTransform(b, "ADBE Opacity", times, true);
        fade.values[0] = fade.values[1] * (1 - options.fadeIn / 100);
        plans.push(fade);
    }
    if (options.blur) {
        times = [start, start + Math.floor((end - start) / (2 * c.frameDuration) + 0.0001) * c.frameDuration, end];
        effects.push(transitionEffect(a, preset, times, false, options.blur));
        effects.push(transitionEffect(b, preset, times, true, options.blur));
    }
}

// Remap only generated layers. Each side plays normally up to its boundary,
// then holds the nearest real frame while the other side is visible.
function transitionSide(wrapper, source, incoming, cut, frame) {
    var layer = wrapper.layers.add(source);
    layer.name = incoming ? "Incoming" : "Outgoing";
    layer.startTime = 0;
    layer.inPoint = 0;
    layer.outPoint = wrapper.duration;
    if (layer.hasAudio) { layer.audioEnabled = false; }
    layer.timeRemapEnabled = true;
    var remap = layer.property("ADBE Time Remapping");
    var edge = incoming ? cut : Math.max(0, cut - frame), i;
    remap.setValueAtTime(0, incoming ? edge : 0);
    remap.setValueAtTime(edge, edge);
    remap.setValueAtTime(wrapper.duration, incoming ? wrapper.duration : edge);
    for (i = 1; i <= remap.numKeys; i++) {
        remap.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    }
    return layer;
}

function transitionExpression(prop, text) {
    if (!prop || !prop.canSetExpression) { throw new Error("This layer cannot link transition timing."); }
    prop.expression = text;
    prop.expressionEnabled = true;
    if (prop.expressionError) { throw new Error("Could not link transition timing: " + prop.expressionError); }
}

function transitionClock(owner) {
    return "var shot = " + owner + ";\n" +
        "var first = shot.inPoint, last = shot.outPoint, cut = (first + last) / 2;\n" +
        "try { var mark = shot.marker.key('CUT').time; if (mark > first && mark < last) cut = mark; } catch (missing) {}\n";
}

function linkTransitionTiming(c, layer, wrapper, plans, effects, sourceCut, sequence) {
    var owner = "thisLayer", i, j, fx, param, remap;
    if (wrapper) {
        // AE updates literal layer references on rename. Give each instance a
        // distinct name so successive pushes have independent controllers.
        owner = "comp(" + JSON.stringify(c.name) + ").layer(" + JSON.stringify(layer.name) + ")";
    }
    // Map the layer's edges to 0 and 1 and CUT to 0.5. The quadratic
    // correction has zero slope at CUT, so both sides cross at the same
    // speed (one cycle per layer duration) even after an asymmetric trim.
    var timing = transitionClock(owner) +
        "var span = last - first, before = time < cut;\n" +
        "var side = before ? cut - first : last - cut;\n" +
        "var u = Math.min(1, Math.abs(time - cut) / side);\n" +
        "var ratio = side / span;\n" +
        "var distance = u * (ratio + (0.5 - ratio) * u);\n";
    var curve = timing +
        "var a = key(1).time, b = key(numKeys).time;\n" +
        "var pivot = numKeys === 3 ? key(2).time : (a + b) / 2;\n" +
        "valueAtTime(pivot + 2 * distance * ((before ? a : b) - pivot));";
    if (sequence) {
        // Retime the entire strip, including its sound cues, from the same CUT curve.
        transitionExpression(layer.property("ADBE Time Remapping"), timing +
            "thisLayer.source.duration * (0.5 + (before ? -distance : distance));");
    } else if (!layer.adjustmentLayer) {
        // Dragging the entire overlay must also keep the scene in sync.
        transitionExpression(layer.property("ADBE Time Remapping"), "time;");
    }
    if (wrapper) {
        // The scene copy is sampled in main-comp time. Sliding the overlay
        // to realign CUT must not also slide the edit inside that copy.
        var origin = "var shot = " + owner + ", edit = " + sourceCut + ";\n" +
            "var coversEdit = shot.inPoint <= edit && edit < shot.outPoint;\n" +
            "var split = coversEdit ? edit : edit + shot.startTime;\n";
        for (i = 1; i <= 2; i++) {
            remap = wrapper.layer(i).property("ADBE Time Remapping");
            transitionExpression(remap, origin + (i === 1 ?
                "Math.min(thisComp.duration - thisComp.frameDuration, Math.max(time, split));" :
                "Math.max(0, Math.min(time, split - thisComp.frameDuration));"));
        }
    }
    for (i = 0; i < plans.length; i++) {
        transitionExpression(bcMotionProperty(plans[i].layer, plans[i].name), curve);
    }
    for (i = 0; i < effects.length; i++) {
        fx = effects[i];
        for (j = 0; j < fx.params.length; j++) {
            param = fx.params[j];
            if (param.times) {
                transitionExpression(fx.layer.property("ADBE Effect Parade").property(fx.index).property(param.key), curve);
            }
        }
    }
}

// Fit the sound once in local time. The outer CUT remap then drives audio and picture together.
function transitionSoundLayer(sequence, cue, start, duration) {
    var audio = sequence.layers.add(cue);
    try {
        audio.stretch = Math.max(1, Math.min(9900,100*duration/cue.duration));
        audio.startTime = start;
        audio.inPoint = start;
        audio.outPoint = start+duration;
        audio.audioEnabled = true;
        return audio;
    } catch (error) { audio.remove(); throw error; }
}

function transitionSoundComp(c, preset, options, duration, imports, skipped) {
    var seq, cue;
    if (!preset.soundLabel || !options.sound) { return null; }
    try {
        var asset = "transition-" + preset.id;
        if (preset.id === "push") {
            if (options.direction === "right") { asset += "-right"; }
            if (options.direction === "top" || options.direction === "bottom") { asset += "-vertical"; }
        }
        cue = flashSound(asset,options.extensionRoot,imports);
        if (!cue) { throw new Error("Missing audio"); }
        seq = app.project.items.addComp("GOAT FX / " + preset.name + " / Mix",c.width,c.height,c.pixelAspect,duration,c.frameRate);
        seq.parentFolder = c.parentFolder;
        transitionSoundLayer(seq,cue,0,duration);
        return seq;
    } catch (error) {
        if (seq) { seq.remove(); }
        if (imports.length && !imports[0].usedIn.length) { imports[0].remove(); imports.pop(); }
        skipped.push(preset.soundLabel);
        return null;
    }
}

// Direct edits have no visual overlay. Give their cue an independent trimmable CUT layer.
function directTransitionSound(c, preset, options, start, end, cut) {
    var imports = [], skipped = [], layer, seq = transitionSoundComp(c,preset,options,end-start,imports,skipped);
    if (seq) {
        try {
            layer = c.layers.add(seq);
            layer.name = "GOAT FX / " + preset.name + " / Sound";
            layer.startTime = start;
            layer.timeRemapEnabled = true;
            layer.inPoint = start;
            layer.outPoint = end;
            layer.audioEnabled = true;
            layer.property("ADBE Marker").setValueAtTime(cut,new MarkerValue("CUT"));
            linkTransitionTiming(c,layer,null,[],[],cut,seq);
            layer.selected = false;
            return "";
        } catch (error) {
            if (layer) { layer.remove(); }
            seq.remove();
        }
    }
    if (imports.length && !imports[0].usedIn.length) { imports[0].remove(); }
    return " Audio unavailable.";
}

// Presets supply native animation plans only. The shared application path
// owns source sampling, layer trims, CUT, timing expressions and rollback.
function planPlayheadPreset(preset, options, layer, windowTimes, plans, effects, wrapper) {
    var start = windowTimes[0], end = windowTimes[2], plan, shots;
    // Frame cuts are timed entirely by the sequence remap.
    if (preset.steps || preset.id === "gridReveal") { return; }
    if (preset.id === "push") {
        shots = wrapper;
        planPushFrame(shots, shots.layer(2), shots.layer(1), preset, options, start, end, plans, effects);
    } else if (preset.cue) {
        var mid = (start + end) / 2, width = (end - start) / preset.frames;
        effects.push({layer:layer,id:"ADBE Brightness & Contrast 2",name:"GOAT FX / Cut flash",index:0,
            params:[{key:"ADBE Brightness & Contrast 2-0001",times:[start,mid-width,mid,mid+width,end],
                values:[0,0,preset.id === "filmBurn" ? 88 : 40,0,0]}]});
    } else if (preset.id === "flashSlide") {
        var tail = Math.min(2 * layer.source.frameDuration, (end - start) / 4);
        plans.push({layer:layer, name:"ADBE Opacity", times:[start,start + tail,end - tail,end], values:[100,100,100,0]});
    } else if (preset.id === "dissolve") {
        plans.push(transitionTransform(wrapper.layer(1), "ADBE Opacity", [start,end], true));
    } else if (preset.id === "zoom") {
        plan = transitionTransform(layer, "ADBE Scale", windowTimes, false);
        plan.values.push(plan.values[0]);
        plans.push(plan);
    } else if (preset.id === "dip" || preset.id === "blur") {
        plan = transitionEffect(layer, preset, windowTimes, false);
        plan.params[plan.params.length - 1].values.push(0);
        effects.push(plan);
    } else {
        throw new Error("No animation plan for " + preset.name + ".");
    }
}

function applyPlayheadTransition(c, preset, options) {
    var frame = c.frameDuration, count = Math.round(c.duration / frame);
    var at = Math.max(0, Math.min(count - 1, Math.round(c.time / frame)));
    var size = Math.min(options.frames, count);
    var first = Math.max(0, Math.min(count - size, at - Math.floor(size / 2)));
    var start = first * frame, end = Math.min(c.duration, (first + size) * frame), cut = at * frame;
    var middle = Math.max(first + 1, Math.min(first + size - 1, at)) * frame;
    var original = c.selectedLayers, solo = false, i, source, wrapper, layer;
    var name = "GOAT FX / " + preset.name, plans = [], effects = [];
    var sequence, imports = [], skipped = [], settings;
    if (preset.source === "sequence") {
        settings = GoatFXTransitionData.sequenceSettings(preset, options);
        settings.extensionRoot = options.extensionRoot;
        if (size < options.frames) { throw new Error("Shorten the transition to fit the composition."); }
    }
    if (preset.source === "shots" || preset.cue || options.sound) {
        var suffix = 2;
        while (c.layers.byName(name)) { name = "GOAT FX / " + preset.name + " " + suffix++; }
    }
    if (size < 2) { throw new Error("Use a composition at least two frames long."); }
    for (i = 1; i <= c.numLayers; i++) {
        if (c.layer(i).solo) { solo = true; break; }
    }
    try {
        sequence = transitionSoundComp(c,preset,options,size*frame,imports,skipped);
        if (preset.source === "adjustment") {
            if (sequence) {
                source = sequence.layers.addSolid([1,1,1],name,c.width,c.height,c.pixelAspect,sequence.duration).source;
                layer = c.layers.add(sequence);
                layer.timeRemapEnabled = true;
            } else {
                layer = c.layers.addSolid([1,1,1], name, c.width, c.height, c.pixelAspect, c.duration);
                source = layer.source;
            }
            layer.adjustmentLayer = true;
        } else if (preset.source === "scene" || preset.source === "shots" || settings) {
            // Duplicate before adding the overlay so the scene never references itself.
            source = c.duplicate();
            source.name = name + " / Scene";
            if (preset.source === "shots") {
                wrapper = app.project.items.addComp(name, c.width, c.height, c.pixelAspect, c.duration, c.frameRate);
                wrapper.parentFolder = c.parentFolder;
                transitionSide(wrapper, source, false, cut, frame);
                transitionSide(wrapper, source, true, cut, frame);
            }
            if (settings) {
                sequence = app.project.items.addComp(name, c.width, c.height, c.pixelAspect, (preset.steps ? preset.frames : size) * frame, c.frameRate);
                sequence.parentFolder = c.parentFolder;
                if (preset.id === "flashSlide") { buildFlashSlide(sequence, source, start, settings, imports, skipped); }
            }
            layer = c.layers.add(sequence || wrapper || source);
            layer.timeRemapEnabled = true;
        } else {
            throw new Error("Unknown transition source for " + preset.name + ".");
        }
        layer.name = name;
        layer.startTime = sequence ? start : 0;
        layer.inPoint = start;
        layer.outPoint = end;
        layer.moveToBeginning();
        if (sequence && !settings && !layer.adjustmentLayer) {
            filmImage(sequence,wrapper || source,filmSourceClock(c,layer),"Scene");
        }
        if (preset.cue) { buildFilmTransition(c, layer, sequence, source, preset, settings, imports, skipped, cut); }
        if (layer.hasAudio) {
            layer.audioEnabled = !!(sequence && (!settings || (settings.sound && skipped.length < (preset.cue ? 1 : 2))));
        }
        if (solo) { layer.solo = true; }
        layer.property("ADBE Marker").setValueAtTime(cut, new MarkerValue("CUT"));
        planPlayheadPreset(preset, options, layer, [start,middle,end], plans, effects, wrapper);
        bcMotionCommit(plans, effects, [], wrapper || c, false);
        linkTransitionTiming(c, layer, wrapper, plans, effects, cut, sequence);
        for (i = 0; i < original.length; i++) { original[i].selected = false; }
        layer.selected = true;
        return {message:"Applied " + preset.name + " at the playhead · " + size + " frames. Undo once to restore." +
            (skipped.length ? " Audio unavailable: " + skipped.join(" and ") + "." : "")};
    } catch (error) {
        // Only resources created in this invocation can be removed.
        try { if (layer) { layer.remove(); } } catch (layerError) {}
        try { if (wrapper) { wrapper.remove(); } } catch (wrapperError) {}
        try { if (sequence) { sequence.remove(); } } catch (sequenceError) {}
        try { if (source) { source.remove(); } } catch (sourceError) {}
        for (i = imports.length - 1; i >= 0; i--) {
            try { if (!imports[i].usedIn.length) { imports[i].remove(); } } catch (audioError) {}
        }
        for (i = 0; i < original.length; i++) {
            try { original[i].selected = true; } catch (selectionError) {}
        }
        throw error;
    }
}

function applyBasicTransition(options) {
    return runAction("Apply Transition", function () {
        var preset = GoatFXTransitionData.validate(options), c = getActiveComp(), layers = c.selectedLayers;
        if (options.target !== "layers") { return applyPlayheadTransition(c, preset, options); }
        if (layers.length !== 2) { throw new Error("Select exactly two layers in the active composition."); }
        var a = layers[0], b = layers[1], i, layer;
        if (a.inPoint > b.inPoint || (a.inPoint === b.inPoint && a.index < b.index)) {
            a = layers[1]; b = layers[0];
        }
        for (i = 0; i < 2; i++) {
            layer = layers[i];
            bcMotionVisual(layer);
            if (layer.locked || !layer.enabled || layer.adjustmentLayer || layer.threeDLayer || layer.parent) {
                throw new Error(layer.name + ": use unlocked, visible, unparented 2D shots.");
            }
        }
        var frame = c.frameDuration, length = options.frames * frame, epsilon = frame / 1000;
        var overlap = a.outPoint - b.inPoint, incomingAbove = b.index < a.index;
        var start, end, cut, times, plans = [], effects = [];
        if (a.outPoint > b.outPoint + epsilon) { throw new Error("End the first shot before the second shot ends."); }
        if (preset.source === "shots") {
            if (overlap + epsilon < length) { throw new Error("Overlap the two layers by at least " + options.frames + " frames for " + preset.name + "."); }
            start = b.inPoint + Math.floor((overlap - length + epsilon) / (2 * frame)) * frame;
            end = start + length;
        } else {
            if (Math.abs(overlap) > epsilon) { throw new Error("Align the first layer’s end with the second layer’s start for " + preset.name + "."); }
            cut = b.inPoint;
            start = cut - Math.floor(options.frames / 2) * frame;
            end = start + length;
        }
        if (start < Math.max(0, a.inPoint) - epsilon || end > Math.min(c.duration, b.outPoint) + epsilon) {
            throw new Error("Shorten the duration or give both shots more room in the composition.");
        }
        if (preset.id === "dissolve") {
            // Fade only the upper shot to avoid darkening the midpoint.
            plans.push(transitionTransform(incomingAbove ? b : a, "ADBE Opacity", [start,end], incomingAbove));
        } else if (preset.id === "push") {
            planPushFrame(c, a, b, preset, options, start, end, plans, effects);
        } else {
            for (i = 0; i < 2; i++) {
                layer = i ? b : a;
                times = i ? [cut,end] : [start,cut];
                if (preset.id === "zoom") {
                    plans.push(transitionTransform(layer, "ADBE Scale", times, i === 1));
                } else {
                    effects.push(transitionEffect(layer, preset, times, i === 1));
                }
            }
        }
        bcMotionCommit(plans, effects, [], c, false);
        var note = options.sound ? directTransitionSound(c,preset,options,start,end,cut === undefined ? (start+end)/2 : cut) : "";
        return {message:"Applied " + preset.name + " · " + options.frames + " frames. Undo once to restore." + note};
    });
}
