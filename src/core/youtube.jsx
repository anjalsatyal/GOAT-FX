// Project context is rechecked after the asynchronous download, before importing.
function bcYoutubeContext() {
    if (!app.project || !app.project.file) { throw new Error("Save your After Effects project before downloading."); }
    return {projectPath: app.project.file.fsName, folder: app.project.file.parent.fsName};
}
function bcYoutubeFitLayer(layer, item, comp) {
    if (!item.hasVideo || !(item.width > 0) || !(item.height > 0)) { return; }
    var sourceAspect = item.pixelAspect > 0 ? item.pixelAspect : 1;
    var compAspect = comp.pixelAspect > 0 ? comp.pixelAspect : 1;
    var scale = 100 * Math.min(comp.width * compAspect / (item.width * sourceAspect), comp.height / item.height);
    var transform = layer.property("ADBE Transform Group");
    var anchor = transform.property("ADBE Anchor Point"), position = transform.property("ADBE Position");
    var size = transform.property("ADBE Scale");
    anchor.setValue(anchor.value.length === 3 ? [item.width / 2, item.height / 2, 0] : [item.width / 2, item.height / 2]);
    position.setValue(position.value.length === 3 ? [comp.width / 2, comp.height / 2, 0] : [comp.width / 2, comp.height / 2]);
    size.setValue(size.value.length === 3 ? [scale, scale, scale] : [scale, scale]);
}
function bcYoutubeImport(args) {
    return runAction("Add Video Download", function () {
        var context = bcYoutubeContext();
        if (context.projectPath !== args.projectPath) { throw new Error("The active project changed. Your download is saved at: " + args.path + ". Import it into the intended project manually."); }
        var file = new File(args.path);
        if (!file.exists || !/\.(mp4|mp3)$/i.test(file.name)) { throw new Error("The downloaded MP4 or MP3 file could not be found."); }
        var comp = app.project.activeItem instanceof CompItem ? app.project.activeItem : null;
        var time = comp ? comp.time : 0, bin = null, i, item, layer;
        for (i = 1; i <= app.project.numItems; i++) {
            item = app.project.item(i);
            if (item instanceof FolderItem && item.name === "EDIT SUITE" && item.parentFolder === app.project.rootFolder) { bin = item; break; }
        }
        item = app.project.importFile(new ImportOptions(file));
        if (!bin) { bin = app.project.items.addFolder("EDIT SUITE"); }
        item.parentFolder = bin;
        if (comp) {
            layer = comp.layers.add(item);
            layer.startTime = time;
            bcYoutubeFitLayer(layer, item, comp);
            for (i = 1; i <= comp.numLayers; i++) { if (!comp.layer(i).locked) { comp.layer(i).selected = false; } }
            layer.selected = true;
        }
        return {message: comp ? "Imported to " + comp.name + " at " + time + " seconds." : "Imported into the EDIT SUITE project bin. No active composition; no timeline layer added."};
    });
}
