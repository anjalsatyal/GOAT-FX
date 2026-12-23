function clipContext(a) {
    return runAction("ClipDrop", function () {
        var p = app.project, i, item, high = 0, pick = 0;
        if (a.action === "Swap") {
            // Snapshot Project selection before bringing the timeline viewer forward.
            var selected = p.selection;
            for (i = 0; i < selected.length; i++) {
                if (selected[i] instanceof FootageItem) {
                    if (pick) { throw new Error("Select one image or video in the Project panel."); }
                    pick = clipMedia(selected[i]).id;
                }
            }
            if (!(p.activeItem instanceof CompItem) && app.activeViewer &&
                app.activeViewer.type === ViewerType.VIEWER_COMPOSITION) { app.activeViewer.setActive(); }
        }
        var comp = getActiveComp();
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
        var context = {project:p.file ? p.file.fsName : "", highest:high, comp:comp.id, time:comp.time};
        if (a.action && a.action !== "Paste") {
            var layer = clipLayer(comp), source = clipSource(layer.source, a.action);
            if (a.action === "Swap") {
                if (!p.file && (!p.saveWithDialog() || !p.file)) { return null; }
                context.project = p.file.fsName;
                context.pick = pick;
            }
            context.layer = layer.id;
            context.source = layer.source.id;
            context.path = source.file.fsName;
        }
        return context;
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
        if (a.action !== "Paste") {
            layer = clipLayer(comp);
            if (layer.id !== c.layer || layer.source.id !== c.source || clipSource(layer.source, a.action).file.fsName !== c.path) {
                throw new Error("Selection changed.");
            }
            return clipChange(a, layer);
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

function clipLayer(comp) {
    var layers = comp.selectedLayers;
    if (layers.length !== 1 || !layers[0].source) { throw new Error("Select one footage layer."); }
    if (layers[0].locked) { throw new Error("Unlock the footage layer."); }
    return layers[0];
}

// Keep the existing pixel coordinate system for masks, effects and animated anchors.
function clipCanvas(old, image, layer) {
    if (old.width === image.width && old.height === image.height && old.pixelAspect === image.pixelAspect) {
        return image;
    }
    var comp = layer.containingComp;
    var span = Math.abs(layer.outPoint - layer.startTime) * 100 / Math.abs(layer.stretch || 100);
    var duration = Math.min(10800, Math.max(comp.duration, span + comp.frameDuration, image.duration || 0));
    var canvas = app.project.items.addComp("ClipDrop · " + image.name, old.width, old.height,
        old.pixelAspect, duration, comp.frameRate);
    canvas.comment = "ClipDrop canvas";
    var inner = canvas.layers.add(image);
    inner.startTime = 0;
    inner.inPoint = 0;
    // Fit the frame without stretching playback or extending a movie past its end.
    inner.outPoint = image.mainSource.isStill ? canvas.duration : Math.min(image.duration, canvas.duration);
    var transform = inner.property("ADBE Transform Group");
    var scale = clipScale(canvas, image.width * image.pixelAspect, image.height, "Fit");
    transform.property("ADBE Scale").setValue([scale, scale]);
    transform.property("ADBE Position").setValue([canvas.width / 2, canvas.height / 2]);
    return canvas;
}

function clipSource(item, action) {
    return action === "Swap" ? clipMedia(item) : clipStill(item);
}

function clipStill(item) {
    item = clipMedia(item);
    if (!item.mainSource.isStill) { throw new Error("Choose a still image."); }
    return item;
}

function clipMedia(item) {
    if (item instanceof CompItem && item.comment === "ClipDrop canvas" && item.numLayers === 1) {
        item = item.layer(1).source;
    }
    if (!(item instanceof FootageItem) || !item.file || !item.hasVideo || item.footageMissing) {
        throw new Error("Choose an available image or video file.");
    }
    return item;
}

function clipItem(id, optional) {
    var p = app.project, i;
    for (i = 1; i <= p.numItems; i++) {
        if (p.item(i).id === id) { return p.item(i); }
    }
    if (optional) { return null; }
    throw new Error("Source missing from project.");
}

function clipChange(a, layer) {
    var old = layer.source, image = clipSource(old, a.action), next, match;
    if (a.action === "Swap") {
        next = clipSwap(layer, a.context);
    } else if (a.action === "Restore") {
        match = /^ClipDrop original (\d+)$/.exec(image.comment);
        if (!match) { throw new Error("No original to restore."); }
        next = clipItem(Number(match[1]));
        clipStill(next);
    } else if (a.action === "Replace") {
        next = clipCanvas(old, clipImport(a.file), layer);
    } else if (a.action === "Remove BG") {
        next = clipImport(a.file);
        // Only annotate our newly imported Project item. Leave timeline comments intact.
        next.comment = "ClipDrop original " + old.id;
        next = clipCanvas(old, next, layer);
    } else { throw new Error("Unknown ClipDrop action."); }
    if (next.width !== old.width || next.height !== old.height || next.pixelAspect !== old.pixelAspect) {
        throw new Error("Image dimensions changed.");
    }
    var first = layer.inPoint, last = layer.outPoint, start = layer.startTime;
    layer.replaceSource(next, false);
    if (layer.startTime !== start) { layer.startTime = start; }
    if (layer.outPoint !== last) { layer.outPoint = last; }
    if (layer.inPoint !== first) { layer.inPoint = first; }
    return true;
}

// Store both endpoints so Undo and reopening derive direction from the actual source.
function clipSwap(layer, context) {
    var path = context.project, hash = 0, i, old = layer.source, pick = context.pick;
    for (i = 0; i < path.length; i++) { hash = (hash * 31 + path.charCodeAt(i)) | 0; }
    var key = "ClipDrop." + hash + "." + context.comp + "." + layer.id;
    var pair = JSON.parse(loadSetting(key, "null")), other, target;
    if (pair && pair.path === path && (old.id === pair.a || old.id === pair.b) &&
        (!pick || pick === pair.left || pick === pair.right)) {
        other = clipItem(old.id === pair.a ? pair.b : pair.a, true);
        if (other) {
            if (clipMedia(other).id !== (old.id === pair.a ? pair.right : pair.left)) {
                throw new Error("Swap source changed.");
            }
            return other;
        }
        // Undo can remove a canvas created by the first swap but leave the preferences.
        if (!pick && old.id === pair.a) { pick = pair.right; }
    }
    if (!pick || pick === clipMedia(old).id) { throw new Error("Select another image or video in the Project panel."); }
    target = clipMedia(clipItem(pick));
    other = clipCanvas(old, target, layer);
    pair = {path:path, a:old.id, b:other.id, left:clipMedia(old).id, right:target.id};
    if (!saveSetting(key, JSON.stringify(pair))) { throw new Error("Can't remember Swap."); }
    return other;
}
