/* Native-keyframe Universal Motion browser. */
(function(){
  'use strict';
  var requestFrame=window.GoatFXFrames?GoatFXFrames.request:requestAnimationFrame, cancelFrame=window.GoatFXFrames?GoatFXFrames.cancel:cancelAnimationFrame;
  var motion=GoatFXMotionData,mo=motion.defaults(),root=null,openTransitions,context=null,selectedSignature='',busy=false,poll=null,raf=null,playing=true,progress=0,query='',searchOpen=false,category=motion.categories[0],filter='all',pageIndex=0,epoch=0;
  var session=null,picked=false;
  var galleryTime=0,previewTime=0,galleryLeg=700;
  var logo=new Image(),marks=[],mosaic=document.createElement('canvas');
  logo.onload=paint;
  logo.src='assets/goat-fx-logo-v1.png';
  var favorites=[],recent=[];try{favorites=JSON.parse(localStorage.getItem('goat-fx.motion.favorites')||'[]');recent=JSON.parse(localStorage.getItem('goat-fx.motion.recent')||'[]');if(!Array.isArray(favorites))favorites=[];if(!Array.isArray(recent))recent=[];}catch(e){favorites=[];recent=[];}
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function button(parent,text,fn,cls){var b=el('button',cls||'',text);b.type='button';b.addEventListener('click',fn);parent.appendChild(b);return b;}
  function note(parent,text,cls){parent.appendChild(el('p',cls||'muted',text));}
  function message(text,error){var n=root&&root.querySelector('.ms-status');if(n){n.textContent=text;n.className='ms-status '+(error?'caption-error':'muted');}var footer=document.getElementById('status');if(footer){footer.textContent=text;footer.className=error?'error':'success';}}
  function save(){try{localStorage.setItem('goat-fx.motion.favorites',JSON.stringify(favorites));localStorage.setItem('goat-fx.motion.recent',JSON.stringify(recent));}catch(e){message('Browser storage is unavailable; favorites will last for this session only.',false);}}
  function expected(){return {compId:context.compId,ids:context.layers.map(function(l){return l.id;})};}
  async function refresh(){if(!root||!root.isConnected||busy||document.hidden)return;var token=epoch;try{var r=await GoatFXBridge.call('motionContext');if(token!==epoch||!root||!root.isConnected)return;if(!r.ok)throw new Error(r.error||'Selection unavailable');context=r.value;var sig=JSON.stringify([context.compId,context.layers]);if(sig!==selectedSignature){selectedSignature=sig;render();}}catch(e){message(e.message,true);}}
  function field(parent,key,label,choices){var o=mo,wrap=el('label','field'),input=el(choices?'select':'input');wrap.appendChild(el('span','',label));input.dataset.msKey=key;input.setAttribute('aria-label',label);input.title=label;
    if(choices){choices.forEach(function(v){var n=el('option','',Array.isArray(v)?v[1]:v);n.value=Array.isArray(v)?v[0]:v;input.appendChild(n);});input.value=String(o[key]);}
    else if(typeof o[key]==='boolean'){input.type='checkbox';input.checked=o[key];wrap.className='check';}
    else{input.type='number';input.step=/^(duration|stagger|delay|startOffset)$/.test(key)?'.05':'1';input.value=o[key];var ranges={duration:[.08,30],intensity:[1,200],overshoot:[0,50],stagger:[0,10],delay:[0,60],startOffset:[-60,60],cycles:[1,20]};if(ranges[key]){input.min=ranges[key][0];input.max=ranges[key][1];}}
    input.addEventListener(choices||input.type==='checkbox'?'change':'input',function(){o[key]=input.type==='checkbox'?input.checked:choices?input.value:Number(input.value);if(key==='mode'&&o.mode!=='entrance')o.loop=false;if(key==='id'){if(!motion.find(o.id).loop)o.loop=false;restartPreview();syncSelectedCards();}if(/^(id|loop|mode|easing)$/.test(key))renderSettings();paint();});wrap.appendChild(input);parent.appendChild(wrap);return input;
  }
  function logoMark(index){
    if(marks[index])return marks[index];
    var canvas=el('canvas'),size=512,ctx=canvas.getContext('2d');
    canvas.width=canvas.height=size;
    var fit=size/Math.max(logo.naturalWidth,logo.naturalHeight);
    var w=logo.naturalWidth*fit,h=logo.naturalHeight*fit;
    ctx.drawImage(logo,(size-w)/2,(size-h)/2,w,h);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle=['#F0F2F6','#B9C9FF','#F4C879'][index];
    ctx.fillRect(0,0,size,size);marks[index]=canvas;
    return canvas;
  }
  function cycleLength(leg){return 2*leg+520;}
  function cyclePosition(elapsed,leg){return (elapsed%cycleLength(leg))/cycleLength(leg);}
  function motionPhase(position,leg){
    var elapsed=position*cycleLength(leg);
    return Math.max(0,Math.min(1,elapsed/leg,(2*leg+400-elapsed)/leg));
  }
  function previewLeg(){return Math.max(.08,Number(mo.duration)||.7)*2000;}
  function restartPreview(){previewTime=0;progress=0;playing=true;}
  function draw(canvas,t,id,rect,o){
    var scale=Math.min(2,devicePixelRatio||1),w=Math.round(rect.width*scale),h=Math.round(rect.height*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    var ctx=canvas.getContext('2d'),size=Math.min(w,h)*.76,edge=-size/2,preset=motion.find(id);
    ctx.fillStyle='#202126';ctx.fillRect(0,0,w,h);
    function shot(m){
      ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,m.opacity));
      ctx.translate(w/2+m.x*w*.65,h/2+m.y*h*.65);ctx.rotate(m.rotation*Math.PI/180);
      ctx.scale(Math.max(.01,m.sx*Math.cos((m.ry||0)*Math.PI/180)),Math.max(.01,m.sy*Math.cos((m.rx||0)*Math.PI/180)));
      if(m.blur)ctx.filter='blur('+m.blur*w/1920+'px)';
      var mark=logoMark(0);
      if(m.pixel){
        var pixels=Math.max(2,Math.round(size/(1+m.pixel/2)));
        if(mosaic.width!==pixels||mosaic.height!==pixels)mosaic.width=mosaic.height=pixels;
        var small=mosaic.getContext('2d');small.clearRect(0,0,pixels,pixels);small.drawImage(mark,0,0,pixels,pixels);
        ctx.imageSmoothingEnabled=false;ctx.drawImage(mosaic,edge,edge,size,size);
      }else{
        var warp=(m.warp||0)/100;
        ctx.drawImage(mark,edge,edge,size,size);
        if(warp){ctx.save();ctx.beginPath();ctx.arc(0,0,size*.46,0,Math.PI*2);ctx.clip();ctx.scale(1+warp*.25,1+warp*.6);ctx.drawImage(mark,edge,edge,size,size);ctx.restore();}
      }
      if(m.rgb){ctx.globalCompositeOperation='screen';ctx.globalAlpha=m.opacity*m.rgb*.3;ctx.translate(w*.025,0);ctx.drawImage(logoMark(2),edge,edge,size,size);}
      if(m.light){ctx.globalCompositeOperation='screen';ctx.globalAlpha=Math.min(.6,m.light/3);ctx.drawImage(logoMark(2),edge,edge,size,size);}
      ctx.restore();
    }
    shot(motion.sample(preset,t,o));
  }
  function paint(){
    if(!root||!root.isConnected||!logo.naturalWidth)return;
    var area=document.getElementById('scroll-area').getBoundingClientRect();
    var incoming=root.querySelectorAll('canvas[data-ms-id]'),active=Object.assign({},mo,{loop:false,reverse:false});
    var defaults=motion.defaults(),signature='motion:'+JSON.stringify(active)+':'+devicePixelRatio;
    var cards=Array.prototype.map.call(incoming,function(c){return {canvas:c,rect:c.getBoundingClientRect()};});
    cards.forEach(function(card){
      var c=card.canvas,r=card.rect;if(!r.width||!r.height||r.bottom<area.top||r.top>area.bottom)return;
      var detail=c.classList.contains('ms-main'),leg=detail?previewLeg():galleryLeg;
      var position=detail?progress:cyclePosition(galleryTime,leg),phase=motionPhase(position,leg);
      var key=(detail?signature:'motion:'+devicePixelRatio)+':'+c.dataset.msId+':'+phase+':'+r.width+':'+r.height;
      if(c._goatFxFrame===key)return;
      c._goatFxFrame=key;draw(c,phase,c.dataset.msId,r,detail?active:defaults);
    });
    var range=root.querySelector('.ms-scrub');if(range)range.value=Math.round(progress*100);
  }
  function animate(){
    if(raf!==null)cancelFrame(raf);
    var last=null;
    function tick(now){
      if(!root||!root.isConnected||document.hidden){raf=null;return;}
      var delta=last===null?0:now-last;last=now;
      if(!GoatFXMotion.busy()){
        galleryTime+=delta;
        if(playing){previewTime+=delta;progress=cyclePosition(previewTime,previewLeg());}
        paint();
      }
      raf=requestFrame(tick);
    }
    raf=requestFrame(tick);
  }
  function addFavorite(parent,preset){
    var key='motion:'+preset.id;
    var star=button(parent,'',function(){
      var at=favorites.indexOf(key);
      if(at<0)favorites.push(key);else favorites.splice(at,1);
      update();save();
      if(filter==='favorites')renderGallery();
    },'ms-favorite');
    function update(){
      var starred=favorites.includes(key);
      star.textContent=starred?'★':'☆';star.setAttribute('aria-pressed',String(starred));
    }
    star.setAttribute('aria-label','Favorite '+preset.name);update();
  }
  function renderSettings(){
    var box=root.querySelector('.ms-settings');
    if(!picked){box.hidden=true;return;}
    GoatFXMotion.beforeUpdate(box);box.textContent='';box.hidden=false;
    var p=motion.find(mo.id),head=el('div','section-heading'),name=el('h3','',p.name);
    name.tabIndex=-1;head.appendChild(name);
    head.appendChild(el('span','badge','Native keys'));
    addFavorite(head,p);box.appendChild(head);
    if(p.rx||p.ry||p.effect==='depth')note(box,'Enables native 3D. Check the result if your composition uses a camera.');
    var sample=el('canvas','ms-main');sample.dataset.msId=p.id;sample.setAttribute('aria-label',p.name+' illustrative preview');box.appendChild(sample);var transport=el('div','transport');box.appendChild(transport);button(transport,'Preview',restartPreview);button(transport,'Pause',function(){playing=false;});var slider=el('input','ms-scrub');slider.type='range';slider.min=0;slider.max=100;slider.value=progress*100;slider.setAttribute('aria-label','Studio preview timeline');slider.addEventListener('input',function(){playing=false;progress=Number(slider.value)/100;paint();});transport.appendChild(slider);note(box,'Looping preview · 0.5× playback');
    var controls=el('div','fields');box.appendChild(controls);field(controls,'id','Variation',motion.catalog.filter(function(v){return v.category===p.category;}).map(function(v){return [v.id,v.name];}));field(controls,'duration','Duration (seconds)');field(controls,'intensity','Intensity (%)');
    field(controls,'mode','Animation mode',[['entrance','Entrance'],['exit','Exit'],['both','Entrance + Exit']]);field(controls,'startAt','Start at',[['current','Playhead'],['inPoint','Layer edges']]);if(p.x||p.y)field(controls,'direction','Direction',[['preset','Preset direction'],['left','Left'],['right','Right'],['up','Up'],['down','Down']]);field(controls,'easing','Easing',[['preset','Preset timing'],['smooth','Smooth'],['soft','Cinematic'],['swift','Fast ease out'],['back','Overshoot'],['spring','Spring']]);if(/back|elastic|spring|bounce|heavy|double|anticipate/i.test(mo.easing==='preset'?p.curve:mo.easing))field(controls,'overshoot','Overshoot (%)');field(controls,'stagger','Stagger (seconds)');field(controls,'delay','Delay (seconds)');field(controls,'startOffset','Start offset (seconds)');field(controls,'reverse','Reverse animation');if(p.loop&&mo.mode==='entrance'){field(controls,'loop','Loop motion');if(mo.loop)field(controls,'cycles','Loop cycles');}note(box,'Keeps anchor points and baseline transforms. Moves in parent space when parented. Existing keys in the affected range are protected; undo before reapplying. Multiple layers stagger in timeline stack order.');
    field(controls,'motionBlur','Motion Blur');var apply=button(box,'Apply Motion',applyPreset,'primary ms-apply');apply.disabled=busy||!context||!context.comp||!context.layers.length;paint();
  }
  function syncSelectedCards(){
    root.querySelectorAll('.ms-card-preview').forEach(function(pick){
      var selected=picked&&mo.id===pick.firstElementChild.dataset.msId;
      pick.parentElement.classList.toggle('selected',selected);pick.setAttribute('aria-pressed',String(selected));
    });
  }
  function renderGallery(){var grid=root.querySelector('.ms-grid'),paging=root.querySelector('.ms-pages');GoatFXMotion.beforeUpdate(grid);GoatFXMotion.beforeUpdate(paging);grid.textContent='';paging.textContent='';var list=motion.catalog.filter(function(p){var key='motion:'+p.id;return (query||filter!=='all'||p.category===category)&&(!query||(p.name+' '+p.category).toLowerCase().includes(query.toLowerCase()))&&(filter==='all'||filter==='favorites'&&favorites.includes(key)||filter==='recent'&&recent.includes(key));});if(filter==='recent')list.sort(function(a,b){return recent.indexOf('motion:'+a.id)-recent.indexOf('motion:'+b.id);});var pages=Math.max(1,Math.ceil(list.length/8));pageIndex=Math.min(pageIndex,pages-1);
    list.slice(pageIndex*8,pageIndex*8+8).forEach(function(p){
      var card=el('article','ms-card'),pick=button(card,'',function(){
        mo.id=p.id;picked=true;
        if(!p.loop)mo.loop=false;
        restartPreview();syncSelectedCards();renderSettings();
        var settings=root.querySelector('.ms-settings');
        settings.scrollIntoView({block:'start'});settings.querySelector('h3').focus({preventScroll:true});
      },'ms-card-preview');
      pick.setAttribute('aria-label','Preview '+p.name);
      var canvas=el('canvas');canvas.dataset.msId=p.id;pick.appendChild(canvas);grid.appendChild(card);
    });
    if(!list.length)note(grid,'No matching presets.');
    if(pages>1){
      button(paging,'Previous',function(){pageIndex--;renderGallery();}).disabled=pageIndex===0;
      paging.appendChild(el('span','','Page '+(pageIndex+1)+' / '+pages));
      button(paging,'Next',function(){pageIndex++;renderGallery();}).disabled=pageIndex===pages-1;
    }
    syncSelectedCards();paint();
  }
  async function applyPreset(){if(busy||!context)return;try{var options=motion.validate(mo),selection=expected();busy=true;root.querySelectorAll('button,input,select').forEach(function(n){n.disabled=true;});message('Applying native animation…');var r=await GoatFXBridge.call('motionApply',{options:options,expected:selection});if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'The animation could not be applied.');var key='motion:'+options.id;recent=[key].concat(recent.filter(function(v){return v!==key;})).slice(0,30);save();busy=false;render();message(r.value.message+(r.notices&&r.notices.length?' '+r.notices.join(' '):''));}catch(e){busy=false;render();message(e.message,true);}}
  function buildSearch(heading){
    var input=el('input','ms-search-field');
    input.id='ms-search';input.type='search';input.placeholder='Search motions…';
    input.setAttribute('aria-label','Search studio presets');input.value=query;
    var toggle=button(heading,'',function(){setOpen(!searchOpen);},'ms-search-toggle');
    toggle.title='Search presets';toggle.setAttribute('aria-label','Search studio presets');
    toggle.setAttribute('aria-controls',input.id);
    function sync(){
      toggle.setAttribute('aria-expanded',String(searchOpen));
      input.hidden=!searchOpen;
    }
    function setOpen(open){
      searchOpen=open;sync();
      if(open){input.focus({preventScroll:true});return;}
      if(query){query='';input.value='';pageIndex=0;renderGallery();}
      toggle.focus({preventScroll:true});
    }
    input.addEventListener('input',function(){query=input.value;pageIndex=0;renderGallery();});
    input.addEventListener('keydown',function(event){
      if(event.key==='Escape'){event.preventDefault();setOpen(false);}
    });
    heading.appendChild(input);sync();
    return input;
  }
  function render(){if(!root||!root.isConnected)return;root.classList.add('motion-studio');GoatFXMotion.beforeUpdate(root);root.textContent='';var title=el('div','workspace-heading');title.appendChild(el('div','eyebrow','MOTION TOOLS'));title.appendChild(el('h1','','Universal Motion'));title.appendChild(el('p','muted','Choose a motion, preview it, then apply to selected layers.'));root.appendChild(title);var search=buildSearch(title);button(root,'Transitions',openTransitions,'ms-transitions');
    if(context&&context.layers.length>2)note(root,'Multiple layers will use staggered motion.');var status=el('p','ms-status muted','');status.setAttribute('role','status');root.appendChild(status);
    var tools=el('div','library-tools');root.appendChild(tools);var select=el('select');select.setAttribute('aria-label','Studio category');motion.categories.forEach(function(c){var op=el('option','',c);select.appendChild(op);});select.value=category;select.addEventListener('change',function(){category=select.value;query='';search.value='';filter='all';collection.value=filter;pageIndex=0;renderGallery();});tools.appendChild(select);var collection=el('select');collection.setAttribute('aria-label','Studio collection');[['all','All presets'],['favorites','Favorites'],['recent','Recently used']].forEach(function(v){var op=el('option','',v[1]);op.value=v[0];collection.appendChild(op);});collection.value=filter;collection.addEventListener('change',function(){filter=collection.value;pageIndex=0;renderGallery();});tools.appendChild(collection);
    root.appendChild(el('div','ms-grid'));root.appendChild(el('div','ms-pages'));root.appendChild(el('section','surface ms-settings'));renderGallery();renderSettings();if(busy)root.querySelectorAll('button,input,select').forEach(function(n){n.disabled=true;});
  }
  function stop(){if(root){session={category:category,query:query,searchOpen:searchOpen,filter:filter,pageIndex:pageIndex,progress:progress,playing:playing,context:context,signature:selectedSignature};}epoch++;if(poll!==null)clearInterval(poll);poll=null;if(raf!==null)cancelFrame(raf);raf=null;root=null;}
  function build(parent,callback){stop();root=parent;openTransitions=callback;var saved=session;category=saved?saved.category:motion.categories[0];query=saved?saved.query:'';searchOpen=!!(saved&&saved.searchOpen);filter=saved?saved.filter:'all';pageIndex=saved?saved.pageIndex:0;progress=saved?saved.progress:0;previewTime=progress*cycleLength(previewLeg());playing=saved?saved.playing:true;selectedSignature=saved?saved.signature:'';context=saved?saved.context:null;render();refresh();poll=setInterval(refresh,1600);animate();}
  window.GoatFXMotionStudio={build:build,stop:stop,refresh:refresh,select:function(id){if(!root)return;category=motion.find(id).category;mo.id=id;picked=true;query='';searchOpen=false;pageIndex=0;restartPreview();render();}};
  window.addEventListener('focus',refresh);window.addEventListener('resize',paint);document.addEventListener('scroll',paint,true);document.addEventListener('visibilitychange',function(){if(!document.hidden&&root){refresh();animate();}});
}());
