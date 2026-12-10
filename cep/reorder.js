/* Rearrange the panel's two tile groups without invoking their actions. */
(function () {
  'use strict';
  const holdTime = 5000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const keyPrefix = 'goat-fx.tile-order.';
  let active;

  function read(key) {
    try {
      const ids = JSON.parse(localStorage.getItem(keyPrefix + key));
      return Array.isArray(ids) ? ids : [];
    } catch (error) { return []; }
  }
  function save(key, ids) {
    try { localStorage.setItem(keyPrefix + key, JSON.stringify(ids)); }
    catch (error) { /* The new order still works in the current session. */ }
  }
  function syncShortcuts(ids, reset) {
    const fixed = ['Zoom Loop', 'Organize Project', 'Undo Organization', 'Auto Save'];
    if (reset) { save('shortcuts', []); return; }
    const saved = read('shortcuts'), remaining = ids.slice();
    const next = saved.map(id => fixed.includes(id) ? id : remaining.shift()).filter(Boolean);
    save('shortcuts', next.concat(remaining));
  }

  function attach(grid, key, changed) {
    if (!grid.querySelector('[data-tile-id]')) return [];
    const items = () => Array.from(grid.querySelectorAll(':scope > [data-tile-id]'));
    const order = () => items().map(tile => tile.dataset.tileId);
    const tileAt = target => {
      const tile = target.closest && target.closest('[data-tile-id]');
      return tile && tile.parentElement === grid ? tile : null;
    };
    const saved = read(key), byId = new Map(items().map(tile => [tile.dataset.tileId, tile]));
    saved.forEach(id => {
      if (byId.has(id)) { grid.appendChild(byId.get(id)); byId.delete(id); }
    });
    byId.forEach(tile => grid.appendChild(tile));
    grid.classList.add('tile-sort');

    const bar = document.createElement('div');
    bar.className = 'tile-sort-bar';
    bar.hidden = true;
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.setAttribute('data-quiet-feedback','true');
    const done = document.createElement('button');
    done.type = 'button';
    done.textContent = 'Done';
    bar.append(status, done);
    grid.before(bar);

    const movements = new Map();
    let candidate, drag, suppressed = false, frame = 0;
    const controller = {finish};

    function cancelHold() {
      if (!candidate) return;
      clearTimeout(candidate.timer);
      delete candidate.tile.dataset.tileHolding;
      candidate = null;
      if (!drag) stopTracking();
    }
    function track() {
      document.addEventListener('pointermove',pointerMove,true);
      document.addEventListener('pointerup',pointerUp,true);
      document.addEventListener('pointercancel',pointerCancel,true);
      window.addEventListener('blur',leave);
    }
    function stopTracking() {
      document.removeEventListener('pointermove',pointerMove,true);
      document.removeEventListener('pointerup',pointerUp,true);
      document.removeEventListener('pointercancel',pointerCancel,true);
      if (active !== controller) window.removeEventListener('blur',leave);
    }
    function stopMovement(tile) {
      const animation = movements.get(tile);
      if (animation) { animation.cancel(); movements.delete(tile); }
    }
    function slot(tile, bounds) {
      return {
        left:bounds.left + grid.clientLeft + tile.offsetLeft - grid.scrollLeft,
        top:bounds.top + grid.clientTop + tile.offsetTop - grid.scrollTop
      };
    }
    function glide(tile, from, to) {
      stopMovement(tile);
      const x = from.left - to.left, y = from.top - to.top;
      if (reduced.matches || (Math.abs(x) < 1 && Math.abs(y) < 1)) return;
      const animation = tile.animate(
        [{transform:'translate(' + x + 'px,' + y + 'px)'}, {transform:'translate(0,0)'}],
        {duration:230,easing:'cubic-bezier(.2,.8,.2,1)'});
      movements.set(tile, animation);
      const clean = () => { if (movements.get(tile) === animation) movements.delete(tile); };
      animation.finished.then(clean, clean);
    }
    function move(tile, target) {
      const nodes = items(), from = nodes.indexOf(tile), to = nodes.indexOf(target);
      if (from === to || to < 0) return;
      const previous = new Map(nodes.filter(node => node !== tile).map(node => [node,node.getBoundingClientRect()]));
      grid.insertBefore(tile, from < to ? target.nextSibling : target);
      const bounds = grid.getBoundingClientRect();
      previous.forEach((rect,node) => glide(node,rect,slot(node,bounds)));
      if (changed) changed(order(), false);
    }
    function startMode() {
      if (active === controller) return;
      if (active) active.finish(true);
      active = controller;
      GoatFXMotion.hideTooltip();
      if (window.GoatFXSelects) GoatFXSelects.close();
      items().forEach(tile => GoatFXMotion.settleForFocus(tile));
      grid.dataset.tileEditing = '';
      // Keep the grid in place as edit mode starts and the held tile lifts.
      bar.hidden = false;
      status.textContent = 'Rearrange tiles';
      document.addEventListener('pointerdown', outside, true);
      window.addEventListener('blur', leave);
    }
    function startDrag(hold) {
      startMode();
      const tile = hold.tile;
      stopMovement(tile);
      const bounds = slot(tile,grid.getBoundingClientRect());
      const scroll = grid.closest('#scroll-area') || grid.closest('.sidebar');
      drag = {tile, id:hold.id, x:hold.x, y:hold.y, offsetX:hold.x-bounds.left,
        offsetY:hold.y-bounds.top, original:items(), scroll};
      tile.dataset.tileDragging = '';
      // CEP can refuse capture after a long press. Document listeners still
      // receive the drag and release anywhere inside the panel in that case.
      try { grid.setPointerCapture(hold.id); } catch (error) { /* Capture is optional. */ }
      paintDrag();
    }
    function paintDrag() {
      if (!drag) return;
      const {tile,x,y,offsetX,offsetY} = drag;
      const bounds = grid.getBoundingClientRect(), current = slot(tile,bounds);
      const left = x-offsetX, top = y-offsetY;
      tile.style.transform = 'translate(' + (left-current.left) + 'px,' + (top-current.top) + 'px) scale(1.045)';
    }
    function dragFrame() {
      frame = 0;
      if (!drag) return;
      const {tile,x,y,offsetX,offsetY,scroll} = drag;
      const bounds = grid.getBoundingClientRect();
      const edge = (p, lo, hi) => p < lo+26 ? -8 : p > hi-26 ? 8 : 0;
      const dx = grid.scrollWidth > grid.clientWidth ? edge(x, bounds.left, bounds.right) : 0;
      const view = scroll && scroll.getBoundingClientRect();
      const dy = view && x >= view.left && x <= view.right ? edge(y, view.top, view.bottom) : 0;
      const beforeX = grid.scrollLeft, beforeY = scroll && scroll.scrollTop;
      if (dx) grid.scrollLeft += dx;
      if (dy) scroll.scrollTop += dy;
      const current = grid.getBoundingClientRect();
      const centerX = x-offsetX+tile.offsetWidth/2, centerY = y-offsetY+tile.offsetHeight/2;
      let target = tile, distance = Infinity, currentDistance = Infinity;
      items().forEach(node => {
        const position = slot(node,current);
        const delta = Math.hypot(centerX-position.left-node.offsetWidth/2, centerY-position.top-node.offsetHeight/2);
        if (node === tile) currentDistance = delta;
        if (delta < distance) { distance = delta; target = node; }
      });
      if (currentDistance-distance>6) move(tile,target);
      paintDrag();
      if (grid.scrollLeft !== beforeX || (scroll && scroll.scrollTop !== beforeY)) queueDrag();
    }
    function queueDrag() {
      if (!frame) frame = requestAnimationFrame(dragFrame);
    }
    function commit() {
      const ids = order();
      save(key,ids);
      if (changed) changed(ids,true);
    }
    function endDrag(keep) {
      if (!drag) return;
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      const {tile,id,original} = drag, visual = tile.getBoundingClientRect();
      drag = null;
      suppressed = true;
      try { if (grid.hasPointerCapture(id)) grid.releasePointerCapture(id); } catch (error) { /* Capture already ended. */ }
      stopTracking();
      tile.style.removeProperty('transform');
      delete tile.dataset.tileDragging;
      if (!keep) original.forEach(node => grid.appendChild(node));
      glide(tile,visual,slot(tile,grid.getBoundingClientRect()));
      if (keep) commit();
      else if (changed) changed(order(),false);
    }
    function finish(keep) {
      cancelHold();
      endDrag(keep);
      delete grid.dataset.tileEditing;
      bar.hidden = true;
      document.removeEventListener('pointerdown',outside,true);
      window.removeEventListener('blur',leave);
      if (active === controller) active = null;
    }
    function leave() { finish(false); }
    function outside(event) {
      if (!grid.contains(event.target) && !bar.contains(event.target)) finish(true);
    }
    done.addEventListener('click', () => {
      const focused = grid.querySelector('[aria-current=page]') || grid.querySelector('[data-tile-id]:not(:disabled)');
      finish(true);
      if (focused) focused.focus({preventScroll:true});
    });

    grid.addEventListener('pointerdown', event => {
      suppressed = false;
      const tile = tileAt(event.target);
      if (!tile || event.isPrimary === false || event.button !== 0) return;
      if (event.target.closest('input,select,textarea,a,summary,.auto-save-controls')) return;
      cancelHold();
      candidate = {tile,id:event.pointerId,x:event.clientX,y:event.clientY};
      track();
      if (active === controller) { event.preventDefault(); startDrag(candidate); cancelHold(); return; }
      tile.dataset.tileHolding = '';
      candidate.timer = setTimeout(() => {
        if (!candidate || !grid.isConnected) { cancelHold(); return; }
        startDrag(candidate);
        cancelHold();
      },holdTime);
    });
    function pointerMove(event) {
      if (drag && drag.id === event.pointerId) {
        drag.x = event.clientX; drag.y = event.clientY; queueDrag();
      } else if (candidate && candidate.id === event.pointerId &&
        (tileAt(event.target) !== candidate.tile ||
          Math.hypot(event.clientX-candidate.x,event.clientY-candidate.y)>20)) cancelHold();
    }
    function pointerUp(event) {
      if (drag && drag.id === event.pointerId) {
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        drag.x = event.clientX; drag.y = event.clientY; dragFrame();
        endDrag(true);
      }
      cancelHold();
    }
    function pointerCancel(event) {
      if (candidate && candidate.id === event.pointerId) cancelHold();
      if (drag && drag.id === event.pointerId) endDrag(false);
    }
    grid.addEventListener('contextmenu', event => { cancelHold(); if (active === controller) event.preventDefault(); });
    grid.addEventListener('click', event => {
      if (active === controller || suppressed) { event.preventDefault(); event.stopImmediatePropagation(); suppressed = false; }
    },true);
    grid.addEventListener('keydown', event => {
      const tile = tileAt(event.target);
      if (!tile) return;
      if (active !== controller && event.shiftKey && event.code === 'Space') {
        event.preventDefault(); event.stopImmediatePropagation(); startMode();
        status.textContent = 'Use arrow keys to move a tile. Press Escape when done.';
        return;
      }
      if (active !== controller) return;
      if (/^Arrow|^Escape$|^Enter$|^ $/.test(event.key)) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (event.key === 'Escape' || event.key === 'Enter') { finish(!drag); return; }
        if (event.key === ' ') return;
        const nodes = items(), old = nodes.indexOf(tile);
        const next = old + (/Right|Down/.test(event.key) ? 1 : -1);
        if (next >= 0 && next < nodes.length) {
          move(tile,nodes[next]);event.target.focus({preventScroll:true});commit();
          status.textContent = 'Position ' + (next + 1) + ' of ' + nodes.length;
        }
      }
    },true);
    return order();
  }

  document.addEventListener('keydown', event => {
    if (active && event.key === 'Escape') active.finish(false);
  });
  window.GoatFXReorder = {
    attach, syncShortcuts,
    finish() { if (active) active.finish(false); }
  };
}());
