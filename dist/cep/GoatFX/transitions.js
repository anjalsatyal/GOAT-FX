(function () {
  'use strict';
  var catalog = GoatFXTransitionData.catalog, current = catalog[0], frames = 12, view;

  var push = {direction:'left', blur:0, fadeIn:0};

  // A separate illustration per card keeps the five previews identifiable at rest.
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

  function preview(card) {
    var area = card.querySelector('.preset-preview');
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

  function select(id) {
    var preset = catalog.find(function (p) { return p.id === id; });
    if (!preset || !view) return;
    current = preset;
    view.querySelectorAll('.transition-card').forEach(function (card) {
      var active = card.dataset.id === id;
      card.setAttribute('aria-pressed', String(active));
      card.classList.toggle('selected', active);
      if (active) preview(card);
    });
    var panel = view.querySelector('.push-settings');
    panel.hidden = id !== 'push';
    if (!panel.hidden) preview(panel);
    updateHint();
    view.querySelector('.transition-settings [type=submit]').textContent = 'Apply ' + preset.name;
    view.querySelector('[role=status]').textContent = '';
  }

  function updateHint() {
    var hint = view.querySelector('.transition-hint');
    if (view.querySelector('.transition-direct').checked) {
      hint.textContent = current.overlap ? 'Select two shots overlapping by at least the chosen duration.' :
        'Select two shots that meet at a cut.';
    } else {
      var kind = current.id === 'dip' || current.id === 'blur' ? 'an adjustment layer' : 'a scene copy';
      hint.textContent = 'Adds ' + kind + ' at the playhead. Drag CUT to move the animation midpoint. Trim the edges to change duration.';
    }
  }

  function build(body) {
    view = body;
    body.innerHTML = '<div class="preset-grid transition-grid"></div>' +
      '<form class="surface transition-settings" novalidate>' +
      '<label>Duration (frames)<input type="number" min="4" max="120" step="1" required></label>' +
      '<div class="push-settings" data-id="push" hidden></div>' +
      '<label class="check transition-target"><input class="transition-direct" type="checkbox">Edit two selected layers directly</label>' +
      '<p class="muted transition-hint"></p><button type="submit" class="primary"></button>' +
      '<p class="muted" role="status"></p></form>';
    var grid = body.querySelector('.transition-grid'), form = body.querySelector('form');
    var input = form.querySelector('input'), status = form.querySelector('[role=status]');
    var direct = form.querySelector('.transition-direct');
    direct.addEventListener('change', function () { updateHint(); status.textContent = ''; });
    input.value = frames;
    buildPush(body);
    catalog.forEach(function (preset, i) {
      var card = document.createElement('button');
      card.className = 'preset-card transition-card';
      card.dataset.id = preset.id;
      card.setAttribute('aria-label', 'Preview ' + preset.name);
      card.innerHTML = '<span class="preset-preview">' + scene(i,false) + scene(i,true) + '</span>' +
        '<span class="transition-title">' + preset.name + '</span>';
      card.addEventListener('click', function () {
        select(preset.id);
        if (preset.id === 'push') form.scrollIntoView({block:'nearest'});
      });
      card.addEventListener('mouseenter', function () { preview(card); });
      grid.appendChild(card);
    });
    select(current.id);
    input.addEventListener('input', function () {
      status.textContent = '';
      if (input.validity.valid) frames = input.valueAsNumber;
    });
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var apply = form.querySelector('[type=submit]');
      if (apply.disabled) return;
      try {
        var options = {id:current.id, frames:input.valueAsNumber, target:direct.checked ? 'layers' : 'playhead'};
        if (current.id === 'push') Object.assign(options, push);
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
