const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),os=require('node:os');
const api=require('../cep/youtube-process.cjs');
test('YouTube validation accepts supported hosts and rejects option injection and lookalikes',()=>{
 for(const url of ['https://youtube.com/watch?v=a&list=b','https://youtu.be/a','https://music.youtube.com/watch?v=a','https://www.youtube.com/shorts/a'])assert.equal(api.validateUrl(url),url);
 for(const url of ['--exec=bad','https://youtube.com.evil.test/a','file:///tmp/a','https://youtube.com@evil.test','https://evil.test','https://youtube.com:99/a'])assert.throws(()=>api.validateUrl(url));
});
test('format selectors preserve requested mode and expose all source qualities',()=>{
 assert.equal(api.formatArgs('merged','best')[1],'bv*+ba/b');assert.equal(api.formatArgs('merged','1080')[1],'bv*[height<=1080]+ba/b[height<=1080]');assert.equal(api.formatArgs('video','720')[1],'bv[height<=720]');assert(api.formatArgs('audio','best').includes('mp3'));assert.equal(api.formatArgs('audio','128').at(-1),'128K');assert.throws(()=>api.formatArgs('video','720;echo'));
 const formats=[144,720,1080,1440,2160].map(height=>({height,fps:60,ext:'webm',vcodec:'vp9',acodec:'none'}));formats.push({abr:128,vcodec:'none',acodec:'opus',ext:'webm'});
 assert.equal(api.qualities({formats},'video').length,5);assert.equal(api.qualities({formats},'audio')[0].value,'128');
});
function host(){const e=require('./organizer-mock.cjs').organizerEnvironment();e.project.file={fsName:'/project/日本語.aep',parent:{fsName:'/project'}};e.context.File=function(p){this.fsName=p;this.name=p.split('/').pop();this.exists=true;};e.context.ImportOptions=function(f){this.file=f;};e.project.importFile=o=>e.footage(o.file.name);e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);e.call=(command,args={})=>JSON.parse(e.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));return e;}
test('host rejects unsaved and switched projects; imports audio/video at nonzero playhead and reuses bin',()=>{
 const e=host(),comp=e.project.activeItem;comp.time=4.25;
 for(const ext of ['mp4','mp3']){const r=e.call('youtubeImport',{path:'/project/BokaChoda/日本語 "quote".'+ext,projectPath:e.project.file.fsName});assert(r.ok,JSON.stringify(r));assert.equal(comp.layer(1).startTime,4.25);assert.equal(comp.layer(1).selected,true);}
 assert.equal(e.items.filter(i=>i.name==='BokaChoda').length,1);assert.equal(e.begins,e.ends);
 assert.equal(e.call('youtubeImport',{path:'/tmp/a.mp4',projectPath:'/other.aep'}).ok,false);
 e.project.activeItem=null;assert.match(e.call('youtubeImport',{path:'/project/a.mp3',projectPath:e.project.file.fsName}).value.message,/No active composition/);
 e.project.file=null;assert.equal(e.call('youtubeContext').ok,false);
});
test('real spawned fixture verifies args, split progress, suffix collision and cancellation',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'boka-youtube-'));fs.mkdirSync(path.join(root,'bin'));
 const executable=process.execPath;
 const script=`#!${executable}
const fs=require('fs'),path=require('path'),a=process.argv.slice(2);
if(a.includes('--version')||a.includes('-version')){console.log('test');process.exit(0);}
if(a.includes('-J')){console.log(JSON.stringify({title:'Fixture',formats:[]}));process.exit(0);}
if(a.at(-1).includes('cancel')){setInterval(()=>{},1000);return;}
if(!a.includes('--no-playlist')||!a.includes('--no-overwrites'))process.exit(2);
const folder=a[a.indexOf('-P')+1],file=path.join(folder,'safe [id].mp4');fs.writeFileSync(file,'media');
process.stderr.write('BOKA_PRO');setTimeout(()=>{console.error('GRESS: 42.0%');console.log('BOKA_FILE:'+JSON.stringify(file));},20);
`;
 for(const name of ['yt-dlp','ffmpeg'])fs.writeFileSync(path.join(root,'bin',name),script,{mode:0o755});
 const progress=[],service=api.create(root,n=>progress.push(n));
 try{await service.detect();assert.equal((await service.info('https://youtu.be/id')).title,'Fixture');const first=await service.download('https://youtu.be/id','merged','1080',root);const second=await service.download('https://youtu.be/id','video','720',root);assert.notEqual(first,second);assert.match(second,/\(1\)/);assert.equal(fs.readFileSync(first,'utf8'),'media');assert(progress.includes(42));const pending=service.download('https://youtu.be/cancel','merged','best',root);setTimeout(()=>service.cancel(),150);await assert.rejects(pending,/Canceled/);}finally{fs.rmSync(root,{recursive:true,force:true});}
});
