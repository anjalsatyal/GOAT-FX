const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const {makeEnvironment} = require('./ae-mock.cjs');
function setup() {
  const e = makeEnvironment();
  for (const file of ['utils','keyframes']) vm.runInContext(fs.readFileSync('src/core/'+file+'.jsx','utf8'),e.context);
  const comp=e.project.activeItem; comp.duration=19; comp.time=2;
  const layer=comp.layers.addText('Zoom');
  return {e,comp,layer,scale:layer.property('ADBE Transform Group').property('ADBE Scale')};
}
test('zoom alternates from playhead and finishes a partial leg at comp end, preserving earlier keys',()=>{
  const {e,scale}=setup(); scale.setValueAtTime(0,[90,90,90]); scale.setValueAtTime(4,[50,50,50]);
  const types=[]; scale.setInterpolationTypeAtKey=(i,a,b)=>types.push([a,b]);
  assert.equal(e.context.zoomLoop(100,105,5),1);
  assert.deepEqual(scale.keys.map(k=>k.time),[0,2,7,12,17,19]);
  assert.deepEqual(scale.keys.map(k=>Array.from(k.value)),[90,100,105,100,105,103].map(n=>[n,n,n]));
  assert(types.every(t=>t[0]===1&&t[1]===1)); assert.equal(e.begins,e.ends);
});
test('zoom validates before editing and caps excessive key counts',()=>{
  for(const args of [[0,105,5],[100,Infinity,5],[100,105,0],[100,105,0.00001]]) {
    const {e,scale}=setup(); assert.equal(e.context.zoomLoop(...args),null); assert.equal(scale.numKeys,0); assert.equal(e.begins,e.ends);
  }
  const {e,comp,scale}=setup(); comp.time=comp.duration; assert.equal(e.context.zoomLoop(100,105,5),null); assert.equal(scale.numKeys,0);
});
test('zoom handles 2D and skips locked and expression-driven layers',()=>{
  const {e,comp,scale}=setup(); scale.value=[100,100];
  const locked=comp.layers.addText('Locked'); locked.locked=true;
  const expression=comp.layers.addText('Expression').property('ADBE Transform Group').property('ADBE Scale'); expression.expressionEnabled=true;
  assert.equal(e.context.zoomLoop(105,100,5),1); assert.equal(scale.keys[0].value.length,2); assert.equal(expression.numKeys,0);
  assert.match(e.alerts[0],/locked/i); assert.match(e.alerts[0],/expression-driven/);
});
test('zoom rejects missing composition and empty selection',()=>{
  const {e,layer}=setup(); layer.selected=false; assert.equal(e.context.zoomLoop(100,105,5),null);
  e.project.activeItem=null; assert.equal(e.context.zoomLoop(100,105,5),null);
});
