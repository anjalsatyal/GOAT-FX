/* Shared browser for native-keyframe Universal Motion and the two-layer studio. */
(function(){
  'use strict';
  var requestFrame=window.GoatFXFrames?GoatFXFrames.request:requestAnimationFrame, cancelFrame=window.GoatFXFrames?GoatFXFrames.cancel:cancelAnimationFrame;
  var motion=GoatFXMotionData,pairs=GoatFXPairData,mo=motion.defaults(),po=pairs.defaults(),root=null,mode='motion',preferred='motion',context=null,selectedSignature='',busy=false,poll=null,raf=null,playing=true,progress=0,query='',searchOpen=false,category=motion.categories[0],filter='all',pageIndex=0,epoch=0;
  var sessions={},sessionKey='motion',picked={motion:false,pair:false};
  var galleryTime=0,previewTime=0,galleryLeg=700;
  var logo=new Image(),marks=[],mosaic=document.createElement('canvas');
  logo.onload=paint;
  logo.src='assets/goat-fx-logo-v1.png';
  var favorites=[],recent=[];try{favorites=JSON.parse(localStorage.getItem('goat-fx.motion.favorites')||'[]');recent=JSON.parse(localStorage.getItem('goat-fx.motion.recent')||'[]');if(!Array.isArray(favorites))favorites=[];if(!Array.isArray(recent))recent=[];}catch(e){favorites=[];recent=[];}
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function button(parent,text,fn,cls){var b=el('button',cls||'',text);b.type='button';b.addEventListener('click',fn);parent.appendChild(b);return b;}
  function note(parent,text,cls){parent.appendChild(el('p',cls||'muted',text));}
  function data(){return mode==='motion'?motion:pairs;}
  function opts(){return mode==='motion'?mo:po;}
  function message(text,error){var n=root&&root.querySelector('.ms-status');if(n){n.textContent=text;n.className='ms-status '+(error?'caption-error':'muted');}var footer=document.getElementById('status');if(footer){footer.textContent=text;footer.className=error?'error':'success';}}
  function save(){try{localStorage.setItem('goat-fx.motion.favorites',JSON.stringify(favorites));localStorage.setItem('goat-fx.motion.recent',JSON.stringify(recent));}catch(e){message('Browser storage is unavailable; favorites will last for this session only.',false);}}
  function expected(){return {compId:context.compId,ids:context.layers.map(function(l){return l.id;})};}
  function ordered(){var s=context.layers.slice().sort(function(a,b){return a.inPoint-b.inPoint||b.index-a.index;});if(po.swap)s.reverse();return s;}
  async function refresh(){if(!root||!root.isConnected||busy||document.hidden)return;var token=epoch;try{var r=await GoatFXBridge.call('motionContext');if(token!==epoch||!root||!root.isConnected)return;if(!r.ok)throw new Error(r.error||'Selection unavailable');context=r.value;var sig=JSON.stringify([context.compId,context.layers]);if(sig!==selectedSignature){selectedSignature=sig;if(mode==='pair'&&context.layers.length!==2){mode='motion';category=motion.categories[0];query='';searchOpen=false;pageIndex=0;}else if(preferred==='auto'&&context.layers.length===2){mode='pair';category=pairs.categories[0];preferred='manual';}render();}}catch(e){message(e.message,true);}}
  function chooseMode(next){mode=next;preferred='manual';category=data().categories[0];query='';searchOpen=false;filter='all';pageIndex=0;restartPreview();render();}
  function field(parent,key,label,choices){var o=opts(),wrap=el('label','field'),input=el(choices?'select':'input');wrap.appendChild(el('span','',label));input.dataset.msKey=key;input.setAttribute('aria-label',label);input.title=label;
    if(choices){choices.forEach(function(v){var n=el('option','',Array.isArray(v)?v[1]:v);n.value=Array.isArray(v)?v[0]:v;input.appendChild(n);});input.value=String(o[key]);}
    else if(typeof o[key]==='boolean'){input.type='checkbox';input.checked=o[key];wrap.className='check';}
    else{input.type='number';input.step=/^(duration|stagger|delay|startOffset)$/.test(key)?'.05':'1';input.value=o[key];var ranges={duration:[.08,mode==='motion'?30:20],intensity:[1,200],overshoot:[0,50],stagger:[0,10],delay:[0,60],startOffset:[-60,60],cycles:[1,20],distortion:[0,100],complexity:[3,32],feather:[0,500],sourceMask:[1,100],targetMask:[1,100],correspondence:[0,500]};if(ranges[key]){input.min=ranges[key][0];input.max=ranges[key][1];}}
    input.addEventListener(choices||input.type==='checkbox'?'change':'input',function(){o[key]=input.type==='checkbox'?input.checked:choices?input.value:Number(input.value);if(key==='mode'&&o.mode!=='entrance')o.loop=false;if(key==='id'){if(mode==='motion'&&!motion.find(o.id).loop)o.loop=false;restartPreview();syncSelectedCards();}if(/^(id|loop|mode|swap|easing)$/.test(key))renderSettings();paint();});wrap.appendChild(input);parent.appendChild(wrap);return input;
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
  function previewLeg(){return Math.max(.08,Number(opts().duration)||.7)*2000;}
  function restartPreview(){previewTime=0;progress=0;playing=true;}
  function draw(canvas,t,id,rect,o){
    var scale=Math.min(2,devicePixelRatio||1),w=Math.round(rect.width*scale),h=Math.round(rect.height*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    var ctx=canvas.getContext('2d'),size=Math.min(w,h)*.76,edge=-size/2,preset=data().find(id);
    ctx.fillStyle='#202126';ctx.fillRect(0,0,w,h);
    function shot(which,m){
      ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,m.opacity));
      ctx.translate(w/2+m.x*w*.65,h/2+m.y*h*.65);ctx.rotate(m.rotation*Math.PI/180);
      ctx.scale(Math.max(.01,m.sx*Math.cos((m.ry||0)*Math.PI/180)),Math.max(.01,m.sy*Math.cos((m.rx||0)*Math.PI/180)));
      if(m.blur)ctx.filter='blur('+m.blur*w/1920+'px)';
      var mark=logoMark(mode==='motion'?0:which+1);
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
    if(mode==='motion')shot(0,motion.sample(preset,t,o));
    else{var sample=pairs.sample(id,t,o);shot(0,sample.a);ctx.save();if(preset.type==='mask'){ctx.beginPath();for(var part=0;part<(id==='split'?2:1);part++){pairs.polygon(id,t,w,h,o,part).forEach(function(pt,i){if(i)ctx.lineTo(pt[0],pt[1]);else ctx.moveTo(pt[0],pt[1]);});ctx.closePath();}ctx.clip();}if(preset.type==='path'){var u=motion.ease(t,o.easing,0);ctx.beginPath();for(var k=0;k<32;k++){var a=k/32*Math.PI*2,r=Math.min(w,h)*.42;var cx=Math.cos(a),cy=Math.sin(a),edge=Math.max(Math.abs(cx),Math.abs(cy));var x=w/2+r*cx*((1-u)+u/edge),y=h/2+r*cy*((1-u)+u/edge);if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.closePath();ctx.clip();}if(preset.type==='warp'){sample.b.sx=sample.b.sy=.7+.3*sample.progress;sample.a.sx=sample.a.sy=1+.3*sample.progress;}shot(1,sample.b);ctx.restore();}
  }
  function paint(){
    if(!root||!root.isConnected||!logo.naturalWidth)return;
    var area=document.getElementById('scroll-area').getBoundingClientRect();
    var incoming=root.querySelectorAll('canvas[data-ms-id]'),active=Object.assign({},opts(),{loop:false,reverse:false});
    var defaults=data().defaults(),signature=mode+':'+JSON.stringify(active)+':'+devicePixelRatio;
    var cards=Array.prototype.map.call(incoming,function(c){return {canvas:c,rect:c.getBoundingClientRect()};});
    cards.forEach(function(card){
      var c=card.canvas,r=card.rect;if(!r.width||!r.height||r.bottom<area.top||r.top>area.bottom)return;
      var detail=c.classList.contains('ms-main'),leg=detail?previewLeg():galleryLeg;
      var position=detail?progress:cyclePosition(galleryTime,leg),phase=motionPhase(position,leg);
      var key=(detail?signature:mode+':'+devicePixelRatio)+':'+c.dataset.msId+':'+phase+':'+r.width+':'+r.height;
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
    var key=mode+':'+preset.id;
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
    if(!picked[mode]){box.hidden=true;return;}
    GoatFXMotion.beforeUpdate(box);box.textContent='';box.hidden=false;
    var p=data().find(opts().id),head=el('div','section-heading'),name=el('h3','',p.name);
    name.tabIndex=-1;head.appendChild(name);
    head.appendChild(el('span','badge',mode==='motion'?'Native keys':{path:'Mask-path morph',warp:'Corner-warp fallback',distortion:'Native distortion blend',mask:'Mask transition',layer:'Layer transition'}[p.type]));
    addFavorite(head,p);box.appendChild(head);
    if(mode==='pair'){
      note(box,p.description);
      if(context&&context.layers.length===2){var layers=ordered();note(box,'A · '+layers[0].name+' → B · '+layers[1].name,'muted ms-pair-order');}
    }else if(p.rx||p.ry||p.effect==='depth')note(box,'Enables native 3D. Check the result if your composition uses a camera.');
    var sample=el('canvas','ms-main');sample.dataset.msId=p.id;sample.setAttribute('aria-label',p.name+' illustrative preview');box.appendChild(sample);var transport=el('div','transport');box.appendChild(transport);button(transport,'Preview',restartPreview);button(transport,'Pause',function(){playing=false;});var slider=el('input','ms-scrub');slider.type='range';slider.min=0;slider.max=100;slider.value=progress*100;slider.setAttribute('aria-label','Studio preview timeline');slider.addEventListener('input',function(){playing=false;progress=Number(slider.value)/100;paint();});transport.appendChild(slider);note(box,'Looping preview · 0.5× playback');
    var controls=el('div','fields');box.appendChild(controls);if(mode==='motion')field(controls,'id','Variation',motion.catalog.filter(function(v){return v.category===p.category;}).map(function(v){return [v.id,v.name];}));field(controls,'duration','Duration (seconds)');if(mode==='motion'||!/^(mask|path)$/.test(p.type))field(controls,'intensity','Intensity (%)');
    if(mode==='motion'){field(controls,'mode','Animation mode',[['entrance','Entrance'],['exit','Exit'],['both','Entrance + Exit']]);field(controls,'startAt','Start at',[['current','Playhead'],['inPoint','Layer edges']]);if(p.x||p.y)field(controls,'direction','Direction',[['preset','Preset direction'],['left','Left'],['right','Right'],['up','Up'],['down','Down']]);field(controls,'easing','Easing',[['preset','Preset timing'],['smooth','Smooth'],['soft','Cinematic'],['swift','Fast ease out'],['back','Overshoot'],['spring','Spring']]);if(/back|elastic|spring|bounce|heavy|double|anticipate/i.test(mo.easing==='preset'?p.curve:mo.easing))field(controls,'overshoot','Overshoot (%)');field(controls,'stagger','Stagger (seconds)');field(controls,'delay','Delay (seconds)');field(controls,'startOffset','Start offset (seconds)');field(controls,'reverse','Reverse animation');if(p.loop&&mo.mode==='entrance'){field(controls,'loop','Loop motion');if(mo.loop)field(controls,'cycles','Loop cycles');}note(box,'Keeps anchor points and baseline transforms. Moves in parent space when parented. Existing keys in the affected range are protected; undo before reapplying. Multiple layers stagger in timeline stack order.');}
    else{if(/^(whip|sweep|diagonal|curtain|split)$/.test(p.id))field(controls,'direction','Direction',[['left','Left'],['right','Right'],['up','Up'],['down','Down']]);field(controls,'easing','Easing',[['smooth','Smooth'],['soft','Cinematic'],['swift','Fast ease out']]);if(/^(liquid|displacement|fluid|pixel|mesh|ink)$/.test(p.id))field(controls,'distortion','Distortion (%)');if(/^(polygon|ink)$/.test(p.id))field(controls,'complexity','Complexity');if(p.type==='mask')field(controls,'feather','Mask feather (pixels)');field(controls,'alignment','Layer alignment',[['preserve','Preserve Original Position'],['fit','Fit to Composition'],['source','Match Source Dimensions'],['target','Match Target Dimensions']]);field(controls,'swap','Swap source and target');field(controls,'extend','Extend available handles');if(p.type==='path'){field(controls,'sourceMask','Source mask number');field(controls,'targetMask','Target mask number');field(controls,'correspondence','Vertex correspondence offset');}note(box,'Centered at the playhead. A defaults to the earlier layer (lower layer if tied). B moves above A. Alignment fits preserve aspect ratio; Preserve keeps both placements. Keys in the range are protected.');}
    field(controls,'motionBlur','Motion Blur');var apply=button(box,mode==='motion'?'Apply Motion':'Apply Transition',applyPreset,'primary ms-apply');apply.disabled=busy||!context||!context.comp||!context.layers.length||mode==='pair'&&context.layers.length!==2;paint();
  }
  function syncSelectedCards(){
    root.querySelectorAll('.ms-card-preview').forEach(function(pick){
      var selected=picked[mode]&&opts().id===pick.firstElementChild.dataset.msId;
      pick.parentElement.classList.toggle('selected',selected);pick.setAttribute('aria-pressed',String(selected));
    });
  }
  function renderGallery(){var grid=root.querySelector('.ms-grid'),paging=root.querySelector('.ms-pages');GoatFXMotion.beforeUpdate(grid);GoatFXMotion.beforeUpdate(paging);grid.textContent='';paging.textContent='';var list=data().catalog.filter(function(p){var key=mode+':'+p.id;return (query||filter!=='all'||p.category===category)&&(!query||(p.name+' '+p.category).toLowerCase().includes(query.toLowerCase()))&&(filter==='all'||filter==='favorites'&&favorites.includes(key)||filter==='recent'&&recent.includes(key));});if(filter==='recent')list.sort(function(a,b){return recent.indexOf(mode+':'+a.id)-recent.indexOf(mode+':'+b.id);});var pages=Math.max(1,Math.ceil(list.length/8));pageIndex=Math.min(pageIndex,pages-1);
    list.slice(pageIndex*8,pageIndex*8+8).forEach(function(p){
      var card=el('article','ms-card'),pick=button(card,'',function(){
        opts().id=p.id;picked[mode]=true;
        if(mode==='motion'&&!p.loop)mo.loop=false;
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
  async function applyPreset(){if(busy||!context)return;try{var jobMode=mode,options=data().validate(opts()),selection=expected();busy=true;root.querySelectorAll('button,input,select').forEach(function(n){n.disabled=true;});message('Applying native animation…');var r=await GoatFXBridge.call(mode==='motion'?'motionApply':'pairApply',{options:options,expected:selection});if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'The animation could not be applied.');var key=jobMode+':'+options.id;recent=[key].concat(recent.filter(function(v){return v!==key;})).slice(0,30);save();busy=false;render();message(r.value.message+(r.notices&&r.notices.length?' '+r.notices.join(' '):''));}catch(e){busy=false;render();message(e.message,true);}}
  function buildSearch(heading){
    var input=el('input','ms-search-field');
    input.id='ms-search';input.type='search';input.placeholder=mode==='motion'?'Search motions…':'Search transitions…';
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
  function render(){if(!root||!root.isConnected)return;root.classList.add('motion-studio');GoatFXMotion.beforeUpdate(root);root.textContent='';var title=el('div','workspace-heading');title.appendChild(el('div','eyebrow','MOTION TOOLS'));title.appendChild(el('h1','','Universal Motion'));title.appendChild(el('p','muted',mode==='motion'?'Choose a motion, preview it, then apply to selected layers.':'Choose a transition for two selected layers.'));root.appendChild(title);var search=buildSearch(title);var tabs=el('div','ms-tabs');root.appendChild(tabs);button(tabs,'Motion',function(){chooseMode('motion');}).setAttribute('aria-pressed',String(mode==='motion'));var pair=button(tabs,'Two-layer Transitions',function(){chooseMode('pair');});pair.setAttribute('aria-pressed',String(mode==='pair'));pair.disabled=!context||context.layers.length!==2;
    if(context&&context.layers.length>2)note(root,'Multiple selection: apply staggered motion here. Select exactly two layers for Two-layer Transitions.');var status=el('p','ms-status muted','');status.setAttribute('role','status');root.appendChild(status);
    var tools=el('div','library-tools');root.appendChild(tools);var select=el('select');select.setAttribute('aria-label','Studio category');data().categories.forEach(function(c){var op=el('option','',c);select.appendChild(op);});select.value=category;select.addEventListener('change',function(){category=select.value;query='';search.value='';filter='all';collection.value=filter;pageIndex=0;renderGallery();});tools.appendChild(select);var collection=el('select');collection.setAttribute('aria-label','Studio collection');[['all','All presets'],['favorites','Favorites'],['recent','Recently used']].forEach(function(v){var op=el('option','',v[1]);op.value=v[0];collection.appendChild(op);});collection.value=filter;collection.addEventListener('change',function(){filter=collection.value;pageIndex=0;renderGallery();});tools.appendChild(collection);
    root.appendChild(el('div','ms-grid'));root.appendChild(el('div','ms-pages'));root.appendChild(el('section','surface ms-settings'));renderGallery();renderSettings();if(busy)root.querySelectorAll('button,input,select').forEach(function(n){n.disabled=true;});
  }
  function stop(){if(root){sessions[sessionKey]={mode:mode,preferred:preferred,category:category,query:query,searchOpen:searchOpen,filter:filter,pageIndex:pageIndex,progress:progress,playing:playing,context:context,signature:selectedSignature};}epoch++;if(poll!==null)clearInterval(poll);poll=null;if(raf!==null)cancelFrame(raf);raf=null;root=null;}
  function build(parent,wanted){stop();root=parent;sessionKey=wanted||'motion';var saved=sessions[sessionKey];preferred=saved?saved.preferred:sessionKey;mode=saved?saved.mode:'motion';category=saved?saved.category:motion.categories[0];query=saved?saved.query:'';searchOpen=!!(saved&&saved.searchOpen);filter=saved?saved.filter:'all';pageIndex=saved?saved.pageIndex:0;progress=saved?saved.progress:0;previewTime=progress*cycleLength(previewLeg());playing=saved?saved.playing:true;selectedSignature=saved?saved.signature:'';context=saved?saved.context:null;render();refresh();poll=setInterval(refresh,1600);animate();}
  window.GoatFXMotionStudio={build:build,stop:stop,refresh:refresh,select:function(kind,id){if(!root)return;mode=kind;category=data().find(id).category;opts().id=id;picked[mode]=true;query='';searchOpen=false;pageIndex=0;restartPreview();render();}};
  window.addEventListener('focus',refresh);window.addEventListener('resize',paint);document.addEventListener('scroll',paint,true);document.addEventListener('visibilitychange',function(){if(!document.hidden&&root){refresh();animate();}});
}());
