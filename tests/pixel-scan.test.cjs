const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs'),{Group,Prop}=require('./ae-mock.cjs');
const add=Group.prototype.addProperty;
Group.prototype.addProperty=function(name){
  if(['ADBE Vector Shape - Group','ADBE Color Control','ADBE Checkbox Control'].includes(name)){
    const g=this.append(new Group(name,this.env));
    g.append(new Prop(name==='ADBE Vector Shape - Group'?'ADBE Vector Shape':name+'-0001'));
    return g;
  }
  return add.call(this,name);
};
function setup(){
  const e=host(),{a,b,c}=e.shots();
  e.context.TrackMatteType={ALPHA:1};
  function prepare(layer){
    layer.setParentWithJump=p=>layer.parent=p;
    layer.setTrackMatte=(m,t)=>{assert.equal(t,1);layer.hasTrackMatte=true;layer.matte=m;m.enabled=false;};
    layer.removeTrackMatte=()=>{layer.hasTrackMatte=false;layer.matte=null;};
    layer.effect=name=>()=>layer.property('ADBE Effect Parade').property(name).property(1);
    return layer;
  }
  prepare(a);prepare(b);
  const shape=c.layers.addShape;c.layers.addShape=()=>prepare(shape());
  const apply=opts=>e.call('pixelScanApply',{options:{frames:24,size:32,scatter:4,glow:130,edge:'#acff43',trail:'#23efff',direction:'Right',...opts}});
  return {a,b,c,e,apply};
}
function points(layer,frame,index=1){
  const path=layer.property('ADBE Root Vectors Group').property(index).property('ADBE Vectors Group').property(1).property(1);
  const p=vm.runInNewContext(path.expression,{thisLayer:layer,thisComp:layer.containingComp,time:layer.inPoint+frame/30,
    clamp:(v,l,h)=>Math.min(h,Math.max(v,l)),createPath:v=>v});
  return Array.from(p,v=>Array.from(v));
}
test('Pixel Scan creates independently editable matte chains and evaluates the actual paths',()=>{
  const {a,b,c,apply}=setup();
  a.threeDLayer=true;
  const result=apply();
  assert.ok(result.ok,JSON.stringify(result));
  for(const src of [a,b]){
    const rig=src.matte,light=c._layers.find(l=>l.parent===rig);
    assert.equal(rig.parent,src);assert.equal(light.matte,src);assert.equal(src.enabled,true);
    assert.equal(rig.threeDLayer,src.threeDLayer);
    assert.deepEqual(points(rig,0),[[0,0],[0,0],[0,0]]);
    assert.deepEqual(points(rig,24),[[0,0],[1920,0],[1920,1080],[0,1080]]);
    for(const index of [1,2,3,4]){
      const path=points(light,12,index);
      assert.ok(path.length>5);
      if(index<=2){
        // Inner contour cancels most of the outer square, preserving source detail.
        const area=loop=>loop.slice(1).reduce((sum,[x,y],i)=>sum+loop[i][0]*y-loop[i][1]*x,0)/2;
        const outer=area(path.slice(0,5)),inner=area(path.slice(5,10));
        assert.ok(outer*inner<0 && Math.abs(inner/outer)>.7);
      }
      assert.ok(points(light,24,index).every(([x,y])=>x===0&&y===0));
    }
    const middle=points(rig,12);
    rig.effect('Duration (frames)')().value=48;
    assert.deepEqual(points(rig,24),middle);
    assert.ok(points(rig,24).length>4);
  }
});
for(const direction of ['Right','Left','Up','Down'])test('Delayed scan out '+direction,()=>{
  const {a,b,c,apply}=setup();
  c.time=5;
  assert.ok(apply({playhead:true,out:true,direction,scatter:0}).ok);
  assert.equal(a.matte,undefined);
  assert.equal(points(b.matte,29).length,4);
  const edge=points(b.matte,42)[1];
  assert.equal(edge[['Right','Left'].includes(direction)?0:1],{Right:960,Left:960,Up:536,Down:544}[direction]);
  assert.equal(points(b.matte,55).length,3);
});
test('Pixel Scan protects existing mattes and rolls back a failed second layer',()=>{
  const {a,b,c,apply}=setup();
  assert.equal(apply({frames:-1}).ok,false);
  a.hasTrackMatte=b.hasTrackMatte=true;
  assert.equal(apply().ok,false);
  a.hasTrackMatte=b.hasTrackMatte=false;
  b.setTrackMatte=()=>{throw Error('test failure');};
  assert.equal(apply().ok,false);
  assert.equal(c._layers.length,2);assert.ok(!a.hasTrackMatte&&a.enabled&&b.enabled);
});
