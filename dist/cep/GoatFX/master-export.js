(function(){
  'use strict';
  const {plan,formats,folderPath}=window.GoatFXExportPlan;
  const defaults={codec:'h264',size:'Same as comp',width:1920,height:1080,lock:true,scale:'Fit',alpha:false,matte:'Straight',
    rate:'Same as comp',fps:24,bitrate:'Auto',mbps:15,depth:'8',audio:true,hz:'48000',channels:'2',kbps:'192',
    range:'Full comp',start:0,end:0,folder:'',pattern:'{comp}',after:'Reveal',template:'High Quality',alphaTemplate:'GOAT Straight',renderTemplate:'Best Settings'};
  const sizes=['Same as comp','1280×720','1920×1080','2560×1440','3840×2160','4096×2304','720×1280','1080×1920','1440×2560','2160×3840','1080×1080','2160×2160','1080×1350','2160×2700','2048×1080','4096×2160','Custom'];
  const factory={'Web · H.264':{},'Vertical · 1080p':{size:'1080×1920',scale:'Fill'},'Square · Feed':{size:'1080×1080'},'Master · ProRes HQ':{codec:'pro3'},'Overlay · ProRes 4444':{codec:'pro4',alpha:true},'Frames · PNG':{codec:'png'},'Audio · WAV':{codec:'wav'}};
  const key='goat.masterExport.v1';
  let saved={}, preset=Object.keys(factory)[0], s={...defaults}, expanded=false;
  try{
    const state=JSON.parse(localStorage.getItem(key));
    if(state){saved=state.saved;preset=state.preset;s={...defaults,...state.s};}
  }catch(e){/* Storage is optional for a single export. */}
  let root,c,service,encoders=[],job,loading=false,status='',last='',problem='',generation=0;
  function persist(){
    try{localStorage.setItem(key,JSON.stringify({saved,preset,s}));}
    catch(e){status='Storage unavailable. Settings will last this session only.';}
  }
  function node(parent,tag,cls,text){
    const n=document.createElement(tag);n.className=cls||'';
    if(text!==undefined)n.textContent=text;
    parent.appendChild(n);return n;
  }
  function button(parent,title,fn,cls){
    const b=node(parent,'button',cls,title);b.type='button';b.onclick=fn;return b;
  }
  async function source(){
    const r=await GoatFXBridge.call('masterExportSource');
    if(!r.ok)throw Error(r.error||(r.notices||[]).join(' ')||'Select a composition.');
    return r.value;
  }
  async function refresh(){
    const token=++generation;
    loading=true;problem='';c=null;draw();
    try{
      c=await source();
      if(token!==generation)return;
      if(!service){
        service=window.cep_node.require(new CSInterface().getSystemPath(SystemPath.EXTENSION)+'/master-export.cjs');
      }
      encoders=service.capabilities();
    }catch(e){problem=e.message;}
    finally{if(token===generation){loading=false;draw();}}
  }
  function report(text){
    status=text;
    const n=root.querySelector('.mx-status');if(n)n.textContent=text;
  }
  async function start(){
    if(job||loading)return;
    loading=true;status='Checking composition…';draw();
    try{
      const fresh=await source();
      if(JSON.stringify(fresh)!==JSON.stringify(c)){
        c=fresh;throw Error('Source changed. Review the updated settings and export again.');
      }
      persist();
      job=service.launch(c,{...s},report);loading=false;draw();
      last=await job.done;status='Exported · '+last;
      if(s.after!=='None'){
        try{await service.after(s.after,last);}catch(e){status+=' · '+s.after+' failed.';}
      }
    }catch(e){status=e.message;}
    finally{job=null;loading=false;draw();}
  }
  function draw(){
    root.textContent='';
    const head=node(root,'div','mx-row');
    node(head,'h1','','Master Export');
    if(!job&&!loading)button(head,'Refresh source',refresh);
    if(c){
      const sourceRow=node(root,'div','mx-source');
      node(sourceRow,'strong','',c.name);
      node(sourceRow,'span','',c.width+' × '+c.height+'  ·  '+Number(c.fps.toFixed(3))+' fps  ·  '+c.frames+' frames');
    }
    if(loading||job||problem||!c){
      node(root,'div','mx-status',problem||(job?status:loading?'Reading composition…':'Select a composition.'));
      if(job)button(root,'Cancel export',()=>{job.cancel();report('Canceling…');});
      return;
    }
    const card=node(root,'section','surface mx-card');
    let grid=node(card,'div','mx-grid'), controls={};
    const aspect=s.width>0&&s.height>0?s.width/s.height:c.width/c.height;
    const [label,ext,encoder,pixel,rgba]=formats[s.codec];
    const movie=['mp4','mov'].includes(ext);
    function field(k,title,choices,labels={},disabled=()=>false){
      const wrap=node(grid,'label','field');
      node(wrap,'span','',title);
      const el=controls[k]=node(wrap,choices?'select':'input');
      el.setAttribute('aria-label',title);
      if(choices){
        choices.forEach(v=>{
          const option=node(el,'option','',labels[v]||v);
          option.value=v;option.disabled=disabled(v);
        });
        el.value=k==='preset'?preset:s[k];
        el.onchange=()=>{
          if(k==='preset'){
            preset=el.value;
            s={...defaults,folder:s.folder,...(saved[preset]||factory[preset])};
          }else{
            s[k]=el.value;
            if(k==='codec'&&!formats[s.codec][4])s.alpha=false;
            if(k==='size'&&s.size==='Custom'){s.width=c.width;s.height=c.height;expanded=true;}
            if(k==='range'&&s.range==='Custom'){s.start=c.start;s.end=c.end;}
          }
          persist();draw();
        };
      }else{
        el.type=typeof defaults[k]==='number'?'number':'text';
        el.value=s[k];
        el.oninput=()=>{
          const other=k==='width'?'height':'width';
          if(s.lock&&['width','height'].includes(k)&&+el.value>0){
            s[other]=Math.max(2,Math.round(k==='width'?el.value/aspect:el.value*aspect));
            controls[other].value=s[other];
          }
          s[k]=el.type==='number'?Number(el.value):el.value;
          persist();preview();
        };
      }
      return el;
    }
    function toggle(k,title,off){
      const wrap=node(grid,'label','check');
      const box=node(wrap,'input');box.type='checkbox';box.disabled=!!off;box.checked=!off&&s[k];
      node(wrap,'span','',title);box.onchange=()=>{s[k]=box.checked;persist();draw();};
      if(off)wrap.title=off;
    }
    function section(title){
      node(advanced,'h3','',title);grid=node(advanced,'div','mx-grid');
    }
    field('preset','Preset',Object.keys({...factory,...saved}));
    if(pixel)field('size','Resolution',sizes);
    if(pixel){
      toggle('alpha','Alpha',!rgba?'This codec cannot carry alpha.':'');
      if(!rgba)node(card,'div','mx-note',label+' has no alpha. Choose ProRes 4444, Animation, PNG, TIFF or EXR.');
    }
    const advanced=node(card,'details');
    advanced.open=expanded;advanced.ontoggle=()=>{if(advanced.isConnected)expanded=advanced.open;};
    node(advanced,'summary','','Advanced');
    section('Format & picture');
    const labels={};
    Object.entries(formats).forEach(([id,f])=>{labels[id]=f[0]+(!encoders.includes(f[2])?' · unavailable':!f[3]&&!c.audio?' · no audio':s.alpha&&!f[4]?' · turn off alpha':'');});
    field('codec','Format & codec',Object.keys(formats),labels,id=>!encoders.includes(formats[id][2])||(!formats[id][3]&&!c.audio)||(s.alpha&&!formats[id][4]));
    if(pixel){
      if(s.size==='Custom'){
        field('width','Width');field('height','Height');toggle('lock','Lock aspect ratio');
      }
      if(s.size!=='Same as comp'||c.par!==1)field('scale','Scaling',['Fit','Fill','Stretch'],{Fill:'Fill · center crop'});
      if(s.alpha)field('matte','Alpha type',['Straight','Premultiplied']);
      if(['png','tiff'].includes(s.codec))field('depth','Output bits per channel',['8','16']);
      field('rate','Frame rate',['Same as comp','23.976','24','25','29.97','30','50','59.94','60','Custom']);
      if(s.rate==='Custom')field('fps','Custom fps');
      if(ext==='mp4'){
        field('bitrate','Target bitrate',['Auto','Low','Medium','High','Custom']);
        if(s.bitrate==='Custom')field('mbps','Mbps');
      }
    }
    if(movie||!pixel){
      section('Audio');
      if(movie)toggle('audio','Include audio',!c.audio?'No audio in composition.':'');
      if(!c.audio)node(grid,'span','mx-note','No audio in this comp.');
      else if(s.audio||!pixel){
        field('hz','Sample rate',['44100','48000'],{44100:'44.1 kHz',48000:'48 kHz'});
        field('channels','Channels',['1','2'],{1:'Mono',2:'Stereo'});
        if(ext==='mp4'||ext==='mp3')field('kbps','Audio kbps',['96','128','192','256','320']);
      }
    }
    section('Range & destination');
    field('range','Range',['Full comp','Work area','Custom']);
    if(s.range==='Custom'){field('start','First frame · from zero');field('end','End frame · exclusive');}
    field('after','After export',['Reveal','Sound','None']);
    field('pattern','File name');
    node(advanced,'div','mx-note','Use {comp}, {size}, {codec} or {date}. Existing names get a version number.');
    const row=node(advanced,'div','mx-row');
    button(row,'Choose folder',()=>{
      let initial='';
      try{initial=folderPath(s.folder);}catch(e){/* Allow replacing an invalid saved path. */}
      try{
        const result=window.cep.fs.showOpenDialog(false,true,'Export folder',initial,[]);
        if(result.data&&result.data[0]){s.folder=folderPath(result.data[0]);status='';persist();draw();}
      }catch(e){report(e.message);}
    });
    if(s.folder)button(row,'Use project folder',()=>{s.folder='';persist();draw();});
    section('AE templates');
    field('renderTemplate','Render settings');
    field(s.alpha?'alphaTemplate':'template','QuickTime output module');
    node(advanced,'div','mx-note','Use full resolution and comp fps. AE controls motion blur, blending and color. Frame rate conversion drops or repeats frames.');
    section('Named presets');
    const name=node(grid,'input');name.placeholder='New preset name';name.setAttribute('aria-label','New preset name');
    button(grid,'Save preset',()=>{
      const n=name.value.trim();
      if(!n||n in factory||n in saved){report('Choose a new, unique preset name.');return;}
      saved[n]={...s};preset=n;persist();draw();
    });
    if(saved[preset])button(grid,'Delete preset',()=>{
      if(window.confirm('Delete “'+preset+'”?')){delete saved[preset];preset=Object.keys(factory)[0];s={...defaults,folder:s.folder};persist();draw();}
    });
    const output=node(card,'div','mx-output');
    const message=node(card,'div','mx-status',status);message.setAttribute('role','status');
    const go=button(card,'Export',start,'primary mx-export');
    if(status)message.scrollIntoView({block:'nearest'});
    if(last)button(card,'Reveal last export',()=>service.after('Reveal',last).catch(e=>report(e.message)));
    // Draw both rectangles to scale, including the part lost to a center crop.
    function framing(p){
      const width=c.width*c.par, height=c.height;
      const scale=(s.scale==='Fit'?Math.min:Math.max)(p.w/width,p.h/height);
      const w=s.scale==='Stretch'?p.w:width*scale, h=s.scale==='Stretch'?p.h:height*scale;
      const box=node(output,'div','mx-frame');
      box.title='Dashed line · source. Solid line · output.';
      const ratio=Math.min(108/Math.max(w,p.w),64/Math.max(h,p.h));
      function rect(cls,x,y){
        const r=node(box,'span',cls);
        r.style.width=x*ratio+'px';r.style.height=y*ratio+'px';
      }
      rect('mx-original',w,h);rect('mx-target',p.w,p.h);
      rect('mx-visible',Math.min(w,p.w),Math.min(h,p.h));
    }
    function preview(){
      output.textContent='';go.disabled=true;
      try{
        const p=plan(c,s);
        if(pixel)framing(p);
        node(output,'strong','',p.label+(pixel?'  ·  '+p.w+' × '+p.h+'  ·  '+Number(p.rate.toFixed(3))+' fps':''));
        node(output,'div','',s.range+'  ·  '+p.duration.toFixed(2)+' s'+(p.mp4?'  ·  '+p.mbps+' Mbps  ·  ≈ '+p.estimate+' MB':'')+(p.audio?'  ·  Audio':''));
        const folder=folderPath(s.folder)||c.project.slice(0,c.project.lastIndexOf('/'));
        if(s.folder!==''&&s.folder!==folder){s.folder=folder;persist();}
        node(output,'div','mx-path',folder.replace(/\/$/,'')+'/'+p.file+(p.sequence?'/frame_000001.'+p.ext:''));
        if(s.alpha)node(output,'div','mx-note','Requires AE output module “'+s.alphaTemplate+'” · QuickTime ProRes 4444, RGB + Alpha, Straight.');
        p.warnings.forEach(w=>node(output,'div','mx-warn',w));
        if(c.issue)throw Error(c.issue);
        if(!encoders.includes(encoder))throw Error('Encoder unavailable. Choose another format.');
        go.disabled=false;
      }catch(e){node(output,'div','mx-warn',e.message);}
    }
    preview();
  }
  window.GoatFXMasterExport={isBusy:()=>!!job||loading,build(parent){root=node(parent,'div','mx');if(job||loading)draw();else refresh();}};
}());
