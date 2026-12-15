const test = require('node:test'), assert = require('node:assert/strict');
const {host} = require('./motion-mock.cjs');
const transform = (l,name) => l.property('ADBE Transform Group').property('ADBE '+name);
const fx = l => l.property('ADBE Effect Parade');
function setup() {
  const e = host();
  return {...e.shots(), e, apply:(id,frames=12)=>e.call('transitionApply',{options:{target:"layers",id,frames}})};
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
for(const [direction,x,y] of [['left',-1,0],['right',1,0],['top',0,-1],['bottom',0,1]]){
  test('Push Frame '+direction+' respects the comp size, original opacity and blur timing',()=>{
    const {e,a,b,c}=setup();
    c.width=1080;c.height=1920;a.outPoint=4.4;
    transform(b,'Opacity').setValue(80);
    const result=e.call('transitionApply',{options:{target:"layers",id:'push',frames:12,direction,blur:32,fadeIn:75}});
    assert(result.ok,JSON.stringify(result));
    for(const layer of [a,b]){
      const [start,end]=transform(layer,'Position').keys;
      assert.equal(end.value[0]-start.value[0],x*c.width);
      assert.equal(end.value[1]-start.value[1],y*c.height);
      const blur=fx(layer).property(1).property('ADBE Gaussian Blur 2-0001');
      assert.deepEqual(blur.keys.map(k=>k.value),[0,32,0]);
      assert.deepEqual(blur.keys.map(k=>k.time),[4,4.2,4.4]);
    }
    assert.deepEqual(transform(b,'Opacity').keys.map(k=>k.value),[20,80]);
    assert.equal(transform(a,'Opacity').numKeys,0);
    assert.equal(e.begins,1);assert.equal(e.ends,1);
  });
}
test('Push Frame rejects bad settings or conflicting opacity before editing',()=>{
  const {e,a,b}=setup();a.outPoint=4.4;
  const push=options=>e.call('transitionApply',{options:{target:"layers",id:'push',frames:12,...options}});
  for(const options of [{direction:'diagonal'},{fadeIn:101},{blur:-1},{blur:'25'}])assert.equal(push(options).ok,false);
  transform(b,'Opacity').expressionEnabled=true;
  assert.equal(push({fadeIn:30,blur:25}).ok,false);
  assert.equal(transform(a,'Position').numKeys,0);
  assert(push({fadeIn:0,blur:0}).ok);
  for(const layer of [a,b])assert.equal(fx(layer).numProperties,0);
});
for(const id of ['push','dissolve','blur','dip','zoom']){
  test(id+' defaults to the playhead regardless of selection or trims',()=>{
    for(const selected of [0,1,2,3]){
      const {e,c,a,b}=setup();
      a.selected=selected>0;b.selected=selected>1;
      if(selected===3)c.layers.addText('Caption');
      a.locked=true;b.threeDLayer=true;
      const count=c.numLayers;
      const r=e.call('transitionApply',{options:{id,frames:12,blur:24,fadeIn:50,direction:'top'}});
      assert(r.ok,JSON.stringify(r));
      assert.equal(c.numLayers,count+1);
      const top=c.layer(1);
      assert(Math.abs(top.inPoint-3.8)<1e-6);assert.equal(top.outPoint,4.2);
      assert.equal(top.property('ADBE Marker').keyValue(1).comment,'CUT');
      assert.equal(top.property('ADBE Marker').keyTime(1),4);
      assert.equal(top.audioEnabled,false);assert(top.selected);
      assert.equal(a.outPoint,4);assert.equal(b.inPoint,4);
      assert(a.locked&&b.threeDLayer&&a.audioEnabled&&b.audioEnabled);
      assert.equal(e.begins,1);assert.equal(e.ends,1);
      if(id==='push'||id==='dissolve'){
        const outgoing=top.source.layer(2),incoming=top.source.layer(1);
        assert.equal(outgoing.source,incoming.source);
        assert.equal(outgoing.source.numLayers,count);
        assert.equal(outgoing.property('ADBE Time Remapping').valueAtTime(4.1),4-c.frameDuration);
        assert.equal(incoming.property('ADBE Time Remapping').valueAtTime(3.9),4);
        assert.equal(transform(incoming,'Opacity').keyValue(1),id==='push'?50:0);
      }else if(id==='zoom'){
        assert.equal(transform(top,'Scale').keyValue(2)[0],135);
      }else{
        assert(top.adjustmentLayer);
        const prop=fx(top).property(1).property(id==='dip'?3:1);
        assert.deepEqual(prop.keys.map(k=>k.value),[0,id==='dip'?100:45,0]);
      }
    }
  });
}
test('single continuous shot, off-grid playhead and comp boundaries',()=>{
  for(const t of [0,0.01,3.317,9.98,10]){
    const {e,c,b}=setup();b.remove();c.layer(1).outPoint=10;c.time=t;
    const r=e.call('transitionApply',{options:{id:'push',frames:13}});
    assert(r.ok,JSON.stringify(r));
    const top=c.layer(1);
    assert(top.inPoint>=0&&top.outPoint<=c.duration);
    assert(Math.abs(top.outPoint-top.inPoint-13/30)<1e-6);
    assert.equal(top.property('ADBE Marker').keyTime(1),Math.min(299,Math.round(t*30))/30);
  }
});
test('failed playhead builds remove generated comps, effects and solids',()=>{
  for(const id of ['push','blur']){
    const {e,c,a,b}=setup(),before=e.items.length;
    e.failOn='ADBE Gaussian Blur 2';
    const r=e.call('transitionApply',{options:{id,frames:12,blur:40}});
    assert(!r.ok);
    assert.equal(e.items.length,before);assert.equal(c.numLayers,2);
    assert(a.selected&&b.selected);assert.equal(e.begins,e.ends);
  }
});
