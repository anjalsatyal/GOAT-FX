/* The browser displays state; After Effects owns the selected save interval. */
(function(){
  'use strict';
  var statusButton;
  var card=null,button=null,label=null,detail=null,notice=null,intervalInput=null,pause=null,state=null,pending=false,refreshing=false;
  function paint(){
    if(!button)return;button.disabled=pending;if(!state)return;
    button.dataset.enabled=String(state.enabled);card.dataset.enabled=String(state.enabled);card.dataset.failed=String(!!state.error);
    label.textContent='Auto Save';detail.textContent=state.restartRequired?'Restart AE':state.error?'Save needs attention':state.waitingForFirstSave?'Save project first':state.enabled?'On · '+state.interval+' sec':'Paused';button.dataset.failed=String(!!state.error);
    button.title=state.waitingForFirstSave?state.message:'Save the current project now and keep saving at the selected interval.';
    if(intervalInput){intervalInput.disabled=pending;if(document.activeElement!==intervalInput)intervalInput.value=state.interval;}
    if(pause){pause.textContent=state.restartRequired?'Restart AE to resume':state.enabled?'Pause Auto Save':'Resume Auto Save';pause.disabled=pending||!!state.restartRequired;}
    if(statusButton){
      statusButton.disabled=pause.disabled;
      statusButton.setAttribute('aria-pressed',String(state.enabled));
      statusButton.textContent=state.restartRequired?'Restart AE':state.error?'Save needs attention':
        state.waitingForFirstSave?'Save project first':state.enabled?'Auto save every '+state.interval+'s':'Auto save off';
      statusButton.title=state.message;
    }
    var statusText=state.message;if(state.lastSaved)statusText+=' Last saved '+new Date(state.lastSaved).toLocaleTimeString()+'.';
    if(notice.textContent!==statusText)notice.textContent=statusText;notice.title=state.path||'';notice.classList.toggle('caption-error',!!state.error);
  }
  async function refresh(){
    if(refreshing||pending||document.hidden||!button||!button.isConnected)return;
    refreshing=true;paint();var problem='';
    try{var reply=await GoatFXBridge.call('autoSaveStatus');if(!reply.ok)throw new Error(reply.error||'Cannot read save status.');state=reply.value;paint();}
    catch(error){problem='Auto Save status unavailable. '+error.message;}
    finally{refreshing=false;paint();if(problem&&notice){notice.textContent=problem;notice.classList.add('caption-error');}}
  }
  async function toggle(){
    if(pending)return;pending=true;paint();
    try{
      var reply=await GoatFXBridge.call('autoSaveNow');
      if(!reply.ok)throw new Error(reply.error||(reply.notices||[]).join('\n')||'The project could not be saved.');
      state=reply.value;
    }catch(error){state={enabled:false,message:error.message,error:error.message};}
    finally{pending=false;paint();}
  }
  function attach(parent,grid){
    card=document.createElement('div');card.className='auto-save-card';card.setAttribute('role','group');card.setAttribute('aria-label','Auto Save and settings');grid.appendChild(card);
    button=document.createElement('button');button.type='button';button.className='auto-save-shortcut';button.dataset.kind='save';button.setAttribute('aria-label','Auto Save');button.dataset.enabled='false';button.addEventListener('click',toggle);
    var symbol=document.createElement('span');symbol.className='shortcut-icon';
    var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
    var path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM7 3v6h9V3M7 21v-8h10v8');svg.appendChild(path);symbol.appendChild(svg);button.appendChild(symbol);
    var name=document.createElement('span');name.className='shortcut-name';label=document.createElement('span');label.textContent='Auto Save';detail=document.createElement('small');name.appendChild(label);name.appendChild(detail);button.appendChild(name);card.appendChild(button);
    var settings=document.createElement('details');settings.className='auto-save-settings';var summary=document.createElement('summary');summary.textContent='Settings';settings.appendChild(summary);card.appendChild(settings);
    notice=document.createElement('p');notice.className='muted auto-save-status';notice.setAttribute('role','status');notice.setAttribute('data-quiet-feedback','true');settings.appendChild(notice);
    var controls=document.createElement('div');controls.className='auto-save-controls';settings.appendChild(controls);
    var intervalLabel=document.createElement('label');intervalLabel.className='field';var intervalTitle=document.createElement('span');intervalTitle.textContent='Save every (seconds)';intervalLabel.appendChild(intervalTitle);
    intervalInput=document.createElement('input');intervalInput.type='number';intervalInput.min='1';intervalInput.max='3600';intervalInput.step='1';intervalInput.value='10';intervalInput.setAttribute('aria-label','Auto Save interval (seconds)');intervalInput.title='Choose the number of seconds between automatic saves';intervalLabel.appendChild(intervalInput);controls.appendChild(intervalLabel);
    intervalInput.addEventListener('change',async function(){
      if(pending)return;var seconds=Number(intervalInput.value);
      if(!Number.isInteger(seconds)||seconds<1||seconds>3600){notice.textContent='Choose a whole number from 1 to 3600 seconds.';notice.classList.add('caption-error');return;}
      pending=true;paint();try{var r=await GoatFXBridge.call('autoSaveInterval',{seconds:seconds});if(!r.ok)throw new Error(r.error||'Cannot change the save interval.');state=r.value;intervalInput.value=state.interval;}
      catch(error){notice.textContent=error.message;notice.classList.add('caption-error');if(state)intervalInput.value=state.interval;}
      finally{pending=false;paint();}
    });
    function action(text,fn){var b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);controls.appendChild(b);return b;}
    pause=action('Resume Auto Save',async function(){if(pending)return;pending=true;paint();try{var r=await GoatFXBridge.call(state&&state.enabled?'autoSaveStop':'autoSaveStart');if(!r.ok)throw new Error(r.error||'Cannot change Auto Save.');state=r.value;}catch(error){notice.textContent=error.message;}finally{pending=false;paint();}});
    action('Open untitled project folder',async function(){try{var r=await GoatFXBridge.call('autoSaveOpenFolder');if(!r.ok)throw new Error(r.error||'Cannot open Auto Save folder.');}catch(error){notice.textContent=error.message;notice.classList.add('caption-error');}});
    paint();refresh();
  }
  setInterval(refresh,3000);window.addEventListener('focus',refresh);
  function bindStatus(node){
    statusButton=node;
    node.disabled=true;
    node.setAttribute('aria-label','Toggle auto save');
    node.onclick=function(){pause.click();};
    paint();
  }
  window.GoatFXAutoSave={attach:attach,refresh:refresh,bindStatus:bindStatus};
}());
