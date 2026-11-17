// AE default labels: text Green, solid Red, null Yellow, adjustment Lavender, precomp Blue.
var LAYER_LABELS = { text: 9, solid: 1, nullLayer: 2, adjustment: 5, precomp: 8 };
function applyLabel(layer, key) {
    try {
        layer.label = LAYER_LABELS[key];
    } catch (error) { /* Label assignment must never interrupt an action. */ }
}

// Edits use undo groups; file I/O shares the error boundary without touching undo.
var bokaActionState;
try {
    if (!$.global.BokaChodaActionState) { $.global.BokaChodaActionState = {undoDepth: 0}; }
    bokaActionState = $.global.BokaChodaActionState;
} catch (stateError) { bokaActionState = {undoDepth: 0}; }
function isUndoActionRunning() { return bokaActionState.undoDepth > 0; }
function runAction(name, fn, options) {
    var started = false;
    var useUndo = !(options && options.undo === false);
    try {
        if (useUndo) {
            app.beginUndoGroup("BokaChoda: " + name);
            started = true;
            bokaActionState.undoDepth++;
        }
        return fn();
    } catch (error) {
        alert(name + " could not finish.\n\n" + error.toString() + (useUndo ? "\n\nIf any layers were created, use Edit > Undo to remove them." : ""), "BokaChoda");
    } finally {
        if (started) {
            try { app.endUndoGroup(); }
            finally { bokaActionState.undoDepth--; }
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
    if (locked) { alert("Skipped " + locked + " locked layer(s).", "BokaChoda"); }
    return result;
}
function saveSetting(key, value) {
    try {
        app.settings.saveSetting("BokaChoda", key, String(value));
        return true;
    } catch (error) { return false; }
}
// Copy legacy defaults once, without replacing any BokaChoda preferences.
var settingsMigrationChecked = false;
function migrateSettings() {
    if (settingsMigrationChecked) { return; }
    try {
        if (!app.settings.haveSetting("BokaChoda", "legacySettingsMigrated")) {
            var legacySection = ["Anime", "Composer", "Pro"].join("");
            var keys = ["solidColor", "keyframeDuration", "compDuration", "compName"];
            var i;
            for (i = 0; i < keys.length; i++) {
                if (!app.settings.haveSetting("BokaChoda", keys[i]) && app.settings.haveSetting(legacySection, keys[i])) {
                    app.settings.saveSetting("BokaChoda", keys[i], app.settings.getSetting(legacySection, keys[i]));
                }
            }
            app.settings.saveSetting("BokaChoda", "legacySettingsMigrated", "1");
        }
        settingsMigrationChecked = true;
    } catch (error) { /* Retry if preferences become writable; never interrupt an action. */ }
}
function loadSetting(key, fallback) {
    migrateSettings();
    try {
        if (app.settings.haveSetting("BokaChoda", key)) {
            return app.settings.getSetting("BokaChoda", key);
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
