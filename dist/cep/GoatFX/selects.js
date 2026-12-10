/* Shared dropdown presentation; native selects remain the source of values and events. */
(function () {
  'use strict';
  var owner = null, menu = null, active = -1, typed = '', typedAt = 0, anchor = null;
  function eligible(node) { return node && node.tagName === 'SELECT' && !node.disabled && !node.multiple && node.size <= 1; }
  function close() {
    if (owner) { owner.setAttribute('aria-expanded','false'); owner.removeAttribute('aria-controls'); owner.removeAttribute('aria-activedescendant'); }
    if (menu) { if (window.GoatFXMotion) GoatFXMotion.depart(menu,{popup:true}); menu.remove(); }
    owner = null; menu = null; active = -1; typed = '';
  }
  function items() { return menu ? Array.prototype.slice.call(menu.children) : []; }
  function activate(index) {
    var rows = items();
    if (!rows.length) return;
    active = Math.max(0, Math.min(rows.length - 1, index));
    rows.forEach(function (row, i) { row.classList.toggle('is-active', i === active); });
    owner.setAttribute('aria-activedescendant', rows[active].id);
    var row = rows[active];
    if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight;
  }
  function move(step) {
    var rows = items(), index = active;
    for (var i = 0; i < rows.length; i++) { index = (index + step + rows.length) % rows.length; if (rows[index].getAttribute('aria-disabled') !== 'true') { activate(index); return; } }
  }
  function choose(index) {
    if (!owner || !owner.options[index] || owner.options[index].disabled || owner.options[index].parentNode.disabled) return;
    var select = owner, changed = select.selectedIndex !== index;
    select.selectedIndex = index; close(); select.focus({preventScroll:true});
    if (changed) { select.dispatchEvent(new Event('input', {bubbles:true})); select.dispatchEvent(new Event('change', {bubbles:true})); }
  }
  function open(select) {
    if (owner === select) { close(); return; }
    close(); owner = select; select.setAttribute('role','combobox'); select.setAttribute('aria-haspopup','listbox'); select.focus({preventScroll:true});
    if (window.GoatFXMotion) GoatFXMotion.settleForFocus(select);
    menu = document.createElement('div'); menu.id = 'goat-fx-dropdown'; menu.className = 'dropdown-menu'; menu.setAttribute('role','listbox');
    menu.setAttribute('aria-label',select.getAttribute('aria-label') || select.title || 'Options');
    Array.prototype.forEach.call(select.options, function (option, index) {
      var row = document.createElement('div'); row.id = 'goat-fx-option-' + index; row.className = 'dropdown-option'; row.setAttribute('role','option'); row.setAttribute('aria-selected',option.selected ? 'true' : 'false'); row.setAttribute('aria-disabled',option.disabled || option.parentNode.disabled ? 'true' : 'false');
      var label = document.createElement('span'); label.textContent = option.text; row.appendChild(label);
      var mark = document.createElement('span'); mark.className = 'dropdown-check'; mark.textContent = option.selected ? '✓' : ''; mark.setAttribute('aria-hidden','true'); row.appendChild(mark);
      row.addEventListener('mousedown',function (event) { event.preventDefault(); choose(index); });
      row.addEventListener('mousemove',function () { if (owner) activate(index); }); menu.appendChild(row);
    });
    document.body.appendChild(menu); select.setAttribute('aria-expanded','true'); select.setAttribute('aria-controls',menu.id);
    var box = select.getBoundingClientRect(), gap = 5, scrollArea = select.closest('#scroll-area'), bounds = scrollArea ? scrollArea.getBoundingClientRect() : {top:0,bottom:innerHeight};
    var below = bounds.bottom - box.bottom - gap - 4, above = box.top - bounds.top - gap - 4, useAbove = below < Math.min(menu.scrollHeight,220) && above > below;
    anchor = {left:box.left, top:box.top};
    menu.style.width = Math.min(Math.max(box.width,160),innerWidth-16) + 'px';
    menu.style.left = Math.max(8, Math.min(box.left,innerWidth-menu.offsetWidth-8)) + 'px';
    menu.style.maxHeight = Math.max(24,Math.min(280,useAbove ? above : below)) + 'px';
    if (useAbove) menu.style.bottom = (innerHeight-box.top+gap)+'px'; else menu.style.top = (box.bottom+gap)+'px';
    activate(Math.max(0,select.selectedIndex));
  }
  document.addEventListener('mousedown',function (event) {
    if (eligible(event.target)) { event.preventDefault(); open(event.target); }
    else if (menu && !menu.contains(event.target)) close();
  });
  document.addEventListener('keydown',function (event) {
    var select = event.target;
    if (!eligible(select)) return;
    if (event.key === 'Tab') { close(); return; }
    if (event.key === 'Escape') { if (owner) { event.preventDefault(); close(); } return; }
    if (['ArrowDown','ArrowUp','Enter',' '].indexOf(event.key) >= 0) {
      event.preventDefault();
      if (!owner) { open(select); return; }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') move(event.key === 'ArrowDown' ? 1 : -1); else choose(active);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); if (!owner) open(select); active = event.key === 'Home' ? -1 : 0; move(event.key === 'Home' ? 1 : -1);
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault(); if (!owner) open(select);
      var now = Date.now(); typed = now-typedAt > 700 ? event.key : typed+event.key; typedAt = now;
      var rows = items(); for (var i=0;i<rows.length;i++) { if (rows[i].getAttribute('aria-disabled') !== 'true' && rows[i].firstChild.textContent.toLowerCase().indexOf(typed.toLowerCase()) === 0) { activate(i); break; } }
    }
  });
  document.addEventListener('focusin',function (event) { if (owner && event.target !== owner) close(); });
  document.addEventListener('change',function (event) { if (event.target === owner) close(); });
  document.addEventListener('scroll',function (event) { if (owner && menu && !menu.contains(event.target)) { var box = owner.getBoundingClientRect(); if (Math.abs(box.top-anchor.top)>1 || Math.abs(box.left-anchor.left)>1) close(); } },true);
  window.GoatFXSelects = {close:close};
  window.addEventListener('resize',close); window.addEventListener('blur',close);
  new MutationObserver(function () { if (owner && (!owner.isConnected || owner.disabled)) close(); }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
}());
