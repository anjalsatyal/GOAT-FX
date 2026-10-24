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

// Shared drawing path for the main study and the gallery text thumbnails.
function bcPaintPreview(canvas, o, progress, sampleText, duration) {
    function rgb(hex) { return /^[0-9a-f]{6}$/i.test(String(hex)) ? colorToRGB(parseInt(hex, 16)) : [1, 1, 1]; }
        var g = canvas.graphics, w = canvas.size.width, h = canvas.size.height;
        g.newPath(); g.rectPath(0, 0, w, h); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0, 0, 0, 1]));
        if (!g.drawString) { return; }
        var id = o.preset, p = progress, t = p * duration;
        var basic = /^(fadeIn|fadeOut|slide|pop)$/.test(id);
        if (o.phase === "Exit" || id === "fadeOut") { p = 1 - p; }
        if (o.phase === "Entrance + Exit") { p = progress < 0.5 ? progress * 2 : (1 - progress) * 2; }
        var lines = sampleText.substr(0, 240).replace(/\r\n?/g, "\n").split("\n"), size = Math.max(5, Math.min(90, Number(o.fontSize) * 0.42 || 34));
        var font; try { font = ScriptUI.newFont(o.font || g.font.name, o.bold ? "BOLD" : "REGULAR", size); } catch (fontError) { font = g.font; }
        g.font = font;
        var tracking = Number(o.tracking) * size / 1000 || 0, leading = Number(o.leading) * 0.42 || size * 1.25;
        var fill = rgb(o.fill), stroke = rgb(o.stroke), index = 0, total = Math.max(1, sampleText.length), row, j;
        var direction = String(o.direction).toLowerCase(), reverse = /reverse|right|bottom/.test(direction), distance = (Number(o.distance) || 70) * 0.42;
        for (row = 0; row < lines.length; row++) {
            var line = lines[row], widths = [], width = 0;
            for (j = 0; j < line.length; j++) { widths[j] = bcPreviewAdvance(g, line.charAt(j), font, size) + tracking; width += widths[j]; }
            var x = o.alignment === "Left" ? 18 : o.alignment === "Right" ? w - width - 18 : (w - width) / 2;
            var y = (h - lines.length * leading) / 2 + row * leading;
            for (j = 0; j < line.length; j++, index++) {
                var order = reverse ? total - index - 1 : index;
                if (o.mode === "Whole layer") { order = 0; }
                else if (o.mode === "Lines" || o.mode === "Paragraphs") { order = row; }
                else if (o.mode === "Words") { order = sampleText.substr(0, index).split(/\s+/).length - 1; }
                var delay = Math.min(0.8, Math.max(0, Number(o.stagger) * (total - 1) / duration || 0));
                var u = Math.max(0, Math.min(1, (p - delay * order / total) / (1 - delay)));
                if (o.easing !== "Linear") { u = u * u * (3 - 2 * u); }
                var q = 1 - u, dx = 0, dy = 0, scale = 1, alpha = u, ch = line.charAt(j), color = fill;
                var random = Math.sin((index + 1) * 12.9898 + Number(o.seed)) * 43758.5453; random -= Math.floor(random);
                var wave = Math.sin(t * (Number(o.frequency) || 1) * Math.PI * 2 + index * 0.7);
                if (id === "typewriter") { alpha = o.softReveal ? u : u > 0.4 ? 1 : 0; }
                else if (id === "decoder" || id === "slot") { if (u < 1) { var alphabet = String(o.alphabet || "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"); ch = alphabet.charAt(Math.floor(random * 100 + t * (Number(o.frequency) || 12)) % alphabet.length); } if (id === "slot") { dy = q * distance * Math.sin(u * 12); } }
                else if (id === "tracking") { dx = (j - line.length / 2) * (Number(o.trackingFrom) * q + Number(o.trackingTo) * u) * size / 1000; dy = q * distance; }
                else if (id === "mask") { dy = q * distance; alpha = u > 0.15 ? 1 : 0; }
                else if (id === "split") { dx = (Math.floor(index / Math.max(1, total / Number(o.sections))) % 2 ? 1 : -1) * q * distance; }
                else if (id === "bounce" || id === "pop") { scale = id === "pop" ? (u < 0.65 ? u / 0.65 * 1.15 : 1.15 - (u - 0.65) / 0.35 * 0.15) : u + Math.sin(u * Math.PI) * Number(o.overshoot) / 100 * Math.exp(-q * Number(o.damping) * 0.1); }
                else if (id === "cascade") { dy = q * distance; scale = Math.max(0.05, Math.abs(Math.cos(q * Math.PI / 2))); }
                else if (id === "wiggle" || id === "ransom") { dx = (random - 0.5) * distance * (o.continuous ? 1 : q); dy = id === "wiggle" ? wave * distance * (o.continuous ? 1 : q) : (random - 0.5) * distance * q; }
                else if (id === "glitch") { dx = Math.sin(Math.floor(t * Number(o.frequency)) + index) * distance * (o.continuous ? 1 : q); alpha *= 0.7 + random * 0.3; }
                else if (id === "wave") { dy = wave * distance * (o.continuous || o.phase === "Loop" ? 1 : q); }
                else if (id === "neon") { color = rgb(o.colorA); alpha *= 0.55 + Math.abs(wave) * 0.45; }
                else if (id === "wipe") { alpha = (reverse ? 1 - index / total : index / total) < p ? 1 : 0; if (o.grid) { alpha = random < p ? 1 : 0; } }
                else if (id === "scatter" || id === "evaporate") { dx = Math.cos(random * 6.28) * distance * q; dy = Math.sin(random * 6.28) * distance * q; }
                else if (id === "sphere") { dy = Math.sin(j / Math.max(1, line.length - 1) * Math.PI) * distance * q; scale = 1 + wave * q * 0.3; }
                else if (id === "ink") { alpha = random < p ? 1 : 0; }
                else if (id === "aurora") { var palette = [o.colorA, o.colorB, o.colorC, o.colorD]; color = rgb(palette[Math.floor(index / 3 + t * Number(o.frequency)) % 4]); }
                else if (id === "marquee") { dx = ((t * Number(o.speed) * 0.42) % (w + width)) * (direction === "right" ? 1 : -1); alpha = 1; }
                else if (id === "slide") { alpha = 1; if (/top|bottom/.test(direction)) { dy = q * h * (direction === "top" ? -1 : 1); } else { dx = q * w * (direction === "left" ? -1 : 1); } }
                if (!basic && /^(mask|tracking|cascade|slot)$/.test(id)) {
                    if (direction === "bottom") { dy = -dy; }
                    if (direction === "left" || direction === "right") { dx += dy * (direction === "left" ? -1 : 1); dy = 0; }
                }
                dx *= Number(o.intensity) / 100; dy *= Number(o.intensity) / 100;
                var glyphFont = font;
                if (scale !== 1) { try { glyphFont = ScriptUI.newFont(o.font || g.font.name, o.bold ? "BOLD" : "REGULAR", Math.max(1, size * scale)); } catch (scaleError) {} }
                var pen = g.newPen(g.PenType.SOLID_COLOR, [color[0] * alpha, color[1] * alpha, color[2] * alpha, 1], 1);
                if (Number(o.strokeWidth) > 0 || o.outline) {
                    var outline = g.newPen(g.PenType.SOLID_COLOR, [stroke[0] * alpha, stroke[1] * alpha, stroke[2] * alpha, 1], 1), radius = Math.min(4, Math.max(1, Number(o.strokeWidth) * 0.42));
                    g.drawString(ch, outline, x + dx - radius, y + dy, glyphFont); g.drawString(ch, outline, x + dx + radius, y + dy, glyphFont);
                    g.drawString(ch, outline, x + dx, y + dy - radius, glyphFont); g.drawString(ch, outline, x + dx, y + dy + radius, glyphFont);
                }
                g.drawString(ch, pen, x + dx, y + dy, glyphFont); x += widths[j];
            }
        }
}
