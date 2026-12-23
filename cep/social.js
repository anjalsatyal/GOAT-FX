(function(){
  'use strict';
  function node(parent,tag,text,cls){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text)n.textContent=text;
    parent.appendChild(n);
    return n;
  }
  async function call(command,args){
    const r=await GoatFXBridge.call(command,args);
    if(!r.ok)throw Error(r.error||r.notices.join(' '));
    return r.value;
  }
  function attach(parent,grid){
    for(const title of ['Safe Zones','Social Export']){
      const tile=node(grid,'button',title),panel=node(parent,'section','','surface social-tools');
      panel.hidden=true;
      node(panel,'h3',title);
      const fields=node(panel,'div','','social-fields');
      const controls=node(panel,'div','','actions'),status=node(panel,'p','','muted'),list=node(panel,'div','','social-fields');
      status.setAttribute('role','status');
      let busy=false;
      function field(label,options){
        const wrap=node(fields,'label','','field');
        node(wrap,'span',label);
        const n=node(wrap,options?'select':'input');
        if(options)options.forEach(v=>node(n,'option',v));
        return n;
      }
      function action(label,fn,primary,root=controls){
        const b=node(root,'button',label,primary?'primary':'');
        b.onclick=async()=>{
          if(busy)return;
          busy=true;b.disabled=true;
          fields.querySelectorAll('input,select').forEach(n=>n.disabled=true);
          try{await fn();}catch(e){status.textContent=e.message;}
          finally{busy=false;b.disabled=false;fields.querySelectorAll('input,select').forEach(n=>n.disabled=false);}
        };
        return b;
      }
      tile.onclick=()=>{
        const open=panel.hidden;
        GoatFXMotion.setVisible(panel,open,{collapse:true,trigger:tile});
        if(!open)return;
        panel.scrollIntoView({block:'start'});
        if(fields.children.length)return;
        try{
          const load=window.cep_node.require;
          const service=load(new CSInterface().getSystemPath(SystemPath.EXTENSION)+'/social.cjs');
          const safe=title==='Safe Zones',rows=service.presets();
          if(safe)rows.unshift({name:'All platforms',margins:[0,1,2,3].map(i=>Math.max(...rows.map(r=>r.margins[i])))});
          const select=field('Platform',rows.map(r=>r.name)),current=()=>rows[select.selectedIndex];
          const note=node(fields,'div','','muted');
          select.onchange=()=>{
            const p=current();
            list.textContent='';status.textContent='';
            note.textContent=safe?'Estimated margins · top, right, bottom, left · '+p.margins.join('% / ')+'%':
              (p.highMbps?p.mbps+' / '+p.highMbps:(p.mbps||10))+' Mbps target · '+(p.note||'Custom preset');
          };
          select.onchange();
          if(safe){
            action('Toggle guide',async()=>{status.textContent=await call('socialToggle',current());},true);
            let cancel=false;
            const stop=node(controls,'button','Stop');stop.hidden=true;stop.onclick=()=>{cancel=true;};
            action('Check text',async()=>{
              cancel=false;stop.hidden=false;list.textContent='';
              let batch;
              try{
                do{
                  batch=await call('socialCheck',{margins:current().margins,token:batch&&batch.token});
                  status.textContent='Checking layer '+batch.progress;
                  for(const row of batch.rows)action(row.name+' · '+row.time.toFixed(3)+' s',()=>call('socialJump',row),false,list).className='social-result';
                  await new Promise(resolve=>setTimeout(resolve,10));
                }while(!batch.done&&!cancel);
                status.textContent=(cancel?'Stopped · ':'')+list.children.length+' layers to review · first crossing per layer';
              }finally{stop.hidden=true;}
            });
          }else{
            const name=field('Filename'),folder=field('Folder'),mode=field('Framing',['Fit','Fill']);
            name.value='Social';folder.value=localStorage.getItem('goatfx.social.folder')||'';
            action('Choose folder',()=>{
              const r=window.cep.fs.showOpenDialog(false,true,'Export folder',folder.value,[]);
              if(r.data&&r.data[0])folder.value=r.data[0];
            });
            action('Export MP4',async()=>{
              list.textContent='';
              const c=await call('socialExport'),p=current(),warnings=[];
              if(Math.abs(c.ratio-9/16)>0.00001)warnings.push('Comp is not 9:16. '+(mode.value==='Fit'?'Fit adds black bars.':'Fill crops the edges.')+' Cancel to change framing.');
              if(c.duration<p.minimum)warnings.push('Below the '+p.minimum+' s preset minimum.');
              if(c.duration>p.seconds)warnings.push('Above the '+p.seconds+' s preset target. Export keeps the full duration.');
              if(warnings.length&&!window.confirm(warnings.join('\n')+'\nContinue?'))return;
              localStorage.setItem('goatfx.social.folder',folder.value);
              const dest=await service.render(c,p,folder.value,name.value,mode.value,msg=>window.confirm(msg),msg=>status.textContent=msg);
              status.textContent='Exported · '+dest;
              action('Reveal in Finder',()=>load('child_process').execFile('/usr/bin/open',['-R',dest]),false,list);
            },true);
          }
        }catch(e){status.textContent=e.message;}
      };
    }
  }
  window.GoatFXSocial={attach};
}());
