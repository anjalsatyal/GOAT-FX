// Native ScriptUI presentation only. Core modules own validation and AE mutations.
function buildTextStudio(parent, host, libraryTab, preview) {
    var options = tasLoadOptions();
    var controls = {};
    var styleControls = {};
    var selectedId = options.preset;
    var page = 0;
    var pageSize = 6;
    var gridColumns = 0, thumbnailProgress = 1, lastClickId = "", lastClickTime = -1000;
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

    var libraryStatus = note(libraryTab, "Click to preview · double-click to apply to selected text");
    var search = libraryTab.add("edittext", undefined, "");
    search.helpTip = "Search preset name, category, description and keywords.";
    var filters = row(libraryTab);
    var category = dropdown(filters, ["All", "Clean Typography", "Bold Motion", "Digital Effects", "Cinematic", "Creative Loops"], "Filter by category.");
    var filter = dropdown(filters, ["All", "Favorites", "Entrance", "Exit", "Loop", "Distortion", "3D", "Minimal"], "Filter by favorite or animation type.");
    var gallery = libraryTab.add("group"); gallery.orientation = "column"; gallery.alignChildren = ["fill", "top"]; gallery.spacing = 8; gallery.preferredSize.height = 200;
    gallery.helpTip = "Preset cards; select a card to load its settings. Text thumbnails are illustrative; exact effects require AE Preview.";
    var cards = [];
    var i;
    buildGrid(2);
    var paging = row(libraryTab);
    button(paging, "Previous", "Show previous preset cards.", function () { if (page > 0) { page--; renderCards(); } });
    var pageLabel = note(paging, "");
    button(paging, "Next", "Show next preset cards.", function () { if ((page + 1) * pageSize < results.length) { page++; renderCards(); } });
    var description = note(libraryTab, ""); description.preferredSize.height = 34;
    var compatibility = {text: ""};
    button(libraryTab, "Preset details", "Description and compatibility notes for the current preset.", function () { alert(description.text + "\n\n" + compatibility.text, "EDIT SUITE"); });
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

    if (preview) { preview.bind(collect); preview.onFrame(function (p) {
        thumbnailProgress = p;
        var k; for (k = 0; k < cards.length; k++) { if (cards[k].group.visible) { cards[k].thumb.visible = false; cards[k].thumb.visible = true; } }
    }); }
    return {collect: collect, select: function (p) { selectPreset(p, true); },
        navigate: function (name) { sections.selection = (name === "Typography" ? typeTab : name === "Text and selection" ? textTab : motionTab).nav;
            if (name === "Advanced timing") { sections.selection = advancedTiming.nav; }
            if (name === "Style controls") { showStyleDialog(); } }, execute: execute,
        resize: function (width, height) {
            var columns = width < 460 ? 1 : width < 740 ? 2 : 3;
            if (columns !== gridColumns) { buildGrid(columns); renderCards(); }
            gallery.preferredSize.height = Math.ceil(pageSize / columns) * 140;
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
    function buildGrid(columns) {
        while (gallery.children.length) { gallery.remove(gallery.children[0]); }
        cards = []; gridColumns = columns;
        var k, gridRow;
        for (k = 0; k < pageSize; k++) {
            if (k % columns === 0) { gridRow = row(gallery); gridRow.alignChildren = ["fill", "top"]; }
            cards.push(makeCard(gridRow, k));
        }
    }
    function cardClick(slot) {
        var item = results[page * pageSize + slot]; if (!item) { return; }
        var now = new Date().getTime(), doubleClick = lastClickId === item.id && now - lastClickTime >= 0 && now - lastClickTime < 450;
        lastClickId = item.id; lastClickTime = now;
        selectPreset(item, true);
        if (doubleClick) {
            lastClickTime = -1000;
            // Direct-apply is explicit for this gesture; normal Apply keeps its UI options.
            var o = collect(); o.target = "Selected text"; o.duplicate = false; o.newComp = false;
            var result = tasApply(o, "apply");
            status.text = libraryStatus.text = result ? "Applied to " + result.count + " selected text layer(s). Undo once to remove." : "Not applied. Select unlocked text; see the alert for details.";
        }
    }
    function makeCard(group, slot) {
        var card = group.add("group"); card.orientation = "column"; card.alignChildren = ["fill", "top"]; card.alignment = ["fill", "top"]; card.spacing = 4; card.minimumSize.width = 110;
        var thumb = card.add("panel"); thumb.preferredSize = [150, 90]; thumb.minimumSize = [100, 90]; thumb.maximumSize.height = 90;
        thumb.helpTip = "Click to loop this illustrative text preview. Double-click to apply directly to selected timeline text (no duplicate).";
        var footer = row(card);
        var choose = footer.add("button", undefined, ""); choose.alignment = ["fill", "center"]; choose.preferredSize.height = 26; choose.minimumSize.width = 60;
        var star = footer.add("button", undefined, "+"); star.preferredSize = [26, 26]; star.maximumSize = [26, 26]; star.helpTip = "Toggle favorite.";
        var meta = card.add("statictext", undefined, "", {truncate: "end"}); meta.preferredSize.height = 15; meta.helpTip = "Preset category and source.";
        choose.onClick = function () { cardClick(slot); };
        if (thumb.addEventListener) { thumb.addEventListener("click", function () { cardClick(slot); }); }
        else { thumb.onClick = function () { cardClick(slot); }; }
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
        if (!item) { return; }
        var o = tasDefaults(), key, values = item.builtin ? item.defaults : item.options;
        for (key in values) { if (values.hasOwnProperty(key)) { o[key] = values[key]; } }
        if (item.builtin) { o.preset = item.id; }
        // Same motion sketch renderer as the main preview, scaled for the card.
        o.fontSize = 30; o.distance = Math.min(Number(o.distance), 70); o.mode = tasFindPreset(o.preset).modes[0];
        bcPaintPreview(canvas, o, thumbnailProgress, "EDIT SUITE", Math.max(0.05, Number(o.duration) || 0.8));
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
