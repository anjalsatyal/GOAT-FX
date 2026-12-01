const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('cep/frame-clock.js','utf8');
function environment(experimental,vsynced,timestampOffset){
 let time=0,id=1;const events=new Map();
 function add(fn,delay){const key=id++;events.set(key,{fn,at:time+delay});return key;}
 const window={EditSuiteBuild:{frameExperiment:experimental},requestAnimationFrame:fn=>add(()=>fn(time+(timestampOffset||0)),vsynced?((Math.floor(time/16.667)+1)*16.667-time):.1),cancelAnimationFrame:key=>events.delete(key)};
 vm.runInNewContext(source,{window,EditSuiteBuild:window.EditSuiteBuild,performance:{now:()=>time},setTimeout:(fn,delay)=>add(fn,delay),clearTimeout:key=>events.delete(key)});
 function advance(ms){const end=time+ms;let limit=20000;while(events.size){const [key,event]=Array.from(events).sort((a,b)=>a[1].at-b[1].at)[0];if(event.at>end)break;if(!--limit)throw Error('Unbounded frame loop');time=Math.max(time,event.at);events.delete(key);event.fn();}time=end;}
 return {api:window.EditSuiteFrames,advance,skip:ms=>time+=ms,events};
}
test('normal builds keep the native frame scheduler',()=>{const e=environment(false);let called=0;e.api.request(()=>called++);e.advance(1);assert.equal(called,1);assert.equal(e.api.mode,'native');});
test('uncapped CEP callbacks are paced with no burst or catch-up loop',()=>{
 const e=environment(true),frames=[];function loop(t){frames.push(t);e.api.request(loop);}e.api.request(loop);e.advance(1000);
 assert(frames.length>=50&&frames.length<=61,'Expected a bounded near-60Hz application clock');for(let i=1;i<frames.length;i++)assert(frames[i]-frames[i-1]>=16);
 const before=frames.length;e.skip(500);e.advance(1);assert(frames.length-before<=1,'A suspended panel must not replay missed frames');
});
test('batched consumers share timestamps and cancellation works inside a frame',()=>{
 const e=environment(true),frames=[];let second;e.api.request(t=>{frames.push(t);e.api.cancel(second);});second=e.api.request(()=>assert.fail('Canceled callback ran'));e.api.request(t=>frames.push(t));e.advance(1);assert.equal(frames.length,2);assert.equal(frames[0],frames[1]);assert.equal(e.events.size,0);
});

test('the paced clock does not halve an already-vsynced 60Hz renderer',()=>{const e=environment(true,true),frames=[];function loop(t){frames.push(t);e.api.request(loop);}e.api.request(loop);e.advance(1000);assert(frames.length>=58&&frames.length<=61,'Expected near-60 frames rather than 30; got '+frames.length);});

test('native timestamp offsets cannot change pacing or delivered preview time',()=>{const e=environment(true,false,1000000),frames=[];function loop(t){frames.push(t);e.api.request(loop);}e.api.request(loop);e.advance(1000);assert(frames.length>=50&&frames.length<=61);assert(frames.every(t=>t<1001));for(let i=1;i<frames.length;i++)assert(frames[i]-frames[i-1]>=16);});
