// Caption creation is independent of the animation engines and preserves source media.
function bcCaptionContext() {
    var comp = getActiveComp();
    return {compId: comp.id, offset: comp.time, duration: comp.duration, fps: comp.frameRate};
}
function bcCaptionSource() {
    var comp = getActiveComp(), layers = comp.selectedLayers;
    if (layers.length !== 1) { throw new Error("Select one video or audio footage layer for captions."); }
    var layer = layers[0];
    if (layer.locked) { throw new Error("Unlock the selected footage layer first."); }
    if (!layer.source || !layer.source.file) { throw new Error("Select a video or audio footage layer. For precomps, use the current playhead as the caption origin."); }
    var start = Math.max(0, layer.inPoint), end = Math.min(comp.duration, layer.outPoint);
    if (end <= start || end - start > 600) { throw new Error("Select a visible footage span of up to 10 minutes. Split longer caption sets into smaller operations."); }
    return {compId: comp.id, layerId: layer.id || 0, layerIndex: layer.index, name: layer.name,
        path: layer.source.file.fsName, offset: start, end: end, startTime: layer.startTime,
        inPoint: layer.inPoint, outPoint: layer.outPoint, stretch: layer.stretch, timeRemap: !!layer.timeRemapEnabled,
        duration: end - start, fps: comp.frameRate};
}
function bcCaptionCheckAnchor(comp, anchor) {
    if (!anchor || anchor.compId !== comp.id) { throw new Error("The composition changed. Capture the caption source again before creating layers."); }
    if (!isFinite(Number(anchor.offset)) || Number(anchor.offset) < 0 || Number(anchor.offset) >= comp.duration) { throw new Error("Choose a valid caption start inside the composition."); }
    if (!anchor.path) { return; }
    var layer = null, i;
    if (anchor.layerId) { for (i = 1; i <= comp.numLayers; i++) { if (comp.layer(i).id === anchor.layerId) { layer = comp.layer(i); break; } } }
    else if (anchor.layerIndex >= 1 && anchor.layerIndex <= comp.numLayers) { layer = comp.layer(anchor.layerIndex); }
    if (!layer || layer.locked || !layer.source || !layer.source.file || layer.source.file.fsName !== anchor.path ||
        layer.startTime !== anchor.startTime || layer.inPoint !== anchor.inPoint || layer.outPoint !== anchor.outPoint ||
        !!layer.timeRemapEnabled !== anchor.timeRemap || layer.stretch !== anchor.stretch) { throw new Error("The source layer changed or was locked. Capture it again to keep captions in sync."); }
    if (anchor.offset !== Math.max(0, layer.inPoint) || anchor.end !== Math.min(comp.duration, layer.outPoint)) { throw new Error("The source trim changed. Capture it again."); }
}
function bcCreateCaptions(cues, anchor, style, nepali) {
    return runAction("Create Captions", function () {
        var comp = getActiveComp();
        bcCaptionCheckAnchor(comp, anchor);
        if (!(cues instanceof Array) || !cues.length || cues.length > 300) { throw new Error("Review between 1 and 300 caption cues before creating layers."); }
        if (style !== "clean" && style !== "yellow" && style !== "outline") { throw new Error("Choose a caption style."); }
        var ready = [], i, previousEnd = -1, frame = comp.frameDuration, offset = Number(anchor.offset);
        for (i = 0; i < cues.length; i++) {
            var cue = cues[i], start = Number(cue.start), end = Number(cue.end), text = String(cue.text || "").replace(/\r\n?/g, "\n");
            if (cue.reviewed !== true) { throw new Error("Review and approve caption " + (i + 1) + " first."); }
            if (cue.start === null || cue.end === null || String(cue.start).replace(/\s/g, "") === "" || String(cue.end).replace(/\s/g, "") === "" ||
                !isFinite(start) || !isFinite(end) || start < 0 || end <= start || end > 600) { throw new Error("Caption " + (i + 1) + " needs valid start/end seconds. Untimed script lines need manual timing."); }
            if (!/\S/.test(text) || text.length > 300) { throw new Error("Caption " + (i + 1) + " needs 1–300 characters."); }
            start = Math.round((offset + start) / frame) * frame; end = Math.round((offset + end) / frame) * frame;
            if (end - start < frame - 0.000001 || start < previousEnd - 0.000001 || start < 0 || end > comp.duration + 0.000001 ||
                (anchor.path && end > anchor.end + frame / 2)) { throw new Error("Caption " + (i + 1) + " overlaps another cue, is shorter than one frame, or extends beyond the source/comp. Correct its timing first."); }
            previousEnd = end; ready.push({start: start, end: end, text: text.replace(/\n/g, "\r")});
        }
        var font = nepali ? bcNepaliFont(nepali) : null;
        var created = [];
        try {
            for (i = 0; i < ready.length; i++) {
                var layer = comp.layers.addBoxText([comp.width * 0.86, comp.height * 0.28], ready[i].text); created.push(layer);
                layer.name = "Caption / " + (i + 1) + " / " + ready[i].text.substr(0, 30).replace(/\r/g, " ");
                var source = layer.property("ADBE Text Properties").property("ADBE Text Document"), doc = source.value;
                if (font) { doc.font = font; }
                doc.fontSize = Math.max(16, Math.min(120, comp.width * 0.045)); doc.justification = ParagraphJustification.CENTER_JUSTIFY;
                doc.applyFill = true; doc.fillColor = style === "yellow" ? [1, 0.88, 0.12] : [1, 1, 1];
                doc.applyStroke = style !== "clean"; doc.strokeColor = [0, 0, 0]; doc.strokeWidth = Math.max(2, doc.fontSize * 0.055);
                try { doc.fauxBold = style === "yellow"; } catch (boldError) { /* Current font remains available. */ }
                source.setValue(doc);
                var b = layer.sourceRectAtTime(ready[i].start, false), transform = layer.property("ADBE Transform Group");
                tasSetValue(transform.property("ADBE Anchor Point"), [b.left + b.width / 2, b.top + b.height / 2, 0]);
                tasSetValue(transform.property("ADBE Position"), [comp.width / 2, comp.height * 0.84, 0]);
                layer.inPoint = ready[i].start; layer.outPoint = ready[i].end;
                layer.comment = "[GOAT FX Captions v1] Reviewed wording and timing; " + (anchor.path ? anchor.name : "imported captions");
                applyLabel(layer, "text");
            }
        } catch (error) {
            for (i = created.length - 1; i >= 0; i--) { try { created[i].remove(); } catch (cleanupError) { /* Undo remains available if AE prevents removal. */ } }
            throw error;
        }
        return {count: created.length, message: "Created " + created.length + " editable caption layers. Undo once to remove."};
    });
}
