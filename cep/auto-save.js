/* The browser displays state; After Effects owns the ten-second save timer. */
(function(){
  'use strict';
  var button=null,label=null,detail=null,notice=null,recoveries=null,pause=null,state=null,pending=false,refreshing=false;
  function paint(){
    if(!button)return;button.disabled=pending||refreshing;if(!state)return;
    button.dataset.enabled=String(state.enabled);
    label.textContent='Auto Save';detail.textContent=state.enabled?(state.error?'Recovery needs attention':state.lastSaved?'Protected · every 10 sec':'Starting protection…'):'Paused · click to protect';button.dataset.failed=String(!!state.error);
    button.title='Save a recovery checkpoint now. Protection runs automatically every 10 seconds.';
    if(pause){pause.textContent=state.enabled?'Pause protection':'Resume protection';pause.disabled=pending||refreshing;}
    notice.textContent=state.message;notice.classList.toggle('caption-error',!!state.error);
    if(state.lastSaved){notice.textContent+=' Last saved '+new Date(state.lastSaved).toLocaleTimeString()+'.';}
  }
  async function refresh(){
    if(refreshing||pending||document.hidden||!button||!button.isConnected)return;
    refreshing=true;paint();var problem='';
    try{var reply=await BokaBridge.call('autoSaveStatus');if(!reply.ok)throw new Error(reply.error||'Cannot read save status.');state=reply.value;paint();}
    catch(error){problem='Auto Save status unavailable. '+error.message;}
    finally{refreshing=false;paint();if(problem&&notice){notice.textContent=problem;notice.classList.add('caption-error');}}
  }
  async function toggle(){
    if(pending||refreshing)return;pending=true;paint();
    try{
      var reply=await BokaBridge.call('autoSaveNow');
      if(!reply.ok)throw new Error(reply.error||(reply.notices||[]).join('\n')||'The project could not be saved.');
      state=reply.value;
    }catch(error){state={enabled:false,message:error.message,error:error.message};}
    finally{pending=false;paint();}
  }
  function attach(parent,grid){
    button=document.createElement('button');button.type='button';button.className='auto-save-shortcut';button.dataset.kind='save';button.setAttribute('aria-label','Auto Save');button.dataset.enabled='false';button.addEventListener('click',toggle);
    var symbol=document.createElement('span');symbol.className='shortcut-icon';
    var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
    var path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM7 3v6h9V3M7 21v-8h10v8');svg.appendChild(path);symbol.appendChild(svg);button.appendChild(symbol);
    var name=document.createElement('span');name.className='shortcut-name';label=document.createElement('span');label.textContent='Auto Save';detail=document.createElement('small');name.appendChild(label);name.appendChild(detail);button.appendChild(name);grid.appendChild(button);
    notice=document.createElement('p');notice.className='muted auto-save-status';notice.setAttribute('role','status');parent.appendChild(notice);
    var recovery=document.createElement('details');recovery.className='auto-recovery';var summary=document.createElement('summary');summary.textContent='Recovery copies';recovery.appendChild(summary);parent.appendChild(recovery);
    var actions=document.createElement('div');actions.className='actions';recovery.appendChild(actions);
    function action(text,fn){var b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);actions.appendChild(b);return b;}
    action('Open Recovery folder',async function(){try{var r=await BokaBridge.call('autoSaveOpenFolder');if(!r.ok)throw new Error(r.error||'Cannot open Recovery.');}catch(error){notice.textContent=error.message;notice.classList.add('caption-error');}});
    action('Refresh copies',loadRecoveries);
    pause=action('Pause protection',async function(){if(pending)return;pending=true;paint();try{var r=await BokaBridge.call(state&&state.enabled?'autoSaveStop':'autoSaveStart');if(!r.ok)throw new Error(r.error||'Cannot change protection.');state=r.value;}catch(error){notice.textContent=error.message;}finally{pending=false;paint();}});
    var hint=document.createElement('p');hint.className='muted';hint.textContent='After restarting AE, open a completed recovery copy below, then use Save As. Recent completed copies are retained even if the next save fails.';recovery.appendChild(hint);
    recoveries=document.createElement('div');recoveries.className='auto-recovery-list';recovery.appendChild(recoveries);recovery.addEventListener('toggle',function(){if(recovery.open)loadRecoveries();});
    paint();refresh();
  }
  async function loadRecoveries(){
    if(!recoveries)return;var list=recoveries;list.textContent='Loading recovery copies…';
    try{var reply=await BokaBridge.call('autoSaveRecoveries');if(!reply.ok)throw new Error(reply.error||'Cannot list recovery copies.');if(list!==recoveries)return;list.textContent='';
      if(!reply.value.files.length){list.textContent='No completed recovery copies yet. Protection creates its first copy as soon as AE is available.';return;}
      reply.value.files.forEach(function(file){var row=document.createElement('div');row.className='auto-recovery-row';var info=document.createElement('span');info.textContent=file.name+' · '+new Date(file.modified).toLocaleString();info.title=file.path;row.appendChild(info);var open=document.createElement('button');open.type='button';open.textContent='Open copy';open.title=file.path;
        open.addEventListener('click',async function(){open.disabled=true;try{var result=await BokaBridge.call('autoSaveRecover',{id:file.id});if(!result.ok)throw new Error(result.error||'Cannot open this copy.');if(!result.value.canceled)notice.textContent=result.value.message;}catch(error){notice.textContent=error.message;notice.classList.add('caption-error');}finally{open.disabled=false;}});row.appendChild(open);list.appendChild(row);});
    }catch(error){list.textContent=error.message;}
  }
  setInterval(refresh,3000);window.addEventListener('focus',refresh);
  window.BokaAutoSave={attach:attach,refresh:refresh};
}());
