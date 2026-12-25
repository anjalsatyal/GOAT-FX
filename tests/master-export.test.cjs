const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const {formats,plan,folderPath}=require('../cep/export-plan.js');
const {launch,capabilities}=require('../cep/master-export.cjs');
const c={name:'Sample',width:96,height:64,par:1,fps:24,frames:6,base:12,start:1,end:4,audio:true};
const s={size:'128×128',scale:'Fit',range:'Full comp',rate:'Same as comp',bitrate:'Auto',pattern:'{comp} {size}',codec:'h264',audio:true,hz:'48000',channels:'2',kbps:'192',template:'High Quality',alphaTemplate:'GOAT Straight',renderTemplate:'Best Settings'};
test('Export plan validates ranges, alpha, file names and dimensions',()=>{
  for(const invalid of [{alpha:true},{size:'101×101'},{pattern:'../bad'},{range:'Custom',start:2,end:2}]) assert.throws(()=>plan(c,{...s,...invalid}));
  const p=plan(c,{...s,range:'Work area'});
  assert.equal(p.duration,3/24);assert.equal(p.file,'Sample 128x128.mp4');assert.equal(p.warnings.length,2);
});
test('Export codecs and exclusive destinations with simulated AE render',{skip:!process.env.GOAT_EXPORT_SMOKE}, async()=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'goat export '));
  try{
    const renderer=path.join(folder,'render'), project=path.join(folder,'sample.mov');
    cp.execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=red@0.5:s=96x64:r=24,format=rgba','-f','lavfi','-i','sine=frequency=440','-t','0.25','-c:v','qtrle','-c:a','pcm_s16le',project]);
    fs.writeFileSync(renderer,'#!/bin/bash\n[[ "$6" == 12 && "$8" == 17 ]] || exit 1\ncp "$2" "${14}"\n',{mode:0o700});
    const available=capabilities();
    let pngSeen=false;
    for(const codec of [...Object.keys(formats),'h264','png']){
      const f=formats[codec];assert(available.includes(f[2]),codec);
      const opts={...s,codec,folder:require('node:url').pathToFileURL(folder+'/').href,alpha:!!f[4],matte:codec==='png'&&pngSeen?'Premultiplied':'Straight',depth:'16'};
      const p=plan(c,opts);
      const dest=await launch({...c,project,renderer},opts,()=>{}).done;
      const file=p.sequence?path.join(dest,'frame_000001.'+p.ext):dest;
      const streams=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file])).streams;
      assert.equal(streams.some(x=>x.codec_type==='audio'),p.audio,codec);
      if(f[3]){
        assert.equal(streams[0].width,128,codec);
        assert.equal(streams[0].height,128,codec);
        if(f[4]) assert.match(streams[0].pix_fmt,/^(yuva|gbrap|rgba|argb)/,codec);
        if(codec==='png'){
          const pixels=cp.execFileSync('ffmpeg',['-v','error','-i',file,'-f','rawvideo','-pix_fmt','rgba','-']);
          assert.equal(pixels[3],0,'transparent padding');
          const center=(64*128+64)*4;
          assert(Math.abs(pixels[center+3]-128)<4,'half-transparent alpha');
          assert(Math.abs(pixels[center]-(pngSeen?128:255))<5,opts.matte+' red');
          pngSeen=true;
        }
        if(p.sequence) assert.equal(fs.readdirSync(dest).length,6);
      }
    }
    assert(fs.existsSync(path.join(folder,'Sample 128x128_v02.mp4')));
    assert(!fs.readdirSync(folder).some(x=>x.startsWith('.goat')));
  }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('Source inspection is read-only and guards unsafe queue entries',()=>{
  const e=require('./motion-mock.cjs').host(), project=e.project, comp=project.activeItem;
  const inspect=()=>e.call('masterExportSource');
  assert.match(inspect().value.issue,/Save/);
  e.context.app.version='26.1';
  project.file={fsName:'/tmp/Project.aep'};project.dirty=false;
  comp.workAreaDuration=2;comp.workAreaStart=1;comp.displayStartFrame=100;
  const data=inspect().value;
  assert.equal(data.issue,'');assert.equal(data.start,30);assert.equal(data.end,90);assert.equal(data.base,100);
  assert.match(data.renderer,/2026\/aerender/);
  project.renderQueue={numItems:1,item:()=>({comp,numOutputModules:2})};
  assert.match(inspect().value.issue,/multiple queued/);
  project.activeItem=null;
  assert.equal(inspect().ok,false);assert.equal(e.begins,0);
});

test('CEP external drive URLs and saved native folders are normalized once',()=>{
  const native="/Volumes/Editor's T7/Client Work/हिमाल #1/100%20";
  const url=require('node:url').pathToFileURL(native+'/').href;
  assert.equal(folderPath(url),native);
  assert.equal(folderPath(native),native);
  assert.equal(folderPath(''),'');
  assert.throws(()=>folderPath('file://otherhost/path'));
});
