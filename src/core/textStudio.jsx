// Studio orchestration. No ScriptUI objects belong in this module.
var tasPreviewItem = null;
var tasPreviewOrigin = null;
var tasLastApply = null;
var tasLinkSerial = 0;
function tasSource(layer) { var text = layer.property("ADBE Text Properties"); return text ? text.property("ADBE Text Document") : null; }
function tasNumber(value, label, min, max) {
    var n = Number(value);
    if (!isFinite(n) || n < min || n > max || String(value).replace(/\s/g, "") === "") { throw new Error(label + " must be between " + min + " and " + max + "."); }
    return n;
}
function tasColor(hex) {
    hex = String(hex).replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) { throw new Error("Use a six-digit hex color, such as 5CE1E6."); }
    return colorToRGB(parseInt(hex, 16));
}
function tasValidate(options, comp, creationOnly, edgeTiming) {
    var o = tasCopy(options);
    var preset = tasFindPreset(o.preset);
    if (!tasContains(preset.modes, o.mode)) { throw new Error("Choose a supported segmentation mode for " + preset.name + "."); }
    var fields = {
        duration: [0.001, 10800], stagger: [0, 100], startOffset: [-10800, 10800], endOffset: [0, 10800], intensity: [0, 300], seed: [0, 999999],
        fontSize: [1, 1000], strokeWidth: [0, 100], tracking: [-1000, 1000], leading: [0, 2000], boxWidth: [1, 30000], boxHeight: [1, 30000],
        distance: [0, 3000], angle: [-720, 720], frequency: [0.01, 60], overshoot: [0, 80], damping: [1, 15], depth: [0, 3000], sections: [2, 20],
        trackingFrom: [-1000, 1000], trackingTo: [-1000, 1000], softness: [0, 200], contrast: [0.1, 5], beamWidth: [1, 2000], blur: [0, 100], glow: [0, 10], density: [2, 40], speed: [1, 3000], spacing: [0, 2000], repetitions: [2, 40]
    };
    var key;
    for (key in fields) { if (fields.hasOwnProperty(key)) { o[key] = tasNumber(o[key], key, fields[key][0], fields[key][1]); } }
    var colors = ["fill", "stroke", "colorA", "colorB", "colorC", "colorD"];
    var i;
    for (i = 0; i < colors.length; i++) { tasColor(o[colors[i]]); }
    if (!tasContains(["Seconds", "Frames"], o.units) || !tasContains(["Entrance", "Exit", "Entrance + Exit", "Loop"], o.phase) ||
        !tasContains(["Forward", "Reverse", "Left", "Right", "Top", "Bottom", "Outward", "Inward"], o.direction) ||
        !tasContains(["Smooth", "Linear", "Snappy"], o.easing)) { throw new Error("Choose valid timing controls."); }
    if (!creationOnly && !edgeTiming && o.phase === "Loop" && preset.tags.indexOf("Loop") < 0) { throw new Error("This preset does not support continuous animation. Choose Entrance or Exit."); }
    if (!creationOnly && !edgeTiming && o.preset === "marquee" && o.phase !== "Loop") { throw new Error("Marquee uses Loop timing. Choose Loop."); }
    if (!String(o.alphabet).length) { throw new Error("The scramble alphabet cannot be empty."); }
    o.seconds = o.units === "Frames" ? o.duration / comp.frameRate : o.duration;
    o.seconds = Math.max(comp.frameDuration, Math.round(o.seconds / comp.frameDuration) * comp.frameDuration);
    o.start = Math.round((comp.time + o.startOffset) / comp.frameDuration) * comp.frameDuration;
    if (!edgeTiming && (o.start < 0 || o.start >= comp.duration || (!creationOnly && o.phase !== "Loop" && o.start + o.seconds > comp.duration + 0.000001))) { throw new Error("The animation must fit within the active composition. Move the playhead or shorten its duration."); }
    o.text = String(o.text).replace(/\r\n/g, "\r").replace(/\n/g, "\r");
    if (o.target === "New text" && !/\S/.test(o.text)) { throw new Error("Paste or type some text first."); }
    if (o.text.length > 3000) { throw new Error("Use at most 3000 characters per operation to keep text animation responsive."); }
    return o;
}
function tasActiveComp() {
    var active = app.project ? app.project.activeItem : null;
    if (active instanceof CompItem) {
        if (tasPreviewItem && active === tasPreviewItem && tasPreviewOrigin) { return tasPreviewOrigin; }
        return active;
    }
    return null;
}
function tasStatus() {
    try {
        var comp = tasActiveComp();
        if (!comp) { return "No active comp • enable Create comp if needed"; }
        return comp.name + " • " + comp.frameRate + " fps • " + comp.selectedLayers.length + " selected";
    } catch (error) { return "Select a composition and refresh."; }
}
function tasNewTransaction() { return {layers: [], items: [], snapshots: [], notices: [], expressions: [], addedKeys: [], repairedKeys: []}; }
function tasSnapshot(tx, layer) {
    var source = tasSource(layer);
    var snap = {layer: layer, effects: layer.property("ADBE Effect Parade").numProperties,
        masks: layer.property("ADBE Mask Parade").numProperties,
        animators: layer.property("ADBE Text Properties").property("ADBE Text Animators").numProperties,
        comment: layer.comment, inPoint: layer.inPoint, outPoint: layer.outPoint, motionBlur: layer.motionBlur, threeD: layer.threeDPerChar, threeDLayer: layer.threeDLayer,
        sourceExpression: source.expression, sourceEnabled: source.expressionEnabled,
        positionExpression: layer.property("ADBE Transform Group").property("ADBE Position").expression,
        positionEnabled: layer.property("ADBE Transform Group").property("ADBE Position").expressionEnabled};
    tx.snapshots.push(snap);
}
function tasRollback(tx) {
    var i;
    var j;
    for (i = tx.addedKeys.length - 1; i >= 0; i--) {
        try { var added = tx.addedKeys[i]; added.property.removeKey(added.property.nearestKeyIndex(added.time)); }
        catch (keyError) { /* Continue restoring the remaining changes. */ }
    }
    for (i = tx.repairedKeys.length - 1; i >= 0; i--) {
        try { var repaired = tx.repairedKeys[i]; repaired.property.setValueAtTime(repaired.time, repaired.value); }
        catch (repairError) { /* Continue restoring the remaining changes. */ }
    }
    for (i = tx.snapshots.length - 1; i >= 0; i--) {
        try {
            var s = tx.snapshots[i];
            var groups = [s.layer.property("ADBE Effect Parade"), s.layer.property("ADBE Mask Parade"), s.layer.property("ADBE Text Properties").property("ADBE Text Animators")];
            var counts = [s.effects, s.masks, s.animators];
            for (j = 0; j < groups.length; j++) { while (groups[j].numProperties > counts[j]) { groups[j].property(groups[j].numProperties).remove(); } }
            var source = tasSource(s.layer);
            source.expression = s.sourceExpression;
            if (s.sourceExpression) { source.expressionEnabled = s.sourceEnabled; }
            s.layer.property("ADBE Transform Group").property("ADBE Position").expression = s.positionExpression;
            if (s.positionExpression) { s.layer.property("ADBE Transform Group").property("ADBE Position").expressionEnabled = s.positionEnabled; }
            s.layer.comment = s.comment; s.layer.motionBlur = s.motionBlur; s.layer.threeDPerChar = s.threeD; s.layer.threeDLayer = s.threeDLayer;
            s.layer.inPoint = s.inPoint; s.layer.outPoint = s.outPoint;
        } catch (error) { /* Continue restoring other resources. */ }
    }
    for (i = tx.expressions.length - 1; i >= 0; i--) {
        try {
            var previous = tx.expressions[i];
            previous.property.expression = previous.expression;
            previous.property.expressionEnabled = previous.enabled;
        } catch (expressionError) { /* Continue restoring the remaining changes. */ }
    }
    for (i = tx.layers.length - 1; i >= 0; i--) { try { tx.layers[i].remove(); } catch (layerError) { /* Already removed. */ } }
    for (i = tx.items.length - 1; i >= 0; i--) { try { tx.items[i].remove(); } catch (itemError) { /* Already removed. */ } }
}
function tasNotice(tx, message) { if (!tasContains(tx.notices, message)) { tx.notices.push(message); } }
function tasTypography(layer, o, tx) {
    var source = tasSource(layer);
    var doc = source.value;
    doc.text = o.text; doc.fontSize = o.fontSize;
    if (o.font) {
        try { doc.font = o.font; } catch (fontError) { tasNotice(tx, "Requested font is unavailable; AE's current font was used."); }
    }
    doc.applyFill = true; doc.fillColor = tasColor(o.fill); doc.applyStroke = o.strokeWidth > 0;
    if (o.strokeWidth > 0) { doc.strokeColor = tasColor(o.stroke); doc.strokeWidth = o.strokeWidth; }
    if (o.preset === "neon" && o.outline) { doc.applyStroke = true; doc.strokeColor = tasColor(o.colorA); doc.strokeWidth = Math.max(2, o.strokeWidth); }
    doc.tracking = o.tracking; doc.autoLeading = o.leading === 0;
    if (o.leading > 0) { doc.leading = o.leading; }
    doc.justification = o.alignment === "Left" ? ParagraphJustification.LEFT_JUSTIFY : (o.alignment === "Right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY);
    try { doc.fauxBold = !!o.bold; } catch (weightError) { if (o.bold) { tasNotice(tx, "This AE version cannot set faux bold; choose a bold PostScript font instead."); } }
    source.setValue(doc);
    var bounds = layer.sourceRectAtTime(o.start, false);
    var anchor = o.anchor === "Top left" ? [bounds.left, bounds.top, 0] : [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2, 0];
    tasSetValue(layer.property("ADBE Transform Group").property("ADBE Anchor Point"), anchor);
    tasSetValue(layer.property("ADBE Transform Group").property("ADBE Position"), [layer.containingComp.width / 2, layer.containingComp.height / 2, 0]);
}
function tasCreateText(comp, o, tx) {
    var layer = o.box ? comp.layers.addBoxText([o.boxWidth, o.boxHeight], o.text) : comp.layers.addText(o.text);
    tx.layers.push(layer);
    layer.name = TAS_PREFIX + o.text.replace(/[\r\n]/g, " ").substr(0, 42);
    applyLabel(layer, "text");
    tasTypography(layer, o, tx);
    return layer;
}
function tasGetSelection(comp, edgeTiming) {
    var selected = comp.selectedLayers;
    var i;
    if (!selected.length) { throw new Error("Select at least one unlocked text layer, or choose New text."); }
    if (selected.length > 20) { throw new Error("Animate at most 20 selected text layers per operation."); }
    for (i = 0; i < selected.length; i++) {
        if (selected[i].locked || !tasSource(selected[i])) { throw new Error("Selection contains locked or non-text layers. Select only unlocked text layers; no layers were changed."); }
        var managedEdge = edgeTiming && selected[i].comment.indexOf(TAS_MARKER) >= 0;
        if (!managedEdge && selected[i].comment.indexOf(TAS_MARKER) >= 0) { throw new Error("This selection already has a Studio animation. Use In or Out to add its missing edge, or Undo before replacing the preset."); }
        var groups = [tasEffects(selected[i]), tasAnimators(selected[i]), selected[i].property("ADBE Mask Parade")];
        var groupIndex;
        var propertyIndex;
        for (groupIndex = 0; groupIndex < groups.length; groupIndex++) {
            for (propertyIndex = 1; propertyIndex <= groups[groupIndex].numProperties; propertyIndex++) {
                if (!managedEdge && groups[groupIndex].property(propertyIndex).name.indexOf(TAS_PREFIX) === 0) { throw new Error("A selected layer already contains Studio controls. Select the original or undo the prior animation to avoid overwriting named resources."); }
            }
        }
        var text = tasSource(selected[i]).value.text;
        if (!/\S/.test(text)) { throw new Error("A selected text layer is empty."); }
        if (text.length > 3000) { throw new Error("A selected text layer exceeds the 3000-character operation limit."); }
    }
    return selected;
}
function tasCheckWindow(layer, o) {
    if (o.start < layer.inPoint - 0.000001 || o.start >= layer.outPoint || (o.phase !== "Loop" && o.start + o.seconds > layer.outPoint + 0.000001)) { throw new Error(layer.name + ": animation falls outside the layer in/out points."); }
    if (o.phase === "Entrance + Exit" && layer.outPoint - o.endOffset - o.seconds < o.start + o.seconds) {
        throw new Error(layer.name + ": entrance and exit would overlap. Reduce duration or end offset.");
    }
}
function tasTimingKeys(layer, o) {
    if (o.phase === "Exit") { return [[o.start, 100], [o.start + o.seconds, 0]]; }
    if (o.phase === "Entrance + Exit") { return [[o.start, 0], [o.start + o.seconds, 100], [layer.outPoint - o.endOffset - o.seconds, 100], [layer.outPoint - o.endOffset, 0]]; }
    if (o.phase === "Loop") { return [[o.start, 100]]; }
    return [[o.start, 0], [o.start + o.seconds, 100]];
}
// Resolve each layer independently; edge actions ignore the playhead and offsets.
function tasLayerEdgeOptions(layer, options, edge) {
    var o = tasCopy(options);
    // ExtendScript associates unparenthesized nested ternaries incorrectly.
    if (edge === "in") { o.phase = "Entrance"; }
    else if (edge === "out") { o.phase = "Exit"; }
    else { o.phase = "Entrance + Exit"; }
    o.start = edge === "out" ? layer.outPoint - o.seconds : layer.inPoint;
    o.startOffset = 0; o.endOffset = 0;
    tasCheckWindow(layer, o);
    return o;
}
// Extend the existing system instead of adding conflicting controls/animators.
function tasRememberEdges(layer, edges) {
    layer.comment = "[BokaChoda Text Edges " + edges + "]\n" + layer.comment.replace(/\[BokaChoda Text Edges (in|out|both)\]\r?\n?/g, "");
}
function tasComplementEdge(layer, o, edge) {
    if (layer.comment.indexOf(TAS_MARKER) < 0) { return null; }
    if (layer.comment.indexOf(TAS_MARKER + " auxiliary") >= 0) { throw new Error("Select the original animated text, not its generated helper layer."); }
    if (layer.comment.indexOf("[BokaChoda Text Mixed Edges]") >= 0) { return {completed: true}; }
    var lines = layer.comment.split(/\r?\n/);
    var mixed = !tasContains(lines, TAS_MARKER + " " + o.preset);
    var effect = tasEffects(layer).property(TAS_PREFIX + "Progress");
    var progress = effect ? effect.property(1) : null;
    if (!progress || progress.expression) { throw new Error("The preset's Progress control is missing or has a custom expression. Restore it before adding an edge."); }
    var remembered = /\[BokaChoda Text Edges (in|out|both)\]/.exec(layer.comment);
    var tolerance = Math.max(0.000001, layer.containingComp.frameDuration / 2);
    if (progress.numKeys === 4 && ((remembered && remembered[1] === "both") ||
        (Math.abs(progress.keyTime(1) - layer.inPoint) < tolerance && Math.abs(progress.keyTime(4) - layer.outPoint) < tolerance))) { return []; }
    if (progress.numKeys !== 2) { throw new Error("This preset has custom timing. Restore its original edge keys before adding an edge."); }
    var oldStart = progress.keyTime(1), oldEnd = progress.keyTime(2);
    var atStart = Math.abs(oldStart - layer.inPoint) < tolerance;
    var atEnd = Math.abs(oldEnd - layer.outPoint) < tolerance;
    var existing = remembered ? remembered[1] : "";
    // Older installations have no edge metadata. Prefer actual placement over
    // exact native numeric values (which may be rounded or host-wrapped).
    if (!existing && atStart !== atEnd) { existing = atStart ? "in" : "out"; }
    if (!existing) {
        var first = Number(progress.keyValue(1)), last = Number(progress.keyValue(2));
        if (isFinite(first) && isFinite(last) && Math.abs(last - first) > 0.000001) { existing = last > first ? "in" : "out"; }
    }
    if (existing !== "in" && existing !== "out") { throw new Error("Cannot identify the existing edge from its timing. Restore the preset's original two Progress keys."); }
    if (edge === existing) { return []; }
    if (mixed && edge === "both") { throw new Error("This layer already has an edge. Choose In or Out to add a different style at its missing edge."); }
    var incoming = existing === "in", outgoing = !incoming;
    var legacyReversed = incoming && Number(progress.keyValue(1)) > Number(progress.keyValue(2));
    var start = incoming ? layer.outPoint - o.seconds : layer.inPoint;
    var end = start + o.seconds;
    if ((incoming && start <= oldEnd) || (outgoing && end >= oldStart)) { throw new Error("The entrance and exit need a gap. Shorten the new duration or lengthen the layer."); }
    var layers = [layer], link = /\[BokaChoda Text Link [^\]]+\]/.exec(layer.comment), i;
    if (link) {
        for (i = 1; i <= layer.containingComp.numLayers; i++) {
            var candidate = layer.containingComp.layer(i);
            if (candidate !== layer && candidate.comment.indexOf(link[0]) >= 0 && candidate.comment.indexOf(TAS_MARKER + " auxiliary") >= 0) {
                if (candidate.locked) { throw new Error("Unlock the preset's helper layers before adding the other edge."); }
                layers.push(candidate);
            }
        }
    } else if (mixed || tasContains(["glitch", "neon", "wipe", "marquee"], o.preset)) {
        // Older builds did not identify which main layer owns an echo/strip copy.
        // Never guess and retime another animation's helper layers.
        for (i = 1; i <= layer.containingComp.numLayers; i++) {
            var legacy = layer.containingComp.layer(i);
            if (legacy.comment.indexOf(TAS_MARKER + " auxiliary") >= 0 && !/\[BokaChoda Text Link [^\]]+\]/.test(legacy.comment)) {
                throw new Error("This older preset has unlinked helper layers. Undo and reapply it once with this update; then In and Out can be added separately.");
            }
        }
    }
    if (mixed) { return {mixed: true, layers: layers, incoming: incoming, start: start, end: end}; }
    var additions = [];
    function collect(property) {
        var k;
        if (property.numProperties) { for (k = 1; k <= property.numProperties; k++) { collect(property.property(k)); } }
        else if (property.numKeys && !property.expression) {
            for (k = 1; k <= property.numKeys; k++) {
                var time = property.keyTime(k);
                if (time < oldStart - 0.000001 || time > oldEnd + 0.000001) { throw new Error("The preset has custom keyframes outside its original edge. Undo those timing edits before adding an edge."); }
                // A broken legacy In is still an Out curve. Copy it forward
                // for the new Out; tasUpgradeProgress repairs the original In.
                var fraction = legacyReversed ? (time - oldStart) / (oldEnd - oldStart) : (oldEnd - time) / (oldEnd - oldStart);
                var addition = {property: property, time: start + fraction * (end - start), value: property.keyValue(k)};
                if (typeof property.keyInInterpolationType === "function") {
                    addition.inType = legacyReversed ? property.keyInInterpolationType(k) : property.keyOutInterpolationType(k);
                    addition.outType = legacyReversed ? property.keyOutInterpolationType(k) : property.keyInInterpolationType(k);
                    addition.inEase = legacyReversed ? property.keyInTemporalEase(k) : property.keyOutTemporalEase(k);
                    addition.outEase = legacyReversed ? property.keyOutTemporalEase(k) : property.keyInTemporalEase(k);
                }
                additions.push(addition);
            }
        }
    }
    for (i = 0; i < layers.length; i++) {
        var groups = [tasEffects(layers[i]), tasAnimators(layers[i]), layers[i].property("ADBE Mask Parade")], g, j;
        for (g = 0; g < groups.length; g++) {
            for (j = 1; j <= groups[g].numProperties; j++) {
                var property = groups[g].property(j);
                if (property.name.indexOf(TAS_PREFIX) === 0) { collect(property); }
            }
        }
    }
    additions.layers = layers;
    return additions;
}
function tasApplyComplement(additions, tx) {
    var i;
    for (i = 0; additions.layers && i < additions.layers.length; i++) { tasSnapshot(tx, additions.layers[i]); }
    for (i = 0; i < additions.length; i++) {
        var added = additions[i];
        added.property.setValueAtTime(added.time, added.value);
        tx.addedKeys.push(added);
        var index = added.property.nearestKeyIndex(added.time);
        added.property.setInterpolationTypeAtKey(index, added.inType || KeyframeInterpolationType.LINEAR, added.outType || KeyframeInterpolationType.LINEAR);
        if (added.inEase && added.inType === KeyframeInterpolationType.BEZIER && added.outType === KeyframeInterpolationType.BEZIER) {
            added.property.setTemporalEaseAtKey(index, added.inEase, added.outEase);
        }
    }
    for (i = 0; additions.layers && i < additions.layers.length; i++) { tasRememberEdges(additions.layers[i], "both"); }
}
// Different styles keep independent native resources on two non-overlapping
// text segments. The original segment retains all of its editable animation.
function tasApplyMixedEdge(layer, o, plan, tx) {
    var copy = layer.duplicate();
    tx.layers.push(copy);
    copy.name = layer.name + " / " + (plan.incoming ? "Out" : "In") + " / " + tasFindPreset(o.preset).name;
    var groups = [tasEffects(copy), tasAnimators(copy), copy.property("ADBE Mask Parade")], g, j;
    for (g = 0; g < groups.length; g++) {
        for (j = groups[g].numProperties; j >= 1; j--) {
            if (groups[g].property(j).name.indexOf(TAS_PREFIX) === 0) { groups[g].property(j).remove(); }
        }
    }
    var source = tasSource(copy), position = copy.property("ADBE Transform Group").property("ADBE Position");
    if (String(source.expression).indexOf(TAS_PREFIX) >= 0) { source.expression = ""; }
    if (String(position.expression).indexOf(TAS_PREFIX) >= 0) { position.expression = ""; }
    var comments = layer.comment.split(/\r?\n/), kept = [];
    for (j = 0; j < comments.length; j++) { if (comments[j].indexOf("[BokaChoda Text ") !== 0) { kept.push(comments[j]); } }
    copy.comment = kept.join("\n");
    var firstHelper = tx.layers.length;
    tasBuildAnimation({layer: copy, comp: layer.containingComp, o: o, tx: tx});
    var link = "[BokaChoda Text Link " + new Date().getTime() + "-" + (++tasLinkSerial) + "]";
    copy.comment += "\n" + link + "\n" + TAS_MARKER + " " + o.preset;
    copy.motionBlur = o.motionBlur;
    var split = plan.incoming ? plan.start : plan.end;
    // Mutate existing ranges only after the new style has built successfully.
    for (j = 0; j < plan.layers.length; j++) {
        tasSnapshot(tx, plan.layers[j]);
        if (plan.incoming) { plan.layers[j].outPoint = split; }
        else { plan.layers[j].inPoint = split; }
        tasRememberEdges(plan.layers[j], "both");
        plan.layers[j].comment += "\n[BokaChoda Text Mixed Edges]";
    }
    if (plan.incoming) { copy.inPoint = split; } else { copy.outPoint = split; }
    for (j = firstHelper; j < tx.layers.length; j++) {
        tx.layers[j].comment += "\n" + link;
        if (plan.incoming) { tx.layers[j].inPoint = split; } else { tx.layers[j].outPoint = split; }
    }
    // Both segments are complete; repeated edge clicks cannot stack another style.
    tasRememberEdges(copy, "both");
    copy.comment += "\n[BokaChoda Text Mixed Edges]";
    copy.selected = false;
    tasNotice(tx, "Mixed In/Out styles use two non-overlapping editable text segments. Edit wording on both segments. Undo once restores the original layer and removes the added edge.");
}
function tasSameSelection(previous, current) {
    if (!previous || previous.length !== current.length) { return false; }
    var i;
    for (i = 0; i < current.length; i++) { if (previous[i] !== current[i]) { return false; } }
    return true;
}
function tasApply(options, kind, edgeTiming) {
    return runAction(kind === "preview" ? "Preview Text Animation" : "Text Animation Studio", function () {
        var tx = tasNewTransaction();
        var comp = tasActiveComp();
        var originalComp = comp;
        try {
            if (edgeTiming && (!tasContains(["in", "out", "both"], edgeTiming) || kind !== "apply" || options.target !== "Selected text")) { throw new Error("Choose In, Out or Both for selected text layers."); }
            if (!comp) {
                if (!options.newComp || options.target !== "New text") { throw new Error("No active composition. Open one, or enable Create comp if needed with New text mode."); }
                if (!app.project) { throw new Error("Open an After Effects project first."); }
                comp = app.project.items.addComp("BokaChoda Text Studio", 1920, 1080, 1, 10, 30); tx.items.push(comp);
            }
            var o = tasValidate(options, comp, kind === "create", edgeTiming);
            var selected = o.target === "Selected text" ? tasGetSelection(comp, edgeTiming) : [];
            var i, layerOptions = [], complements = [];
            // Validate the full selection before changing any layers.
            for (i = 0; i < selected.length; i++) {
                layerOptions.push(edgeTiming ? tasLayerEdgeOptions(selected[i], o, edgeTiming) : o);
                tasCheckWindow(selected[i], layerOptions[i]);
                complements.push(edgeTiming ? tasComplementEdge(selected[i], layerOptions[i], edgeTiming) : null);
            }
            if (kind === "preview") {
                var preview = originalComp ? app.project.items.addComp("BokaChoda Text Preview", comp.width, comp.height, comp.pixelAspect, comp.duration, comp.frameRate) : comp;
                if (originalComp) { tx.items.push(preview); }
                preview.name = "BokaChoda Text Preview"; preview.comment = TAS_MARKER + " preview"; preview.time = comp.time;
                var copied = [];
                for (i = 0; i < selected.length; i++) { selected[i].copyToComp(preview); copied.push(preview.layer(1)); }
                selected = copied; comp = preview;
            }
            var signature = JSON.stringify(options) + "|" + comp.id + "|" + o.start + "|" + kind + "|" + (edgeTiming || "");
            if (!edgeTiming && kind !== "preview" && tasLastApply && tasLastApply.signature === signature && tasSameSelection(tasLastApply.selection, selected)) {
                var stillExists = false;
                try { stillExists = tasLastApply.layer.containingComp === comp; } catch (removedError) { /* Undo removed it. */ }
                if (stillExists) { throw new Error("This exact operation was just applied. Change the text, settings or playhead before applying again; Undo removes the previous result."); }
            }
            var targets = [];
            if (o.target === "New text" || kind === "create") { targets.push(tasCreateText(comp, o, tx)); }
            else {
                for (i = 0; i < selected.length; i++) {
                    var target = selected[i];
                    if (o.duplicate && kind !== "preview") { target = target.duplicate(); tx.layers.push(target); target.name = TAS_PREFIX + selected[i].name; applyLabel(target, "text"); }
                    targets.push(target);
                }
            }
            for (i = 0; i < targets.length; i++) {
                if (kind !== "create") {
                    if (complements[i]) {
                        if (complements[i].completed) { continue; }
                        if (complements[i].mixed) { tasApplyMixedEdge(targets[i], layerOptions[i], complements[i], tx); continue; }
                        tasUpgradeProgress(targets[i], tx);
                        var owner = /\[BokaChoda Text Link [^\]]+\]/.exec(targets[i].comment), member;
                        if (owner) {
                            for (member = 1; member <= comp.numLayers; member++) {
                                var linked = comp.layer(member);
                                if (linked !== targets[i] && linked.comment.indexOf(owner[0]) >= 0) { tasUpgradeProgress(linked, tx); }
                            }
                        }
                        tasApplyComplement(complements[i], tx); continue;
                    }
                    var targetOptions = edgeTiming ? layerOptions[i] : o;
                    tasCheckWindow(targets[i], targetOptions);
                    tasSnapshot(tx, targets[i]);
                    var ctx = {layer: targets[i], comp: comp, o: targetOptions, tx: tx};
                    var firstHelper = tx.layers.length;
                    tasBuildAnimation(ctx);
                    var link = "[BokaChoda Text Link " + new Date().getTime() + "-" + (++tasLinkSerial) + "]";
                    targets[i].comment += (targets[i].comment ? "\n" : "") + link + "\n" + TAS_MARKER + " " + o.preset;
                    if (edgeTiming) { tasRememberEdges(targets[i], edgeTiming); }
                    var helper;
                    for (helper = firstHelper; helper < tx.layers.length; helper++) { tx.layers[helper].comment += "\n" + link; }
                    targets[i].motionBlur = o.motionBlur;
                }
            }
            if (kind === "preview") {
                var oldPreview = tasPreviewItem;
                tasPreviewItem = comp; tasPreviewOrigin = originalComp;
                if (oldPreview && oldPreview !== comp) { try { if (oldPreview.comment === TAS_MARKER + " preview") { oldPreview.remove(); } } catch (oldError) { /* Preview already deleted by user. */ } }
                comp.workAreaStart = 0;
                comp.workAreaDuration = Math.min(comp.duration - o.start, Math.max(o.seconds * 3, 3));
                comp.workAreaStart = o.start;
            }
            if (edgeTiming) {
                for (i = 0; i < tx.layers.length; i++) {
                    if (tx.layers[i].comment.indexOf(TAS_MARKER + " auxiliary") >= 0) { tx.layers[i].selected = false; }
                }
                for (i = 0; i < targets.length; i++) { targets[i].selected = true; }
            }
            comp.openInViewer();
            if (kind === "preview") { comp.time = o.start; }
            if (kind !== "preview") { tasLastApply = {signature: signature, layer: targets[0], selection: selected.slice(0)}; }
            tasSaveOptions(options);
            if (o.motionBlur && !comp.motionBlur) { tasNotice(tx, "Layer motion blur is enabled. Enable the composition's Motion Blur switch to render it; the comp switch was left unchanged."); }
            if (tx.notices.length) { alert(tx.notices.join("\n\n"), "BokaChoda Text Studio"); }
            return {count: targets.length, preview: kind === "preview", message: kind === "preview" ? "Preview comp ready. Press Space in its viewer; Close Preview removes it." : "Created editable text animation. Undo once to remove this operation."};
        } catch (error) { tasRollback(tx); throw error; }
    });
}
function tasClosePreview() {
    return runAction("Close Text Preview", function () {
        if (tasPreviewItem) { try { if (tasPreviewItem.comment === TAS_MARKER + " preview") { tasPreviewItem.remove(); } } catch (error) { /* Already removed. */ } }
        tasPreviewItem = null;
        if (tasPreviewOrigin) { try { tasPreviewOrigin.openInViewer(); } catch (originError) { /* Source removed. */ } }
        tasPreviewOrigin = null;
    });
}
