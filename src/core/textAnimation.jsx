// Native property helpers reacquire indexed groups after additions (AE invalidates old handles).
// Respect the host property's actual vector size (RGB/RGBA and 2D/3D differ).
function tasSetValue(property, value) {
    if (value instanceof Array) {
        var nativeValue = property.value;
        if (nativeValue && typeof nativeValue.length === "number") {
            var adjusted = [];
            var i;
            for (i = 0; i < nativeValue.length; i++) { adjusted.push(i < value.length ? value[i] : nativeValue[i]); }
            value = adjusted;
        }
    }
    property.setValue(value);
}
function tasEffects(layer) { return layer.property("ADBE Effect Parade"); }
function tasControlPrefix(layer) {
    var effects = tasEffects(layer), i;
    if (effects.property(TAS_PREFIX + "Progress")) { return TAS_PREFIX; }
    for (i = 0; i < PREVIOUS_PANEL_NAMES.length; i++) {
        var prefix = PREVIOUS_PANEL_NAMES[i] + " Text / ";
        if (effects.property(prefix + "Progress")) { return prefix; }
    }
    return TAS_PREFIX;
}
function tasHasStudioPrefix(value, expression) {
    var index = value.indexOf(TAS_BASE_PREFIX), i;
    if (expression ? index >= 0 : index === 0) { return true; }
    for (i = 0; i < PREVIOUS_PANEL_NAMES.length; i++) {
        index = value.indexOf(PREVIOUS_PANEL_NAMES[i] + " Text / ");
        if (expression ? index >= 0 : index === 0) { return true; }
    }
    return false;
}
function tasAnimators(layer) { return layer.property("ADBE Text Properties").property("ADBE Text Animators"); }
// Temporary native-host evidence for the reported reversed text animation.
// Reading properties does not move the playhead or change the project.
function tasWriteDiagnostic(comp, layers, request, build, filename) {
    if (!comp || typeof File === "undefined") { return false; }
    var report = {schema: 1, build: build, aeVersion: String(app.version), request: request,
        time: comp.time, fps: comp.frameRate, engine: "", layers: []};
    try { report.engine = String(app.project.expressionEngine); } catch (engineError) { /* Older AE versions omit this. */ }
    function simple(value) {
        if (typeof value === "number" || typeof value === "boolean" || typeof value === "string") { return value; }
        if (value instanceof Array) { return value; }
        return "[host object]";
    }
    var i;
    for (i = 0; i < layers.length && i < 3; i++) {
        var layer = layers[i];
        var record = {index: layer.index, inPoint: layer.inPoint, outPoint: layer.outPoint,
            startTime: layer.startTime, stretch: layer.stretch, comment: layer.comment, properties: []};
        var progressEffect = tasEffects(layer).property(tasControlPrefix(layer) + "Progress");
        var progress = progressEffect ? progressEffect.property(1) : null;
        var times = [comp.time, layer.inPoint];
        if (progress && progress.numKeys) {
            times.push(progress.keyTime(1));
            times.push((progress.keyTime(1) + progress.keyTime(progress.numKeys)) / 2);
            times.push(progress.keyTime(progress.numKeys));
        }
        function collect(property, path) {
            if (record.properties.length >= 160) { return; }
            var p, k;
            if (property.numProperties) {
                for (p = 1; p <= property.numProperties; p++) {
                    var child = property.property(p);
                    collect(child, path + "/" + child.matchName + " (" + child.name + ")");
                }
            } else {
                var entry = {path: path, keys: [], samples: []};
                try {
                    entry.expression = property.expression || "";
                    entry.enabled = property.expressionEnabled;
                    entry.error = property.expressionError || "";
                    for (k = 1; k <= property.numKeys && k <= 20; k++) { entry.keys.push([property.keyTime(k), simple(property.keyValue(k))]); }
                    // Source Text is excluded so diagnostic files never copy the user's text.
                    if (property.matchName !== "ADBE Text Document") {
                        for (k = 0; k < times.length; k++) { entry.samples.push([times[k], simple(property.valueAtTime(times[k], false))]); }
                    }
                    entry.error = property.expressionError || entry.error;
                } catch (readError) { entry.readError = String(readError); }
                record.properties.push(entry);
            }
        }
        collect(layer.property("ADBE Transform Group"), "Transform");
        collect(tasEffects(layer), "Effects");
        collect(layer.property("ADBE Text Properties"), "Text");
        collect(layer.property("ADBE Mask Parade"), "Masks");
        report.layers.push(record);
    }
    var file = null;
    try {
        file = new File("/tmp/" + filename);
        file.encoding = "UTF-8";
        if (!file.open("w")) { return false; }
        file.write(JSON.stringify(report)); file.close(); return true;
    } catch (writeError) { try { if (file) { file.close(); } } catch (closeError) { /* Diagnostics must not interrupt animation. */ } return false; }
}
function tasAddEffect(ctx, match, label, optional) {
    var effects = tasEffects(ctx.layer);
    if (!effects.canAddProperty(match)) {
        if (optional) { return null; }
        throw new Error("This AE installation cannot add " + match + ". No animation was committed.");
    }
    try {
        var effect = effects.addProperty(match);
        effect.name = TAS_PREFIX + label;
        return effect.name;
    } catch (error) { if (optional) { return null; } throw error; }
}
function tasEffect(ctx, name) { return tasEffects(ctx.layer).property(name); }
function tasControl(ctx, label, value) {
    var name = tasAddEffect(ctx, "ADBE Slider Control", label, false);
    tasEffect(ctx, name).property("ADBE Slider Control-0001").setValue(value);
    return name;
}
function tasExpression(property, expression, ctx) {
    if (!property || !property.canSetExpression) { throw new Error("This property cannot host the required expression."); }
    property.expression = expression;
    property.expressionEnabled = true;
    if (property.expressionError) { throw new Error("AE rejected a text expression: " + property.expressionError); }
}
function tasKeys(property, pairs, easing) {
    var i;
    var j;
    for (i = 0; i < pairs.length; i++) { property.setValueAtTime(pairs[i][0], pairs[i][1]); }
    for (i = 1; i <= property.numKeys; i++) {
        try {
            if (easing === "Linear") { property.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); }
            else {
                property.setInterpolationTypeAtKey(i, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                var v = property.keyValue(i);
                var count = v instanceof Array ? v.length : 1;
                if (property.propertyValueType === PropertyValueType.TwoD_SPATIAL || property.propertyValueType === PropertyValueType.ThreeD_SPATIAL) { count = 1; }
                var ease = [];
                for (j = 0; j < count; j++) { ease.push(new KeyframeEase(0, easing === "Snappy" ? 65 : 33.333)); }
                property.setTemporalEaseAtKey(i, ease, ease);
            }
        } catch (error) { /* Created keys remain valid if optional easing is unsupported. */ }
    }
}
function tasProgressExpression(ctx, prefix) {
    // Key times remain editable. Direction is the requested phase, never the
    // polarity of the slider values. A later complementary edge adds four keys.
    var phase = ctx.o.phase;
    return '(function(){var bcTiming=thisLayer.effect(' + JSON.stringify((prefix || TAS_PREFIX) + "Progress") + ')(1);' +
        'function bcRamp(a,b){return Math.max(0,Math.min(1,(time-a)/Math.max(0.000001,b-a)));}' +
        'if(bcTiming.numKeys>=4){return Math.min(bcRamp(bcTiming.key(1).time,bcTiming.key(2).time),1-bcRamp(bcTiming.key(bcTiming.numKeys-1).time,bcTiming.key(bcTiming.numKeys).time));}' +
        (phase === "Loop" ? 'return 1;' : 'if(bcTiming.numKeys<2){return 1;}return ' + (phase === "Exit" ? '1-' : '') + 'bcRamp(bcTiming.key(1).time,bcTiming.key(2).time);') + '})()';
}
function tasUpgradeProgress(layer, tx) {
    var prefix = tasControlPrefix(layer);
    var control = tasEffects(layer).property(prefix + "Progress");
    if (!control) { return; }
    var progress = control.property(1);
    if (progress.numKeys < 2) { return; }
    var state = /\[GOAT FX Text Edges (in|out|both)\]/.exec(currentPanelComment(layer.comment));
    var phase = state ? (state[1] === "out" ? "Exit" : "Entrance") :
        (Math.abs(progress.keyTime(1) - layer.inPoint) < layer.containingComp.frameDuration / 2 ? "Entrance" : "Exit");
    var replacement = tasProgressExpression({o: {phase: phase}}, prefix);
    var repairDirection = phase === "Entrance" && progress.numKeys === 2 && Number(progress.keyValue(1)) > Number(progress.keyValue(2));
    var firstTime = progress.keyTime(1), lastTime = progress.keyTime(progress.numKeys);
    var name = JSON.stringify(prefix + "Progress");
    var old = ['Math.max(0,Math.min(1,thisLayer.effect(' + name + ')(1).valueAtTime(time)/100))',
        'Math.max(0,Math.min(1,effect(' + name + ')(1)/100))'];
    // Earlier builds already generated a time-driven expression, but the native
    // ternary bug selected Exit while recording the user's requested In.
    old.push(tasProgressExpression({o: {phase: phase === "Entrance" ? "Exit" : "Entrance"}}, prefix));
    function upgrade(property) {
        var i;
        if (property.numProperties) { for (i = 1; i <= property.numProperties; i++) { upgrade(property.property(i)); } }
        else {
          if (repairDirection && property.numKeys && !property.expression) {
            if (layer.locked) { throw new Error("Unlock the preset's helper layers before repairing its animation."); }
            var keys = [], k;
            for (k = 1; k <= property.numKeys; k++) {
                var keyTime = property.keyTime(k);
                if (keyTime < firstTime - 0.000001 || keyTime > lastTime + 0.000001) { throw new Error("The preset has custom timing outside its original In. Restore those edits before repairing its direction."); }
                keys.push({time: keyTime, value: property.keyValue(k)});
            }
            for (k = 0; k < keys.length; k++) {
                tx.repairedKeys.push({property: property, time: keys[k].time, value: keys[k].value});
                property.setValueAtTime(keys[k].time, keys[keys.length - 1 - k].value);
            }
          }
          if (property.expression) {
            var expression = property.expression;
            for (i = 0; i < old.length; i++) { expression = expression.split(old[i]).join(replacement); }
            if (expression !== property.expression) {
                if (layer.locked) { throw new Error("Unlock the preset's helper layers before updating its animation."); }
                tx.expressions.push({property: property, expression: property.expression, enabled: property.expressionEnabled});
                tasExpression(property, expression, {});
            }
          }
        }
    }
    var groups = [tasEffects(layer), tasAnimators(layer), layer.property("ADBE Mask Parade")], g, j;
    for (g = 0; g < groups.length; g++) {
        for (j = 1; j <= groups[g].numProperties; j++) {
            if (groups[g].property(j).name.indexOf(prefix) === 0) { upgrade(groups[g].property(j)); }
        }
    }
    upgrade(tasSource(layer));
}
function tasExpressionHeader(ctx, mode) {
    var o = ctx.o;
    var group = mode || o.mode;
    var code = 'var p=' + tasProgressExpression(ctx) + ';var g=textIndex-1,n=Math.max(1,textTotal);\n';
    if (group === "Whole layer") { code += 'g=0;n=1;\n'; }
    if (group === "Paragraphs") {
        code += 'var ls=text.sourceText.toString().replace(/\\r\\n/g,"\\r").replace(/\\n/g,"\\r").split("\\r"),pg=0,groups=[],prevBlank=false;\n' +
            'for(var li=0;li<ls.length;li++){var blank=!/\\S/.test(ls[li]);if(!blank&&prevBlank){pg++;}groups.push(pg);prevBlank=blank;}g=groups[Math.min(g,groups.length-1)]||0;n=pg+1;\n';
    }
    if (o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom") { code += 'g=n-1-g;\n'; }
    code += 'var spread=Math.min(0.8,' + o.stagger / o.seconds + '*Math.max(0,n-1));';
    // This editorial reveal must stay sequential even with a saved zero stagger.
    // Allow a short overlap, rather than fading the entire sentence together.
    if (o.preset === "wordFocus" || o.preset === "letterFocus") { code += 'spread=Math.max(spread,(n-1)/(n+0.6));'; }
    code += 'var delay=n>1?g/(n-1)*spread:0;' +
        'var u=Math.max(0,Math.min(1,(p-delay)/(1-spread)));\n';
    if (o.easing === "Smooth") { code += 'u=u*u*(3-2*u);\n'; }
    if (o.easing === "Snappy") { code += 'u=1-Math.pow(1-u,3);\n'; }
    code += 'var h=1-u;var I=thisLayer.effect(' + JSON.stringify(TAS_PREFIX + "Intensity") + ')(1).valueAtTime(time)/100;var t=time-' + o.start + ';\n' +
        'function hash(k){var x=Math.sin(k*127.1+' + o.seed + '*311.7)*43758.5453;return x-Math.floor(x);}\n';
    return code;
}
function tasSelectorExpression(ctx, grouping, body) {
    // Keep temporary names local to this selector, and explicitly return its amount.
    // Renderer bodies end with one scalar/vector expression after optional declarations.
    var statements = body.replace(/;\s*$/, "");
    var last = statements.lastIndexOf(";") + 1;
    return 'function bcTextSelectorAmount(){\n' + tasExpressionHeader(ctx, grouping) +
        statements.substring(0, last) + '\nreturn (' + statements.substring(last) + ');\n}\nbcTextSelectorAmount();';
}
function tasAnimator(ctx, label, properties, body, mode) {
    var group = tasAnimators(ctx.layer);
    if (!group.canAddProperty("ADBE Text Animator")) { throw new Error("Native text animators are unavailable on this layer."); }
    var animator = group.addProperty("ADBE Text Animator");
    animator.name = TAS_PREFIX + label;
    var index = animator.propertyIndex;
    var i;
    for (i = 0; i < properties.length; i++) {
        var props = tasAnimators(ctx.layer).property(index).property("ADBE Text Animator Properties");
        if (!props.canAddProperty(properties[i][0])) { throw new Error("Unsupported text animator property: " + properties[i][0]); }
        tasSetValue(props.addProperty(properties[i][0]), properties[i][1]);
    }
    var selectors = tasAnimators(ctx.layer).property(index).property("ADBE Text Selectors");
    while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    if (!selectors.canAddProperty("ADBE Text Expressible Selector")) { throw new Error("Native expression selectors are unavailable in this AE version."); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector");
    var grouping = mode || ctx.o.mode;
    var based = grouping === "Words" ? 3 : (grouping === "Lines" || grouping === "Paragraphs" ? 4 : 1);
    selector.property("ADBE Text Range Type2").setValue(based);
    tasExpression(selector.property("ADBE Text Expressible Amount"), tasSelectorExpression(ctx, grouping, body), ctx);
    return index;
}
function tasOpacity(ctx, body) { return tasAnimator(ctx, "Visibility", [["ADBE Text Opacity", 0]], body || 'h*100;'); }
function tasVector(o, amount) {
    if (o.direction === "Left") { return [-amount, 0, 0]; }
    if (o.direction === "Right") { return [amount, 0, 0]; }
    if (o.direction === "Bottom") { return [0, amount, 0]; }
    return [0, -amount, 0];
}
function tasTextExpression(ctx, body) {
    var source = tasSource(ctx.layer);
    if ((source.numKeys > 0 || (source.expression && !(ctx.o.sameLayerEdges && tasHasStudioPrefix(source.expression, true)))) && !ctx.o.replace) {
        throw new Error("This preset needs Source Text expression access. Enable Replace touched expressions, or use a fresh text layer. Existing Source Text keys are retained underneath the expression.");
    }
    var easing = ctx.o.easing === "Smooth" ? 'p=p*p*(3-2*p);' : (ctx.o.easing === "Snappy" ? 'p=1-Math.pow(1-p,3);' : '');
    tasExpression(source, 'var s=value.toString();var p=' + tasProgressExpression(ctx) + ';' + easing + '\n' + body, ctx);
}
function tasMask(ctx, label, vertices, feather) {
    var masks = ctx.layer.property("ADBE Mask Parade");
    var mask = masks.addProperty("ADBE Mask Atom");
    mask.name = TAS_PREFIX + label;
    mask.maskMode = MaskMode.ADD;
    var shape = new Shape(); shape.vertices = vertices; shape.closed = true;
    var zero = []; var i;
    for (i = 0; i < vertices.length; i++) { zero.push([0, 0]); }
    shape.inTangents = zero; shape.outTangents = zero;
    mask.property("ADBE Mask Shape").setValue(shape);
    mask.property("ADBE Mask Feather").setValue([feather, feather]);
    return mask.propertyIndex;
}
function tasBounds(ctx, padding) {
    var b = ctx.bounds || ctx.layer.sourceRectAtTime(ctx.o.start, true);
    return {left: b.left - padding, top: b.top - padding, width: Math.max(1, b.width + padding * 2), height: Math.max(1, b.height + padding * 2)};
}
function tasRect(b) { return [[b.left, b.top], [b.left + b.width, b.top], [b.left + b.width, b.top + b.height], [b.left, b.top + b.height]]; }
function tasEcho(ctx, label, color, offset, blur, hideAtRest) {
    var layer = ctx.layer.duplicate();
    ctx.tx.layers.push(layer); layer.name = TAS_PREFIX + label;
    layer.moveAfter(ctx.layer);
    // Keep original formatting and animation; apply color through a native animator.
    var echo = {layer: layer, comp: ctx.comp, o: ctx.o, tx: ctx.tx, bounds: ctx.bounds};
    tasAnimator(echo, "Echo tint", [["ADBE Text Fill Color", color]], '100;', "Whole layer");
    tasAnimator(echo, "Echo offset", [["ADBE Text Position 3D", offset]], (ctx.o.continuous || ctx.o.phase === "Loop") ? '100;' : 'h*100;', "Whole layer");
    if (hideAtRest && !ctx.o.continuous && ctx.o.phase !== "Loop") { tasAnimator(echo, "Echo visibility", [["ADBE Text Opacity", 0]], 'u*100;', "Whole layer"); }
    if (blur > 0) { tasAnimator(echo, "Halo softness", [["ADBE Text Blur", [blur, blur]]], '100;', "Whole layer"); }
    layer.comment += "\n" + TAS_MARKER + " auxiliary";
    applyLabel(layer, "text");
    return layer;
}
function tasBuildAnimation(ctx) {
    var o = ctx.o;
    // Fit clipping regions to the resting text before any animator changes its bounds.
    ctx.bounds = ctx.layer.sourceRectAtTime(o.start, true);
    tasControl(ctx, "Intensity", o.intensity);
    var progress = tasControl(ctx, "Progress", 0);
    tasKeys(tasEffect(ctx, progress).property("ADBE Slider Control-0001"), tasTimingKeys(ctx.layer, o), "Linear");
    var handlers = tasRenderers();
    if (!handlers[o.preset]) { throw new Error("No animation renderer exists for this preset."); }
    handlers[o.preset](ctx);
}

function tasOptionalEffect(ctx, match, label, configure) {
    var name = tasAddEffect(ctx, match, label, true);
    if (!name) { return false; }
    try { configure(name); return true; }
    catch (error) { try { tasEffect(ctx, name).remove(); } catch (cleanupError) { /* Transaction rollback still tracks additions. */ } return false; }
}
