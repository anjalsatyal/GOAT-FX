/* CEP 12 motion: one owner per surface, before-paint entry, interruptible geometry. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var animations = new WeakMap(), running = new Set(), disclosures = new WeakMap(), segments = {};
  var ease = 'cubic-bezier(.22,1,.36,1)';
  function cancel(node) { var record = animations.get(node); if (record) { record.animation.cancel(); record.release(); } }
  function motion(node, frames, duration, heavy) {
    if (!node || !node.isConnected || reduced.matches || !node.animate) { return null; }
    cancel(node);
    var previousHint = node.style.willChange;
    var transformOnly = frames.every(function (f) { return !('height' in f); });
    if (transformOnly) { node.style.willChange = 'transform'; }
    var animation = node.animate(frames, {duration:duration || 300,easing:ease});
    var record = {animation:animation,heavy:!!heavy,node:node};
    record.release = function () {
      running.delete(record);
      if (animations.get(node) === record) { animations.delete(node); node.style.willChange = previousHint; if (!node.getAttribute('style')) { node.removeAttribute('style'); } }
    };
    animations.set(node,record); running.add(record);
    animation.finished.then(record.release,record.release);
    return animation;
  }
  function movingAncestor(node) {
    for (var parent=node.parentElement;parent;parent=parent.parentElement) { if (animations.has(parent)) { return true; } }
    return false;
  }
  function enter(node, direction, distance) {
    if (!node || !node.isConnected || reduced.matches || node.hidden || movingAncestor(node)) { return null; }
    var previous = animations.get(node), from = previous ? getComputedStyle(node).transform : null;
    // Repeated updates keep travelling from their current presentation, never restart a kick.
    if (!from || from === 'none') { from = direction === 'x' ? 'translate3d('+(distance || 10)+'px,0,0)' : 'translate3d(0,4px,0)'; }
    return motion(node,[{transform:from},{transform:'translate3d(0,0,0)'}],node.matches('.dropdown-menu,#search-results,[role=dialog]') ? 220 : 320,true);
  }
  function localRect(node, group) {
    var rect=node.getBoundingClientRect(),base=group.getBoundingClientRect();
    return {x:rect.left-base.left-group.clientLeft+group.scrollLeft,y:rect.top-base.top-group.clientTop+group.scrollTop,w:rect.width,h:rect.height};
  }
  function selection(node, next, snap, saved) {
    var group=node.parentElement;
    var previous=node.style.width ? localRect(node,group) : saved;
    cancel(node); node.style.width=next.w+'px';node.style.height=next.h+'px';
    var end='translate3d('+next.x+'px,'+next.y+'px,0) scale(1,1)';node.style.transform=end;
    if (!snap && previous && next.w && next.h && !reduced.matches) {
      motion(node,[{transform:'translate3d('+previous.x+'px,'+previous.y+'px,0) scale('+(previous.w/next.w)+','+(previous.h/next.h)+')'},{transform:end}],320,false);
    }
  }
  function segmentKey(group) { return document.body.dataset.workspace+':'+(group.classList.contains('ms-tabs')?'studio':'presets'); }
  function rememberSegments(group) { var highlight=group && group.querySelector('.segment-selection');if(highlight){segments[segmentKey(group)]=localRect(highlight,group);} }
  function syncSegments(snap) {
    document.querySelectorAll('.preset-sections,.ms-tabs').forEach(function(group){
      var selected=group.querySelector('button[aria-pressed=true]');if(!selected||!group.getClientRects().length)return;
      var next={x:selected.offsetLeft,y:selected.offsetTop,w:selected.offsetWidth,h:selected.offsetHeight};
      var signature=selected.textContent+':'+next.x+':'+next.y+':'+next.w+':'+next.h;
      if(group._bokaSegment===signature)return;group._bokaSegment=signature;
      var key=segmentKey(group),highlight=group.querySelector('.segment-selection');
      if(!highlight){highlight=document.createElement('span');highlight.className='segment-selection';highlight.setAttribute('aria-hidden','true');group.appendChild(highlight);}
      selection(highlight,next,snap,segments[key]);segments[key]=next;
    });
  }
  function restoreAccess(state) {
    (state.access||[]).forEach(function(item){if(item.node.getAttribute(item.key)===item.temporary){if(item.value===null)item.node.removeAttribute(item.key);else item.node.setAttribute(item.key,item.value);}});
    state.access=[];state.node.removeAttribute('data-closing');
  }
  function finishDisclosure(state) {
    if(disclosures.get(state.node)!==state)return;
    state.node.open=state.open;restoreAccess(state);state.summary.setAttribute('aria-expanded',String(state.open));disclosures.delete(state.node);
  }
  function toggleDisclosure(node,summary) {
    var previous=disclosures.get(node),opening=previous?!previous.open:!node.open;
    var before=node.getBoundingClientRect().height;
    if(previous)restoreAccess(previous);cancel(node);
    var state={node:node,summary:summary,open:opening,access:[]};disclosures.set(node,state);
    node.open=opening;
    var after=node.getBoundingClientRect().height;
    // Retain the actual contents while closing; clip them progressively instead of hiding at t=0.
    node.open=true;summary.setAttribute('aria-expanded',String(opening));
    if(!opening){
      if(node.contains(document.activeElement)&&document.activeElement!==summary)summary.focus({preventScroll:true});
      node.setAttribute('data-closing','true');
      function temporarily(child,key,value){state.access.push({node:child,key:key,value:child.getAttribute(key),temporary:value});child.setAttribute(key,value);}
      Array.prototype.forEach.call(node.children,function(child){if(child!==summary)temporarily(child,'aria-hidden','true');});
      node.querySelectorAll('button,input,select,textarea,a[href],[tabindex],summary').forEach(function(child){if(child!==summary)temporarily(child,'tabindex','-1');});
    }
    var animation=motion(node,[{height:before+'px',overflow:'hidden'},{height:after+'px',overflow:'hidden'}],300,true);
    if(animation)animation.finished.then(function(){finishDisclosure(state);},function(){});else finishDisclosure(state);
  }
  document.addEventListener('click',function(event){
    var group=event.target.closest('.preset-sections,.ms-tabs');if(group)rememberSegments(group);
    var summary=event.target.closest('summary');
    if(summary&&summary.parentNode.tagName==='DETAILS'&&!event.target.closest('a,button,input,select')&&!reduced.matches&&summary.parentNode.animate){event.preventDefault();toggleDisclosure(summary.parentNode,summary);}
    // Buttons use CSS press/release transitions; no second animation resets their scale on click.
  },true);
  document.addEventListener('toggle',function(event){var node=event.target;if(node.tagName==='DETAILS'&&!disclosures.has(node)){var summary=node.querySelector('summary');if(summary)summary.setAttribute('aria-expanded',String(node.open));}syncSegments(false);},true);
  new MutationObserver(function(records){
    var candidates=new Set(),segmentsChanged=false;
    records.forEach(function(record){
      var target=record.target.nodeType===1?record.target:record.target.parentElement;if(!target)return;
      if(record.attributeName==='aria-pressed'){if(target.closest('.preset-sections,.ms-tabs'))segmentsChanged=true;return;}
      if(target.closest('#navigation,.doc-sketch,.doc-preview-viewport,.preset-preview,.ms-card-preview,canvas,[role=status]'))return;
      if(record.type==='attributes'){if(!target.hidden)candidates.add(target);return;}
      var added=Array.prototype.filter.call(record.addedNodes,function(n){return n.nodeType===1;});
      if(!added.length)return;
      added.forEach(function(node){
        if(node.matches('.preset-sections,.ms-tabs')||node.querySelector('.preset-sections,.ms-tabs'))segmentsChanged=true;
        if(node.matches('.dropdown-menu,[role=dialog],.caption-cue,.organizer-groups,.organizer-moves,.youtube-thumbnail,.empty'))candidates.add(node);
      });
      if(target.matches('.workspace-view,.ms-settings,#preset-settings,.font-pairing-grid,.youtube-info'))candidates.add(target);
      // Filtering/search and live status keep their place; do not kick the whole grid per keystroke.
    });
    if(segmentsChanged)syncSegments(false);
    if(reduced.matches)return;
    var nodes=Array.from(candidates);
    // Mutation delivery is before paint. Deferring this to rAF exposed the final layout for a frame.
    nodes.filter(function(node){return node.isConnected&&!node.hidden&&node.getClientRects().length&&!nodes.some(function(parent){return parent!==node&&parent.contains(node);});}).forEach(function(node){if(!animations.has(node)&&!disclosures.has(node))enter(node);});
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-pressed']});
  function stop(){
    Array.from(running).forEach(function(record){var state=disclosures.get(record.node);record.animation.cancel();record.release();if(state)finishDisclosure(state);});
  }
  reduced.addListener(function(){if(reduced.matches)stop();});
  document.addEventListener('visibilitychange',function(){if(document.hidden)stop();});
  window.addEventListener('resize',function(){syncSegments(true);});window.addEventListener('beforeunload',stop);
  window.BokaMotion={enter:enter,selection:selection,busy:function(){var busy=false;running.forEach(function(record){if(record.heavy&&record.node.isConnected)busy=true;});return busy;}};
}());
