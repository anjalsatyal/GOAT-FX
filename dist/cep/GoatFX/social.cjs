const fs=require('fs'),path=require('path'),cp=require('child_process');
function run(bin,args,progress){
  return new Promise((resolve,reject)=>{
    const job=cp.spawn(bin,args,{stdio:['ignore','pipe','pipe']});
    let tail='';
    function read(data){
      tail=(tail+data).slice(-1200);
      const frames=[...String(data).matchAll(/(?:\((\d+)\):|frame=\s*(\d+))/g)];
      if(frames.length){const m=frames.pop();progress(Number(m[1]||m[2]));}
    }
    job.stdout.on('data',read);job.stderr.on('data',read);
    job.on('error',reject);
    job.on('close',code=>code?reject(Error(tail||'Render failed')):resolve());
  });
}
function presets(){
  const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'social.json'),'utf8'));
  if(!rows.length||rows.some(r=>!r.name||!Array.isArray(r.margins)||r.margins.length!==4||
    r.margins.some(n=>!Number.isFinite(n)||n<0||n>=100)))throw Error('Check social.json margins.');
  return rows;
}
async function render(c,p,folder,name,mode,ask,report){
  const bin=['/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg'].find(x=>fs.existsSync(x));
  if(!bin)throw Error('FFmpeg is required for MP4 export.');
  name=name.trim().replace(/\.mp4$/i,'');
  if(!folder||!path.isAbsolute(folder)||!name||/[/:\0]/.test(name))throw Error('Choose a folder and a filename.');
  const dest=path.join(folder,name+'.mp4');
  const temp=fs.mkdtempSync(path.join(folder,'.goat-social-'));
  const mov=path.join(temp,'render.mov'),mp4=path.join(temp,'encoded.mp4');
  const progress=stage=>frame=>report(stage+' · '+Math.min(99,Math.round(100*frame/(c.duration*c.fps)))+'%');
  try{
    report('Rendering saved comp…');
    await run(c.renderer,['-project',c.project,'-comp',c.name,'-RStemplate','Best Settings','-OMtemplate','High Quality','-output',mov],progress('Rendering'));
    const widthFirst=(c.ratio>=9/16)===(mode==='Fit');
    const scale=widthFirst?'1080:'+Math.max(2,2*Math.round(540/c.ratio)):Math.max(2,2*Math.round(960*c.ratio))+':1920';
    const filter='scale='+scale+',setsar=1,'+(mode==='Fit'?'pad=1080:1920:(ow-iw)/2:(oh-ih)/2':'crop=1080:1920');
    report('Encoding MP4…');
    await run(bin,['-nostdin','-n','-loglevel','error','-progress','pipe:1','-i',mov,'-map','0:v:0','-map',c.audio?'0:a:0':'0:a:0?',
      '-vf',filter,'-c:v','libx264','-b:v',(c.fps>=48&&p.highMbps||p.mbps||10)+'M','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','2','-b:a','192k','-movflags','+faststart',mp4],progress('Encoding'));
    try{fs.copyFileSync(mp4,dest,fs.constants.COPYFILE_EXCL);}
    catch(e){
      if(e.code!=='EEXIST')throw e;
      if(!ask('Replace existing file?\n'+dest))throw Error('Canceled. Existing file preserved.');
      fs.renameSync(mp4,dest);
    }
    return dest;
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
module.exports={presets,render};
