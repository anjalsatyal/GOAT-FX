// Project-panel organization is project-wide: it does not require an active comp.
var bcOrgPlan = null, bcOrgUndo = null, bcOrgSerial = 0;
var BC_ORG_TAG = "[EDIT SUITE Organizer v1] ";
function bcOrgItems() {
    if (!app.project) { throw new Error("Open a project first."); }
    var a = [], i; for (i = 1; i <= app.project.numItems; i++) { a.push(app.project.item(i)); } return a;
}
function bcOrgId(item) { return item === app.project.rootFolder ? 0 : item.id; }
function bcOrgFind(items, id) {
    if (id === 0) { return app.project.rootFolder; }
    for (var i = 0; i < items.length; i++) { if (items[i].id === id) { return items[i]; } } return null;
}
function bcOrgOwned(item) { return item instanceof FolderItem && currentPanelComment(item.comment).indexOf(BC_ORG_TAG) === 0; }
function bcOrgPath(item) {
    var parts = [], p = item, guard = 0;
    while (p && p !== app.project.rootFolder && guard++ < 100) { parts.unshift(p.name); p = p.parentFolder; } return parts.join(" / ");
}
function bcOrgBucket(item, mains) {
    if (item instanceof CompItem) { return tasContains(mains, item.id) ? "01 Main Comps" : "02 Precomps"; }
    if (!(item instanceof FootageItem)) { return "03 Assets/Data & Other"; }
    if (item.mainSource instanceof SolidSource) { return "04 Solids"; }
    if (item.footageMissing) { return "99 Missing Media"; }
    var file = item.file, ext = file ? String(file.name).toLowerCase().replace(/^.*\./, "") : "";
    if (/^(psd|psb|ai|eps|pdf)$/.test(ext)) { return "03 Assets/Design Files"; }
    if (/^(json|csv|tsv|mgjson|txt|xml|c4d|obj|glb|gltf)$/.test(ext)) { return "03 Assets/Data & Other"; }
    if (!item.hasVideo && item.hasAudio) { return "03 Assets/Audio"; }
    if (item.mainSource.isStill) { return "03 Assets/Images"; }
    return item.hasVideo ? "03 Assets/Video" : "03 Assets/Data & Other";
}
function bcOrgSignature(items) {
    var a = [], i, item;
    for (i = 0; i < items.length; i++) {
        item = items[i]; a.push([item.id, bcOrgId(item.parentFolder), item.name, currentPanelComment(item.comment), item instanceof FolderItem ? "folder" : item instanceof CompItem ? "comp" : bcOrgBucket(item, [])]);
    } return JSON.stringify(a);
}
function bcOrgContext() {
    var items = bcOrgItems(), folders = [], comps = [], i, item;
    for (i = 0; i < items.length; i++) {
        item = items[i];
        if (item instanceof FolderItem && !bcOrgOwned(item)) { folders.push({id:item.id, name:bcOrgPath(item)}); }
        if (item instanceof CompItem) { comps.push({id:item.id, name:bcOrgPath(item), suggested:item.usedIn.length === 0}); }
    }
    return {folders:folders, comps:comps, undoAvailable:!!(bcOrgUndo && bcOrgUndo.project === app.project), message:"Choose scope, main compositions and folders to protect."};
}
function bcOrgProtected(item, ids) {
    var p = item.parentFolder, guard = 0;
    while (p && p !== app.project.rootFolder && guard++ < 100) { if (tasContains(ids,p.id)) { return true; } p = p.parentFolder; } return false;
}
// Resolve display paths without creating folders, including existing-name conflicts.
function bcOrgDestination(bucket, items, cache) {
    var parts = bucket.split("/"), parent = app.project.rootFolder, path = "", display = "", i, j, found, name, suffix, conflict;
    for (i = 0; i < parts.length; i++) {
        path += (i ? "/" : "") + parts[i];
        if (!cache[path]) {
            found = null; name = parts[i]; suffix = 0;
            for (j = 0; j < items.length; j++) { if (parent && items[j] instanceof FolderItem && items[j].parentFolder === parent && currentPanelComment(items[j].comment) === BC_ORG_TAG + path) { found = items[j]; break; } }
            if (found) { name = found.name; }
            else {
                do { conflict = false; for (j = 0; j < items.length; j++) { if (parent && items[j].parentFolder === parent && items[j].name === name) { conflict = true; break; } } if (conflict) { suffix++; name = parts[i] + " (EDIT SUITE" + (suffix > 1 ? " " + suffix : "") + ")"; } } while (conflict);
            }
            cache[path] = {folder:found, display:display + (i ? " / " : "") + name};
        }
        parent = cache[path].folder; display = cache[path].display;
    } return display;
}
function bcOrgPreview(options) {
    var items = bcOrgItems(), o = options || {}, i, item, bucket, moves = [], counts = {}, rows = [], untouched = 0, targets = {}, destination;
    if (o.scope !== "loose" && o.scope !== "all") { throw new Error("Choose loose items or the entire project."); }
    if (!(o.protectedIds instanceof Array) || !(o.mainIds instanceof Array)) { throw new Error("Invalid folder or composition selection."); }
    for (i = 0; i < o.protectedIds.length; i++) { if (!(bcOrgFind(items,o.protectedIds[i]) instanceof FolderItem)) { throw new Error("Folders changed. Refresh the organizer."); } }
    for (i = 0; i < o.mainIds.length; i++) { if (!(bcOrgFind(items,o.mainIds[i]) instanceof CompItem)) { throw new Error("Compositions changed. Refresh the organizer."); } }
    for (i = 0; i < items.length; i++) {
        item = items[i]; if (item instanceof FolderItem) { continue; }
        if ((o.scope === "loose" && item.parentFolder !== app.project.rootFolder) || bcOrgProtected(item,o.protectedIds)) { untouched++; continue; }
        bucket = bcOrgBucket(item,o.mainIds);
        if (bcOrgOwned(item.parentFolder) && currentPanelComment(item.parentFolder.comment) === BC_ORG_TAG + bucket) { untouched++; continue; }
        moves.push({id:item.id, from:bcOrgId(item.parentFolder), bucket:bucket});
        counts[bucket] = (counts[bucket] || 0) + 1;
        destination = bcOrgDestination(bucket,items,targets);
        rows.push({id:item.id, name:item.name, from:bcOrgPath(item.parentFolder) || "Project root", to:destination});
    }
    bcOrgPlan = {token:String(++bcOrgSerial), project:app.project, signature:bcOrgSignature(items), moves:moves};
    var groups = []; for (bucket in counts) { if (counts.hasOwnProperty(bucket)) { groups.push({name:bucket,destination:bcOrgDestination(bucket,items,targets),count:counts[bucket]}); } }
    groups.sort(function(a,b){ return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    return {token:bcOrgPlan.token, count:moves.length, untouched:untouched, groups:groups, rows:rows};
}
function bcOrgFolder(path, created) {
    var parts = path.split("/"), parent = app.project.rootFolder, key = "", items, i, j, found, name, suffix, conflict, folder;
    for (i = 0; i < parts.length; i++) {
        key += (i ? "/" : "") + parts[i]; items = bcOrgItems(); found = null;
        for (j = 0; j < items.length; j++) { if (items[j] instanceof FolderItem && items[j].parentFolder === parent && currentPanelComment(items[j].comment) === BC_ORG_TAG + key) { found = items[j]; break; } }
        if (!found) {
            name = parts[i]; suffix = 0;
            do { conflict = false; for (j = 0; j < items.length; j++) { if (items[j].parentFolder === parent && items[j].name === name) { conflict = true; break; } } if (conflict) { suffix++; name = parts[i] + " (EDIT SUITE" + (suffix > 1 ? " " + suffix : "") + ")"; } } while (conflict);
            folder = app.project.items.addFolder(name); created.push(folder); folder.comment = BC_ORG_TAG + key; folder.parentFolder = parent; found = folder;
        } parent = found;
    } return parent;
}
function bcOrgClean(created) {
    var retained = 0;
    for (var i = created.length - 1; i >= 0; i--) { try { if (created[i].numItems === 0) { created[i].remove(); } else { retained++; } } catch (e) { retained++; } } return retained;
}
function bcOrgApply(token) {
    return runAction("Organize Project", function () {
        var plan = bcOrgPlan, items = bcOrgItems(), created = [], changed = [], destinations = {}, i, move, item, folder;
        if (!plan || plan.project !== app.project || plan.token !== String(token) || plan.signature !== bcOrgSignature(items)) { throw new Error("Project changed. Review a fresh organization preview first."); }
        if (!plan.moves.length) { return {message:"Everything in this scope is already organized.",count:0}; }
        try {
            for (i = 0; i < plan.moves.length; i++) {
                move = plan.moves[i]; item = bcOrgFind(items,move.id); folder = destinations[move.bucket];
                if (!folder) { folder = bcOrgFolder(move.bucket,created); destinations[move.bucket] = folder; }
                changed.push({id:move.id, from:move.from, to:folder.id}); item.parentFolder = folder;
            }
        } catch (error) {
            var failed = 0;
            for (i = changed.length - 1; i >= 0; i--) { try { bcOrgFind(items,changed[i].id).parentFolder = bcOrgFind(items,changed[i].from); } catch (restoreError) { failed++; } }
            bcOrgClean(created); if (failed) { throw new Error("Organization failed. Use Edit > Undo to restore all moves. " + error.toString()); } throw error;
        }
        var made = []; for (i = 0; i < created.length; i++) { made.push(created[i].id); }
        bcOrgUndo = {project:app.project, moves:changed, folders:made}; bcOrgPlan = null;
        return {message:"Organized " + changed.length + " items. Undo Organization is available for this session.",count:changed.length};
    });
}
function bcOrgRestore() {
    return runAction("Undo Organization", function () {
        var snapshot = bcOrgUndo, items = bcOrgItems(), restored = [], skipped = [], already = 0, i, m, item, original, folders = [];
        if (!snapshot || snapshot.project !== app.project) { throw new Error("No organization to restore in this project during this session."); }
        try {
            for (i = 0; i < snapshot.moves.length; i++) {
                m = snapshot.moves[i]; item = bcOrgFind(items,m.id); original = bcOrgFind(items,m.from);
                if (item && bcOrgId(item.parentFolder) === m.from) { already++; continue; }
                if (!item || !original || bcOrgId(item.parentFolder) !== m.to) { skipped.push(item ? item.name : "Deleted item #"+m.id); continue; }
                restored.push({item:item, parent:item.parentFolder}); item.parentFolder = original;
            }
        } catch (error) {
            for (i = restored.length - 1; i >= 0; i--) { try { restored[i].item.parentFolder = restored[i].parent; } catch (rollbackError) { /* Native Undo remains available. */ } } throw error;
        }
        for (i = 0; i < snapshot.folders.length; i++) { item = bcOrgFind(items,snapshot.folders[i]); if (item && bcOrgOwned(item)) { folders.push(item); } }
        var retained = bcOrgClean(folders); bcOrgUndo = null; bcOrgPlan = null;
        return {message:"Restored " + restored.length + " items; " + already + " already restored; " + skipped.length + " skipped. " + retained + " created folders retained because they are not empty or could not be removed.",skipped:skipped};
    });
}
