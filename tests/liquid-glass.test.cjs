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
  assert.equal(c.numLayers,5);
  const finish=c.layer(1),edge=c.layer(2),base=c.layer(3);
  assert.equal(c.layer(4),b);assert.equal(c.layer(5),a);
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
 for(const bad of [{width:0},{blur:'24'},{intensity:101},{shape:'unknown'},{color:'white'}]){
   assert.equal(apply(bad).ok,false);assert.equal(c.numLayers,2);
 }
 e.failOn='ADBE Vector Graphic - Stroke';
 assert.equal(apply().ok,false);assert.equal(c.numLayers,2);assert.equal(e.begins,e.ends);
});
