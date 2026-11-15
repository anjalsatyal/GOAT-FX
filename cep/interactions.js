/* CEP 12 micro-interactions. Animate geometry, never glass opacity or tint. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var animations = new WeakMap(), running = new Set(), pending = new Set();
  var segments = {};
  var scheduled = null, interactedAt = -1000;
  function cancel(node) { var previous = animations.get(node); if (previous) { previous.cancel(); running.delete(previous); animations.delete(node); } }
  function motion(node, frames, duration) {
    if (!node || !node.isConnected || reduced.matches || !node.animate) { return; }
    cancel(node);
    var animation = node.animate(frames, {duration:duration || 220, easing:'cubic-bezier(.2,.8,.2,1)'});
    animations.set(node, animation); running.add(animation);
    // Completion only releases bookkeeping; it never changes UI or action state.
    function release() { running.delete(animation); if (animations.get(node) === animation) { animations.delete(node); } }
    animation.finished.then(release, release);
  }
  function segmentKey(group) { return document.body.dataset.workspace + ':' + (group.classList.contains('ms-tabs') ? 'studio' : 'presets'); }
  function rememberSegments() {
    document.querySelectorAll('.preset-sections,.ms-tabs').forEach(function (group) {
      var highlight = group.querySelector('.segment-selection');
      if (highlight) { var rect = highlight.getBoundingClientRect(), base = group.getBoundingClientRect(); segments[segmentKey(group)] = {x:rect.left-base.left,y:rect.top-base.top,w:rect.width,h:rect.height}; }
    });
  }
  function syncSegments(resizing) {
    document.querySelectorAll('.preset-sections,.ms-tabs').forEach(function (group) {
      var selected = group.querySelector('button[aria-pressed=true]');
      if (!selected || !group.getClientRects().length) { return; }
      var signature = selected.textContent + ':' + selected.offsetLeft + ':' + selected.offsetWidth;
      if (group._bokaSegment === signature) { return; } group._bokaSegment = signature;
      var key = segmentKey(group), previous = segments[key], highlight = group.querySelector('.segment-selection');
      if (highlight) { var rect = highlight.getBoundingClientRect(), base = group.getBoundingClientRect(); previous = {x:rect.left-base.left,y:rect.top-base.top,w:rect.width,h:rect.height}; }
      else { highlight = document.createElement('span'); highlight.className = 'segment-selection'; highlight.setAttribute('aria-hidden','true'); group.appendChild(highlight); }
      var next = {x:selected.offsetLeft,y:selected.offsetTop,w:selected.offsetWidth,h:selected.offsetHeight};
      cancel(highlight); highlight.style.width = next.w+'px'; highlight.style.height = next.h+'px'; highlight.style.transform = 'translate('+next.x+'px,'+next.y+'px)';
      if (previous && !resizing) { motion(highlight,[{transform:'translate('+previous.x+'px,'+previous.y+'px)',width:previous.w+'px',height:previous.h+'px'},{transform:highlight.style.transform,width:next.w+'px',height:next.h+'px'}],260); }
      segments[key] = next;
    });
  }
  function enter(node, popup) {
    if (!node || !node.isConnected || node.hidden || !node.getClientRects().length) { return; }
    // Main navigation owns its own animation; do not compound transforms.
    if (node.getAnimations && node.getAnimations().some(function (a) { return a.playState === 'running'; })) { return; }
    motion(node, popup ? [{transform:'translateY(4px) scale(.985)'},{transform:'translateY(0) scale(1)'}] : [{transform:'translateY(6px)'},{transform:'translateY(0)'}], popup ? 180 : 240);
  }
  function flush() {
    scheduled = null;
    var nodes = Array.from(pending); pending.clear();
    if (reduced.matches) { return; }
    nodes = nodes.filter(function (node) { return !nodes.some(function (parent) { return parent !== node && parent.contains(node); }); });
    nodes.forEach(function (node) { enter(node, node.matches('.dropdown-menu,#search-results,[role=dialog],.surface,.caption-cue,.organizer-groups,.organizer-moves,.youtube-thumbnail,.empty')); });
  }
  function queue(node) { if (node) { pending.add(node); if (scheduled === null) { scheduled = requestAnimationFrame(flush); } } }
  document.addEventListener('click', function (event) {
    interactedAt = performance.now(); rememberSegments();
    var summary = event.target.closest('summary');
    if (summary && summary.parentNode.tagName === 'DETAILS' && !event.target.closest('a,button,input,select')) {
      var disclosure = summary.parentNode;
      if (!reduced.matches && disclosure.animate) {
        event.preventDefault();
        var before = disclosure.getBoundingClientRect().height;
        cancel(disclosure); disclosure.open = !disclosure.open;
        var after = disclosure.getBoundingClientRect().height;
        motion(disclosure, [{height:before+'px',overflow:'hidden'},{height:after+'px',overflow:'hidden'}], 220);
      }
      return;
    }
    var control = event.target.closest('button,.dropdown-option,[role=switch]');
    if (control && !control.disabled && control.getAttribute('aria-disabled') !== 'true') {
      motion(control, [{transform:'scale(.975)'},{transform:'scale(1)'}], 160);
    }
  }, true);
  document.addEventListener('input', function () { interactedAt = performance.now(); }, true);
  document.addEventListener('change', function (event) {
    interactedAt = performance.now();
    if (event.target.matches('input[type=checkbox],input[type=color]')) { motion(event.target, [{transform:'scale(.92)'},{transform:'scale(1)'}], 180); }
  }, true);
  document.addEventListener('toggle', function (event) {
    var disclosure = event.target; syncSegments(false);
    if (disclosure.tagName === 'DETAILS' && disclosure.open && !animations.has(disclosure)) {
      Array.prototype.forEach.call(disclosure.children, function (child) { if (child.tagName !== 'SUMMARY') { queue(child); } });
    }
  }, true);
  new MutationObserver(function (records) {
    syncSegments(false);
    if (reduced.matches) { return; }
    records.forEach(function (record) {
      var target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!target || target.closest('#navigation,.doc-sketch,.doc-preview-viewport,.preset-preview,.ms-card-preview,canvas')) { return; }
      if (record.type === 'attributes') {
        if (!target.hidden && record.attributeName === 'hidden') { queue(target); }
        return;
      }
      if (target.matches('#status,.ms-status,[role=status]')) { queue(target); return; }
      Array.prototype.forEach.call(record.addedNodes, function (node) {
        if (node.nodeType === 1 && node.matches('.dropdown-menu,#search-results,[role=dialog],.surface,.caption-cue,.organizer-groups,.organizer-moves,.youtube-thumbnail,.empty')) { queue(node); }
      });
      // Rebuilt nested tabs, filters, settings and async results share one entry motion.
      // Canvas frames and periodic background polling never schedule animations.
      if (performance.now() - interactedAt < 700) {
        if (target.matches('.workspace-view,.preset-grid,.ms-grid,.ms-settings,#preset-settings,.font-pairing-grid,#search-results,.youtube-info,.organizer-results')) { queue(target); }
      }
    });
  }).observe(document.body, {subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-pressed']});
  function stop() { running.forEach(function (animation) { animation.cancel(); }); running.clear(); pending.clear(); if (scheduled !== null) { cancelAnimationFrame(scheduled); scheduled = null; } }
  reduced.addListener(function () { if (reduced.matches) { stop(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } });
  window.addEventListener('resize', function () { syncSegments(true); });
  window.addEventListener('beforeunload', stop);
}());
