// Native ScriptUI presentation only. Core modules own validation and AE mutations.
function buildTextStudio(parent, host, libraryTab, preview) {
    var options = tasLoadOptions();
    var controls = {};
    var styleControls = {};
    var selectedId = options.preset;
    var page = 0;
    var pageSize = 4;
    var results = [];
    var updating = false;
    parent.spacing = 7;
    parent.minimumSize = [280, 0];
    var heading = parent.add("statictext", undefined, "TEXT ANIMATION STUDIO");
    heading.helpTip = "Editable typography, built directly in After Effects.";
    try { heading.graphics.font = ScriptUI.newFont(heading.graphics.font.name, "BOLD", 14); } catch (fontError) { /* Use host font. */ }
    var status = parent.add("statictext", undefined, tasStatus(), {truncate: "end"});
    status.helpTip = "Target composition and current selection. Click Refresh after changing the timeline selection.";
    var sections = parent.add("tabbedpanel");
    sections.alignment = ["fill", "fill"];
    sections.helpTip = "Text, preset library, motion and typography settings.";
    var textTab = tab(sections, "Text");
    if (!libraryTab) { libraryTab = tab(sections, "Presets"); }
    var motionTab = tab(sections, "Motion");
    var typeTab = tab(sections, "Type");
    sections.selection = textTab.nav;
    note(textTab, "Paste text here with Cmd+V. Line breaks are preserved.");
    var editor = textTab.add("edittext", undefined, options.text, {multiline: true, scrolling: true, wantReturn: true});
    editor.preferredSize = [240, 90]; editor.alignment = ["fill", "fill"];
    editor.helpTip = "Editable multiline text. Use Cmd+V to paste from the clipboard. Maximum 3000 characters per operation.";
    var stats = note(textTab, "");
    editor.onChanging = updateStats;
    var textTools = row(textTab);
    button(textTools, "Clear", "Clear the editor only.", function () { editor.text = ""; updateStats(); });
    button(textTools, "Refresh", "Read active composition and selection status.", function () { status.text = tasStatus(); });
    field(textTab, "Target", "target", ["New text", "Selected text"], "New text uses the editor. Selected text preserves its text and typography.");
    check(textTab, "Apply to a duplicate", "duplicate", "Selected mode only. Preserve the original layer by animating a duplicate.");
    check(textTab, "Replace touched expressions", "replace", "Explicitly allow Source Text or Position expression replacement when the selected preset requires it. Underlying keyframes remain intact.");
    check(textTab, "Create comp if needed", "newComp", "If no comp is active, create a 1920×1080, 30 fps, 10-second comp for new text.");
    note(textTab, "Selected text keeps its formatting. Type settings apply to new text.");

    var libraryStatus = note(libraryTab, "Choose a preset to preview");
    var search = libraryTab.add("edittext", undefined, "");
    search.helpTip = "Search preset name, category, description and keywords.";
    var filters = row(libraryTab);
    var category = dropdown(filters, ["All", "Clean Typography", "Bold Motion", "Digital Effects", "Cinematic", "Creative Loops"], "Filter by category.");
    var filter = dropdown(filters, ["All", "Favorites", "Entrance", "Exit", "Loop", "Distortion", "3D", "Minimal"], "Filter by favorite or animation type.");
    var gallery = libraryTab.add("group"); gallery.orientation = "column"; gallery.alignChildren = ["fill", "top"]; gallery.spacing = 8; gallery.preferredSize.height = 200;
    gallery.helpTip = "Preset cards; select a card to load its settings. Thumbnails are schematic, not rendered previews.";
    var cards = [];
    var i;
    for (i = 0; i < 4; i++) { cards.push(makeCard(gallery, i)); }
    var paging = row(libraryTab);
    button(paging, "Previous", "Show previous preset cards.", function () { if (page > 0) { page--; renderCards(); } });
    var pageLabel = note(paging, "");
    button(paging, "Next", "Show next preset cards.", function () { if ((page + 1) * pageSize < results.length) { page++; renderCards(); } });
    var description = note(libraryTab, ""); description.preferredSize.height = 34;
    var compatibility = {text: ""};
    button(libraryTab, "Preset details", "Description and compatibility notes for the current preset.", function () { alert(description.text + "\n\n" + compatibility.text, "BokaChoda"); });
    var saveRow = row(libraryTab);
    var saveName = saveRow.add("edittext", undefined, "My text preset"); saveName.characters = 16;
    saveName.helpTip = "Name for a reusable copy of the current style and timing settings; text itself is not saved.";
    button(saveRow, "Save as Preset", "Save current controls to the user library.", function () {
        if (tasSaveUserPreset(saveName.text, collect())) { refreshGallery(); status.text = libraryStatus.text = "Saved preset to your library."; }
    });
    button(libraryTab, "Style-specific controls…", "Edit the shared selected preset settings.", showStyleDialog);
    button(libraryTab, "Apply Animation", "Apply the shared Studio settings.", function () { execute("apply"); });
    search.onChanging = category.onChange = filter.onChange = function () { page = 0; refreshGallery(); };

    var timingRow = row(motionTab);
    button(timingRow, "Fast", "Set duration to 10 frames.", function () { setTiming(10); });
    button(timingRow, "Standard", "Set duration to 20 frames.", function () { setTiming(20); });
    button(timingRow, "Cinematic", "Set duration to 40 frames.", function () { setTiming(40); });
    field(motionTab, "Duration", "duration", null, "Total duration. Stagger is compressed to fit this duration for large text selections.");
    field(motionTab, "Units", "units", ["Seconds", "Frames"], "Frames are converted using the target comp frame rate.");
    field(motionTab, "Animation", "phase", ["Entrance", "Exit", "Entrance + Exit", "Loop"], "Entrance starts at playhead plus offset. Combined exit ends at layer out-point minus end offset.");
    field(motionTab, "Segmentation", "mode", tasFindPreset(options.preset).modes, "Native selectors group characters, words or lines. Paragraphs are separated by blank lines.");
    field(motionTab, "Direction", "direction", ["Forward", "Reverse", "Left", "Right", "Top", "Bottom", "Outward", "Inward"], "Controls reveal order or movement direction for the selected style.");
    field(motionTab, "Easing", "easing", ["Smooth", "Linear", "Snappy"], "Progress curve for supported motion; continuous expressions use their own rhythm.");
    field(motionTab, "Stagger (s)", "stagger", null, "Per-unit delay in seconds. Capped to 80% of total duration to keep the last unit inside the animation.");
    var advancedTiming = tab(sections, "Advanced");
    field(advancedTiming, "Start offset (s)", "startOffset", null, "Signed seconds relative to the current playhead.");
    field(advancedTiming, "End offset (s)", "endOffset", null, "Seconds before the layer out-point for the exit in Entrance + Exit mode.");
    field(advancedTiming, "Intensity (%)", "intensity", null, "Overall motion magnitude; native intensity slider remains editable on the generated layer.");
    field(advancedTiming, "Random seed", "seed", null, "Stable seed for reproducible text animation.");
    check(advancedTiming, "Motion blur", "motionBlur", "Enable motion blur on generated targets. The composition switch remains under your control.");
    var styleButton = button(motionTab, "Style-specific controls…", "Open advanced controls for the chosen preset.", showStyleDialog);
    var activePreset = note(motionTab, ""); activePreset.preferredSize.height = 34;

    field(typeTab, "Font (PS name)", "font", null, "Installed PostScript font name, for example Arial-BoldMT. Blank uses AE's current font. For a true weight, choose its installed font face.");
    field(typeTab, "Font size", "fontSize", null, "Font size in pixels for new text.");
    check(typeTab, "Faux bold", "bold", "Native faux-bold styling when supported. Use an installed bold font face for production typography.");
    colorField(typeTab, "Fill", "fill");
    colorField(typeTab, "Stroke", "stroke");
    field(typeTab, "Stroke width", "strokeWidth", null, "Zero disables the stroke.");
    field(typeTab, "Tracking", "tracking", null, "Native text tracking.");
    field(typeTab, "Leading", "leading", null, "Line spacing in pixels. Zero uses automatic leading.");
    field(typeTab, "Alignment", "alignment", ["Left", "Center", "Right"], "Paragraph alignment for newly generated text.");
    field(typeTab, "Anchor", "anchor", ["Center", "Top left"], "Anchor position derived from the text's visible bounds.");
    check(typeTab, "Wrap in text box", "box", "Create native paragraph text, automatically wrapping to the dimensions below.");
    field(typeTab, "Box width", "boxWidth", null, "Paragraph text box width in pixels.");
    field(typeTab, "Box height", "boxHeight", null, "Paragraph text box height in pixels. Increase it if long text is clipped.");

    var actionRow = row(parent);
    button(actionRow, "Apply Animation", "Generate the selected preset in the working composition.", function () { execute("apply"); });
    button(actionRow, "Create Text", "Create styled editable text without animation.", function () { execute("create"); });
    var ioRow = row(parent);
    var applyInButton = button(ioRow, "Apply In", "Apply this preset as an entrance.", function () { setControl("phase", "Entrance"); execute("apply"); });
    var applyOutButton = button(ioRow, "Apply Out", "Apply this preset as an exit starting at the playhead.", function () { setControl("phase", "Exit"); execute("apply"); });
    var previewRow = row(parent);
    button(previewRow, "Preview", "Generate a separate disposable comp using the actual preset renderer. Press Space in its viewer to play.", function () { execute("preview"); });
    button(previewRow, "Close Preview", "Remove the current disposable preview and return to the source comp.", function () { tasClosePreview(); status.text = tasStatus(); });
    button(previewRow, "Reset", "Restore Studio defaults without modifying the project.", function () {
        options = tasDefaults(); selectedId = options.preset; editor.text = options.text; syncControls(); selectPreset(tasFindPreset(options.preset), false); updateStats();
    });
    controls.phase.onChange = controls.mode.onChange = updateCapabilities;
    controls.target.onChange = updateCapabilities;
    syncControls(); updateStats(); refreshGallery(); selectPreset(tasFindPreset(options.preset), false);

    if (preview) { preview.bind(collect); }
    return {collect: collect, select: function (p) { selectPreset(p, true); },
        navigate: function (name) { sections.selection = (name === "Typography" ? typeTab : name === "Text and selection" ? textTab : motionTab).nav;
            if (name === "Advanced timing") { sections.selection = advancedTiming.nav; }
            if (name === "Style controls") { showStyleDialog(); } }, execute: execute,
        resize: function (width, height) {
            var nextSize = height < 600 ? 1 : height < 800 ? 2 : 4;
            if (nextSize !== pageSize) { pageSize = nextSize; page = 0; refreshGallery(); }
            gallery.bcHeight = pageSize * 50; gallery.preferredSize.height = gallery.bcHeight;
            var c; for (c = 0; c < cards.length; c++) { cards[c].group.maximumSize.height = c < pageSize ? 60 : 0; }
            filters.orientation = width < 380 ? "column" : "row";
            saveRow.orientation = width < 420 ? "column" : "row";
            previewRow.orientation = width < 380 ? "column" : "row";
        }};
    function changed() { if (preview) { preview.studio(); } }
    function tab(group, label) { var t = group.add("tab", undefined, label); t.orientation = "column"; t.alignChildren = ["fill", "top"]; t.spacing = 6; t.margins = 9; t.helpTip = label + " settings."; return bcResponsivePage(t, host); }
    function row(group) { var r = group.add("group"); r.orientation = "row"; r.alignChildren = ["fill", "center"]; r.alignment = ["fill", "top"]; r.spacing = 6; r.helpTip = "Related controls."; return r; }
    function note(group, label) { var n = group.add("statictext", undefined, label, {multiline: true}); n.helpTip = label; return n; }
    function button(group, label, tip, fn) { var b = group.add("button", undefined, label); b.helpTip = tip; b.preferredSize.height = 26; b.alignment = ["fill", "top"]; b.onClick = fn; return b; }
    function dropdown(group, items, tip) { var d = group.add("dropdownlist", undefined, items); d.selection = 0; d.helpTip = tip; d.alignment = ["fill", "center"]; return d; }
    function field(group, label, key, values, tip, registry) {
        var r = row(group); var caption = note(r, label); caption.preferredSize.width = 100;
        var input = values ? dropdown(r, values, tip) : r.add("edittext", undefined, String(options[key]));
        input.helpTip = tip; input.alignment = ["fill", "center"]; if (!values) { input.characters = 12; }
        (registry || controls)[key] = input;
        input.onChange = changed; if (!values) { input.onChanging = changed; }
        return input;
    }
    function check(group, label, key, tip, registry) { var c = group.add("checkbox", undefined, label); c.helpTip = tip; c.value = !!options[key]; (registry || controls)[key] = c; c.onClick = changed; return c; }
    function colorField(group, label, key, registry) {
        var r = row(group); var caption = note(r, label); caption.preferredSize.width = 100;
        var input = r.add("edittext", undefined, String(options[key])); input.characters = 8; input.helpTip = "Six-digit RGB hex color.";
        (registry || controls)[key] = input; input.onChanging = changed;
        button(r, "Pick", "Open the native color picker.", function () { var color = tasChooseColor(input.text); if (color !== null) { input.text = color; changed(); } });
    }
    function readControl(c) { if (c.type === "checkbox") { return c.value; } if (c.type === "dropdownlist") { return c.selection ? c.selection.text : ""; } return c.text; }
    function writeControl(c, value) {
        if (c.type === "checkbox") { c.value = !!value; }
        else if (c.type === "dropdownlist") { var j; for (j = 0; j < c.items.length; j++) { if (c.items[j].text === String(value)) { c.selection = j; return; } } c.selection = 0; }
        else { c.text = String(value); }
    }
    function setControl(key, value) { options[key] = value; if (controls[key]) { writeControl(controls[key], value); } }
    function collect() { var key; for (key in controls) { if (controls.hasOwnProperty(key)) { options[key] = readControl(controls[key]); } } options.text = editor.text; return tasCopy(options); }
    function syncControls() { var key; for (key in controls) { if (controls.hasOwnProperty(key)) { writeControl(controls[key], options[key]); } } }
    function updateStats() { var s = tasTextStats(editor.text); stats.text = s.characters + " characters  •  " + s.words + " words  •  " + s.lines + " lines"; }
    function setTiming(frames) { setControl("units", "Frames"); setControl("duration", frames); changed(); }
    function relayout() { if (host.bcReflow) { host.bcReflow(); } else { host.layout.layout(true); host.layout.resize(); } }
    function execute(kind) {
        var o = collect();
        if (kind === "create") { o.target = "New text"; }
        status.text = "Building editable text…";
        var result = tasApply(o, kind);
        status.text = libraryStatus.text = result ? result.message : "No animation committed. See the alert for details.";
    }
    function selectPreset(p, changeDefaults) {
        if (updating) { return; }
        collect(); selectedId = p.id;
        if (!p.builtin) { var text = options.text; options = tasCopy(p.options); options.text = text; }
        else {
            options.preset = p.id;
            if (changeDefaults) { var key; for (key in p.defaults) { if (p.defaults.hasOwnProperty(key) && key !== "duration" && key !== "stagger") { options[key] = p.defaults[key]; } } }
        }
        var base = tasFindPreset(options.preset);
        controls.mode.removeAll();
        var j; for (j = 0; j < base.modes.length; j++) { controls.mode.add("item", base.modes[j]); }
        if (!tasContains(base.modes, options.mode)) { options.mode = base.modes[0]; }
        var directions = tasDirections(base.id);
        controls.direction.removeAll();
        for (j = 0; j < directions.length; j++) { controls.direction.add("item", directions[j]); }
        if (!tasContains(directions, options.direction)) { options.direction = directions[0]; }
        var phases = base.id === "marquee" ? ["Loop"] : ["Entrance", "Exit", "Entrance + Exit"];
        if (base.id !== "marquee" && base.tags.indexOf("Loop") >= 0) { phases.push("Loop"); }
        controls.phase.removeAll();
        for (j = 0; j < phases.length; j++) { controls.phase.add("item", phases[j]); }
        if (base.id === "marquee") { options.phase = "Loop"; }
        else if (options.phase === "Loop" && base.tags.indexOf("Loop") < 0) { options.phase = "Entrance"; }
        description.text = p.name + " — " + p.description;
        compatibility.text = p.compatibility;
        activePreset.text = "Selected: " + p.name;
        syncControls(); updateCapabilities(); renderCards(); if (preview) { preview.studio(changeDefaults); }
    }
    function updateCapabilities() {
        var id = options.preset;
        var phase = readControl(controls.phase);
        var mode = readControl(controls.mode);
        var loop = phase === "Loop";
        controls.duration.enabled = controls.units.enabled = controls.easing.enabled = !loop;
        controls.stagger.enabled = !loop && mode !== "Whole layer";
        controls.endOffset.enabled = phase === "Entrance + Exit";
        controls.direction.enabled = tasDirections(id).length > 1;
        controls.intensity.enabled = id !== "typewriter" && id !== "wipe" && id !== "marquee";
        controls.seed.enabled = /^(decoder|slot|wiggle|ransom|glitch|neon|scatter|ink|evaporate)$/.test(id);
        controls.duplicate.enabled = controls.replace.enabled = readControl(controls.target) === "Selected text";
        controls.newComp.enabled = readControl(controls.target) === "New text";
        applyInButton.enabled = applyOutButton.enabled = id !== "marquee";
        changed();
    }
    function refreshGallery() { results = tasFilterPresets(search.text, category.selection.text, filter.selection.text); page = Math.min(page, Math.max(0, Math.ceil(results.length / pageSize) - 1)); renderCards(); }
    function makeCard(group, slot) {
        var card = group.add("group"); card.orientation = "row"; card.alignChildren = ["fill", "center"]; card.spacing = 5; card.helpTip = "Select preset or toggle favorite.";
        var thumb = card.add("panel"); thumb.preferredSize = [40, 36]; thumb.maximumSize = [40, 36]; thumb.alignment = ["left", "center"]; thumb.helpTip = "Schematic preview of the actual animation style.";
        var cardText = card.add("group"); cardText.orientation = "column"; cardText.alignChildren = ["fill", "top"]; cardText.spacing = 0; cardText.alignment = ["fill", "center"];
        var choose = cardText.add("button", undefined, ""); choose.alignment = ["fill", "center"]; choose.preferredSize.height = 26;
        var meta = cardText.add("statictext", undefined, "", {truncate: "end"}); meta.preferredSize.height = 15; meta.helpTip = "Preset category and library source.";
        var star = card.add("button", undefined, "+"); star.preferredSize = [28, 28]; star.maximumSize = [28, 28]; star.alignment = ["right", "center"]; star.helpTip = "Toggle favorite.";
        choose.onClick = function () { var item = results[page * pageSize + slot]; if (item) { selectPreset(item, true); } };
        star.onClick = function () { var item = results[page * pageSize + slot]; if (item) { tasFavoriteAction(item.id); refreshGallery(); } };
        thumb.onDraw = function () { drawThumbnail(this, results[page * pageSize + slot]); };
        return {group: card, thumb: thumb, choose: choose, star: star, meta: meta};
    }
    function renderCards() {
        var j;
        for (j = 0; j < cards.length; j++) {
            var item = j < pageSize ? results[page * pageSize + j] : null; var card = cards[j]; card.group.visible = !!item;
            if (item) {
                card.choose.text = (item.id === selectedId ? "✓ " : "") + item.name + (item.builtin ? "" : " [Saved]");
                card.choose.helpTip = item.category + " • " + (item.builtin ? "Built-in" : "User saved") + "\n" + item.description;
                card.meta.text = item.category + " · " + (item.builtin ? "Built-in" : "User saved");
                card.star.text = item.favorite ? "★" : "☆";
                // Panel has no notify() in AE. Visibility changes request a native repaint.
                card.thumb.visible = false;
                card.thumb.visible = true;
            }
        }
        pageLabel.text = results.length ? (page + 1) + " / " + Math.ceil(results.length / pageSize) : "No matches";
    }
    function drawThumbnail(canvas, item) {
        var g = canvas.graphics;
        var background = g.newBrush(g.BrushType.SOLID_COLOR, [0.10, 0.12, 0.15, 1]);
        g.newPath(); g.rectPath(0, 0, canvas.size.width, canvas.size.height); g.fillPath(background);
        if (!item) { return; }
        var accent = g.newBrush(g.BrushType.SOLID_COLOR, item.id === selectedId ? [0.48, 0.46, 0.95, 1] : [0.54, 0.57, 0.68, 1]);
        var j;
        for (j = 0; j < 5; j++) {
            var x = 5 + j * 7; var y = 12; var height = 13;
            if (/wave|wiggle|sphere/.test(item.preview)) { y += Math.sin(j * 1.1) * 6; }
            if (/scatter|ransom|evaporate/.test(item.preview)) { y += (j % 3 - 1) * 7; }
            if (/type|mask|wipe|ink/.test(item.preview)) { height = Math.max(2, 16 - j * 3); }
            if (/bounce|rotate|slot/.test(item.preview)) { height = 5 + j * 3; }
            if (/tracking|split|marquee/.test(item.preview)) { x = 2 + j * 8; }
            if (/glitch|scramble/.test(item.preview)) { x += j % 2 ? 2 : -1; y += j % 2 ? 4 : -4; }
            var brush = item.preview === "gradient" || item.preview === "neon" ? g.newBrush(g.BrushType.SOLID_COLOR, [0.35 + j * 0.12, 0.8 - j * 0.1, 0.95, 1]) : accent;
            g.newPath(); g.rectPath(x, y, 4, height); g.fillPath(brush);
        }
    }
    function showStyleDialog() {
        collect(); styleControls = {};
        var preset = tasFindPreset(options.preset);
        var dialog = new Window("dialog", preset.name + " — Style"); dialog.orientation = "column"; dialog.alignChildren = ["fill", "top"]; dialog.margins = 14;
        note(dialog, preset.compatibility);
        var labels = {cursor: "Blinking cursor", softReveal: "Soft opacity reveal", frequency: "Frequency (Hz)", alphabet: "Scramble alphabet", trackingFrom: "Tracking start", trackingTo: "Tracking end", distance: "Distance / spread", softness: "Edge softness", contrast: "Mask contrast", beamWidth: "Highlight width", blur: "Blur amount", sections: "Section count", overshoot: "Overshoot (%)", damping: "Damping", axis: "Rotation axis", angle: "Rotation (degrees)", depth: "Depth", stepped: "Stepped motion", continuous: "Continuous treatment", rgb: "RGB text echoes", glow: "Glow intensity", outline: "Outline treatment", grid: "Grid reveal", density: "Grid / edge density", highlight: "Highlight pass", speed: "Speed (px/sec)", spacing: "Copy spacing", repetitions: "Minimum copies", seamless: "Seamless loop", colorA: "Color 1", colorB: "Color 2", colorC: "Color 3", colorD: "Color 4"};
        var j;
        for (j = 0; j < preset.controls.length; j++) {
            var key = preset.controls[j];
            if (key.indexOf("color") === 0) { colorField(dialog, labels[key], key, styleControls); }
            else if (typeof tasDefaults()[key] === "boolean") { check(dialog, labels[key], key, labels[key] + " for " + preset.name + ".", styleControls); }
            else { field(dialog, labels[key], key, key === "axis" ? ["X", "Y", "Z"] : null, labels[key] + " for " + preset.name + ".", styleControls); }
        }
        var key;
        for (key in styleControls) { if (styleControls.hasOwnProperty(key)) { writeControl(styleControls[key], options[key]); } }
        if (styleControls.cursor && styleControls.softReveal) {
            styleControls.softReveal.enabled = !styleControls.cursor.value;
            styleControls.cursor.onClick = function () { styleControls.softReveal.enabled = !styleControls.cursor.value; };
        }
        if (styleControls.highlight && styleControls.beamWidth) {
            styleControls.beamWidth.enabled = styleControls.highlight.value;
            styleControls.highlight.onClick = function () { styleControls.beamWidth.enabled = styleControls.highlight.value; };
        }
        var buttons = row(dialog);
        button(buttons, "Cancel", "Discard these style-control edits.", function () { dialog.close(0); });
        button(buttons, "Done", "Use these style settings for the next animation.", function () { dialog.close(1); });
        if (dialog.show() === 1) { for (key in styleControls) { if (styleControls.hasOwnProperty(key)) { options[key] = readControl(styleControls[key]); } } changed(); }
    }
}
