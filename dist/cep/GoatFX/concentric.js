/* Recompute painted border boxes from the outside in, without changing layout. */
(function () {
  'use strict';
  var corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
  var radius = function (parent, own, dx, dy, width, height) {
    var distance = Math.max(dx, dy), result = own;
    if (parent > 0 && distance <= parent / 2) result = parent - distance;
    else if (parent > 0 && distance <= parent) result = parent / 2;
    else if (parent > 0 && distance < 2 * parent) {
      var t = (distance - parent) / parent;
      t = t * t * (3 - 2 * t);
      result = parent / 2 + (own - parent / 2) * t;
    }
    return Math.max(0, Math.min(result, width / 2, height / 2));
  };

  function pixels(value) { return parseFloat(value) || 0; }
  function px(value) { return Math.round(value * 1000) / 1000 + 'px'; }
  function shorthand(values) {
    var horizontal = values.map(function (pair) { return px(pair[0]); }).join(' ');
    var vertical = values.map(function (pair) { return px(pair[1]); }).join(' ');
    return horizontal === vertical ? horizontal : horizontal + ' / ' + vertical;
  }
  function expand(values, offset) {
    return values.map(function (pair) { return pair.map(function (n) { return Math.max(0, n + offset); }); });
  }
  function box(left, top, width, height) {
    return {left:left, top:top, right:left + width, bottom:top + height, width:width, height:height};
  }
  function printName(node) {
    return node.id ? '#' + node.id : node.tagName.toLowerCase() + (node.classList.length ? '.' + node.classList[0] : '');
  }
  function displayed(node) {
    for (var ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.matches('details:not([open])')) {
        var summary = ancestor.querySelector(':scope > summary');
        if (!summary || !summary.contains(node)) return false;
      }
    }
    return node.getClientRects().length > 0;
  }
  function readCorners(style, rect) {
    var declared = corners.map(function (corner) { return style['border' + corner + 'Radius']; });
    var own = declared.map(function (value) {
      var sizes = value.split(' ');
      return [sizes[0], sizes[1] || sizes[0]].map(function (length, axis) {
        return length.endsWith('%') ? pixels(length) * (axis ? rect.height : rect.width) / 100 : pixels(length);
      });
    });
    // CSS scales all radii together when adjacent corners would overlap.
    var scale = Math.min(1,
      rect.width / (own[0][0] + own[1][0]), rect.width / (own[3][0] + own[2][0]),
      rect.height / (own[0][1] + own[3][1]), rect.height / (own[1][1] + own[2][1]));
    var rendered = own.map(function (pair) { return pair.map(function (n) { return n * scale; }); });
    var half = Math.min(rect.width, rect.height) / 2;
    var capsule = rendered.every(function (pair) {
      return Math.abs(pair[0] - half) < 0.01 && Math.abs(pair[1] - half) < 0.01;
    });
    return {own:own, rendered:rendered,
      pill:capsule || declared.every(function (value) { return /^(?:50%|100%|999px)$/.test(value); })};
  }
  function calculate(rect, defaults, parent, keep) {
    var offsets = [], paired = [];
    var values = defaults.own.map(function (own, index) {
      var left = index === 0 || index === 3, top = index < 2;
      var dx = left ? rect.left - parent.rect.left : parent.rect.right - rect.right;
      var dy = top ? rect.top - parent.rect.top : parent.rect.bottom - rect.bottom;
      offsets.push([dx, dy]);
      // A corner belongs to the quadrant it faces. A clipped or overflowing
      // child corner is outside the corresponding parent corner.
      var adjacent = dx >= -0.01 && dy >= -0.01 && dx < parent.rect.width / 2 && dy < parent.rect.height / 2;
      paired.push(adjacent);
      if (keep) return defaults.rendered[index];
      return own.map(function (n, axis) {
        return radius(adjacent ? parent.radii[index][axis] : 0, n, Math.max(0, dx), Math.max(0, dy), rect.width, rect.height);
      });
    });
    return {radii:values, offsets:offsets, paired:paired};
  }

  function observe(options) {
    var overrides = new Map(), observed = new Set(), entries = [], regions = [];
    var pending = 0, focusFrame = 0, ring = null, outlined = null, focusEntry = null;
    var resize = new ResizeObserver(schedule);

    function set(node, name, value) {
      if (!overrides.has(node)) overrides.set(node, new Map());
      var properties = overrides.get(node);
      if (!properties.has(name)) properties.set(name, node.style.getPropertyValue(name));
      node.style.setProperty(name, value);
    }
    function reset() {
      overrides.forEach(function (properties, node) {
        properties.forEach(function (value, name) {
          if (value) node.style.setProperty(name, value);
          else node.style.removeProperty(name);
        });
      });
      overrides.clear();
    }
    function update() {
      pending = 0;
      reset();
      regions = options.regions();
      var byNode = new Map(), visible = new Set(), writes = [];
      entries = [];
      regions.forEach(function (root) {
        [root].concat(Array.from(root.querySelectorAll(options.boxes))).forEach(function (node) {
          if (!displayed(node)) return;
          var rect = node.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          visible.add(node);
          var style = getComputedStyle(node), defaults = readCorners(style, rect);
          var parent = node === root ? null : byNode.get(node.parentElement.closest(options.frames)) || byNode.get(root);
          var preserved = node.matches('input[type=checkbox]') ? 'native checkbox' : defaults.pill ? 'pill or circle' : '';
          var result = parent ? calculate(rect, defaults, parent, preserved) : {
            radii:preserved ? defaults.rendered : defaults.own.map(function (pair) {
              return pair.map(function (n) { return radius(0, n, 0, 0, rect.width, rect.height); });
            })
          };
          var entry = {
            node:node, rect:rect, radii:result.radii, offsets:result.offsets, paired:result.paired,
            element:printName(node), parent:parent && parent.element, parentRadii:parent && parent.radii,
            old:defaults.rendered, own:defaults.own, preserved:preserved
          };
          byNode.set(node, entry);
          entries.push(entry);
          if (options.details) options.details(entry, entries, writes);
          if (!preserved && shorthand(result.radii) !== shorthand(defaults.rendered)) {
            writes.push([node, 'border-radius', shorthand(result.radii)]);
          }
        });
      });
      observed.forEach(function (node) { if (!visible.has(node)) resize.unobserve(node); });
      visible.forEach(function (node) { if (!observed.has(node)) resize.observe(node); });
      observed = visible;
      writes.forEach(function (args) { set.apply(null, args); });
      updateFocus();
    }
    function clearFocus() {
      if (outlined) outlined.removeAttribute('data-concentric-focus');
      outlined = null;
      focusEntry = null;
      if (ring) ring.hidden = true;
    }
    function updateFocus() {
      var node = document.activeElement, entry = entries.find(function (item) { return item.node === node; });
      if (!entry || !regions.some(function (root) { return root.contains(node); }) || !node.getClientRects().length) {
        clearFocus();
        return;
      }
      if (outlined !== node) clearFocus();
      if (outlined) node.removeAttribute('data-concentric-focus');
      var style = getComputedStyle(node), width = pixels(style.outlineWidth);
      var gap = pixels(style.outlineOffset), outset = width + gap, color = style.outlineColor;
      if (!width || style.outlineStyle !== 'solid') {
        clearFocus();
        return;
      }
      var b = node.getBoundingClientRect(), radii = readCorners(style, b).rendered;
      var outer = box(b.left - outset, b.top - outset, b.width + 2 * outset, b.height + 2 * outset);
      var clip = {top:0, left:0, right:innerWidth, bottom:innerHeight}, moving = false;
      for (var ancestor = node; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor.getAnimations && ancestor.getAnimations().some(function (animation) { return animation.playState === 'running'; })) moving = true;
        if (ancestor === node) continue;
        var bounds = ancestor.getBoundingClientRect(), overflow = getComputedStyle(ancestor);
        if (overflow.overflowX !== 'visible') {
          clip.left = Math.max(clip.left, bounds.left + ancestor.clientLeft);
          clip.right = Math.min(clip.right, bounds.left + ancestor.clientLeft + ancestor.clientWidth);
        }
        if (overflow.overflowY !== 'visible') {
          clip.top = Math.max(clip.top, bounds.top + ancestor.clientTop);
          clip.bottom = Math.min(clip.bottom, bounds.top + ancestor.clientTop + ancestor.clientHeight);
        }
      }
      if (!ring) {
        ring = document.createElement('div');
        ring.className = 'concentric-focus-ring';
        ring.setAttribute('aria-hidden', 'true');
        document.body.appendChild(ring);
      }
      var clipInsets = [clip.top - outer.top, outer.right - clip.right, outer.bottom - clip.bottom, clip.left - outer.left];
      ring.style.left = px(outer.left);
      ring.style.top = px(outer.top);
      ring.style.width = px(outer.width);
      ring.style.height = px(outer.height);
      ring.style.border = px(width) + ' solid ' + color;
      var ringRadii = expand(radii, outset);
      ring.style.borderRadius = shorthand(ringRadii);
      ring.style.clipPath = 'inset(' + clipInsets.map(function (n) { return px(Math.max(0, n)); }).join(' ') + ')';
      ring.hidden = false;
      outlined = node;
      node.setAttribute('data-concentric-focus', '');
      focusEntry = {element:'Focus ring', parent:entry.element, parentRadii:radii, radii:ringRadii,
        offsets:corners.map(function () { return [-outset, -outset]; }), preserved:'outside outline'};
      if (moving) scheduleFocus();
    }
    function scheduleFocus() {
      if (!focusFrame) focusFrame = requestAnimationFrame(function () { focusFrame = 0; updateFocus(); });
    }
    function schedule() {
      if (!pending) pending = requestAnimationFrame(update);
    }
    var mutations = new MutationObserver(function (changes) {
      if (changes.some(function (change) {
        return change.attributeName === 'data-workspace' || regions.some(function (root) {
          return change.target === root || root.contains(change.target);
        }) || Array.from(change.addedNodes).concat(Array.from(change.removedNodes)).some(function (node) {
          return node.nodeType === 1 && node.matches(options.triggers);
        });
      })) schedule();
    });
    mutations.observe(document.body, {subtree:true, childList:true, attributes:true,
      attributeFilter:['data-workspace', 'hidden', 'open', 'aria-controls', 'aria-describedby', 'data-motion-enter']});
    document.addEventListener('focusin', scheduleFocus);
    document.addEventListener('focusout', scheduleFocus);
    document.addEventListener('pointerdown', scheduleFocus);
    document.addEventListener('keydown', scheduleFocus);
    document.addEventListener('scroll', function (event) {
      if (regions.includes(event.target)) schedule();
      else if (outlined) scheduleFocus();
    }, true);
    window.addEventListener('resize', schedule);
    document.fonts.ready.then(schedule);
    schedule();
    return {inventory:function () { return focusEntry ? entries.concat(focusEntry) : entries.slice(); }};
  }

  var roots = '#view-quick-actions,#iphone-preview';
  var popups = '#goat-fx-dropdown,#goat-fx-motion-tooltip';
  var frames = '.surface,.shortcut-grid>button,.auto-save-card,.auto-save-shortcut,.organizer-groups,.organizer-group,'
    + '.iphone-preview-capsule,.iphone-preview-device,.iphone-preview-controls,#iphone-preview-pairing,.dropdown-menu';

  function quickRegions() {
    if (document.body.dataset.workspace !== 'Quick Actions') return [];
    var scope = Array.from(document.querySelectorAll(roots));
    document.querySelectorAll(popups).forEach(function (popup) {
      var owner = '[aria-controls~="' + popup.id + '"],[aria-describedby~="' + popup.id + '"]';
      if (scope.some(function (root) { return root.querySelector(owner); })) scope.push(popup);
    });
    return scope;
  }
  function quickDetails(entry, entries, writes) {
    var node = entry.node, rect = entry.rect;
    if (node.matches('#iphone-preview-qr')) {
      // Keep the QR tile symmetric when it sits on the left of the pairing row.
      if (!entry.paired[1]) entry.radii[1] = entry.radii[0];
      if (!entry.paired[2]) entry.radii[2] = entry.radii[3];
    } else if (node.matches('.iphone-preview-capsule')) {
      var lip = getComputedStyle(node, '::before');
      if (lip.content === 'none') return;
      var outset = -pixels(lip.top), outer = expand(entry.radii, outset);
      var old = readCorners(lip, box(rect.left - outset, rect.top - outset, rect.width + 2 * outset, rect.height + 2 * outset));
      writes.push([node, '--concentric-lip', shorthand(outer)]);
      entries.push({element:entry.element + '::before', parent:entry.element, parentRadii:entry.radii,
        offsets:corners.map(function () { return [-outset, -outset]; }), old:old.rendered, radii:outer, preserved:'outer highlight'});
    } else if (node.matches('.iphone-preview-device')) {
      var face = getComputedStyle(node, '::before');
      var width = pixels(face.width) + pixels(face.borderLeftWidth) + pixels(face.borderRightWidth);
      var height = pixels(face.height) + pixels(face.borderTopWidth) + pixels(face.borderBottomWidth);
      var shape = box(rect.left + (rect.width - width) / 2, rect.top + (rect.height - height) / 2, width, height);
      // The rectangular glyph is artwork inside the circular icon backplate.
      var defaults = readCorners(face, shape), result = calculate(shape, defaults, entry, true);
      entries.push({element:entry.element + '::before', parent:entry.element, parentRadii:entry.radii,
        offsets:result.offsets, paired:result.paired, old:defaults.rendered, own:defaults.own, radii:result.radii,
        preserved:'phone glyph'});
    }
  }

  window.GoatFXConcentric = {radius:radius, observe:observe, quick:observe({
    regions:quickRegions, frames:frames, triggers:roots + ',' + popups,
    boxes:frames + ',button,input,select,textarea,summary,details,.custom-row,.shortcut-icon,.organizer-move,.badge,'
      + '.dropdown-option,.motion-tooltip,#iphone-preview-qr,progress',
    details:quickDetails
  })};
}());
