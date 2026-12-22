/* Project-wide review and restore UI. No project changes until Organize is clicked. */
(function () {
  'use strict';
  function el(tag, cls, text) { var node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node; }
  function attach(parent,grid) {
    var section=el('section','surface organizer'),busy=false,token=null,context=null;
    section.hidden=true;section.id='organizer';parent.appendChild(section);
    var launch=el('button','','Organize Project'),undo=el('button','','Undo Organization');grid.appendChild(launch);grid.appendChild(undo);undo.disabled=true;
    var title=el('h3','','Organize Project');section.appendChild(title);
    var message=el('p','muted','Loading project…');message.setAttribute('role','status');section.appendChild(message);
    var controls=el('div');section.appendChild(controls);var review=el('div');section.appendChild(review);
    function status(text,error){message.textContent=text;message.className=error?'caption-error':'muted';var footer=document.getElementById('status');footer.textContent=text;footer.className=error?'error':'success';}
    function invalidate(){token=null;if(window.GoatFXMotion)GoatFXMotion.beforeUpdate(review);review.textContent='';}
    function button(container,text,fn,primary){var b=el('button',primary?'primary':'',text);b.type='button';b.addEventListener('click',fn);container.appendChild(b);return b;}
    async function call(command,args){if(busy)return null;busy=true;section.setAttribute('aria-busy','true');section.querySelectorAll('button,input,select').forEach(function(n){n.disabled=true;});launch.disabled=true;undo.disabled=true;
      try{var r=await GoatFXBridge.call(command,args||{});if(!r.ok)throw new Error(r.error||(r.notices||[])[0]||'Organizer could not finish.');return r.value;}
      catch(e){status(e.message,true);return null;}
      finally{busy=false;section.removeAttribute('aria-busy');section.querySelectorAll('button,input,select').forEach(function(n){n.disabled=false;});launch.disabled=false;undo.disabled=!(context&&context.undoAvailable);}
    }
    function check(container,item,checked,kind){var label=el('label','check'),input=el('input');input.type='checkbox';input.checked=checked;input.dataset.orgKind=kind;input.value=item.id;input.addEventListener('change',invalidate);label.appendChild(input);label.appendChild(el('span','',item.name+(kind==='main'&&item.suggested?' · suggested':'')));container.appendChild(label);}
    function details(text){var d=el('details');d.appendChild(el('summary','',text));controls.appendChild(d);return d;}
    async function load(){invalidate();var r=await call('organizerContext');if(!r)return;context=r;GoatFXMotion.beforeUpdate(controls);controls.textContent='';
      var label=el('label','field');label.appendChild(el('span','','Scope'));var scope=el('select');scope.id='organizer-scope';scope.title='Organization scope';[['loose','Loose items only'],['all','Entire project']].forEach(function(v){var option=el('option','',v[1]);option.value=v[0];scope.appendChild(option);});scope.addEventListener('change',invalidate);label.appendChild(scope);controls.appendChild(label);
      var main=details('Main compositions ('+r.comps.length+')');main.appendChild(el('p','muted','Suggested comps aren’t nested in other comps.'));r.comps.forEach(function(c){check(main,c,c.suggested,'main');});
      var protect=details('Protected folders ('+r.folders.length+')');protect.appendChild(el('p','muted','Checked folders protect all subfolders. Uncheck a folder and its parents to include it.'));r.folders.forEach(function(f){check(protect,f,true,'protect');});if(!r.folders.length)protect.appendChild(el('p','muted','No existing folders to protect.'));
      var row=el('div','actions');controls.appendChild(row);button(row,'Review organization',preview,true);button(row,'Refresh project',load);
      undo.disabled=!r.undoAvailable;message.textContent='';
    }
    function ids(kind){return Array.from(controls.querySelectorAll('input[data-org-kind="'+kind+'"]:checked')).map(function(n){return Number(n.value);});}
    async function preview(){invalidate();var r=await call('organizerPreview',{options:{scope:document.getElementById('organizer-scope').value,mainIds:ids('main'),protectedIds:ids('protect')}});if(!r)return;token=r.token;
      review.appendChild(el('h3','',r.count+' items to organize'));review.appendChild(el('p','muted',r.untouched+' unchanged. Name conflicts get a GOAT FX suffix.'));
      var groups=el('div','organizer-groups');review.appendChild(groups);r.groups.forEach(function(g){var row=el('div','organizer-group');row.appendChild(el('span','',g.destination));row.appendChild(el('span','badge',g.count));groups.appendChild(row);});
      var moves=el('details');moves.appendChild(el('summary','','Review every move'));review.appendChild(moves);var list=el('div','organizer-moves');moves.appendChild(list);r.rows.forEach(function(m){var row=el('div','organizer-move');row.appendChild(el('strong','',m.name));row.appendChild(el('span','muted',m.from+' → '+m.to));list.appendChild(row);});
      if(r.count){var apply=button(review,'Organize '+r.count+' items',async function(){var result=await call('organizerApply',{token:token});invalidate();if(result){context.undoAvailable=true;undo.disabled=false;status(result.message);} },true);apply.id='organizer-apply';}
      status(r.count?'Preview only. No items moved.':'Already organized.');
    }
    launch.addEventListener('click',function(){GoatFXMotion.setVisible(section,true);load().then(function(){section.scrollIntoView({block:'start'});});});
    undo.addEventListener('click',async function(){GoatFXMotion.setVisible(section,true);var r=await call('organizerRestore');invalidate();if(r){context.undoAvailable=false;undo.disabled=true;status(r.message+(r.skipped.length?' Skipped: '+r.skipped.join(', '):''));}section.scrollIntoView({block:'start'});});
    GoatFXBridge.call('organizerContext').then(function(r){if(r.ok){context=r.value;undo.disabled=!context.undoAvailable;}}).catch(function(){});
  }
  window.GoatFXOrganizer={attach:attach};
}());
