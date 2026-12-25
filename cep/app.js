(function () {
  'use strict';
  var data, options, selectedId, workspace = 'Quick Actions', busy = false;
  var initializing = false, retryConnection = null;
  var workspaceViews = {}, workspaceScroll = {}, currentView = null, navigationAnimation = null;
  var basic = null, scrub = null, pausedProgress = 1;
  var presetSection = 'text';
  var query = '', category = 'All', filter = 'All', presetPreviewSize = 100;
  try { var savedPreviewSize = Number(localStorage.getItem('goat-fx.presetPreviewSize')); if (isFinite(savedPreviewSize) && savedPreviewSize >= 70 && savedPreviewSize <= 150) { presetPreviewSize = Math.round(savedPreviewSize / 5) * 5; } } catch (error) { /* Keep the session default if browser storage is unavailable. */ }
  var config = {text: 'Hello world', compName: 'VIDEO', compDuration: 40, animateMode: 'layers', motion: 'Fade In', compFormat: 'vertical', compResolution: '1080', compFrameRate: '30', precompName: 'Pre-comp', duration: 0.5, startAt: 'inPoint', direction: 'left'};
  var zoomConfig = {zoomFrom:100, zoomTo:105, zoomInterval:5};
  var labels = {duration:'Duration', units:'Units', phase:'Animation', mode:'Segmentation', direction:'Direction', easing:'Easing', stagger:'Stagger (seconds)', startOffset:'Start offset (seconds)', endOffset:'End offset (seconds)', intensity:'Intensity (%)', seed:'Random seed', motionBlur:'Motion blur', target:'Target', duplicate:'Apply to a duplicate', replace:'Replace touched expressions', newComp:'Create comp if needed', font:'Font (PostScript name)', fontSize:'Font size', bold:'Faux bold', fill:'Fill', stroke:'Stroke', strokeWidth:'Stroke width', tracking:'Tracking', leading:'Leading (0 = auto)', alignment:'Alignment', anchor:'Anchor', box:'Wrap in text box', boxWidth:'Box width', boxHeight:'Box height', distance:'Distance / spread', angle:'Rotation (degrees)', frequency:'Frequency (Hz)', overshoot:'Overshoot (%)', damping:'Damping', depth:'Depth', axis:'Rotation axis', sections:'Section count', trackingFrom:'Tracking start', trackingTo:'Tracking end', softness:'Edge softness', contrast:'Mask contrast', beamWidth:'Highlight width', blur:'Blur amount', cursor:'Blinking cursor', softReveal:'Soft opacity reveal', alphabet:'Scramble alphabet', stepped:'Stepped motion', continuous:'Continuous treatment', rgb:'RGB text echoes', glow:'Glow intensity', outline:'Outline treatment', grid:'Grid reveal', density:'Grid / edge density', highlight:'Highlight pass', colorA:'Color 1', colorB:'Color 2', colorC:'Color 3', colorD:'Color 4', speed:'Speed (px/sec)', spacing:'Copy spacing', repetitions:'Minimum copies', seamless:'Seamless loop'};
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var node = document.createElement(tag); if (cls) { node.className = cls; } if (text !== undefined) { node.textContent = text; } return node; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function button(parent, text, fn, primary) { var b = el('button', primary ? 'primary' : '', text); b.type = 'button'; b.addEventListener('click', fn); parent.appendChild(b); return b; }
  // Optional background layer for two-tone symbols. Strokes stay rounded at compact dock sizes.
  var navigationGlyphs = {
    navQuick: {
      front:'M8.7 1h6.2q.85 0 .54.8l-3.2 7.35h5.8q.94 0 .46.8L10 22.7c-.32.5-1.02.23-.91-.35l1.78-8.93H5.86q-.74 0-.57-.72L8.12 1.48Q8.24 1 8.7 1Z'
    },
    navClipDrop: {
      back:'M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2', backWidth:2.3,
      front:'M9 2h6a1 1 0 0 1 1 1v3H8V3a1 1 0 0 1 1-1ZM12 10v7m-3.5-3.5L12 17l3.5-3.5', frontWidth:2.1
    },
    navExport: {
      back:'M3 14v3q0 4 4 4h10q4 0 4-4v-3',backWidth:2.4,
      front:'M12 16V3M6.5 8.5 12 3l5.5 5.5',frontWidth:2.4
    },
    navFetch: {
      back:'M3 14v2.5Q3 20 6.5 20h11q3.5 0 3.5-3.5V14', backWidth:2.8,
      front:'M12 3v11.5M7 10l5 5 5-5', frontWidth:2.8
    },
    navComps: {
      layers:[
        ['#101010','M12 0C22 0 24 2 24 12S22 24 12 24 0 22 0 12 2 0 12 0Z'],
        ['#777','M4 14.6 12 12l8 2.6v2q0 1-1.6 1.7l-4.6 2q-1.8.8-3.6 0l-4.6-2Q4 17.6 4 16.6Z'],
        ['#aaa','M4 15.5q0-1 1.6-1.7L12 11l6.4 2.8q3.2 1.7 0 3.4l-4.6 2q-1.8.8-3.6 0l-4.6-2Q4 16.5 4 15.5Z'],
        ['#444','M4 10.6 12 8l8 2.6v2q0 1-1.6 1.7l-4.6 2q-1.8.8-3.6 0l-4.6-2Q4 13.6 4 12.6Z'],
        ['#888','M4 11.5q0-1 1.6-1.7L12 7l6.4 2.8q3.2 1.7 0 3.4l-4.6 2q-1.8.8-3.6 0l-4.6-2Q4 12.5 4 11.5Z'],
        ['#505050','M4 7.5h16v1.1q0 1-1.6 1.7l-4.6 2q-1.8.8-3.6 0l-4.6-2Q4 9.6 4 8.6Z'],
        ['currentColor','M4 7.5q0-1 1.6-1.7l4.6-2q1.8-.8 3.6 0l4.6 2q3.2 1.7 0 3.4l-4.6 2q-1.8.8-3.6 0l-4.6-2Q4 8.5 4 7.5Z']
      ]
    },
    navPresets: {
      layers:[
        ['#888','M12 0a12 12 0 1 1 0 24 12 12 0 1 1 0-24Z'],
        ['#222','M12 1.6a10.4 10.4 0 1 1 0 20.8 10.4 10.4 0 1 1 0-20.8Z'],
        ['currentColor','M18.6 10.7 20.9 11.1 20.9 12.9 18.6 13.3 18.3 14.2 20.1 15.6 19.2 17.2 17.1 16.4 16.4 17.1 17.2 19.2 15.6 20.1 14.2 18.3 13.3 18.6 12.9 20.9 11.1 20.9 10.7 18.6 9.8 18.3 8.4 20.1 6.8 19.2 7.6 17.1 6.9 16.4 4.8 17.2 3.9 15.6 5.7 14.2 5.4 13.3 3.1 12.9 3.1 11.1 5.4 10.7 5.7 9.8 3.9 8.4 4.8 6.8 6.9 7.6 7.6 6.9 6.8 4.8 8.4 3.9 9.8 5.7 10.7 5.4 11.1 3.1 12.9 3.1 13.3 5.4 14.2 5.7 15.6 3.9 17.2 4.8 16.4 6.9 17.1 7.6 19.2 6.8 20.1 8.4 18.3 9.8Z'],
        ['#222','M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10Z'],
        ['currentColor','M8.5 8.1l1.9-1.1 2.3 3.9H17.5v2.2h-4.8L10.4 17l-1.9-1.1 2.3-3.9Z'],
        ['#eee','M10.6 12a1.4 1.4 0 1 1 2.8 0 1.4 1.4 0 1 1-2.8 0Z']
      ]
    },
    navAnimate: {
      back:'M2 13.5q-1.5-1.5 0-3l6-6q1.5-1.5 3 0l6 6q1.5 1.5 0 3l-6 6q-1.5 1.5-3 0Z',
      front:'M8 13.6q-1.6-1.6 0-3.2l5.6-5.6q1.6-1.6 3.2 0l5.6 5.6q1.6 1.6 0 3.2l-5.6 5.6q-1.6 1.6-3.2 0Z'
    },
    navMotion: {
      front:'M3.9 1.5C-.8 1.5-.8 22 3.9 22S8.6 1.5 3.9 1.5Z'+
        'M3.9 3.8C5.9 7 5.9 16.5 3.9 19.7 1.9 16.5 1.9 7 3.9 3.8Z'+
        'M6.7 2.3Q7.2 3.2 7.6 4.5L8.1 3.8C10 7 9.1 18.4 6.2 21.8 11.6 23.7 13.4-3.5 6.7 2.3Z'+
        'M10.9 2.5Q11.4 3.6 11.6 4.7L12.3 4C14 7.8 11.7 20 8.5 22.5 13.8 24.4 18-3.1 10.9 2.5Z'+
        'M15.8 5.4L15.9 8.3Q16.7 7.2 17.6 6.5C17.2 10.8 13.8 19.6 11.2 22.7 15.8 20.1 24.5-1.7 15.8 5.4Z'+
        'M20.5 7.9L19.8 11Q21 9.9 21.9 9.5C21.4 11.6 19.8 14.2 18.5 16.1 17.8 17.2 19.4 18.4 20.2 17.2 24.4 11.3 25.7 4.8 20.5 7.9Z'
    },
    navNepali: {
      layers:[
        ['currentColor','M12 0a12 12 0 1 1 0 24 12 12 0 1 1 0-24Z'],
        ['#333','M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 1 1 0-21Z'],
        ['currentColor','M7.6 5.1Q8.5 7 10.3 7.5L9.4 6.7l1-.2-.7-1 1.1.1-.2-1.1 1 .6.4-1.2.5 1.2 1-.6-.2 1.1 1.1-.1-.7 1 1 .2-1 .8Q15.5 7 16.4 5.1a4.4 4.4 0 0 1-8.8 0Z'],
        ['currentColor','M12 10.9l.8 1.9 1.6-1.3-.3 2 2-.3-1.3 1.6 1.9.8-1.9.8 1.3 1.6-2-.3.3 2-1.6-1.3-.8 1.9-.8-1.9-1.6 1.3.3-2-2 .3 1.3-1.6-1.9-.8 1.9-.8-1.3-1.6 2 .3-.3-2 1.6 1.3Z']
      ]
    },
    navCaptions: {
      back:'M2.5 9.5a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM.3 20.4C.8 17 3.2 15 6.5 15s5.7 2 6.2 5.4c.2 1.4-.7 2.1-2 2.1H2.3c-1.3 0-2.2-.7-2-2.1Z',
      front:'M10 5C11 2.6 13.4 1.3 16.7 1.3c4.2 0 7 2.5 7 5.9s-2.9 5.9-7 5.9h-1l-3.1 1.8q-1 .6-.8-.6l.6-2.9C13 8.8 12 6.6 10 5ZM13.4 7.2a1 1 0 1 0 2 0 1 1 0 1 0-2 0ZM16.5 7.2a1 1 0 1 0 2 0 1 1 0 1 0-2 0ZM19.6 7.2a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z'
    }
  };
  function icon(name) {
    var paths = {
      safeZones:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M7 7h10v10H7Z',
      socialExport:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
      spell:'M2 15 7 3l5 12M4 11h6m2 6 3 3 7-9',
      spark:'M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3',
      comps:'M3 5h18v14H3zM3 9h18M7 5v4m5-4v4m5-4v4',
      animate:'m9 5 11 7-11 7V5ZM4 6v12',
      presets:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5',
      captions:'M3 5h18v14H3zM6 10h5m2 0h5M6 14h8m2 0h2',
      text:'M4 5h16M12 5v15m-4 0h8M4 5v3m16-3v3',
      solid:'M5 5h14v14H5zM9 9h6v6H9z',
      null:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M12 8v8m-4-4h8',
      adjustment:'M12 3a9 9 0 1 0 0 18V3Zm0 0a9 9 0 0 1 0 18',
      color:'M4 7h16M4 17h16M8 4v6m8 4v6',
      stagger:'M3 6h10M7 12h10m-6 6h10',
      parent:'M12 3v6M5 14v-3h14v3M3 14h4v6H3zm14 0h4v6h-4z',
      fade:'M4 19 20 5M4 5h5m6 14h5M4 10v4m16-4v4',
      slide:'M3 7h6v10H3zM13 12h8m-4-4 4 4-4 4',
      pop:'M8 8h8v8H8zM3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5',
      folder:'M3 6h7l2 3h9v11H3V6Z',
      undo:'M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12'
    };
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true'); svg.setAttribute('fill','none');
    svg.setAttribute('stroke','currentColor'); svg.setAttribute('stroke-width','1.5'); svg.setAttribute('stroke-linecap','round'); svg.setAttribute('stroke-linejoin','round');
    var glyph = navigationGlyphs[name];
    if (glyph) {
      if (glyph.layers) {
        svg.setAttribute('stroke','none');
        glyph.layers.forEach(function (layer) {
          var shape = document.createElementNS(svg.namespaceURI,'path');
          shape.setAttribute('fill',layer[0]);
          shape.setAttribute('d',layer[1]);
          svg.appendChild(shape);
        });
        return svg;
      }
      ['back','front'].forEach(function (key) {
        if (!glyph[key]) return;
        var part = document.createElementNS(svg.namespaceURI,'path');
        var width = glyph[key+'Width'];
        part.setAttribute('d',glyph[key]);
        if (key==='back' && !glyph.frontColor) part.setAttribute('opacity','0.56');
        part.setAttribute('stroke',width ? (glyph[key+'Color'] || 'currentColor') : 'none');
        part.setAttribute('fill',width ? 'none' : 'currentColor');
        if (width) part.setAttribute('stroke-width',width);
        svg.appendChild(part);
      });
      return svg;
    }
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d',paths[name] || paths.spark); svg.appendChild(path); return svg;
  }
  function decorateShortcut(b) {
    var name = b.textContent, kind = name === 'Safe Zones' ? 'safeZones' : name === 'Social Export' ? 'socialExport' : name === 'Spell Check' ? 'spell' : /Text/.test(name) ? 'text' : /Solid/.test(name) ? 'solid' : /Null/.test(name) ? 'null' : /Adjustment/.test(name) ? 'adjustment' : /Color Corrector/.test(name) ? 'color' : /Stagger/.test(name) ? 'stagger' : /Parent/.test(name) ? 'parent' : /Fade/.test(name) ? 'fade' : /Slide/.test(name) ? 'slide' : /Pop|Zoom/.test(name) ? 'pop' : /Undo/.test(name) ? 'undo' : 'folder';
    b.textContent = ''; b.setAttribute('aria-label',name); b.dataset.kind = kind;
    var symbol = el('span','shortcut-icon'); symbol.appendChild(icon(kind)); b.appendChild(symbol);
    b.appendChild(el('span','shortcut-name',name)); b.appendChild(el('span','shortcut-arrow','↗'));
  }
  function note(parent, text) { parent.appendChild(el('p', 'muted', text)); }
  function heading(parent, title) { var wrap = el('div','workspace-heading'); wrap.appendChild(el('h1','',title)); parent.appendChild(wrap); }
  function surface(parent, title) { var section = el('section', 'surface'); if (title) section.appendChild(el('h3', '', title)); parent.appendChild(section); return section; }
  function details(parent, title) { var d = el('details'); d.appendChild(el('summary', '', title)); parent.appendChild(d); return d; }
  function fields(parent) { var f = el('div', 'fields'); parent.appendChild(f); return f; }
  function feedback(text, error, notices) { document.querySelector('footer').dataset.idle = String(text === 'Ready'); $('status').textContent = text; $('status').className = error ? 'error' : 'success'; GoatFXMotion.setVisible($('notice-details'), !!(notices && notices.length)); $('notices').textContent = (notices || []).join('\n\n'); }
  function activePreset() { return data.catalog.find(function (p) { return p.id === options.preset; }); }
  function libraryItem(id) { return data.library.find(function (p) { return p.id === id; }); }
  function choices(key) {
    var p = activePreset();
    var choicesByKey = {units:['Seconds','Frames'], phase:p.id === 'marquee' ? ['Loop'] : ['Entrance','Exit','Entrance + Exit'].concat(p.tags.indexOf('Loop') >= 0 ? ['Loop'] : []), mode:p.modes, direction:p.directions, easing:['Smooth','Linear','Snappy'], target:['New text','Selected text'], alignment:['Left','Center','Right'], anchor:['Center','Top left'], axis:['X','Y','Z']};
    return choicesByKey[key];
  }
  function invalidateStudioCache() {
    var other = workspace === 'Animate' ? 'Presets' : 'Animate';
    if (workspace === 'Animate' || workspace === 'Presets') { delete workspaceViews[other]; }
  }
  function field(parent, key, obj, values, label, onChange) {
    var wrap = el('label', 'field'), value = obj[key], input;
    var name = label || labels[key] || key;
    if (typeof value === 'boolean') { wrap.className = 'check'; input = el('input'); input.type = 'checkbox'; input.checked = value; wrap.appendChild(input); wrap.appendChild(el('span', '', name)); }
    else {
      wrap.appendChild(el('span', '', name));
      if (values) { input = el('select'); values.forEach(function (v) { var item = el('option', '', typeof v === 'object' ? v.label : v); item.value = typeof v === 'object' ? v.value : v; input.appendChild(item); }); input.value = value; }
      else { input = el('input'); input.type = typeof data.defaults[key] === 'number' && obj === options ? 'number' : 'text'; if (input.type === 'number') { input.step = 'any'; } input.value = value; }
      wrap.appendChild(input);
    }
    input.title = name; input.dataset.key = key;
    input.addEventListener(values || input.type === 'checkbox' ? 'change' : 'input', function () {
      obj[key] = input.type === 'checkbox' ? input.checked : input.value;
      if (obj === options) { invalidateStudioCache(); basic = null; updateCapabilities(); restartPreview(); }
      if (onChange) { onChange(); }
    });
    parent.appendChild(wrap); return input;
  }
  function colorField(parent, key) {
    var wrap = el('label', 'field'); wrap.appendChild(el('span', '', labels[key])); var row = el('div', 'color-field');
    var hex = el('input'); hex.type = 'text'; hex.value = options[key]; hex.maxLength = 7; hex.title = 'Six-digit RGB hex';
    var picker = el('input'); picker.type = 'color'; picker.value = '#' + options[key]; picker.title = labels[key] + ' color';
    function set(v) { invalidateStudioCache(); options[key] = v.replace(/^#/, '').toUpperCase(); hex.value = options[key]; if (/^[0-9a-f]{6}$/i.test(options[key])) { picker.value = '#' + options[key]; } basic = null; restartPreview(); }
    hex.addEventListener('input', function () { set(hex.value); }); picker.addEventListener('input', function () { set(picker.value); });
    row.appendChild(picker); row.appendChild(hex); wrap.appendChild(row); parent.appendChild(wrap);
  }
  function addOptions(parent, keys) { var group = fields(parent); keys.forEach(function (key) { if (/^(fill|stroke|color[A-D])$/.test(key)) { colorField(group, key); } else { field(group, key, options, choices(key)); } }); }
  function updateCapabilities() {
    if (!data) { return; }
    var p = activePreset(), loop = options.phase === 'Loop';
    var disabled = {duration:loop, units:loop, easing:loop, stagger:loop || options.mode === 'Whole layer', endOffset:options.phase !== 'Entrance + Exit', direction:p.directions.length < 2, intensity:/^(typewriter|wipe|marquee)$/.test(p.id), seed:!/^(decoder|slot|wiggle|ransom|glitch|neon|scatter|ink|evaporate)$/.test(p.id), duplicate:options.target !== 'Selected text', replace:options.target !== 'Selected text', newComp:options.target !== 'New text', softReveal:!!options.cursor, beamWidth:!options.highlight};
    $('workspace').querySelectorAll('[data-key]').forEach(function (input) { if (input.closest('[data-studio]')) { input.disabled = !!disabled[input.dataset.key]; } });
    document.querySelectorAll('[data-phase-action]').forEach(function (b) { b.disabled = p.id === 'marquee'; });
  }
  function restartPreview() { scrub = null; pausedProgress = 1; if (GoatFXPreview.playing()) { GoatFXPreview.play(); } else { GoatFXPreview.refresh(); } }
  async function run(command, args, success) {
    if (busy) { feedback('An After Effects action is still running. Wait for it to finish.', true); return null; }
    busy = true; document.body.setAttribute('aria-busy', 'true'); feedback('Working in After Effects…');
    try {
      var reply = await GoatFXBridge.call(command, args);
      if (!reply.ok) { feedback(reply.canceled ? 'Canceled; no change committed.' : reply.error || (reply.notices || [])[0] || 'Action could not finish.', !reply.canceled, reply.notices); return null; }
      feedback(command === 'action' && typeof reply.value === 'number' ? args.id + ': animated ' + reply.value + ' layer(s).' : success || (reply.value && reply.value.message) || 'Done.', false, reply.notices);
      if (reply.value && reply.value.solidColor) { data.solidColor = reply.value.solidColor; }
      return reply.value;
    } catch (error) { feedback(error.message, true); return null; }
    finally { busy = false; document.body.removeAttribute('aria-busy'); refreshStatus(); }
  }
  async function refreshStatus() {
    if (!data) { if (GoatFXBridge.connected) { initialize(); } return; }
    if (busy) { return; }
    try {
      var reply = await GoatFXBridge.call('status');
      if (!reply.ok) { throw new Error(reply.error || 'Composition status unavailable. Refresh to try again.'); }
      data.fps = reply.value.fps; $('connection').textContent = reply.value.status;
    } catch (error) { $('connection').textContent = error.message; }
  }
  async function refreshLibrary() { var reply = await GoatFXBridge.call('library'); if (reply.ok) { data.library = reply.value; if (workspace === 'Presets' && presetSection === 'text') { renderWorkspace(); } } }
  function actionTab(id) { return /^(Fade|Slide|Pop)/.test(id) ? 'Animate' : /Composition|compose|Work Area/.test(id) ? 'Comps' : 'Quick Actions'; }
  function action(id) {
    var a = {id:id, text:config.text, name:id === 'Pre-compose Selected Layers' ? config.precompName : config.compName, duration:/^(Fade|Slide|Pop)/.test(id) ? config.duration : config.compDuration, compSettings:{format:config.compFormat,resolution:config.compResolution,frameRate:config.compFrameRate}, startAt:config.startAt, direction:config.direction};
    return run('action', a, id + ' completed.');
  }
  function apply(kind, direct, phase) {
    var o = copy(options); if (phase) { o.phase = phase; }
    return run('studio', {options:o, kind:kind, direct:!!direct}, direct ? 'Applied directly to selected text. Undo once to remove.' : undefined);
  }
  function applyAtLayerEdge(edge) {
    var placement = edge === 'in' ? 'In at layer start' : edge === 'out' ? 'Out at layer end' : 'Both at layer start and end';
    return run('studio', {options:copy(options),kind:'apply',direct:true,edgeTiming:edge}, 'Applied directly: ' + placement + '. Undo once to remove.');
  }
  // Dismissing the card leaves the chosen animation and playback intact.
  function showPresetControls(id) {
    document.querySelectorAll('.preset-library .preset-card').forEach(function (card) {
      var open = card.dataset.id === id;
      card.classList.toggle('selected', open);
      card.querySelector('.preset-preview').setAttribute('aria-expanded', String(open));
    });
    var settings = $('preset-settings');
    if (settings) { settings.hidden = !id; }
  }
  function dismissPresetControls(event) {
    if (workspace !== 'Presets' || presetSection !== 'text' || !$('preset-settings') || $('preset-settings').hidden) return;
    if (!event.target.closest('.preset-card.selected, #preset-settings, #goat-fx-dropdown')) showPresetControls(null);
  }
  document.addEventListener('pointerdown', dismissPresetControls, true);
  document.addEventListener('focusin', dismissPresetControls);
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || event.defaultPrevented || $('goat-fx-dropdown')) return;
    var preview = document.querySelector('.preset-library .preset-card.selected .preset-preview');
    if (preview) { showPresetControls(null); preview.focus({preventScroll:true}); }
  });
  function selectPreset(item, autoplay) {
    var text = options.text;
    if (!item.builtin) { options = Object.assign(copy(data.defaults), copy(item.options)); options.text = text; }
    else { options.preset = item.id; Object.keys(item.defaults).forEach(function (key) { if (key !== 'duration' && key !== 'stagger') { options[key] = item.defaults[key]; } }); }
    invalidateStudioCache(); selectedId = item.id; basic = null;
    var p = activePreset(); if (p.modes.indexOf(options.mode) < 0) { options.mode = p.modes[0]; }
    if (p.directions.indexOf(options.direction) < 0) { options.direction = p.directions[0]; }
    if (choices('phase').indexOf(options.phase) < 0) { options.phase = choices('phase')[0]; }
    $('preview-name').textContent = item.name;
    if (workspace === 'Presets') { showPresetControls(item.id); renderPresetSettings(); }
    if (workspace === 'Animate') { config.animateMode = 'text'; renderWorkspace(); }
    scrub = null; if (autoplay) { GoatFXPreview.play(); } else { GoatFXPreview.refresh(); }
  }
  function studioActions(parent) {
    var row = el('div', 'actions'); parent.appendChild(row);
    button(row, 'Apply Animation', function () { apply('apply'); }, true);
    button(row, 'Create Text', function () { apply('create'); });
    ['Entrance','Exit'].forEach(function (phase) { var b = button(row, phase === 'Entrance' ? 'Apply In' : 'Apply Out', function () { apply('apply', false, phase); }); b.dataset.phaseAction = phase; });
    var more = details(parent, 'Exact AE preview & reset');
    var extra = el('div', 'actions'); more.appendChild(extra);
    button(extra, 'AE Preview', function () { apply('preview'); }).title = 'Play the separate preview comp with Space';
    button(extra, 'Close Preview', function () { run('closePreview', {}, 'Preview removed.'); });
    button(extra, 'Reset Studio', function () { invalidateStudioCache(); options = copy(data.defaults); selectedId = options.preset; basic = null; renderWorkspace(); restartPreview(); });
  }
  function buildStudio(parent) {
    $('preview-name').textContent = activePreset().name;
    var section = surface(parent, 'Animate text'); section.dataset.studio = 'true';
    var group = fields(section);
    field(group, 'preset', options, data.catalog.map(function (p) { return {label:p.name,value:p.id}; }), 'Style', function () {
      selectPreset(libraryItem(options.preset) || activePreset(), true);
    });
    field(group, 'target', options, [{label:'Selected text layers',value:'Selected text'},{label:'Create new text',value:'New text'}], 'Use', renderWorkspace);
    if (options.target === 'New text') {
      var wrap = el('label', 'field'); wrap.appendChild(el('span', '', 'Your text'));
      var text = el('textarea'); text.rows = 3; text.value = options.text; text.title = 'Your text';
      text.addEventListener('input', function () { options.text = text.value; }); wrap.appendChild(text); section.appendChild(wrap);
    } else { note(section, options.duplicate ? 'Animates a copy.' : 'Edits selected text layers.'); }
    var timing = fields(section);
    field(timing, 'duration', options, null, 'Duration');
    field(timing, 'units', options, ['Seconds','Frames'], 'Measured in');
    var row = el('div', 'actions'); section.appendChild(row);
    button(row, options.target === 'New text' ? 'Create animated text' : 'Apply to text', function () { apply(options.target === 'New text' ? 'create' : 'apply'); }, true);
    button(row, 'Browse styles', function () { navigate('Presets'); });
    var more = details(section, 'More text options'); more.id = 'text-options';
    var safety = details(more, 'Copies & protection'); addOptions(safety, ['duplicate','replace','newComp']);
    var timingOptions = details(more, 'Timing'); timingOptions.id = 'timing';
    addOptions(timingOptions, ['phase','mode','direction','easing','stagger']);
    var advanced = details(more, 'Advanced timing'); advanced.id = 'advanced'; addOptions(advanced, ['startOffset','endOffset','intensity','seed','motionBlur']);
    var type = details(more, 'Typography · new text only'); type.id = 'typography'; addOptions(type, ['font','fontSize','bold','fill','stroke','strokeWidth','tracking','leading','alignment','anchor','box','boxWidth','boxHeight']);
    var style = details(more, activePreset().name + ' · style controls'); style.id = 'style'; note(style, activePreset().compatibility); addOptions(style, activePreset().controls);
    var extra = details(more, 'AE preview & reset');
    var actions = el('div', 'actions'); extra.appendChild(actions);
    button(actions, 'AE Preview', function () { apply('preview'); }).title = 'Play the separate preview comp with Space';
    button(actions, 'Close Preview', function () { run('closePreview', {}, 'Preview removed.'); });
    button(actions, 'Reset text settings', function () { invalidateStudioCache(); options = copy(data.defaults); selectedId = options.preset; basic = null; renderWorkspace(); restartPreview(); });
  }
  function buildComps(parent) {
    heading(parent, 'Compositions');
    var section = surface(parent, 'New composition'), group = fields(section);
    field(group, 'compName', config, null, 'Name');
    field(group, 'compFormat', config, [{label:'Reel / TikTok (9:16)',value:'vertical'},{label:'YouTube (16:9)',value:'youtube'}], 'Format');
    field(group, 'compResolution', config, [{label:'1080p',value:'1080'},{label:'4K',value:'4k'}], 'Resolution');
    field(group, 'compFrameRate', config, [{label:'24 fps',value:'24'},{label:'30 fps',value:'30'},{label:'60 fps',value:'60'}], 'Frame rate');
    field(group, 'compDuration', config, null, 'Duration (seconds)');
    var actions = el('div', 'comp-create-actions'); section.appendChild(actions);
    button(actions, 'New Composition', function () { action('New Composition'); }, true);
    var selection = surface(parent, 'Selected layers'); field(selection, 'precompName', config, null, 'Pre-composition name');
    var row = el('div', 'actions'); selection.appendChild(row); button(row, 'Pre-compose Selected Layers', function () { action('Pre-compose Selected Layers'); }).title = 'Move all attributes into the new composition and fit its duration to the selected layers'; button(row, 'Set Work Area to Selection', function () { action('Set Work Area to Selection'); });
  }
  function buildAnimate(parent) {
    if(config.animateMode === 'universal'){ var back=button(parent,'Basic layer & text tools',function(){config.animateMode='layers';renderWorkspace();});GoatFXMotionStudio.build(parent.appendChild(el('div')),function(){openPresetSection('transitions');});return;}
    heading(parent, 'Animate');
    var modeBar = el('div', 'animate-mode'); parent.appendChild(modeBar);
    field(modeBar, 'animateMode', config, [{label:'Universal Motion',value:'universal'},{label:'Layers',value:'layers'},{label:'Text',value:'text'}], 'Animation type', function () {
      basic = config.animateMode === 'layers' ? motionPreviewId() : null;
      renderWorkspace(); restartPreview();
    });
    if (config.animateMode === 'text') { basic = null; buildStudio(parent); return; }
    basic = motionPreviewId();
    $('preview-name').textContent = config.motion;
    var layout = el('div', 'animate-layout'); parent.appendChild(layout);
    var section = surface(layout, 'Animate layers'), group = fields(section);
    section.classList.add('animate-controls');
    field(group, 'motion', config, [{label:'Fade in',value:'Fade In'},{label:'Fade out',value:'Fade Out'},{label:'Slide in',value:'Slide In'},{label:'Pop',value:'Pop Scale'}], 'Effect', function () {
      basic = motionPreviewId(); renderWorkspace(); restartPreview();
    });
    var duration = field(group, 'duration', config, null, 'Duration (seconds)', restartPreview);
    duration.type = 'number'; duration.min = '0.01'; duration.step = '0.1';
    if (config.motion === 'Slide In') { field(group, 'direction', config, [{label:'Left',value:'left'},{label:'Right',value:'right'},{label:'Top',value:'top'},{label:'Bottom',value:'bottom'}], 'Slide from', restartPreview); }
    note(section, 'Replaces keyframes in the animation range.');
    var row = el('div', 'actions'); section.appendChild(row);
    button(row, 'Apply', function () { action(config.motion); }, true).setAttribute('aria-label','Apply to selected layers');
    button(row, 'Preview effect', function () { $('preview-name').textContent = config.motion; scrub = null; GoatFXPreview.play(); $('live').scrollIntoView({block:'nearest'}); });
    var more = details(section, 'More layer options');
    field(more, 'startAt', config, [{label:'Layer beginning',value:'inPoint'},{label:'Playhead (current time)',value:'current'}], 'Start animation at');
    if (config.motion === 'Fade Out') { note(more, 'Layer beginning places the fade at the layer’s end.'); }
  }
  function motionPreviewId() { return {'Fade In':'fadeIn','Fade Out':'fadeOut','Slide In':'slide','Pop Scale':'pop'}[config.motion]; }
  var buildClipDrop = GoatFXClipDrop({heading:heading, surface:surface, field:field, button:button, feedback:feedback});
  function buildQuick(parent) {
    var shell = el('div','quick-glass'); parent.appendChild(shell);
    var grid = el('div', 'shortcut-grid'); parent.appendChild(grid);
    data.shortcuts.forEach(function (id) {
      var shortcut = button(grid, id, function () { action(id); });
      if (id === 'Color Corrector') { shortcut.title = 'Add a Lumetri Color adjustment layer: Saturation 104, Contrast 5, Shadows -5. Undo once to remove.'; }
    });
    var zoomPanel = surface(parent, 'Zoom Loop');
    zoomPanel.hidden = true;
    var zoomButton = button(grid, 'Zoom Loop', function () {
      var open = zoomButton.getAttribute('aria-expanded') !== 'true';
      GoatFXMotion.setVisible(zoomPanel, open, {collapse:true, trigger:zoomButton});
      zoomButton.setAttribute('aria-expanded', String(open));
      if (open) {
        zoomPanel.querySelector('input').focus({preventScroll:true});
        Promise.all(zoomPanel.getAnimations().map(function (a) { return a.finished.catch(function () {}); })).then(function () {
          if (zoomButton.getAttribute('aria-expanded') === 'true' && workspace === 'Quick Actions') zoomPanel.scrollIntoView({block:'nearest'});
        });
      }
    });
    zoomButton.title = 'Repeat Scale keyframes on selected layers from the playhead to the composition end';
    zoomButton.setAttribute('aria-expanded', 'false');
    var zoomFields = fields(zoomPanel);
    [['zoomFrom','Start scale (%)'],['zoomTo','End scale (%)'],['zoomInterval','Interval (seconds)']].forEach(function (entry) {
      var input = field(zoomFields, entry[0], zoomConfig, null, entry[1]);
      input.type = 'number'; input.min = '0.001'; input.step = 'any';
    });
    note(zoomPanel, 'Each interval is one direction. Replaces Scale keys from the playhead onward.');
    button(zoomPanel, 'Apply Zoom Loop', function () {
      run('action', {id:'Zoom Loop', from:zoomConfig.zoomFrom, to:zoomConfig.zoomTo, interval:zoomConfig.zoomInterval});
    }, true).title = 'Add repeating zoom keyframes from the current playhead. Undo once to restore.';
    GoatFXSocial.attach(parent, grid);
    GoatFXSpell.attach(parent, grid);
    GoatFXOrganizer.attach(parent, grid);
    grid.querySelectorAll('button').forEach(function (tile) {
      tile.dataset.tileId = tile.textContent;
      decorateShortcut(tile);
    });
    GoatFXAutoSave.attach(parent, grid);
    grid.querySelector('.auto-save-card').dataset.tileId = 'Auto Save';
    var exportTile = button(grid, 'Master Export', function () { navigate('Master Export'); });
    exportTile.dataset.tileId = 'Master Export';
    exportTile.title = 'Open Master Export settings for the active composition';
    decorateShortcut(exportTile);
    var phoneTile = button(grid, 'Phone Preview', function () {
      var panel = $('iphone-preview'), summary = panel.querySelector('summary');
      if (!panel.open || summary.getAttribute('aria-expanded') === 'false') summary.click();
      summary.focus({preventScroll:true});
      Promise.all(panel.getAnimations().map(function (a) { return a.finished.catch(function () {}); })).then(function () {
        if (panel.open && workspace === 'Quick Actions') panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      });
    });
    phoneTile.dataset.tileId = 'Phone Preview';
    phoneTile.title = 'Open phone pairing and stream settings';
    phoneTile.setAttribute('aria-controls','iphone-preview');
    decorateShortcut(phoneTile);
    GoatFXQuick.attach(shell, grid, function () { action('New Composition'); },
      data.shortcuts.join('|') === data.actions.join('|'));
    function syncCustomizeOrder(ids) {
      var shortcuts = data.shortcuts;
      data.shortcuts = ids.filter(function (id) { return shortcuts.includes(id); });
    }
    syncCustomizeOrder(GoatFXReorder.attach(grid, 'shortcuts', function (ids, committed) {
      if (!committed) return;
      syncCustomizeOrder(ids);
      // Reorder the existing editor rows without discarding an open settings panel.
      data.shortcuts.forEach(function (id) {
        var row = Array.from(edit.querySelectorAll('.custom-row')).find(function (node) { return node.dataset.shortcutId === id; });
        if (row) edit.insertBefore(row, edit.querySelector('select,button[data-shortcut-add],button[data-shortcut-reset]'));
      });
      updateShortcutRows();
    }));
    var edit = details(parent, 'Customize shortcuts');
    GoatFXQuick.bindEditor(grid, edit);
    function updateShortcutRows() {
      edit.querySelectorAll('.custom-row').forEach(function (row) {
        var index = data.shortcuts.indexOf(row.dataset.shortcutId);
        row.querySelector('[aria-label="Move up"]').disabled = index === 0;
        row.querySelector('[aria-label="Move down"]').disabled = index === data.shortcuts.length - 1;
      });
    }
    data.shortcuts.forEach(function (id) { var row = el('div', 'custom-row'); row.dataset.shortcutId = id; row.appendChild(el('span', '', id)); edit.appendChild(row);
      [['↑',-1],['↓',1]].forEach(function (v) { var b = button(row, v[0], function () { var ids = data.shortcuts.slice(), index = ids.indexOf(id), target = index + v[1]; var other = ids[target]; ids[target] = id; ids[index] = other; saveShortcuts(ids); }); b.title = v[1] < 0 ? 'Move up' : 'Move down'; b.setAttribute('aria-label', b.title); });
      button(row, '×', function () { saveShortcuts(data.shortcuts.filter(function (s) { return s !== id; })); }).title = 'Remove shortcut';
    });
    updateShortcutRows();
    var missing = data.actions.filter(function (id) { return data.shortcuts.indexOf(id) < 0; });
    if (missing.length) { var select = el('select'); missing.forEach(function (id) { select.appendChild(el('option', '', id)); }); edit.appendChild(select); button(edit, 'Add shortcut', function () { saveShortcuts(data.shortcuts.concat(select.value)); }).dataset.shortcutAdd = ''; }
    button(edit, 'Restore defaults', function () { saveShortcuts(data.actions.slice(), true); }).dataset.shortcutReset = '';
  }
  async function saveShortcuts(ids, reset) { var saved = await run('shortcuts', {ids:ids}, 'Quick Actions saved.'); if (saved) { GoatFXReorder.syncShortcuts(saved, reset); data.shortcuts = saved; renderWorkspace(); $('view-quick-actions').querySelector('.quick-editor').open = true; } }
  function cardOptions(id) {
    var item = libraryItem(id), o = copy(data.defaults); if (!item) { return o; }
    if (item.id === selectedId) { return normalize(copy(options)); }
    Object.assign(o, item.builtin ? item.defaults : item.options); if (item.builtin) { o.preset = item.id; } return normalize(o);
  }
  function normalize(o) { Object.keys(data.defaults).forEach(function (k) { if (typeof data.defaults[k] === 'number') { o[k] = isFinite(Number(o[k])) ? Number(o[k]) : data.defaults[k]; } }); o.sections = Math.max(1, o.sections); return o; }
  function previewOptions() { var o = copy(options); if (basic) { Object.assign(o, {preset:basic,duration:config.duration,units:'Seconds',direction:config.direction,mode:'Whole layer',phase:'Entrance'}); } return normalize(o); }
  function buildPresetSizing(parent) {
    var sizeControl = el('label', 'preset-preview-size'), sizeLabel = el('span', '', 'Preview size'), sizeSlider = el('input'), sizeValue = el('output');
    sizeSlider.type = 'range'; sizeSlider.min = '70'; sizeSlider.max = '150'; sizeSlider.step = '5'; sizeSlider.value = presetPreviewSize; sizeSlider.setAttribute('aria-label', 'Preview size'); sizeSlider.title = 'Resize preset previews';
    sizeControl.appendChild(sizeLabel); sizeControl.appendChild(sizeSlider); sizeControl.appendChild(sizeValue);
    var sizeFooter = $('preset-size-footer');
    if (!sizeFooter) { sizeFooter = el('div'); sizeFooter.id = 'preset-size-footer'; document.querySelector('footer').prepend(sizeFooter); }
    sizeFooter.textContent = ''; sizeFooter.appendChild(sizeControl);
    function resizePreviews() { presetPreviewSize = Number(sizeSlider.value); parent.style.setProperty('--preset-preview-scale', presetPreviewSize / 100); sizeValue.textContent = presetPreviewSize + '%'; sizeSlider.setAttribute('aria-valuetext', presetPreviewSize + ' percent'); GoatFXPreview.refresh(); }
    sizeSlider.addEventListener('input', resizePreviews);
    sizeSlider.addEventListener('change', function () { try { localStorage.setItem('goat-fx.presetPreviewSize', String(presetPreviewSize)); } catch (error) { /* The chosen size remains available for this session. */ } });
    resizePreviews();
  }
  var effectTab='pixel', gridEffect={mode:'Show',style:'Scatter',frames:24,density:4,softness:24,reverse:false,playhead:false};
  function buildEffects(parent) {
    var tabs=el('div','grid-effect-tabs'), body=el('div');
    parent.appendChild(tabs);parent.appendChild(body);
    function display(id) {
      effectTab=id;
      tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed',String(b.dataset.effect===id)); });
      body.textContent='';
      if(id==='break') GoatFXBreak.build(body,run); else if(id==='textGlow') GoatFXTextGlow.build(body,run); else if(id==='glass') GoatFXGlass.build(body,run); else if(id==='slice') GoatFXSlicer.build(body,run); else if(id==='grid') buildGridEffect(body); else buildPixelScan(body);
    }
    [['pixel','Pixel Scan'],['grid','Grid Reveal'],['slice','UI Slicer'],['glass','Liquid Glass'],['textGlow','Text Glow'],['break','Break']].forEach(function (item) {
      var b=button(tabs,item[1],function () { display(item[0]); });
      b.dataset.effect=item[0];
    });
    display(effectTab);
  }
  function buildGridEffect(parent) {
    var card=surface(parent,'Grid Reveal'), o=gridEffect, frame;
    card.classList.add('pixel-scan','grid-effect');
    var canvas=el('canvas'), ctx=canvas.getContext('2d'), art=el('canvas'), g=art.getContext('2d');
    canvas.width=art.width=720;canvas.height=art.height=252;
    canvas.setAttribute('aria-label','Grid fade preview on sample graphics');
    card.appendChild(canvas);
    var gradient=g.createLinearGradient(0,0,720,180);
    gradient.addColorStop(0,'#b3eee0');gradient.addColorStop(.5,'#a2bbff');gradient.addColorStop(1,'#ba9def');
    g.fillStyle=gradient;g.fillRect(0,0,720,252);
    g.fillStyle='#151929';g.font='900 126px "Inter Tight",sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('GOAT FX',360,132,630);
    function draw(progress,hide) {
      var layout=GoatFXTransitionData.gridLayout(720,252,1,Math.max(2,Math.min(8,Math.round(+o.density||4))),o.style);
      var soft=Math.min(1,Math.max(1/Math.max(1,+o.frames-1),+o.softness/100||0));
      ctx.fillStyle='#15171e';ctx.fillRect(0,0,720,252);
      ctx.fillStyle='#30343e';
      for(var x=8;x<720;x+=16)for(var y=8;y<252;y+=16)ctx.fillRect(x,y,2,2);
      layout.cells.forEach(function (cell) {
        var phase=o.reverse?1-cell.phase:cell.phase;
        if(hide && o.mode==='Show + Hide')phase=1-phase;
        var opacity=Math.min(1,Math.max(0,(progress-phase*(1-soft))/soft));
        var l=Math.round(cell.x*720/layout.cols),t=Math.round(cell.y*252/layout.rows);
        var w=Math.round((cell.x+1)*720/layout.cols)-l,h=Math.round((cell.y+1)*252/layout.rows)-t;
        ctx.globalAlpha=hide?1-opacity:opacity;
        ctx.drawImage(art,l,t,w,h,l,t,w,h);
      });
      ctx.globalAlpha=1;
    }
    function refresh(){cancelAnimationFrame(frame);draw(.55,o.mode==='Hide');}
    button(card,'Preview grid',function () {
      cancelAnimationFrame(frame);
      var start=performance.now(),duration=1000*Math.min(600,Math.max(2,+o.frames||2))/(data.fps||30);
      function tick(now) {
        if(!canvas.isConnected)return;
        var elapsed=now-start,both=o.mode==='Show + Hide',exit=both&&elapsed>duration+400;
        var progress=(exit?elapsed-duration-400:elapsed)/duration;
        draw(Math.min(progress,1),exit||o.mode==='Hide');
        if(progress<1||(both&&!exit))frame=requestAnimationFrame(tick);
        else frame=requestAnimationFrame(function hold(t){
          if(t-now>500)refresh();else if(canvas.isConnected)frame=requestAnimationFrame(hold);
        });
      }
      tick(start);
    });
    var group=fields(card);
    field(group,'mode',o,['Show','Hide','Show + Hide'],'Animation',refresh);
    field(group,'style',o,GoatFXTransitionData.gridStyles,'Grid style',refresh);
    [['frames','Frames per fade',2,600],['density','Grid density',2,8],['softness','Tile softness (%)',0,100]].forEach(function (spec) {
      var input=field(group,spec[0],o,null,spec[1],refresh);
      input.type='number';input.min=spec[2];input.max=spec[3];input.step=1;
    });
    field(group,'reverse',o,null,'Reverse order',refresh);
    field(group,'playhead',o,null,'Start at playhead');
    note(card,'Show starts at the in point. Hide ends at the out point.');
    button(card,'Apply Grid Reveal',function () {run('gridEffectApply',{options:o});},true);
    refresh();
  }
  var scan = {direction:'Right',frames:null,columns:100,rows:50,amount:200,glow:100,sound:true,volume:100,fadeIn:3,fadeOut:6,customColors:false,low:"#6534ce",mid:"#34eaff",high:"#dcff82",out:false,playhead:false};
  function buildPixelScan(parent) {
    var card = surface(parent,'Pixel Scan'), canvas = el('canvas'), ctx = canvas.getContext('2d'), frame;
    var fps = Number(data.fps) || 30;
    if (scan.frames === null) scan.frames = Math.round(fps*4);
    card.classList.add('pixel-scan');
    canvas.width = 720; canvas.height = 288;
    canvas.setAttribute('aria-label','Illustration of the scan');
    card.appendChild(canvas);
    var scrubRow=el('div','scan-scrub'), scrub=el('input'), counter=el('output');
    scrub.type='range';scrub.min=0;scrub.step=1;scrub.setAttribute('aria-label','Pixel Scan preview frame');
    scrubRow.appendChild(scrub);scrubRow.appendChild(counter);card.appendChild(scrubRow);
    function frameCount() { return Math.max(1,Math.min(600,Math.round(Number(scan.frames)||1))); }
    var emblem=new Image(), sample=engraving(), rim=el('canvas'), rimCtx=rim.getContext('2d');
    rim.width=720;rim.height=288;
    emblem.onload=function () { sample=engraving(); draw(scrub.value/frameCount()); };
    emblem.src='assets/goat-fx-logo-v1.png';
    var cue = new Audio('assets/pixel-scan-readout.wav');
    scrub.addEventListener('input',function () { cancelAnimationFrame(frame);cue.pause();draw(scrub.value/frameCount()); });
    cue.preservesPitch = false;
    function previewGain(progress) {
      var a=Math.max(0,Number(scan.fadeIn)||0), b=Math.max(0,Number(scan.fadeOut)||0);
      var total=Math.max(Number(scan.frames)||1,a+b);
      var gain=Math.min(1,Math.max(0,Number(scan.volume)||0)/100);
      return gain*Math.min(1,a ? progress*total/a : 1,b ? (1-progress)*total/b : 1);
    }
    var play = button(card,'Preview scan',function () {
      cue.pause();
      if (scan.sound) {
        var seconds = Math.max(1,Number(scan.frames)||1)/fps;
        cue.volume=previewGain(0);
        cue.currentTime = 0;
        var duration = Number.isFinite(cue.duration) ? cue.duration : 3.984898;
        cue.playbackRate = Math.max(.25,Math.min(4,duration/seconds));
        cue.play().catch(function () { feedback('Sound preview unavailable.',true); });
      }
      cancelAnimationFrame(frame);
      var start = performance.now(), previous=-1;
      function tick(now) {
        if (!canvas.isConnected) { cue.pause(); return; }
        var p = Math.min(1,(now-start)*fps/1000/Math.max(1,Math.min(600,Number(scan.frames)||24)));
        if (scan.sound) cue.volume=previewGain(p);
        var currentFrame=Math.round(p*frameCount());
        if(currentFrame!==previous)draw(p);
        previous=currentFrame;
        if (p < 1) frame = requestAnimationFrame(tick);
        else frame = requestAnimationFrame(function hold(t) {
          cue.pause();
          if (t-now>450) draw(.54);
          else if (canvas.isConnected) frame=requestAnimationFrame(hold);
        });
      }
      tick(start);
    });
    play.title = 'Replay the scan on the sample artwork';
    var group = fields(card);
    function refresh() { cancelAnimationFrame(frame); cue.pause(); draw(.54); }
    function number(key,label,min,max) {
      var input=field(group,key,scan,null,label,refresh);
      input.type='number'; input.min=min; input.max=max; input.step=1;
    }
    field(group,'direction',scan,['Right','Left','Down','Up'],'Direction',refresh);
    number('frames','Duration (frames)',1,600);
    number('columns','Horizontal blocks',1,1000);
    number('rows','Vertical blocks',1,1000);
    number('amount','Turbulence',0,1000);
    number('glow','Glow (%)',0,500);
    field(group,'out',scan,null,'Scan out',refresh);
    field(group,'playhead',scan,null,'Start at playhead');
    field(group,'sound',scan,null,'Glitchy readout sound',function () {
      audioFields.hidden=!scan.sound;
      refresh();
    });
    var audioFields=el('div');
    card.appendChild(audioFields);
    audioFields.hidden=!scan.sound;
    group=fields(audioFields);
    number('volume','Volume (%)',0,100);
    number('fadeIn','Fade in (frames)',0,600);
    number('fadeOut','Fade out (frames)',0,600);
    var custom = field(card,'customColors',scan,null,'Custom scan colors',refresh);
    var colors = fields(card);
    [['low','Shadows'],['mid','Midtones'],['high','Highlights']].forEach(function (entry) {
      var key=entry[0], name=entry[1], wrap=el('div','field'), row=el('div','scan-color-row');
      var hex=el('input');
      wrap.appendChild(el('span','',name));
      wrap.appendChild(row);
      colors.appendChild(wrap);
      var swatch=button(row,'',async function () {
        var selected=await run('color',{hex:scan[key]});
        if (typeof selected==='string') { choose(selected); hex.value=scan[key]; }
      });
      swatch.title='Choose '+name.toLowerCase();
      swatch.setAttribute('aria-label',swatch.title);
      swatch.style.background=scan[key];
      hex.type='text'; hex.dataset.key=key; hex.value=scan[key];
      hex.setAttribute('aria-label',name+' hex color');
      hex.title='Six-digit hex color, with or without #';
      hex.spellcheck=false;
      row.appendChild(hex);
      function choose(value) {
        var digits=value.trim().replace(/^#/,'');
        if (!/^[0-9a-f]{6}$/i.test(digits)) return;
        scan[key]='#'+digits.toUpperCase();
        swatch.style.background=scan[key];
        custom.checked=scan.customColors=true;
        refresh();
      }
      hex.addEventListener('input',function () { choose(hex.value); });
      hex.addEventListener('blur',function () { hex.value=scan[key]; });
      hex.addEventListener('keydown',function (e) { if (e.key==='Enter') hex.blur(); });
    });
    note(card,'Turn off custom colors to restore Colorama.');
    button(card,'Apply Pixel Scan',function () {
      cue.pause();
      var options=Object.assign({},scan);
      if (scan.sound && location.protocol==='file:') options.extensionRoot=decodeURIComponent(new URL('.',location.href).pathname);
      run('pixelScanApply',{options:options});
    },true);
    refresh();

    // Cache the fine engraving once. The scan samples it again at displaced coordinates.
    function engraving() {
      var art=el('canvas'), g=art.getContext('2d');
      art.width=720; art.height=288;
      g.translate(360,144);
      var paper=g.createLinearGradient(-264,-110,260,110);
      paper.addColorStop(0,'#e5ecd6');paper.addColorStop(.48,'#a6c7b6');paper.addColorStop(1,'#f7e9c6');
      g.fillStyle=paper;g.fillRect(-270,-120,540,240);
      g.strokeStyle='#244e46';g.lineWidth=2.5;g.strokeRect(-260,-110,520,220);
      g.lineWidth=1;g.strokeRect(-255,-105,510,210);
      function rose(x,y,r,count) {
        g.save();g.translate(x,y);
        g.lineWidth=.7;
        for(var i=0;i<count;i++){
          g.rotate(Math.PI*2/count);g.beginPath();
          g.ellipse(r*.46,0,r*.54,r*.25,0,0,Math.PI*2);g.stroke();
        }
        g.restore();
      }
      g.lineWidth=.65;g.globalAlpha=.54;
      for(var j=-20;j<=20;j++){
        g.beginPath();
        for(var k=-250;k<=250;k+=2)g.lineTo(k,j*4.55+7*Math.sin(k/10+j*.65)+3*Math.sin(k/4-j*.15));
        g.stroke();
      }
      g.globalAlpha=1;
      g.textAlign='center';g.textBaseline='middle';
      [-1,1].forEach(function(side){
        var x=side*176;
        rose(x,0,69,48);
        g.fillStyle='#183e39';g.beginPath();g.arc(x,0,43,0,Math.PI*2);g.fill();
        g.fillStyle='#e1ecd2';g.font='bold 50px Georgia,serif';g.fillText('FX',x,3);
        g.fillStyle='#e1ecd2';g.fillRect(x-56,74,112,20);
        g.fillStyle='#163c31';g.font='bold 14px monospace';g.fillText('G 024 096 A',x,85);
        g.font='bold 16px Georgia,serif';g.fillText('G O A T',x,-84);
      });
      g.fillStyle='#cfe1c5';g.beginPath();g.arc(0,0,104,0,Math.PI*2);g.fill();
      rose(0,0,104,94);
      g.fillStyle='#193b36';g.beginPath();g.arc(0,0,80,0,Math.PI*2);g.fill();
      g.strokeStyle='#cadaac';g.stroke();
      if (emblem.naturalWidth) {
        g.filter='brightness(0) invert(1)';g.drawImage(emblem,-76,-76,152,152);
      } else {
        g.fillStyle='#e6eed4';g.font='bold 94px Georgia,serif';g.fillText('G',0,6);
      }
      return art;
    }

    function draw(progress) {
      var frames=frameCount(), index=Math.round(progress*frames);
      scrub.max=frames; scrub.value=index; counter.textContent=index+' / '+frames;
      var vertical=/Up|Down/.test(scan.direction), reverse=/Left|Up/.test(scan.direction);
      var length=vertical?288:720, span=vertical?720:288;
      var size=length/Math.max(1,Math.min(1000,(vertical?scan.rows:scan.columns)||1));
      var step=span/Math.max(1,Math.min(1000,(vertical?scan.columns:scan.rows)||1));
      var t=index/frames, front=t*length, noise=Math.min(1000,Math.max(0,+scan.amount||0))*.19*Math.sin(Math.PI*t);
      var palette=scan.customColors ? [scan.low,scan.mid,scan.high] : ['#9964ff','#43faff','#bcff42'];
      function hash(n) { var k=Math.sin(n*12.9898+78.233)*43758.5453;return k-Math.floor(k); }
      function box(x,y,width,height) {
        if(reverse)x=length-x-width;
        return vertical?[y,x,height,width]:[x,y,width,height];
      }
      ctx.fillStyle='#10151b';ctx.fillRect(0,0,720,288);
      ctx.fillStyle='#283039';
      for(var j=0;j<288;j+=16)for(var k=0;k<720;k+=16)ctx.fillRect(k,j,1.5,1.5);
      ctx.save();ctx.beginPath();
      var cells=[];
      for(var i=0;i*step<span;i++){
        var y=i*step, n=i+Math.floor(front/size)*251;
        var turbulence=(hash(n)-.5)*1.45+.34*Math.sin(i*1.7+t*21)+.21*Math.sin(i*.53+t*10);
        var edge=Math.max(0,Math.min(length,Math.round((front+noise*turbulence)/size)*size));
        if(t===1)edge=length;
        var x=scan.out?edge:0, w=scan.out?length-edge:edge;
        if(w>0)ctx.rect.apply(ctx,box(x,y,w,step+.25));
        if(t===0||t===1)continue;
        for(var d=0;d<5;d++){
          if(d&&hash(n+d*83)>.56/d)continue;
          var cell=box(edge+(scan.out?d:-1-d)*size,y,size,step);
          if(cell[0]+cell[2]<90||cell[0]>630||cell[1]+cell[3]<24||cell[1]>264)continue;
          cells.push({r:cell,seed:hash(n+d*27),near:d===0});
        }
      }
      ctx.clip();ctx.drawImage(sample,0,0);
      // Refract the engraving under the rim, leaving the body of each cell transparent.
      ctx.beginPath();
      cells.forEach(function(c){ctx.rect.apply(ctx,c.r);});
      ctx.clip();ctx.globalAlpha=.68;ctx.drawImage(sample,reverse?-16:16,vertical?9:2);
      ctx.restore();
      var glow=Math.min(5,Math.max(0,+scan.glow/100));
      rimCtx.clearRect(0,0,720,288);
      rimCtx.save();rimCtx.beginPath();rimCtx.rect(90,24,540,240);rimCtx.clip();
      cells.forEach(function(c){
        var r=c.r, seed=c.seed;
        rimCtx.fillStyle=rimCtx.strokeStyle=palette[Math.floor(seed*3)];
        rimCtx.globalAlpha=c.near ? .93 : .52;
        rimCtx.lineWidth=c.near?1.6:1;
        rimCtx.strokeRect.apply(rimCtx,r);
        if(c.near&&seed>.77){rimCtx.globalAlpha=.66;rimCtx.fillRect.apply(rimCtx,r);}
        rimCtx.fillStyle=palette[0];rimCtx.fillRect(r[0]-1,r[1],1.4,r[3]);
      });
      rimCtx.restore();
      ctx.save();ctx.globalCompositeOperation='lighter';
      if(glow>0){
        ctx.globalAlpha=Math.min(1,.65*glow);ctx.filter='blur(8px)';ctx.drawImage(rim,0,0);
        ctx.globalAlpha=Math.min(1,.43*glow);ctx.filter='blur(21px)';ctx.drawImage(rim,0,0);
      }
      ctx.filter='none';ctx.globalAlpha=1;ctx.drawImage(rim,0,0);ctx.restore();
    }
  }
  function buildPresets(parent) {
    var header = el('div', 'workspace-heading preset-heading');
    header.appendChild(el('h1')); parent.appendChild(header);
    var sections = el('div', 'preset-sections');
    sections.setAttribute('role','group'); sections.setAttribute('aria-label','Preset collection'); parent.appendChild(sections);
    [['text','Text animations'],['transitions','Transitions'],['effects','Effects'],['fonts','Font Pairings']].forEach(function (v) {
      var tab = button(sections, v[1], function () { openPresetSection(v[0]); });
      tab.dataset.section = v[0];
      if (v[0] === 'text' || v[0] === 'fonts') {
        tab.setAttribute('aria-label',v[1]);
        tab.dataset.compact = v[0] === 'text' ? 'Text' : 'Fonts';
      }
    });
    buildPresetSizing(parent);
    buildPresetCollection(parent, false);
  }
  function openPresetSection(section, refresh) {
    presetSection = section;
    if (workspace !== 'Presets') { navigate('Presets'); return; }
    if (!refresh && currentView.querySelector('.preset-collection').dataset.collection === section) { return; }
    if (window.GoatFXSelects) { GoatFXSelects.close(); }
    buildPresetCollection(currentView, true);
    placePreview(true); updateCapabilities(); GoatFXPreview.refresh();
  }
  function buildPresetCollection(parent, animate) {
    var title = {text:'Text presets', transitions:'Transitions', effects:'Effects', fonts:'Font Pairings'}[presetSection];
    var old = parent.querySelector('.preset-collection'), body = el('div', 'preset-collection');
    var header = parent.querySelector('.preset-heading'), sections = parent.querySelector('.preset-sections');
    var scrollArea = $('scroll-area'), scrollTop = scrollArea.scrollTop;
    body.dataset.collection = presetSection;
    if (old) {
      GoatFXPreview.pause();
      if (old.contains($('live'))) { scrollArea.appendChild($('live')); }
      GoatFXMotion.release(old);
    }
    if (presetSection === 'fonts') { GoatFXFontPairings.build(body, true); }
    else if (presetSection === 'transitions') { GoatFXTransitions.build(body); }
    else if (presetSection === "effects") { buildEffects(body); }
    else { buildTextPresets(body); }
    header.querySelector('h1').textContent = title;
    sections.querySelectorAll('button').forEach(function (tab) {
      tab.setAttribute('aria-pressed', String(tab.dataset.section === presetSection));
    });
    if (old) { old.replaceWith(body); } else { parent.appendChild(body); }
    scrollArea.scrollTop = scrollTop;
    if (animate) {
      // The collection owns this entrance; the surrounding workspace stays in place.
      GoatFXMotion.prepare(parent);
      GoatFXMotion.settleForFocus(header); GoatFXMotion.settleForFocus(sections);
      GoatFXMotion.enterCollection(body);
    }
  }
  function buildTextPresets(parent) {
    var previewStudio = details(parent, 'Preview studio'); previewStudio.className = 'gallery-preview';
    var categoryBar = el('div', 'categories preset-categories'); categoryBar.setAttribute('role','group'); categoryBar.setAttribute('aria-label','Preset categories'); parent.appendChild(categoryBar);
    var tools = el('div', 'library-tools'), search = el('input'); search.type = 'search'; search.placeholder = 'Search text presets…'; search.value = query; search.setAttribute('aria-label','Search presets'); tools.appendChild(search);
    var tag = el('select'); ['All','Favorites','Entrance','Exit','Loop','Distortion','3D','Minimal'].forEach(function (v) { tag.appendChild(el('option','',v)); }); tag.value = filter; tag.title = 'Filter presets'; tools.appendChild(tag); parent.appendChild(tools);
    var layout = el('div', 'library preset-library'), grid = el('div', 'preset-grid'); layout.appendChild(grid); parent.appendChild(layout);
    var categories = ['All','Clean Typography','Bold Motion','Digital Effects','Cinematic','Creative Loops'];
    categories.forEach(function (name) { var b = button(categoryBar, name, function () { category = name; buildGrid(); Array.from(categoryBar.children).forEach(function (child) { child.classList.toggle('selected', child === b); child.setAttribute('aria-pressed', child === b ? 'true' : 'false'); }); }); b.classList.toggle('selected', category === name); b.setAttribute('aria-pressed', category === name ? 'true' : 'false'); });
    function buildGrid() {
      if (settings) { settings.hidden = true; }
      GoatFXMotion.beforeUpdate(grid); grid.textContent = '';
      var matches = data.library.filter(function (item) { return (category === 'All' || item.category === category) && (filter === 'All' || filter === 'Favorites' && item.favorite || filter !== 'Favorites' && item.tags.indexOf(filter) >= 0) && (item.name+' '+item.description+' '+item.tags).toLowerCase().indexOf(query.toLowerCase()) >= 0; });
      matches.forEach(function (item) {
        var card = el('article', 'preset-card'); card.dataset.id = item.id;
        var preview = button(card, '', function () { selectPreset(item, true); }); preview.className = 'preset-preview'; preview.setAttribute('aria-label', 'Preview ' + item.name + '. Double-click to apply at the start of selected text layers.');
        preview.setAttribute('aria-expanded','false');
        var canvas = el('canvas'); canvas.dataset.id = item.id; preview.appendChild(canvas);
        preview.addEventListener('dblclick', function () { selectPreset(item, true); applyAtLayerEdge('in'); });
        var title = el('div', 'preset-title'); card.appendChild(title);
        var name = button(title, item.name, function () { selectPreset(item, true); }); name.className = 'preset-name'; name.title = item.name; name.addEventListener('dblclick', function () { selectPreset(item, true); applyAtLayerEdge('in'); });
        var settingsButton = button(title, '', function () {
          if (selectedId !== item.id || !card.classList.contains('selected')) selectPreset(item, false);
          var panel = settings.querySelector('details');
          panel.open = true;
          panel.querySelector('summary').focus({preventScroll:true});
          settings.scrollIntoView({block:'start'});
        });
        settingsButton.className = 'preset-options';
        settingsButton.title = 'Settings for ' + item.name;
        settingsButton.setAttribute('aria-label', settingsButton.title);
        settingsButton.setAttribute('aria-controls', 'preset-settings');
        settingsButton.appendChild(icon('color'));
        var star = button(title, item.favorite ? '★' : '☆', async function () {
          if (!await run('favorite', {id:item.id}, 'Favorite updated.')) return;
          item.favorite = !item.favorite;
          star.textContent = item.favorite ? '★' : '☆';
          star.setAttribute('aria-pressed', String(item.favorite));
          if (filter === 'Favorites' && !item.favorite) buildGrid();
        });
        star.className = 'favorite'; star.title = 'Toggle favorite for ' + item.name;
        star.setAttribute('aria-label', star.title); star.setAttribute('aria-pressed', String(item.favorite));
        var edges = el('div', 'preset-edges'); edges.setAttribute('role','group'); edges.setAttribute('aria-label','Apply ' + item.name + ' to selected text'); card.appendChild(edges);
        [['In','in','layer start'],['Out','out','layer end'],['Both','both','layer start and end']].forEach(function (choice) {
          var b = button(edges, choice[0], function () { if (selectedId !== item.id) { selectPreset(item, false); } applyAtLayerEdge(choice[1]); });
          b.dataset.edgeTiming = choice[1]; b.title = 'Apply ' + item.name + ' at ' + choice[2] + ' using the current duration';
        });
        grid.appendChild(card);
      });
      if (!matches.length) { grid.appendChild(el('p', 'empty', 'No presets match these filters.')); }
      if (grid.isConnected) { GoatFXPreview.refresh(); }
    }
    search.addEventListener('input', function () { query = search.value; buildGrid(); }); tag.addEventListener('change', function () { filter = tag.value; buildGrid(); }); buildGrid();
    var settings = el('section'); settings.id = 'preset-settings'; settings.hidden = true; parent.appendChild(settings);
  }
  function renderPresetSettings(parent) {
    parent = parent || $('preset-settings'); if (!parent) { return; } GoatFXMotion.beforeUpdate(parent); parent.textContent = ''; parent.dataset.studio = 'true';
    var item = libraryItem(selectedId) || activePreset(), section = surface(parent, item.name);
    section.querySelector('h3').title = item.description || '';
    var compatibility = details(section, 'Compatibility & settings'); note(compatibility, item.compatibility); addOptions(compatibility, activePreset().controls);
    button(section, 'Edit text, timing & typography →', function () { config.animateMode = 'text'; navigate('Animate'); }); studioActions(section);
    var save = details(section, 'Save this setup as a preset'), name = el('input'); name.value = 'My text preset'; name.maxLength = 60; name.setAttribute('aria-label','Saved preset name'); save.appendChild(name);
    button(save, 'Save as Preset', async function () { if (await run('savePreset', {name:name.value, options:copy(options)}, 'Preset saved.')) { await refreshLibrary(); } });
    updateCapabilities();
  }
  function placePreview(quiet) {
    var parent = currentView, live = $('live'), sizeFooter = $('preset-size-footer'), showSize = workspace === 'Presets' && presetSection !== 'effects';
    if (sizeFooter) { sizeFooter.hidden = !showSize; }
    document.querySelector('footer').classList.toggle('has-preview-size', showSize);
    if (workspace === 'Presets' && presetSection === 'text') { parent.querySelector('.gallery-preview').appendChild(live); }
    else if (workspace === 'Animate' && config.animateMode === 'layers') { parent.querySelector('.animate-layout').appendChild(live); }
    else { $('scroll-area').appendChild(live); }
    var show = !((workspace !== 'Animate' || config.animateMode === 'universal') && (workspace !== 'Presets' || presetSection !== 'text'));
    if (quiet) { live.hidden = !show; } else { GoatFXMotion.setVisible(live, show); }
  }
  function renderWorkspace() {
    if (!data) { return; }
    GoatFXReorder.finish();
    if (window.GoatFXSelects) { GoatFXSelects.close(); }
    // Each workspace owns its controls, so async jobs never rebuild another workspace.
    var parent = currentView, live = $('live');
    if (!parent) { return; }
    GoatFXMotion.beforeUpdate(parent); $('scroll-area').appendChild(live); parent.textContent = '';
    GoatFXMotionStudio.stop();
    ({'Quick Actions':buildQuick, 'Master Export':GoatFXMasterExport.build, ClipDrop:buildClipDrop, Comps:buildComps, Animate:buildAnimate, 'Universal Motion':function(p){GoatFXMotionStudio.build(p,function(){openPresetSection('transitions');});}, Presets:buildPresets, 'Type Nepali':GoatFXNepali.build, Captions:GoatFXCaptions.build, 'FETCH Anything':GoatFXYoutube.build})[workspace](parent);
    placePreview(); updateCapabilities(); GoatFXPreview.refresh();
  }
  function positionSelection(snap) {
    var nav = $('navigation'), active = nav.querySelector('[aria-current=page]'), highlight = nav.querySelector('.nav-selection');
    if (!active || !highlight) { return; }
    GoatFXMotion.selection(highlight, {x:active.offsetLeft,y:active.offsetTop,w:active.offsetWidth,h:active.offsetHeight}, snap === true || !!(snap && snap.type === 'resize'));
  }
  function navigate(name) {
    if (!data || (workspace === name && currentView)) { return; }
    GoatFXReorder.finish();
    if (window.GoatFXSelects) { GoatFXSelects.close(); }
    if (workspace === 'Presets') showPresetControls(null);
    GoatFXMotion.hideTooltip(); GoatFXMotion.depart($('scroll-area')); GoatFXMotion.prepare($('scroll-area'));
    if (navigationAnimation) { navigationAnimation.cancel(); navigationAnimation = null; }
    $('scroll-area').appendChild($('live'));
    if (currentView) {
      workspaceScroll[workspace] = $('scroll-area').scrollTop;
      currentView.hidden = true; currentView.setAttribute('aria-hidden','true'); currentView.remove();
    }
    GoatFXMotionStudio.stop();
    workspace = name; document.body.dataset.workspace = name;
    basic = name === 'Animate' && config.animateMode === 'layers' ? motionPreviewId() : null;
    if (name !== 'Animate' && name !== 'Presets') { GoatFXPreview.pause(); }
    document.querySelectorAll('#navigation button').forEach(function (b) {
      var selected = b.textContent === name; b.setAttribute('aria-pressed',String(selected));
      if (selected) { b.setAttribute('aria-current','page'); b.scrollIntoView({block:'nearest',inline:'nearest'}); } else { b.removeAttribute('aria-current'); }
    });
    var fresh = !workspaceViews[name];
    currentView = workspaceViews[name] || el('div','workspace-view'); workspaceViews[name] = currentView;
    currentView.id = 'view-' + name.toLowerCase().replace(/ /g,'-'); currentView.setAttribute('role','region'); currentView.setAttribute('aria-label',name);
    currentView.hidden = false; currentView.removeAttribute('aria-hidden'); $('workspace').appendChild(currentView);
    // Modules with their own asynchronous state refresh it on re-entry.
    if (fresh || /^(Captions|Master Export|Universal Motion)$/.test(name) || (name === 'Animate' && config.animateMode === 'universal')) { renderWorkspace(); }
    else {
      if (name === 'Presets' && currentView.querySelector('.preset-collection').dataset.collection !== presetSection) { buildPresetCollection(currentView, false); }
      placePreview(); updateCapabilities(); GoatFXPreview.refresh();
    }
    $('scroll-area').scrollTop = workspaceScroll[name] || 0; positionSelection();
    // Shared entrances own each visual branch; the viewport backdrop stays anchored.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && currentView.animate) {
      navigationAnimation = GoatFXMotion.enter($('scroll-area'));
    }
  }
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addListener(function () { if (reducedMotion.matches && navigationAnimation) { navigationAnimation.cancel(); navigationAnimation = null; } });
  window.addEventListener('resize', positionSelection);
  $('navigation').addEventListener('keydown', function (event) {
    if (['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].indexOf(event.key) < 0 || event.target.tagName !== 'BUTTON') { return; }
    event.preventDefault();
    var buttons = Array.prototype.slice.call(this.querySelectorAll('button')), index = buttons.indexOf(event.target);
    index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length-1 : (index + (/Right|Down/.test(event.key) ? 1 : -1) + buttons.length) % buttons.length;
    buttons[index].focus(); buttons[index].click();
  });
  function searchAll() {
    var q = $('global-search').value.toLowerCase().trim(), results = $('search-results'); if (!q) { GoatFXMotion.setVisible(results,false); } results.textContent = ''; GoatFXMotion.setVisible(results,!!q); if (!q || !data) { return; }
    function result(label, fn) { button(results, label, function () { GoatFXMotion.setVisible(results,false); $('global-search').value = ''; fn(); }); }
    if ('auto captions transcript srt vtt'.indexOf(q) >= 0) {
      result('ClipDrop · Auto Captions', function () {
        navigate('ClipDrop');
        var captions = currentView.querySelector('.auto-captions');
        captions.open = true;
        captions.scrollIntoView({block:'start'});
      });
    }
    if ('master export render mp4 mov prores h.264 alpha audio png'.indexOf(q) >= 0) result('Workspace · Master Export', function () { navigate('Master Export'); });
    if ('clipdrop clip drop paste replace swap remove bg restore'.indexOf(q) >= 0) { result('Tool · ClipDrop', function () { navigate('ClipDrop'); }); }
    if ('type nepali type roman unicode preeti pretti'.indexOf(q) >= 0) { result('Tool · Type Nepali', function () { navigate('Type Nepali'); }); }
    data.actions.filter(function (id) { return id.toLowerCase().indexOf(q) >= 0; }).forEach(function (id) { result('Action · ' + id, function () { if (/^(Fade|Slide|Pop)/.test(id)) { config.animateMode = 'layers'; config.motion = id; } navigate(actionTab(id)); }); });
    ['Typography','Timing','Advanced','Style'].filter(function (s) { return s.toLowerCase().indexOf(q) >= 0; }).forEach(function (s) { result('Tool · ' + s, function () { config.animateMode = 'text'; navigate('Animate'); var d = $(s.toLowerCase()); $('text-options').open = true; d.open = true; d.scrollIntoView({block:'start'}); }); });
    [['pixel','Pixel Scan'],['grid','Grid Reveal'],['slice','UI Slicer'],['glass','Liquid Glass'],['textGlow','Text Glow'],['break','Break']].forEach(function(item) {
      if ((item[1]+' effect'+(item[0]==='break'?' shatter crumble fragments glass mask':item[0]==='grid'?' fade in out show hide':item[0]==='slice'?' mask screenshot split layers':'')).toLowerCase().indexOf(q)>=0) {
        result('Effect · '+item[1],function () { effectTab=item[0];openPresetSection('effects',true); });
      }
    });
    GoatFXTransitionData.catalog.filter(function (p) { return (p.name+' transition').toLowerCase().indexOf(q) >= 0; }).forEach(function (p) { result('Transition · ' + p.name, function () { openPresetSection('transitions'); GoatFXTransitions.select(p.id); }); });
    GoatFXMotionData.catalog.filter(function(p){return (p.name+' '+p.category).toLowerCase().indexOf(q)>=0;}).slice(0,12).forEach(function(p){result('Universal Motion · '+p.name,function(){navigate('Universal Motion');GoatFXMotionStudio.select(p.id);});});
    data.library.filter(function (p) { return (p.name+' '+p.tags).toLowerCase().indexOf(q) >= 0; }).slice(0,20).forEach(function (p) { result('Preset · ' + p.name, function () { query = ''; category = 'All'; filter = 'All'; openPresetSection('text', true); selectPreset(p,true); }); });
    if (!results.children.length) { note(results, 'No matches'); }
  }
  async function initialize() {
    if (initializing) { return; }
    initializing = true;
    if (retryConnection) { retryConnection.remove(); retryConnection = null; }
    $('connection').textContent = 'Connecting to After Effects…';
    feedback('Connecting to After Effects…');
    try {
      var reply = await GoatFXBridge.call('init'); if (!reply.ok) { throw new Error(reply.error || 'Could not initialize host'); }
      data = reply.value; options = data.options; selectedId = options.preset;
      // Start each panel session with the chosen composition defaults.
      config.duration = data.keyframeDuration;
      $('connection').textContent = data.status;
      var navIcons = {'Quick Actions':'navQuick','Master Export':'navExport',ClipDrop:'navClipDrop','FETCH Anything':'navFetch',Presets:'navPresets',Comps:'navComps',Animate:'navAnimate','Universal Motion':'navMotion','Type Nepali':'navNepali',Captions:'navCaptions'};
      ['Quick Actions','ClipDrop','FETCH Anything','Presets','Comps','Animate','Universal Motion','Captions','Type Nepali','Master Export'].forEach(function (name) { var b = button($('navigation'), '', function () { navigate(name); }); b.dataset.tileId = name === 'Type Nepali' ? 'Nepali Type' : name; b.setAttribute('aria-label',name); b.title = name; b.appendChild(icon(navIcons[name])); b.appendChild(el('span','',name)); });
      var selection = el('span','nav-selection'); selection.setAttribute('aria-hidden','true'); $('navigation').appendChild(selection); GoatFXMotion.scene($('navigation'),true);
      GoatFXReorder.attach($('navigation'), 'navigation', function () { positionSelection(true); });
      GoatFXPreview.bind(function () { return {options:previewOptions(),fps:data.fps,main:$('live-canvas'),sample:$('sample').value,timeline:$('progress'),scrub:scrub,progress:pausedProgress,cardOptions:cardOptions}; });
      GoatFXYoutube.start();
      navigate('Quick Actions'); feedback('Ready', false, reply.notices);
    } catch (error) {
      $('scroll-area').appendChild($('live'));
      $('navigation').textContent = ''; $('workspace').textContent = '';
      data = null; currentView = null; workspaceViews = {};
      $('connection').textContent = 'After Effects connection unavailable';
      feedback(error.message, true);
      retryConnection = button($('workspace'), 'Retry connection', initialize);
    } finally { initializing = false; }
  }
  $('global-search').addEventListener('input', searchAll);
  $('global-search').addEventListener('keydown', function (e) { if (e.key === 'Escape') { GoatFXMotion.setVisible($('search-results'),false); } });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('global-search').focus(); $('global-search').select(); }
  });
  $('refresh').addEventListener('click', refreshStatus);
  $('play').addEventListener('click', function () { scrub = null; GoatFXPreview.play(); });
  $('replay').addEventListener('click', function () { scrub = null; GoatFXPreview.play(); });
  $('pause').addEventListener('click', function () { pausedProgress = Number($('progress').value) / 100; GoatFXPreview.pause(); });
  $('progress').addEventListener('input', function () { GoatFXPreview.pause(); scrub = Number($('progress').value) / 100; GoatFXPreview.refresh(); });
  $('sample').addEventListener('input', function () { GoatFXPreview.refresh(); });
  $('reset-preview').addEventListener('click', function () { GoatFXPreview.pause(); $('sample').value = 'GOAT FX'; scrub = null; pausedProgress = 1; GoatFXPreview.refresh(); });
  window.addEventListener('focus', refreshStatus);
  if (document.fonts) { document.fonts.ready.then(function () { GoatFXPreview.refresh(); }); }
  initialize();
}());
