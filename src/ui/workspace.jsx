// Dashboard and visual helpers. All project actions delegate to existing buttons.
function bcBuildDashboard(parent, actions, report) {
    var ids = bcLoadShortcuts(), grid = parent, shortcutButtons = [];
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
        if (dialog.show() === 1) { if (bcSaveShortcuts(draft)) { ids = draft; render(); var root = parent; while (root.parent) { root = root.parent; } if (root.bcReflow) { root.bcReflow(); } report.text = "Dashboard saved."; } else { report.text = "Could not save dashboard preferences."; } }
    };
    function render() {
        while (shortcutButtons.length) { grid.remove(shortcutButtons.pop()); } var i;
        for (i = 0; i < ids.length; i++) { add(ids[i]); }
        if (!ids.length) { shortcutButtons.push(grid.add("statictext", undefined, "Add shortcuts with Customize above.")); }
        parent.layout.layout(true);
    }
    function add(id) { var b = grid.add("button", undefined, id); shortcutButtons.push(b); b.preferredSize.height = 26; b.helpTip = actions[id].button.helpTip + " Uses settings from " + actions[id].tab.text + "."; b.onClick = function () { actions[id].button.onClick(); }; }
    render();
}
function bcTheme(control) {
    try {
        var g = control.graphics;
        if (/panel|tab|group|palette/.test(control.type)) { g.backgroundColor = g.newBrush(g.BrushType.SOLID_COLOR, [0.115, 0.12, 0.14, 1]); }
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
// Native pagination keeps short panels usable without custom clipping or layout managers.
function bcResponsivePage(parent, host) {
    var content = parent.add("group"); content.orientation = "column"; content.alignChildren = ["fill", "top"]; content.alignment = ["fill", "top"]; content.spacing = 8;
    var pager = parent.add("group"); pager.orientation = "row"; pager.alignment = ["fill", "top"]; pager.spacing = 8;
    var previous = pager.add("button", undefined, "Back"); previous.helpTip = "Previous controls on this page.";
    var count = pager.add("statictext", undefined, ""); count.alignment = ["fill", "center"];
    var next = pager.add("button", undefined, "More"); next.helpTip = "More controls on this page.";
    previous.preferredSize = next.preferredSize = [58, 24]; previous.maximumSize = next.maximumSize = [58, 24];
    var page = 0, pages = [], entries = [];
    function update(budget) {
        var i, item, used = 0, batch = [];
        var previousEntries = entries; entries = [];
        for (i = 0; i < content.children.length; i++) {
            item = content.children[i]; var found = null, k;
            for (k = 0; k < previousEntries.length; k++) { if (previousEntries[k].control === item) { found = previousEntries[k]; break; } }
            entries.push(found || {control: item, min: item.minimumSize, max: item.maximumSize, preferred: item.preferredSize});
        }
        pages = [];
        for (i = 0; i < entries.length; i++) {
            item = entries[i];
            if (item.control.bcHeight) { item.preferred.height = item.control.bcHeight; }
            var height = item.preferred && (item.preferred.height || item.preferred[1]);
            if (!(height > 0)) { height = item.control.type === "group" ? 42 : 28; }
            height += 8;
            if (batch.length && used + height > budget) { pages.push(batch); batch = []; used = 0; }
            batch.push(i); used += height;
        }
        if (batch.length) { pages.push(batch); }
        page = Math.min(page, Math.max(0, pages.length - 1));
        for (i = 0; i < entries.length; i++) {
            item = entries[i]; var show = pages.length && tasContains(pages[page], i);
            item.control.visible = !!show;
            item.control.minimumSize = show ? item.min : [0, 0];
            item.control.maximumSize = show ? item.max : [10000, 0];
            item.control.preferredSize = show ? item.preferred : [0, 0];
        }
        pager.visible = pages.length > 1; pager.maximumSize.height = pager.visible ? 28 : 0;
        count.text = (page + 1) + " / " + Math.max(1, pages.length);
        previous.enabled = page > 0; next.enabled = page + 1 < pages.length;
    }
    previous.onClick = function () { page--; host.bcReflow(); };
    next.onClick = function () { page++; host.bcReflow(); };
    if (!host.bcPages) { host.bcPages = []; } host.bcPages.push({update: update, content: content, reserve: /^(Text|Motion|Type|Advanced)$/.test(parent.text) ? 150 : 0});
    content.nav = parent;
    content.text = parent.text;
    return content;
}
