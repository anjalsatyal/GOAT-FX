'use strict';
const fs=require('fs'), path=require('path'), cp=require('child_process');
const {plan,folderPath}=require('./export-plan.js');
const bin=['/opt/homebrew/bin','/usr/local/bin'].find(d=>['ffmpeg','ffprobe'].every(f=>fs.existsSync(path.join(d,f))));
function capabilities(){
  if(!bin) throw Error('Install FFmpeg with ffprobe, or use the AE Render Queue.');
  const list=cp.execFileSync(path.join(bin,'ffmpeg'),['-hide_banner','-encoders'],{encoding:'utf8'});
  return list.split('\n').map(line=>line.trim().split(/\s+/)[1]);
}
function encodeArgs(p,s,input,output){
  const args=['-nostdin','-n','-loglevel','error','-progress','pipe:1','-i',input];
  if(p.pixel){
    const filters=[];
    if(s.rate!=='Same as comp'){
      const fps={'23.976':'24000/1001','29.97':'30000/1001','59.94':'60000/1001'}[s.rate]||String(p.rate);
      filters.push('fps='+fps);
    }
    if(s.alpha) filters.push('format=gbrap16le');
    if(s.alpha&&s.matte==='Premultiplied'){
      filters.push('premultiply=inplace=1');
      // Keep the multiplied samples when a newer encoder requests straight input.
      const params=cp.execFileSync(path.join(bin,'ffmpeg'),['-hide_banner','-h','filter=setparams'],{encoding:'utf8'});
      if(params.includes('alpha_mode')) filters.push('setparams=alpha_mode=straight');
    }
    const size=p.w+':'+p.h;
    // Preserve display aspect even when the source pixels aren't square.
    const ratio=s.sourceAspect;
    const widthFirst=(p.w/p.h<=ratio)===(s.scale==='Fit');
    const scaled=widthFirst?[p.w,Math.max(1,Math.round(p.w/ratio))]:[Math.max(1,Math.round(p.h*ratio)),p.h];
    const scale=s.scale==='Stretch'?size:scaled.join(':');
    filters.push('scale='+scale+':flags=lanczos'+(p.mp4?':out_color_matrix=bt709':''),'setsar=1');
    if(s.scale==='Fit') filters.push('pad='+size+':(ow-iw)/2:(oh-ih)/2:color=black'+(s.alpha?'@0':''));
    if(s.scale==='Fill') filters.push('crop='+size+':exact=1');
    let pix=s.alpha?p.rgba:p.pixel;
    if(['png','tiff'].includes(s.codec)&&s.depth==='16') pix=s.alpha?'rgba64be':'rgb48be';
    if(s.codec==='tiff') pix=pix.replace('be','le');
    args.push('-map','0:v:0','-vf',filters.join(','),'-c:v',p.encoder,'-pix_fmt',pix);
    if(p.mp4) args.push('-b:v',p.mbps+'M','-colorspace','bt709','-movflags','+faststart');
    if(s.codec==='hevc') args.push('-tag:v','hvc1');
    if(p.profile!==undefined) args.push('-profile:v',String(p.profile));
    if(s.codec==='jpeg') args.push('-q:v','2');
    if(p.sequence) args.push('-start_number','1');
  }
  if(p.audio){
    args.push('-map','0:a:0','-c:a',p.movie?(p.mp4?'aac':'pcm_s24le'):p.encoder,'-ar',String(s.hz),'-ac',String(s.channels));
    if(p.mp4||s.codec==='mp3') args.push('-b:a',s.kbps+'k');
  }
  args.push(output);
  return args;
}
function launch(c,s,report){
  const p=plan(c,s);
  if(c.issue) throw Error(c.issue);
  if(!bin||!capabilities().includes(p.encoder)) throw Error('Missing FFmpeg encoder for '+p.label);
  const folder=folderPath(s.folder)||path.dirname(c.project);
  try{
    if(!path.isAbsolute(folder)||!fs.statSync(folder).isDirectory())throw Error();
    fs.accessSync(folder,fs.constants.W_OK);
  }catch(e){throw Error('Cannot write to '+folder+'. Check the drive and folder permissions or choose another folder.');}
  fs.accessSync(c.renderer,fs.constants.X_OK);
  const temp=fs.mkdtempSync(path.join(folder,'.goat-export-'));
  const input=path.join(temp,'source.mov'), stage=path.join(temp,p.sequence?'frames':'delivery.'+p.ext);
  let child, canceled=false;
  function run(exe,args,phase){
    report(phase);
    return new Promise((resolve,reject)=>{
      child=cp.spawn(exe,args,{stdio:['ignore','pipe','pipe']});
      let tail='';
      function read(chunk){
        tail=(tail+chunk).slice(-2000);
        const frame=String(chunk).match(/(?:frame=\s*|\()(\d+)(?:\):|\s)/);
        if(frame) report(phase+' · frame '+frame[1]);
      }
      child.stderr.on('data',read); child.stdout.on('data',read);
      child.once('error',reject);
      child.once('close',code=>{
        child=null;
        if(canceled) reject(Error('Export canceled.'));
        else if(code!==0) reject(Error(phase+' failed. '+tail.slice(-650)));
        else resolve(tail);
      });
    });
  }
  async function render(){
    try{
      const om=s.alpha?s.alphaTemplate:s.template;
      if(!om.trim()||!s.renderTemplate.trim()) throw Error('Enter the names of your AE templates.');
      await run(c.renderer,['-project',c.project,'-comp',c.name,'-s',String(c.base+p.start),'-e',String(c.base+p.end-1),
        '-RStemplate',s.renderTemplate,'-OMtemplate',om,'-output',input], 'Rendering · '+om);
      if(!fs.existsSync(input)) throw Error('No source movie. Check AE template “'+om+'” and use QuickTime.');
      const probe=await run(path.join(bin,'ffprobe'),['-v','error','-show_entries','stream=codec_type,pix_fmt,nb_frames','-of','json',input],'Checking render');
      const streams=JSON.parse(probe).streams, video=streams.find(x=>x.codec_type==='video');
      if(p.audio&&!streams.some(x=>x.codec_type==='audio')) throw Error('No audio in render. Enable audio in the output module or disable it here.');
      if(p.pixel&&(!video||(+video.nb_frames && +video.nb_frames!==p.end-p.start))) throw Error('Check AE template frame rate and range.');
      if(s.alpha&&!/^(yuva|gbrap|rgba|argb|bgra|abgr)/.test(video.pix_fmt)) throw Error('Use a QuickTime template with RGB + Alpha, Straight.');
      if(p.sequence) fs.mkdirSync(stage);
      await run(path.join(bin,'ffmpeg'),encodeArgs(p,{...s,sourceAspect:c.width*c.par/c.height},input,p.sequence?path.join(stage,'frame_%06d.'+p.ext):stage),'Encoding');
      // Exclusive publication keeps previous exports safe even with concurrent writers.
      for(let i=1;i<=9999;i++){
        const suffix=i===1?'':'_v'+String(i).padStart(2,'0');
        const dest=path.join(folder,p.sequence?p.file+suffix:p.file.slice(0,-p.ext.length-1)+suffix+'.'+p.ext);
        try{
          if(p.sequence) fs.mkdirSync(dest);
          else fs.copyFileSync(stage,dest,fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE);
        }catch(e){if(e.code==='EEXIST') continue; throw e;}
        if(p.sequence) fs.renameSync(stage,dest);
        return dest;
      }
      throw Error('Choose a new file name.');
    }finally{fs.rmSync(temp,{recursive:true,force:true});}
  }
  return {done:render(),cancel(){canceled=true;if(child) child.kill();}};
}
function after(action,dest){
  const sound=action==='Sound';
  return new Promise((resolve,reject)=>cp.execFile(sound?'/usr/bin/afplay':'/usr/bin/open',sound?['/System/Library/Sounds/Glass.aiff']:['-R',dest],err=>err?reject(err):resolve()));
}
module.exports={capabilities,launch,after,encodeArgs};
