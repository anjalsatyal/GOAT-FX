/* Task-focused documentary tools. DOM sketch previews do not modify the AE project. */
(function () {
  'use strict';
  var tools=[['statistic','Show a statistic','Number counter + label'],['highlight','Highlight evidence','Phrase marker, underline or box'],['quote','Show a quote','Quote + attribution'],['lowerThird','Introduce a person','Name, role + location'],['date','Show a date','Date / event callout']];
  var state={kind:'statistic',forms:{},busy:false,created:false,message:'Choose a task, enter content, then create an editable layout.',error:false,t:.5,playing:false,context:{width:1920,height:1080,fps:30}},panel=null,frame=null;
  tools.forEach(function(t){state.forms[t[0]]=BokaDocData.defaults(t[0]);});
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
  function valid(){try{return BokaDocData.validate(o());}catch(error){return error.message;}}
  function timingHint(){var n=document.getElementById('doc-timing');if(!n||!state.context.duration)return;var raw=valid(),error='',remaining=Math.max(0,state.context.duration-state.context.time),fitted;try{if(typeof raw!=='string')fitted=BokaDocData.fitTiming(raw,state.context.fps,remaining);}catch(e){error=e.message;}n.textContent=error||(remaining.toFixed(2)+'s remain at the playhead. '+(fitted&&fitted.onScreen<Number(o().onScreen)?'New layouts auto-fit to '+fitted.onScreen.toFixed(2)+'s.':'New layouts start here; timing auto-fits when needed.'));var first=document.getElementById('doc-create'),alt=document.getElementById('doc-create-start');if(first&&error){first.disabled=true;first.title=error;}if(alt){var canStart=false;try{if(typeof raw!=='string'){BokaDocData.fitTiming(raw,state.context.fps,state.context.duration);canStart=true;}}catch(e){}alt.hidden=!error||!canStart;alt.disabled=state.busy||state.created||!canStart;}}
  function refreshContext(){if(!panel||!panel.isConnected)return;BokaBridge.call('documentaryContext').then(function(r){if(r.ok){state.context=r.value;var sketch=document.getElementById('doc-sketch');if(sketch){sketch.style.aspectRatio=r.value.width+'/'+r.value.height;renderPreview();updateButtons();}}}).catch(function(){});}
  function updateButtons(){var result=valid(),error=typeof result==='string'?result:'';var node=document.getElementById('doc-validation');if(node)node.textContent=error;
    ['doc-create','doc-update'].forEach(function(id){var b=document.getElementById(id);if(b){b.disabled=state.busy||!!error||(id==='doc-create'&&state.created);b.title=error||'One undo step; native editable text and shapes';}});
    timingHint();var match=document.getElementById('doc-matches');if(match){match.textContent=BokaDocData.matches(o().text.replace(/\r\n?/g,'\n'),o().phrase.replace(/\r\n?/g,'\n')).length+' matching occurrence(s); choose one explicitly.';}
  }
  async function action(command,args){if(state.busy)return;stop();state.busy=true;build(panel);status('Working in After Effects…');
    try{var r=await BokaBridge.call(command,args||{});if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'Layout action failed.');
      if(command==='documentaryRead'){state.kind=r.value.options.kind;state.forms[state.kind]=r.value.options;state.created=false;}
      if(command==='documentary'){state.created=true;if(r.value.options)state.forms[state.kind]=r.value.options;}
      status(r.value.message||'Done.');
    }catch(error){status(error.message,true);}finally{state.busy=false;if(panel&&panel.isConnected)build(panel);BokaBridge.call('status').then(function(r){var connection=document.getElementById('connection');if(r.ok&&connection)connection.textContent=r.value.status;}).catch(function(){});}
  }
  function stop(){state.playing=false;if(frame!==null){cancelAnimationFrame(frame);frame=null;}}
  function play(){stop();state.playing=true;var start=performance.now();function tick(now){frame=null;if(!panel||!panel.isConnected||document.hidden){stop();return;}state.t=Math.min(1,(now-start)/(Number(o().onScreen)*1000));renderPreview();if(state.t<1)frame=requestAnimationFrame(tick);else stop();}frame=requestAnimationFrame(tick);}
  function ease(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);}
  function renderPreview(){
    var stage=document.getElementById('doc-sketch');if(!stage)return;var viewport=stage.parentNode,ratio=state.context.width/state.context.height,previewWidth=Math.min(viewport.clientWidth,viewport.clientHeight*ratio);stage.style.width=previewWidth+'px';stage.style.height=(previewWidth/ratio)+'px';stage.textContent='';var options=valid();if(typeof options==='string'){note(stage,'Complete the fields to preview this layout.');return;}
    var p=options,time=state.t*p.onScreen,d=p.duration,alpha=ease(time/d)*(1-ease((time-(p.onScreen-d))/d));
    var content=el('div','doc-layout doc-'+p.kind+' doc-'+p.style+' doc-'+p.placement);content.style.setProperty('--doc-width',p.width+'%');content.style.fontSize=stage.clientWidth*(p.fontSize||BokaDocData.autoSize(state.context.width,state.context.height,p.kind))/state.context.width+'px';content.style.setProperty('--doc-accent','#'+p.accent);content.style.setProperty('--doc-color','#'+p.color);content.style.setProperty('--doc-bg','#'+p.background);content.style.width=p.width+'%';content.style.opacity=alpha;content.style.transform='translateY('+(((1-ease(time/d))*(p.motion==='tracking'||p.motion==='peek'?0:p.travel)+ease((time-(p.onScreen-d))/d)*(p.motion==='tracking'?0:p.travel))*.3)+'px)';if(p.font)content.style.fontFamily='"'+p.font.replace(/["\\]/g,'')+'",sans-serif';stage.appendChild(content);
    function text(cls,value){var n=el('div',cls,value);content.appendChild(n);return n;}
    if(p.kind==='statistic'){
      var u=ease((time-d)/p.countDuration),n=u<=0?p.start:u>=1?p.end:(Number(p.start)+(Number(p.end)-Number(p.start))*u).toFixed(p.decimals+3);
      text('doc-number',BokaDocData.format(n,p.decimals,p.grouping,p.prefix,p.suffix));if(p.label)text('doc-label',p.label);if(p.source)text('doc-source',p.source);
    }else if(p.kind==='highlight'){
      var lines=BokaDocData.highlightLines(p.text,p.phrase,p.occurrence),sweep=Math.max(0,Math.min(1,time/d));
      var evidence=text('doc-evidence','');lines.forEach(function(parts,index){if(index)evidence.appendChild(el('br'));parts.forEach(function(part){var span=el('span',part.marked?'doc-mark doc-mark-'+p.highlight:'',part.text);if(part.marked)span.style.setProperty('--doc-sweep',String(sweep));evidence.appendChild(span);});});
    }else if(p.kind==='quote'){
      var quote=text('doc-quote','“');var at=p.emphasis?BokaDocData.matches(p.quote,p.emphasis)[0]:undefined;
      if(at!==undefined){quote.appendChild(document.createTextNode(p.quote.substr(0,at)));quote.appendChild(el('span','doc-emphasis',p.quote.substr(at,p.emphasis.length)));quote.appendChild(document.createTextNode(p.quote.substr(at+p.emphasis.length)));}else quote.appendChild(document.createTextNode(p.quote));quote.appendChild(document.createTextNode('”'));
      var attribution=text('doc-attribution','— '+p.speaker);attribution.style.opacity=ease((time-d*.8)/d);if(p.role)text('doc-role',p.role).style.opacity=ease((time-d*.9)/d);if(p.source)text('doc-source',p.source).style.opacity=ease((time-d)/d);
    }else if(p.kind==='lowerThird'){text('doc-name',p.name);text('doc-role',p.role);if(p.location)text('doc-source',p.location);}
    else{if(p.marker)text('doc-dot','•');if(p.nextDate){var cross=ease((time-(p.onScreen/2-d/2))/d),first=el('div','doc-date-pair'),second=el('div','doc-date-pair');first.appendChild(el('div','doc-date',p.date));first.appendChild(el('div','doc-event',p.event));second.appendChild(el('div','doc-date',p.nextDate));second.appendChild(el('div','doc-event',p.nextEvent||p.event));first.style.opacity=1-cross;second.style.opacity=cross;second.style.position='absolute';second.style.inset='0';content.appendChild(first);content.appendChild(second);content.style.minHeight=Math.max(first.scrollHeight,second.scrollHeight)+'px';}else{text('doc-date',p.date);text('doc-event',p.event);}}
    content.querySelectorAll('.doc-quote,.doc-name,.doc-date').forEach(function(title){var delay=p.kind==='date'&&p.nextDate&&title.parentNode===second?p.onScreen/2-d/2:0,entered=ease((time-delay)/d);title.style.letterSpacing=((1-entered)*.008*Number.parseFloat(content.style.fontSize))+'px';if(p.motion==='peek'){var clipWindow=el('div','doc-peek-window');title.parentNode.insertBefore(clipWindow,title);clipWindow.appendChild(title);title.style.transform='translateY('+((1-entered)*p.travel*.3)+'px)';}});
    for(var fit=0;fit<24&&(content.scrollHeight>stage.clientHeight*.68||content.scrollWidth>content.clientWidth+1);fit++){var font=Number.parseFloat(content.style.fontSize);if(font<=2)break;content.style.fontSize=Math.max(2,font*.85)+'px';}
    if(p.kind==='statistic')content.style.top=Math.max(0,(stage.clientHeight-content.scrollHeight)/2)+'px';
    var range=document.getElementById('doc-progress');if(range)range.value=Math.round(state.t*100);var label=document.getElementById('doc-preview-time');if(label)label.textContent=time.toFixed(1)+' / '+Number(p.onScreen).toFixed(1)+'s';
  }
  function build(parent){
    panel=parent;parent.textContent='';parent.appendChild(el('h1','','Documentary / Explainer'));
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
  window.BokaDocumentary={build:build,pause:stop,select:function(kind){if(state.forms[kind]){stop();state.kind=kind;state.created=false;state.t=.5;build(panel);}}};document.addEventListener('visibilitychange',function(){if(document.hidden)stop();});window.addEventListener('beforeunload',stop);window.addEventListener('resize',renderPreview);window.addEventListener('focus',refreshContext);
}());
