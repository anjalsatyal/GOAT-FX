/* Canvas adapter for the existing illustrative renderer; no AE project mutations. */
window.colorToRGB = function (n) { return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
window.ScriptUI = {newFont: function (name, style, size) { return {name: name || 'sans-serif', style: style, size: size}; }};
(function () {
  'use strict';
  function cssFont(font) { return (font.style === 'BOLD' ? '700 ' : '400 ') + (font.size || 24) + 'px "' + String(font.name || 'sans-serif').replace(/["\\]/g, '') + '", sans-serif'; }
  function color(rgba) { return 'rgba(' + rgba.slice(0, 3).map(function (x) { return Math.round(Math.max(0, Math.min(1, x)) * 255); }).join(',') + ',' + (rgba[3] === undefined ? 1 : rgba[3]) + ')'; }
  function draw(canvas, options, progress, sample, seconds) {
    var rect = canvas.getBoundingClientRect(); if (!rect.width || !rect.height) { return; }
    var ratio = window.devicePixelRatio || 1, w = Math.round(rect.width * ratio), h = Math.round(rect.height * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.textBaseline = 'top';
    var graphics = {font: {name: 'sans-serif', size: 24}, BrushType: {SOLID_COLOR: 0}, PenType: {SOLID_COLOR: 0},
      newPath: function () { ctx.beginPath(); }, rectPath: function (x, y, width, height) { ctx.rect(x, y, width, height); },
      newBrush: function (_, c) { return color(c); }, fillPath: function (brush) { ctx.fillStyle = brush; ctx.fill(); },
      newPen: function (_, c) { return color(c); },
      measureString: function (text, font) { ctx.font = cssFont(font); return {width: ctx.measureText(text).width}; },
      drawString: function (text, pen, x, y, font) { ctx.font = cssFont(font); ctx.fillStyle = pen; ctx.fillText(text, x, y); },
      drawGlyph: function (text, pen, x, y, font, style) {
        ctx.save();
        if (style.clip) { ctx.beginPath(); ctx.rect(style.clip.x, style.clip.y, style.clip.width, style.clip.height); ctx.clip(); }
        ctx.font = cssFont(font); ctx.fillStyle = pen;
        ctx.translate(x, y); ctx.rotate(style.rotation * Math.PI / 180); ctx.scale(style.scaleX, style.scaleY);
        if (style.blur > 0) { ctx.filter = 'blur(' + Math.min(30, style.blur) + 'px)'; }
        if (style.glow > 0) { ctx.shadowColor = pen; ctx.shadowBlur = style.glow; }
        if (style.outline || style.strokeWidth > 0) { ctx.strokeStyle = style.outline ? pen : color(style.stroke); ctx.lineWidth = Math.max(1, style.strokeWidth); ctx.strokeText(text, 0, 0); }
        if (!style.outline) { ctx.fillText(text, 0, 0); }
        ctx.restore();
      }};
    bcPaintPreview({graphics: graphics, size: {width: rect.width, height: rect.height}}, options, progress, sample, seconds);
  }
  var playing = false, start = 0, elapsed = 0, frame = null, read = null;
  function seconds(o, fps) { return Math.max(0.05, Math.min(60, Number(o.duration) / (o.units === 'Frames' ? fps || 30 : 1) || 0.8)); }
  function progress(ms, duration) { return Math.min(1, (ms % (duration * 1000 + 450)) / (duration * 1000)); }
  function paint(now) {
    frame = null; if (!read) { return; }
    var state = read(), o = state.options, duration = seconds(o, state.fps);
    if (playing) { elapsed = now - start; }
    var p = state.scrub === null ? (playing ? progress(elapsed, duration) : state.progress) : state.scrub;
    if (state.main && !state.main.closest('[hidden]')) { draw(state.main, o, p, state.sample, duration); }
    if (state.timeline) { state.timeline.value = Math.round(p * 100); }
    document.querySelectorAll('.preset-preview canvas[data-id]').forEach(function (canvas) {
      var rect = canvas.getBoundingClientRect(); if (rect.bottom < 0 || rect.top > window.innerHeight) { return; }
      var cardOptions = state.cardOptions(canvas.dataset.id); cardOptions.fontSize = 30;
      cardOptions.distance = Math.min(70, Number(cardOptions.distance) || 0);
      var d = seconds(cardOptions, state.fps);
      draw(canvas, cardOptions, playing ? progress(elapsed, d) : p, 'BokaChoda', d);
    });
    if (playing && !document.hidden) { frame = requestAnimationFrame(paint); }
  }
  function stop() { playing = false; if (frame !== null) { cancelAnimationFrame(frame); frame = null; } }
  window.BokaPreview = {
    bind: function (fn) { read = fn; },
    play: function () { stop(); elapsed = 0; start = performance.now(); playing = true; paint(start); },
    pause: function () { stop(); },
    refresh: function () { if (frame === null) { paint(performance.now()); } },
    playing: function () { return playing; }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } });
  window.addEventListener('beforeunload', stop);
  window.addEventListener('resize', function () { if (frame === null) { paint(performance.now()); } });
}());
