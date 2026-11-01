const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context=vm.createContext({JSON,ScriptUI:{newFont:(name,style,size)=>({name,style,size})},colorToRGB:n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]});
vm.runInContext(fs.readFileSync('src/core/textCatalog.jsx','utf8')+fs.readFileSync('src/ui/preview.jsx','utf8'),context);
function options(p){return Object.assign(context.tasDefaults(),p.defaults,{preset:p.id});}
function render(o,p,text='BOKACHODA'){
 const calls=[],g={font:{size:24},BrushType:{SOLID_COLOR:0},PenType:{SOLID_COLOR:0},newPath(){},rectPath(){},fillPath(){},newBrush:(_,c)=>c,newPen:(_,c)=>c,measureString:(t,f)=>({width:t.length*f.size*.7}),drawString(){},drawGlyph:(ch,color,x,y,font,style)=>calls.push({ch,color,x,y,font,style})};
 context.bcPaintPreview({graphics:g,size:{width:260,height:120}},o,p,text,.8);return calls;
}
function visible(calls){return calls.filter(c=>c.color.slice(0,3).some(v=>v>1e-6));}
for(const p of context.tasCatalog())test('preview timing and finite geometry: '+p.id,()=>{
 for(const phase of p.id==='marquee'?['Loop']:['Entrance','Exit','Entrance + Exit'].concat(p.tags.includes('Loop')?['Loop']:[])) {
  const o=Object.assign(options(p),{phase,continuous:false});
  for(const time of [0,.25,.5,.75,1])for(const c of render(o,time)) {
   for(const n of [c.x,c.y,c.font.size,c.style.rotation,c.style.scaleX,c.style.scaleY,c.style.blur,c.style.glow,...c.color])assert(Number.isFinite(n),p.id+' nonfinite drawing');
  }
  if(phase!=='Loop') {
   assert.equal(visible(render(o,phase==='Exit'?1:0)).length,0,p.id+' hidden endpoint');
   assert(visible(render(o,phase==='Entrance + Exit'?.5:phase==='Exit'?0:1)).length>0,p.id+' visible endpoint');
  } else {assert(visible(render(o,0)).length>0,p.id+' loop faded out at the start');}
 }
});
test('typewriter preview types in order, reverses correctly and keeps spaces',()=>{
 const o=options(context.tasFindPreset('typewriter'));o.easing='Linear';
 const forward=visible(render(o,.5,'AB CD'));assert(forward.length>0&&forward.length<5);assert.equal(forward[0].ch,'A');
 o.direction='Reverse';const reverse=visible(render(o,.5,'AB CD'));assert.equal(reverse.at(-1).ch,'D');
});
test('bounce preview overshoots and non-continuous wiggle settles',()=>{
 const o=options(context.tasFindPreset('bounce')),rest=render(o,1)[0].font.size;
 assert(Array.from({length:101},(_,i)=>render(o,i/100)[0].font.size).some(size=>size>rest*1.01));
 const wiggle=options(context.tasFindPreset('wiggle'));wiggle.continuous=false;
 const a=render(wiggle,1),plain=render(Object.assign({},wiggle,{distance:0,angle:0}),1);
 assert.deepEqual(a.map(c=>[c.x,c.y]),plain.map(c=>[c.x,c.y]));
});

test('word focus sketch keeps individual word timing even with zero stagger',()=>{
 const o=Object.assign(options(context.tasFindPreset('wordFocus')),{duration:2,stagger:0});
 const frame=render(o,.5,'ONE TWO THREE FOUR');
 const first=frame.slice(0,3),last=frame.slice(-4);
 assert(first.every(c=>c.color.slice(0,3).some(v=>v>0)),'first word should be visible');
 assert(last.every(c=>c.color.slice(0,3).every(v=>v===0)),'last word should still be hidden');
 assert(first.every(c=>c.style.blur===0),'first word should be sharp');
 assert(last.every(c=>c.style.blur>0),'last word should still be blurred');
});

test('letter focus sketch resolves letters inside the same word separately',()=>{
 const o=Object.assign(options(context.tasFindPreset('letterFocus')),{duration:2,stagger:0});
 const frame=render(o,.5,'BOKA');
 assert(frame[0].color.slice(0,3).some(v=>v>0));assert.equal(frame[0].style.blur,0);
 assert(frame[3].color.slice(0,3).every(v=>v===0));assert(frame[3].style.blur>0);
});

test('joined BokaChoda word previews animate two groups without changing spacing at rest',()=>{
 for(const id of ['wordCurrent','wordFocus']) {
  const base=Object.assign(options(context.tasFindPreset(id)),{duration:2,stagger:0});
  const joined=Object.assign({},base,{previewWordBreak:4});
  const frame=render(joined,.5,'BokaChoda');
  assert.equal(frame.map(g=>g.ch).join(''),'BokaChoda');
  assert.deepEqual(frame.slice(0,4).map(g=>g.color),Array(4).fill(frame[0].color));
  assert.deepEqual(frame.slice(4).map(g=>g.color),Array(5).fill(frame[4].color));
  assert.notDeepEqual(frame[0].color,frame[4].color,id+' must stagger Boka and Choda');
  const resting=g=>[g.ch,g.x,g.y,g.font.size,g.color];
  assert.deepEqual(render(joined,1,'BokaChoda').map(resting),render(base,1,'BokaChoda').map(resting),id+' introduced a visible gap');
 }
});
