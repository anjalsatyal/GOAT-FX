const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function adapter(preset='wordFocus',phase='Entrance'){
 let now=0;const calls=[];
 const ctx={setTransform(){},createLinearGradient(){return {addColorStop(){}};}};
 const canvas={dataset:{id:preset},getBoundingClientRect:()=>({width:260,height:120,top:0,bottom:120}),getContext:()=>ctx,closest:()=>null};
 const document={hidden:false,querySelectorAll:()=>[canvas],addEventListener(){}};
 const window={bcPreviewAdvance(){},devicePixelRatio:1,innerHeight:800,addEventListener(){}};
 const scope={window,document,performance:{now:()=>now},requestAnimationFrame:()=>1,cancelAnimationFrame(){},bcPaintPreview:(canvas,o,p)=>calls.push({o,p,pen:canvas.graphics.newPen(0,[1,1,1,1])})};
 vm.runInNewContext(fs.readFileSync('cep/preview.js','utf8'),scope);
 const options={preset,phase,duration:.8};
 window.EditSuitePreview.bind(()=>({options,main:canvas,sample:'Hello world',scrub:null,progress:1,cardOptions:()=>({...options})}));
 return {api:window.EditSuitePreview,calls,options,time:t=>{now=t;}};
}
test('preview timeline enters, holds, exits and crosses the loop boundary while hidden',()=>{
 const {api}=adapter();
 for(const d of [.05,.8,2.4,60]) {
  const edge=d*1000,total=edge*2+850;
  assert.equal(api.cycleProgress(0,d),0);
  assert.equal(api.cycleProgress(edge/2,d),.25);
  assert.equal(api.cycleProgress(edge,d),.5);
  assert.equal(api.cycleProgress(edge+325,d),.5);
  assert.equal(api.cycleProgress(edge+650+edge/2,d),.75);
  assert.equal(api.cycleProgress(edge*2+650,d),1);
  assert.equal(api.cycleProgress(total-.001,d),1);
  assert.equal(api.cycleProgress(total,d),0);
 }
});
test('gallery and playing studio use both edges without changing application options',()=>{
 const e=adapter();e.api.play();
 assert(e.calls.every(c=>c.o.phase==='Entrance + Exit'));
 assert.equal(e.options.phase,'Entrance');
 e.api.pause();e.time(1200);e.api.refresh();assert(e.calls.every(c=>c.o.phase==='Entrance + Exit'));
});
test('continuous marquee motion fades out before its cycle resets',()=>{
 const e=adapter('marquee','Loop');e.api.play();
 assert.equal(e.calls[0].o.phase,'Loop');assert.equal(e.calls[0].o.previewOpacity,0);
 assert.match(e.calls[0].pen,/,0\)$/);
 e.api.pause();e.time(800);e.api.play();assert.equal(e.calls.at(-2).o.previewOpacity,0);
 assert.equal(e.options.phase,'Loop');assert.equal(e.options.previewOpacity,undefined);
});
