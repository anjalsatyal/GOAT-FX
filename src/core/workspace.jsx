// Persistent dashboard IDs and search data; no ScriptUI dependencies.
function bcDefaultShortcuts() { return ["Add Text Layer", "Add Solid", "Add Null", "Add Adjustment Layer", "Color Corrector", "Fade In", "Fade Out", "Slide In", "Pop Scale", "New Composition", "Pre-compose Selected Layers", "Set Work Area to Selection"]; }
function bcLoadShortcuts() {
    var defaults = bcDefaultShortcuts(), result = [], stored, i;
    try { stored = JSON.parse(loadSetting("workspace.shortcuts", JSON.stringify(defaults))); } catch (e) { return defaults; }
    if (!(stored instanceof Array)) { return defaults; }
    for (i = 0; i < stored.length; i++) { if (tasContains(defaults, stored[i]) && !tasContains(result, stored[i])) { result.push(stored[i]); } }
    // Introduce the new action once, preserving saved order and later removals.
    if (loadSetting("workspace.colorCorrectorAdded", "") !== "1" && !tasContains(result, "Color Corrector")) {
        result.push("Color Corrector");
        bcSaveShortcuts(result);
    }
    return result;
}
function bcSaveShortcuts(ids) {
    if (!saveSetting("workspace.shortcuts", JSON.stringify(ids))) { return false; }
    saveSetting("workspace.colorCorrectorAdded", "1");
    return true;
}
function bcSearch(query) {
    var result = [], actions = bcDefaultShortcuts(), presets = tasFilterPresets(query, "All", "All"), i;
    query = String(query).toLowerCase();
    if (!/\S/.test(query)) { return result; }
    for (i = 0; i < actions.length; i++) { if (actions[i].toLowerCase().indexOf(query) >= 0) { result.push({label: "Action · " + actions[i], action: actions[i]}); } }
    var names = ["Typography", "Timing", "Text and selection", "Advanced timing", "Style controls"];
    for (i = 0; i < names.length; i++) { if (names[i].toLowerCase().indexOf(query) >= 0) { result.push({label: "Tool · " + names[i], tool: names[i]}); } }
    for (i = 0; i < presets.length; i++) { result.push({label: "Preset · " + presets[i].name, preset: presets[i]}); }
    return result;
}
