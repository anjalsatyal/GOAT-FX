// Inspect only. The background renderer reads the saved project.
function masterExportSource() {
    return runAction("Master Export", function () {
        var c = getActiveComp(), p = app.project, i, item, layer, background = "", issue = "";
        if (!p.file || p.dirty) { issue = "Save the project, then refresh the source."; }
        for (i = 1; i <= p.numItems; i++) {
            item = p.item(i);
            if (item instanceof CompItem && item.id !== c.id && item.name === c.name) {
                issue = "Give this composition a unique name and save.";
            }
        }
        // A saved multi-output item could send aerender to additional destinations.
        if (p.renderQueue) {
            for (i = 1; i <= p.renderQueue.numItems; i++) {
                item = p.renderQueue.item(i);
                if (item.comp.id === c.id && item.numOutputModules > 1) {
                    issue = "This comp has multiple queued outputs. Export a uniquely named duplicate instead.";
                }
            }
        }
        for (i = c.numLayers; i > 0; i--) {
            layer = c.layer(i);
            if (!layer.enabled || layer.guideLayer || layer.adjustmentLayer || layer.nullLayer) { continue; }
            if (layer.source && (layer.source.mainSource instanceof SolidSource || /^(bg|background)\b/i.test(layer.name))) {
                var scale = layer.property("ADBE Transform Group").property("ADBE Scale").value;
                if (layer.width*Math.abs(scale[0]) >= c.width*100 && layer.height*Math.abs(scale[1]) >= c.height*100) {
                    background = layer.name;
                    break;
                }
            }
        }
        return {id:c.id, name:c.name, project:p.file ? p.file.fsName : "", issue:issue, background:background,
            width:c.width, height:c.height, par:c.pixelAspect, fps:c.frameRate, audio:c.hasAudio,
            frames:Math.round(c.duration/c.frameDuration), base:c.displayStartFrame || 0,
            start:Math.round(c.workAreaStart/c.frameDuration), end:Math.round((c.workAreaStart+c.workAreaDuration)/c.frameDuration),
            renderer:"/Applications/Adobe After Effects 20"+parseInt(app.version,10)+"/aerender"};
    }, {undo:false});
}
