// Native renderers share selectors, timing and rollback helpers.
function tasRenderers() {
    return {wordCurrent: tasWordCurrent, letterFocus: tasLetterFocus, wordFocus: tasWordFocus, typewriter: tasTypewriter, decoder: tasDecoder, tracking: tasTracking, mask: tasPeek,
        split: tasSplit, bounce: tasBounce, cascade: tasCascade, slot: tasSlot, wiggle: tasWiggle,
        ransom: tasRansom, glitch: tasGlitch, wave: tasWave, neon: tasNeon, wipe: tasWipe,
        scatter: tasScatter, sphere: tasSphere, ink: tasInk, aurora: tasAurora, evaporate: tasEvaporate, marquee: tasMarquee};
}
function tasWordCurrent(ctx) {
    var animators = tasAnimators(ctx.layer), animator = animators.addProperty("ADBE Text Animator");
    animator.name = TAS_PREFIX + "Word Current";
    var index = animator.propertyIndex;
    animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
    tasAnimators(ctx.layer).property(index).property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D").setValue([0, ctx.o.distance, 0]);
    var selectors = tasAnimators(ctx.layer).property(index).property("ADBE Text Selectors");
    while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var range = selectors.addProperty("ADBE Text Selector");
    range.name = "Word Current / Ramp Up";
    var advanced = range.property("ADBE Text Range Advanced");
    advanced.property("ADBE Text Range Units").setValue(1); // Percentage offset; Based On is Words.
    advanced.property("ADBE Text Range Type2").setValue(3);
    advanced.property("ADBE Text Range Shape").setValue(2); // Ramp Up.
    advanced.property("ADBE Text Levels Max Ease").setValue(-50);
    advanced.property("ADBE Text Levels Min Ease").setValue(100);
    range.property("ADBE Text Percent Start").setValue(0);
    range.property("ADBE Text Percent End").setValue(100);
    var pairs = tasTimingKeys(ctx.layer, ctx.o), i;
    for (i = 0; i < pairs.length; i++) { pairs[i][1] = pairs[i][1] * 2 - 100; }
    // Ease comes from the selector shape; Offset itself travels at constant speed.
    tasKeys(range.property("ADBE Text Percent Offset"), pairs, "Linear");
}
function tasLetterFocus(ctx) { tasFocusReveal(ctx, "Characters", "Letter focus", "Final letter accent"); }
function tasWordFocus(ctx) { tasFocusReveal(ctx, "Words", "Word focus", "Final word accent"); }
function tasFocusReveal(ctx, mode, label, accent) {
    var o = ctx.o;
    // Direction controls the rise, while words always follow reading order.
    var forward = {o: tasCopy(o), layer: ctx.layer, comp: ctx.comp, tx: ctx.tx};
    forward.o.direction = "Forward";
    forward.o.mode = mode;
    tasAnimator(forward, label + " rise", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'h*100*I;', mode);
    if (o.blur > 0) { tasAnimator(forward, label + " blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100*I;', mode); }
    tasOpacity(forward);
    if (o.highlight) { tasAnimator(forward, accent, [["ADBE Text Fill Color", tasColor(o.colorA)]], 'g===n-1?100:0;', mode); }
}
function tasTypewriter(ctx) {
    var o = ctx.o;
    if (o.cursor) {
        var cursorBody = 'var stops=[],i;for(i=1;i<=s.length;i++){var boundary=';
        if (o.mode === "Words") { cursorBody += '(/\\s/.test(s.charAt(i-1))&&!/\\s/.test(s.charAt(i)))'; }
        else if (o.mode === "Lines") { cursorBody += '(s.charAt(i-1)==="\\r"||s.charAt(i-1)==="\\n")'; }
        else if (o.mode === "Paragraphs") { cursorBody += '(i>1&&/\\r|\\n/.test(s.charAt(i-1))&&/\\r|\\n/.test(s.charAt(i-2)))'; }
        else { cursorBody += o.mode === "Whole layer" ? 'false' : 'true'; }
        cursorBody += ';var low=s.charCodeAt(i);if((boundary||i===s.length)&&!(low>=56320&&low<=57343)){stops.push(i);}}';
        cursorBody += 'var count=Math.min(stops.length,Math.floor(p*stops.length)),blink=Math.floor(time*2)%2===0;var part=';
        cursorBody += o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom" ? 'count===0?"":s.substring(count===stops.length?0:stops[stops.length-count-1]);p>=1?s:(blink?"|":"")+part;' : 'count===0?"":s.substring(0,stops[count-1]);p>=1?s:part+(blink?"|":"");';
        tasTextExpression(ctx, cursorBody);
        tasNotice(ctx.tx, "Cursor mode uses an editable Source Text expression. Mixed character styling may become uniform; turn Cursor off to use native opacity selectors.");
        return;
    }
    if (o.mode === "Paragraphs") { tasOpacity(ctx, o.softReveal ? 'h*100;' : 'u>=1?0:100;'); }
    else {
        var animator = tasAnimators(ctx.layer).addProperty("ADBE Text Animator");
        animator.name = TAS_PREFIX + "Typewriter";
        var index = animator.propertyIndex;
        animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
        var selectors = tasAnimators(ctx.layer).property(index).property("ADBE Text Selectors");
        while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
        var range = selectors.addProperty("ADBE Text Selector");
        var advanced = range.property("ADBE Text Range Advanced");
        advanced.property("ADBE Text Range Type2").setValue(o.mode === "Words" ? 3 : (o.mode === "Lines" ? 4 : 1));
        advanced.property("ADBE Text Selector Smoothness").setValue(o.softReveal ? 100 : 0);
        var progress = 'var p=' + tasProgressExpression(ctx) + ';' + (o.easing === "Smooth" ? 'p=p*p*(3-2*p);' : (o.easing === "Snappy" ? 'p=1-Math.pow(1-p,3);' : '')) + 'var v=p*100;';
        if (o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom") {
            tasExpression(range.property("ADBE Text Percent End"), progress + (o.mode === "Whole layer" ? 'v>=100?0:100;' : '100-v;'), ctx);
        } else { tasExpression(range.property("ADBE Text Percent Start"), progress + (o.mode === "Whole layer" ? 'v>=100?100:0;' : 'v;'), ctx); }
    }
}
function tasScrambleBody(ctx, slot) {
    var o = ctx.o;
    var alphabet = slot ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : String(o.alphabet);
    var code = 'var chars=s.split(""),out="",words=s.match(/\\S+/g),n=' + (o.mode === "Words" ? '(words?words.length:1)' : 'chars.length') + ',w=-1,inside=false;\n';
    code += 'function hash(k){var x=Math.sin(k*127.1+' + o.seed + '*311.7)*43758.5453;return x-Math.floor(x);}\n';
    code += 'var alphabet=' + JSON.stringify(alphabet) + ',tick=Math.floor(time*' + o.frequency + '),I=effect(' + JSON.stringify(TAS_PREFIX + "Intensity") + ')(1)/100;\n';
    code += 'for(var i=0;i<chars.length;i++){var c=chars[i],space=/\\s/.test(c);if(!space&&!inside){w++;}inside=!space;var g=' + (o.mode === "Words" ? 'w' : 'i') + ';';
    if (o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom") { code += 'g=n-1-g;'; }
    code += 'var spread=Math.min(0.8,' + o.stagger / o.seconds + '*Math.max(0,n-1)),delay=n>1?g/(n-1)*spread:0;var local=Math.max(0,Math.min(1,(p-delay)/(1-spread)));var threshold=(g+1)/Math.max(1,n);var resolved=p>=1||local>=threshold*Math.min(1,I)||space||I<=0;';
    code += slot ? 'var index=(tick+g*3)%alphabet.length;' : 'var index=Math.floor(hash(i+tick*997)*alphabet.length);';
    code += 'out+=resolved?c:alphabet.charAt(index);}out;';
    return code;
}
function tasDecoder(ctx) {
    tasTextExpression(ctx, tasScrambleBody(ctx, false));
    tasOpacity(ctx, 'u<=0?100:0;');
    tasNotice(ctx.tx, "Scramble preserves underlying Source Text; edit it normally. Per-character mixed styling can become uniform while the expression is active.");
}
function tasTracking(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Tracking base", [["ADBE Text Tracking Amount", o.trackingTo]], '100;', "Whole layer");
    tasAnimator(ctx, "Tracking expansion", [["ADBE Text Tracking Amount", o.trackingFrom - o.trackingTo], ["ADBE Text Position 3D", tasVector(o, o.distance)]], 'h*100*I;');
    tasOpacity(ctx);
}
function tasPeek(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Peek motion", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'h*100*I;');
    if (o.blur > 0) { tasAnimator(ctx, "Peek blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100*I;'); }
    var b = tasBounds(ctx, Math.max(2, o.softness));
    var windowIndex = tasMask(ctx, "Reveal window", tasRect(b), o.softness);
    ctx.layer.property("ADBE Mask Parade").property(windowIndex).maskMode = MaskMode.INTERSECT;
    tasOpacity(ctx);
}
function tasSplit(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Opposing sections", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'var section=Math.min(' + (Math.floor(o.sections) - 1) + ',Math.floor(g/n*' + Math.floor(o.sections) + '));(section%2===0?1:-1)*h*100*I;');
    tasOpacity(ctx);
}
function tasBounce(ctx) {
    var o = ctx.o;
    var spring = 'var q=u-1,s=' + o.overshoot / 10 + ';var spring=-((s+1)*q*q*q+s*q*q)+' + o.overshoot / 100 + '*Math.sin(u*Math.PI*4)*Math.exp(-u*' + o.damping + ')*Math.sin(u*Math.PI);u>=1?0:(u<=0?100:spring*100*I);';
    tasAnimator(ctx, "Elastic scale", [["ADBE Text Scale 3D", [0, 0, 0]]], spring);
    if (o.distance > 0) { tasAnimator(ctx, "Elastic lift", [["ADBE Text Position 3D", tasVector(o, o.distance * 0.25)]], spring); }
    tasOpacity(ctx, 'Math.max(0,1-u*4)*100;');
}
function tasCascade(ctx) {
    var o = ctx.o;
    var axis = o.axis === "X" ? "ADBE Text Rotation X" : (o.axis === "Y" ? "ADBE Text Rotation Y" : "ADBE Text Rotation");
    var previous3D = ctx.layer.threeDPerChar;
    var probe = null;
    try {
        ctx.layer.threeDPerChar = true;
        if (!ctx.layer.threeDPerChar) { throw new Error("Unavailable"); }
        probe = tasAnimators(ctx.layer).addProperty("ADBE Text Animator");
        if (!probe.property("ADBE Text Animator Properties").canAddProperty(axis)) { throw new Error("Axis unavailable"); }
    } catch (error) {
        axis = "ADBE Text Rotation"; ctx.layer.threeDPerChar = previous3D;
        tasNotice(ctx.tx, "Per-character 3D is unavailable: Cascade uses an editable 2D Z-rotation fallback.");
    } finally { if (probe) { probe.remove(); } }
    tasAnimator(ctx, "Rotation cascade", [[axis, o.angle], ["ADBE Text Position 3D", [0, 0, axis === "ADBE Text Rotation" ? 0 : o.depth]]], 'h*100*I;');
    tasOpacity(ctx);
}
function tasSlot(ctx) {
    var o = ctx.o;
    tasTextExpression(ctx, tasScrambleBody(ctx, true));
    tasAnimator(ctx, "Rolling glyphs", [["ADBE Text Position 3D", [0, o.distance, 0]]], 'var roll=(t*' + o.frequency + '+g*0.17)%1;(roll-0.5)*200*h*I*' + (o.direction === "Bottom" || o.direction === "Reverse" ? -1 : 1) + ';');
    var windowIndex = tasMask(ctx, "Slot window", tasRect(tasBounds(ctx, 4)), 2);
    ctx.layer.property("ADBE Mask Parade").property(windowIndex).maskMode = MaskMode.INTERSECT;
    tasOpacity(ctx);
}
function tasWiggle(ctx) {
    var o = ctx.o;
    var time = o.stepped ? 'Math.floor(t*' + o.frequency + ')/' + o.frequency : 't';
    var envelope = o.continuous || o.phase === "Loop" ? 'p' : 'h';
    var body = 'var w=' + time + ';var phase=hash(g+1)*6.283;var amp=' + envelope + '*I;';
    tasAnimator(ctx, "Hand-drawn drift", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], body + '[Math.sin(w*' + o.frequency + '*6.283+phase)*100*amp,Math.cos(w*' + o.frequency * 0.83 + '*6.283+phase)*100*amp,0];');
    tasAnimator(ctx, "Hand-drawn angle", [["ADBE Text Rotation", o.angle], ["ADBE Text Scale 3D", [103, 103, 100]]], body + 'Math.sin(w*' + o.frequency + '*4+phase)*100*amp;');
    tasOpacity(ctx);
}
function tasRansom(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Collage placement", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], '[(hash(g+1)-0.5)*200*h*I,(hash(g+97)-0.5)*200*h*I,0];');
    tasAnimator(ctx, "Collage rotation", [["ADBE Text Rotation", o.angle]], '(hash(g+43)-0.5)*200*h*I;');
    tasAnimator(ctx, "Collage scale", [["ADBE Text Scale 3D", [160, 160, 100]]], '(hash(g+7)-0.3)*100*h*I;');
    tasOpacity(ctx);
}
function tasGlitch(ctx) {
    var o = ctx.o;
    var envelope = o.continuous || o.phase === "Loop" ? 'p' : 'h';
    tasAnimator(ctx, "Digital jitter", [["ADBE Text Position 3D", [o.distance, o.distance * 0.2, 0]]], 'var tick=Math.floor(t*' + o.frequency + '),gate=hash(tick+1)>0.35?1:0;[(hash(tick*17+g)-0.5)*200*' + envelope + '*I*gate,(hash(tick*31+g)-0.5)*200*' + envelope + '*I*gate,0];');
    tasOpacity(ctx, 'Math.min(100,h*100+(hash(Math.floor(t*' + o.frequency + ')+g)>0.8?30*' + envelope + ':0));');
    if (o.rgb && o.sameLayerEdges) {
        tasAnimator(ctx, "RGB edge accent", [["ADBE Text Stroke Color", [1, 0.1, 0.2]], ["ADBE Text Stroke Width", 2], ["ADBE Text Stroke Opacity", 100]], 'Math.sin(p*Math.PI)*80*I;');
        tasNotice(ctx.tx, "The same-layer Glitch edge uses a native RGB stroke accent instead of duplicate echo layers.");
    } else if (o.rgb) {
        tasEcho(ctx, "RGB red echo", [1, 0.05, 0.12], [-o.distance * 0.4, 0, 0], 0, true);
        tasEcho(ctx, "RGB cyan echo", [0.05, 0.9, 1], [o.distance * 0.4, 0, 0], 0, true);
        tasNotice(ctx.tx, "RGB Split uses two colored, editable text echoes rather than channel extraction.");
    }
}
function tasWave(ctx) {
    var o = ctx.o;
    var envelope = o.continuous || o.phase === "Loop" ? 'p' : 'h';
    var sign = o.direction === "Reverse" || o.direction === "Right" ? -1 : 1;
    tasAnimator(ctx, "Traveling wave", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'Math.sin(g*0.65-t*' + o.frequency * sign + '*6.283)*' + envelope + '*100*I;');
    tasAnimator(ctx, "Wave tilt", [["ADBE Text Rotation", 12]], 'Math.cos(g*0.65-t*' + o.frequency * sign + '*6.283)*' + envelope + '*100*I;');
    tasOpacity(ctx);
}
function tasNeon(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Neon color", [["ADBE Text Fill Color", tasColor(o.colorA)]], '100;', "Whole layer");
    if (o.outline) {
        if (!tasSource(ctx.layer).value.applyStroke) { throw new Error("Neon Outline requires stroke-enabled selected text. Enable a stroke in AE's Character panel, or use New text mode to create it automatically."); }
        tasAnimator(ctx, "Neon outline", [["ADBE Text Fill Opacity", 0], ["ADBE Text Stroke Color", tasColor(o.colorA)], ["ADBE Text Stroke Width", 2], ["ADBE Text Stroke Opacity", 100]], '100;', "Whole layer");
    }
    tasOpacity(ctx, 'var tick=Math.floor(t*' + o.frequency + ');var flicker=h>0.02?(hash(tick)>h?0:85):' + (o.continuous ? '(hash(tick)>0.97?18:0)' : '0') + ';Math.max(h*100,flicker);');
    var glowReady = tasOptionalEffect(ctx, "ADBE Glo2", "Neon glow", function (name) {
        tasEffect(ctx, name).property("ADBE Glo2-0002").setValue(35);
        tasEffect(ctx, name).property("ADBE Glo2-0003").setValue(35);
        tasExpression(tasEffect(ctx, name).property("ADBE Glo2-0004"), 'var p=' + tasProgressExpression(ctx) + ';' + o.glow + '*p*effect(' + JSON.stringify(TAS_PREFIX + 'Intensity') + ')(1)/100;', ctx);
    });
    if (!glowReady) {
        if (o.sameLayerEdges) { tasAnimator(ctx, "Neon softness", [["ADBE Text Blur", [3, 3]]], 'h*100*I;'); }
        else { tasEcho(ctx, "Neon halo", tasColor(o.colorA), [0, 0, 0], 18 * o.glow * o.intensity / 100); }
        tasNotice(ctx.tx, "Glow is unavailable or incompatible. Neon uses a blurred editable text halo.");
    }
}
function tasWipe(ctx) {
    var o = ctx.o;
    var b = tasBounds(ctx, o.softness + 2);
    if (o.grid) {
        var columns = Math.ceil(Math.sqrt(o.density));
        var rows = Math.ceil(o.density / columns);
        var i;
        for (i = 0; i < Math.floor(o.density); i++) {
            var cell = {left: b.left + (i % columns) * b.width / columns, top: b.top + Math.floor(i / columns) * b.height / rows, width: b.width / columns + 1, height: b.height / rows + 1};
            // Last row fills the remaining width so no text cells are omitted.
            if (i === Math.floor(o.density) - 1) { cell.width = b.left + b.width - cell.left + 1; }
            var index = tasMask(ctx, "Grid cell " + (i + 1), tasRect(cell), o.softness);
            var rank = o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom" ? Math.floor(o.density) - 1 - i : i;
            var expr = 'var p=' + tasProgressExpression(ctx) + ';Math.max(0,Math.min(100,(p*' + o.density + '-' + rank + ')*100));';
            tasExpression(ctx.layer.property("ADBE Mask Parade").property(index).property("ADBE Mask Opacity"), expr, ctx);
        }
    } else { tasAnimatedMask(ctx, false); }
    if (o.highlight && o.sameLayerEdges) {
        tasAnimator(ctx, "Wipe highlight", [["ADBE Text Fill Color", [1, 1, 1]]], 'Math.sin(p*Math.PI)*55;', "Whole layer");
    } else if (o.highlight) {
        var echo = tasEcho(ctx, "Wipe highlight", [1, 1, 1], [0, 0, 0], 3);
        echo.moveBefore(ctx.layer);
        var highlightCtx = {layer: echo, comp: ctx.comp, o: o, tx: ctx.tx, bounds: ctx.bounds};
        tasAnimator(highlightCtx, "Highlight envelope", [["ADBE Text Opacity", 0]], '100-Math.sin(p*Math.PI)*55;', "Whole layer");
        tasHighlightMask(highlightCtx);
    }
}
function tasScatter(ctx) {
    var o = ctx.o;
    var direction = o.direction === "Outward" || o.direction === "Inward" ? [0, 0, 0] : tasVector(o, 1);
    var sign = o.direction === "Inward" ? -1 : 1;
    tasAnimator(ctx, "Glyph scatter", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], 'var a=hash(g+1)*6.283,r=0.3+hash(g+73)*0.7;[(Math.cos(a)*r*' + sign + '+' + direction[0] * 0.3 + ')*h*100*I,(Math.sin(a)*r*' + sign + '+' + direction[1] * 0.3 + ')*h*100*I,0];');
    tasAnimator(ctx, "Fragment rotation", [["ADBE Text Rotation", o.angle]], '(hash(g+91)-0.5)*200*h*I;');
    tasAnimator(ctx, "Fragment size", [["ADBE Text Scale 3D", [10, 10, 100]]], 'h*100;');
    if (o.blur > 0) { tasAnimator(ctx, "Fragment blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100;'); }
    tasOpacity(ctx);
    tasNotice(ctx.tx, "Scatter is a deterministic editable glyph-scatter treatment, not a particle simulation.");
}
function tasSphere(ctx) {
    var o = ctx.o;
    var sphereReady = tasOptionalEffect(ctx, "ADBE Spherize", "Spherical distortion", function (name) {
        var bounds = tasBounds(ctx, 0);
        tasExpression(tasEffect(ctx, name).property("ADBE Spherize-0001"), 'var p=' + tasProgressExpression(ctx) + ';(1-p)*' + o.distance + '*effect(' + JSON.stringify(TAS_PREFIX + "Intensity") + ')(1)/100;', ctx);
        tasSetValue(tasEffect(ctx, name).property("ADBE Spherize-0002"), [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2]);
    });
    tasNotice(ctx.tx, sphereReady ? "Sphere uses native Spherize: 2D spherical distortion, not a lit 3D sphere." : "Spherize is unavailable. Using a native 2D glyph-twist fallback.");
    tasAnimator(ctx, "Typography twist", [["ADBE Text Rotation", o.angle], ["ADBE Text Position 3D", tasVector(o, o.distance)]], 'Math.sin(g*0.3+t*' + o.frequency + ')*h*100*I;');
    tasOpacity(ctx);
}
function tasInk(ctx) { tasAnimatedMask(ctx, true); tasNotice(ctx.tx, "Ink uses an asset-free organic alpha mask, not external luma footage or a watercolor simulation."); }
function tasAnimatedMask(ctx, organic) {
    var o = ctx.o;
    var b = tasBounds(ctx, o.softness + 4);
    var horizontal = o.direction === "Left" || o.direction === "Right" || o.direction === "Forward" || o.direction === "Reverse";
    var reverse = o.direction === "Right" || o.direction === "Bottom" || o.direction === "Reverse";
    var steps = organic ? Math.floor(o.density) : 2;
    function vertices(progress) {
        var points = [[0, 0], [0, 1]];
        var i;
        for (i = steps; i >= 0; i--) {
            var hash = Math.sin((i + o.seed * 17) * 127.1) * 43758.5453;
            hash -= Math.floor(hash);
            var x = Math.max(0.0001, Math.min(1, progress + (organic ? (hash - 0.5) * 0.25 * Math.sin(progress * Math.PI) * o.intensity / 100 * o.contrast : 0)));
            points.push([x, i / steps]);
        }
        for (i = 0; i < points.length; i++) {
            var u = reverse ? 1 - points[i][0] : points[i][0];
            var v = points[i][1];
            points[i] = horizontal ? [b.left + u * b.width, b.top + v * b.height] : [b.left + v * b.width, b.top + u * b.height];
        }
        return points;
    }
    var index = tasMask(ctx, organic ? "Organic ink edge" : "Directional wipe", vertices(0), organic ? o.softness / o.contrast : o.softness);
    var property = ctx.layer.property("ADBE Mask Parade").property(index).property("ADBE Mask Shape");
    var timings = tasTimingKeys(ctx.layer, o);
    var keys = [];
    var i;
    var k;
    for (i = 0; i < timings.length; i++) {
        var samples = i < timings.length - 1 && timings[i][1] !== timings[i + 1][1] ? 8 : 1;
        for (k = 0; k < samples; k++) {
            var f = k / samples;
            var p = samples > 1 ? (timings[i][1] + (timings[i + 1][1] - timings[i][1]) * f) / 100 : timings[i][1] / 100;
            var shape = new Shape(); shape.vertices = vertices(p); shape.closed = true;
            var zeros = []; var j;
            for (j = 0; j < shape.vertices.length; j++) { zeros.push([0, 0]); }
            shape.inTangents = zeros; shape.outTangents = zeros;
            keys.push([samples > 1 ? timings[i][0] + (timings[i + 1][0] - timings[i][0]) * f : timings[i][0], shape]);
        }
    }
    tasKeys(property, keys, o.easing);
    tasOpacity(ctx);
}
function tasAurora(ctx) {
    var o = ctx.o;
    var supported = tasOptionalEffect(ctx, "ADBE 4ColorGradient", "Aurora gradient", function (effect) {
        var b = tasBounds(ctx, 0);
        var colors = [o.colorA, o.colorB, o.colorC, o.colorD];
        var i;
        for (i = 0; i < 4; i++) {
            var pointKey = "ADBE 4ColorGradient-000" + (i * 2 + 1);
            var colorKey = "ADBE 4ColorGradient-000" + (i * 2 + 2);
            tasSetValue(tasEffect(ctx, effect).property(colorKey), tasColor(colors[i]));
            var x = b.left + (i % 2) * b.width;
            var y = b.top + (i < 2 ? 0 : b.height);
            var envelope = o.continuous || o.phase === "Loop" ? '1' : '(1-' + tasProgressExpression(ctx) + ')';
            tasExpression(tasEffect(ctx, effect).property(pointKey), 'var a=(time-' + o.start + ')*' + o.frequency * (o.direction === 'Reverse' || o.direction === 'Right' ? -1 : 1) + '*6.283+' + i * 1.57 + ';var e=(' + envelope + ')*effect(' + JSON.stringify(TAS_PREFIX + 'Intensity') + ')(1)/100;[' + x + '+Math.sin(a)*' + b.width * 0.25 + '*e,' + y + '+Math.cos(a)*' + b.height * 0.5 + '*e];', ctx);
        }
    });
    if (!supported) {
        tasAnimator(ctx, "Aurora base", [["ADBE Text Fill Color", tasColor(o.colorA)]], '100;', "Whole layer");
        var fallbackColors = [o.colorA, o.colorB, o.colorC, o.colorD];
        var colorIndex;
        for (colorIndex = 1; colorIndex < 4; colorIndex++) {
            var clock = o.continuous || o.phase === "Loop" ? "t" : "Math.min(Math.max(0,t)," + o.seconds + ")";
            var sign = o.direction === "Reverse" ? -1 : 1;
            tasAnimator(ctx, "Aurora color " + (colorIndex + 1), [["ADBE Text Fill Color", tasColor(fallbackColors[colorIndex])]],
                'var phase=((g/Math.max(1,n)+' + clock + '*' + o.frequency * sign + ')%1+1)%1*4;Math.max(0,1-Math.abs(phase-' + colorIndex + '))*100*Math.min(1,I);', "Characters");
        }
        tasNotice(ctx.tx, "4-Color Gradient is unavailable. Aurora uses a four-color per-character flow fallback.");
    }
    tasOpacity(ctx);
}
function tasEvaporate(ctx) {
    var o = ctx.o;
    var v = tasVector(o, o.distance);
    if (o.direction === "Outward" || o.direction === "Inward") {
        tasAnimator(ctx, "Radial evaporation", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], 'var a=hash(g+11)*6.283;var sign=' + (o.direction === "Inward" ? -1 : 1) + ';[Math.cos(a)*h*100*I*sign,Math.sin(a)*h*100*I*sign,0];');
    } else { tasAnimator(ctx, "Evaporation drift", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], 'var spread=(hash(g+13)-0.5)*0.8;[' + (v[0] / Math.max(1, o.distance)) + '*h*100*I+spread*h*100*I,' + (v[1] / Math.max(1, o.distance)) + '*h*100*I,0];'); }
    tasAnimator(ctx, "Evaporation blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100*I;');
    tasAnimator(ctx, "Evaporation turn", [["ADBE Text Rotation", o.angle]], '(hash(g+37)-0.5)*200*h*I;');
    tasOpacity(ctx);
}
function tasMarquee(ctx) {
    var o = ctx.o;
    var sourceText = tasSource(ctx.layer).value.text;
    if (/[\r\n]/.test(sourceText) || ctx.layer.parent || ctx.layer.threeDLayer) { throw new Error("Marquee requires a single-line, unparented 2D text layer."); }
    var transform = ctx.layer.property("ADBE Transform Group");
    var position = transform.property("ADBE Position");
    if (!o.sameLayerEdges && (position.dimensionsSeparated || (position.expression && !o.replace))) { throw new Error("Marquee needs unified Position without an existing expression, or explicit replacement permission."); }
    if (!o.sameLayerEdges && position.numKeys > 0 && !o.replace) { throw new Error("Marquee needs Position expression access. Duplicate and enable Replace touched expressions, or use unanimated text."); }
    if (!o.sameLayerEdges && Math.abs(transform.property("ADBE Rotate Z").value) > 0.001) { throw new Error("Marquee requires zero layer rotation for seamless tiling."); }
    var vertical = o.direction === "Top" || o.direction === "Bottom";
    var b = tasBounds(ctx, 0);
    var scale = transform.property("ADBE Scale").value;
    var tile = (vertical ? b.height * Math.abs(scale[1]) : b.width * Math.abs(scale[0])) / 100 + o.spacing;
    tile = Math.max(tile, 1);
    var span = vertical ? ctx.comp.height : ctx.comp.width;
    var count = o.seamless ? Math.max(Math.ceil(span / tile) + 3, Math.floor(o.repetitions)) : Math.floor(o.repetitions);
    if (count > 40) { throw new Error("Marquee would need more than 40 copies. Increase text size or spacing."); }
    var direction = o.direction === "Right" || o.direction === "Bottom" || o.direction === "Reverse" ? 1 : -1;
    // Card edge actions keep the conveyor motion and fade the strip at its edges.
    if (o.phase !== "Loop") { tasOpacity(ctx); }
    if (o.sameLayerEdges) {
        var separator = vertical ? "\r" : " ", copies = Math.min(40, count);
        tasTextExpression(ctx, 'var result="";for(var copy=0;copy<' + copies + ';copy++){result+=(copy?' + JSON.stringify(separator) + ':"")+s;}result;');
        var travelBody = 'var travel=Math.max(0,t)*' + o.speed * direction + ';var offset=' + (o.seamless ? '((travel%' + tile + ')+' + tile + ')%' + tile : 'travel') + ';';
        tasAnimator(ctx, "Conveyor travel", [["ADBE Text Position 3D", [1, 1, 0]]], travelBody + (vertical ? '[0,(offset-' + tile + ')*100,0];' : '[(offset-' + tile + ')*100,0,0];'), "Whole layer");
        tasNotice(ctx.tx, "The same-layer Marquee edge repeats editable Source Text instead of creating conveyor copies.");
        return;
    }
    var i;
    for (i = 0; i < count; i++) {
        var layer = i === 0 ? ctx.layer : ctx.layer.duplicate();
        if (i > 0) { ctx.tx.layers.push(layer); layer.name = TAS_PREFIX + "Marquee " + (i + 1); layer.comment += "\n" + TAS_MARKER + " auxiliary"; applyLabel(layer, "text"); }
        var travel = 'Math.max(0,time-' + o.start + ')*' + o.speed * direction;
        var offset = o.seamless ? '((' + travel + ')%' + tile + '+' + tile + ')%' + tile : travel;
        var expr = 'var offset=' + offset + ';var v=value;var axis=' + (vertical ? 1 : 0) + ';v[axis]=' + ((i - 1) * tile) + '+offset;v;';
        tasExpression(layer.property("ADBE Transform Group").property("ADBE Position"), expr, ctx);
    }
}

function tasHighlightMask(ctx) {
    var o = ctx.o;
    var b = tasBounds(ctx, o.softness + 4);
    var vertical = o.direction === "Top" || o.direction === "Bottom";
    var reverse = o.direction === "Right" || o.direction === "Bottom" || o.direction === "Reverse";
    var timings = tasTimingKeys(ctx.layer, o);
    var index = tasMask(ctx, "Moving light band", tasRect(b), o.softness);
    var mask = ctx.layer.property("ADBE Mask Parade").property(index);
    mask.maskMode = MaskMode.INTERSECT;
    var keys = [];
    var i;
    for (i = 0; i < timings.length; i++) {
        var p = timings[i][1] / 100;
        if (reverse) { p = 1 - p; }
        var region = vertical ? {left: b.left, top: b.top - o.beamWidth + p * (b.height + o.beamWidth), width: b.width, height: o.beamWidth} :
            {left: b.left - o.beamWidth + p * (b.width + o.beamWidth), top: b.top, width: o.beamWidth, height: b.height};
        var shape = new Shape(); shape.vertices = tasRect(region); shape.closed = true;
        shape.inTangents = [[0,0],[0,0],[0,0],[0,0]]; shape.outTangents = [[0,0],[0,0],[0,0],[0,0]];
        keys.push([timings[i][0], shape]);
    }
    tasKeys(mask.property("ADBE Mask Shape"), keys, o.easing);
}
