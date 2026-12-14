// Resolve a real installed face before changing the project.
function bcNepaliFont(mode) {
    var names = ["DevanagariSangamMN", "DevanagariMT", "NotoSansDevanagari-Regular", "KohinoorDevanagari-Regular", "Mangal"], i;
    if (mode === "english") { names = ["Poppins-SemiBold"]; }
    else if (mode === "ganess") { names = ["Ganess"]; }
    else if (mode === "preeti") { names = ["Preeti", "Preeti-Regular", "PREETI"]; }
    else if (mode !== "unicode") { throw new Error("Choose Ganess, Preeti, Unicode or English."); }
    for (i = 0; i < names.length; i++) {
        if (bcPairFont(names[i])) { return names[i]; }
    }
    if (mode === "english") { throw new Error("Install Poppins SemiBold and restart After Effects."); }
    if (mode === "ganess") { throw new Error("Install Ganess and restart After Effects, or choose Preeti or Unicode."); }
    throw new Error(mode === "preeti" ? "Install the Preeti font and restart After Effects, or choose Unicode." : "Install a Devanagari font such as Devanagari MT or Noto Sans Devanagari and restart After Effects.");
}
function bcNepaliSelection(comp) {
    var layers = getSelectedLayers(comp), rows = [], i, layer, group, source, doc;
    for (i = 0; i < layers.length; i++) {
        layer = layers[i];
        group = layer.property("ADBE Text Properties");
        if (!group) { continue; }
        source = group.property("ADBE Text Document");
        if (!source || source.numKeys || source.expressionEnabled) { continue; }
        doc = source.value;
        if (/^(preeti|ganess)/i.test(doc.font) || !/\S/.test(doc.text)) { continue; }
        rows.push({id: layer.id, text: doc.text, name: layer.name, source: source});
    }
    if (!rows.length) { throw new Error("Select editable Roman or Unicode text without Source Text keys or expressions. Existing Ganess and Preeti layers are skipped."); }
    if (rows.length < layers.length) { alert("Skipped " + (layers.length - rows.length) + " ineligible layer(s)."); }
    return rows;
}
function bcNepaliRead() {
    return runAction("Read Nepali Text", function () {
        var comp = getActiveComp(), rows = bcNepaliSelection(comp), result = [], i;
        for (i = 0; i < rows.length; i++) {
            result.push({id:rows[i].id, name:rows[i].name, original:rows[i].text});
        }
        return {compId:comp.id, rows:result};
    }, {undo:false});
}
function bcNepaliApply(a) {
    return runAction("Nepali Type", function () {
        var comp = getActiveComp(), create = a.create === true, rows = create ? [] : bcNepaliSelection(comp);
        var i, item, font, layer, source, doc, bounds, transform, backup = [];
        if (!(a.rows instanceof Array) || a.rows.length !== (create ? 1 : rows.length) || (!create && comp.id !== a.compId)) {
            throw new Error("Selection changed. Load the selected text again.");
        }
        for (i = 0; i < a.rows.length; i++) {
            item = a.rows[i];
            if (!item || typeof item.text !== "string" || !/\S/.test(item.text)) { throw new Error("Enter text for each layer."); }
            if (!create && (item.id !== rows[i].id || item.original !== rows[i].text)) {
                throw new Error("Selected text changed. Load it again before applying.");
            }
        }
        font = bcNepaliFont(a.mode);
        try {
            for (i = 0; i < a.rows.length; i++) {
                if (create) {
                    layer = comp.layers.addText(a.rows[i].text);
                    source = layer.property("ADBE Text Properties").property("ADBE Text Document");
                } else {
                    source = rows[i].source;
                    backup.push(source.value);
                }
                doc = source.value;
                doc.text = a.rows[i].text.replace(/\r\n?|\n/g, "\r");
                doc.font = font;
                if (a.mode === "english") { doc.tracking = -50; }
                source.setValue(doc);
                if (create) {
                    applyLabel(layer, "text");
                    bounds = layer.sourceRectAtTime(comp.time, false);
                    transform = layer.property("ADBE Transform Group");
                    tasSetValue(transform.property("ADBE Anchor Point"), [bounds.left + bounds.width/2, bounds.top + bounds.height/2, 0]);
                    tasSetValue(transform.property("ADBE Position"), [comp.width/2, comp.height/2, 0]);
                }
            }
        } catch (error) {
            if (layer) { try { layer.remove(); } catch (cleanup) {} }
            for (i = backup.length-1; i >= 0; i--) {
                try { rows[i].source.setValue(backup[i]); } catch (restore) { alert("Use Undo to restore the selected text."); }
            }
            throw error;
        }
        return {count:a.rows.length, font:font};
    });
}
