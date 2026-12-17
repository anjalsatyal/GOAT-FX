const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs');
function setup(){
 const e=host(),c=e.project.activeItem,base=c.layers.addText('Text Glow Effect');
 base.inPoint=.4;c.time=2;
 const apply=opts=>e.call('textGlowApply',{options:{duration:1.7,width:4,intensity:100,edge:'#154aff',core:'#18faff',reverse:false,playhead:false,...opts}});
 return {e,c,base,apply};
}
const anim=l=>l.property('ADBE Text Properties').property('ADBE Text Animators');
function visibility(l,index,p,n=16){
 const amount=anim(l).property(1).property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
 const source={effect:()=>()=>100*p};
 return 1-vm.runInNewContext(amount.expression,{textTotal:n,textIndex:index,thisLayer:{...source,parent:source}})/100;
}
for(const reverse of [false,true])test('Text Glow travels once then preserves sharp type, reverse='+reverse,()=>{
 const {e,c,base,apply}=setup();
 const pos=base.property('ADBE Transform Group').property('ADBE Position');
 pos.setValueAtTime(.5,[220,330]);
 const r=apply({reverse,playhead:reverse});assert.ok(r.ok,JSON.stringify(r));
 const halo=c.layer(1);assert.equal(halo.parent,base);
 assert.equal(pos.numKeys,1);assert.equal(c.numLayers,2);
 const progress=base.property('ADBE Effect Parade').property('GOAT FX / Glow progress').property(1);
 assert.equal(progress.keyTime(1),reverse?2:.4);
 assert.equal(progress.keyTime(2),progress.keyTime(1)+1.7);
 const first=reverse?16:1,last=reverse?1:16;
 assert.equal(visibility(base,first,0),0);assert.equal(visibility(halo,first,0),0);
 assert.ok(visibility(halo,first,.05)>.9);
 assert.equal(visibility(base,first,.5),1);assert.equal(visibility(base,last,.5),0);
 assert.ok(visibility(halo,last,.68)>.8);
 for(const n of [1,3,16,50]){
   assert.equal(visibility(base,n,1,n),1);
   assert.equal(visibility(halo,n,1,n),0);
 }
 assert.equal(e.begins,1);assert.equal(e.ends,1);
 assert.equal(apply().ok,false);assert.equal(c.numLayers,2);
});
test('Text Glow rolls back the duplicate, animators and controls on failure',()=>{
 const {e,c,base,apply}=setup();
 e.failOn='ADBE Glo2';
 assert.equal(apply().ok,false);assert.equal(c.numLayers,1);assert.equal(anim(base).numProperties,0);
 assert.equal(base.property('ADBE Effect Parade').numProperties,0);assert.equal(e.begins,e.ends);
});
test('Text Glow checks all layers before writing and skips locked layers',()=>{
 const {c,base,apply}=setup(),other=c.layers.addText('Other');
 other.outPoint=.3;assert.equal(apply().ok,false);assert.equal(c.numLayers,2);
 other.locked=true;
 for(const invalid of [{width:0},{edge:'bad'},{duration:12},{intensity:-1}])assert.equal(apply(invalid).ok,false);
 assert.ok(apply().ok);assert.equal(c.numLayers,3);assert.equal(anim(other).numProperties,0);assert.equal(anim(base).numProperties,1);
});
