// Shared by the settings preview and the encoder.
(function () {
  'use strict';
  const formats = {
    h264: ['MP4 · H.264','mp4','libx264','yuv420p'],
    hevc: ['MP4 · H.265','mp4','libx265','yuv420p'],
    animation: ['MOV · Animation','mov','qtrle','rgb24','argb'],
    png: ['PNG sequence','png','png','rgb24','rgba'],
    tiff: ['TIFF sequence','tif','tiff','rgb24','rgba'],
    exr: ['EXR sequence','exr','exr','gbrpf32le','gbrapf32le'],
    jpeg: ['JPEG sequence','jpg','mjpeg','yuvj444p'],
    wav: ['WAV · PCM','wav','pcm_s24le'],
    aiff: ['AIFF · PCM','aiff','pcm_s24be'],
    mp3: ['MP3','mp3','libmp3lame']
  };
  ['422 Proxy','422 LT','422','422 HQ','4444','4444 XQ'].forEach((label,i)=>{
    formats['pro'+i]=['MOV · ProRes '+label,'mov','prores_ks',i<4?'yuv422p10le':'yuv444p10le',i>=4?'yuva444p10le':null,i];
  });
  // CEP's macOS picker can return file URLs. Never decode literal % in native paths.
  function folderPath(value){
    if(!value)return '';
    let folder=value;
    if(/^file:/i.test(value)){
      try{
        const url=new URL(value);
        if(url.host||url.search||url.hash||/%2f/i.test(url.pathname))throw Error();
        folder=decodeURIComponent(url.pathname);
      }catch(e){throw Error('Invalid folder URL. Choose the export folder again.');}
    }
    if(!folder.startsWith('/')||folder.includes('\0'))throw Error('Choose a local export folder.');
    return folder.replace(/\/+$/,'')||'/';
  }
  function plan(c,s) {
    const [label,ext,encoder,pixel,rgba,profile]=formats[s.codec];
    const movie=ext==='mov'||ext==='mp4', mp4=ext==='mp4', sequence=!!pixel&&!movie;
    const audio=!pixel || (movie && s.audio && c.audio);
    const [w,h]=s.size==='Same as comp'?[c.width,c.height]:s.size==='Custom'?[+s.width,+s.height]:s.size.split('×').map(Number);
    const [start,end]=s.range==='Work area'?[c.start,c.end]:s.range==='Custom'?[+s.start,+s.end]:[0,c.frames];
    const duration=(end-start)/c.fps;
    const rate=s.rate==='Same as comp'?c.fps:s.rate==='Custom'?+s.fps:+s.rate;
    const mbps=s.bitrate==='Custom'?+s.mbps:Math.max(1,Math.round(w*h*rate*({Auto:.16,Low:.07,Medium:.13,High:.25}[s.bitrate])/1e6));
    const warnings=[];
    function check(ok,msg){if(!ok) throw Error(msg);}
    check(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=c.frames&&end>start,'Choose an increasing frame range within 0–'+c.frames+'.');
    if(pixel){
      check([w,h].every(v=>Number.isInteger(v)&&v>=2&&v<=16384),'Use whole dimensions from 2 to 16384.');
      check(!mp4||(!(w%2)&&!(h%2)), 'MP4 needs even dimensions. Choose a custom size.');
      check(s.codec!=='hevc'||Math.min(w,h)>=16,'HEVC needs at least 16 pixels per side.');
      check(rate>=1&&rate<=120,'Choose 1–120 fps.');
      check(!mp4||(mbps>0&&mbps<=1000),'Choose a video bitrate up to 1000 Mbps.');
      check(!s.alpha||rgba,'Choose an alpha-compatible format.');
      const x=w/(c.width*c.par), y=h/c.height;
      if((s.scale==='Fit'?Math.min(x,y):Math.max(x,y))>1.00001) warnings.push('Upscaling may soften detail.');
      if(Math.abs(x-y)>.001) warnings.push({Fit:'Fit adds borders.',Fill:'Fill crops the edges.',Stretch:'Stretch changes proportions.'}[s.scale]);
      if(s.alpha&&c.background) warnings.push('“'+c.background+'” may cover the transparent background.');
    }
    check(pixel||c.audio,'This composition has no audio.');
    const name=s.pattern.replace(/\{(comp|size|codec|date)\}/g,(_,key)=>({comp:c.name.replace(/[/:]/g,'-'),size:pixel?w+'x'+h:'audio',codec:s.codec,date:new Date().toISOString().slice(0,10)})[key]).trim();
    check(name&&!/^[.]|[{}%/:\x00-\x1f]/.test(name),'Check the filename and tokens. Avoid / : % and leading dots.');
    const estimate=mp4?(duration*(mbps+(audio?s.kbps/1000:0))/8).toFixed(1):null;
    return {label,ext,encoder,pixel,rgba,profile,movie,mp4,sequence,audio,w,h,start,end,duration,rate,mbps,warnings,estimate,file:name+(sequence?'':'.'+ext)};
  }
  if(typeof window!=='undefined') window.GoatFXExportPlan={formats,plan,folderPath};
  if(typeof module!=='undefined' && module.exports) module.exports={formats,plan,folderPath};
}());
