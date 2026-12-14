/* Canvas adapter for the existing illustrative renderer; no AE project mutations. */
window.colorToRGB = function (n) { return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
window.ScriptUI = {newFont: function (name, style, size) { return {name: name || 'sans-serif', style: style, size: size}; }};
(function () {
  'use strict';
  var requestFrame=window.GoatFXFrames?GoatFXFrames.request:requestAnimationFrame, cancelFrame=window.GoatFXFrames?GoatFXFrames.cancel:cancelAnimationFrame;
  // Canvas has reliable glyph metrics: keep condensed lettering tightly set.
  var legacyAdvance = window.bcPreviewAdvance;
  window.bcPreviewAdvance = function (graphics, character, font, size) {
    if (graphics.editorialCard) { return graphics.measureString(character, font).width; }
    return legacyAdvance(graphics, character, font, size);
  };
  function cssFont(font) {
    var style = String(font.style || 'REGULAR'), weight = style === 'BOLD' ? '700 ' : '400 ', italic = style === 'ITALIC' ? 'italic ' : '';
    var name = String(font.name || 'Inter Tight');
    if (name === 'Skia Black') { return '900 ' + (font.size || 24) + 'px "Skia Black", "Skia", sans-serif'; }
    if (/^(Arial|Poppins|Manrope|sans-serif)$/i.test(name)) { name = 'Inter Tight'; }
    if (name === 'Cormorant Garamond' || name === 'Instrument Serif') { name = 'Bodoni Moda'; }
    return italic + weight + (font.size || 24) + 'px "' + name.replace(/["\\]/g, '') + '", sans-serif';
  }
  function color(rgba) { return 'rgba(' + rgba.slice(0, 3).map(function (x) { return Math.round(Math.max(0, Math.min(1, x)) * 255); }).join(',') + ',' + (rgba[3] === undefined ? 1 : rgba[3]) + ')'; }
  function cycleProgress(ms, duration) {
    var edge = Math.max(1, duration * 1000), hold = 650, gap = 200;
    var elapsed = ((ms % (2 * edge + hold + gap)) + 2 * edge + hold + gap) % (2 * edge + hold + gap);
    if (elapsed < edge) { return elapsed / edge * .5; }
    if (elapsed < edge + hold) { return .5; }
    if (elapsed < 2 * edge + hold) { return .5 + (elapsed - edge - hold) / edge * .5; }
    return 1;
  }
  function presetCardProgress(now, id, duration) {
    var seed = String(id || '').split('').reduce(function (sum, character) { return sum + character.charCodeAt(0); }, 0) * 37;
    return cycleProgress(now + seed, duration);
  }
  function draw(canvas, options, progress, sample, seconds, measured) {
    // Use the installed Black face consistently; preview choices never change AE typography.
    options = Object.assign({}, options, {font:'Skia Black',fontPair:false,bold:false,
      fontSize:132,tracking:0,leading:0,alignment:'Center',fill:'FFFFFF',strokeWidth:0,editorialCard:true});
    sample = 'GOAT FX';
    var rect = measured || canvas.getBoundingClientRect(); if (!rect.width || !rect.height) { return; }
    var ratio = Math.min(2, window.devicePixelRatio || 1), w = Math.round(rect.width * ratio), h = Math.round(rect.height * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.textBaseline = 'top';
    var background = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    background.addColorStop(0, '#333945'); background.addColorStop(.65, '#272a32'); background.addColorStop(1, '#202126');
    function backdrop() {
      // Diffuse light within the glass, behind the animated glyphs (never blur text).
      ctx.save();
      var light = ctx.createRadialGradient(rect.width*.16, 0, 0, rect.width*.16, 0, rect.width*.8);
      light.addColorStop(0, 'rgba(211,224,255,.075)'); light.addColorStop(1, 'rgba(211,224,255,0)');
      ctx.fillStyle = light; ctx.fillRect(0, 0, rect.width, rect.height); ctx.restore();
    }
    var graphics = {alphaPens: true, editorialCard: !!options.editorialCard, font: {name: 'Inter Tight', size: 24}, BrushType: {SOLID_COLOR: 0}, PenType: {SOLID_COLOR: 0},
      newPath: function () { ctx.beginPath(); }, rectPath: function (x, y, width, height) { ctx.rect(x, y, width, height); },
      newBrush: function (_, c) { return c[0] === 0 && c[1] === 0 && c[2] === 0 ? background : color(c); }, fillPath: function (brush) { ctx.fillStyle = brush; ctx.fill(); if (brush === background) { backdrop(); } },
      newPen: function (_, c) { var rgba = c.slice(); rgba[3] = (rgba[3] === undefined ? 1 : rgba[3]) * (options.previewOpacity === undefined ? 1 : options.previewOpacity); return color(rgba); },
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
    canvas._goatFxPainted = true; canvas._goatFxWarm = true;
  }
  var playing = false, start = 0, elapsed = 0, frame = null, read = null, fullCycle = false;
  var suspendedAt = null, cardOffset = 0;
  function seconds(o, fps) { return Math.max(0.05, Math.min(60, Number(o.duration) / (o.units === 'Frames' ? fps || 30 : 1) || 0.8)); }
  function cycleOptions(options, p) {
    var copy = Object.assign({}, options);
    if (copy.phase === 'Loop' || copy.preset === 'marquee') {
      copy.phase = 'Loop';
      var envelope = Math.min(1, p * 2, (1 - p) * 2);
      copy.previewOpacity = envelope * envelope * (3 - 2 * envelope);
    } else { copy.phase = 'Entrance + Exit'; }
    return copy;
  }
  function paint(now) {
    frame = null; if (!read) { return; }
    var state = read(), o = state.options, duration = seconds(o, state.fps);
    var busy = window.GoatFXMotion && GoatFXMotion.busy();
    // Freeze warm thumbnails during collection changes, never the user's live preview.
    var skipGallery = false;
    if (busy) {
      if (suspendedAt === null) { suspendedAt = now; }
      var coldMain = state.main && !state.main.closest('[hidden]') && !state.main._goatFxWarm;
      var coldCards = Array.prototype.some.call(document.querySelectorAll('.preset-preview canvas[data-id]'), function(c) { return !c._goatFxWarm; });
      skipGallery = !coldCards;
      if (!playing && !coldMain && skipGallery) { frame = requestFrame(paint); return; }
    } else {
      if (suspendedAt !== null) { cardOffset += now - suspendedAt; suspendedAt = null; }
    }
    if (playing) { elapsed = now - start; }
    var p = state.scrub === null ? (playing ? cycleProgress(elapsed, duration) : state.progress) : state.scrub;
    if (state.main && !state.main.closest('[hidden]') && (playing || !busy || !state.main._goatFxPainted)) { draw(state.main, fullCycle ? cycleOptions(o, p) : o, p, state.sample, duration); }
    if (state.timeline) { state.timeline.value = Math.round(p * 100); }
    if (skipGallery) { frame = requestFrame(paint); return; }
    var scrollArea = document.getElementById && document.getElementById('scroll-area');
    var area = scrollArea ? scrollArea.getBoundingClientRect() : {top:0,bottom:window.innerHeight || Infinity};
    var cards = Array.prototype.map.call(document.querySelectorAll('.preset-preview canvas[data-id]'), function (canvas) { return {canvas:canvas,rect:canvas.getBoundingClientRect()}; });
    cards.forEach(function (card) {
      var canvas = card.canvas, rect = card.rect; canvas._goatFxWarm = true; if (busy && canvas._goatFxPainted) { return; } if (rect.bottom < area.top || rect.top > area.bottom) { return; }
      var cardOptions = state.cardOptions(canvas.dataset.id);
      // Keep the same word, face and sizing across every preset card.
      cardOptions.editorialCard = true;
      cardOptions.fontPair = false;
      cardOptions.font = 'Skia Black';
      cardOptions.bold = false;
      cardOptions.tracking = 0;
      cardOptions.leading = 0;
      var cardFit = Math.min(1, rect.width / 260, rect.height / 120);
      cardOptions.fontSize = Math.max(50, Math.min(132, 180 * cardFit));
      cardOptions.distance = Math.max(0, (isFinite(Number(cardOptions.distance)) ? Number(cardOptions.distance) : 70) * cardFit);
      var d = seconds(cardOptions, state.fps);
      var cardProgress = presetCardProgress((busy ? suspendedAt : now) - cardOffset, canvas.dataset.id, d);
      cardOptions = cycleOptions(cardOptions, cardProgress);
      var sample = 'GOAT FX';
      draw(canvas, cardOptions, cardProgress, sample, d, rect);
    });
    if ((!document.hidden && document.querySelectorAll('.preset-preview canvas[data-id]').length) || (playing && !document.hidden)) { frame = requestFrame(paint); }
  }
  function stop() { suspendedAt = null; playing = false; if (frame !== null) { cancelFrame(frame); frame = null; } }
  window.GoatFXPreview = {
    bind: function (fn) { read = fn; },
    play: function () { stop(); fullCycle = true; elapsed = 0; start = performance.now(); playing = true; paint(start); },
    pause: function () { stop(); },
    refresh: function () {
      var cold = Array.prototype.some.call(document.querySelectorAll('.preset-preview canvas[data-id]'), function(c) { return !c._goatFxWarm; });
      if (cold && frame !== null) { cancelFrame(frame); frame = null; }
      if (frame === null) { paint(performance.now()); }
    },
    playing: function () { return playing; },
    cycleProgress: cycleProgress
  };
  // Eagerly resolve the native face, then repaint any frame measured before it loaded.
  if (document.fonts && document.fonts.load) {
    document.fonts.load('900 32px "Skia Black"').then(function () { window.GoatFXPreview.refresh(); }).catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } });
  window.addEventListener('beforeunload', stop);
  window.addEventListener('resize', function () { if (frame === null) { paint(performance.now()); } });
}());
