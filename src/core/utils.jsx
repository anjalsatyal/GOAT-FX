// AE default labels: text Green, solid Red, null Yellow, adjustment Lavender, precomp Blue.
var LAYER_LABELS = { text: 9, solid: 1, nullLayer: 2, adjustment: 5, precomp: 8 };
function applyLabel(layer, key) {
    try {
        layer.label = LAYER_LABELS[key];
    } catch (error) { /* Label assignment must never interrupt an action. */ }
}

// Edits use undo groups; file I/O shares the error boundary without touching undo.
var goatFxActionState;
try {
    if (!$.global.GoatFXActionState) { $.global.GoatFXActionState = {undoDepth: 0}; }
    goatFxActionState = $.global.GoatFXActionState;
} catch (stateError) { goatFxActionState = {undoDepth: 0}; }
function isUndoActionRunning() { return goatFxActionState.undoDepth > 0; }
function runAction(name, fn, options) {
    var started = false;
    var useUndo = !(options && options.undo === false);
    try {
        if (useUndo) {
            app.beginUndoGroup("GOAT FX: " + name);
            started = true;
            goatFxActionState.undoDepth++;
        }
        return fn();
    } catch (error) {
        alert(name + " could not finish.\n\n" + error.toString() + (useUndo ? "\n\nIf any layers were created, use Edit > Undo to remove them." : ""), "GOAT FX");
    } finally {
        if (started) {
            try { app.endUndoGroup(); }
            finally { goatFxActionState.undoDepth--; }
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
    if (locked) { alert("Skipped " + locked + " locked layer(s).", "GOAT FX"); }
    return result;
}
function saveSetting(key, value) {
    try {
        app.settings.saveSetting("GOAT FX", key, String(value));
        return true;
    } catch (error) { return false; }
}
// Read earlier panel data without rewriting existing projects.
var PREVIOUS_PANEL_NAMES = [["EDIT", "SUITE"].join(" "), ["Boka", "Choda"].join("")];
var previousPanelMarker = new RegExp("\\[(?:" + PREVIOUS_PANEL_NAMES.join("|") + ") (?=(?:Text |Organizer v1\\]|Transition v1\\]|Documentary v1\\]))", "g");
function currentPanelComment(comment) {
    return String(comment).replace(previousPanelMarker, "[GOAT FX ");
}
function loadSetting(key, fallback) {
    try {
        if (app.settings.haveSetting("GOAT FX", key)) {
            return app.settings.getSetting("GOAT FX", key);
        }
        var sections = PREVIOUS_PANEL_NAMES.slice(0);
        if (/^(solidColor|keyframeDuration|compDuration|compName)$/.test(key) &&
            !app.settings.haveSetting(sections[1], "legacySettingsMigrated")) {
            sections.push(["Anime", "Composer", "Pro"].join(""));
        }
        var i;
        for (i = 0; i < sections.length; i++) {
            if (app.settings.haveSetting(sections[i], key)) {
                var value = app.settings.getSetting(sections[i], key);
                saveSetting(key, value);
                return value;
            }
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
