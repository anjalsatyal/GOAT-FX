/* Task-focused documentary tools. DOM sketch previews do not modify the AE project. */
(function () {
  'use strict';
  var requestFrame=window.EditSuiteFrames?EditSuiteFrames.request:requestAnimationFrame, cancelFrame=window.EditSuiteFrames?EditSuiteFrames.cancel:cancelAnimationFrame;
  var tools=[['statistic','Show a statistic','Number counter + label'],['highlight','Highlight evidence','Phrase marker, underline or box'],['quote','Show a quote','Quote + attribution'],['lowerThird','Introduce a person','Name, role + location'],['date','Show a date','Date / event callout']];
  var state={kind:'statistic',forms:{},busy:false,created:false,message:'Choose a task, enter content, then create an editable layout.',error:false,t:.5,playing:false,context:{width:1920,height:1080,fps:30}},panel=null,frame=null;
  var previewModel=null;
  tools.forEach(function(t){state.forms[t[0]]=EditSuiteDocData.defaults(t[0]);});
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function note(parent,text){parent.appendChild(el('p','muted',text));}
  function button(parent,text,fn,primary){var b=el('button',primary?'primary':'',text);b.type='button';b.addEventListener('click',fn);parent.appendChild(b);return b;}
  function o(){return state.forms[state.kind];}
  function status(message,error){state.message=message;state.error=!!error;['doc-status','status'].forEach(function(id){var node=document.getElementById(id);if(node){node.textContent=message;node.className=id==='status'?(error?'error':'success'):(error?'caption-error':'muted');}});}
  function fields(parent){var n=el('div','fields');parent.appendChild(n);return n;}
  function detail(parent,title){var n=el('details');n.appendChild(el('summary','',title));parent.appendChild(n);return n;}
  function input(parent,key,label,type,values){
    var wrap=el('label','field'),control;
    wrap.appendChild(el('span','',label));
    if(values){control=el('select');values.forEach(function(v){var option=el('option','',v[1]);option.value=v[0];control.appendChild(option);});}
    else if(type==='textarea'){control=el('textarea');control.rows=key==='quote'||key==='text'?4:2;}
    else{control=el('input');control.type=type||'text';if(type==='number')control.step=key==='decimals'||key==='occurrence'?'1':'any';if(type==='checkbox'){wrap.className='check';wrap.firstChild.remove();}}
    control.dataset.docKey=key;control.title=label;control.setAttribute('aria-label',label);control.disabled=state.busy;
    if(type==='checkbox'){control.checked=!!o()[key];wrap.appendChild(control);wrap.appendChild(el('span','',label));}
    else{control.value=values?String(o()[key]):type==='color'?'#'+o()[key]:o()[key];wrap.appendChild(control);}
    control.addEventListener(values||type==='checkbox'?'change':'input',function(){o()[key]=type==='checkbox'?control.checked:type==='color'?control.value.replace('#',''):control.value;state.created=false;renderPreview();updateButtons();});
    parent.appendChild(wrap);return control;
  }
  function valid(){try{return EditSuiteDocData.validate(o());}catch(error){return error.message;}}
  function timingHint(){var n=document.getElementById('doc-timing');if(!n||!state.context.duration)return;var raw=valid(),error='',remaining=Math.max(0,state.context.duration-state.context.time),fitted;try{if(typeof raw!=='string')fitted=EditSuiteDocData.fitTiming(raw,state.context.fps,remaining);}catch(e){error=e.message;}n.textContent=error||(remaining.toFixed(2)+'s remain at the playhead. '+(fitted&&fitted.onScreen<Number(o().onScreen)?'New layouts auto-fit to '+fitted.onScreen.toFixed(2)+'s.':'New layouts start here; timing auto-fits when needed.'));var first=document.getElementById('doc-create'),alt=document.getElementById('doc-create-start');if(first&&error){first.disabled=true;first.title=error;}if(alt){var canStart=false;try{if(typeof raw!=='string'){EditSuiteDocData.fitTiming(raw,state.context.fps,state.context.duration);canStart=true;}}catch(e){}EditSuiteMotion.setVisible(alt,!!error&&canStart);alt.disabled=state.busy||state.created||!canStart;}}
  function refreshContext(){if(!panel||!panel.isConnected)return;EditSuiteBridge.call('documentaryContext').then(function(r){if(r.ok){state.context=r.value;var sketch=document.getElementById('doc-sketch');if(sketch){sketch.style.aspectRatio=r.value.width+'/'+r.value.height;renderPreview();updateButtons();}}}).catch(function(){});}
  function updateButtons(){var result=valid(),error=typeof result==='string'?result:'';var node=document.getElementById('doc-validation');if(node)node.textContent=error;
    ['doc-create','doc-update'].forEach(function(id){var b=document.getElementById(id);if(b){b.disabled=state.busy||!!error||(id==='doc-create'&&state.created);b.title=error||'One undo step; native editable text and shapes';}});
    timingHint();var match=document.getElementById('doc-matches');if(match){match.textContent=EditSuiteDocData.matches(o().text.replace(/\r\n?/g,'\n'),o().phrase.replace(/\r\n?/g,'\n')).length+' matching occurrence(s); choose one explicitly.';}
  }
  async function action(command,args){if(state.busy)return;stop();state.busy=true;build(panel);status('Working in After Effects…');
    try{var r=await EditSuiteBridge.call(command,args||{});if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'Layout action failed.');
      if(command==='documentaryRead'){state.kind=r.value.options.kind;state.forms[state.kind]=r.value.options;state.created=false;}
      if(command==='documentary'){state.created=true;if(r.value.options)state.forms[state.kind]=r.value.options;}
      status(r.value.message||'Done.');
    }catch(error){status(error.message,true);}finally{state.busy=false;if(panel&&panel.isConnected)build(panel);EditSuiteBridge.call('status').then(function(r){var connection=document.getElementById('connection');if(r.ok&&connection)connection.textContent=r.value.status;}).catch(function(){});}
  }
  function stop(){state.playing=false;if(frame!==null){cancelFrame(frame);frame=null;}}
  function play(){stop();state.playing=true;var start=performance.now(),last=start;function tick(now){frame=null;if(!panel||!panel.isConnected||document.hidden){stop();return;}var delta=now-last;last=now;if(window.EditSuiteMotion&&EditSuiteMotion.busy()){start+=delta;frame=requestFrame(tick);return;}state.t=Math.min(1,(now-start)/(Number(o().onScreen)*1000));renderPreview();if(state.t<1)frame=requestFrame(tick);else stop();}frame=requestFrame(tick);}
  function ease(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);}
  function style(node,key,value){if(node&&node.style[key]!==String(value))node.style[key]=value;}
  function contentText(node,value){if(node&&node.textContent!==value)node.textContent=value;}
  function makePreview(stage,p){
    var viewport=stage.parentNode,ratio=state.context.width/state.context.height,width=Math.min(viewport.clientWidth,viewport.clientHeight*ratio);
    stage.style.width=width+'px';stage.style.height=(width/ratio)+'px';stage.textContent='';
    var content=el('div','doc-layout doc-'+p.kind+' doc-'+p.style+' doc-'+p.placement);
    var model={stage:stage,content:content,options:p,titles:[],marks:[],font:width*(p.fontSize||EditSuiteDocData.autoSize(state.context.width,state.context.height,p.kind))/state.context.width};
    content.style.setProperty('--doc-width',p.width+'%');content.style.fontSize=model.font+'px';content.style.setProperty('--doc-accent','#'+p.accent);content.style.setProperty('--doc-color','#'+p.color);content.style.setProperty('--doc-bg','#'+p.background);content.style.width=p.width+'%';
    if(p.font)content.style.fontFamily='"'+p.font.replace(/["\\]/g,'')+'",sans-serif';stage.appendChild(content);
    function text(cls,value){var node=el('div',cls,value);content.appendChild(node);return node;}
    if(p.kind==='statistic'){
      var start=EditSuiteDocData.format(p.start,p.decimals,p.grouping,p.prefix,p.suffix),end=EditSuiteDocData.format(p.end,p.decimals,p.grouping,p.prefix,p.suffix);
      model.number=text('doc-number',start);var startWidth=model.number.scrollWidth;model.number.textContent=end;
      if(startWidth>model.number.scrollWidth)model.number.textContent=start;
      if(p.label)text('doc-label',p.label);if(p.source)text('doc-source',p.source);
    }else if(p.kind==='highlight'){
      var evidence=text('doc-evidence','');EditSuiteDocData.highlightLines(p.text,p.phrase,p.occurrence).forEach(function(parts,index){if(index)evidence.appendChild(el('br'));parts.forEach(function(part){var span=el('span',part.marked?'doc-mark doc-mark-'+p.highlight:'',part.text);if(part.marked)model.marks.push(span);evidence.appendChild(span);});});
    }else if(p.kind==='quote'){
      var quote=text('doc-quote','“'),at=p.emphasis?EditSuiteDocData.matches(p.quote,p.emphasis)[0]:undefined;
      if(at!==undefined){quote.appendChild(document.createTextNode(p.quote.substr(0,at)));quote.appendChild(el('span','doc-emphasis',p.quote.substr(at,p.emphasis.length)));quote.appendChild(document.createTextNode(p.quote.substr(at+p.emphasis.length)));}else quote.appendChild(document.createTextNode(p.quote));quote.appendChild(document.createTextNode('”'));
      model.attribution=text('doc-attribution','— '+p.speaker);if(p.role)model.role=text('doc-role',p.role);if(p.source)model.source=text('doc-source',p.source);
    }else if(p.kind==='lowerThird'){text('doc-name',p.name);text('doc-role',p.role);if(p.location)text('doc-source',p.location);}
    else{
      if(p.marker)text('doc-dot','•');
      if(p.nextDate){model.first=el('div','doc-date-pair');model.second=el('div','doc-date-pair');model.first.appendChild(el('div','doc-date',p.date));model.first.appendChild(el('div','doc-event',p.event));model.second.appendChild(el('div','doc-date',p.nextDate));model.second.appendChild(el('div','doc-event',p.nextEvent||p.event));model.second.style.position='absolute';model.second.style.inset='0';content.appendChild(model.first);content.appendChild(model.second);}
      else{text('doc-date',p.date);text('doc-event',p.event);}
    }
    content.querySelectorAll('.doc-quote,.doc-name,.doc-date').forEach(function(title){
      var delayed=model.second&&title.parentNode===model.second;
      model.titles.push({node:title,delay:delayed?p.onScreen/2-p.duration/2:0});
      if(p.motion==='peek'){var mask=el('div','doc-peek-window');title.parentNode.insertBefore(mask,title);mask.appendChild(title);}
      title.style.letterSpacing=(model.font*.008)+'px';
    });
    // Fit only when content or viewport changes, using the widest counter endpoint.
    for(var fit=0;fit<24;fit++){
      var height=model.second?Math.max(model.first.scrollHeight,model.second.scrollHeight):content.scrollHeight;
      if((height<=stage.clientHeight*.68&&content.scrollWidth<=content.clientWidth+1)||model.font<=2)break;
      model.font=Math.max(2,model.font*.85);content.style.fontSize=model.font+'px';
    }
    if(model.second)content.style.minHeight=Math.max(model.first.scrollHeight,model.second.scrollHeight)+'px';
    if(p.kind==='statistic')content.style.top=Math.max(0,(stage.clientHeight-content.scrollHeight)/2)+'px';
    model.range=document.getElementById('doc-progress');model.time=document.getElementById('doc-preview-time');
    return model;
  }
  function renderPreview(reflow){
    var stage=document.getElementById('doc-sketch');if(!stage)return;
    var signature=JSON.stringify(o())+':'+state.context.width+':'+state.context.height;
    if(!previewModel||previewModel.stage!==stage||previewModel.signature!==signature||reflow===true||(reflow&&reflow.type==='resize')){
      var options=valid();if(typeof options==='string'){stage.textContent='';note(stage,'Complete the fields to preview this layout.');previewModel=null;return;}
      previewModel=makePreview(stage,options);previewModel.signature=signature;
    }
    var m=previewModel,p=m.options,time=state.t*p.onScreen,d=p.duration,entrance=ease(time/d),exit=ease((time-(p.onScreen-d))/d);
    style(m.content,'opacity',entrance*(1-exit));
    style(m.content,'transform','translate3d(0,'+(((1-entrance)*(p.motion==='tracking'||p.motion==='peek'?0:p.travel)+exit*(p.motion==='tracking'?0:p.travel))*.3)+'px,0)');
    if(m.number){var u=ease((time-d)/p.countDuration),n=u<=0?p.start:u>=1?p.end:(Number(p.start)+(Number(p.end)-Number(p.start))*u).toFixed(p.decimals+3);contentText(m.number,EditSuiteDocData.format(n,p.decimals,p.grouping,p.prefix,p.suffix));}
    var sweep=String(Math.max(0,Math.min(1,time/d)));m.marks.forEach(function(mark){if(mark.style.getPropertyValue('--doc-sweep')!==sweep)mark.style.setProperty('--doc-sweep',sweep);});
    style(m.attribution,'opacity',ease((time-d*.8)/d));style(m.role,'opacity',ease((time-d*.9)/d));style(m.source,'opacity',ease((time-d)/d));
    if(m.first){var cross=ease((time-(p.onScreen/2-d/2))/d);style(m.first,'opacity',1-cross);style(m.second,'opacity',cross);}
    m.titles.forEach(function(title){var entered=ease((time-title.delay)/d);style(title.node,'letterSpacing',((1-entered)*.008*m.font)+'px');if(p.motion==='peek')style(title.node,'transform','translate3d(0,'+((1-entered)*p.travel*.3)+'px,0)');});
    if(m.range)m.range.value=Math.round(state.t*100);contentText(m.time,time.toFixed(1)+' / '+Number(p.onScreen).toFixed(1)+'s');
  }
  function build(parent){
    panel=parent;if(window.EditSuiteMotion)EditSuiteMotion.beforeUpdate(parent);parent.textContent='';parent.appendChild(el('h1','','Documentary / Explainer'));
    var selection=el('div','doc-tools');parent.appendChild(selection);
    tools.forEach(function(t){var b=button(selection,t[1],function(){stop();state.kind=t[0];state.created=false;state.t=.5;build(parent);});b.dataset.docTool=t[0];b.setAttribute('aria-pressed',state.kind===t[0]?'true':'false');b.title=t[2];});
    var feedback=el('p',state.error?'caption-error':'muted',state.message);feedback.id='doc-status';feedback.setAttribute('role','status');parent.appendChild(feedback);
    var section=el('section','surface');parent.appendChild(section);section.appendChild(el('h3','',tools.find(function(t){return t[0]===state.kind;})[2]));
    var group=fields(section);
    if(state.kind==='statistic'){input(group,'start','Start value');input(group,'end','End value');input(group,'countDuration','Count duration (seconds)','number');input(group,'label','Stationary label');input(group,'source','Source / note (optional)');note(section,'Counts down when the end value is lower. The exact formatted final value holds before the exit.');}
    else if(state.kind==='highlight'){input(section,'text','Evidence text — explicit line breaks','textarea');input(section,'phrase','Target phrase (can span lines)','textarea');input(group,'occurrence','Occurrence (1 = first match)','number');input(group,'highlight','Highlight style',null,[['marker','Marker'],['underline','Underline'],['box','Box']]);var matches=el('p','muted');matches.id='doc-matches';section.appendChild(matches);note(section,'For supplied text, not screenshots or scanned documents. Text is generated as editable line fragments. Use Update to reflow or retarget a phrase.');}
    else if(state.kind==='quote'){input(section,'quote','Quote','textarea');input(group,'speaker','Speaker / name');input(group,'role','Role (optional)');input(group,'source','Date / source (optional)');}
    else if(state.kind==='lowerThird'){input(section,'name','Name');input(section,'role','Role — up to two lines','textarea');input(section,'location','Location (optional)');}
    else{input(group,'date','Date');input(section,'event','Event description','textarea');input(section,'marker','Show marker','checkbox');var transition=detail(section,'Optional date-to-date transition');input(transition,'nextDate','Next date');input(transition,'nextEvent','Next event (optional)','textarea');note(transition,'One callout with an optional two-date crossfade. This is not a multi-event timeline.');}
    var common=fields(section);input(common,'style','Style',null,[['clean','Text only'],['accent','Accent line'],['panel','Auto-fit backing panel']]);input(common,'placement','Placement / alignment',null,[['left','Left'],['center','Center'],['right','Right']]);input(common,'onScreen','On-screen time (seconds)','number');input(common,'duration',state.kind==='highlight'?'Sweep / reveal (seconds)':'Reveal duration (seconds)','number');
    var advanced=detail(section,'Advanced options'),advancedFields=fields(advanced);
    if(/^(quote|lowerThird|date)$/.test(state.kind))input(advancedFields,'motion','Motion treatment',null,[['lift','Short lift + gentle tracking'],['peek','Peek up through a fitted mask'],['tracking','Gentle tracking without lift']]);input(advancedFields,'width','Layout width (%)','number');input(advancedFields,'font','Font (PostScript name; blank = AE current)');input(advancedFields,'fontSize','Font size in comp pixels (0 = auto fit)','number');input(advancedFields,'padding','Backing / highlight padding (px)','number');input(advancedFields,'travel','Entrance / exit lift (px)','number');input(advancedFields,'accent','Accent / highlight color','color');input(advancedFields,'color','Text color','color');input(advancedFields,'background','Backing color','color');
    if(state.kind==='statistic'){var numeric=detail(advanced,'Number formatting'),nf=fields(numeric);input(nf,'decimals','Decimals (0–6)','number');input(nf,'grouping','Digit grouping',null,[['western','Western: 1,250,000'],['indian','Indian: 12,50,000'],['none','None']]);input(nf,'prefix','Prefix (for example $ / Rs. )');input(nf,'suffix','Suffix (for example % / people)');}
    if(state.kind==='quote')input(advanced,'emphasis','Emphasized phrase (first match; optional)');
    var preview=el('section','surface doc-preview');parent.appendChild(preview);preview.appendChild(el('h3','','Layout sketch — not an AE render'));var sketch=el('div','doc-sketch');sketch.id='doc-sketch';var viewport=el('div','doc-preview-viewport');preview.appendChild(viewport);viewport.appendChild(sketch);var transport=el('div','transport');preview.appendChild(transport);button(transport,'Play sketch',play);button(transport,'Pause sketch',stop);var range=el('input');range.id='doc-progress';range.type='range';range.min=0;range.max=100;range.value=Math.round(state.t*100);range.setAttribute('aria-label','Documentary preview time');range.addEventListener('input',function(){stop();state.t=Number(range.value)/100;renderPreview();});transport.appendChild(range);var time=el('span','muted');time.id='doc-preview-time';transport.appendChild(time);
    note(detail(preview,'About this preview'),'The sketch shows content, grouping and basic timing. Check AE fonts, clipping and native shapes in the generated precomp.');
    var timing=el('p','muted');timing.id='doc-timing';parent.appendChild(timing);var error=el('p','caption-error');error.id='doc-validation';parent.appendChild(error);var row=el('div','actions');parent.appendChild(row);
    var create=button(row,'Create new layout',function(){action('documentary',{options:o(),mode:'new'});},true);create.id='doc-create';var fromStart=button(row,'Create at comp start',function(){action('documentary',{options:o(),mode:'new',startAt:'compStart'});});fromStart.id='doc-create-start';fromStart.hidden=true;var update=button(row,'Update selected',function(){action('documentary',{options:o(),mode:'update'});});update.id='doc-update';
    var manage=el('div','actions');parent.appendChild(manage);button(manage,'Load selected setup',function(){action('documentaryRead');}).disabled=state.busy;button(manage,'Open selected layout',function(){action('documentaryOpen');}).disabled=state.busy;
    renderPreview();updateButtons();refreshContext();
  }
  window.EditSuiteDocumentary={build:build,pause:stop,select:function(kind){if(state.forms[kind]){stop();state.kind=kind;state.created=false;state.t=.5;build(panel);}}};document.addEventListener('visibilitychange',function(){if(document.hidden)stop();});window.addEventListener('beforeunload',stop);window.addEventListener('resize',renderPreview);window.addEventListener('focus',refreshContext);
}());
