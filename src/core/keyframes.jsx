// Animation actions replace keys only inside their inclusive time interval.
function getKeyframeDuration() {
    var duration = Number(loadSetting("keyframeDuration", "0.5"));
    return isFinite(duration) && duration > 0 ? duration : 0.5;
}
function validateKeyframeDuration(value) {
    var duration = Number(value);
    if (!isFinite(duration) || duration <= 0) {
        throw new Error("Enter a duration greater than zero, in seconds.");
    }
    return duration;
}
function rememberKeyframeDuration(value) {
    return runAction("Set animation duration", function () {
        var duration = validateKeyframeDuration(value);
        if (!saveSetting("keyframeDuration", duration)) {
            throw new Error("The duration could not be saved to preferences.");
        }
        return duration;
    });
}
function fadeIn(duration, startAt) { return animateSelectedLayers("Fade In", "fadeIn", duration, startAt); }
function fadeOut(duration, startAt) { return animateSelectedLayers("Fade Out", "fadeOut", duration, startAt); }
function slideIn(duration, startAt, direction) { return animateSelectedLayers("Slide In", "slide", duration, startAt, direction); }
function popScale(duration, startAt) { return animateSelectedLayers("Pop Scale", "pop", duration, startAt); }

function animateSelectedLayers(name, type, duration, startAt, direction) {
    return runAction(name, function () {
        var comp = getActiveComp();
        duration = validateKeyframeDuration(duration);
        var layers = comp.selectedLayers;
        var locked = 0;
        var completed = 0;
        var warnings = [];
        var i;
        if (!layers.length) { throw new Error("Select at least one layer in the active composition."); }
        if (startAt !== "inPoint" && startAt !== "current") { throw new Error("Choose a valid start time."); }
        if (type === "slide" && direction !== "left" && direction !== "right" && direction !== "top" && direction !== "bottom") {
            throw new Error("Choose a slide direction.");
        }
        if (!saveSetting("keyframeDuration", duration)) { warnings.push("Could not save duration to preferences."); }
        for (i = 0; i < layers.length; i++) {
            if (layers[i].locked) { locked++; continue; }
            try {
                animateLayer(layers[i], comp, type, duration, startAt, direction);
                completed++;
            } catch (error) {
                warnings.push(layers[i].name + ": " + error.toString());
            }
        }
        if (locked || warnings.length) {
            alert(name + ": animated " + completed + " layer(s). Skipped " + locked + " locked layer(s)." +
                (warnings.length ? "\n\n" + warnings.join("\n") + "\n\nIf an unexpected error partially changed a layer, use Edit > Undo." : ""), "EDIT SUITE");
        }
        return completed;
    });
}
function animateLayer(layer, comp, type, duration, startAt, direction) {
    var start = startAt === "current" ? comp.time : layer.inPoint;
    if (type === "fadeOut" && startAt === "inPoint") { start = layer.outPoint - duration; }
    var end = start + duration;
    if (start < layer.inPoint - 0.0000001 || end > layer.outPoint + 0.0000001) {
        throw new Error("Skipped: animation must fit between the layer in-point and out-point. Shorten duration or move the playhead.");
    }
    var transform = layer.property("ADBE Transform Group");
    var matchName = type === "slide" ? "ADBE Position" : (type === "pop" ? "ADBE Scale" : "ADBE Opacity");
    var property = transform ? transform.property(matchName) : null;
    if (!property || !property.canVaryOverTime) { throw new Error("Skipped: this layer does not support the requested property."); }
    var properties = [property];
    var times = [start, end];
    var values;
    var current;
    var i;
    var j;
    if (type === "slide") {
        // Screen edges cannot be mapped reliably to parent/camera space by a simple Position offset.
        if (layer.parent || layer.threeDLayer) {
            throw new Error("Skipped: Slide In currently supports unparented 2D layers. Fade and Pop support 3D and parented layers.");
        }
        if (property.dimensionsSeparated) {
            properties = [property.getSeparationFollower(0), property.getSeparationFollower(1)];
            current = [properties[0].valueAtTime(comp.time, false), properties[1].valueAtTime(comp.time, false)];
        } else { current = property.valueAtTime(comp.time, false); }
        values = [getSlideStart(layer, comp, transform, current, direction), current];
    } else if (type === "pop") {
        current = property.valueAtTime(comp.time, false);
        // Preserve every component returned by AE, including Z on 2D Scale.
        var zero = [];
        var overshoot = [];
        for (i = 0; i < current.length; i++) { zero.push(0); overshoot.push(current[i] * 1.15); }
        times = [start, start + duration * 0.7, end];
        values = [zero, overshoot, current];
    } else { values = type === "fadeIn" ? [0, 100] : [100, 0]; }
    // Validate every component before removing any existing animation.
    for (i = 0; i < properties.length; i++) {
        if (!properties[i].canVaryOverTime || properties[i].expressionEnabled) {
            throw new Error("Skipped: requested property is expression-driven or cannot be animated. Disable its expression first.");
        }
    }
    for (i = 0; i < properties.length; i++) {
        var componentValues = [];
        for (j = 0; j < values.length; j++) { componentValues.push(properties.length > 1 ? values[j][i] : values[j]); }
        writeAnimationKeys(properties[i], times, componentValues);
    }
}
function getSlideStart(layer, comp, transform, current, direction) {
    var bounds = layer.sourceRectAtTime(comp.time, true);
    var anchor = transform.property("ADBE Anchor Point").valueAtTime(comp.time, false);
    var scale = transform.property("ADBE Scale").valueAtTime(comp.time, false);
    var angle = transform.property("ADBE Rotate Z").valueAtTime(comp.time, false) * Math.PI / 180;
    var cosine = Math.cos(angle);
    var sine = Math.sin(angle);
    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;
    var i;
    // Rotated, scaled bounds keep the entire source rectangle beyond the chosen edge.
    for (i = 0; i < 4; i++) {
        var x = (bounds.left + (i % 2) * bounds.width - anchor[0]) * scale[0] / 100;
        var y = (bounds.top + (i < 2 ? 0 : bounds.height) - anchor[1]) * scale[1] / 100;
        var rotatedX = x * cosine - y * sine;
        var rotatedY = x * sine + y * cosine;
        minX = Math.min(minX, rotatedX); maxX = Math.max(maxX, rotatedX);
        minY = Math.min(minY, rotatedY); maxY = Math.max(maxY, rotatedY);
    }
    var result = [current[0], current[1]];
    if (direction === "left") { result[0] = -maxX - 1; }
    if (direction === "right") { result[0] = comp.width - minX + 1; }
    if (direction === "top") { result[1] = -maxY - 1; }
    if (direction === "bottom") { result[1] = comp.height - minY + 1; }
    return result;
}
function writeAnimationKeys(property, times, values) {
    var i;
    var j;
    for (i = property.numKeys; i >= 1; i--) {
        if (property.keyTime(i) >= times[0] - 0.0000001 && property.keyTime(i) <= times[times.length - 1] + 0.0000001) {
            property.removeKey(i);
        }
    }
    for (i = 0; i < times.length; i++) { property.setValueAtTime(times[i], values[i]); }
    for (i = 0; i < times.length; i++) {
        var index = property.nearestKeyIndex(times[i]);
        var spatial = property.propertyValueType === PropertyValueType.TwoD_SPATIAL || property.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
        var count = !spatial && values[i] instanceof Array ? values[i].length : 1;
        // Keys already exist; optional interpolation must not turn success into failure.
        try {
            property.setInterpolationTypeAtKey(index, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        } catch (interpolationError) { /* Keep the host's interpolation fallback. */ }
        try {
            var easeIn = [];
            var easeOut = [];
            for (j = 0; j < count; j++) { easeIn.push(new KeyframeEase(0, 33.333)); easeOut.push(new KeyframeEase(0, 33.333)); }
            property.setTemporalEaseAtKey(index, easeIn, easeOut);
        } catch (easeError) { /* Keep the created keys even if easing is unavailable. */ }
        if (spatial) {
            try {
                property.setSpatialAutoBezierAtKey(index, false);
            } catch (spatialError) { /* Spatial smoothing is optional. */ }
            // A simple slide does not need custom spatial tangents.
        }
    }
}

// Absolute Scale ping-pong, anchored to the playhead (not the layer in-point).
function zoomLoop(from, to, interval) {
    return runAction("Zoom Loop", function () {
        var comp = getActiveComp();
        var layers = comp.selectedLayers;
        from = Number(from); to = Number(to); interval = Number(interval);
        if (!isFinite(from) || !isFinite(to) || from <= 0 || to <= 0) {
            throw new Error("Enter start and end scale percentages greater than zero.");
        }
        if (!isFinite(interval) || interval <= 0) { throw new Error("Enter an interval greater than zero, in seconds."); }
        if (!layers.length) { throw new Error("Select at least one layer in the active composition."); }
        var start = comp.time;
        var end = comp.duration;
        if (start < 0 || start >= end) { throw new Error("Move the playhead inside the composition before its end."); }
        var steps = Math.ceil((end - start) / interval);
        if (steps > 10000 || (steps + 1) * layers.length > 50000) {
            throw new Error("Too many zoom keyframes. Increase the interval or select fewer layers.");
        }
        var completed = 0;
        var warnings = [];
        var i, j, k;
        for (i = 0; i < layers.length; i++) {
            var layer = layers[i];
            try {
                if (layer.locked) { throw new Error("Skipped locked layer."); }
                var transform = layer.property("ADBE Transform Group");
                var scale = transform ? transform.property("ADBE Scale") : null;
                if (!scale || !scale.canVaryOverTime || scale.expressionEnabled) {
                    throw new Error("Skipped: Scale is unavailable or expression-driven.");
                }
                var current = scale.valueAtTime(start, false);
                if (!current || current.length < 2) { throw new Error("Skipped: unsupported Scale dimensions."); }
                var times = [], values = [];
                for (j = 0; j <= steps; j++) {
                    var time = Math.min(start + j * interval, end);
                    // A partial final leg ends at its interpolated scale, without changing speed.
                    var phase = (time - start) / interval;
                    var leg = Math.floor(phase);
                    var fraction = phase - leg;
                    var value = leg % 2 === 0 ? from + (to - from) * fraction : to + (from - to) * fraction;
                    var vector = [];
                    for (k = 0; k < current.length; k++) { vector.push(value); }
                    times.push(time); values.push(vector);
                }
                for (j = scale.numKeys; j >= 1; j--) {
                    if (scale.keyTime(j) >= start && scale.keyTime(j) <= end) { scale.removeKey(j); }
                }
                for (j = 0; j < times.length; j++) {
                    scale.setValueAtTime(times[j], values[j]);
                    k = scale.nearestKeyIndex(times[j]);
                    scale.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                }
                completed++;
            } catch (error) { warnings.push(layer.name + ": " + error.toString()); }
        }
        if (warnings.length) {
            alert("Zoom Loop: animated " + completed + " layer(s).\n\n" + warnings.join("\n") +
                "\n\nIf a layer was partially changed, use Edit > Undo.", "EDIT SUITE");
        }
        return completed;
    });
}
