// AE default labels: text Green, solid Red, null Yellow, adjustment Lavender, precomp Blue.
var LAYER_LABELS = { text: 9, solid: 1, nullLayer: 2, adjustment: 5, precomp: 8 };
function applyLabel(layer, key) {
    try {
        layer.label = LAYER_LABELS[key];
    } catch (error) { /* Label assignment must never interrupt an action. */ }
}

// All project-changing actions share one undo group and clear error reporting.
function runAction(name, fn) {
    var started = false;
    try {
        app.beginUndoGroup("Anime Composer Pro: " + name);
        started = true;
        return fn();
    } catch (error) {
        alert(name + " could not finish.\n\n" + error.toString() + "\n\nIf any layers were created, use Edit > Undo to remove them.", "Anime Composer Pro");
    } finally {
        if (started) { app.endUndoGroup(); }
    }
    return null;
}
function getActiveComp() {
    if (!app.project || !(app.project.activeItem instanceof CompItem)) {
        throw new Error("Open or select a composition first, then try again.");
    }
    return app.project.activeItem;
}
function getSelectedLayers(comp) {
    var selected = comp.selectedLayers;
    var result = [];
    var locked = 0;
    var i;
    if (!selected.length) { throw new Error("Select at least one layer in the active composition."); }
    for (i = 0; i < selected.length; i++) {
        if (selected[i].locked) { locked++; }
        else { result.push(selected[i]); }
    }
    if (!result.length) { throw new Error("All selected layers are locked. Unlock a layer and try again."); }
    if (locked) { alert("Skipped " + locked + " locked layer(s).", "Anime Composer Pro"); }
    return result;
}
function saveSetting(key, value) {
    try {
        app.settings.saveSetting("AnimeComposerPro", key, String(value));
        return true;
    } catch (error) { return false; }
}
function loadSetting(key, fallback) {
    try {
        if (app.settings.haveSetting("AnimeComposerPro", key)) {
            return app.settings.getSetting("AnimeComposerPro", key);
        }
    } catch (error) { /* Missing or unavailable preferences use the default. */ }
    return fallback;
}
function colorToRGB(color) {
    return [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
}
function colorToHex(color) {
    var hex = color.toString(16).toUpperCase();
    while (hex.length < 6) { hex = "0" + hex; }
    return "#" + hex;
}
function getLastSolidColor() {
    var color = Number(loadSetting("solidColor", "6724095"));
    if (!isFinite(color) || color < 0 || color > 16777215 || Math.floor(color) !== color) {
        return 6724095;
    }
    return color;
}
