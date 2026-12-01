function addTextLayer(text) {
    return runAction("Add Text Layer", function () {
        var comp = getActiveComp();
        if (!text || !/\S/.test(text)) { throw new Error("Enter some text before adding a text layer."); }
        var layer = comp.layers.addText(text);
        applyLabel(layer, "text");
        // Center visible glyph bounds, not just the text insertion point.
        var bounds = layer.sourceRectAtTime(comp.time, false);
        var transform = layer.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([bounds.left + bounds.width / 2, bounds.top + bounds.height / 2]);
        transform.property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        return layer;
    });
}
function addSolid() {
    return runAction("Add Solid", function () {
        var comp = getActiveComp();
        var color = $.colorPicker(getLastSolidColor());
        if (color === -1) { return null; }
        var layer = comp.layers.addSolid(colorToRGB(color), "Solid " + colorToHex(color), comp.width, comp.height, comp.pixelAspect, comp.duration);
        applyLabel(layer, "solid");
        if (!saveSetting("solidColor", color)) {
            alert("The solid was created, but its color could not be saved to preferences.", "EDIT SUITE");
        }
        return color;
    });
}
function addNull() {
    return runAction("Add Null", function () {
        var comp = getActiveComp();
        var layer = comp.layers.addNull(comp.duration);
        applyLabel(layer, "nullLayer");
        layer.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        return layer;
    });
}
function addAdjustmentLayer() {
    return runAction("Add Adjustment Layer", function () {
        var comp = getActiveComp();
        var layer = comp.layers.addSolid([1, 1, 1], "Adjustment Layer", comp.width, comp.height, comp.pixelAspect, comp.duration);
        applyLabel(layer, "adjustment");
        layer.adjustmentLayer = true;
        return layer;
    });
}
function addColorCorrector() {
    return runAction("Color Corrector", function () {
        var comp = getActiveComp(), layer = null, source = null;
        try {
            layer = comp.layers.addSolid([1, 1, 1], "Color Corrector", comp.width, comp.height, comp.pixelAspect, comp.duration);
            source = layer.source;
            layer.adjustmentLayer = true;
            applyLabel(layer, "adjustment");
            layer.startTime = 0; layer.inPoint = 0; layer.outPoint = comp.duration;
            layer.moveToBeginning();
            var effects = layer.property("ADBE Effect Parade");
            if (!effects || !effects.canAddProperty("ADBE Lumetri")) {
                throw new Error("Lumetri Color is not available in this version of After Effects.");
            }
            var effect = effects.addProperty("ADBE Lumetri");
            // Basic Correction match names avoid localized and duplicate display names.
            var saturation = effect.property("ADBE Lumetri-0020");
            var contrast = effect.property("ADBE Lumetri-0012");
            var shadows = effect.property("ADBE Lumetri-0014");
            if (!saturation || !contrast || !shadows) {
                throw new Error("This Lumetri Color version does not expose the expected Basic Correction controls.");
            }
            saturation.setValue(104);
            contrast.setValue(5);
            shadows.setValue(-5);
            return layer;
        } catch (error) {
            // Leave no partial adjustment layer behind if the effect cannot be configured.
            if (layer) { try { layer.remove(); } catch (removeError) { /* Undo remains available. */ } }
            if (source) { try { if (!source.usedIn.length) { source.remove(); } } catch (sourceError) { /* Never remove a source still in use. */ } }
            throw error;
        }
    });
}
