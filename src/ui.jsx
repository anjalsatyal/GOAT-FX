// ScriptUI layout and event wiring only.
function buildPanel(thisObj) {
    var panel = thisObj instanceof Panel ? thisObj : new Window("palette", "EDIT SUITE", undefined, {resizeable: true});
    var root = panel;
    root.minimumSize = [240, 200]; root.preferredSize = [420, 640];
    var scrollHost = bcScrollHost(root); panel = scrollHost.content;
    panel.orientation = "column";
    panel.alignChildren = ["fill", "top"];
    panel.spacing = 6;
    panel.margins = 8;
    panel.minimumSize = [0, 0];
    panel.preferredSize.width = 398;
    panel.helpTip = "Create and automate layers in the active composition.";
    var searchLabel = panel.add("statictext", undefined, "Find an action or preset");
    var search = panel.add("edittext", undefined, ""); search.helpTip = "Search actions, presets, typography and timing. Select a result to navigate.";
    var hits = panel.add("dropdownlist"); hits.helpTip = "Search results, grouped by Action, Tool and Preset."; hits.visible = false; hits.maximumSize.height = 0;
    var live = buildLivePreview(panel); live.box.visible = false; live.box.maximumSize.height = 0;
    var feedback = panel.add("statictext", undefined, "Ready", {truncate: "end"});
    feedback.helpTip = "Last action outcome. Errors and skipped-layer details also appear in alerts.";
    var actions = {};
    var tabs = panel.add("tabbedpanel");
    tabs.alignChildren = ["fill", "fill"];
    tabs.alignment = ["fill", "fill"];
    tabs.helpTip = "Quick Actions, Layers, Comps, Animate and Presets.";
    try { tabs.graphics.font = ScriptUI.newFont(tabs.graphics.font.name, "REGULAR", 10); } catch (tabFontError) {}
    var quickTab = addTab("Quick Actions", "Your saved shortcuts. Customize below.");
    var layersTab = addTab("Layers", "Create layers in the active composition.");
    var compsTab = addTab("Comps", "Composition tools.");
    var animateTab = addTab("Animate", "Layer motion and editable text animation.");
    var presetsTab = addTab("Presets", "Browse the shared text animation library.");
    var animateSections = animateTab.add("tabbedpanel"); animateSections.alignment = ["fill", "fill"];
    animateSections.helpTip = "Switch between simple layer keyframes and the full Text Studio.";
    var keyframesTab = animateSections.add("tab", undefined, "Layer Motion"); keyframesTab.orientation = "column"; keyframesTab.alignChildren = ["fill", "top"]; keyframesTab.spacing = 5; keyframesTab.margins = 8; keyframesTab = bcResponsivePage(keyframesTab, panel);
    var studioTab = animateSections.add("tab", undefined, "Text Studio"); studioTab.orientation = "column"; studioTab.alignChildren = ["fill", "top"]; animateSections.selection = studioTab;
    addNote(compsTab, "New composition name");
    var compNameInput = compsTab.add("edittext", undefined, loadSetting("compName", "New Comp"));
    compNameInput.helpTip = "Name for the new composition; remembered after creation.";
    var presetInput = compsTab.add("dropdownlist");
    var compPresets = getCompPresets();
    var presetIndex;
    for (presetIndex = 0; presetIndex < compPresets.length; presetIndex++) {
        presetInput.add("item", compPresets[presetIndex].label);
    }
    presetInput.selection = 0;
    presetInput.helpTip = "Choose composition dimensions and frame rate. All presets use square pixels.";
    var compDurationRow = compsTab.add("group");
    compDurationRow.helpTip = "New composition length in seconds.";
    addNote(compDurationRow, "Duration (seconds)");
    var compDurationInput = compDurationRow.add("edittext", undefined, String(getCompDuration()));
    compDurationInput.characters = 7;
    compDurationInput.helpTip = "Positive duration in seconds, at least one frame and at most 10800 seconds. Remembered between sessions.";
    compDurationInput.onChange = function () { rememberCompDuration(compDurationInput.text); };
    addButton(compsTab, "New Composition", "Create a composition from the selected preset and open its viewer.", function () {
        return createComp(compNameInput.text, compDurationInput.text, presetInput.selection.index);
    });
    addNote(compsTab, "Pre-composition name");
    var precompNameInput = compsTab.add("edittext", undefined, "Pre-comp");
    precompNameInput.helpTip = "Name of the composition containing every selected layer.";
    addButton(compsTab, "Pre-compose Selected Layers", "Move all attributes into a new composition and fit its duration to the selected layers’ time span. Unlock selected layers first.", function () {
        return precomposeSelectedLayers(precompNameInput.text);
    });
    addButton(compsTab, "Set Work Area to Selection", "Span all selected layer in/out points, including locked layers, clamped to the composition duration.", function () {
        return setWorkAreaToSelectedLayers();
    });
    addNote(layersTab, "Text content");
    var textInput = layersTab.add("edittext", undefined, "Hello world");
    textInput.helpTip = "Text to create, visually centered in the active composition.";
    addButton(layersTab, "Add Text Layer", "Create a centered text layer using the text above.", function () {
        return addTextLayer(textInput.text);
    });
    var solidColor = getLastSolidColor();
    var solidButton = addButton(layersTab, "Add Solid", "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor), function () {
        var picked = addSolid();
        if (picked !== null && picked !== undefined) {
            solidColor = picked;
            solidButton.helpTip = "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor);
            swatch.visible = false; swatch.visible = true;
        }
        return picked;
    });
    var swatch = layersTab.add("panel"); swatch.preferredSize = [32, 10]; swatch.maximumSize = [32, 10]; swatch.helpTip = "Last solid color";
    swatch.onDraw = function () { var g = this.graphics, rgb = colorToRGB(solidColor); g.newPath(); g.rectPath(0, 0, this.size.width, this.size.height); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1])); };
    addButton(layersTab, "Add Null", "Create a null at the center of the active composition.", function () { return addNull(); });
    addButton(layersTab, "Add Adjustment Layer", "Create a composition-sized adjustment layer.", function () { return addAdjustmentLayer(); });
    addButton(layersTab, "Color Corrector", "Create a full-comp Lumetri adjustment layer: Saturation 104, Contrast 5, Shadows -5.", function () { return addColorCorrector(); });
    var durationRow = keyframesTab.add("group");
    durationRow.helpTip = "Animation length in seconds.";
    addNote(durationRow, "Duration (seconds)");
    var durationInput = durationRow.add("edittext", undefined, String(getKeyframeDuration()));
    durationInput.characters = 7;
    durationInput.helpTip = "Positive duration in seconds; remembered between sessions. Animation must fit within each layer.";
    durationInput.onChange = function () { rememberKeyframeDuration(durationInput.text); };
    var startRow = keyframesTab.add("group");
    startRow.helpTip = "Choose where animation starts.";
    addNote(startRow, "Start at");
    var startInput = startRow.add("dropdownlist", undefined, ["Layer in-point", "Current time"]);
    startInput.selection = 0;
    startInput.helpTip = "Layer in-point: Fade Out ends at the out-point. Current time: all actions start at the playhead.";
    addButton(keyframesTab, "Fade In", "Opacity 0 to 100. Replaces keys within the animation interval.", function () {
        return fadeIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    addButton(keyframesTab, "Fade Out", "Opacity 100 to 0. Replaces keys within the animation interval.", function () {
        return fadeOut(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var directionRow = keyframesTab.add("group");
    directionRow.helpTip = "Choose the edge from which the layer enters.";
    addNote(directionRow, "Slide from");
    var directionInput = directionRow.add("dropdownlist", undefined, ["left", "right", "top", "bottom"]);
    directionInput.selection = 0;
    directionInput.helpTip = "Slide In supports unparented 2D layers, including separated Position dimensions.";
    addButton(keyframesTab, "Slide In", "Move from off-screen to Position sampled at the playhead. Replaces keys in the interval. Bounds exclude effects.", function () {
        return slideIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current", directionInput.selection.text);
    });
    addButton(keyframesTab, "Pop Scale", "Scale from zero to 115% of current scale, then settle at current scale. Replaces keys in the interval.", function () {
        return popScale(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var studio = buildTextStudio(studioTab, panel, presetsTab, live);
    var previewChoice = keyframesTab.add("dropdownlist", undefined, ["Fade In", "Fade Out", "Slide In", "Pop Scale"]); previewChoice.selection = 0;
    previewChoice.helpTip = "Choose a layer animation to preview without applying it.";
    function basicPreview() { live.basic(["fadeIn", "fadeOut", "slide", "pop"][previewChoice.selection.index], previewChoice.selection.text, function () { return durationInput.text; }, function () { return directionInput.selection.text; }); }
    previewChoice.onChange = directionInput.onChange = basicPreview;
    durationInput.onChanging = basicPreview;
    animateSections.onChange = function () { if (animateSections.selection === keyframesTab.nav) { basicPreview(); } else { live.studio(); } };
    bcBuildDashboard(quickTab, actions, feedback);
    tabs.selection = quickTab.nav;
    tabs.onChange = function () {
        var visible = tabs.selection === animateTab || tabs.selection === presetsTab.nav;
        live.show(visible); panel.bcReflow();
    };
    var found = [];
    search.onChanging = function () {
        found = bcSearch(search.text); hits.removeAll(); var i;
        for (i = 0; i < found.length; i++) { hits.add("item", found[i].label); }
        hits.visible = /\S/.test(search.text); hits.maximumSize.height = hits.visible ? 28 : 0;
        if (!found.length && hits.visible) { hits.add("item", "No matches"); }
        panel.layout.layout(true);
    };
    hits.onChange = function () {
        if (!hits.selection || !found[hits.selection.index]) { return; }
        var hit = found[hits.selection.index];
        if (hit.preset) { tabs.selection = presetsTab.nav; live.show(true); studio.select(hit.preset); }
        else if (hit.tool) { tabs.selection = animateTab; animateSections.selection = studioTab; studio.navigate(hit.tool); }
        else { var action = actions[hit.action]; tabs.selection = action.tab === keyframesTab ? animateTab : action.tab.nav;
            if (action.tab === keyframesTab) { animateSections.selection = keyframesTab.nav; } action.button.active = true; }
        tabs.onChange();
    };
    root.onClose = function () { live.dispose(); };
    var reflowing = false;
    panel.bcReflow = function () {
        if (reflowing) { return; } reflowing = true;
        try {
            var width = root.size ? (root.size.width || root.size[0] || 420) : 420;
            var height = root.size ? (root.size.height || root.size[1] || 640) : 640;
            live.resize(width, height);
            studio.resize(width, height);
            var budget = Math.max(64, height - (live.box.visible ? 350 : 180));
            var i; for (i = 0; i < panel.bcPages.length; i++) { panel.bcPages[i].update(Math.max(64, budget - panel.bcPages[i].reserve)); }
            scrollHost.layout();
        } finally { reflowing = false; }
    };
    root.bcReflow = panel.bcReflow;
    root.onResizing = root.onResize = panel.bcReflow;
    root.onDeactivate = function () { live.stop(); };
    bcTheme(panel);
    panel.layout.layout(true);
    panel.bcReflow();
    if (root instanceof Window) { root.center(); root.show(); }
    return root;

    function addTab(title, tip) {
        var tab = tabs.add("tab", undefined, title);
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = 8;
        tab.helpTip = tip;
        if (title !== "Animate" && title !== "Presets") { return bcResponsivePage(tab, panel); }
        tab.nav = tab; return tab;
    }
    function addNote(parent, label) {
        var note = parent.add("statictext", undefined, label, {multiline: true});
        note.helpTip = label;
        return note;
    }
    function addButton(parent, label, tip, handler) {
        var button = parent.add("button", undefined, label);
        button.preferredSize = [220, 26];
        button.helpTip = tip;
        button.onClick = function () {
            var result = handler();
            feedback.text = result === null ? label + ": canceled or unavailable; see any alert." : typeof result === "number" && label !== "Add Solid" ? label + ": animated " + result + " layer(s)." : label + ": complete.";
        };
        actions[label] = {button: button, tab: parent};
        return button;
    }
}
