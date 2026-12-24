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
  function drawGuide(canvas,style,{margins,profile}){
    const ctx=canvas.getContext('2d');
    canvas.width=324;canvas.height=576;
    ctx.scale(.3,.3);
    const [t,r,b,l]=margins||[0,0,0,0],rect=[1080*l/100,1920*t/100,1080*(1-r/100),1920*(1-b/100)];
    const bg=ctx.createLinearGradient(0,0,850,1920);
    bg.addColorStop(0,'#222538');bg.addColorStop(.55,'#626785');bg.addColorStop(1,'#28283c');
    ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920);
    for(const p of safeGuideParts(1080,1920,rect,style,profile)){
      ctx.fillStyle=ctx.strokeStyle='rgb('+p.color.map(v=>Math.round(v*255)).join(',')+')';
      ctx.globalAlpha=p.opacity/100;
      ctx.beginPath();
      if(p.points){
        p.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        if(p.closed)ctx.closePath();
      }else if(ctx.roundRect)ctx.roundRect(p.x,p.y,p.w,p.h,p.radius);
      else ctx.rect(p.x,p.y,p.w,p.h);
      if(p.line){
        ctx.lineWidth=Math.max(12,p.line);
        ctx.setLineDash(p.dash?[44,30]:[]);
        ctx.stroke();
      }else ctx.fill();
    }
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
          fields.querySelectorAll('input,select,button').forEach(n=>n.disabled=true);
          try{await fn();}catch(e){status.textContent=e.message;}
          finally{busy=false;b.disabled=false;fields.querySelectorAll('input,select,button').forEach(n=>n.disabled=false);}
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
          if(safe){
            const reference=(name,t,side,b)=>({name,margins:[t/1920*100,side/1080*100,b/1920*100,side/1080*100]});
            rows.unshift({name:'Reels · All three phones',profile:'all'},
              {name:'Reels · iPhone 14 Pro',profile:'pro'},
              {name:'Reels · iPhone 14 Pro Max',profile:'max'},
              {name:'Reels · Android sample',profile:'android'},
              reference('Portrait · 940 × 1360',140,70,420),reference('Wide · 1010 × 1220',250,35,450),
              {name:'All platforms',margins:[0,1,2,3].map(i=>Math.max(...rows.map(r=>r.margins[i])))});
          }
          const select=field(safe?'Safe area':'Platform',rows.map(r=>safe&&r.name==='Instagram Reels'?'Instagram Reels · Standard margins':r.name)),current=()=>rows[select.selectedIndex];
          const cards=safe?node(fields,'div','','safe-designs'):null;
          const note=node(fields,'div','','muted');
          const bounds=()=>current().profile?{profile:current().profile}:{margins:current().margins};
          const styles=['Measure','Reel','Phone'];
          let style=localStorage.getItem('goatfx.safe.style');
          if(!styles.includes(style))style='Reel';
          if(safe){
            styles.forEach((name,i)=>{
              const card=node(cards,'button');
              card.title=['Pixel rulers and margin badges','Dashed outline with caption and action placeholders','Device preview with visible crop and interface controls'][i];
              node(card,'canvas').setAttribute('aria-hidden','true');
              node(card,'span',name);
              card.onclick=()=>{
                style=name;
                localStorage.setItem('goatfx.safe.style',name);
                select.onchange();
              };
            });
          }
          select.onchange=()=>{
            const p=current();
            list.textContent='';status.textContent='';
            if(safe){
              Array.from(cards.children).forEach((button,i)=>{
                button.setAttribute('aria-pressed',styles[i]===style);
                drawGuide(button.firstChild,styles[i],p);
              });
              if(p.profile){
                const q=safeReelProfile(p.profile,1080,1920);
                note.textContent='Estimated at 1080 × 1920 · collapsed caption';
                node(note,'div','Top '+Math.round(q.top)+' · Bottom '+Math.round(1920-q.bottom)+' · Sides '+Math.round(q.left)+' px','safe-values');
                node(note,'div','Below y = '+Math.round(q.stepY)+', keep text left of x = '+Math.round(q.stepX)+' px.');
                return;
              }
              const [t,r,b,l]=p.margins.map((v,i)=>Math.round(v*(i%2?1080:1920)/100));
              note.textContent='At 1080 × 1920 · '+(select.selectedIndex>5?'estimated ':'')+'margins in px';
              node(note,'div','↑ '+t+'     → '+r+'     ↓ '+b+'     ← '+l,'safe-values');
            }else note.textContent=(p.highMbps?p.mbps+' / '+p.highMbps:(p.mbps||10))+' Mbps target · '+(p.note||'Custom preset');
          };
          select.onchange();
          if(safe){
            action('Apply guide',async()=>{status.textContent=await call('socialToggle',{name:current().name,...bounds(),style});},true).title='Add or replace the locked guide in this composition';
            action('Remove guide',async()=>{status.textContent=await call('socialToggle',{remove:true});});
            let cancel=false;
            const stop=node(controls,'button','Stop');stop.hidden=true;stop.onclick=()=>{cancel=true;};
            action('Check text',async()=>{
              cancel=false;stop.hidden=false;list.textContent='';
              let batch;
              try{
                do{
                  batch=await call('socialCheck',{...bounds(),token:batch&&batch.token});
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
