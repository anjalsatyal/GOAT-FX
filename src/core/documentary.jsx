// Original documentary/explainer layouts. Native editable text, shapes and expressions.
var BC_DOC_MARKER = "[EDIT SUITE Documentary v1]";
var bcDocLastCreate = null;
function bcDocString(value) { return JSON.stringify(String(value)); }
function bcDocColor(hex) { return colorToRGB(parseInt(hex, 16)); }
function bcDocSelected() {
    var comp = getActiveComp(), selected = comp.selectedLayers;
    if (selected.length !== 1 || selected[0].locked || !(selected[0].source instanceof CompItem) || currentPanelComment(selected[0].comment).indexOf(BC_DOC_MARKER + "\n") !== 0) { throw new Error("Select one unlocked Documentary layout layer in its parent composition."); }
    var layer = selected[0], meta;
    try { meta = JSON.parse(layer.comment.substr(layer.comment.indexOf("\n") + 1)); } catch (error) { throw new Error("The selected layout's saved setup is damaged. Create a new layout."); }
    if (!meta.id || currentPanelComment(layer.source.comment) !== BC_DOC_MARKER + " " + meta.id) { throw new Error("The selected layer no longer refers to its original generated layout."); }
    return {comp: comp, layer: layer, meta: meta};
}
function bcDocRead() { var selected = bcDocSelected(); return {options: selected.meta.options, message: "Stored setup loaded. Update replaces this generated precomp; manual source edits are not read back into the form."}; }
function bcDocContext() { var comp = getActiveComp(); return {width: comp.width, height: comp.height, fps: comp.frameRate, name: comp.name, time:comp.time, duration:comp.duration}; }
function bcDocOpen() { var selected = bcDocSelected(); selected.layer.source.openInViewer(); return {message: "Layout opened. Edit its text layers; linked backing shapes and stacked positions follow their text bounds."}; }
function bcDocBounds(name) { return 'thisComp.layer(' + bcDocString(name) + ').sourceRectAtTime(time,false)'; }
function bcDocX(ctx, name, extra) {
    var margin = ctx.comp.width * 0.07, w = bcDocBounds(name) + '.width';
    return (ctx.o.placement === "right" ? ctx.comp.width - margin + '-(' + w + ')' : ctx.o.placement === "center" ? '(' + ctx.comp.width + '-(' + w + '))/2' : String(margin)) + (extra ? '+(' + extra + ')' : '');
}
function bcDocMotion(layer, ctx, x, y, delay) {
    var o = ctx.o, d = o.duration, start = delay || 0;
    var transform = layer.property("ADBE Transform Group");
    tasKeys(transform.property("ADBE Opacity"), [[start, 0], [start + d, 100], [o.onScreen - d, 100], [o.onScreen, 0]], "Smooth");
    var main = /^(Quote|Name|Date|Next date)$/.test(layer.name), entry = o.motion === "tracking" || (o.motion === "peek" && main) ? 0 : o.travel;
    var expression = 'var x=' + x + ',y=' + y + ';var a=Math.max(0,Math.min(1,(time-' + start + ')/' + d + '));a=a*a*(3-2*a);var z=Math.max(0,Math.min(1,(time-' + (o.onScreen - d) + ')/' + d + '));z=z*z*(3-2*z);y+=(1-a)*' + entry + '+z*' + (o.motion === "tracking" ? 0 : o.travel) + ';value.length>2?[x,y,0]:[x,y];';
    tasExpression(transform.property("ADBE Position"), expression, ctx);
}
function bcDocFit(layer, maxWidth, maxHeight, wrapText) {
    var source = tasSource(layer), doc = source.value, upper = doc.fontSize, lower = 14, tries;
    function fits(size) {
        doc.fontSize = size; doc.leading = size * 1.22;
        source.setValue(doc);
        if (wrapText !== undefined) {
            doc.text = bcDocWrap(layer, wrapText, maxWidth).join("\r");
            source.setValue(doc);
        }
        var bounds = layer.sourceRectAtTime(0, false);
        return bounds.width <= maxWidth + 1 && bounds.height <= maxHeight + 1;
    }
    if (fits(upper)) { return; }
    // Reflow at each size: the old line count overestimates height after shrinking.
    if (!fits(lower)) { throw new Error("This text would become too small to read. Add line breaks, shorten it, or increase the layout width."); }
    for (tries = 0; tries < 12; tries++) {
        var middle = (lower + upper) / 2;
        if (fits(middle)) { lower = middle; } else { upper = middle; }
    }
    fits(lower);
}
function bcDocWrap(layer, text, width) {
    var source = tasSource(layer), doc = source.value;
    return EditSuiteDocData.wrapLines(text, width, function (candidate) {
        doc.text = candidate; source.setValue(doc);
        return layer.sourceRectAtTime(0, false).width;
    });
}
function bcDocText(ctx, name, text, size, y, delay, point) {
    size = Math.max(14, size);
    // Point fragments and short statistic captions use glyph alignment.
    point = point || name === "Label" || (name === "Source" && ctx.o.kind === "statistic");
    // Measure actual point-text glyphs. Paragraph sourceRect can include the empty box.
    var layer = ctx.comp.layers.addText(String(text).replace(/\n/g, "\r"));
    layer.name = name; applyLabel(layer, "text");
    var source = tasSource(layer), doc = source.value, currentFont = doc.font;
    if (typeof doc.resetCharStyle === "function") { doc.resetCharStyle(); }
    if (typeof doc.resetParagraphStyle === "function") { doc.resetParagraphStyle(); }
    doc.font = currentFont;
    doc.horizontalScale = 100; doc.verticalScale = 100; doc.tracking = 0; doc.baselineShift = 0; doc.tsume = 0;
    doc.startIndent = 0; doc.endIndent = 0; doc.firstLineIndent = 0; doc.spaceBefore = 0; doc.spaceAfter = 0;
    doc.fontSize = size; doc.justification = point || ctx.o.kind === "highlight" || ctx.o.placement === "left" ? ParagraphJustification.LEFT_JUSTIFY : ctx.o.placement === "right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY; doc.applyFill = true; doc.fillColor = bcDocColor(ctx.o.color); doc.applyStroke = false;
    try { doc.fauxBold = name === "Name" || name === "Number" || name === "Date" || name === "Next date"; } catch (weightError) {}
    doc.autoLeading = false; doc.leading = size * 1.22;
    if (ctx.o.font) { try { doc.font = ctx.o.font; if (doc.font !== ctx.o.font) { ctx.fontFallback = true; } } catch (fontError) { ctx.fontFallback = true; } }
    source.setValue(doc);
    var wrap = !point || name === "Label" || name === "Source";
    if (wrap) {
        var wrapped = bcDocWrap(layer, text, ctx.width);
        doc.text = wrapped.join("\r"); source.setValue(doc);
    }
    bcDocFit(layer, ctx.width, ctx.comp.height * (name === "Quote" ? 0.43 : 0.42), wrap ? text : undefined);
    tasExpression(layer.property("ADBE Transform Group").property("ADBE Anchor Point"), 'var b=sourceRectAtTime(time,false);value.length>2?[b.left,b.top,0]:[b.left,b.top];', ctx);
    bcDocMotion(layer, ctx, bcDocX(ctx, name), y, delay);
    layer.inPoint = 0; layer.outPoint = ctx.o.onScreen;
    if (/^(Quote|Name|Date|Next date)$/.test(name)) { if (ctx.o.motion === "peek") { bcDocPeek(ctx, layer, delay || 0); } bcDocTracking(ctx, layer, delay || 0); }
    return layer;
}
function bcDocEvidenceLines(ctx, size) {
    var original = EditSuiteDocData.highlightLines(ctx.o.text, ctx.o.phrase, ctx.o.occurrence), result = [], row, i, j;
    var measure = bcDocText(ctx, "Evidence measurement", "|", size, "0", 0, true);
    try {
        for (row = 0; row < original.length; row++) {
            var text = "", marks = [], offset = 0;
            for (i = 0; i < original[row].length; i++) {
                var part = original[row][i]; text += part.text;
                for (j = 0; j < part.text.length; j++) { marks.push(part.marked); }
            }
            var wrapped = bcDocWrap(measure, text, ctx.width);
            for (i = 0; i < wrapped.length; i++) {
                var parts = [];
                for (j = 0; j < wrapped[i].length; j++) {
                    var marked = marks[offset++];
                    if (!parts.length || parts[parts.length - 1].marked !== marked) { parts.push({text: "", marked: marked}); }
                    parts[parts.length - 1].text += wrapped[i].charAt(j);
                }
                result.push(parts);
            }
        }
    } finally { measure.remove(); }
    return result;
}
function bcDocPeek(ctx, layer, delay) {
    var bounds = layer.sourceRectAtTime(0, false), mask = tasMask({layer: layer}, "Documentary reveal window", tasRect({left: bounds.left - 2, top: bounds.top - 2, width: bounds.width + 4, height: bounds.height + 4}), 0);
    var rest = ctx.o.onScreen - ctx.o.duration;
    var animator = tasAnimators(layer).addProperty("ADBE Text Animator"); animator.name = "Documentary peek up"; var index = animator.propertyIndex;
    tasSetValue(animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D"), [0, ctx.o.travel, 0]);
    var selectors = tasAnimators(layer).property(index).property("ADBE Text Selectors"); while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector"); selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"), 'var p=Math.max(0,Math.min(1,(time-' + delay + ')/' + ctx.o.duration + '));p=p*p*(3-2*p);(1-p)*100;', ctx);
    tasExpression(layer.property("ADBE Transform Group").property("ADBE Anchor Point"), 'var b=sourceRectAtTime(' + rest + ',false);value.length>2?[b.left,b.top,0]:[b.left,b.top];', ctx);
    tasExpression(layer.property("ADBE Mask Parade").property(mask).property("ADBE Mask Shape"), 'var b=sourceRectAtTime(' + rest + ',false);createPath([[b.left-2,b.top-2],[b.left+b.width+2,b.top-2],[b.left+b.width+2,b.top+b.height+2],[b.left-2,b.top+b.height+2]],[],[],true);', ctx);
}
function bcDocTracking(ctx, layer, delay) {
    var animator = tasAnimators(layer).addProperty("ADBE Text Animator"); animator.name = "Restrained tracking";
    var index = animator.propertyIndex;
    animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Tracking Amount").setValue(8);
    var selectors = tasAnimators(layer).property(index).property("ADBE Text Selectors"); while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector"); selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"), 'var p=Math.max(0,Math.min(1,(time-' + delay + ')/' + ctx.o.duration + '));p=p*p*(3-2*p);(1-p)*100;', ctx);
}
function bcDocUnion(names, padding) {
    return 'var names=' + JSON.stringify(names) + ',L=1e9,T=1e9,R=-1e9,B=-1e9;for(var i=0;i<names.length;i++){var a=thisComp.layer(names[i]),b=a.sourceRectAtTime(time,false),p=a.transform.position,q=a.transform.anchorPoint,s=a.transform.scale;var x=p[0]+(b.left-q[0])*s[0]/100,y=p[1]+(b.top-q[1])*s[1]/100;L=Math.min(L,x);T=Math.min(T,y);R=Math.max(R,x+b.width*s[0]/100);B=Math.max(B,y+b.height*s[1]/100);}var pad=' + padding + ',w=Math.max(1,R-L+2*pad),h=Math.max(1,B-T+2*pad);';
}
function bcDocRect(ctx, name, names, mode, delay) {
    var layer = ctx.comp.layers.addShape(); layer.name = name; layer.moveToEnd(); applyLabel(layer, "solid");
    var contents = layer.property("ADBE Root Vectors Group"), group = contents.addProperty("ADBE Vector Group"); group.name = "Editable backing";
    var idx = group.propertyIndex;
    var rect = contents.property(idx).property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect"); rect.name = "Bounds";
    var base = bcDocUnion(names, ctx.o.padding), sweep = mode === "panel" || mode === "accent" || mode === "dot" ? '1' : 'Math.max(0,Math.min(1,(time-' + (delay || 0) + ')/' + ctx.o.duration + '))';
    var width = mode === "accent" ? '4' : mode === "dot" ? '14' : 'w*e';
    var height = mode === "underline" ? String(Math.max(3, ctx.size * 0.055)) : mode === "marker" ? 'h*0.72' : mode === "dot" ? '14' : 'h';
    var gx = mode === "accent" || mode === "dot" ? 'L-pad-12' : 'L-pad+(' + width + ')/2';
    var gy = mode === "underline" ? 'B+pad*0.4' : '(T+B)/2';
    var vectors = contents.property(idx).property("ADBE Vectors Group");
    tasExpression(vectors.property("Bounds").property("ADBE Vector Rect Size"), base + 'var e=' + sweep + ';[Math.max(0.01,' + width + '),' + height + '];', ctx);
    tasExpression(vectors.property("Bounds").property("ADBE Vector Rect Position"), base + 'var e=' + sweep + ';[' + gx + ',' + gy + '];', ctx);
    vectors.property("Bounds").property("ADBE Vector Rect Roundness").setValue(mode === "dot" ? 7 : mode === "panel" ? 8 : 0);
    var fill = contents.property(idx).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill"); fill.name = "Fill";
    tasSetValue(contents.property(idx).property("ADBE Vectors Group").property("Fill").property("ADBE Vector Fill Color"), bcDocColor(mode === "panel" ? ctx.o.background : ctx.o.accent));
    contents.property(idx).property("ADBE Vectors Group").property("Fill").property("ADBE Vector Fill Opacity").setValue(mode === "box" ? 0 : mode === "marker" ? 38 : 100);
    if (mode === "box") {
        var stroke = contents.property(idx).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); stroke.name = "Outline";
        tasSetValue(contents.property(idx).property("ADBE Vectors Group").property("Outline").property("ADBE Vector Stroke Color"), bcDocColor(ctx.o.accent));
        contents.property(idx).property("ADBE Vectors Group").property("Outline").property("ADBE Vector Stroke Width").setValue(3);
    }
    tasSetValue(layer.property("ADBE Transform Group").property("ADBE Position"), [0, 0, 0]);
    tasKeys(layer.property("ADBE Transform Group").property("ADBE Opacity"), [[delay || 0, 0], [(delay || 0) + Math.min(0.15, ctx.o.duration), 100], [ctx.o.onScreen - ctx.o.duration, 100], [ctx.o.onScreen, 0]], "Smooth");
    return layer;
}
function bcDocBacking(ctx, names) {
    if (ctx.o.style === "panel") { bcDocRect(ctx, "Auto-fit panel", names, "panel", 0); }
    if (ctx.o.style === "accent") { bcDocRect(ctx, "Accent line", names, "accent", 0); }
}
function bcDocMeasurement(ctx, name) {
    // Guard glyphs make trailing spaces measurable. Copy native text style at runtime.
    var labels = ["Measure / " + name, "Guard / " + name, "Leading / " + name], i;
    for (i = 0; i < labels.length; i++) {
        var helper = ctx.comp.layers.addText("|"); helper.name = labels[i]; helper.guideLayer = true; helper.shy = true;
        helper.property("ADBE Transform Group").property("ADBE Opacity").setValue(0);
        tasSetValue(helper.property("ADBE Transform Group").property("ADBE Position"), [0, 0, 0]);
        tasExpression(tasSource(helper), 'var s=thisComp.layer(' + bcDocString(name) + ').text.sourceText;s.getStyleAt(0,time).setText(' + (i === 0 ? 's.toString()+"|"' : i === 1 ? '"|"' : '(s.toString().match(/^[ \\t]+/)||[""])[0]+"|"') + ');', ctx);
        helper.inPoint = 0; helper.outPoint = ctx.o.onScreen;
    }
}
function bcDocAdvance(name) {
    var measured = bcDocBounds("Measure / " + name), guard = bcDocBounds("Guard / " + name);
    return 'Math.max(0,(' + measured + '.left+' + measured + '.width)-(' + guard + '.left+' + guard + '.width))';
}
function bcDocLeading(name) {
    var leading = bcDocBounds("Leading / " + name), guard = bcDocBounds("Guard / " + name);
    return 'Math.max(0,(' + leading + '.left+' + leading + '.width)-(' + guard + '.left+' + guard + '.width))';
}
function bcDocEmphasis(ctx, layer, fullText, phrase) {
    if (!phrase) { return; }
    var start = EditSuiteDocData.matches(fullText, phrase)[0];
    if (start === undefined) { throw new Error("The emphasized phrase is missing from the quote."); }
    var before = fullText.substr(0, start).replace(/[\r\n]/g, "").length, length = phrase.replace(/[\r\n]/g, "").length;
    var animator = tasAnimators(layer).addProperty("ADBE Text Animator"); animator.name = "Emphasized phrase";
    var index = animator.propertyIndex;
    tasSetValue(animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color"), bcDocColor(ctx.o.accent));
    var selectors = tasAnimators(layer).property(index).property("ADBE Text Selectors"); while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector"); selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"), 'textIndex>' + before + '&&textIndex<=' + (before + length) + '?100:0;', ctx);
}
function bcDocBuild(ctx) {
    var o = ctx.o, size = ctx.size, gap = size * 0.28, y = ctx.comp.height * (o.kind === "lowerThird" ? 0.65 : o.kind === "quote" ? 0.25 : 0.34), names = [], layer;
    if (o.kind === "statistic") {
        var end = EditSuiteDocData.format(o.end, o.decimals, o.grouping, o.prefix, o.suffix), first = EditSuiteDocData.format(o.start, o.decimals, o.grouping, o.prefix, o.suffix);
        layer = bcDocText(ctx, "Number", first.length > end.length ? first : end, size * 1.4, String(y), 0, true); names.push("Number");
        var expression = 'var format=' + EditSuiteDocData.format.toString() + ';var u=Math.max(0,Math.min(1,(time-' + o.duration + ')/' + o.countDuration + '));u=u*u*(3-2*u);var n=u<=0?' + bcDocString(o.start) + ':u>=1?' + bcDocString(o.end) + ':(' + Number(o.start) + '+(' + (Number(o.end) - Number(o.start)) + ')*u).toFixed(' + (o.decimals + 3) + ');format(n,' + o.decimals + ',' + bcDocString(o.grouping) + ',' + bcDocString(o.prefix) + ',' + bcDocString(o.suffix) + ');';
        tasExpression(tasSource(layer), expression, ctx);
        var nextY = y + '+' + bcDocBounds("Number") + '.height+' + gap;
        if (o.label) { bcDocText(ctx, "Label", o.label, size * 0.55, nextY, 0, false); names.push("Label"); nextY += '+' + bcDocBounds("Label") + '.height+' + gap; }
        if (o.source) { bcDocText(ctx, "Source", o.source, size * 0.35, nextY, 0, false); names.push("Source"); }
        var total = bcDocBounds("Number") + '.height' + (o.label ? '+' + bcDocBounds("Label") + '.height+' + gap : '') + (o.source ? '+' + bcDocBounds("Source") + '.height+' + gap : '');
        var numberY = '(' + ctx.comp.height + '-(' + total + '))/2';
        bcDocMotion(ctx.comp.layer("Number"), ctx, bcDocX(ctx, "Number"), numberY, 0);
        var labelY = numberY + '+' + bcDocBounds("Number") + '.height+' + gap;
        if (o.label) { bcDocMotion(ctx.comp.layer("Label"), ctx, bcDocX(ctx, "Label"), labelY, 0); labelY += '+' + bcDocBounds("Label") + '.height+' + gap; }
        if (o.source) { bcDocMotion(ctx.comp.layer("Source"), ctx, bcDocX(ctx, "Source"), labelY, 0); }
    } else if (o.kind === "lowerThird") {
        bcDocText(ctx, "Name", o.name, size, String(y), 0, false); names.push("Name");
        var roleY = y + '+' + bcDocBounds("Name") + '.height+' + gap;
        bcDocText(ctx, "Role", o.role, size * 0.55, roleY, 0, false); names.push("Role");
        if (o.location) { bcDocText(ctx, "Location", o.location, size * 0.4, roleY + '+' + bcDocBounds("Role") + '.height+' + gap, 0, false); names.push("Location"); }
        var stack = bcDocBounds("Name") + '.height+' + bcDocBounds("Role") + '.height+' + gap + (o.location ? '+' + bcDocBounds("Location") + '.height+' + gap : '');
        var nameY = ctx.comp.height * 0.86 + '-(' + stack + ')';
        bcDocMotion(ctx.comp.layer("Name"), ctx, bcDocX(ctx, "Name"), nameY, 0);
        roleY = nameY + '+' + bcDocBounds("Name") + '.height+' + gap;
        bcDocMotion(ctx.comp.layer("Role"), ctx, bcDocX(ctx, "Role"), roleY, 0);
        if (o.location) { bcDocMotion(ctx.comp.layer("Location"), ctx, bcDocX(ctx, "Location"), roleY + '+' + bcDocBounds("Role") + '.height+' + gap, 0); }
    } else if (o.kind === "quote") {
        var quoteText = '\u201c' + o.quote + '\u201d';
        layer = bcDocText(ctx, "Quote", quoteText, size * 0.78, String(y), 0, false); names.push("Quote"); bcDocEmphasis(ctx, layer, quoteText, o.emphasis);
        var attrY = y + '+' + bcDocBounds("Quote") + '.height+' + gap * 1.5;
        bcDocText(ctx, "Speaker", '\u2014 ' + o.speaker, size * 0.5, attrY, o.duration * 0.8, false); names.push("Speaker");
        if (o.role) { bcDocText(ctx, "Role", o.role, size * 0.36, attrY + '+' + bcDocBounds("Speaker") + '.height+' + gap * 0.5, o.duration * 0.9, false); names.push("Role"); }
        if (o.source) { bcDocText(ctx, "Source", o.source, size * 0.3, attrY + '+' + bcDocBounds("Speaker") + '.height+' + (o.role ? bcDocBounds("Role") + '.height+' : '') + gap * 2, o.duration, false); names.push("Source"); }
    } else if (o.kind === "date") {
        layer = bcDocText(ctx, "Date", o.date, size, String(y), 0, false); names.push("Date");
        var eventY = y + '+' + bcDocBounds("Date") + '.height+' + gap;
        var eventLayer = bcDocText(ctx, "Event", o.event, size * 0.55, eventY, o.duration * 0.35, false); names.push("Event");
        if (o.marker) { bcDocRect(ctx, "Date marker", ["Date"], "dot", 0); }
        if (o.nextDate) {
            var mid = o.onScreen / 2, keys = [[0, 0], [o.duration, 100], [mid - o.duration / 2, 100], [mid + o.duration / 2, 0]];
            var oldDateOpacity = layer.property("ADBE Transform Group").property("ADBE Opacity"), oldEventOpacity = eventLayer.property("ADBE Transform Group").property("ADBE Opacity");
            while (oldDateOpacity.numKeys) { oldDateOpacity.removeKey(oldDateOpacity.numKeys); }
            while (oldEventOpacity.numKeys) { oldEventOpacity.removeKey(oldEventOpacity.numKeys); }
            tasKeys(layer.property("ADBE Transform Group").property("ADBE Opacity"), keys, "Smooth");
            tasKeys(eventLayer.property("ADBE Transform Group").property("ADBE Opacity"), keys, "Smooth");
            bcDocText(ctx, "Next date", o.nextDate, size, String(y), mid - o.duration / 2, false);
            bcDocText(ctx, "Next event", o.nextEvent || o.event, size * 0.55, y + '+' + bcDocBounds("Next date") + '.height+' + gap, mid - o.duration / 2, false);
            names.push("Next date"); names.push("Next event");
        }
    } else if (o.kind === "highlight") {
        var lines = bcDocEvidenceLines(ctx, size * 0.72), row, i, lineHeads = [];
        for (row = 0; row < lines.length; row++) {
            var preceding = [], rowNames = [], rowY = String(y), head;
            for (head = 0; head < lineHeads.length; head++) { rowY += '+' + lineHeads[head] + '+' + gap * 0.5; }
            for (i = 0; i < lines[row].length; i++) {
                var part = lines[row][i]; if (!part.text.length) { continue; }
                var name = "Evidence " + (row + 1) + "." + (i + 1);
                layer = bcDocText(ctx, name, part.text, size * 0.72, rowY, 0, true); names.push(name); rowNames.push(name);
                bcDocMeasurement(ctx, name);
                var left = String(ctx.comp.width * 0.07), j;
                for (j = 0; j < preceding.length; j++) { left += '+' + bcDocBounds(preceding[j]) + '.width'; }
                bcDocMotion(layer, ctx, left, rowY, 0); preceding.push(name);
                if (part.marked) { bcDocRect(ctx, "Phrase highlight " + (row + 1), [name], o.highlight, 0); }
            }
            // Fit fragments together to avoid font-metric/kerning differences between runs.
            var width = 0; for (i = 0; i < rowNames.length; i++) { width += ctx.comp.layer(rowNames[i]).sourceRectAtTime(0, false).width; }
            if (width > ctx.width) {
                for (i = 0; i < rowNames.length; i++) {
                    var rowSource = tasSource(ctx.comp.layer(rowNames[i])), rowDoc = rowSource.value;
                    rowDoc.fontSize *= ctx.width / width * 0.99; rowDoc.leading = rowDoc.fontSize * 1.22; rowSource.setValue(rowDoc);
                }
            }
            var rowWidth = '0'; for (i = 0; i < rowNames.length; i++) { rowWidth += '+' + bcDocAdvance(rowNames[i]); }
            var rowLeft = o.placement === "right" ? ctx.comp.width * 0.93 + '-(' + rowWidth + ')' : o.placement === "center" ? '(' + ctx.comp.width + '-(' + rowWidth + '))/2' : String(ctx.comp.width * 0.07);
            for (i = 0; i < rowNames.length; i++) { bcDocMotion(ctx.comp.layer(rowNames[i]), ctx, rowLeft + '+' + bcDocLeading(rowNames[i]), rowY, 0); rowLeft += '+' + bcDocAdvance(rowNames[i]); }
            var rowHeight = 'Math.max(0';
            for (i = 0; i < rowNames.length; i++) { rowHeight += ',' + bcDocBounds(rowNames[i]) + '.height'; }
            lineHeads.push(rowNames.length ? rowHeight + ')' : String(size));
        }
    }
    bcDocBacking(ctx, names);
    // Fit the whole stack vertically, retaining dynamic spacing and a readable minimum.
    var pass, k, fits = false;
    for (pass = 0; pass < 10; pass++) {
        var maxBottom = 0, minTop = ctx.comp.height;
        for (k = 1; k <= ctx.comp.numLayers; k++) {
            var item = ctx.comp.layer(k); if (item.guideLayer || !tasSource(item)) { continue; }
            var pos = item.property("ADBE Transform Group").property("ADBE Position").valueAtTime(o.onScreen / 2, false), bounds = item.sourceRectAtTime(o.onScreen / 2, false);
            maxBottom = Math.max(maxBottom, pos[1] + bounds.height);
            minTop = Math.min(minTop, pos[1]);
        }
        if (maxBottom <= ctx.comp.height * 0.94 && minTop >= ctx.comp.height * 0.06) { fits = true; break; }
        var scale = minTop < ctx.comp.height * 0.06 ? Math.min(0.9, ctx.comp.height * 0.88 / Math.max(1, maxBottom - minTop)) : Math.min(0.9, (ctx.comp.height * 0.94 - y) / Math.max(1, maxBottom - y));
        for (k = 1; k <= ctx.comp.numLayers; k++) {
            var textSource = tasSource(ctx.comp.layer(k)); if (ctx.comp.layer(k).guideLayer || !textSource) { continue; }
            var document = textSource.value; document.fontSize = Math.max(14, document.fontSize * scale); document.leading = document.fontSize * 1.22; textSource.setValue(document);
        }
    }
    if (!fits) { throw new Error("This layout cannot fit at a readable size. Shorten the text or use fewer lines."); }
}
function bcDocCreate(input, mode, startAt) {
    return runAction(mode === "update" ? "Update Documentary Layout" : "Create Documentary Layout", function () {
        var comp = getActiveComp(), existing = null, previous = null;
        if (mode !== "new" && mode !== "update") { throw new Error("Choose Create new or Update selected."); }
        if (mode === "update") {
            existing = bcDocSelected().layer;
            if (existing.timeRemapEnabled || Math.abs(existing.stretch - 100) > 0.000001 || Math.abs(existing.inPoint - existing.startTime) > 0.000001) { throw new Error("Update needs the generated layout at 100% speed with its in-point at its start time. Restore its trim or create a new layout."); }
        }
        var requested = EditSuiteDocData.validate(input), frame = comp.frameDuration;
        if (startAt && startAt !== "compStart") { throw new Error("Choose a valid layout start position."); }
        var start = existing ? existing.startTime : startAt === "compStart" ? 0 : Math.round(comp.time / frame) * frame;
        if (start < 0 || start >= comp.duration) { throw new Error("The playhead is outside the composition. Create at composition start or move the playhead earlier."); }
        var o = EditSuiteDocData.fitTiming(requested, comp.frameRate, comp.duration - start);
        var adjusted = o.onScreen < requested.onScreen - frame * 0.51 || o.duration < requested.duration - frame * 0.51 || o.countDuration < requested.countDuration - frame * 0.51;
        var signature = JSON.stringify(o) + "|" + comp.id + "|" + start;
        if (mode === "new" && bcDocLastCreate && bcDocLastCreate.signature === signature) {
            var alive = false; try { alive = bcDocLastCreate.layer.containingComp === comp; } catch (deletedError) {}
            if (alive) { throw new Error("This exact layout was just created here. Update selected, change the content, move the playhead, or Undo before creating it again."); }
        }
        var source = null, master = null, id = String(new Date().getTime()) + "-" + Math.floor(Math.random() * 1000000), ctx;
        try {
            source = app.project.items.addComp("EDIT SUITE Documentary / " + o.kind, comp.width, comp.height, comp.pixelAspect, o.onScreen, comp.frameRate); source.comment = BC_DOC_MARKER + " " + id;
            ctx = {comp: source, o: o, width: comp.width * o.width / 100, size: o.fontSize || EditSuiteDocData.autoSize(comp.width, comp.height, o.kind), fontFallback: false};
            bcDocBuild(ctx);
            if (existing) {
                previous = {source: existing.source, comment: existing.comment, outPoint: existing.outPoint, name: existing.name}; master = existing;
                master.replaceSource(source, false);
            } else { master = comp.layers.add(source); master.startTime = start; master.inPoint = start; applyLabel(master, "precomp"); }
            master.outPoint = start + o.onScreen; master.name = "Documentary / " + o.kind;
            master.comment = BC_DOC_MARKER + "\n" + JSON.stringify({id: id, options: o});
            if (previous && previous.source.usedIn && previous.source.usedIn.length === 0) { try { previous.source.remove(); } catch (cleanupError) { /* Keep a recoverable old source if AE prevents deletion. */ } }
            if (mode === "new") { bcDocLastCreate = {signature: signature, layer: master}; }
            return {message: (existing ? "Updated selected" : "Created") + " editable documentary layout. Open its precomp to edit text. Undo once to restore." + (adjusted ? " Auto-fit to " + o.onScreen.toFixed(2) + "s; motion was shortened where needed and a readable hold preserved." : "") + (ctx.fontFallback ? " Requested font was unavailable; AE used its current font." : ""), name: master.name, options:o, start:start, timingAdjusted:adjusted};
        } catch (error) {
            if (previous && master) { try { master.replaceSource(previous.source, false); master.comment = previous.comment; master.outPoint = previous.outPoint; master.name = previous.name; } catch (restoreError) { /* Undo is the recovery path if AE prevents restoration. */ } }
            else if (master) { try { master.remove(); } catch (masterError) {} }
            if (source) { try { source.remove(); } catch (sourceError) {} }
            throw error;
        }
    });
}
