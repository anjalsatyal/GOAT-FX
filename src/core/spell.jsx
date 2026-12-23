// Keep native references inside this host instance. The panel only sends scan IDs and offsets.
var spellSession;
function spellLegacy(font) {
    return /preeti|prety|ganess|ganesh|kantipur|sagarmatha|himali|himalayaTT|pcs.?nepal|fontasy.?himali|k[rv]uti.?dev|devlys|shusha|chanakya|kathmandu|nepaliTT|aama|pcs.?himali/i.test(font);
}
function spellSource(layer) {
    var group = layer.property("ADBE Text Properties");
    return group && group.property("ADBE Text Document");
}
function spellRead(a) {
    var project = app.project, rows = [], warnings = [], scope = a.scope, comp, selected, layer, source, key;
    var started = new Date().getTime(), steps = 0, state, refs;
    if (!project) { throw new Error("Open a project first."); }
    function collect(c, layer, source, key, live) {
        var doc = key ? source.keyValue(key) : source.value, text = doc.text;
        var time = key ? source.keyTime(key) : (live ? c.time : Math.min(layer.inPoint, layer.outPoint));
        var reason = (layer.locked ? "Locked" : "") + (source.expressionEnabled ? (layer.locked ? " + " : "") + "Expression" : "");
        var blocked = [];
        if (!text.length) { return; }
        // Mask legacy font runs without shifting UTF-16 offsets.
        function inspect(a, b) {
            var f = doc.characterRange(a,b).font, mid;
            if (!f && b-a > 1) {
                mid = Math.floor((a+b)/2);
                inspect(a,mid); inspect(mid,b);
            } else if (!f || spellLegacy(f)) { blocked.push([a,b]); }
        }
        if (spellLegacy(doc.font) && !doc.characterRange) { return; }
        if (!doc.characterRange) { throw new Error("Cannot verify font ranges."); }
        inspect(0,text.length);
        if (blocked.length === 1 && blocked[0][1] === text.length && !blocked[0][0]) { return; }
        if (reason) { warnings.push(c.name + " / " + layer.name + (key ? " #" + key : "") + " · " + reason + " (read only)"); }
        refs.push({comp:c,layer:layer,id:layer.id,key:key,time:time,text:text,reason:reason,keys:source.numKeys});
        rows.push({id:refs.length-1,comp:c.name,layer:layer.name,key:key,time:time,text:text,blocked:blocked,reason:reason,live:live});
    }
    if (!a.token) {
        comp = scope === "project" ? null : getActiveComp();
        selected = scope === "auto" ? comp.selectedLayers : [];
        spellSession = {token:String(new Date().getTime()) + "-" + Math.random(),refs:[],
            scope:selected.length ? "selection" : (comp ? "comp" : "project"),
            selected:selected,comp:comp,index:0,total:comp ? 1 : project.numItems,layer:1,key:0};
    }
    state = spellSession;
    if (!state || (a.token && a.token !== state.token)) { throw new Error("Scan expired. Scan again."); }
    refs = state.refs;
    // Yield to the host between bounded batches, including on densely keyed layers.
    while (steps++ < 60 && new Date().getTime()-started < 45) {
        if (!state.comp) {
            if (state.index >= state.total) { break; }
            comp = project.item(++state.index);
            if (!(comp instanceof CompItem)) { continue; }
            state.comp = comp;
        }
        comp = state.comp;
        if (state.layer > (state.selected.length || comp.numLayers)) {
            state.comp = null;
            state.layer = 1;
            if (state.scope !== "project") { state.index = 1; }
            continue;
        }
        layer = state.selected.length ? state.selected[state.layer-1] : comp.layer(state.layer);
        try {
            source = spellSource(layer);
            if (source) {
                key = source.numKeys && state.key < source.numKeys ? state.key+1 : 0;
                try { collect(comp,layer,source,key,!key && source.expressionEnabled); }
                catch (err) { warnings.push(layer.name + " #" + key + " skipped. " + err.toString()); }
                if (key && (key < source.numKeys || source.expressionEnabled)) { state.key++; continue; }
            }
        } catch (e) { warnings.push("Layer " + state.layer + " skipped. " + e.toString()); }
        state.layer++;
        state.key = 0;
    }
    return {token:state.token,rows:rows,warnings:warnings,scope:state.scope,
        done:!state.comp && state.index >= state.total,progress:state.index + "/" + state.total};
}
function spellTarget(token,id) {
    var ref = spellSession && token === spellSession.token && spellSession.refs[id];
    if (!ref || !ref.layer || ref.layer.id !== ref.id || ref.layer.containingComp.id !== ref.comp.id) {
        throw new Error("Scan again. The target is no longer available.");
    }
    return ref;
}
function spellJump(a) {
    var ref = spellTarget(a.token,a.id), c = ref.comp, selected = c.selectedLayers, i;
    if (ref.key && spellSource(ref.layer).keyTime(ref.key) !== ref.time) { throw new Error("Key moved. Scan again."); }
    c.openInViewer();
    c.time = Math.max(0,Math.min(c.duration,ref.time));
    for (i=0; i<selected.length; i++) { selected[i].selected = false; }
    ref.layer.selected = true;
    return "Layer #" + ref.layer.index;
}
// Check a detached TextDocument before committing it. Never flatten via doc.text.
function spellStyle(doc,start,end) {
    var r = doc.characterRange(start,end);
    var fields = "font fontSize fauxBold fauxItalic fontCapsOption fontBaselineOption baselineShift horizontalScale verticalScale tracking autoLeading ligature noBreak tsume applyFill applyStroke autoKernType".split(" ");
    var i, v, result = "";
    if (!r.font || spellLegacy(r.font)) { throw new Error("Mixed or legacy font."); }
    if (typeof AutoKernType !== "undefined" && r.autoKernType === AutoKernType.NO_AUTO_KERN) {
        throw new Error("Manual kerning cannot be safely transferred.");
    }
    if (r.applyFill) { fields.push("fillColor"); }
    if (r.applyStroke) { fields.push("strokeColor","strokeWidth","strokeOverFill","lineJoinType"); }
    if (!r.autoLeading) { fields.push("leading"); }
    for (i=0; i<fields.length; i++) {
        v = r[fields[i]];
        if (v === undefined) { throw new Error("Mixed or unverifiable styling (" + fields[i] + ")."); }
        result += String(v) + "|";
    }
    return result;
}
function spellFix(a) {
    var fixed = [], warnings = [], i, edit, ref;
    if (!/^[A-Za-z]+(['\u2019][A-Za-z]+)*$/.test(a.word) || !/^[A-Za-z]+([ '\u2019-][A-Za-z]+)*$/.test(a.to) || a.to === a.word) {
        throw new Error("Choose a different English replacement.");
    }
    function applyOne(item,change) {
        var source = spellSource(item.layer), key = item.key, doc, text, pos, end, style, j, last = item.text.length;
        if (item.reason || item.layer.locked || source.expressionEnabled) { throw new Error("Read only."); }
        if (source.numKeys !== item.keys || (key && source.keyTime(key) !== item.time)) { throw new Error("Keys changed. Scan again."); }
        doc = key ? source.keyValue(key) : source.value;
        text = doc.text;
        if (text !== item.text || !change.offsets.length) { throw new Error("Text changed. Scan again."); }
        for (j=change.offsets.length-1; j>=0; j--) {
            pos = change.offsets[j]; end = pos + a.word.length;
            if (pos < 0 || pos !== Math.floor(pos) || end > last || text.substring(pos,end) !== a.word) { throw new Error("Invalid match. Scan again."); }
            if (doc.characterRange(pos,end).text !== a.word) { throw new Error("Character offsets changed. Scan again."); }
            style = spellStyle(doc,pos,end);
            doc.characterRange(pos,end).text = a.to;
            text = text.substring(0,pos) + a.to + text.substring(end);
            if (doc.text !== text || spellStyle(doc,pos,pos+a.to.length) !== style) { throw new Error("Cannot preserve styling."); }
            last = pos;
        }
        if (key) { source.setValueAtKey(key,doc); }
        else { source.setValue(doc); }
        item.text = text;
        fixed.push({id:change.id,text:text});
    }
    for (i=0; i<a.edits.length; i++) {
        edit = a.edits[i];
        ref = null;
        try { ref = spellTarget(a.token,edit.id); applyOne(ref,edit); }
        catch (e) { warnings.push((ref ? ref.comp.name + " / " + ref.layer.name + (ref.key ? " #" + ref.key : "") : "Target") + " skipped. " + e.toString()); }
    }
    return {fixed:fixed,warnings:warnings};
}

// Per-user GOAT FX data, independent of the macOS learned words list.
function spellDictionary(word) {
    var folder = new Folder(Folder.userData.fsName + "/GOAT FX");
    var file = new File(folder.fsName + "/spelling-en.txt"), words = ["rhyn"], line;
    file.encoding = "UTF-8";
    if (word !== undefined) {
        if (!/^[A-Za-z]+(['\u2019][A-Za-z]+)*$/.test(word)) { throw new Error("Invalid dictionary word."); }
        if (!folder.exists && !folder.create()) { throw new Error("Cannot create GOAT FX data folder."); }
        if (!file.open("a")) { throw new Error("Cannot open spelling dictionary."); }
        try { if (!file.writeln(word.toLowerCase())) { throw new Error("Cannot save dictionary word."); } }
        finally { file.close(); }
        return true;
    }
    if (file.exists) {
        if (!file.open("r")) { throw new Error("Cannot read spelling dictionary."); }
        try { while (!file.eof) { line = file.readln(); if (line) { words.push(line); } } }
        finally { file.close(); }
    }
    return words;
}
