/* Captions without AI: import real timestamps or let the user enter them explicitly. */
(function () {
  'use strict';
  var state={nepali:'',anchor:null,cues:[],script:'',style:'outline',running:false,created:false,message:'Import timed SRT, or prepare a script and enter its timing manually.',error:false};
  var panel=null;
  function el(tag,cls,text) { var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n; }
  function note(p,text) { p.appendChild(el('p','muted',text)); }
  function button(p,label,fn,primary) { var b=el('button',primary?'primary':'',label);b.type='button';b.addEventListener('click',fn);p.appendChild(b);return b; }
  function field(p,label,value,change,type) { var wrap=el('label','field');wrap.appendChild(el('span','',label));var input=el('input');input.type=type||'text';input.value=value===null?'':value;input.title=label;input.disabled=state.running;input.addEventListener('input',function(){change(input.value);});wrap.appendChild(input);p.appendChild(wrap);return input; }
  function status(message,error) { state.message=message;state.error=!!error;var node=document.getElementById('caption-status');if(node){node.textContent=message;node.className=error?'caption-error':'muted';}var footer=document.getElementById('status');if(footer){footer.textContent=message;footer.className=error?'error':'success';} }
  async function host(command,args) { var r=await GoatFXBridge.call(command,args||{});if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'Caption action failed.');return r.value; }
  function fail(error) { status(error.message||String(error),true); }
  function refresh(){if(panel&&panel.isConnected){build(panel);}}
  async function capture(command) {
    if(state.running)return;
    try{state.anchor=await host(command);state.created=false;state.cues.forEach(function(c){c.reviewed=false;});status('Caption origin captured at '+state.anchor.offset.toFixed(2)+' seconds. Cue times are relative to this origin.');refresh();}catch(error){fail(error);}
  }
  function prepareWording(cues) {
    if(state.nepali) cues.forEach(function(c){c.text=GoatFXNepaliData.convert(c.original);});
    return cues;
  }
  async function importSrt(file) {
    if(!file||state.running)return;
    try {
      if(file.size>1000000)throw new Error('Import an SRT smaller than 1 MB.');
      var cues=GoatFXCaptionData.parseSrt(await file.text());
      var anchor=state.anchor||await host('captionContext');
      state.created=false;state.anchor=anchor;state.cues=prepareWording(cues);status('Imported '+cues.length+' timed cues. Times are relative to '+anchor.offset.toFixed(2)+' seconds in this comp. Review before creating layers.');refresh();
    }catch(error){fail(error);}
  }
  async function prepareScript() {
    if(state.running)return;
    try {
      var cues=GoatFXCaptionData.scriptDraft(state.script),anchor=state.anchor||await host('captionContext');
      state.created=false;state.anchor=anchor;state.cues=prepareWording(cues);status('Prepared '+cues.length+' untimed lines. Enter the spoken timing manually; no audio alignment has been performed.');refresh();
    }catch(error){fail(error);}
  }
  function validation(allowCreated) {
    if(state.created&&!allowCreated)return 'These captions were already created. Start over for another set.';
    if(!state.anchor||!state.cues.length)return 'Import captions or prepare a script first.';
    var end=-1,limit=state.anchor.path?state.anchor.end-state.anchor.offset:state.anchor.duration-state.anchor.offset;
    for(var i=0;i<state.cues.length;i++) {
      var c=state.cues[i];if(!c.reviewed)return 'Review caption '+(i+1)+'.';
      if(c.start===null||c.end===null||String(c.start).trim()===''||String(c.end).trim()===''||!isFinite(Number(c.start))||!isFinite(Number(c.end))||Number(c.start)<0||Number(c.end)<=Number(c.start)||Number(c.start)<end||Number(c.end)>limit||!c.text.trim()||c.text.length>300)return 'Correct wording or timing in caption '+(i+1)+'.';
      end=Number(c.end);
    }return '';
  }
  function updateCreate(){var reason=validation();['caption-create','caption-export'].forEach(function(id){var b=document.getElementById(id),why=id==='caption-export'?validation(true):reason;if(b){b.disabled=state.running||!!why;b.title=why||'Use reviewed wording and timing';}});}
  async function create() {
    if(state.running)return;var reason=validation();if(reason){status(reason,true);return;}
    state.running=true;refresh();
    try{
      var cues=state.cues.map(function(c,i){
        if(state.nepali!=='preeti')return c;
        try{return Object.assign({},c,{text:GoatFXNepaliData.encode(c.text)});}
        catch(e){throw new Error('Caption '+(i+1)+' · '+e.message);}
      });
      var r=await host('createCaptions',{cues:cues,anchor:state.anchor,style:state.style,nepali:state.nepali});state.created=true;status(r.message);}catch(error){fail(error);}finally{state.running=false;refresh();}
  }
  function exportSrt() {
    var reason=validation(true);if(reason){status(reason,true);return;}
    var url=URL.createObjectURL(new Blob([GoatFXCaptionData.exportSrt(state.cues)],{type:'text/plain;charset=utf-8'})),link=el('a');link.href=url;link.download='GoatFX-captions.srt';link.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);
  }
  function build(parent) {
    panel=parent;if(window.GoatFXMotion)GoatFXMotion.beforeUpdate(parent);parent.textContent='';parent.appendChild(el('h1','','Captions'));note(parent,'Import timed subtitles or add timing to your script. No AI model, upload or API fee.');
    var feedback=el('p',state.error?'caption-error':'muted',state.message);feedback.id='caption-status';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');parent.appendChild(feedback);status(state.message,state.error);
    var source=el('section','surface');source.appendChild(el('h3','','1 · Choose where captions start'));parent.appendChild(source);
    note(source,state.anchor?(state.anchor.path?state.anchor.name:'Playhead origin')+' · '+state.anchor.offset.toFixed(2)+' seconds in this comp':'Use the selected footage’s visible beginning, or the current playhead. SRT times and manual times are relative to this origin.');
    var actions=el('div','actions');source.appendChild(actions);button(actions,'Use selected footage',function(){capture('captionSource');}).disabled=state.running;button(actions,'Use current playhead',function(){capture('captionContext');}).disabled=state.running;
    var language=el('label','field'),mode=el('select');
    language.appendChild(el('span','','Caption text output'));
    [['','Roman'],['preeti','Nepali · Preeti'],['unicode','Nepali · Unicode']].forEach(function(pair){
      var option=el('option','',pair[1]);option.value=pair[0];mode.appendChild(option);
    });
    mode.value=state.nepali;mode.disabled=state.running||state.created;
    mode.onchange=function(){
      if(state.cues.length && !!mode.value!==!!state.nepali){
        if(!window.confirm('Regenerate wording from the original captions? Wording edits and approvals will be cleared. Timing stays unchanged.')){mode.value=state.nepali;return;}
        state.cues.forEach(function(c){c.text=mode.value?GoatFXNepaliData.convert(c.original):GoatFXCaptionData.romanize(c.original);c.reviewed=false;});
      }
      state.nepali=mode.value;refresh();
    };
    language.appendChild(mode);source.appendChild(language);
    var upload=el('label','field');upload.appendChild(el('span','','Import timed SRT'));var file=el('input');file.type='file';file.accept='.srt,text/plain';file.disabled=state.running;file.setAttribute('aria-label','Import timed SRT');file.addEventListener('change',function(){importSrt(file.files[0]);});upload.appendChild(file);source.appendChild(upload);
    var scriptLabel=el('label','field');scriptLabel.appendChild(el('span','','Or paste your script — one caption per line'));var script=el('textarea');script.rows=4;script.value=state.script;script.disabled=state.running;script.setAttribute('aria-label','Supplied script');script.addEventListener('input',function(){state.script=script.value;});scriptLabel.appendChild(script);source.appendChild(scriptLabel);
    GoatFXNepali.attachPreview(script);
    button(source,'Prepare script for manual timing',prepareScript).disabled=state.running;
    note(source,'Automatic script-to-audio alignment is unavailable in this build. Import timed SRT or enter the actual speech timing below. No local model or external service is used.');
    if(state.anchor||state.cues.length){button(source,'Start over',function(){if(!state.running){state.created=false;state.anchor=null;state.cues=[];status('Import SRT or prepare a script.');refresh();}}).disabled=state.running;}
    if(!state.cues.length)return;
    var review=el('section','surface');review.appendChild(el('h3','','2 · Review words and timing'));parent.appendChild(review);
    note(review,state.nepali?'Check the Nepali spelling and timing. SRT export uses Unicode. Preeti encoding applies only to layers.':'Times are seconds from the captured origin. Romanization is approximate spelling, never a translation. Edit Nepali spelling freely. Editing a row clears its approval.');
    state.cues.forEach(function(cue,index){
      var row=el('div','caption-cue');row.appendChild(el('strong','','Caption '+(index+1)));var timing=el('div','fields');row.appendChild(timing);
      function edit(key,value){cue[key]=value;cue.reviewed=false;checked.checked=false;updateCreate();}
      var startInput=field(timing,'Start (seconds)',cue.start,function(v){edit('start',v);},'number'),endInput=field(timing,'End (seconds)',cue.end,function(v){edit('end',v);},'number');startInput.step=endInput.step='0.01';
      var captureTimes=el('div','actions');row.appendChild(captureTimes);
      function fromPlayhead(key,input){return async function(){try{var position=await host('captionContext');if(position.compId!==state.anchor.compId)throw new Error('Return to the captured composition before timing this cue.');var value=Number((position.offset-state.anchor.offset).toFixed(3));if(value<0)throw new Error('Move the playhead to or after the captured caption origin.');edit(key,value);input.value=value;status('Caption '+(index+1)+' '+key+' set from the AE playhead. Check its wording and timing.');}catch(error){fail(error);}};}
      button(captureTimes,'Start at playhead',fromPlayhead('start',startInput)).disabled=state.running;button(captureTimes,'End at playhead',fromPlayhead('end',endInput)).disabled=state.running;
      var label=el('label','field');label.appendChild(el('span','','Caption text'));var text=el('textarea');if(state.nepali)text.lang="ne";text.rows=2;text.value=cue.text;text.maxLength=300;text.disabled=state.running;text.setAttribute('aria-label','Caption '+(index+1)+' text');text.addEventListener('input',function(){edit('text',text.value);});label.appendChild(text);row.appendChild(label);
      GoatFXNepali.attachPreview(text);
      note(row,cue.note);if(cue.original){var original=el('details');original.appendChild(el('summary','','Original wording'));original.appendChild(el('p','',cue.original));row.appendChild(original);GoatFXNepali.displayLabel(original.lastChild,cue.original);}
      var check=el('label','check'),checked=el('input');checked.type='checkbox';checked.disabled=state.running;checked.checked=cue.reviewed;checked.addEventListener('change',function(){cue.reviewed=checked.checked;updateCreate();});check.appendChild(checked);check.appendChild(el('span','','I checked the wording and timing'));row.appendChild(check);
      button(row,'Delete cue',function(){state.cues.splice(index,1);refresh();}).disabled=state.running;review.appendChild(row);
    });
    var output=el('section','surface');output.appendChild(el('h3','','3 · Create editable text'));parent.appendChild(output);
    var style=el('label','field');style.appendChild(el('span','','Caption style'));var styles=el('select');styles.setAttribute('aria-label','Caption style');[['clean','Clean white'],['yellow','Bold yellow'],['outline','White with black outline']].forEach(function(v){var o=el('option','',v[1]);o.value=v[0];styles.appendChild(o);});styles.value=state.style;styles.disabled=state.running;styles.addEventListener('change',function(){state.style=styles.value;});style.appendChild(styles);output.appendChild(style);
    var apply=button(output,'Create editable captions',create,true);apply.id='caption-create';var save=button(output,'Export reviewed SRT',exportSrt);save.id='caption-export';updateCreate();note(output,'Creates one timed text layer per reviewed cue, in one undo step. Your footage stays unchanged. Exported SRT uses times relative to the origin above.');
  }
  window.GoatFXCaptions={build:build};
}());
