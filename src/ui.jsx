// ScriptUI layout and event wiring only.
function buildPanel(thisObj) {
    var panel = thisObj instanceof Panel ? thisObj : new Window("palette", "Anime Composer Pro", undefined, {resizeable: true});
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
    addNote(compsTab, "Composition tools coming in Step 4.");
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
    addNote(keyframesTab, "Keyframe tools coming in Step 4.");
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
