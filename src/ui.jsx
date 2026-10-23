// ScriptUI layout and event wiring only.
function buildPanel(thisObj) {
    var panel = thisObj instanceof Panel ? thisObj : new Window("palette", "BokaChoda", undefined, {resizeable: true});
    panel.orientation = "column";
    panel.alignChildren = ["fill", "top"];
    panel.spacing = 10;
    panel.margins = 12;
    panel.minimumSize = [300, 300];
    panel.helpTip = "Create and automate layers in the active composition.";
    var tabs = panel.add("tabbedpanel");
    tabs.alignChildren = ["fill", "fill"];
    tabs.alignment = ["fill", "fill"];
    tabs.helpTip = "Choose composition, layer or keyframe tools.";
    var compsTab = addTab("Comps", "Composition tools.");
    var layersTab = addTab("Layers", "Create layers in the active composition.");
    var keyframesTab = addTab("Keyframes", "Animation tools.");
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
        createComp(compNameInput.text, compDurationInput.text, presetInput.selection.index);
    });
    addNote(compsTab, "Pre-composition name");
    var precompNameInput = compsTab.add("edittext", undefined, "Pre-comp");
    precompNameInput.helpTip = "Name of the composition containing every selected layer.";
    addButton(compsTab, "Pre-compose Selected Layers", "Move all selected layers and their attributes into a new composition. Unlock selected layers first.", function () {
        precomposeSelectedLayers(precompNameInput.text);
    });
    addButton(compsTab, "Set Work Area to Selection", "Span all selected layer in/out points, including locked layers, clamped to the composition duration.", function () {
        setWorkAreaToSelectedLayers();
    });
    addNote(layersTab, "Text content");
    var textInput = layersTab.add("edittext", undefined, "Hello world");
    textInput.helpTip = "Text to create, visually centered in the active composition.";
    addButton(layersTab, "Add Text Layer", "Create a centered text layer using the text above.", function () {
        addTextLayer(textInput.text);
    });
    var solidColor = getLastSolidColor();
    var solidButton = addButton(layersTab, "Add Solid", "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor), function () {
        var picked = addSolid();
        if (picked !== null && picked !== undefined) {
            solidColor = picked;
            solidButton.helpTip = "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor);
            solidButton.notify("onDraw");
        }
    });
    solidButton.onDraw = function () {
        var graphics = this.graphics;
        graphics.drawOSControl();
        var rgb = colorToRGB(solidColor);
        var brush = graphics.newBrush(graphics.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1]);
        graphics.rectPath(10, (this.size.height - 12) / 2, 12, 12);
        graphics.fillPath(brush);
    };
    addButton(layersTab, "Add Null", "Create a null at the center of the active composition.", function () { addNull(); });
    addButton(layersTab, "Add Adjustment Layer", "Create a composition-sized adjustment layer.", function () { addAdjustmentLayer(); });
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
        fadeIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    addButton(keyframesTab, "Fade Out", "Opacity 100 to 0. Replaces keys within the animation interval.", function () {
        fadeOut(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var directionRow = keyframesTab.add("group");
    directionRow.helpTip = "Choose the edge from which the layer enters.";
    addNote(directionRow, "Slide from");
    var directionInput = directionRow.add("dropdownlist", undefined, ["left", "right", "top", "bottom"]);
    directionInput.selection = 0;
    directionInput.helpTip = "Slide In supports unparented 2D layers, including separated Position dimensions.";
    addButton(keyframesTab, "Slide In", "Move from off-screen to Position sampled at the playhead. Replaces keys in the interval. Bounds exclude effects.", function () {
        slideIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current", directionInput.selection.text);
    });
    addButton(keyframesTab, "Pop Scale", "Scale from zero to 115% of current scale, then settle at current scale. Replaces keys in the interval.", function () {
        popScale(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var studioTab = addTab("Text Studio", "Create editable text animation from a library of presets.");
    buildTextStudio(studioTab, panel);
    tabs.selection = layersTab;
    panel.onResizing = panel.onResize = function () { this.layout.resize(); };
    panel.layout.layout(true);
    if (panel instanceof Window) { panel.center(); panel.show(); }
    return panel;

    function addTab(title, tip) {
        var tab = tabs.add("tab", undefined, title);
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 8;
        tab.margins = 12;
        tab.helpTip = tip;
        return tab;
    }
    function addNote(parent, label) {
        var note = parent.add("statictext", undefined, label, {multiline: true});
        note.helpTip = label;
        return note;
    }
    function addButton(parent, label, tip, handler) {
        var button = parent.add("button", undefined, label);
        button.preferredSize = [240, 28];
        button.helpTip = tip;
        button.onClick = handler;
        return button;
    }
}
