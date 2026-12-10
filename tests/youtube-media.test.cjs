const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const run=promisify(execFile),{compatibleVideoArgs,create}=require('../cep/youtube-process.cjs');
const ffmpeg=process.env.GOAT_FX_FFMPEG||'/opt/homebrew/bin/ffmpeg',ffprobe=process.env.GOAT_FX_FFPROBE||'/opt/homebrew/bin/ffprobe';
test('real FFmpeg converts VP9/Opus to H.264/AAC and strips audio for video-only',{skip:!fs.existsSync(ffmpeg)||!fs.existsSync(ffprobe)},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'goat-fx-media-'));
 try {
  const input=path.join(dir,'日本語 source.webm');
  await run(ffmpeg,['-hide_banner','-nostdin','-f','lavfi','-i','testsrc2=size=320x180:rate=24','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','0.5','-c:v','libvpx-vp9','-c:a','libopus',input]);
  for(const mode of ['merged','video']){
   const output=path.join(dir,mode+'.mp4');await run(ffmpeg,compatibleVideoArgs(input,output,mode));
   const {stdout}=await run(ffprobe,['-v','error','-show_streams','-of','json',output]);const streams=JSON.parse(stdout).streams;
   const video=streams.find(s=>s.codec_type==='video');assert.equal(video.codec_name,'h264');assert.equal(video.pix_fmt,'yuv420p');assert.equal(video.width,320);assert.equal(video.height,180);
   const audio=streams.find(s=>s.codec_type==='audio');if(mode==='merged')assert.equal(audio.codec_name,'aac');else assert.equal(audio,undefined);
  }
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('downloaded media is cut at the requested start and duration in all three modes',{skip:!fs.existsSync(ffmpeg)||!fs.existsSync(ffprobe)},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'goat-fx-trim-'));
 try {
  const bin=path.join(dir,'bin'),source=path.join(dir,'source.mp4');
  fs.mkdirSync(bin);fs.symlinkSync(ffmpeg,path.join(bin,'ffmpeg'));
  await run(ffmpeg,['-hide_banner','-nostdin','-f','lavfi','-i','color=red:size=32x32:rate=24:duration=1',
   '-f','lavfi','-i','color=blue:size=32x32:rate=24:duration=2','-f','lavfi','-i','sine=frequency=440:duration=3',
   '-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0[video]','-map','[video]','-map','2:a','-c:v','libx264','-g','120','-c:a','aac',source]);
  const downloader=[
   '#!'+process.execPath,
   'const fs=require("node:fs"),path=require("node:path"),args=process.argv.slice(2);',
   'if(args.includes("--version")){console.log("fixture");process.exit(0);}',
   'const file=path.join(args[args.indexOf("-P")+1],"source [id].mp4");',
   'fs.copyFileSync('+JSON.stringify(source)+',file);',
   'console.log("GOAT_FX_FILE:"+JSON.stringify(file));'
  ].join('\n');
  fs.writeFileSync(path.join(bin,'yt-dlp'),downloader,{mode:0o755});
  const service=create(dir,()=>{}),url='https://youtu.be/id';
  await service.detect();
  for(const mode of ['merged','video','audio']){
   const file=await service.download(url,mode,'best',dir,{start:1.25,end:2.5,duration:null});
   const {stdout}=await run(ffprobe,['-v','error','-show_streams','-show_format','-of','json',file]);
   const media=JSON.parse(stdout);
   assert(Math.abs(Number(media.format.duration)-1.25)<0.06,mode+' duration '+media.format.duration);
   assert.deepEqual(media.streams.map(stream=>stream.codec_name),{merged:['h264','aac'],video:['h264'],audio:['mp3']}[mode]);
   if(mode!=='audio'){
    const {stdout:pixel}=await run(ffmpeg,['-v','error','-i',file,'-frames:v','1','-vf','scale=1:1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:'buffer'});
    assert(pixel[2]>200&&pixel[0]<50,'The trimmed file starts on the blue segment');
   }
  }
  await assert.rejects(service.download(url,'video','best',dir,{start:4,end:5,duration:null}),/No media in the selected range/);
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
