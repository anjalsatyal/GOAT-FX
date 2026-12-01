const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const run=promisify(execFile),{compatibleVideoArgs}=require('../cep/youtube-process.cjs');
const ffmpeg=process.env.EDIT_SUITE_FFMPEG||'/opt/homebrew/bin/ffmpeg',ffprobe=process.env.EDIT_SUITE_FFPROBE||'/opt/homebrew/bin/ffprobe';
test('real FFmpeg converts VP9/Opus to H.264/AAC and strips audio for video-only',{skip:!fs.existsSync(ffmpeg)||!fs.existsSync(ffprobe)},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'edit-suite-media-'));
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
