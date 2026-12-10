/* CEP 12 motion ownership and lifecycle. UI feedback never delays AE commands. */
(function () {
  'use strict';
  var tokens={duration:560,distance:16,ease:'cubic-bezier(.22,1,.36,1)',closeEase:'cubic-bezier(.32,0,.55,1)',stagger:60,maxDelay:180,popup:220,exit:200,collapse:260,feedback:240};
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  var records=new WeakMap(),running=new Set(),pending=new Map(),prepared=new WeakSet(),signatures=new WeakMap(),feedbackTimes=new WeakMap(),updates=new WeakSet();
  var ghosts=new Set(),disclosures=new WeakMap(),disclosureStates=new Set(),segments={},typingUntil=0,css=window.GoatFXMotionStyles||'';
  var collapses=new Map(), outgoing=new WeakMap();
  var focusable='button,input,select,textarea,a[href],[tabindex],summary';
  var popups='.dropdown-menu,#search-results,.motion-tooltip,[role=dialog],dialog';
  var groups='.shortcut-grid,.preset-grid,.ms-grid,.font-pairing-grid,.collection-links,.doc-tools,.organizer-groups';
  var preview='.doc-sketch,.doc-preview-viewport,.preset-preview canvas,.ms-card-preview canvas,canvas';
  var tooltip=null,tooltipTimer=null,lazy=null,stopped=false,snapshotSheet=null,keyboardMode=true,pressed=new Set(),collectionAnimation=null;
  try{if(window.CSSStyleSheet&&CSSStyleSheet.prototype.replaceSync){snapshotSheet=new CSSStyleSheet();snapshotSheet.replaceSync(css);}}catch(e){snapshotSheet=null;}
  function visible(node){return !!(node&&node.isConnected&&!node.hidden&&node.getClientRects().length);}
  function insidePrepared(node){for(var n=node;n;n=n.parentElement)if(prepared.has(n))return true;return false;}
  function ancestorMotion(node){for(var n=node.parentElement;n;n=n.parentElement)if(records.has(n))return true;return false;}
  function cancel(node){var record=records.get(node);if(record){record.animation.cancel();record.release();}}
  function animate(node,frames,options){
    options=options||{};if(!visible(node)||reduced.matches||!node.animate)return null;
    cancel(node);var hint=node.style.willChange,entering=options.kind==='enter';
    node.style.willChange=frames.some(function(f){return 'height' in f;})?'height':'transform, opacity';
    if(entering)node.setAttribute('data-motion-enter','');
    var animation=node.animate(frames,{duration:options.duration||tokens.duration,delay:options.delay||0,easing:options.easing||tokens.ease,fill:options.hold?'both':'backwards'});
    var record={node:node,animation:animation,kind:options.kind||'motion',stateKey:String(!!node.disabled)+':'+node.classList.contains('creating')};
    record.release=function(){running.delete(record);if(records.get(node)===record){records.delete(node);node.style.willChange=hint;if(entering)node.removeAttribute('data-motion-enter');if(!node.getAttribute('style'))node.removeAttribute('style');}};
    records.set(node,record);running.add(record);
    animation.finished.then(function(){if(!options.hold)record.release();if(options.done)options.done();},record.release);
    return animation;
  }
  function retargetState(node){
    var record=records.get(node),key=String(!!node.disabled)+':'+node.classList.contains('creating');
    if(!record||record.kind!=='enter'||record.stateKey===key)return;
    var shown=getComputedStyle(node),from={opacity:shown.opacity,transform:shown.transform};cancel(node);
    if(node.getAnimations)node.getAnimations().forEach(function(a){if(a.transitionProperty==='opacity'||a.transitionProperty==='transform')a.finish();});
    var base=getComputedStyle(node);animate(node,[from,{opacity:base.opacity,transform:base.transform}],{duration:tokens.feedback,kind:'state'});
  }
  function reveal(node,options){
    options=options||{};if(!visible(node)||reduced.matches)return null;
    var old=outgoing.get(node);if(old)old();
    if(options.popup&&node.id)ghosts.forEach(function(ghost){if(ghost.motionSourceId===node.id)ghost.disposeMotion();});
    if(ancestorMotion(node)){node.classList.remove('motion-pending');pending.delete(node);if(lazy)lazy.unobserve(node);return null;}
    var previous=records.get(node),opacity=previous?getComputedStyle(node).opacity:(options.opacity||'0'),from=previous?getComputedStyle(node).transform:null;
    cancel(node);node.classList.remove('motion-pending');pending.delete(node);if(lazy)lazy.unobserve(node);
    var style=getComputedStyle(node),endOpacity=style.opacity,endTransform=style.transform==='none'?'translate3d(0,0,0)':style.transform;
    var distance=options.distance===undefined?tokens.distance:options.distance;
    if(options.popup){var box=node.getBoundingClientRect();distance=Math.min(8,Math.max(0,innerHeight-box.bottom-2));}
    return animate(node,[{opacity:opacity,transform:from&&from!=='none'?from:'translate3d(0,'+distance+'px,0)'},{opacity:endOpacity,transform:endTransform}],{duration:options.duration||tokens.duration,delay:options.delay||0,kind:'enter'});
  }
  function finishRegion(root){Array.from(running).forEach(function(r){if(root===r.node||root.contains(r.node)){r.animation.finish();r.release();}});}
  function releaseRegion(root){
    Array.from(disclosureStates).forEach(function(s){if(root.contains(s.node))finishDisclosure(s);});
    collapses.forEach(function(state,node){if(root.contains(node))finishCollapse(state);});
    if(ghosts.has(root))root.disposeMotion();
    Array.from(running).forEach(function(r){if(root===r.node||root.contains(r.node))cancel(r.node);});
    pending.forEach(function(value,node){if(root===node||root.contains(node)){if(lazy)lazy.unobserve(node);pending.delete(node);node.classList.remove('motion-pending');}});
  }
  function prepare(root){if(!root)return;prepared.add(root);Promise.resolve().then(function(){prepared.delete(root);});}
  function queueUnit(node,index){
    if(!visible(node)||ancestorMotion(node))return;
    var rect=node.getBoundingClientRect(),area=document.getElementById('scroll-area'),bounds=area&&area.contains(node)?area.getBoundingClientRect():{top:0,bottom:innerHeight};
    if(lazy&&(rect.top>bounds.bottom+64||rect.bottom<bounds.top-64)){
      cancel(node);node.classList.add('motion-pending');pending.set(node,true);lazy.observe(node);return;
    }
    reveal(node,{delay:Math.min(index*tokens.stagger,tokens.maxDelay)});
  }
  function scene(root,force){
    if(!visible(root)||reduced.matches||ancestorMotion(root))return {cancel:function(){},finish:function(){}};
    var signature=[root.firstElementChild,root.lastElementChild,root.childElementCount],old=signatures.get(root);
    if(!force&&old&&old[0]===signature[0]&&old[1]===signature[1]&&old[2]===signature[2])return null;
    signatures.set(root,signature);var units=[],orders=new WeakMap();
    function walk(node){
      if(!visible(node)||node.matches('.nav-selection,.segment-selection,.motion-departure'))return;
      if(node.matches('#workspace,.workspace-view,#scroll-area,.library')||(node.tagName==='DIV'&&!node.className)){signatures.set(node,[node.firstElementChild,node.lastElementChild,node.childElementCount]);Array.prototype.forEach.call(node.children,walk);}
      else if(node.matches(groups)){signatures.set(node,[node.firstElementChild,node.lastElementChild,node.childElementCount]);Array.prototype.forEach.call(node.children,function(child,index){if(visible(child)){orders.set(child,index);units.push(child);}});}
      else units.push(node);
    }
    Array.prototype.forEach.call(root.children,walk);units.forEach(function(node,index){queueUnit(node,orders.has(node)?orders.get(node):index);});
    return {cancel:function(){releaseRegion(root);},finish:function(){finishRegion(root);}};
  }
  function enter(node,options){
    if(!node)return null;
    if(node.matches('#scroll-area,.workspace-view'))return scene(node,true);
    return reveal(node,typeof options==='object'?options:{});
  }
  function enterCollection(node){
    var animation=reveal(node,{duration:260,distance:5,opacity:'.35'});
    collectionAnimation=animation;
    if(animation){var clear=function(){if(collectionAnimation===animation)collectionAnimation=null;};animation.finished.then(clear,clear);}
  }
  function collectionMoving(){return !!collectionAnimation;}
  function snapshot(node,options){
    options=options||{};if(!visible(node)||!css||!Element.prototype.attachShadow)return null;
    var rect=node.getBoundingClientRect(),style=getComputedStyle(node);if(Number(style.opacity)<.03)return null;
    var scroll=node.closest('#scroll-area'),bounds=scroll?scroll.getBoundingClientRect():{top:0,bottom:innerHeight,left:0,right:innerWidth};
    var bleed=options.popup?36:0;
    var top=Math.max(0,rect.top-bleed,bounds.top),left=Math.max(0,rect.left-bleed,bounds.left||0),bottom=Math.min(innerHeight,rect.bottom+bleed,bounds.bottom),right=Math.min(innerWidth,rect.right+bleed,bounds.right||innerWidth);
    if(bottom<=top||right<=left)return null;
    var host=document.createElement('div');host.className='motion-departure';host.dataset.motionKind=options.popup?'popup':'content';host.setAttribute('aria-hidden','true');host.setAttribute('role','presentation');host.tabIndex=-1;
    host.style.cssText='position:fixed;pointer-events:none;overflow:hidden;margin:0;z-index:'+(options.popup?110:20)+';left:'+left+'px;top:'+top+'px;width:'+(right-left)+'px;height:'+(bottom-top)+'px;';
    host.style.font=style.font;host.style.color=style.color;
    var shadow=host.attachShadow({mode:'closed'});if(snapshotSheet&&'adoptedStyleSheets' in shadow)shadow.adoptedStyleSheets=[snapshotSheet];else{var sheet=document.createElement('style');sheet.textContent=css;shadow.appendChild(sheet);}
    var pairs=[],scrolls=[];
    function outside(source){var box=source.getBoundingClientRect();return {box:box,hidden:box.bottom<top||box.top>bottom||box.right<left||box.left>right||!box.height};}
    function cloneTree(source,isRoot){
      if(source.nodeType!==1)return source.cloneNode(false);
      var copy=source.cloneNode(false);pairs.push([source,copy]);
      if(!isRoot&&source.matches('.surface,.field,.check,.preset-card,.ms-card,.font-pairing-card,details')){
        var measure=outside(source);if(measure.hidden){copy.style.height=measure.box.height+'px';copy.style.visibility='hidden';return copy;}
      }
      var children=Array.from(source.childNodes),spacer=null,lastBottom=0;
      children.forEach(function(child){
        if(child.nodeType===1&&child.matches('.caption-cue,.custom-row,.organizer-move')){
          var measure=outside(child);if(measure.hidden){
            if(!spacer){spacer=document.createElement('div');spacer.style.visibility='hidden';spacer.style.marginTop=getComputedStyle(child).marginTop;copy.appendChild(spacer);lastBottom=measure.box.top;}
            spacer.style.height=(parseFloat(spacer.style.height||'0')+Math.max(0,measure.box.bottom-lastBottom))+'px';lastBottom=measure.box.bottom;return;
          }
        }
        spacer=null;copy.appendChild(cloneTree(child,false));
      });return copy;
    }
    var clone=cloneTree(node,true);
    pairs.forEach(function(pair){var source=pair[0],copy=pair[1];

      if(source===node||records.has(source)||source.matches(':hover,:focus')){var presentation=getComputedStyle(source);['opacity','transform','color','backgroundColor','backgroundImage','borderRadius','boxShadow'].forEach(function(key){copy.style[key]=presentation[key];});if(!source.matches(':focus'))copy.style.borderColor=presentation.borderColor;}
      if(source.tagName==='CANVAS'){var box=source.getBoundingClientRect();if(box.bottom>top&&box.top<bottom){try{copy.getContext('2d').drawImage(source,0,0);}catch(e){}}}
      if(source.tagName==='INPUT'){if(source.type!=='file')copy.value=source.value;copy.checked=source.checked;}
      else if(source.tagName==='TEXTAREA'||source.tagName==='SELECT')copy.value=source.value;
      if(source.scrollTop||source.scrollLeft)scrolls.push([copy,source.scrollTop,source.scrollLeft]);
      copy.removeAttribute('autofocus');copy.removeAttribute('contenteditable');copy.removeAttribute('title');
      if(copy.matches('button,input,select,textarea,summary,a,[tabindex]'))copy.tabIndex=-1;
    });
    clone.querySelectorAll('script,iframe,object').forEach(function(n){n.remove();});
    clone.style.position='relative';clone.style.top=(rect.top-top)+'px';clone.style.left=(rect.left-left)+'px';clone.style.bottom='auto';clone.style.right='auto';clone.style.margin='0';clone.style.width=rect.width+'px';clone.style.height=rect.height+'px';clone.style.flex='none';
    // The host already starts at the on-screen rectangle and opacity.
    clone.style.transform='none';clone.style.opacity='1';
    if(options.text!==undefined)clone.textContent=options.text;
    shadow.appendChild(clone);document.body.appendChild(host);scrolls.forEach(function(s){s[0].scrollTop=s[1];s[0].scrollLeft=s[2];});
    return {node:host,opacity:style.opacity};
  }
  function depart(node,options){
    options=options||{};if(reduced.matches||insidePrepared(node))return null;
    var old=outgoing.get(node);if(old)old();
    var shot;try{shot=snapshot(node,options);}catch(error){document.querySelectorAll('.motion-departure').forEach(function(n){if(!ghosts.has(n))n.remove();});return null;}if(!shot)return null;
    while(ghosts.size>=4)ghosts.values().next().value.disposeMotion();
    var host=shot.node;host.motionSourceId=node.id;ghosts.add(host);
    function dispose(){cancel(host);ghosts.delete(host);host.remove();if(outgoing.get(node)===dispose)outgoing.delete(node);}
    outgoing.set(node,dispose);host.disposeMotion=dispose;
    var animation=animate(host,[{opacity:shot.opacity,transform:'translate3d(0,0,0)'},{opacity:0,transform:'translate3d(0,'+(options.popup?3:-5)+'px,0)'}],{duration:options.duration||tokens.exit,easing:tokens.closeEase,hold:true,kind:'exit',done:dispose});
    if(!animation)dispose();return host;
  }
  function focusDescriptor(root){
    var node=document.activeElement;if(!node||!root.contains(node))return null;
    var row=node.closest('.custom-row');return {node:node,tag:node.tagName,id:node.id,key:node.dataset.key||node.dataset.docKey||node.dataset.msKey||node.dataset.transitionKey,label:node.getAttribute('aria-label')||node.title||node.textContent,row:row&&row.querySelector('span')?row.querySelector('span').textContent:null,start:node.selectionStart,end:node.selectionEnd};
  }
  function restoreFocus(root,focus){
    if(!focus||!root.isConnected||document.activeElement!==document.body)return;
    var choices=root.querySelectorAll('input,select,textarea,button,summary,[tabindex]'),match=Array.from(choices).find(function(n){var row=n.closest('.custom-row');return n.tagName===focus.tag&&(!focus.id||n.id===focus.id)&&(!focus.key||(n.dataset.key||n.dataset.docKey||n.dataset.msKey||n.dataset.transitionKey)===focus.key)&&(!focus.label||(n.getAttribute('aria-label')||n.title||n.textContent)===focus.label)&&(!focus.row||(row&&row.querySelector('span')&&row.querySelector('span').textContent===focus.row));});
    if(match&&!match.disabled){settleForFocus(match);match.focus({preventScroll:true});if(focus.start!==null&&typeof match.setSelectionRange==='function'){try{match.setSelectionRange(focus.start,focus.end);}catch(e){}}}
  }
  function beforeUpdate(root,options){
    options=options||{};if(!root||insidePrepared(root)||updates.has(root))return;
    updates.add(root);var focus=focusDescriptor(root);
    var movingCollection=collectionAnimation&&collectionAnimation.effect.target.contains(root);
    if(!options.quiet&&!movingCollection&&performance.now()>typingUntil)depart(root);
    Promise.resolve().then(function(){Promise.resolve().then(function(){updates.delete(root);restoreFocus(root,focus);});});
  }
  function setVisible(node,value,options){
    options=options||{};
    if(node&&options.collapse){collapse(node,value,options);return;}
    if(!node||node.hidden===!value)return;
    var popup=node.matches(popups);
    if(!value)depart(node,Object.assign({popup:popup},options));node.hidden=!value;
    if(value&&!insidePrepared(node)&&!ancestorMotion(node)){var small=node.matches('progress,[role=status]');reveal(node,Object.assign({popup:popup,duration:popup?tokens.popup:small?tokens.feedback:tokens.duration,distance:small?4:tokens.distance},options));}
  }
  function temporary(state,node,key,value){
    state.access.push({node:node,key:key,value:node.getAttribute(key),temporary:value});node.setAttribute(key,value);
  }
  function blockAccess(state,children,trigger){
    var node=state.node;
    if(node.contains(document.activeElement)&&document.activeElement!==trigger){
      if(trigger)trigger.focus({preventScroll:true});
      if(node.contains(document.activeElement)&&document.activeElement!==trigger)document.activeElement.blur();
    }
    node.setAttribute('data-closing','true');
    children.forEach(function(child){
      temporary(state,child,'aria-hidden','true');
      if(child.matches(focusable))temporary(state,child,'tabindex','-1');
      child.querySelectorAll(focusable).forEach(function(control){temporary(state,control,'tabindex','-1');});
    });
  }
  function blockFrame(node){
    var style=getComputedStyle(node);
    return {height:style.height,minHeight:parseFloat(style.minHeight)?style.minHeight:'0px',marginTop:style.marginTop,marginBottom:style.marginBottom,
      paddingTop:style.paddingTop,paddingBottom:style.paddingBottom,borderTopWidth:style.borderTopWidth,
      borderBottomWidth:style.borderBottomWidth,opacity:style.opacity,overflow:'hidden'};
  }
  function finishCollapse(state){
    var node=state.node;if(collapses.get(node)!==state)return;
    collapses.delete(node);node.hidden=!state.open;restoreAccess(state);cancel(node);
    if(state.done)state.done();
  }
  function collapse(node,open,options){
    var previous=collapses.get(node);
    if(previous?previous.open===open:node.hidden===!open)return;
    var start=visible(node)?blockFrame(node):null;
    if(previous){collapses.delete(node);restoreAccess(previous);}
    cancel(node);node.hidden=false;
    var state={node:node,open:open,access:[],done:options.done};collapses.set(node,state);
    if(!visible(node)||reduced.matches||insidePrepared(node)){finishCollapse(state);return;}
    var full=blockFrame(node),empty={height:'0px',minHeight:'0px',marginTop:'0px',marginBottom:'0px',
      paddingTop:'0px',paddingBottom:'0px',borderTopWidth:'0px',borderBottomWidth:'0px',opacity:0,overflow:'hidden'};
    if(!open)blockAccess(state,[node],options.trigger);
    var animation=animate(node,[start||empty,open?full:empty],{duration:tokens.collapse,hold:true,
      easing:open?tokens.ease:tokens.closeEase,kind:'collapse',done:function(){finishCollapse(state);}});
    if(!animation)finishCollapse(state);
  }
  function localRect(node,group){var r=node.getBoundingClientRect(),b=group.getBoundingClientRect();return{x:r.left-b.left-group.clientLeft+group.scrollLeft,y:r.top-b.top-group.clientTop+group.scrollTop,w:r.width,h:r.height};}
  function selection(node,next,snap,saved,timing){
    var previous=node.style.width?localRect(node,node.parentElement):saved;cancel(node);node.style.width=next.w+'px';node.style.height=next.h+'px';
    var end='translate3d('+next.x+'px,'+next.y+'px,0) scale(1,1)';node.style.transform=end;
    if(!snap&&previous&&next.w&&next.h)animate(node,[{transform:'translate3d('+previous.x+'px,'+previous.y+'px,0) scale('+(previous.w/next.w)+','+(previous.h/next.h)+')'},{transform:end}],timing||{duration:300,kind:'indicator'});
  }
  function segmentKey(group){return document.body.dataset.workspace+':'+(group.classList.contains('ms-tabs')?'studio':'presets');}
  function rememberSegment(group){var highlight=group&&group.querySelector('.segment-selection');if(highlight)segments[segmentKey(group)]=localRect(highlight,group);}
  var presetSelectionTiming={duration:420,easing:'cubic-bezier(.45,0,.55,1)',kind:'indicator'};
  function syncSegments(snap){
    document.querySelectorAll('.preset-sections,.ms-tabs').forEach(function(group){
      var selected=group.querySelector('button[aria-pressed=true]');if(!selected||!visible(group))return;
      var next={x:selected.offsetLeft,y:selected.offsetTop,w:selected.offsetWidth,h:selected.offsetHeight},signature=selected.textContent+':'+next.x+':'+next.y+':'+next.w+':'+next.h;
      if(group._goatFxSegment===signature)return;group._goatFxSegment=signature;
      var key=segmentKey(group),highlight=group.querySelector('.segment-selection');if(!highlight){highlight=document.createElement('span');highlight.className='segment-selection';highlight.setAttribute('aria-hidden','true');group.appendChild(highlight);}
      selection(highlight,next,snap,segments[key],group.matches('.preset-sections')?presetSelectionTiming:null);segments[key]=next;
    });
  }
  function restoreAccess(state){(state.access||[]).forEach(function(item){if(item.node.getAttribute(item.key)===item.temporary){if(item.value===null)item.node.removeAttribute(item.key);else item.node.setAttribute(item.key,item.value);}});state.access=[];state.node.removeAttribute('data-closing');}
  function finishDisclosure(state){
    if(disclosures.get(state.node)!==state)return;
    state.node.open=state.open;restoreAccess(state);cancel(state.node);
    if(!state.open)state.children.forEach(cancel);
    state.summary.setAttribute('aria-expanded',String(state.open));disclosures.delete(state.node);disclosureStates.delete(state);
  }
  function toggleDisclosure(node,summary){
    var previous=disclosures.get(node),opening=previous?!previous.open:!node.open,before=node.getBoundingClientRect().height;
    if(previous){restoreAccess(previous);disclosureStates.delete(previous);}cancel(node);
    var children=Array.from(node.children).filter(function(n){return n!==summary;}),presentations=children.map(function(n){var s=getComputedStyle(n);return {opacity:s.opacity,transform:s.transform};});children.forEach(cancel);
    var state={node:node,summary:summary,open:opening,access:[],children:children};disclosures.set(node,state);disclosureStates.add(state);
    var scroller=node.closest('#scroll-area,footer'),scrollTop=scroller&&scroller.scrollTop;
    node.open=opening;var after=node.getBoundingClientRect().height;node.open=true;
    if(scroller&&scroller.scrollTop!==scrollTop)scroller.scrollTop=scrollTop;
    summary.setAttribute('aria-expanded',String(opening));
    if(!opening)blockAccess(state,children,summary);
    children.forEach(function(child,i){
      if(opening&&!previous){reveal(child,{duration:tokens.popup,delay:Math.min(i*20,60),distance:5});return;}
      var resting=getComputedStyle(child);
      animate(child,[presentations[i],opening?{opacity:resting.opacity,transform:resting.transform}:
        {opacity:0,transform:'translate3d(0,-4px,0)'}],{duration:tokens.collapse,hold:!opening,
        easing:opening?tokens.ease:tokens.closeEase,kind:'disclosure-content'});
    });
    var animation=animate(node,[{height:before+'px',overflow:'hidden'},{height:after+'px',overflow:'hidden'}],
      {duration:tokens.collapse,hold:true,easing:opening?tokens.ease:tokens.closeEase,kind:'disclosure',
        done:function(){finishDisclosure(state);}});
    if(!animation)finishDisclosure(state);
  }
  function hideTooltip(){
    if(tooltipTimer!==null){clearTimeout(tooltipTimer);tooltipTimer=null;}
    var state=tooltip;if(!state)return;tooltip=null;
    if(!state.owner.hasAttribute('title'))state.owner.setAttribute('title',state.title);
    var ids=(state.owner.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(id){return id&&id!==state.id;});if(ids.length)state.owner.setAttribute('aria-describedby',ids.join(' '));else state.owner.removeAttribute('aria-describedby');
    if(state.node){depart(state.node,{popup:true});state.node.remove();}
  }
  function showTooltip(owner){
    if(!owner||!owner.isConnected||!owner.title||document.querySelector('.dropdown-menu'))return;
    hideTooltip();var text=owner.title,id='goat-fx-motion-tooltip',node=document.createElement('div');node.id=id;node.className='motion-tooltip';node.setAttribute('role','tooltip');node.textContent=text;node.style.maxWidth=Math.max(80,Math.min(320,innerWidth-24))+'px';
    tooltip={owner:owner,title:text,id:id,node:node};owner.removeAttribute('title');var ids=owner.getAttribute('aria-describedby');owner.setAttribute('aria-describedby',(ids?ids+' ':'')+id);document.body.appendChild(node);
    var rect=owner.getBoundingClientRect(),size=node.getBoundingClientRect(),top=rect.bottom+8;if(top+size.height>innerHeight-8)top=rect.top-size.height-8;
    node.style.left=Math.max(8,Math.min(rect.left,innerWidth-size.width-8))+'px';node.style.top=Math.max(8,Math.min(top,innerHeight-size.height-8))+'px';reveal(node,{popup:true,duration:tokens.popup});
  }
  function planTooltip(owner){if(tooltip&&tooltip.owner===owner)return;hideTooltip();if(owner&&owner.title&&!owner.closest('[data-tile-editing]'))tooltipTimer=setTimeout(function(){tooltipTimer=null;showTooltip(owner);},450);}
  document.addEventListener('mouseover',function(event){if(tooltip&&tooltip.owner.contains(event.target))return;var owner=event.target.closest('[title]');if(owner&&(!event.relatedTarget||!owner.contains(event.relatedTarget)))planTooltip(owner);});
  document.addEventListener('mouseout',function(event){if(tooltip&&tooltip.owner.contains(event.target)&&(!event.relatedTarget||!tooltip.owner.contains(event.relatedTarget)))hideTooltip();else if(tooltipTimer!==null&&event.target.closest('[title]')&&(!event.relatedTarget||!event.target.closest('[title]').contains(event.relatedTarget)))hideTooltip();});
  function settleForFocus(target){
    for(var n=target;n;n=n.parentElement){if(pending.has(n)){n.classList.remove('motion-pending');pending.delete(n);if(lazy)lazy.unobserve(n);}var record=records.get(n);if(record&&record.kind==='enter'){record.animation.finish();record.release();}}
  }
  function resumePressed(){pressed.forEach(function(record){if(record.node.isConnected&&records.get(record.node)===record&&record.animation.playState==='paused')record.animation.play();});pressed.clear();}
  document.addEventListener('pointerdown',function(event){
    keyboardMode=false;for(var n=event.target;n;n=n.parentElement){var record=records.get(n);if(record&&record.kind==='enter'){record.animation.pause();pressed.add(record);}}
  },true);
  document.addEventListener('pointerup',function(){setTimeout(resumePressed,0);},true);
  document.addEventListener('pointercancel',resumePressed,true);window.addEventListener('blur',resumePressed);
  document.addEventListener('focusin',function(event){var owner=event.target.closest('[title]');if(owner)planTooltip(owner);if(keyboardMode)settleForFocus(event.target);});
  document.addEventListener('focusout',hideTooltip);
  document.addEventListener('mousedown',hideTooltip,true);
  document.addEventListener('keydown',function(event){keyboardMode=true;if(event.key==='Escape')hideTooltip();});
  document.addEventListener('scroll',hideTooltip,true);
  document.addEventListener('click',function(event){
    var group=event.target.closest('.preset-sections,.ms-tabs');if(group)rememberSegment(group);
    var summary=event.target.closest('summary');if(summary&&summary.parentNode.tagName==='DETAILS'&&!event.target.closest('a,button,input,select')&&!reduced.matches&&summary.parentNode.animate){event.preventDefault();toggleDisclosure(summary.parentNode,summary);}
  },true);
  document.addEventListener('input',function(event){if(event.target.matches('input[type=search],input[type=text],input[type=number],textarea'))typingUntil=performance.now()+180;},true);
  document.addEventListener('toggle',function(event){var node=event.target;if(node.tagName==='DETAILS'&&!disclosures.has(node)){var summary=node.querySelector('summary');if(summary)summary.setAttribute('aria-expanded',String(node.open));if(node.open)Array.from(node.children).forEach(function(child){if(child!==summary&&!ancestorMotion(child))reveal(child);});}syncSegments(false);},true);
  if(window.IntersectionObserver)lazy=new IntersectionObserver(function(entries){var index=0;entries.forEach(function(entry){if(entry.isIntersecting&&pending.has(entry.target)){reveal(entry.target,{delay:Math.min(index++*tokens.stagger,tokens.maxDelay)});}});},{root:document.getElementById('scroll-area'),rootMargin:'64px 0px',threshold:.01});
  var observer=new MutationObserver(function(mutations){
    if(stopped)return;var candidates=new Set(),segmentDirty=false,feedback=new Map();
    mutations.forEach(function(mutation){
      var target=mutation.target.nodeType===1?mutation.target:mutation.target.parentElement;if(!target||target.closest('.motion-departure,.motion-tooltip'))return;
      Array.from(mutation.removedNodes||[]).forEach(function(n){if(n.nodeType===1&&!n.isConnected)releaseRegion(n);});
      if(mutation.attributeName==='class'||mutation.attributeName==='disabled'){retargetState(target);if(tooltip&&tooltip.owner===target&&mutation.attributeName==='disabled')hideTooltip();return;}
      if(mutation.attributeName==='title'){if(tooltip&&tooltip.owner===target&&target.hasAttribute('title'))hideTooltip();return;}
      if(mutation.attributeName==='aria-pressed'){if(target.closest('.preset-sections,.ms-tabs'))segmentDirty=true;return;}
      if(target.closest(preview))return;
      if(mutation.type==='attributes'){if(!target.hidden)candidates.add(target);return;}
      var isFeedback=target.matches('[role=status],#status,#connection,.ms-status,.caption-error,.font-pairing-state,#doc-validation,#doc-timing');
      if(isFeedback){if(target.hasAttribute('data-quiet-feedback')&&!target.classList.contains('caption-error'))return;var oldText=Array.from(mutation.removedNodes).map(function(n){return n.textContent;}).join('');if(oldText!==target.textContent)feedback.set(target,oldText);return;}
      var added=Array.from(mutation.addedNodes).filter(function(n){return n.nodeType===1;});if(!added.length)return;
      added.forEach(function(node){
        if(node.matches('.preset-sections,.ms-tabs')||node.querySelector('.preset-sections,.ms-tabs'))segmentDirty=true;
        if(node.matches('.dropdown-menu,[role=dialog],dialog,[aria-modal=true],.caption-cue,.organizer-groups,.organizer-moves,.youtube-thumbnail,.empty'))candidates.add(node);
      });
      if(target.matches('#workspace'))Array.from(target.children).forEach(function(n){candidates.add(n);});
      else if(target.matches('.workspace-view,.ms-settings,#preset-settings,.font-pairing-grid,.preset-grid,.ms-grid,#transition-gallery,#search-results,.youtube-info')||updates.has(target))candidates.add(target);
    });
    if(segmentDirty)syncSegments(false);
    if(reduced.matches)return;
    var nodes=Array.from(candidates).filter(function(node){return visible(node)&&!node.matches('.segment-selection,.nav-selection')&&!Array.from(candidates).some(function(parent){return parent!==node&&parent.contains(node);});});
    nodes.forEach(function(node){
      if(records.has(node)||disclosures.has(node)||ancestorMotion(node)||insidePrepared(node))return;
      if(performance.now()<typingUntil&&node.matches('.preset-grid,.ms-grid,#transition-gallery,#search-results,.font-pairing-grid'))return;
      if(node.matches('.workspace-view'))scene(node,false);
      else if(node.matches(groups))scene(node,false);
      else reveal(node,{popup:node.matches('.dropdown-menu,#search-results,[role=dialog],dialog'),duration:node.matches('.dropdown-menu,#search-results')?tokens.popup:tokens.duration});
    });
    feedback.forEach(function(previous,node){var now=performance.now();if(!visible(node)||!node.textContent||ancestorMotion(node)||now-(feedbackTimes.get(node)||-1000)<600)return;feedbackTimes.set(node,now);if(previous)depart(node,{text:previous,duration:140});reveal(node,{distance:4,duration:tokens.feedback});});
  });
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-pressed','disabled','title','class']});
  function stop(){
    pressed.clear();hideTooltip();
    collapses.forEach(finishCollapse);
    Array.from(disclosureStates).forEach(finishDisclosure);Array.from(running).forEach(function(record){cancel(record.node);});
    pending.forEach(function(value,node){node.classList.remove('motion-pending');if(lazy)lazy.unobserve(node);});pending.clear();
    ghosts.forEach(function(node){node.disposeMotion();});
  }
  reduced.addListener(function(){if(reduced.matches)stop();});
  document.addEventListener('visibilitychange',function(){if(document.hidden)stop();});
  window.addEventListener('resize',function(){hideTooltip();syncSegments(true);});
  window.addEventListener('beforeunload',function(){stopped=true;stop();observer.disconnect();if(lazy)lazy.disconnect();});
  window.GoatFXMotion={tokens:tokens,enter:enter,enterCollection:enterCollection,scene:scene,depart:depart,beforeUpdate:beforeUpdate,setVisible:setVisible,prepare:prepare,release:releaseRegion,selection:selection,hideTooltip:hideTooltip,settleForFocus:settleForFocus,busy:collectionMoving,stats:function(){return {running:running.size,exits:ghosts.size,pending:pending.size,system:'fade-slide-up'};}};
  if(window.GoatFXMotionBoot)clearTimeout(GoatFXMotionBoot);document.documentElement.classList.remove('motion-boot');
  if(!reduced.matches){reveal(document.querySelector('.sidebar'));reveal(document.querySelector('footer'),{delay:120});}
}());
