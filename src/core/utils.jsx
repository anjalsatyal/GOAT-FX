// AE default labels: text Green, solid Red, null Yellow, adjustment Lavender, precomp Blue.
var LAYER_LABELS = { text: 9, solid: 1, nullLayer: 2, adjustment: 5, precomp: 8 };
function applyLabel(layer, key) {
    try {
        layer.label = LAYER_LABELS[key];
    } catch (error) { /* Label assignment must never interrupt an action. */ }
}

// Edits use undo groups; file I/O shares the error boundary without touching undo.
var editSuiteActionState;
try {
    if (!$.global.EditSuiteActionState) { $.global.EditSuiteActionState = {undoDepth: 0}; }
    editSuiteActionState = $.global.EditSuiteActionState;
} catch (stateError) { editSuiteActionState = {undoDepth: 0}; }
function isUndoActionRunning() { return editSuiteActionState.undoDepth > 0; }
function runAction(name, fn, options) {
    var started = false;
    var useUndo = !(options && options.undo === false);
    try {
        if (useUndo) {
            app.beginUndoGroup("EDIT SUITE: " + name);
            started = true;
            editSuiteActionState.undoDepth++;
        }
        return fn();
    } catch (error) {
        alert(name + " could not finish.\n\n" + error.toString() + (useUndo ? "\n\nIf any layers were created, use Edit > Undo to remove them." : ""), "EDIT SUITE");
    } finally {
        if (started) {
            try { app.endUndoGroup(); }
            finally { editSuiteActionState.undoDepth--; }
        }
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
    if (locked) { alert("Skipped " + locked + " locked layer(s).", "EDIT SUITE"); }
    return result;
}
function saveSetting(key, value) {
    try {
        app.settings.saveSetting("EDIT SUITE", key, String(value));
        return true;
    } catch (error) { return false; }
}
// Read the previous panel's data without rewriting existing projects.
var PREVIOUS_PANEL_NAME = ["Boka", "Choda"].join("");
var previousPanelMarker = new RegExp("\\[" + PREVIOUS_PANEL_NAME + " (?=(?:Text |Organizer v1\\]|Transition v1\\]|Documentary v1\\]))", "g");
function currentPanelComment(comment) {
    return String(comment).replace(previousPanelMarker, "[EDIT SUITE ");
}
function loadSetting(key, fallback) {
    try {
        if (app.settings.haveSetting("EDIT SUITE", key)) {
            return app.settings.getSetting("EDIT SUITE", key);
        }
        var previousSection = PREVIOUS_PANEL_NAME;
        if (!app.settings.haveSetting(previousSection, key) &&
            /^(solidColor|keyframeDuration|compDuration|compName)$/.test(key) &&
            !app.settings.haveSetting(previousSection, "legacySettingsMigrated")) {
            previousSection = ["Anime", "Composer", "Pro"].join("");
        }
        if (app.settings.haveSetting(previousSection, key)) {
            var value = app.settings.getSetting(previousSection, key);
            saveSetting(key, value);
            return value;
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
