// Only new Auto Caption layers receive an ownership tag. Other caption tools are independent.
function acFonts() {
    return runAction("Caption fonts", function () {
        var groups = app.fonts ? app.fonts.allFonts : [], result = [], seen = {}, i, j, font;
        for (i = 0; groups && i < groups.length; i++) {
            for (j = 0; j < groups[i].length; j++) {
                font = groups[i][j];
                if (!font.isSubstitute && font.postScriptName && !seen["$" + font.postScriptName]) {
                    seen["$" + font.postScriptName] = true;
                    result.push({name:font.postScriptName, label:font.fullName || font.postScriptName});
                }
            }
        }
        return result;
    }, {undo:false});
}

function acExisting(comp) {
    var items = [], i, layer, match, offset = 0;
    for (i = 1; i <= comp.numLayers; i++) {
        layer = comp.layer(i);
        match = /^\[GOAT FX Auto Captions v1\] (\d+) ([\d.eE+-]+) (\d+)(?:\s|$)/.exec(layer.comment);
        if (!match || Number(match[3]) !== (layer.id || 0) || !layer.property("ADBE Text Properties")) { continue; }
        offset = Number(match[2]);
        if (!isFinite(offset) || offset < 0) { throw new Error("Invalid caption start."); }
        items.push({layer:layer, index:Number(match[1])});
    }
    items.sort(function (a,b) { return a.index-b.index; });
    return {items:items, offset:offset};
}

