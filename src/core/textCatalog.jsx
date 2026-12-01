// Data-only catalog. All renderers live in textPresets.jsx.
var TAS_BASE_PREFIX = "GOAT FX Text / ";
var TAS_PREFIX = TAS_BASE_PREFIX;
var TAS_MARKER = "[GOAT FX Text Studio v1]";
function tasPreset(id, name, category, description, modes, tags, defaults, controls, preview, compatibility) {
    // A style starts from its own defaults, never the previously selected style.
    var base = tasDefaults(), key;
    var styleKeys = "distance angle frequency overshoot damping depth axis sections trackingFrom trackingTo softness contrast beamWidth blur cursor softReveal alphabet stepped continuous rgb glow outline grid density highlight colorA colorB colorC colorD speed spacing repetitions seamless".split(" ");
    var resolved = {phase: "Entrance", mode: modes[0], direction: tasDirections(id)[0]};
    var i;
    for (i = 0; i < styleKeys.length; i++) { resolved[styleKeys[i]] = base[styleKeys[i]]; }
    for (key in defaults) { if (defaults.hasOwnProperty(key)) { resolved[key] = defaults[key]; } }
    return {id: id, name: name, category: category, description: description, modes: modes,
        tags: tags, defaults: resolved, controls: controls, preview: preview, compatibility: compatibility || "Native editable text animators.", builtin: true};
}
function tasCatalog() {
    var all = ["Characters", "Words", "Lines", "Paragraphs", "Whole layer"];
    return [
        tasPreset("wordCurrent", "Word Current", "Clean Typography", "A flowing word-by-word rise and fade driven by a native Ramp Up selector.", ["Words"], "Entrance Exit Minimal Editorial", {distance: 100, duration: 1.4, direction: "Forward"}, ["distance"], "wordCurrent", "Native range selector: Words, Ramp Up, Ease High -50, Ease Low 100. Offset keys travel from -100 to +100. Distance defaults to +100 px vertically. Stagger and global easing do not change the native ramp."),
        tasPreset("wordFocus", "Word Focus Reveal", "Clean Typography", "Words rise gently from blur into focus, staying visible as the sentence builds. Optional final-word accent.", ["Words"], "Entrance Exit Minimal Blur Editorial", {duration: 2.4, stagger: 0.14, distance: 24, blur: 14, direction: "Bottom", highlight: false, colorA: "F2B594"}, ["distance", "blur", "highlight", "colorA"], "wordFocus", "Native word selectors preserve editable text and existing styling. Highlight colors the final word with Color 1. Paragraph framing and upward scrolling are separate layout edits."),
        tasPreset("letterFocus", "Letter Focus Reveal", "Clean Typography", "Letters rise gently from blur into focus, staying visible as the sentence builds. Optional final-letter accent.", ["Characters"], "Entrance Exit Minimal Blur Editorial", {duration: 2.4, stagger: 0.045, distance: 24, blur: 14, direction: "Bottom", highlight: false, colorA: "F2B594"}, ["distance", "blur", "highlight", "colorA"], "letterFocus", "Native character selectors preserve editable text and existing styling. Highlight colors the final character with Color 1. Paragraph framing and upward scrolling are separate layout edits."),
        tasPreset("typewriter", "Typewriter Reveal", "Clean Typography", "Crisp sequential typing with punctuation intact.", all, "Entrance Exit Minimal", {duration: 0.8, stagger: 0.025}, ["cursor", "softReveal"], "type", "Native range selector; cursor uses an editable Source Text expression. Cursor cannot preserve mixed character styling on older AE versions."),
        tasPreset("decoder", "Decoder / Digital Scramble", "Clean Typography", "Seeded symbols resolve into the original wording.", ["Characters", "Words"], "Entrance Exit Distortion", {frequency: 18}, ["frequency", "alphabet"], "scramble", "Source Text expression leaves underlying text intact. Mixed character styling may become uniform during scrambling."),
        tasPreset("tracking", "Tracking Expansion", "Clean Typography", "Letter spacing, a soft drift and opacity settle together.", all, "Entrance Exit Minimal", {trackingFrom: -35, trackingTo: 0}, ["trackingFrom", "trackingTo", "distance"], "tracking"),
        tasPreset("mask", "Mask Reveal / Peek Up", "Clean Typography", "Typography rises through a fitted clipping mask.", all, "Entrance Exit Minimal", {distance: 90}, ["distance", "softness", "blur"], "mask", "Native text animator plus fitted mask. Existing masks are preserved. Effect extents can exceed text bounds."),
        tasPreset("split", "Split Title Reveal", "Clean Typography", "Alternating sections enter from opposing sides.", ["Characters", "Words", "Lines", "Paragraphs"], "Entrance Exit", {distance: 140, sections: 2}, ["distance", "sections"], "split"),
        tasPreset("bounce", "Elastic Pop / Bounce", "Bold Motion", "A damped scale spring settles into the original size.", all, "Entrance Exit", {overshoot: 25, damping: 5}, ["overshoot", "damping", "distance"], "bounce"),
        tasPreset("cascade", "Cascade 3D Rotation", "Bold Motion", "Characters rotate through depth in a timed cascade.", all, "Entrance Exit 3D", {angle: 85, depth: 120, axis: "Y"}, ["axis", "angle", "depth"], "rotate", "Per-character 3D X/Y/Z when supported; explicitly reported Z-rotation fallback otherwise."),
        tasPreset("slot", "Slot Machine / Rolling Glyphs", "Bold Motion", "Rolling glyphs settle on the correct letters and numbers.", ["Characters", "Words"], "Entrance Exit", {frequency: 14, distance: 70}, ["frequency", "distance"], "slot", "Source Text cycling plus per-character vertical rolling. Underlying text remains editable; mixed styling may become uniform while cycling."),
        tasPreset("wiggle", "Hand-Drawn Wiggle", "Bold Motion", "Seeded position, rotation and scale with optional stepped motion.", all, "Entrance Exit Loop", {frequency: 3, distance: 5, angle: 3, continuous: true}, ["frequency", "distance", "angle", "stepped", "continuous"], "wiggle"),
        tasPreset("ransom", "Ransom Note / Collage", "Bold Motion", "Deterministic offset, rotation and scale collage.", ["Characters", "Words"], "Entrance Exit", {distance: 80, angle: 25}, ["distance", "angle"], "ransom", "Consistent-font mode preserves installed typography; randomized transforms provide the collage treatment without missing-font dependencies."),
        tasPreset("glitch", "Glitch / RGB Split", "Digital Effects", "Stepped digital jitter with optional colored ghost channels.", all, "Entrance Exit Loop Distortion", {frequency: 12, distance: 24, rgb: true}, ["frequency", "distance", "rgb", "continuous"], "glitch", "RGB separation uses two editable colored text echoes, not channel extraction. No third-party plugins."),
        tasPreset("wave", "Traveling Text Wave", "Digital Effects", "A traveling sine deformation resolves to clean text.", all, "Entrance Exit Loop Distortion", {frequency: 2, distance: 35}, ["frequency", "distance", "continuous"], "wave", "Native per-character traveling wave; a typography deformation, not pixel-level turbulence."),
        tasPreset("neon", "Neon Glow / Flicker", "Digital Effects", "A seeded electrical startup with a persistent glow.", ["Whole layer"], "Entrance Exit Loop", {frequency: 15, glow: 1.8, continuous: true}, ["frequency", "glow", "colorA", "outline", "continuous"], "neon", "Built-in Glow checked at runtime; missing Glow falls back to a blurred editable text halo. Outline requires a stroke on selected text; New text enables it automatically."),
        tasPreset("wipe", "Light Wipe / Grid Reveal", "Digital Effects", "A soft directional wipe or staggered block reveal.", ["Whole layer"], "Entrance Exit Minimal", {softness: 25, grid: false, density: 8}, ["softness", "grid", "density", "highlight", "beamWidth"], "wipe", "Procedural animated masks. Optional highlight uses an editable bright text pass."),
        tasPreset("scatter", "Glyph Scatter / Reassemble", "Digital Effects", "Seeded glyph fragments scatter and reassemble.", ["Characters", "Words"], "Entrance Exit Distortion", {distance: 240, angle: 100}, ["distance", "angle", "blur"], "scatter", "Deterministic editable glyph-scatter fallback, not a particle simulation. No particle plugin required."),
        tasPreset("sphere", "Spherical Distortion / Twist", "Cinematic", "Spherical distortion or a flowing typographic twist.", ["Whole layer", "Characters"], "Entrance Exit Distortion", {angle: 120, distance: 55, frequency: 1}, ["angle", "distance", "frequency"], "sphere", "Built-in Spherize when available (2D spherical distortion, not a lit 3D sphere). Otherwise a clearly reported 2D glyph-twist fallback."),
        tasPreset("ink", "Organic Ink Reveal", "Cinematic", "An organic, seeded ink edge grows across the text.", ["Whole layer"], "Entrance Exit Distortion", {softness: 12, density: 12}, ["softness", "density", "contrast"], "ink", "Asset-free procedural alpha-mask ink fallback; no external luma footage or watercolor simulation."),
        tasPreset("aurora", "Aurora / Gradient Morph", "Cinematic", "Four-color typography with drifting gradient anchors.", ["Whole layer"], "Entrance Exit Loop", {frequency: 0.3, continuous: true}, ["colorA", "colorB", "colorC", "colorD", "frequency", "continuous"], "gradient", "Built-in 4-Color Gradient when available; native per-character color flow fallback if unavailable."),
        tasPreset("evaporate", "Evaporate / Motion Blur Exit", "Cinematic", "Glyphs drift, soften and disperse into transparency.", all, "Entrance Exit Distortion", {phase: "Exit", distance: 110, blur: 18}, ["distance", "blur", "angle"], "evaporate"),
        tasPreset("marquee", "Conveyor / Marquee", "Creative Loops", "Repeated editable text moves in a continuous strip.", ["Whole layer"], "Loop", {phase: "Loop", speed: 180, spacing: 60, repetitions: 3, seamless: true}, ["speed", "spacing", "repetitions", "seamless"], "marquee", "Repeats one-line text as editable copies. Multiline, parented or 3D source layers are rejected for reliable tiling; maximum 40 copies.")
    ];
}
function tasFindPreset(id) {
    var presets = tasCatalog();
    var i;
    for (i = 0; i < presets.length; i++) { if (presets[i].id === id) { return presets[i]; } }
    throw new Error("Unknown text preset. Select a built-in preset again.");
}
function tasDefaults() {
    return {preset: "typewriter", mode: "Characters", duration: 0.8, units: "Seconds", phase: "Entrance", direction: "Forward",
        easing: "Smooth", stagger: 0.025, startOffset: 0, endOffset: 0, intensity: 100, seed: 1, motionBlur: true,
        target: "New text", duplicate: true, replace: false, newComp: false, text: "Make every word move.",
        font: "", fontSize: 80, bold: false, fill: "FFFFFF", stroke: "000000", strokeWidth: 0, tracking: 0, leading: 0,
        alignment: "Center", anchor: "Center", box: false, boxWidth: 1000, boxHeight: 500,
        distance: 70, angle: 25, frequency: 3, overshoot: 25, damping: 5, depth: 120, axis: "Y", sections: 2,
        trackingFrom: -35, trackingTo: 0, softness: 12, contrast: 1, beamWidth: 60, blur: 0, cursor: false, softReveal: false,
        alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%", stepped: false, continuous: false,
        rgb: true, glow: 1.8, outline: false, grid: false, density: 8, highlight: false,
        colorA: "5CE1E6", colorB: "B168FF", colorC: "FF88C2", colorD: "FFD166", speed: 180, spacing: 60, repetitions: 3, seamless: true};
}
function tasCopy(object) { return JSON.parse(JSON.stringify(object)); }
function tasLoadOptions() {
    var defaults = tasDefaults();
    var key;
    for (key in defaults) {
        if (defaults.hasOwnProperty(key) && key !== "text") {
            try {
                var loaded = JSON.parse(loadSetting("tas." + key, JSON.stringify(defaults[key])));
                if (typeof defaults[key] === "number" && loaded !== null && String(loaded).length && isFinite(Number(loaded))) { defaults[key] = Number(loaded); }
                else if (typeof loaded === typeof defaults[key] && loaded !== null) { defaults[key] = loaded; }
            } catch (error) { /* Retain default. */ }
        }
    }
    try {
        var preset = tasFindPreset(defaults.preset);
        if (!tasContains(preset.modes, defaults.mode)) { defaults.mode = preset.modes[0]; }
        if (!tasContains(tasDirections(preset.id), defaults.direction)) { defaults.direction = tasDirections(preset.id)[0]; }
        if (preset.id === "marquee") { defaults.phase = "Loop"; }
        else if (defaults.phase === "Loop" && preset.tags.indexOf("Loop") < 0) { defaults.phase = "Entrance"; }
    } catch (presetError) { defaults.preset = "typewriter"; defaults.mode = "Characters"; }
    return defaults;
}
function tasSaveOptions(options) {
    var key;
    for (key in options) { if (options.hasOwnProperty(key) && key !== "text") { saveSetting("tas." + key, JSON.stringify(options[key])); } }
}
function tasFavorites() {
    try { var favorites = JSON.parse(loadSetting("tas.favorites", "[]")); return favorites instanceof Array ? favorites : []; } catch (error) { return []; }
}
function tasContains(list, value) { var i; for (i = 0; i < list.length; i++) { if (list[i] === value) { return true; } } return false; }
function tasToggleFavorite(id) {
    var favorites = tasFavorites();
    var next = [];
    var i;
    for (i = 0; i < favorites.length; i++) { if (favorites[i] !== id) { next.push(favorites[i]); } }
    if (!tasContains(favorites, id)) { next.push(id); }
    if (!saveSetting("tas.favorites", JSON.stringify(next))) { throw new Error("Could not save favorites."); }
}
function tasUserPresets() {
    var result = [];
    var count = Number(loadSetting("tas.user.count", "0"));
    var i;
    for (i = 0; i < Math.min(count, 30); i++) {
        try {
            var json = loadSetting("tas.user." + i + ".a", "") + loadSetting("tas.user." + i + ".b", "");
            var item = JSON.parse(json);
            tasFindPreset(item.options.preset);
            result.push(item);
        } catch (error) { /* Ignore a damaged saved preset. */ }
    }
    return result;
}
function tasSaveUserPreset(name, options) {
    return runAction("Save Text Preset", function () {
        name = String(name).replace(/^\s+|\s+$/g, "");
        if (!name || name.length > 60) { throw new Error("Enter a preset name of 1–60 characters."); }
        var list = tasUserPresets();
        if (list.length >= 30) { throw new Error("The 30 saved-preset limit is reached. Reuse an existing preset or reset the saved library in preferences."); }
        var copy = tasCopy(options);
        delete copy.text;
        var encoded = JSON.stringify({name: name, options: copy});
        if (encoded.length > 2800) { throw new Error("Preset settings are too large to save."); }
        var key = "tas.user." + list.length;
        if (!saveSetting(key + ".a", encoded.substr(0, 1400)) || !saveSetting(key + ".b", encoded.substr(1400)) ||
            !saveSetting("tas.user.count", list.length + 1)) { throw new Error("Could not save the preset to preferences."); }
        return true;
    });
}
function tasFilterPresets(query, category, filter) {
    var presets = tasCatalog();
    var saved = tasUserPresets();
    var favorites = tasFavorites();
    var i;
    for (i = 0; i < saved.length; i++) {
        var custom = tasCopy(tasFindPreset(saved[i].options.preset));
        custom.id = "user:" + i; custom.name = saved[i].name; custom.builtin = false; custom.options = saved[i].options;
        presets.push(custom);
    }
    var result = [];
    query = String(query).toLowerCase();
    for (i = 0; i < presets.length; i++) {
        var p = presets[i];
        var searchable = (p.name + " " + p.category + " " + p.description + " " + p.tags).toLowerCase();
        if (searchable.indexOf(query) < 0 || (category !== "All" && p.category !== category)) { continue; }
        if (filter === "Favorites" && !tasContains(favorites, p.id)) { continue; }
        if (filter !== "All" && filter !== "Favorites" && p.tags.indexOf(filter) < 0) { continue; }
        p.favorite = tasContains(favorites, p.id); result.push(p);
    }
    return result;
}
function tasTextStats(text) {
    text = String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var words = text.match(/\S+/g);
    return {characters: text.length, words: words ? words.length : 0, lines: text.length ? text.split("\n").length : 0};
}
function tasFavoriteAction(id) { return runAction("Favorite Text Preset", function () { tasToggleFavorite(id); return true; }); }
function tasChooseColor(hex) {
    return runAction("Choose Text Color", function () {
        tasColor(hex);
        var chosen = $.colorPicker(parseInt(String(hex).replace(/^#/, ""), 16));
        return chosen < 0 ? null : colorToHex(chosen).substr(1);
    });
}
function tasDirections(id) {
    if (id === "wordCurrent") { return ["Forward"]; }
    if (id === "wordFocus" || id === "letterFocus") { return ["Bottom", "Top"]; }
    if (id === "mask") { return ["Bottom", "Top", "Left", "Right"]; }
    if (id === "typewriter" || id === "decoder" || id === "aurora") { return ["Forward", "Reverse"]; }
    if (id === "slot") { return ["Top", "Bottom"]; }
    if (id === "marquee") { return ["Left", "Right", "Top", "Bottom"]; }
    if (id === "neon" || id === "wiggle" || id === "ransom" || id === "glitch") { return ["Forward"]; }
    if (id === "scatter" || id === "evaporate") { return ["Top", "Bottom", "Left", "Right", "Outward", "Inward"]; }
    return ["Forward", "Reverse", "Left", "Right", "Top", "Bottom"];
}
