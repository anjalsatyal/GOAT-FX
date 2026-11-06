// Project context is rechecked after the asynchronous download, before importing.
function bcYoutubeContext() {
    if (!app.project || !app.project.file) { throw new Error("Save your After Effects project before downloading."); }
    return {projectPath: app.project.file.fsName, folder: app.project.file.parent.fsName};
}
function bcYoutubeImport(args) {
    return runAction("Add YouTube Download", function () {
        var context = bcYoutubeContext();
        if (context.projectPath !== args.projectPath) { throw new Error("The active project changed. Your download is saved at: " + args.path + ". Import it into the intended project manually."); }
        var file = new File(args.path);
        if (!file.exists || !/\.(mp4|mp3)$/i.test(file.name)) { throw new Error("The downloaded MP4 or MP3 file could not be found."); }
        var comp = app.project.activeItem instanceof CompItem ? app.project.activeItem : null;
        var time = comp ? comp.time : 0, bin = null, i, item, layer;
        for (i = 1; i <= app.project.numItems; i++) {
            item = app.project.item(i);
            if (item instanceof FolderItem && item.name === "BokaChoda" && item.parentFolder === app.project.rootFolder) { bin = item; break; }
        }
        item = app.project.importFile(new ImportOptions(file));
        if (!bin) { bin = app.project.items.addFolder("BokaChoda"); }
        item.parentFolder = bin;
        if (comp) {
            layer = comp.layers.add(item);
            layer.startTime = time;
            for (i = 1; i <= comp.numLayers; i++) { if (!comp.layer(i).locked) { comp.layer(i).selected = false; } }
            layer.selected = true;
        }
        return {message: comp ? "Imported to " + comp.name + " at " + time + " seconds." : "Imported into the BokaChoda project bin. No active composition; no timeline layer added."};
    });
}