function acPlan(comp, words, style, offset, skipped) {
    var result = [], group = [], frame = comp.frameDuration, previous = -1, i, word, lastSkipped = -1;
    function skip(line, reason) {
        if (line !== lastSkipped) { skipped.push("Line " + line + " · " + reason); lastSkipped = line; }
    }
    function finish() {
        if (!group.length) { return; }
        var first = group[0], last = group[group.length-1], j, text = "";
        var start = Math.round((offset + first.start) / frame) * frame;
        var end = Math.min(comp.duration, Math.round((offset + last.end) / frame) * frame);
        if (end - start < frame - 0.000001) {
            for (j = 0; j < group.length; j++) { skip(group[j].line, "shorter than one frame"); }
        } else {
            for (j = 0; j < group.length; j++) {
                if (j) { text += j % style.wordsPerLine === 0 ? "\r" : " "; }
                text += group[j].text;
            }
            result.push({text:text, start:start, end:end});
        }
        group = [];
    }
    for (i = 0; i < words.length; i++) {
        word = words[i];
        if (!word || typeof word.text !== "string" || !/^\S+$/.test(word.text) ||
            typeof word.start !== "number" || typeof word.end !== "number" || !isFinite(word.start) ||
            !isFinite(word.end) || word.start < 0 || word.end <= word.start || word.start < previous ||
            !acInteger(word.line,1,2147483647)) { throw new Error("Invalid transcript timing."); }
        if (offset + word.start >= comp.duration) {
            finish();
            skip(word.line, "outside comp");
            previous = word.end;
            continue;
        }
        if (word.start - previous > 0.500000001) { finish(); }
        group.push(word);
        previous = word.end;
        if (group.length === style.wordsPerLine * style.maxLines ||
            /[.!?…。！？।॥؟][”’"'»\])}]*$/.test(word.text)) { finish(); }
    }
    finish();
    return result;
}

function acInteger(value, min, max) {
    return typeof value === "number" && value >= min && value <= max && Math.floor(value) === value;
}

function acProperties(layer) {
    var transform = layer.property("ADBE Transform Group");
    return [layer.property("ADBE Text Properties").property("ADBE Text Document"),
        transform.property("ADBE Anchor Point"), transform.property("ADBE Position"), transform.property("ADBE Scale")];
}

function acBackup(layer) {
    if (layer.locked) { throw new Error("Unlock " + layer.name + " first."); }
    if (layer.parent || layer.threeDLayer) { throw new Error("Use unparented 2D captions."); }
    var props = acProperties(layer), values = [], i;
    for (i = 0; i < props.length; i++) {
        if (props[i].numKeys || props[i].expressionEnabled || (i === 2 && props[i].dimensionsSeparated)) {
            throw new Error("Check animation on " + layer.name + ".");
        }
        values.push(props[i].value);
    }
    return {layer:layer, name:layer.name, start:layer.inPoint, end:layer.outPoint, props:props, values:values};
}

function acWrite(layer, cue, number, style, color, font, comp) {
    var step = "source text", nativeComposer = false;
    try {
        var props = acProperties(layer), source = props[0], doc = source.value;
        // Commit replacement text separately. Re-read the composed document before styling.
        if (doc.text !== cue.text) {
            doc.text = cue.text;
            source.setValue(doc);
            doc = source.value;
        }
        if (typeof ComposerEngine !== "undefined") {
            try {
                if (doc.composerEngine !== ComposerEngine.UNIVERSAL_TYPE_ENGINE) {
                    doc.composerEngine = ComposerEngine.UNIVERSAL_TYPE_ENGINE;
                    source.setValue(doc);
                    doc = source.value;
                }
            } catch (composerError) {
                // Some AE hosts reject composer changes even on layer-owned documents.
                nativeComposer = true;
                doc = source.value;
            }
        }
        step = "font";
        if (font) { doc.font = font; }
        doc.fontSize = style.size;
        step = "paragraph";
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        step = "color";
        doc.applyStroke = false;
        doc.applyFill = true;
        doc.fillColor = color;
        step = "apply text";
        source.setValue(doc);
        step = "timing";
        layer.name = "Caption " + (number < 10 ? "00" : number < 100 ? "0" : "") + number;
        layer.outPoint = comp.duration;
        layer.inPoint = cue.start;
        layer.outPoint = cue.end;
        // Center measured glyphs, including accents and descenders, within title-safe bounds.
        step = "measure";
        var b = layer.sourceRectAtTime(cue.start, false);
        var scale = Math.min(1, comp.width * 0.8 / Math.max(1,b.width), comp.height * 0.8 / Math.max(1,b.height));
        var margin = comp.height * 0.1 + b.height * scale / 2;
        var y = style.position === "Top" ? margin : style.position === "Bottom" ? comp.height-margin : comp.height/2;
        step = "transform";
        props = acProperties(layer);
        tasSetValue(props[1], [b.left+b.width/2,b.top+b.height/2,0]);
        tasSetValue(props[2], [comp.width/2,y,0]);
        tasSetValue(props[3], [100*scale,100*scale,100]);
        return nativeComposer;
    } catch (error) {
        throw new Error("Caption " + number + " · " + step + " · " + error.toString());
    }
}

function acApply(a) {
    return runAction(a.update ? "Update captions" : "Create auto captions", function () {
        var comp = getActiveComp(), style = a.style, existing = acExisting(comp), old = existing.items;
        if (typeof a.update !== "boolean" || !style || !acInteger(style.wordsPerLine,1,10) ||
            !acInteger(style.maxLines,1,3) || !acInteger(style.size,1,1296) ||
            !/^(Top|Center|Bottom)$/.test(style.position) || !/^(Comp start|Playhead)$/.test(style.origin) ||
            typeof style.font !== "string" || !(a.words instanceof Array) || !a.words.length) {
            throw new Error("Check transcript and caption options.");
        }
        if (a.update && !old.length) { throw new Error("Create Auto Captions first."); }
        if (!a.update && old.length) { throw new Error("Use Update captions for this comp."); }
        var offset = a.update ? existing.offset : style.origin === "Playhead" ? comp.time : 0;
        if (a.aligned) {
            if (!app.project.file || a.aligned.project !== app.project.file.fsName || a.aligned.compId !== comp.id ||
                typeof a.aligned.offset !== "number" || !isFinite(a.aligned.offset) || a.aligned.offset < 0 ||
                a.aligned.offset >= comp.duration) { throw new Error("Return to the aligned comp."); }
            if (a.update && Math.abs(offset-a.aligned.offset) > 0.000001) { throw new Error("Align from the original caption start."); }
            offset = a.aligned.offset;
        }
        var skipped = [], cues = acPlan(comp,a.words,style,offset,skipped);
        if (!cues.length) { return {count:0, skipped:skipped, message:"No captions fit in the comp."}; }
        var color = tasColor(style.color), font = style.font, face = font ? bcPairFont(font) : null;
        if (font && !face) { throw new Error("Choose an installed font."); }
        var i, j, layer, backup = [], created = [], entry, fallback = false, nativeComposer = false;
        for (i = 0; i < cues.length; i++) {
            if (/[\u0900-\u097f]/.test(cues[i].text)) {
                if (!face || (face.hasGlyphsFor && !face.hasGlyphsFor("क"))) {
                    fallback = !!font;
                    font = bcNepaliFont("unicode");
                }
                break;
            }
        }
        for (i = 0; i < old.length; i++) { backup.push(acBackup(old[i].layer)); }
        try {
            for (i = 0; i < cues.length; i++) {
                if (i < old.length) { layer = old[i].layer; }
                else {
                    layer = comp.layers.addText(cues[i].text);
                    created.push(layer);
                    if (old.length) {
                        // Keep newly split captions adjacent even if other layers were added above the set.
                        layer.moveBefore(created.length > 1 ? created[created.length-2] : old[old.length-1].layer);
                    }
                    layer.comment = "[GOAT FX Auto Captions v1] " + (i+1) + " " + offset + " " + (layer.id || 0);
                    applyLabel(layer,"text");
                }
                if (acWrite(layer,cues[i],i+1,style,color,font,comp)) { nativeComposer = true; }
            }
            // Remove surplus generated layers only after every replacement has succeeded.
            for (i = old.length-1; i >= cues.length; i--) { old[i].layer.remove(); }
        } catch (error) {
            for (i = created.length-1; i >= 0; i--) { try { created[i].remove(); } catch (removeError) {} }
            for (i = 0; i < backup.length; i++) {
                entry = backup[i];
                try {
                    entry.layer.name = entry.name;
                    entry.layer.outPoint = comp.duration;
                    entry.layer.inPoint = entry.start;
                    entry.layer.outPoint = entry.end;
                    for (j = 0; j < entry.props.length; j++) { entry.props[j].setValue(entry.values[j]); }
                } catch (restoreError) { /* The shared undo group remains available. */ }
            }
            throw error;
        }
        return {count:cues.length, skipped:skipped, message:(a.update ? "Updated " : "Created ") +
            cues.length + (cues.length === 1 ? " caption" : " captions") + (fallback ? " · " + font : "") +
            (nativeComposer ? " · Using AE composer. Check shaping." : "")};
    });
}

// aerender reads the saved project independently. Never queue or save the user's project here.
function acAudioContext(origin) {
    return runAction("Align Words", function () {
        var comp = getActiveComp(), p = app.project, i, item;
        if (!p.file || p.dirty) { throw new Error("Save the project before aligning."); }
        if (!comp.hasAudio) { throw new Error("Enable comp audio first."); }
        for (i = 1; i <= p.numItems; i++) {
            item = p.item(i);
            if (item instanceof CompItem && item.name === comp.name && item.id !== comp.id) {
                throw new Error("Give this comp a unique name.");
            }
        }
        var offset = origin === "Playhead" ? comp.time : 0;
        var start = Math.round(offset / comp.frameDuration), count = Math.round(comp.duration / comp.frameDuration);
        if (start < 0 || start >= count) { throw new Error("Move inside the comp."); }
        var base = comp.displayStartFrame || 0;
        return {project:p.file.fsName, compId:comp.id, name:comp.name, offset:offset, duration:comp.duration-offset,
            renderer:"/Applications/Adobe After Effects 20" + parseInt(app.version,10) + "/aerender", first:base+start, last:base+count-1};
    }, {undo:false});
}
