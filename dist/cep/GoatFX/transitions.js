(function () {
  'use strict';
  var catalog = GoatFXTransitionData.catalog, current = catalog[0], frames = 12, view;

  var sounds = {};
  var push = {direction:'left', blur:0, fadeIn:0};

  // A separate illustration per card keeps the previews identifiable at rest.
  function scene(index, incoming) {
    var cool = incoming, x = 60 + index * 47, y = 56 + index % 2 * 18;
    var sun = cool ? 320 - x : x;
    return '<svg aria-hidden="true" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" class="shot-' + (cool?'b':'a') + '">' +
      '<circle cx="'+sun+'" cy="'+y+'" r="42" fill="#fff" opacity=".13"/>' +
      '<circle cx="'+sun+'" cy="'+y+'" r="29" fill="'+(cool?'#e3f5ff':'#fff2c0')+'"/>' +
      (cool ? '<path fill="#51769a" d="M0 144L70 72 105 98 188 36 260 110 320 74V180H0Z"/>' +
        '<path fill="#cae2ed" d="M136 75L188 36 222 71 191 57 177 71 174 62Z"/>' +
        '<path fill="#223b62" d="M0 92L135 151 250 94 320 123V180H0Z"/>' +
        '<path fill="#101e38" d="M0 144L75 122 194 174 320 119V180H0Z"/>' :
        '<path fill="#c86557" d="M0 105Q65 69 145 108T320 88V180H0Z"/>' +
        '<path fill="#853e53" d="M0 150Q77 133 172 98T320 129V180H0Z"/>' +
        '<path fill="#432a43" d="M0 109Q90 113 161 148T320 132V180H0Z"/>') + '</svg>';
  }

  var flash = {stills:3, hold:10, crop:145, noise:40, sound:true};

  function flashArt() {
    return '<span class="flash-art">' + [0,1,2].map(function (i) {
      return '<span class="flash-print">' + scene([1,3,2][i],i===1) + '</span>';
    }).join('') + '</span>';
  }

  function playFlash(card) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var prints = card.querySelectorAll('.flash-print'), duration = 720 * flash.stills;
    prints.forEach(function (print, i) {
      print.getAnimations().forEach(function (animation) { animation.cancel(); });
      if (i >= flash.stills) return;
      var from = i % 2 ? '10%' : '-10%', zoom = flash.crop / 100;
      var position = 'translateX(0) scale(' + zoom + ')';
      print.animate([
        {opacity:0,offset:0},
        {opacity:1,transform:'translateX('+from+') scale('+zoom+')',filter:'brightness(2) blur(2px)',offset:i/flash.stills,easing:'cubic-bezier(.12,.8,.2,1)'},
        {opacity:1,transform:position,filter:'none',offset:(i+.65)/flash.stills},
        {opacity:1,transform:position,filter:'none',offset:(i+.98)/flash.stills},
        {opacity:0,offset:(i+1)/flash.stills},
        {opacity:0,offset:1}
      ], {duration:duration});
    });
  }

  function flashExtensionRoot() {
    try {
      var path = new CSInterface().getSystemPath(SystemPath.EXTENSION);
      if (path && path !== 'undefined') return path;
    } catch (error) { /* The panel URL also resolves when CEP preloads the host. */ }
    if (location.protocol === 'file:') return decodeURIComponent(new URL('.', location.href).pathname);
    return '';
  }

  function buildFlash(body) {
    var box = body.querySelector('.flash-settings');
    box.innerHTML = '<button type="button" class="push-replay" aria-label="Replay Flash Slide" title="Replay Flash Slide"><span class="preset-preview">' + flashArt() + '</span></button>' +
      '<div class="flash-count" role="group" aria-label="Still count"><button type="button" data-count="2">2 stills</button><button type="button" data-count="3">3 stills</button></div>' +
      '<label>Frames per still<input name="hold" type="number" min="4" max="40" step="1" required></label>' +
      '<label class="flash-range">Detail zoom<input name="crop" type="range" min="120" max="200" aria-label="Detail zoom"><span aria-hidden="true"></span></label>' +
      '<label class="flash-range">Noise<input name="noise" type="range" min="0" max="100" aria-label="Noise"><span aria-hidden="true"></span></label>' +
      '<label class="check flash-sound"><input type="checkbox" name="sound">Shutter + printer sounds</label>';
    function refresh() {
      box.querySelectorAll('[data-count]').forEach(function (button) {
        button.setAttribute('aria-pressed',String(Number(button.dataset.count) === flash.stills));
      });
      box.querySelectorAll('input[type=range]').forEach(function (range) {
        range.nextElementSibling.textContent = flash[range.name] + (range.name === 'crop' ? '%' : '');
      });
      body.querySelector('[role=status]').textContent = '';
      if (current.id === 'flashSlide') updateHint();
    }
    box.querySelector('.push-replay').addEventListener('click',function () { playFlash(box); });
    box.querySelectorAll('[data-count]').forEach(function (button) {
      button.addEventListener('click',function () {
        flash.stills = Number(button.dataset.count);
        refresh();playFlash(box);
      });
    });
    box.querySelectorAll('input').forEach(function (input) {
      if (input.type === 'checkbox') input.checked = flash.sound;
      else input.value = flash[input.name];
      input.addEventListener('input',function () {
        if (input.validity.valid) flash[input.name] = input.type === 'checkbox' ? input.checked : input.valueAsNumber;
        refresh();
      });
      if (input.name === 'crop') input.addEventListener('change',function () { playFlash(box); });
    });
    refresh();
  }

  var gridSettings={style:'Scatter',density:4,lines:true}, gridInfo={};
  function gridPreview(card,play) {
    var area=card.querySelector('.preset-preview'), detail=card.classList.contains('film-settings');
    var info=detail?gridInfo:{}, w=info.width||1920, h=info.height||1080, aspect=info.aspect||1;
    var layout=GoatFXTransitionData.gridLayout(w,h,aspect,gridSettings.density,gridSettings.style);
    var settings=film.gridReveal || {amount:85,frames:24};
    var duration=settings.frames*1000/(info.fps||30);
    var animate=play && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var stage=document.createElement('span');
    stage.className='grid-stage';
    if (detail) {
      stage.style.aspectRatio=w*aspect/h;
      stage.style.maxWidth=(200*w*aspect/h)+'px';
      card.querySelector('.grid-info').textContent=layout.cols+' × '+layout.rows+' tiles · '+(info.width?w+' × '+h:'Auto fit');
    }
    stage.innerHTML=scene(0,false);
    layout.cells.forEach(function (cell) {
      var tile=document.createElement('span');
      tile.className='grid-cell';
      tile.style.cssText='left:'+100*cell.x/layout.cols+'%;top:'+100*cell.y/layout.rows+'%;width:'+(100/layout.cols)+'%;height:'+(100/layout.rows)+'%';
      tile.innerHTML=scene(3,true)+'<i></i>';
      var shot=tile.firstChild;
      shot.style.cssText='height:'+100*layout.rows+'%;width:'+100*layout.cols+'%;left:'+(-100*cell.x)+'%;top:'+(-100*cell.y)+'%;opacity:1';
      var flash=tile.lastChild;
      var step=1+Math.round(cell.phase*(settings.frames-3));
      var progress=step/settings.frames;
      var still=Math.abs(progress-.5)<.055;
      shot.style.opacity=progress<=.5?'1':'0';
      flash.style.opacity=still?settings.amount/100:0;
      if(gridSettings.lines)tile.style.boxShadow='inset 0 0 0 .5px #0009';
      stage.appendChild(tile);
      if(animate) {
        var delay=progress*duration;
        shot.animate([{opacity:1},{opacity:1}],{delay:delay,duration:duration-delay,fill:'forwards'});
        shot.style.opacity=0;
        flash.style.opacity=0;
        flash.animate([{opacity:settings.amount/100},{opacity:0}],{delay:delay,duration:Math.min(duration-delay,duration*.1)});
      }
    });
    area.replaceChildren(stage);
  }
  function buildGridControls(box) {
    var panel=document.createElement('div');
    panel.className='grid-controls';
    panel.innerHTML='<label class="field">Grid style<select name="gridStyle"></select></label>'+
      '<label class="field">Grid density<select name="gridDensity"></select></label>'+
      '<label class="check"><input type="checkbox" name="gridLines">Grid lines</label><span class="muted grid-info"></span>';
    var style=panel.querySelector('[name=gridStyle]'),density=panel.querySelector('[name=gridDensity]'),lines=panel.querySelector('[name=gridLines]');
    GoatFXTransitionData.gridStyles.forEach(function (s) {style.add(new Option(s,s));});
    for(var i=2;i<=8;i++)density.add(new Option(String(i),String(i)));
    style.value=gridSettings.style;density.value=gridSettings.density;lines.checked=gridSettings.lines;
    panel.addEventListener('change',function () {
      gridSettings={style:style.value,density:Number(density.value),lines:lines.checked};
      gridPreview(box,true);
    });
    box.querySelector('.push-replay').after(panel);
  }
  function scanArt(area,preset,replay) {
    var settings=film[preset.id] || preset;
    var frames=GoatFXTransitionData.scanFrames(preset.scan);
    var play=replay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var duration=900+settings.frames*1000/30;
    area.innerHTML=scene(1,false)+scene(3,true);
    area.style.setProperty('--strength',settings.amount/100);
    if (play) area.querySelector('.shot-b').animate([{opacity:0,offset:0},{opacity:1,offset:.5},{opacity:1}],{duration:duration,fill:'forwards',easing:'steps(1, end)'});
    frames.forEach(function (frame,i) {
      if (!play && i!==6) return;
      var strip=document.createElement('span');
      strip.className='scan-print';
      frame.bands.forEach(function (b) {
        var rect=document.createElement('span');
        Object.assign(rect.style,{left:b[0]*100+'%',top:b[1]*100+'%',width:b[2]*100+'%',height:b[3]*100+'%',opacity:b[4]});
        strip.appendChild(rect);
      });
      if (frame.code) {
        var mark=document.createElement('b');
        mark.textContent='00A';
        Object.assign(mark.style,{left:frame.code[0]*100+'%',top:frame.code[1]*100+'%',opacity:frame.code[2]});
        strip.appendChild(mark);
      }
      area.appendChild(strip);
      if (play) {
        var step=(duration-900)/frames.length;
        strip.style.visibility='hidden';
        strip.animate([{visibility:'visible'},{visibility:'visible'}],{delay:450+i*step,duration:step});
      }
    });
  }

  function preview(card) {
    var preset=catalog.find(function (p) { return p.id===card.dataset.id; });
    if (preset && preset.scan) { scanArt(card.querySelector('.preset-preview'),preset,true); return; }
    if (card.dataset.id==='gridReveal') { gridPreview(card,true); return; }
    if (card.dataset.id === 'flashSlide') { playFlash(card); return; }
    var area = card.querySelector('.preset-preview');
    var controls = film[card.dataset.id];
    if (controls) {
      area.style.setProperty('--strength', controls.amount/100);
      area.style.setProperty('--streak', controls.amount / 18 + 'px');
      area.style.setProperty('--grain', controls.amount / 180);
      area.style.setProperty('--play-time', Math.min(4,1.3 + controls.frames/30) + 's');
    }
    area.classList.remove('playing');
    void area.offsetWidth;
    area.classList.add('playing');
  }

  function updatePush(body, replay) {
    var panel = body.querySelector('.push-settings');
    var vector = GoatFXTransitionData.pushVector(push.direction);
    body.style.setProperty('--push-x', vector[0] * 100 + '%');
    body.style.setProperty('--push-y', vector[1] * 100 + '%');
    body.style.setProperty('--push-blur', push.blur / 12 + 'px');
    body.style.setProperty('--push-opacity', 1 - push.fadeIn / 100);
    panel.querySelectorAll('[data-direction]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.direction === push.direction));
    });
    panel.querySelectorAll('input').forEach(function (range) {
      var value = push[range.name];
      range.value = value;
      range.nextElementSibling.textContent = value ? value + (range.name === 'fadeIn' ? '%' : '') : 'Off';
      range.setAttribute('aria-valuetext', range.nextElementSibling.textContent);
    });
    if (replay) preview(panel);
  }

  function buildPush(body) {
    var panel = body.querySelector('.push-settings');
    panel.innerHTML = '<button type="button" class="push-replay" aria-label="Replay Push Frame" title="Replay Push Frame">' +
      '<span class="preset-preview">' + scene(2,false) + scene(2,true) + '</span></button>' +
      '<div class="push-directions" role="group" aria-label="Push direction"></div>';
    panel.querySelector('.push-replay').addEventListener('click', function () { preview(panel); });
    ['Left','Right','Top','Bottom'].forEach(function (label, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.dataset.direction = label.toLowerCase();
      button.title = 'Push toward ' + button.dataset.direction;
      button.setAttribute('aria-label', label);
      button.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path transform="rotate(' + [180,0,-90,90][i] + ' 12 12)" d="M4 12H20M13 5L20 12 13 19"/></svg>';
      button.addEventListener('click', function () {
        push.direction = button.dataset.direction;
        body.querySelector('[role=status]').textContent = '';
        updatePush(body, true);
      });
      panel.querySelector('.push-directions').appendChild(button);
    });
    [['blur','Blur'],['fadeIn','Fade in']].forEach(function (field) {
      var label = document.createElement('label');
      label.innerHTML = field[1] + '<input type="range" min="0" max="100" name="' + field[0] +
        '" aria-label="' + field[1] + '"><span aria-hidden="true"></span>';
      var range = label.querySelector('input');
      range.addEventListener('input', function () {
        push[field[0]] = range.valueAsNumber;
        body.querySelector('[role=status]').textContent = '';
        updatePush(body, false);
      });
      range.addEventListener('change', function () { preview(panel); });
      panel.appendChild(label);
    });
    updatePush(body, false);
  }

  var film = {};
  function filmArt() {
    return scene(1,false) + scene(3,true) + '<span class="film-light"></span>';
  }

  function buildFilm(body) {
    var box = body.querySelector('.film-settings');
    box.innerHTML = '<button type="button" class="push-replay"><span class="preset-preview">' + filmArt() + '</span></button>' +
      '<label class="flash-range"><span class="film-label"></span><input name="amount" type="range" min="0"><span aria-hidden="true"></span></label>' +
      '<label class="check flash-sound"><input name="sound" type="checkbox"><span class="film-cue"></span></label>';
    buildGridControls(box);
    var range = box.querySelector('[name=amount]'), sound = box.querySelector('[name=sound]');
    box.querySelector('.push-replay').addEventListener('click', function () { preview(box); });
    range.addEventListener('input', function () {
      film[current.id].amount = range.valueAsNumber;
      range.nextElementSibling.textContent = range.value;
      body.querySelector('[role=status]').textContent = '';
    });
    range.addEventListener('change', function () {
      if (current.steps) box.querySelector('.preset-preview').style.setProperty('--strength',range.valueAsNumber/100);
      else preview(box);
    });
    sound.addEventListener('change', function () {
      film[current.id].sound = sound.checked;
      body.querySelector('[role=status]').textContent = '';
    });
  }

  function showFilm(preset) {
    var box = view.querySelector('.film-settings');
    box.hidden = !preset.cue;
    var duration = view.querySelector('.transition-duration input');
    if (box.hidden) { duration.value = frames; return; }
    var shutter = preset.id === 'shutterBlur', range = box.querySelector('[name=amount]');
    var settings = film[preset.id] || (film[preset.id] = {frames:preset.frames, amount:preset.amount, sound:true});
    box.dataset.id = preset.id;
    var isGrid=preset.id==='gridReveal';
    box.querySelector('.grid-controls').hidden=!isGrid;
    if (isGrid) {
      GoatFXBridge.call('gridInfo',{}).then(function (reply) {
        if (!reply.ok || !box.isConnected || box.hidden || box.dataset.id!=='gridReveal') return;
        gridInfo=reply.value || {};
        gridPreview(box,false);
      }).catch(function () { gridInfo={}; });
    } else if (preset.scan) {
      scanArt(box.querySelector('.preset-preview'),preset,false);
    } else if(box.querySelector('.grid-stage,.scan-print')) {
      box.querySelector('.preset-preview').innerHTML=filmArt();
    }
    duration.value = settings.frames;
    range.max = shutter ? 200 : 100;
    range.value = settings.amount;
    range.nextElementSibling.textContent = range.value;
    box.querySelector('.film-label').textContent = preset.control || (shutter ? 'Blur length' : 'Grain');
    box.querySelector('.film-cue').textContent = preset.audio || (shutter ? 'Vinyl whoosh' : 'Film burn sound');
    box.querySelector('[name=sound]').checked = settings.sound;
    box.querySelector('.push-replay').setAttribute('aria-label','Replay ' + preset.name);
    if (preset.steps) {
      box.querySelector('.preset-preview').classList.remove('playing');
      box.querySelector('.preset-preview').style.setProperty('--strength',settings.amount/100);
    } else { preview(box); }
  }

  function select(id) {
    var preset = catalog.find(function (p) { return p.id === id; });
    if (!preset || !view) return;
    current = preset;
    view.querySelectorAll('.transition-card').forEach(function (card) {
      var active = card.dataset.id === id;
      card.setAttribute('aria-pressed', String(active));
      card.classList.toggle('selected', active);
      if (active && !preset.steps) preview(card);
    });
    showFilm(preset);
    var cue = view.querySelector('.transition-sound');
    cue.hidden = !preset.soundLabel;
    cue.querySelector('span').textContent = preset.soundLabel || '';
    cue.querySelector('input').checked = sounds[id] !== false;
    var sequence = preset.id === 'flashSlide';
    var strip = view.querySelector('.flash-settings');
    strip.hidden = !sequence;
    view.querySelector('.transition-duration').hidden = sequence;
    view.querySelector('.transition-target').hidden = preset.source === 'sequence';
    if (sequence) playFlash(strip);
    var panel = view.querySelector('.push-settings');
    panel.hidden = id !== 'push';
    if (!panel.hidden) preview(panel);
    updateHint();
    view.querySelector('.transition-settings [type=submit]').textContent = 'Apply ' + preset.name;
    view.querySelector('[role=status]').textContent = '';
  }

  function updateHint() {
    var hint = view.querySelector('.transition-hint');
    if (current.id==='gridReveal') {
      hint.textContent='Place the playhead at a cut. Density sets the tile count on the short side. Drag CUT to shift the reveal.';
    } else if (current.steps) {
      hint.textContent = current.hint + ' Replay to preview. Trim to change speed.';
    } else if (current.cue) {
      hint.textContent = current.id === 'shutterBlur' ?
        'Stepped highlights and a flash at CUT. At 20 frames the blur jumps every two frames.' :
        'Amber negative and grain before CUT, then a warm flare. Use 6 frames for a 3-frame burn.';
    } else if (current.id === 'flashSlide') {
      var hold = view.querySelector('[name=hold]');
      hint.textContent = hold.validity.valid ? (flash.stills * flash.hold) + ' frames · Samples the timeline around the playhead. Drag CUT to shift the midpoint.' : 'Use 4–40 whole frames per still.';
    } else if (view.querySelector('.transition-direct').checked) {
      hint.textContent = current.source === 'shots' ? 'Select two shots overlapping by at least the chosen duration.' :
        'Select two shots that meet at a cut.';
    } else {
      var kind = current.source === 'adjustment' ? 'an adjustment layer' : 'a scene copy';
      hint.textContent = 'Adds ' + kind + ' at the playhead. Drag CUT to move the animation midpoint. Trim the edges to change duration.';
    }
  }

  function build(body) {
    view = body;
    body.innerHTML = '<div class="preset-grid transition-grid"></div>' +
      '<form class="surface transition-settings" novalidate>' +
      '<label class="transition-duration">Duration (frames)<input type="number" min="4" max="120" step="1" required></label>' +
      '<div class="flash-settings" hidden></div>' +
      '<div class="film-settings" hidden></div>' +
      '<div class="push-settings" data-id="push" hidden></div>' +
      '<label class="check transition-sound" title="Sound follows the transition duration and CUT"><input type="checkbox"><span></span></label>' +
      '<label class="check transition-target"><input class="transition-direct" type="checkbox">Edit two selected layers directly</label>' +
      '<p class="muted transition-hint"></p><button type="submit" class="primary"></button>' +
      '<p class="muted" role="status"></p></form>';
    var grid = body.querySelector('.transition-grid'), form = body.querySelector('form');
    var input = form.querySelector('input'), status = form.querySelector('[role=status]');
    var direct = form.querySelector('.transition-direct');
    form.querySelector('.transition-sound input').addEventListener('change',function () { sounds[current.id]=this.checked; });
    direct.addEventListener('change', function () { updateHint(); status.textContent = ''; });
    input.value = frames;
    buildPush(body);
    buildFlash(body);
    buildFilm(body);
    catalog.forEach(function (preset, i) {
      var card = document.createElement('button');
      card.className = 'preset-card transition-card';
      card.dataset.id = preset.id;
      card.setAttribute('aria-label', 'Preview ' + preset.name);
      var art = preset.cue ? filmArt() : (preset.id === 'flashSlide' ? flashArt() : scene(i,false) + scene(i,true));
      card.innerHTML = '<span class="preset-preview">' + art + '</span>' +
        '<span class="transition-title">' + preset.name + '</span>';
      card.addEventListener('click', function () {
        select(preset.id);
        if (preset.id === 'push' || preset.source === 'sequence') form.scrollIntoView({block:'nearest'});
      });
      if (preset.source !== 'sequence') card.addEventListener('mouseenter', function () { preview(card); });
      grid.appendChild(card);
      if (preset.scan) scanArt(card.querySelector('.preset-preview'),preset,false);
      if (preset.id==='gridReveal') gridPreview(card,false);
    });
    select(current.id);
    input.addEventListener('input', function () {
      status.textContent = '';
      if (input.validity.valid) {
        if (current.cue) film[current.id].frames = input.valueAsNumber;
        else frames = input.valueAsNumber;
      }
    });
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var apply = form.querySelector('[type=submit]');
      if (apply.disabled) return;
      try {
        var options = {id:current.id, frames:input.valueAsNumber, target:direct.checked ? 'layers' : 'playhead'};
        if (current.soundLabel) {
          options.sound = sounds[current.id] !== false;
          if (options.sound) options.extensionRoot = flashExtensionRoot();
        }
        if (current.id === 'push') Object.assign(options, push);
        if (current.id==='gridReveal') Object.assign(options,gridSettings);
        if (current.cue) {
          options.target = 'playhead';
          options.amount = film[current.id].amount;
          options.sound = film[current.id].sound;
          if (options.sound) options.extensionRoot = flashExtensionRoot();
        }
        if (current.id === 'flashSlide') {
          var hold = form.querySelector('[name=hold]');
          if (!hold.validity.valid) throw new Error('Use 4–40 whole frames per still.');
          Object.assign(options, flash, {target:'playhead',frames:flash.stills * hold.valueAsNumber});
          if (flash.sound) options.extensionRoot = flashExtensionRoot();
        }
        GoatFXTransitionData.validate(options);
        apply.disabled = true;
        status.textContent = 'Applying…';
        var result = await GoatFXBridge.call('transitionApply', {options:options});
        if (!result.ok) throw new Error(result.error || (result.notices || []).join(' ') || 'Could not apply transition.');
        status.textContent = result.value.message;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        apply.disabled = false;
      }
    });
  }
  window.GoatFXTransitions = {build:build, select:select};
}());
