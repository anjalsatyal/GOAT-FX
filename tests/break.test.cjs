const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const fixture=require('./break-fixture.cjs');
const data=vm.runInNewContext(fs.readFileSync('src/lib/break-data.js','utf8')+';GoatFXBreakData');
const masks=l=>l.property('ADBE Mask Parade');
function area(v){return Math.abs(v.reduce((s,a,i)=>{const b=v[(i+1)%v.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;}
for(const style of data.styles){
 test(style+' partitions the source without losing area',()=>{
   for(const count of [8,37,112,240]){
     const cells=data.layout([-150,20,200,300],count,{style,force:100,direction:'Right'},3);
     assert.equal(cells.length,count);
     assert.ok(cells.every(x=>x.dx>0&&area(x.vertices)>0));
     assert.ok(Math.abs(cells.reduce((s,x)=>s+area(x.vertices),0)-350*280)<.0001);
   }
 });
 test(style+' keeps the source and makes masked fragments at the playhead',()=>{
   const {src,e,c,apply}=fixture();
   assert.ok(e.call('breakMask').ok);
   const pos=src.property('ADBE Transform Group').property('ADBE Position');
   pos.setValueAtTime(0,[430,600]);
   const r=apply({style,fade:true});assert.ok(r.ok,JSON.stringify(r));
   assert.equal(c.numLayers,2);assert.equal(src.enabled,false);assert.equal(pos.numKeys,1);assert.equal(pos.expression,'');
   const comp=c.layer(1).source,base=comp.layer('Break / Remainder'),part=comp.layer(style+' / 1');
   assert.equal(comp.numLayers,38);assert.equal(comp.layer('Before break').outPoint,2);
   assert.equal(base.inPoint,2);assert.equal(masks(base).property(1).maskMode,3);
   assert.equal(masks(part).property(1).maskMode,1);assert.equal(masks(part).property(2).maskMode,2);
   assert.equal(masks(src).property(1).maskMode,0);
   const progress=base.property('ADBE Effect Parade').property('Break progress').property(1);
   assert.equal(progress.keyTime(1),2);assert.equal(progress.keyTime(2),3.2);assert.equal(progress.keyValue(2),74);
   const transform={rotation:32,scale:[120,60],anchorPoint:[5,9]};
   const expression=part.property('ADBE Transform Group').property('ADBE Position').expression;
   const sample=p=>vm.runInNewContext(expression,{transform,value:[430,600],degreesToRadians:x=>x*Math.PI/180,clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),thisComp:{layer:()=>({transform,effect:()=>()=>p})}});
   assert.ok(sample(0).every((x,i)=>Math.abs(x-[430,600][i])<.001));assert.ok(sample(100).every(Number.isFinite));
   assert.equal(e.begins,e.ends);
 });
}
test('Rejects missing and open masks or invalid options, cleans up partial builds',()=>{
 const {e,c,src,apply}=fixture();
 assert.equal(apply().ok,false);assert.ok(e.call('breakMask').ok);
 for(const opts of [{pieces:500},{style:'Other'},{duration:10},{force:-1}])assert.equal(apply(opts).ok,false);
 const shape=masks(src).property(1).property(1).value;
 shape.closed=false;assert.equal(apply().ok,false);shape.closed=true;
 const n=e.items.length;e.failOn='ADBE Mask Atom';
 assert.equal(apply().ok,false);assert.equal(e.items.length,n);assert.equal(c.numLayers,1);assert.ok(src.enabled&&src.selected);
});
test('Multiple areas subtract overlaps and preserve unrelated masks',()=>{
 const {e,c,src,apply}=fixture();
 for(let i=0;i<3;i++)assert.ok(e.call('breakMask').ok);
 masks(src).property(1).selected=false;
 const r=apply({pieces:15});assert.ok(r.ok,JSON.stringify(r));
 const comp=c.layer(1).source;
 assert.equal(masks(comp.layer('Before break')).numProperties,1);
 assert.equal(masks(comp.layer('Crumble / 15')).property(3).maskMode,3);
 assert.equal(masks(comp.layer('Break / Remainder')).numProperties,3);
});
