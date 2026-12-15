(function () {
  'use strict';
  var catalog = GoatFXTransitionData.catalog, current = catalog[0], frames = 12, view;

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
    view.querySelector('.transition-hint').textContent = preset.overlap ?
      'Overlap both shots by at least the chosen duration. The transition is centered in the overlap.' :
      'Place the shots edge to edge. The transition is centered on the cut.';
    view.querySelector('.transition-settings button').textContent = 'Apply ' + preset.name;
    view.querySelector('[role=status]').textContent = '';
  }

  function build(body) {
    view = body;
    body.innerHTML = '<div class="preset-grid transition-grid"></div>' +
      '<form class="surface transition-settings" novalidate>' +
      '<label>Duration (frames)<input type="number" min="4" max="120" step="1" required></label>' +
      '<p class="muted transition-hint"></p><button type="submit" class="primary"></button>' +
      '<p class="muted" role="status"></p></form>';
    var grid = body.querySelector('.transition-grid'), form = body.querySelector('form');
    var input = form.querySelector('input'), status = form.querySelector('[role=status]');
    input.value = frames;
    catalog.forEach(function (preset, i) {
      var card = document.createElement('button');
      card.className = 'preset-card transition-card';
      card.dataset.id = preset.id;
      card.setAttribute('aria-label', 'Preview ' + preset.name);
      card.innerHTML = '<span class="preset-preview">' + scene(i,false) + scene(i,true) + '</span>' +
        '<span class="transition-title">' + preset.name + '</span>';
      card.addEventListener('click', function () { select(preset.id); });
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
      var apply = form.querySelector('button');
      if (apply.disabled) return;
      try {
        var options = {id:current.id, frames:input.valueAsNumber};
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
