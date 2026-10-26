function getCompPresets() {
    return [
        {label: "1080p/24", width: 1920, height: 1080, fps: 24},
        {label: "1080p/30", width: 1920, height: 1080, fps: 30},
        {label: "9:16 vertical 1080x1920/30", width: 1080, height: 1920, fps: 30},
        {label: "4K 3840x2160/24", width: 3840, height: 2160, fps: 24}
    ];
}
function validateCompName(value) {
    var name = String(value).replace(/^\s+|\s+$/g, "");
    if (!name.length) { throw new Error("Enter a composition name."); }
    return name;
}
function validateCompDuration(value) {
    var duration = Number(value);
    if (!isFinite(duration) || duration <= 0 || duration > 10800) {
        throw new Error("Enter a duration greater than zero and no more than 10800 seconds.");
    }
    return duration;
}
function getCompDuration() {
    var duration = Number(loadSetting("compDuration", "10"));
    return isFinite(duration) && duration > 0 && duration <= 10800 ? duration : 10;
}
function rememberCompDuration(value) {
    return runAction("Set composition duration", function () {
        var duration = validateCompDuration(value);
        if (!saveSetting("compDuration", duration)) { throw new Error("The duration could not be saved to preferences."); }
        return duration;
    });
}
// Resolve the independent format, resolution and frame-rate choices.
function getCompSettings(format, resolution, frameRate) {
    if (format !== "vertical" && format !== "youtube") { throw new Error("Choose Reel / TikTok or YouTube format."); }
    if (resolution !== "1080" && resolution !== "4k") { throw new Error("Choose 1080p or 4K resolution."); }
    var fps = Number(frameRate);
    if (fps !== 24 && fps !== 30 && fps !== 60) { throw new Error("Choose 24, 30 or 60 fps."); }
    var shortSide = resolution === "4k" ? 2160 : 1080;
    var longSide = resolution === "4k" ? 3840 : 1920;
    return {width: format === "vertical" ? shortSide : longSide, height: format === "vertical" ? longSide : shortSide, fps: fps};
}
function createComp(name, duration, presetIndex, settings) {
    return runAction("New Composition", function () {
        name = validateCompName(name);
        duration = validateCompDuration(duration);
        var preset = settings ? getCompSettings(settings.format, settings.resolution, settings.frameRate) : getCompPresets()[presetIndex];
        if (!preset) { throw new Error("Choose a composition preset."); }
        if (duration < 1 / preset.fps) { throw new Error("The composition duration must be at least one frame for the selected preset."); }
        // Creating a comp does not require an existing active composition.
        if (!app.project) { throw new Error("Open a project first, then try again."); }
        var comp = app.project.items.addComp(name, preset.width, preset.height, 1, duration, preset.fps);
        comp.openInViewer();
        var nameSaved = saveSetting("compName", name);
        var durationSaved = saveSetting("compDuration", duration);
        if (!nameSaved || !durationSaved) { alert("The composition was created, but its defaults could not be saved to preferences.", "BokaChoda"); }
        return comp;
    });
}
function precomposeSelectedLayers(name) {
    return runAction("Pre-compose Selected Layers", function () {
        var comp = getActiveComp();
        name = validateCompName(name);
        var selected = comp.selectedLayers;
        var indices = [];
        var locked = 0;
        var i;
        if (!selected.length) { throw new Error("Select at least one layer to pre-compose."); }
        // Abort the whole action rather than silently changing the selected set.
        for (i = 0; i < selected.length; i++) {
            if (selected[i].locked) { locked++; }
            indices.push(selected[i].index);
        }
        if (locked) { throw new Error("Selection contains " + locked + " locked layer(s). Unlock them before pre-composing. No layers were moved."); }
        indices.sort(function (a, b) { return a - b; });
        var precomp = comp.layers.precompose(indices, name, true);
        // precompose returns a CompItem; find its new layer by source identity.
        for (i = 1; i <= comp.numLayers; i++) {
            if (comp.layer(i).source === precomp) {
                applyLabel(comp.layer(i), "precomp");
                break;
            }
        }
        return precomp;
    });
}
function setWorkAreaToSelectedLayers() {
    return runAction("Set Work Area to Selected Layers", function () {
        var comp = getActiveComp();
        var selected = comp.selectedLayers;
        var start = Infinity;
        var end = -Infinity;
        var i;
        if (!selected.length) { throw new Error("Select at least one layer to set the work area."); }
        // Locked layers are included: this action only changes the comp work area.
        for (i = 0; i < selected.length; i++) {
            start = Math.min(start, selected[i].inPoint);
            end = Math.max(end, selected[i].outPoint);
        }
        start = Math.max(0, Math.min(comp.duration, start));
        end = Math.max(0, Math.min(comp.duration, end));
        if (end <= start) { throw new Error("The selected layer span does not overlap the composition duration."); }
        // Keep the intermediate range valid even when the old work area is far away.
        comp.workAreaStart = 0;
        comp.workAreaDuration = end - start;
        comp.workAreaStart = start;
        return comp;
    });
}
