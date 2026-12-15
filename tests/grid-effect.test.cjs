const {test}=require('node:test'),assert=require('node:assert/strict');
const {host}=require('./motion-mock.cjs');
function setup(){
  const e=host(),{a,b,c}=e.shots();
  e.context.TrackMatteType={ALPHA:1};
  function prepare(layer){
    layer.setTrackMatte=(matte,type)=>{assert.equal(type,1);layer.matte=matte;layer.hasTrackMatte=true;};
    layer.removeTrackMatte=()=>{layer.matte=null;layer.hasTrackMatte=false;};
    return layer;
  }
  prepare(a);prepare(b);a.selected=false;
  const shape=c.layers.addShape;
  c.layers.addShape=()=>{const l=shape();l.setParentWithJump=p=>l.parent=p;return prepare(l);};
  const apply=opts=>e.call('gridEffectApply',{options:{frames:24,style:'Scatter',mode:'Show',density:4,softness:25,...opts}});
  return {a,b,c,e,apply,prepare};
}
function tiles(l){return l.matte.property('ADBE Root Vectors Group').children.map(g=>g.property(1).property(2).property('ADBE Vector Fill Opacity'));}
for(const mode of ['Show','Hide','Show + Hide'])test('Grid '+mode+' preserves source animation, duration and sound',()=>{
  const {b,apply}=setup(),prop=b.property('ADBE Transform Group').property('ADBE Opacity');
  prop.setValueAtTime(5,66);
  const r=apply({mode});
  assert.ok(r.ok,JSON.stringify(r));
  assert.equal(b.matte.parent,b);assert.equal(b.matte.enabled,false);
  assert.deepEqual([b.inPoint,b.outPoint,b.audioEnabled,prop.keyValue(1)],[4,9,true,66]);
  const list=tiles(b);assert.equal(list.length,28);
  for(const p of list){
    assert.equal(p.numKeys,mode==='Show + Hide'?4:2);
    assert.equal(p.keyValue(1),mode==='Hide'?100:0);
    assert.equal(p.keyValue(p.numKeys),mode==='Show'?100:0);
    assert.ok(p.keyTime(1)>=4&&p.keyTime(p.numKeys)<9);
  }
});
test('Grid uses local text and shape bounds with a playhead start',()=>{
  const {b,c,apply,prepare}=setup();b.selected=false;
  const label=prepare(c.layers.addText('Title')), shape=c.layers.addShape();
  label.threeDLayer=true;
  const r=apply({playhead:true,mode:'Hide',reverse:true,style:'Snake'});
  assert.ok(r.ok,JSON.stringify(r));
  assert.equal(label.matte.threeDLayer,true);
  assert.equal(tiles(label).at(-1).keyTime(1),4);
  assert.equal(tiles(shape).at(-1).keyTime(1),4);
});
test('Grid preserves prior mattes and rolls back partial edits',()=>{
  const {a,b,c,apply}=setup();
  b.hasTrackMatte=true;assert.equal(apply().ok,false);
  b.hasTrackMatte=false;a.selected=true;
  a.setTrackMatte=()=>{throw Error('Injected failure');};
  assert.equal(apply().ok,false);assert.equal(c.numLayers,2);assert.ok(!b.hasTrackMatte);
});
