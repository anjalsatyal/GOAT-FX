const {test}=require('node:test'),assert=require('node:assert/strict');
const {host}=require('./motion-mock.cjs');
function setup(){
  const e=host(),{a,b,c}=e.shots(30,1080,1920);
  const apply=options=>e.call('glassApply',{options:{shape:'Rectangle',width:70,height:50,roundness:40,intensity:80,blur:22,refraction:45,tint:14,rim:55,color:'#c0e0ff',...options}});
  return {e,a,b,c,apply};
}
for(const [shape,roundness,vertices] of [['Rectangle',40,8],['Rectangle',0,4],['Ellipse',0,4]]){
 test('Liquid Glass '+shape+' at '+roundness+'% keeps the original layers intact',()=>{
  const {c,apply,e,a,b}=setup();
  a.locked=true;
  const result=apply({shape,roundness});
  assert.ok(result.ok,JSON.stringify(result));
  assert.equal(c.numLayers,10);
  const finish=c.layer('Liquid Glass / Finish'),edge=c.layer('Liquid Glass / Edge'),base=c.layer('Liquid Glass');
  const shadow=c.layer('Liquid Glass / Shadow');
  assert.equal(shadow.parent,base);
  assert.equal(shadow.property('ADBE Mask Parade').property(2).maskMode,3);
  const map=c.layer('Liquid Glass / Refraction map');
  assert.equal(map.enabled,false);assert.equal(map.source.numLayers,5);
  const bend=edge.property('ADBE Effect Parade').property('Curved glass');
  assert.equal(bend.property(1).value,map.index);
  assert.equal(bend.property(4).value,2);
  assert.match(bend.property(3).expression,/Refraction/);
  for(const light of ['Soft reflection','Lower glint','Upper glint']){
    const l=c.layer('Liquid Glass / '+light);
    assert.equal(l.parent,base);
    assert.match(l.property('ADBE Mask Parade').property(2).property(1).expression,/Light angle/);
  }
  assert.equal(c.layer(9),b);assert.equal(c.layer(10),a);
  assert.equal(base.name,'Liquid Glass');assert.ok(base.selected&&base.adjustmentLayer&&edge.adjustmentLayer);
  assert.equal(edge.parent,base);assert.equal(finish.parent,base);
  const mask=base.property('ADBE Mask Parade').property(1).property('ADBE Mask Shape').value;
  assert.equal(mask.vertices.length,vertices);
  assert.equal(Math.min(...mask.vertices.map(p=>p[0])),162);
  assert.equal(Math.min(...mask.vertices.map(p=>p[1])),480);
  assert.equal(base.property('ADBE Effect Parade').property('Intensity').property(1).value,80);
  assert.equal(edge.property('ADBE Mask Parade').property(2).maskMode,3);
  assert.match(finish.property('ADBE Root Vectors Group').property(1).property(1).expression,/parent.mask/);
  assert.equal(e.begins,1);assert.equal(e.ends,1);
 });
}
test('Liquid Glass validates before creating layers and cleans up failures',()=>{
 const {c,apply,e}=setup();
 for(const bad of [{width:0},{thickness:-1},{angle:361},{reflection:200},{blur:'24'},{intensity:101},{shape:'unknown'},{color:'white'}]){
   assert.equal(apply(bad).ok,false);assert.equal(c.numLayers,2);
 }
 const before=e.items.length;
 e.failOn='ADBE Vector Graphic - Stroke';
 assert.equal(apply().ok,false);assert.equal(c.numLayers,2);assert.equal(e.items.length,before);assert.equal(e.begins,e.ends);
});

test('Liquid Glass maps follow independent masks with opposing red and green slopes',()=>{
 const {c,apply}=setup();
 assert.ok(apply().ok);assert.ok(apply({angle:185,thickness:75}).ok);
 const map=c.layer('Liquid Glass 2 / Refraction map').source;
 for(const axis of ['Horizontal','Vertical']){
   for(const sign of ['+','-']){
     const layer=map.layer(axis+' '+sign);
     assert.equal(layer.blendingMode,sign==='+'?'add':'subtract');
     const path=layer.property('ADBE Root Vectors Group').property(1).property(1).expression;
     assert.match(path,/Liquid Glass 2/);
     assert.match(path,/toCompVec/);
     const fill=layer.property('ADBE Root Vectors Group').property(2).property(1).value;
     assert.equal(fill[axis==='Horizontal'?0:1],.48);
   }
 }
});
test('Update selected glass preserves keyed properties and rejects unrelated layers',()=>{
 const {e,c,apply}=setup();
 const options={shape:'Ellipse',width:50,height:28.125,roundness:0,intensity:100,blur:2,refraction:78,tint:0,rim:74,color:'#deefff'};
 const update=()=>e.call('glassUpdate',{options});
 assert.equal(update().ok,false);
 assert.ok(apply().ok);
 const base=c.layer('Liquid Glass'),path=base.property('ADBE Mask Parade').property(1).property(1);
 const before=path.value.vertices;
 base.property('ADBE Effect Parade').property('Blur').property(1).setValueAtTime(1,10);
 assert.equal(update().ok,false);
 assert.deepEqual(path.value.vertices,before);
 assert.equal(e.begins,e.ends);
});
