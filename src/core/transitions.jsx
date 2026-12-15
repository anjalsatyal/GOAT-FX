// Plan both sides before writing any native keys. No layer moves or trim changes.
function transitionTransform(layer, name, times, incoming, width) {
    var prop = bcMotionProperty(layer, name);
    if (!prop || (name === "ADBE Position" && prop.dimensionsSeparated) || prop.numKeys || prop.expressionEnabled || prop.expression) {
        throw new Error(layer.name + ": choose an unanimated, combined " + name.substring(5) + " property.");
    }
    var base = prop.value, edge = 0;
    if (name === "ADBE Position") {
        edge = [base[0] + (incoming ? width : -width), base[1]];
    } else if (name === "ADBE Scale") {
        edge = base.slice(0);
        edge[0] *= 1.35;
        edge[1] *= 1.35;
    }
    return {layer:layer, name:name, times:times, values:incoming ? [edge, base] : [base, edge]};
}

function transitionEffect(layer, preset, times, incoming) {
    var dip = preset.id === "dip", id = dip ? "ADBE Tint" : "ADBE Gaussian Blur 2";
    var group = layer.property("ADBE Effect Parade"), name = "GOAT FX / " + preset.name;
    if (!group || !group.canAddProperty(id) || layer.effectsActive === false) {
        throw new Error(layer.name + ": enable effects and check that " + id + " is available.");
    }
    if (group.property(name)) { throw new Error(layer.name + ": undo or remove the existing " + name + " first."); }
    var peak = dip ? 100 : 45, params = [];
    if (dip) {
        params.push({key:id+"-0001", value:[0,0,0,1]});
        params.push({key:id+"-0002", value:[0,0,0,1]});
    } else {
        params.push({key:id+"-0003", value:true});
    }
    params.push({key:id+(dip ? "-0003" : "-0001"), times:times, values:incoming ? [peak,0] : [0,peak]});
    return {layer:layer, id:id, name:name, index:0, params:params};
}

function applyBasicTransition(options) {
    return runAction("Apply Transition", function () {
        var preset = GoatFXTransitionData.validate(options), c = getActiveComp(), layers = c.selectedLayers;
        if (layers.length !== 2) { throw new Error("Select exactly two layers in the active composition."); }
        var a = layers[0], b = layers[1], i, layer;
        if (a.inPoint > b.inPoint || (a.inPoint === b.inPoint && a.index < b.index)) {
            a = layers[1]; b = layers[0];
        }
        for (i = 0; i < 2; i++) {
            layer = layers[i];
            bcMotionVisual(layer);
            if (layer.locked || !layer.enabled || layer.adjustmentLayer || layer.threeDLayer || layer.parent) {
                throw new Error(layer.name + ": use unlocked, visible, unparented 2D shots.");
            }
        }
        var frame = c.frameDuration, length = options.frames * frame, epsilon = frame / 1000;
        var overlap = a.outPoint - b.inPoint, incomingAbove = b.index < a.index;
        var start, end, cut, times, plans = [], effects = [];
        if (a.outPoint > b.outPoint + epsilon) { throw new Error("End the first shot before the second shot ends."); }
        if (preset.overlap) {
            if (overlap + epsilon < length) { throw new Error("Overlap the two layers by at least " + options.frames + " frames for " + preset.name + "."); }
            start = b.inPoint + Math.floor((overlap - length + epsilon) / (2 * frame)) * frame;
            end = start + length;
        } else {
            if (Math.abs(overlap) > epsilon) { throw new Error("Align the first layer’s end with the second layer’s start for " + preset.name + "."); }
            cut = b.inPoint;
            start = cut - Math.floor(options.frames / 2) * frame;
            end = start + length;
        }
        if (start < Math.max(0, a.inPoint) - epsilon || end > Math.min(c.duration, b.outPoint) + epsilon) {
            throw new Error("Shorten the duration or give both shots more room in the composition.");
        }
        if (preset.id === "dissolve") {
            // Fade only the upper shot to avoid darkening the midpoint.
            plans.push(transitionTransform(incomingAbove ? b : a, "ADBE Opacity", [start,end], incomingAbove));
        } else {
            for (i = 0; i < 2; i++) {
                layer = i ? b : a;
                if (preset.id === "push") {
                    plans.push(transitionTransform(layer, "ADBE Position", [start,end], i === 1, c.width));
                } else {
                    times = i ? [cut,end] : [start,cut];
                    if (preset.id === "zoom") {
                        plans.push(transitionTransform(layer, "ADBE Scale", times, i === 1));
                    } else {
                        effects.push(transitionEffect(layer, preset, times, i === 1));
                    }
                }
            }
        }
        bcMotionCommit(plans, effects, [], c, false);
        return {message:"Applied " + preset.name + " · " + options.frames + " frames. Undo once to restore."};
    });
}
