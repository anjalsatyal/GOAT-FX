function clipContext(a) {
    return runAction("ClipDrop", function () {
        var comp = getActiveComp(), p = app.project, i, item, high = 0;
        if (a.save && !p.file) {
            if (comp.id !== a.comp || !p.saveWithDialog() || !p.file) { return null; }
        }
        function scan(name) {
            var m = /^CopyPista_(\d+)(?:\.|$)/i.exec(name);
            if (m) { high = Math.max(high, Number(m[1])); }
        }
        for (i = 1; i <= p.numItems; i++) {
            item = p.item(i);
            scan(item.name);
            if (item instanceof FootageItem && item.file) { scan(item.file.name); }
        }
        return {project:p.file ? p.file.fsName : "", highest:high, comp:comp.id, time:comp.time};
    }, {undo:false});
}

function clipImport(path) {
    var file = new File(path), project = app.project.file;
    if (!project || !file.exists || !/^CopyPista_\d{4,}\.png$/.test(file.name) ||
        file.parent.fsName !== project.parent.fsName + "/CopyPista") { throw new Error("Check CopyPista file."); }
    var options = new ImportOptions(file);
    options.sequence = false;
    options.importAs = ImportAsType.FOOTAGE;
    return app.project.importFile(options);
}

function clipApply(a) {
    return runAction("ClipDrop", function () {
        var comp = getActiveComp(), c = a.context, layer, bounds, transform;
        if (comp.id !== c.comp || (app.project.file ? app.project.file.fsName : "") !== c.project) {
            throw new Error("Project or comp changed.");
        }
        if (c.time < 0 || c.time >= comp.duration) { throw new Error("Move inside the comp."); }
        if (a.file) {
            layer = comp.layers.add(clipImport(a.file));
            bounds = {left:0, top:0, width:layer.width, height:layer.height};
        } else {
            if (!a.text) { throw new Error("Copy an image or text."); }
            layer = comp.layers.addText(a.text);
            applyLabel(layer, "text");
            bounds = layer.sourceRectAtTime(c.time, false);
        }
        layer.moveToBeginning();
        layer.startTime = c.time;
        layer.outPoint = comp.duration;
        layer.inPoint = c.time;
        transform = layer.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([bounds.left + bounds.width / 2, bounds.top + bounds.height / 2]);
        transform.property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        if (a.file) {
            var scale = clipScale(comp, layer.width, layer.height, a.size);
            transform.property("ADBE Scale").setValue([scale, scale]);
        }
        return true;
    });
}

function clipScale(comp, width, height, size) {
    if (size === "Center") { return 100; }
    return (size === "Fit" ? 100 : 90) * Math.min(comp.width * comp.pixelAspect / width, comp.height / height);
}
