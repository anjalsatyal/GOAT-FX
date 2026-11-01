// Some AE hosts under-report single-glyph measurements. Keep a readable em floor.
function bcPreviewAdvance(graphics, character, font, size) {
    var em = /[MW@#%&]/.test(character) ? 1 : /[ilIjtfr.,:;!|\x27` ]/.test(character) ? 0.38 : /[A-Z0-9]/.test(character) ? 0.78 : /[a-z]/.test(character) ? 0.68 : 1;
    var minimum = size * em, advance = 0;
    try {
        var measured = graphics.measureString(character, font);
        advance = Number(measured.width !== undefined ? measured.width : measured[0]);
    } catch (error) { /* Font-relative spacing is also used when measurement fails. */ }
    return isFinite(advance) ? Math.max(minimum, advance) : minimum;
}
// Illustrative ScriptUI playback. Exact AE output remains available via Preview.
function buildLivePreview(parent) {
    var box = parent.add("panel", undefined, "Animation preview");
    box.orientation = "column"; box.alignChildren = ["fill", "top"]; box.margins = 8; box.spacing = 4;
    var canvas = box.add("panel"); canvas.preferredSize = [260, 125]; canvas.minimumSize = [180, 90];
    canvas.helpTip = "Animated approximation. Font shaping, masks, glow, blur, 3D and selected-layer formatting require the exact AE Preview.";

    var caption = box.add("statictext", undefined, "BokaChoda", {truncate: "end"});
    var transport = box.add("group"); transport.spacing = 4;
    var play = button("Play", function () { start(false); });
    button("Pause", stop); button("Replay", function () { start(true); });
    var timeline = box.add("slider", undefined, 100, 0, 100); timeline.helpTip = "Scrub the illustrative animation; pauses playback.";
    timeline.onChanging = function () { stop(); progress = timeline.value / 100; repaint(); };
    var sample = box.add("edittext", undefined, "BokaChoda", {multiline: true, wantReturn: true});
    sample.preferredSize.height = 38; sample.helpTip = "Preview sample only; does not replace the Studio text or selected layers. Up to 240 characters shown.";
    sample.onChanging = function () { repaint(); };
    var reset = transport.add("button", undefined, "Reset Preview"); reset.helpTip = "Restore BokaChoda and show the resting frame.";
    reset.preferredSize = [90, 24]; reset.maximumSize = [90, 24];
    reset.onClick = function () { stop(); sample.text = "BokaChoda"; progress = 1; repaint(); };
    var frameListener = null;
    var source = null, basic = null, progress = 1, task = null, playing = false, started = 0, looping = true;
    var global = $.global || $, registry = global.BokaChodaPreview;
    if (registry && registry.dispose) { registry.dispose(); }
    registry = {tick: tick, dispose: stop}; global.BokaChodaPreview = registry;
    function button(label, fn) { var b = transport.add("button", undefined, label); b.preferredSize = [54, 24]; b.maximumSize = [54, 24]; b.helpTip = label + " illustrative playback (no project changes)."; b.onClick = fn; return b; }
    function config() {
        var o = source ? source() : tasDefaults();
        if (basic) { o.preset = basic.id; o.duration = basic.duration(); o.units = "Seconds"; o.direction = basic.direction(); o.phase = "Entrance"; o.mode = "Whole layer"; }
        var defaults = tasDefaults(), key;
        for (key in defaults) { if (defaults.hasOwnProperty(key) && typeof defaults[key] === "number") { o[key] = isFinite(Number(o[key])) ? Number(o[key]) : defaults[key]; } }
        o.sections = Math.max(1, o.sections); return o;
    }
    function seconds(o) { var fps = 30; try { var c = tasActiveComp(); if (c) { fps = c.frameRate; } } catch (e) {} return Math.max(0.05, Math.min(60, Number(o.duration) / (o.units === "Frames" ? fps : 1) || 0.8)); }
    function stop() { playing = false; if (task !== null) { try { app.cancelTask(task); } catch (e) {} task = null; } }
    function start(replay) {
        stop(); if (replay || progress >= 1) { progress = 0; }
        if (!app.scheduleTask) { caption.text = "Playback unavailable; scrub below or use AE Preview."; return; }
        playing = true; started = new Date().getTime() - progress * seconds(config()) * 1000; tick();
    }
    function tick() {
        task = null;
        if (!playing || !box.visible) { stop(); return; }
        try {
            var elapsed = new Date().getTime() - started, duration = seconds(config()) * 1000;
            if (looping && elapsed >= duration + 450) { started = new Date().getTime(); elapsed = 0; }
            progress = Math.min(1, elapsed / duration); repaint();
            if (looping || progress < 1) { task = app.scheduleTask("$.global.BokaChodaPreview.tick()", 50, false); } else { stop(); }
        } catch (e) { stop(); caption.text = "Playback stopped. Use AE Preview for this host."; }
    }
    function repaint() { timeline.value = progress * 100; canvas.visible = false; canvas.visible = true; if (frameListener) { frameListener(progress); } }
    canvas.onDraw = function () {
        var o = config();
        caption.text = (basic ? basic.label : tasFindPreset(o.preset).name) + " · " + Math.round(progress * 100) + "% · approximate";
        bcPaintPreview(canvas, o, progress, sample.text, seconds(o));
    };
    return {box: box, onFrame: function (fn) { frameListener = fn; }, bind: function (fn) { source = fn; repaint(); }, studio: function (autoplay) { basic = null; var resume = playing; stop(); progress = 1; repaint(); if (autoplay || resume) { start(true); } },
        basic: function (id, label, duration, direction) { basic = {id: id, label: label, duration: duration, direction: direction}; stop(); progress = 0.5; repaint(); },
        show: function (visible) { box.visible = visible; box.minimumSize.height = 0; box.maximumSize.height = visible ? 10000 : 0; box.preferredSize.height = visible ? -1 : 0; if (!visible) { stop(); } },
        resize: function (width, height) { canvas.preferredSize.height = height < 650 ? 72 : Math.min(160, Math.round(width * 0.28)); canvas.minimumSize.height = 60; sample.visible = height >= 560; sample.maximumSize.height = height < 560 ? 0 : 38; sample.preferredSize.height = height < 560 ? 0 : height < 650 ? 24 : 38; },
        play: function () { start(true); }, stop: stop, dispose: stop};
}

// Shared drawing path for the main study and gallery thumbnails.
// These sketches mirror native timing and transforms; AE Preview remains the exact render.
function bcPreviewProgress(o, progress) {
    var p = Math.max(0, Math.min(1, progress));
    if (o.phase === "Loop") { return 1; }
    if (o.phase === "Entrance + Exit") { return progress < 0.5 ? progress * 2 : (1 - progress) * 2; }
    return o.phase === "Exit" || o.preset === "fadeOut" ? 1 - p : p;
}
function bcPreviewEase(p, easing) { return easing === "Linear" ? p : easing === "Snappy" ? 1 - Math.pow(1 - p, 3) : p * p * (3 - 2 * p); }
function bcPaintPreview(canvas, o, progress, sampleText, duration) {
    function rgb(hex) { return /^[0-9a-f]{6}$/i.test(String(hex)) ? colorToRGB(parseInt(hex, 16)) : [1, 1, 1]; }
    function hash(k) { var v = Math.sin(k * 127.1 + Number(o.seed) * 311.7) * 43758.5453; return v - Math.floor(v); }
    function fontAt(size, paired) { try { return ScriptUI.newFont(paired ? "Cormorant Garamond" : (o.fontPair ? "Poppins" : (o.font || "Arial")), paired ? "ITALIC" : (o.bold ? "BOLD" : "REGULAR"), size); } catch (error) { return g.font; } }
    function glyph(ch, color, alpha, x, y, font, style) {
        // Browser canvases support real alpha on the studio's colored backdrops.
        var rgba = g.alphaPens ? [color[0], color[1], color[2], alpha] : [color[0] * alpha, color[1] * alpha, color[2] * alpha, 1];
        var pen = g.newPen(g.PenType.SOLID_COLOR, rgba, 1);
        if (g.drawGlyph) { g.drawGlyph(ch, pen, x, y, font, style); }
        else { g.drawString(ch, pen, x, y, font); }
    }
    var g = canvas.graphics, w = canvas.size.width, h = canvas.size.height;
    g.newPath(); g.rectPath(0, 0, w, h); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0, 0, 0, 1]));
    if (!g.drawString) { return; }
    var text = String(sampleText).substr(0, 240).replace(/\r\n?/g, "\n"), lines = text.split("\n");
    var id = o.preset, p = bcPreviewProgress(o, progress), t = progress * duration;
    var size = Math.max(5, Math.min(90, Number(o.fontSize) * 0.42 || 34)), font = fontAt(size, false), pairFont = fontAt(size * 1.08, true);
    var tracking = o.fontPair ? 0 : Number(o.tracking) * size / 1000 || 0;
    var widths = [], maxWidth = 1, row, j;
    for (row = 0; row < lines.length; row++) {
        var measured = 0;
        for (j = 0; j < lines[row].length; j++) { measured += bcPreviewAdvance(g, lines[row].charAt(j), o.fontPair && j >= 4 ? pairFont : font, size) + tracking; }
        widths.push(measured); maxWidth = Math.max(maxWidth, measured);
    }
    var fit = Math.min(1, Math.max(1, w - 28) / maxWidth, Math.max(1, h - 20) / (size * 1.25 * lines.length));
    size *= fit; tracking *= fit; font = fontAt(size, false); pairFont = fontAt(size * 1.08, true); g.font = font;
    var leading = Number(o.leading) > 0 ? Number(o.leading) * 0.42 * fit : size * 1.25;
    var top = (h - lines.length * leading) / 2, fill = rgb(o.fill), index = 0, word = -1, inWord = false, paragraph = 0, previousBlank = false;
    var total = Math.max(1, text.replace(/\n/g, "").length), words = text.match(/\S+/g), paragraphs = text.split(/\n\s*\n/).length;
    var count = o.mode === "Whole layer" ? 1 : o.mode === "Words" ? Math.max(1, words ? words.length : 0) : o.mode === "Lines" ? lines.length : o.mode === "Paragraphs" ? paragraphs : total;
    // A visual word boundary demonstrates word motion without adding a space.
    var joinedWords = o.previewWordBreak === 4 && text === "BokaChoda" && o.mode === "Words";
    if (joinedWords) { count = 2; }
    var direction = String(o.direction).toLowerCase(), reverse = id !== "wordFocus" && id !== "letterFocus" && /^(reverse|right|bottom)$/.test(direction);
    var distance = Number(o.distance) * 0.42 * fit, intensity = Number(o.intensity) / 100, frequency = Number(o.frequency);
    var clip = {x: 10, y: top - 2, width: w - 20, height: lines.length * leading + 4};
    for (row = 0; row < lines.length; row++) {
        var line = lines[row], width = widths[row] * fit;
        var blank = !/\S/.test(line); if (!blank && previousBlank) { paragraph++; } previousBlank = blank;
        var x = o.alignment === "Left" ? 14 : o.alignment === "Right" ? w - width - 14 : (w - width) / 2, y = top + row * leading;
        inWord = false;
        for (j = 0; j < line.length; j++, index++) {
            var ch = line.charAt(j), space = /\s/.test(ch); if (!space && !inWord) { word++; } inWord = !space;
            var group = o.mode === "Whole layer" ? 0 : o.mode === "Words" ? Math.max(0, word) : o.mode === "Lines" ? row : o.mode === "Paragraphs" ? paragraph : index;
            if (joinedWords) { group = index < 4 ? 0 : 1; }
            var order = reverse ? count - group - 1 : group;
            var spread = Math.min(0.8, Number(o.stagger) / duration * Math.max(0, count - 1));
            if (id === "wordFocus" || id === "letterFocus") { spread = Math.max(spread, (count - 1) / (count + 0.6)); }
            var delay = count > 1 ? order / (count - 1) * spread : 0;
            var u = bcPreviewEase(Math.max(0, Math.min(1, (p - delay) / (1 - spread))), o.easing), q = 1 - u;
            var alpha = u, dx = 0, dy = 0, scale = 1, rotation = 0, scaleX = 1, scaleY = 1, blur = 0, glow = 0, color = fill, clipping = null;
            var env = o.continuous || o.phase === "Loop" ? p : q;
            var tick = Math.floor(t * frequency), phase = hash(group + 1) * Math.PI * 2;
            var vx = direction === "left" ? -1 : direction === "right" ? 1 : 0;
            var vy = direction === "bottom" ? 1 : -1;
            if (id === "wordCurrent") {
                // Sketch of the native ramp; AE renders its exact Ease High/Low curve.
                var ramp = Math.max(0, Math.min(1, (group + 0.5) / count - (2 * p - 1)));
                ramp = ramp * ramp * (3 - 2 * ramp);
                alpha = 1 - ramp; dy = distance * ramp;
            } else if (id === "typewriter") {
                var typed = bcPreviewEase(p, o.easing) * count - order;
                alpha = o.mode === "Paragraphs" ? (o.softReveal ? u : u >= 1 ? 1 : 0) : o.softReveal ? Math.max(0, Math.min(1, typed)) : typed >= 1 ? 1 : 0;
            } else if (id === "decoder" || id === "slot") {
                var threshold = (order + 1) / count * Math.min(1, intensity);
                var resolved = p >= 1 || u >= threshold || space || intensity <= 0;
                if (!resolved) { var alphabet = id === "slot" ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : String(o.alphabet); ch = alphabet.charAt(id === "slot" ? (tick + order * 3) % alphabet.length : Math.floor(hash(index + tick * 997) * alphabet.length)); }
                if (id === "slot") { dy = (((t * frequency + order * 0.17) % 1) - 0.5) * 2 * q * distance * (direction === "bottom" ? -1 : 1); clipping = clip; }
                else { alpha = u <= 0 ? 0 : 1; }
            } else if (id === "wordFocus" || id === "letterFocus") {
                dy = vy * distance * q * intensity;
                blur = Number(o.blur) * q * intensity * 0.42 * fit;
                if (o.highlight && group === count - 1) { color = rgb(o.colorA); }
            } else if (id === "tracking") {
                dx = (j - line.length / 2) * (Number(o.trackingTo) + (Number(o.trackingFrom) - Number(o.trackingTo)) * q * intensity) * size / 1000;
                if (vx) { dx += vx * distance * q; } else { dy = vy * distance * q; }
            } else if (id === "mask") {
                dx = vx * distance * q; dy = vx ? 0 : vy * distance * q; clipping = clip; blur = Number(o.blur) * q * 0.42;
            } else if (id === "split") {
                var sign = Math.floor(group / count * Math.floor(o.sections)) % 2 ? -1 : 1;
                dx = vx * distance * q * sign; dy = vx ? 0 : vy * distance * q * sign;
            } else if (id === "bounce" || id === "pop") {
                if (id === "pop") { scale = u < 0.65 ? u / 0.65 * 1.15 : 1.15 - (u - 0.65) / 0.35 * 0.15; }
                else { var z = u - 1, s = Number(o.overshoot) / 10; var spring = -((s + 1) * z * z * z + s * z * z) + Number(o.overshoot) / 100 * Math.sin(u * Math.PI * 4) * Math.exp(-u * Number(o.damping)) * Math.sin(u * Math.PI); scale = u <= 0 ? 0 : u >= 1 ? 1 : 1 - spring * intensity; dx = vx * distance * spring * 0.25; dy = vx ? 0 : vy * distance * spring * 0.25; alpha = Math.min(1, u * 4); }
            } else if (id === "cascade") {
                var angle = Number(o.angle) * q * intensity;
                if (o.axis === "Z") { rotation = angle; } else if (o.axis === "X") { scaleY = Math.cos(angle * Math.PI / 180); } else { scaleX = Math.cos(angle * Math.PI / 180); }
            } else if (id === "wiggle") {
                var clock = o.stepped ? Math.floor(t * frequency) / frequency : t;
                dx = Math.sin(clock * frequency * Math.PI * 2 + phase) * distance * env;
                dy = Math.cos(clock * frequency * 0.83 * Math.PI * 2 + phase) * distance * env;
                var wobble = Math.sin(clock * frequency * 4 + phase) * env; rotation = wobble * Number(o.angle); scale = 1 + 0.03 * wobble;
            } else if (id === "ransom") {
                dx = (hash(group + 1) - 0.5) * 2 * distance * q; dy = (hash(group + 97) - 0.5) * 2 * distance * q;
                rotation = (hash(group + 43) - 0.5) * 2 * Number(o.angle) * q; scale = 1 + (hash(group + 7) - 0.3) * 0.6 * q;
            } else if (id === "glitch") {
                var gate = hash(tick + 1) > 0.35 ? 1 : 0;
                dx = (hash(tick * 17 + group) - 0.5) * 2 * distance * env * gate; dy = (hash(tick * 31 + group) - 0.5) * 0.4 * distance * env * gate;
                alpha = Math.max(0, 1 - Math.min(1, q + (hash(tick + group) > 0.8 ? 0.3 * env : 0)));
            } else if (id === "wave") {
                var wave = Math.sin(order * 0.65 - t * frequency * (reverse ? -1 : 1) * Math.PI * 2);
                dx = vx * wave * distance * env; dy = vx ? 0 : vy * wave * distance * env;
                rotation = Math.cos(order * 0.65 - t * frequency * (reverse ? -1 : 1) * Math.PI * 2) * env * 12;
            } else if (id === "neon") {
                color = rgb(o.colorA); alpha = 1 - Math.max(q, q > 0.02 ? (hash(tick) > q ? 0 : 0.85) : o.continuous && hash(tick) > 0.97 ? 0.18 : 0); glow = Number(o.glow) * p * 8;
            } else if (id === "wipe" || id === "ink") {
                var fraction = vx || /^(forward|reverse)$/.test(direction) ? (x - 10) / Math.max(1, w - 20) : row / Math.max(1, lines.length);
                if (reverse) { fraction = 1 - fraction; }
                if (id === "ink") { fraction += (hash(row + 1) - 0.5) * 0.25 * Math.sin(p * Math.PI) * Number(o.contrast); }
                if (o.grid && id === "wipe") { var cols = Math.ceil(Math.sqrt(o.density)), rows = Math.ceil(o.density / cols); var cell = Math.min(Math.floor(o.density) - 1, Math.floor(row / lines.length * rows) * cols + Math.min(cols - 1, Math.floor((x - 10) / Math.max(1, w - 20) * cols))); fraction = (reverse ? Math.floor(o.density) - 1 - cell : cell) / o.density; }
                alpha = p >= 1 ? 1 : p <= 0 ? 0 : fraction < p ? u : 0;
                if (o.highlight && Math.abs(fraction - p) < Number(o.beamWidth) / Math.max(1, maxWidth) && id === "wipe") { glow = 8 * Math.sin(p * Math.PI); }
            } else if (id === "scatter" || id === "evaporate") {
                var radial = direction === "outward" || direction === "inward", radialSign = direction === "inward" ? -1 : 1;
                var a = hash(group + (id === "scatter" ? 1 : 11)) * Math.PI * 2;
                if (id === "scatter") { var radius = 0.3 + hash(group + 73) * 0.7; dx = (Math.cos(a) * radius * radialSign + (radial ? 0 : vx * 0.3)) * distance * q; dy = (Math.sin(a) * radius * radialSign + (radial ? 0 : vy * 0.3)) * distance * q; scale = 0.1 + 0.9 * u; }
                else { dx = (radial ? Math.cos(a) * radialSign : vx + (hash(group + 13) - 0.5) * 0.8) * distance * q; dy = (radial ? Math.sin(a) * radialSign : vx ? 0 : vy) * distance * q; }
                rotation = (hash(group + (id === "scatter" ? 91 : 37)) - 0.5) * 2 * Number(o.angle) * q; blur = Number(o.blur) * q * 0.42;
            } else if (id === "sphere") {
                var twist = Math.sin(order * 0.3 + t * frequency) * q; rotation = twist * Number(o.angle); dx = vx * distance * twist; dy = vx ? 0 : vy * distance * twist; scale = 1 + Math.sin(j / Math.max(1, line.length - 1) * Math.PI) * q * 0.3;
            } else if (id === "aurora") {
                var palette = [o.colorA, o.colorB, o.colorC, o.colorD], colorTime = o.continuous || o.phase === "Loop" ? t : Math.min(t, duration);
                var colorPhase = ((index / Math.max(1, total) + colorTime * frequency * (reverse ? -1 : 1)) % 1 + 1) % 1 * 4, c1 = Math.floor(colorPhase), mix = colorPhase - c1, ca = rgb(palette[c1]), cb = rgb(palette[(c1 + 1) % 4]);
                color = [ca[0] + (cb[0] - ca[0]) * mix, ca[1] + (cb[1] - ca[1]) * mix, ca[2] + (cb[2] - ca[2]) * mix];
            } else if (id === "slide") { alpha = 1; dx = vx * w * q; dy = vx ? 0 : vy * h * q; }
            if (id === "marquee") { alpha = 1; }
            dx *= intensity; dy *= intensity; rotation *= intensity;
            alpha = Math.max(0, Math.min(1, alpha));
            var glyphFont = o.fontPair && j >= 4 ? pairFont : font;
            if (Math.abs(scale - 1) > 0.001) { glyphFont = fontAt(Math.max(0.01, size * Math.abs(scale)), o.fontPair && j >= 4); }
            var style = {rotation: rotation, scaleX: scaleX, scaleY: scaleY, blur: blur, glow: glow, clip: clipping, outline: !!o.outline, stroke: rgb(o.stroke), strokeWidth: Number(o.strokeWidth) * 0.42};
            if (id === "glitch" && o.rgb) { var echoAlpha = alpha * (o.continuous || o.phase === "Loop" ? 1 : q); glyph(ch, [1, 0.05, 0.12], echoAlpha, x + dx - distance * 0.4 * env, y + dy, glyphFont, style); glyph(ch, [0.05, 0.9, 1], echoAlpha, x + dx + distance * 0.4 * env, y + dy, glyphFont, style); }
            if (id === "marquee") {
                var vertical = direction === "top" || direction === "bottom", tile = (vertical ? lines.length * leading : width) + Number(o.spacing) * 0.42, span = vertical ? h : w;
                var travel = t * Number(o.speed) * 0.42 * (direction === "right" || direction === "bottom" ? 1 : -1), offset = o.seamless ? ((travel % tile) + tile) % tile : travel;
                var copies = o.seamless ? Math.ceil(span / Math.max(1, tile)) + 3 : Math.floor(o.repetitions), copyIndex;
                for (copyIndex = -1; copyIndex < copies - 1; copyIndex++) { glyph(ch, color, alpha, vertical ? x : x + copyIndex * tile + offset, vertical ? y + copyIndex * tile + offset : y, glyphFont, style); }
            } else { glyph(ch, color, alpha, x + dx, y + dy, glyphFont, style); }
            x += bcPreviewAdvance(g, line.charAt(j), o.fontPair && j >= 4 ? pairFont : font, size) + tracking;
        }
    }
}
