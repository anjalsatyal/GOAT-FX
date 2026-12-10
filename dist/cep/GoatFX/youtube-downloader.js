/* Keep the same section alive across workspace changes, including active downloads. */
(function () {
  'use strict';
  var section, service, api, busy=false, cancelRequested=false, ready=false, metadata=null, fetchedUrl='', controls=[], progress, message, cancelButton, downloadButton, updateButton, url, mode, quality, preview, importCheck, trimToggle, trimFields, trimStart, trimEnd, trimSummary, trimEnabled=false;
  function el(tag,cls,text) { var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n; }
  function status(text,error) { message.textContent=text;message.className=error?'caption-error':'muted'; }
  function lock(value) { busy=value;if(progress&&!value)GoatFXMotion.setVisible(progress,false);controls.forEach(function(n){n.disabled=value;});downloadButton.disabled=value||!ready||!metadata;updateButton.disabled=value||!ready;cancelButton.disabled=!value;section.setAttribute('aria-busy',String(value));if(trimToggle)trimToggle.disabled=value||!canTrim(); }
  async function task(fn) { if(busy)return;cancelRequested=false;lock(true);try{await fn();}catch(e){status(e.message,true);}finally{lock(false);} }
  async function call(command,args) { var r=await GoatFXBridge.call(command,args);if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'After Effects could not finish.');return r.value; }
  function field(label,node) { var wrap=el('label','field');wrap.appendChild(el('span','',label));wrap.appendChild(node);section.appendChild(wrap);node.title=label;node.setAttribute('aria-label',label);controls.push(node);return node; }
  function button(row,label,fn,primary) { var n=el('button',primary?'primary':'',label);n.type='button';n.title=label;n.addEventListener('click',fn);row.appendChild(n);controls.push(n);return n; }
  function options() {
    quality.textContent='';var best=el('option','',mode.value==='audio'?'Best':'Best available');best.value='best';quality.appendChild(best);
    if(metadata)api.qualities(metadata,mode.value).forEach(function(q){var o=el('option','',q.label);o.value=q.value;quality.appendChild(o);});
  }
  function canTrim() { return !!(metadata&&!metadata.is_live&&metadata.live_status!=='is_live'&&metadata.live_status!=='is_upcoming'); }
  function trimDuration() {
    var duration=metadata&&Number(metadata.duration);
    return isFinite(duration)&&duration>0?duration:null;
  }
  function trimRange() {
    if(!trimEnabled)return null;
    if(!canTrim())throw new Error('Fetch a recorded video before trimming.');
    return api.validateTrim({start:api.parseTime(trimStart.value),end:api.parseTime(trimEnd.value),duration:trimDuration()});
  }
  function updateTrim() {
    trimToggle.setAttribute('aria-checked',String(trimEnabled));
    trimToggle.textContent=trimEnabled?'On':'Off';
    GoatFXMotion.setVisible(trimFields,trimEnabled,{collapse:true,trigger:trimToggle});
    if(!trimEnabled){trimSummary.textContent='';return;}
    if(!trimEnd.value.trim()&&trimDuration()===null){trimSummary.textContent='Source duration is unavailable. Enter an end time to trim.';trimSummary.className='muted';return;}
    try{var range=trimRange();trimSummary.textContent='Selected clip · '+Number((range.end-range.start).toFixed(3))+' seconds';trimSummary.className='muted';}
    catch(e){trimSummary.textContent=e.message;trimSummary.className='caption-error';}
  }
  function resetTrim() { trimEnabled=false;trimStart.value='0';var duration=trimDuration();trimEnd.value=duration===null?'':String(duration);updateTrim(); }
  function thumbnailAllowed(value) {
    try {
      var image = new URL(value);
      return image.protocol === 'https:' && /(^|\.)(ytimg\.com|cdninstagram\.com|fbcdn\.net|tiktokcdn\.com|tiktokcdn-us\.com|tiktokcdn-eu\.com|tiktokcdn-eu\.net|ibytedtos\.com|byteoversea\.com|muscdn\.com)$/.test(image.hostname);
    } catch (e) { return false; }
  }
  function initialize() {
    section=el('section','surface youtube-downloader');section.id='youtube-downloader';section.appendChild(el('h3','','Video Downloader'));
    section.appendChild(el('p','muted','Download YouTube videos, Instagram video posts/Reels, and TikTok videos. Save compatible H.264 video or MP3 audio beside your project, then add it at the playhead. Video is centered and scaled to fit your comp without cropping. Quality sets a maximum resolution; fps and container describe the available source formats.'));
    url=field('Video URL',el('input'));url.type='url';url.placeholder='YouTube, Instagram video post/Reel, or TikTok link';
    var row=el('div','actions');section.appendChild(row);
    button(row,'Fetch Info',function(){task(async function(){if(!ready){await detect();}var value=api.validateUrl(url.value);metadata=null;lock(true);status('Fetching video information…');var info=await service.info(value);if(info.entries||info._type==='playlist'||info._type==='multi_video'||!info.formats||!info.formats.length)throw new Error('Use a single video post or Reel, not a photo, playlist, profile, or multi-item post.');metadata=info;fetchedUrl=value;if(window.GoatFXMotion)GoatFXMotion.beforeUpdate(preview);preview.textContent='';preview.appendChild(el('strong','',info.title||'Untitled video'));preview.appendChild(el('p','muted','Duration: '+(info.duration_string||(info.duration?info.duration+' seconds':'unknown'))));if(info.thumbnail&&thumbnailAllowed(info.thumbnail)){var img=el('img','youtube-thumbnail');img.src=info.thumbnail;img.alt='Video thumbnail';preview.appendChild(img);}options();resetTrim();status('Choose a mode and quality.');});});
    preview=el('div','youtube-info');section.appendChild(preview);
    mode=field('Mode',el('select'));[['merged','Video + Audio'],['video','Video only'],['audio','Audio only']].forEach(function(v){var o=el('option','',v[1]);o.value=v[0];mode.appendChild(o);});mode.addEventListener('change',options);
    quality=field('Quality',el('select'));options();
    var trim=el('div','youtube-trim');section.appendChild(trim);
    var trimHeader=el('div','youtube-trim-header');trimHeader.appendChild(el('span','','Trim clip'));trim.appendChild(trimHeader);
    trimToggle=button(trimHeader,'Off',function(){trimEnabled=!trimEnabled;updateTrim();});trimToggle.className='youtube-trim-toggle';trimToggle.setAttribute('role','switch');trimToggle.setAttribute('aria-label','Trim clip');trimToggle.title='Turn on to download a selected time range';
    trimFields=el('div','fields youtube-trim-fields');trimFields.id='youtube-trim-fields';trim.appendChild(trimFields);trimToggle.setAttribute('aria-controls',trimFields.id);
    [['Start time',function(n){trimStart=n;}],['End time',function(n){trimEnd=n;}]].forEach(function(v){var input=field(v[0],el('input'));input.type='text';input.placeholder='0:00 or seconds';input.addEventListener('input',updateTrim);v[1](input);trimFields.appendChild(input.parentNode);});
    var hint=el('p','muted','Enter seconds, MM:SS, or HH:MM:SS. Example: 0:10 to 0:25.');trimFields.appendChild(hint);
    trimSummary=el('p','muted');trimSummary.setAttribute('aria-live','polite');trim.appendChild(trimSummary);resetTrim();
    var check=el('label','check');importCheck=el('input');importCheck.type='checkbox';importCheck.checked=true;importCheck.title='Import to timeline after download';check.appendChild(importCheck);check.appendChild(el('span','','Import to timeline after download'));section.appendChild(check);controls.push(importCheck);
    row=el('div','actions');section.appendChild(row);
    downloadButton=button(row,'Download',function(){task(async function(){var value=api.validateUrl(url.value);if(value!==fetchedUrl)throw new Error('The URL changed. Click Fetch Info again.');var range=trimRange();var context=await call('youtubeContext');if(cancelRequested)throw new Error('Canceled.');GoatFXMotion.setVisible(progress,true);progress.value=0;status(range?'Downloading source for trim…':'Starting download…');var file=await service.download(value,mode.value,quality.value,context.folder,range);progress.value=100;cancelButton.disabled=true;status('Saved: '+file);if(importCheck.checked){var r=await call('youtubeImport',{path:file,projectPath:context.projectPath});status(r.message+' Saved: '+file);}});},true);
    cancelButton=button(row,'Cancel',function(){if(service){cancelRequested=true;service.cancel();status('Canceling…');cancelButton.disabled=true;}});controls.pop();
    progress=el('progress','youtube-progress');progress.max=100;progress.value=0;progress.hidden=true;progress.setAttribute('aria-label','Download progress');section.appendChild(progress);
    message=el('p','muted','Checking yt-dlp and ffmpeg…');message.setAttribute('role','status');section.appendChild(message);
    var maintenance=el('details');maintenance.appendChild(el('summary','','Tools & maintenance'));section.appendChild(maintenance);row=el('div','actions youtube-dependencies');maintenance.appendChild(row);
    updateButton=button(row,'Update yt-dlp',function(){task(async function(){status('Updating yt-dlp…');var output=await service.update();status(output.trim()||'yt-dlp update completed.');});});
    button(row,'Check dependencies',function(){task(detect);});
    url.addEventListener('input',function(){metadata=null;if(window.GoatFXMotion)GoatFXMotion.beforeUpdate(preview);preview.textContent='';options();resetTrim();lock(false);});
    task(detect);
  }
  async function detect() {
    ready=false;
    if(!service){
      if(!window.cep_node || !window.cep_node.require)throw new Error('CEP Node integration is unavailable. Reinstall the panel and restart After Effects.');
      var root=new CSInterface().getSystemPath(SystemPath.EXTENSION);
      // CEP can retain Node modules across a panel Reload after installation.
      var nodeRequire=window.cep_node.require, modulePath=root+'/youtube-process.cjs';
      if(nodeRequire.resolve&&nodeRequire.cache)delete nodeRequire.cache[nodeRequire.resolve(modulePath)];
      api=nodeRequire(modulePath);
      service=api.create(root,function(n,text){progress.value=n;status(text+' '+Math.round(n)+'%');});
    }
    status('Checking yt-dlp and ffmpeg…');await service.detect();ready=true;status('yt-dlp and ffmpeg are ready.');
  }
  window.addEventListener('beforeunload',function(){if(service)service.cancel();});
  window.GoatFXYoutube={build:function(parent){if(!section)initialize();parent.appendChild(section);},isBusy:function(){return busy;},start:function(){if(!section)initialize();}};
}());
