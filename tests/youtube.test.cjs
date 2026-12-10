const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),os=require('node:os');
const api=require('../cep/youtube-process.cjs');
test('YouTube validation accepts supported hosts and rejects option injection and lookalikes',()=>{
 for(const url of ['https://youtube.com/watch?v=a&list=b','https://youtu.be/a','https://music.youtube.com/watch?v=a','https://www.youtube.com/shorts/a'])assert.equal(api.validateUrl(url),url);
 for(const url of ['--exec=bad','https://youtube.com.evil.test/a','file:///tmp/a','https://youtube.com@evil.test','https://evil.test','https://youtube.com:99/a'])assert.throws(()=>api.validateUrl(url));
});
test('format selectors preserve requested mode and expose all source qualities',()=>{
 assert.equal(api.formatArgs('merged','best')[1],'bv*+ba/b');assert.equal(api.formatArgs('merged','1080')[1],'bv*[height<=1080]+ba/b[height<=1080]');assert.equal(api.formatArgs('video','720')[1],'bv[height<=720]/b[height<=720]');assert(api.formatArgs('audio','best').includes('mp3'));assert.equal(api.formatArgs('audio','128').at(-1),'128K');assert.throws(()=>api.formatArgs('video','720;echo'));
 const formats=[144,720,1080,1440,2160].map(height=>({height,fps:60,ext:'webm',vcodec:'vp9',acodec:'none'}));formats.push({abr:128,vcodec:'none',acodec:'opus',ext:'webm'});
 assert.equal(api.qualities({formats},'video').length,5);assert.equal(api.qualities({formats},'audio')[0].value,'128');
});
function host(){const e=require('./organizer-mock.cjs').organizerEnvironment();e.project.file={fsName:'/project/日本語.aep',parent:{fsName:'/project'}};e.context.File=function(p){this.fsName=p;this.name=p.split('/').pop();this.exists=true;};e.context.ImportOptions=function(f){this.file=f;};e.project.importFile=o=>e.footage(o.file.name);e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);e.call=(command,args={})=>JSON.parse(e.context.$.global.GoatFXCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));return e;}
test('host rejects unsaved and switched projects; imports audio/video at nonzero playhead and reuses bin',()=>{
 const e=host(),comp=e.project.activeItem;comp.time=4.25;
 for(const ext of ['mp4','mp3']){const r=e.call('youtubeImport',{path:'/project/GOAT FX/日本語 "quote".'+ext,projectPath:e.project.file.fsName});assert(r.ok,JSON.stringify(r));assert.equal(comp.layer(1).startTime,4.25);assert.equal(comp.layer(1).selected,true);}
 assert.equal(e.items.filter(i=>i.name==='GOAT FX').length,1);assert.equal(e.begins,e.ends);
 assert.equal(e.call('youtubeImport',{path:'/tmp/a.mp4',projectPath:'/other.aep'}).ok,false);
 e.project.activeItem=null;assert.match(e.call('youtubeImport',{path:'/project/a.mp3',projectPath:e.project.file.fsName}).value.message,/No active composition/);
 e.project.file=null;assert.equal(e.call('youtubeContext').ok,false);
});
test('real spawned fixture verifies args, split progress, suffix collision and cancellation',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'goat-fx-youtube-'));fs.mkdirSync(path.join(root,'bin'));
 const executable=process.execPath;
 const script=`#!${executable}
const fs=require('fs'),path=require('path'),a=process.argv.slice(2);
fs.appendFileSync(path.join(__dirname,'..','calls.jsonl'),JSON.stringify(a)+'\\n');
if(a.includes('--version')||a.includes('-version')){console.log('test');process.exit(0);}
if(a.includes('-progress')&&!a.includes('--no-simulate')){if(a.includes('-c:v')&&(a[a.indexOf('-c:v')+1]!=='libx264'||!a.includes('yuv420p')))process.exit(3);fs.copyFileSync(a[a.indexOf('-i')+1],a.at(-1));console.log('out_time=00:00:01.00');process.exit(0);}
if(a.includes('-J')){console.log(JSON.stringify({title:'Fixture',formats:[]}));process.exit(0);}
if(a.at(-1).includes('cancel')){setInterval(()=>{},1000);return;}
if(!a.includes('--no-playlist')||!a.includes('--no-overwrites'))process.exit(2);
const folder=a[a.indexOf('-P')+1],file=path.join(folder,'safe [id].mp4');fs.writeFileSync(file,'media');
process.stderr.write('GOAT_FX_PRO');setTimeout(()=>{console.error('GRESS: 42.0%');console.log('GOAT_FX_FILE:'+JSON.stringify(file));},20);
`;
 for(const name of ['yt-dlp','ffmpeg'])fs.writeFileSync(path.join(root,'bin',name),script,{mode:0o755});
 const progress=[],service=api.create(root,n=>progress.push(n));
 try{await service.detect();assert.equal((await service.info('https://www.instagram.com/p/DfpD3plhZcw/')).title,'Fixture');const first=await service.download('https://youtu.be/id','merged','1080',root);const second=await service.download('https://youtu.be/id','video','720',root);assert.notEqual(first,second);assert.match(second,/\(1\)/);assert.equal(fs.readFileSync(first,'utf8'),'media');assert(progress.includes(42));
const clipped=await service.download('https://www.instagram.com/p/DfpD3plhZcw/','merged','1080',root,{start:2.5,end:8,duration:20});assert.match(clipped,/clip 2.5-8s/);
const audio=await service.download('https://youtu.be/id','audio','128',root,{start:0,end:5,duration:null});assert.match(audio,/clip 0-5s\]\.mp3$/);
const calls=fs.readFileSync(path.join(root,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse),downloads=calls.filter(a=>a.includes('--no-simulate'));
assert(downloads.every(a=>!a.includes('--download-sections')));assert(!downloads[3].includes('-x'));
const conversions=calls.filter(a=>a.includes('-progress')&&!a.includes('--no-simulate'));
assert(!conversions[0].includes('-ss'));assert(!conversions[1].includes('-ss'));
assert.deepEqual(conversions[2].slice(conversions[2].indexOf('-ss'),conversions[2].indexOf('-ss')+2),['-ss','2.500000']);assert.equal(conversions[2][conversions[2].indexOf('-t')+1],'5.500000');
assert.equal(conversions[3][conversions[3].indexOf('-t')+1],'5.000000');assert.equal(conversions[3][conversions[3].indexOf('-b:a')+1],'128k');
const before=calls.length;await assert.rejects(service.download('https://youtu.be/id','merged','best',root,{start:10,end:5,duration:20}),/end must be after/);assert.equal(fs.readFileSync(path.join(root,'calls.jsonl'),'utf8').trim().split('\n').length,before);
const pending=service.download('https://youtu.be/cancel','merged','best',root);setTimeout(()=>service.cancel(),150);await assert.rejects(pending,/Canceled/);}finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('fit respects landscape, portrait, square, 4K and non-square pixels without changing comp timing',()=>{
 for(const [width,height,par] of [[1920,1080,1],[1080,1920,1],[1080,1080,1],[3840,2160,1],[720,576,1.4587]]) {
  const e=host(),comp=e.project.activeItem;comp.width=width;comp.height=height;comp.pixelAspect=par;comp.time=3.75;
  const duration=comp.duration,workStart=comp.workAreaStart,workDuration=comp.workAreaDuration;
  e.project.importFile=o=>e.footage(o.file.name,{width:2560,height:1440,pixelAspect:1,hasVideo:true});
  const r=e.call('youtubeImport',{path:'/project/video.mp4',projectPath:e.project.file.fsName});assert(r.ok,JSON.stringify(r));
  const layer=comp.layer(1),transform=layer.property('ADBE Transform Group'),scale=transform.property('ADBE Scale').value;
  assert.equal(scale[0],100*Math.min(width*par/2560,height/1440));assert.equal(scale[0],scale[1]);
  assert.deepEqual(Array.from(transform.property('ADBE Position').value).slice(0,2),[width/2,height/2]);
  assert.equal(layer.startTime,3.75);assert.equal(comp.duration,duration);assert.equal(comp.workAreaStart,workStart);assert.equal(comp.workAreaDuration,workDuration);
 }
});
test('audio import skips visual fitting',()=>{
 const e=host();e.project.importFile=o=>e.footage(o.file.name,{hasVideo:false,width:0,height:0});
 assert(e.call('youtubeImport',{path:'/project/audio.mp3',projectPath:e.project.file.fsName}).ok);
 assert.equal(e.project.activeItem.layer(1).property('ADBE Transform Group').property('ADBE Scale').value[0],100);
});

