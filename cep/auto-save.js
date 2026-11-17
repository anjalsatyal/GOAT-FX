/* The browser displays state; After Effects owns the ten-second save timer. */
(function(){
  'use strict';
  var button=null,label=null,detail=null,notice=null,state=null,pending=false,refreshing=false;
  function paint(){
    if(!button)return;button.disabled=pending||refreshing;if(!state)return;
    button.setAttribute('aria-pressed',String(state.enabled));
    label.textContent='Auto Save';detail.textContent=state.enabled?'On · every 10 sec':'Off · click to save';
    button.title=state.enabled?'Stop automatic saving for this project':'Save the project now, then automatically every 10 seconds';
    notice.textContent=state.message;notice.classList.toggle('caption-error',!!state.error);
    if(state.enabled&&state.lastSaved){notice.textContent+=' Last saved '+new Date(state.lastSaved).toLocaleTimeString()+'.';}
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
      // Revalidate host state so a project switch never turns the wrong project on/off.
      var current=await BokaBridge.call('autoSaveStatus');if(!current.ok)throw new Error(current.error||'Cannot read Auto Save status.');
      var reply=await BokaBridge.call(current.value.enabled?'autoSaveStop':'autoSaveStart');
      if(!reply.ok)throw new Error(reply.error||(reply.notices||[]).join('\n')||'The project could not be saved.');
      state=reply.value;
    }catch(error){state={enabled:false,message:error.message,error:error.message};}
    finally{pending=false;paint();}
  }
  function attach(parent,grid){
    button=document.createElement('button');button.type='button';button.className='auto-save-shortcut';button.dataset.kind='save';button.setAttribute('aria-label','Auto Save');button.setAttribute('aria-pressed','false');button.addEventListener('click',toggle);
    var symbol=document.createElement('span');symbol.className='shortcut-icon';
    var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
    var path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM7 3v6h9V3M7 21v-8h10v8');svg.appendChild(path);symbol.appendChild(svg);button.appendChild(symbol);
    var name=document.createElement('span');name.className='shortcut-name';label=document.createElement('span');label.textContent='Auto Save';detail=document.createElement('small');name.appendChild(label);name.appendChild(detail);button.appendChild(name);grid.appendChild(button);
    notice=document.createElement('p');notice.className='muted auto-save-status';notice.setAttribute('role','status');parent.appendChild(notice);
    paint();refresh();
  }
  setInterval(refresh,3000);window.addEventListener('focus',refresh);
  window.BokaAutoSave={attach:attach,refresh:refresh};
}());
