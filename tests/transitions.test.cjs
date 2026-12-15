const test = require('node:test'), assert = require('node:assert/strict');
const {host} = require('./motion-mock.cjs');
const transform = (l,name) => l.property('ADBE Transform Group').property('ADBE '+name);
const fx = l => l.property('ADBE Effect Parade');
function setup() {
  const e = host();
  return {...e.shots(), e, apply:(id,frames=12)=>e.call('transitionApply',{options:{id,frames}})};
}
for(const id of ['dissolve','push','dip','blur','zoom']) {
  test(id+' creates native keys in one undo group',()=>{
    const {a,b,c,e,apply}=setup();
    if(id==='push'||id==='dissolve') a.outPoint=4.8;
    const trims=[a.outPoint,b.inPoint];
    const result=apply(id);
    assert(result.ok,JSON.stringify(result));
    assert.equal(e.begins,1);assert.equal(e.ends,1);
    assert.deepEqual([a.outPoint,b.inPoint],trims);
    assert.equal(c.numLayers,2);
    if(id==='dissolve'){
      assert.deepEqual(transform(b,'Opacity').keys.map(k=>k.value),[0,100]);
      assert.equal(transform(a,'Opacity').numKeys,0);
    }else if(id==='push'){
      for(const l of [a,b]){
        const keys=transform(l,'Position').keys;
        assert.equal(keys[0].value[0]-keys[1].value[0],c.width);
        assert(Math.abs(keys[0].time-4.2)<1e-6);
      }
    }else{
      const prop=l=>id==='zoom'?transform(l,'Scale'):fx(l).property(1).property(id==='dip'?3:1);
      const peak=id==='zoom'?135:id==='dip'?100:45;
      for(const [l,i] of [[a,1],[b,0]]){
        const key=prop(l).keys[i];assert.equal(key.time,4);
        assert.equal(id==='zoom'?key.value[0]:key.value,peak);
      }
    }
    assert.equal(apply(id).ok,false);
  });
}
test('invalid timing, selections and options fail before editing',()=>{
  for(const change of [s=>s.a.locked=true,s=>s.b.selected=false,s=>s.b.inPoint+=1,s=>s.a.inPoint=3.99,s=>s.b.threeDLayer=true,s=>s.b.parent=s.a,s=>s.b.enabled=false]){
    const s=setup();change(s);assert.equal(s.apply('blur').ok,false);assert.equal(fx(s.a).numProperties,0);
  }
  const {apply}=setup();
  for(const frames of [3,121,4.5,null,'12'])assert.equal(apply('zoom',frames).ok,false);
  for(const id of ['unknown','push','dissolve'])assert.equal(apply(id).ok,false);
});
test('second-layer conflicts and write failures leave first shot intact',()=>{
  for(const kind of ['keys','expression','failure']){
    const {a,b,apply}=setup(), prop=transform(b,'Scale');
    if(kind==='keys') prop.setValueAtTime(6,prop.value);
    if(kind==='expression') prop.expressionEnabled=true;
    if(kind==='failure') prop.setValueAtTime=()=>{throw Error('Injected failure');};
    assert.equal(apply('zoom').ok,false);
    assert.equal(transform(a,'Scale').numKeys,0);
    assert.equal(prop.numKeys,kind==='keys'?1:0);
  }
});
