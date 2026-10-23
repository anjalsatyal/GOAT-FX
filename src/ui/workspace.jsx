// Dashboard and visual helpers. All project actions delegate to existing buttons.
function bcBuildDashboard(parent, actions, report) {
    var ids = bcLoadShortcuts(), grid = parent.add("group"); grid.orientation = "column"; grid.alignChildren = ["fill", "top"]; grid.spacing = 4;
    var tools = parent.add("group"); tools.orientation = "column"; tools.alignChildren = ["fill", "top"];
    var edit = tools.add("button", undefined, "Customize shortcuts…"); edit.helpTip = "Add, remove or reorder your dashboard. Saved between sessions.";
    edit.onClick = function () {
        var draft = ids.slice(0), dialog = new Window("dialog", "Quick Actions"); dialog.orientation = "column"; dialog.alignChildren = ["fill", "top"];
        var list = dialog.add("listbox"); list.preferredSize = [300, 220]; list.helpTip = "Select a shortcut to move or remove.";
        var choices = dialog.add("dropdownlist", undefined, bcDefaultShortcuts()); choices.selection = 0; choices.helpTip = "Choose a shortcut to add.";
        function refresh(index) { list.removeAll(); var i; for (i = 0; i < draft.length; i++) { list.add("item", draft[i]); } if (draft.length) { list.selection = Math.min(Math.max(0, index), draft.length - 1); } }
        function control(label, fn) { var b = dialog.add("button", undefined, label); b.helpTip = label + " dashboard shortcut."; b.onClick = fn; }
        control("Add", function () { if (!tasContains(draft, choices.selection.text)) { draft.push(choices.selection.text); refresh(draft.length - 1); } });
        control("Remove", function () { if (list.selection) { var i = list.selection.index; draft.splice(i, 1); refresh(i); } });
        function move(delta) { if (!list.selection) { return; } var i = list.selection.index, target = i + delta; if (target < 0 || target >= draft.length) { return; } var old = draft[i]; draft[i] = draft[target]; draft[target] = old; refresh(target); }
        control("Move Up", function () { move(-1); }); control("Move Down", function () { move(1); });
        control("Restore Defaults", function () { draft = bcDefaultShortcuts(); refresh(0); });
        control("Cancel", function () { dialog.close(0); }); control("Save", function () { dialog.close(1); }); refresh(0);
        if (dialog.show() === 1) { if (bcSaveShortcuts(draft)) { ids = draft; render(); report.text = "Dashboard saved."; } else { report.text = "Could not save dashboard preferences."; } }
    };
    function render() {
        while (grid.children.length) { grid.remove(grid.children[0]); } var i;
        for (i = 0; i < ids.length; i++) { add(ids[i]); }
        if (!ids.length) { grid.add("statictext", undefined, "Add shortcuts with Customize below."); }
        parent.layout.layout(true);
    }
    function add(id) { var b = grid.add("button", undefined, id); b.preferredSize.height = 26; b.helpTip = actions[id].button.helpTip + " Uses settings from " + actions[id].tab.text + "."; b.onClick = function () { actions[id].button.onClick(); }; }
    render();
}
function bcTheme(control) {
    try {
        var g = control.graphics;
        if (/panel|tab|group|palette/.test(control.type)) { g.backgroundColor = g.newBrush(g.BrushType.SOLID_COLOR, [0.115, 0.12, 0.14, 1]); }
        if (control.type === "button" && !control.onDraw && /^(Apply Animation|Play|New Composition|Save)$/.test(control.text)) {
            control.onDraw = function () { var graphics = this.graphics; graphics.drawOSControl(); graphics.rectPath(5, this.size.height - 3, this.size.width - 10, 2); graphics.fillPath(graphics.newBrush(graphics.BrushType.SOLID_COLOR, [0.48, 0.46, 0.95, 1])); };
        }
        if (control.type === "statictext") { g.foregroundColor = g.newPen(g.PenType.SOLID_COLOR, [0.84, 0.85, 0.9, 1], 1); }
    } catch (e) { /* Native host theme remains the fallback. */ }
    // Leaf controls do not expose children in native ScriptUI.
    var children = control.children;
    var i; if (children) { for (i = 0; i < children.length; i++) { bcTheme(children[i]); } }
}
// Keep native tab layout in charge of measuring and displaying every control.
// A custom clipped viewport prevented AE from measuring its nested content.
function bcPage(parent) {
    parent.orientation = "column";
    parent.alignChildren = ["fill", "top"];
    parent.nav = parent;
    return parent;
}