test('Instagram video posts/Reels and TikTok video/share links are accepted without allowing arbitrary hosts or profiles',()=>{
 for(const url of ['https://www.instagram.com/p/DfpD3plhZcw/','https://instagram.com/p/ABC_123?igsh=abc','https://www.instagram.com/reel/ABC_123/?igsh=abc','https://instagram.com/reels/ABC-123/','https://www.instagram.com/share/reel/ABC123/','https://www.tiktok.com/@creator/video/1234567890','https://vm.tiktok.com/ZMabc/','https://vt.tiktok.com/ZSabc/','https://www.tiktok.com/t/ZT123/'])assert.equal(api.validateUrl(url),url);
 for(const url of ['https://instagram.com/p/','https://instagram.com/p/abc/extra','https://instagram.com.evil.test/p/abc/','https://instagram.com.evil.test/reel/abc/','https://www.instagram.com/creator/','https://www.instagram.com/stories/user/123/','https://tiktok.com/@creator','https://tiktok.com.evil.test/@a/video/123','https://vm.tiktok.com/','https://www.tiktok.com@evil.test/@a/video/123','https://instagram.com/reel/abc/extra'])assert.throws(()=>api.validateUrl(url));
});
test('combined social-video formats expose audio bitrate and support video-only fallback',()=>{
 assert.equal(api.qualities({formats:[{height:1920,abr:128,ext:'mp4',vcodec:'h264',acodec:'aac'}]},'audio')[0].value,'128');
 assert.equal(api.formatArgs('video','best')[1],'bv/b');assert(api.compatibleVideoArgs('in.mp4','out.mp4','video').includes('-an'));
});

test('trim times accept seconds and timestamps, and reject invalid or out-of-range selections',()=>{
 for(const [value,expected] of [['0',0],['12.5',12.5],['1:02.25',62.25],['01:02:03.5',3723.5]])assert.equal(api.parseTime(value),expected);
 for(const value of ['', '-1', '1:60', '1:60:00', '1:2:3:4', 'NaN', 'Infinity', '1;echo', '1.2:03'])assert.throws(()=>api.parseTime(value));
 assert.deepEqual(api.validateTrim({start:10.25,end:25,duration:null}),{start:10.25,end:25,duration:null});
 for(const trim of [{start:0,end:1},{start:-1,end:2,duration:20},{start:2,end:2,duration:20},{start:5,end:3,duration:20},{start:0,end:21,duration:20},{start:0,end:Infinity,duration:20},{start:'0',end:2,duration:20}])assert.throws(()=>api.validateTrim(trim));
});
