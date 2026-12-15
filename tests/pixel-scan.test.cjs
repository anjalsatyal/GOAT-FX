const {test}=require('node:test'),assert=require('node:assert/strict');
const {host}=require('./motion-mock.cjs'),{Group,Prop}=require('./ae-mock.cjs');
const specs={'ADBE Linear Wipe':3,'ADBE Turbulent Displace':6,'ADBE Mosaic':3,'ADBE Fill':4,'ADBE Minimax':5,
  'CC Glass':6,'ADBE Displacement Map':8,'APC Colorama':13};
const add=Group.prototype.addProperty,can=Group.prototype.canAddProperty;
Group.prototype.canAddProperty=function(id){return specs[id]?!this.env.unavailable.has(id):can.call(this,id);};
Group.prototype.addProperty=function(id){
  if(!specs[id])return add.call(this,id);
  const fx=this.append(new Group(id,this.env));
  for(let i=1;i<=specs[id];i++){
    const p=fx.append(new Prop(id+i,1));
    p.propertyValueType=id==='APC Colorama'?[0,0,1,2,1,1,1,0,0,1,1,1,0,2][i]:id==='CC Glass'&&i===2?2:1;
    if(id==='ADBE Fill'&&i===3)p.propertyValueType=3;
    if(id==='ADBE Turbulent Displace'&&i===4)p.propertyValueType=20;
    if(id==='APC Colorama'&&[4,5,6,9,10,11].includes(i)){
      const [minValue,maxValue]=({4:[1,10],5:[1,4],6:[-360,360],9:[1,15]})[i]||[0,1];
      Object.assign(p,{hasMin:true,hasMax:true,minValue,maxValue});
    }
    if(id==='ADBE Linear Wipe')p.setInterpolationTypeAtKey=(k,type)=>{p.keys[k-1].type=type;};
    const set=p.setValue.bind(p);
    p.setValue=value=>{
      if(Array.isArray(value)&&p.propertyValueType===1)throw Error('Array is not a number');
      if(value<p.minValue||value>p.maxValue)throw Error('Value '+value+' out of range '+p.minValue+' to '+p.maxValue);
      set(value);
    };
  }
  return fx;
};
function setup(){
  const e=host(),{a,b,c}=e.shots();
  e.context.TrackMatteType={ALPHA:1,ALPHA_INVERTED:2};
  Object.assign(e.context.PropertyValueType,{COLOR:3,TwoD:4,LAYER_INDEX:2,OneD:1,NO_VALUE:0});
  function matte(layer,type){this.matte=layer;this.type=type;}
  a.setTrackMatte=b.setTrackMatte=matte;
  const create=e.project.items.addComp;
  e.project.items.addComp=(...args)=>{
    const comp=create(...args),insert=comp.layers.add;
    comp.layers.add=s=>{
      const l=insert(s);l.setTrackMatte=matte;
      if(s.hasAudio)l.groups.append(new Group('ADBE Audio Group',e)).append(new Prop('ADBE Audio Levels',[0,0]));
      return l;
    };
    return comp;
  };
  c.layers.precompose=([index],name,move)=>{
    assert.ok(move);assert.equal(index,1);
    c.layer(index).remove();
    const logo=e.project.items.addComp(name,c.width,c.height,1,c.duration,c.frameRate);
    logo.layers.add(a.source);c.layers.add(logo);
    return logo;
  };
  const apply=opts=>e.call('pixelScanApply',{options:{frames:120,columns:100,rows:50,amount:200,glow:100,direction:'Right',...opts}});
  return {a,b,c,e,apply};
}
const fx=l=>l.property('ADBE Effect Parade').children;
const values=g=>g.children.map(p=>p.value);
test('Native sweep, inverted maximum matte, self maps and dual glow',()=>{
  const {a,b,c,apply}=setup();
  b.selected=false;
  const result=apply();
  assert.ok(result.ok,JSON.stringify(result));
  assert.equal(a.enabled,false);
  const light=c.layer(1),base=c.layer(2),source=base.source.layer(2),sweep=source.matte;
  assert.equal(source.type,1);
  assert.deepEqual(values(fx(sweep)[0]).slice(1,3),[200,25]);
  assert.equal(values(fx(sweep)[0])[4],10);
  assert.deepEqual(values(fx(sweep)[1]),[100,50,0]);
  const bottom=light.source.layer(2);
  assert.equal(bottom.type,2);
  assert.deepEqual(Array.from(values(fx(sweep)[0])[3]),[960,540]);
  for(const layer of [bottom,bottom.matte]){
    assert.equal(values(fx(layer)[0])[1],1);
    assert.deepEqual(Array.from(values(fx(layer)[0])[2]),[1,1,1,1]);
  }
  assert.deepEqual(values(fx(bottom.matte)[1]).slice(0,4),[2,1,6,1]);
  const stack=fx(light);
  assert.deepEqual(stack.map(f=>f.matchName),['CC Glass','ADBE Displacement Map','ADBE Displacement Map','APC Colorama','ADBE Tritone','ADBE Glo2','ADBE Glo2']);
  assert.deepEqual(values(stack[0]).slice(1),[light.index,4,1,-50,200]);
  assert.deepEqual(stack.slice(1,3).map(f=>values(f)[2]),[100,-200]);
  assert.deepEqual(values(stack[3]).slice(3,6),[1,1,1]);
  assert.deepEqual(values(stack[3]).slice(9,11),[0,0]);
  assert.equal(stack[4].enabled,false);
  assert.deepEqual(stack.slice(5).map(f=>values(f).slice(1,4)),[[60,80,1],[60,200,1]]);
});
for(const direction of ['Right','Left','Up','Down'])test('Delayed scan out '+direction,()=>{
  const {a,b,c,apply}=setup();c.time=5;
  assert.ok(apply({playhead:true,out:true,direction}).ok);
  assert.ok(a.enabled&&b.enabled);
  assert.deepEqual(fx(b)[0].property(1).keys.map(k=>[k.time,k.value]),[[4,0],[5,100]]);
  for(const layer of [c.layer(1),c.layer(2)]){
    assert.equal(layer.source.duration,4);
    assert.deepEqual([layer.startTime,layer.inPoint,layer.outPoint],[5,5,9]);
  }
  const keys=c.layer(2).source.layer(1).property('ADBE Transform Group').property('ADBE Position').keys;
  assert.deepEqual(keys.map(k=>k.time),[0,4]);
  assert.deepEqual(Array.from(keys[1].value),{Right:[2880,540],Left:[-960,540],Up:[960,-540],Down:[960,1620]}[direction]);
});
test('Reject bad settings and remove partial precomps when a required effect is missing',()=>{
  const {a,b,c,e,apply}=setup(),count=e.items.length;
  assert.equal(apply({frames:-1}).ok,false);
  e.unavailable.add('CC Glass');
  assert.equal(apply().ok,false);
  assert.equal(c.numLayers,2);assert.ok(a.enabled&&b.enabled);assert.equal(e.items.length,count);
});

test('Custom colors map to the rim only and remain editable before glow',()=>{
  const {a,b,c,apply}=setup();
  b.selected=false;
  assert.equal(apply({customColors:true,mid:'invalid'}).ok,false);
  assert.equal(c.numLayers,2);
  const result=apply({customColors:true,high:'#ff0000',mid:'#00ff00',low:'#0000ff'});
  assert.ok(result.ok,JSON.stringify(result));
  const tint=fx(c.layer(1))[4];
  assert.equal(tint.name,'Pixel Scan Colors');
  assert.equal(tint.enabled,true);
  assert.deepEqual(values(tint).slice(0,3).map(v=>Array.from(v)),[[1,0,0,1],[0,1,0,1],[0,0,1,1]]);
  assert.equal(fx(a).length,0);
});
test('Scan sound is shared at simultaneous starts and stretched to the sweep',()=>{
  const {a,b,c,e,apply}=setup();
  a.inPoint=b.inPoint=1;c.time=2;
  const load=e.project.importFile;
  e.project.importFile=opts=>Object.assign(load(opts),{duration:3.984898});
  const result=apply({sound:true,frames:60,playhead:true});
  assert.ok(result.ok,JSON.stringify(result));
  assert.equal(c.numLayers,6);
  const cues=c._layers.flatMap(l=>l.source._layers).filter(l=>l.name==='Pixel Scan / Sound');
  assert.equal(cues.length,1);
  assert.equal(cues[0].source.file.name,'pixel-scan-readout.wav');
  assert.equal(cues[0].stretch,200/3.984898);
  assert.equal(cues[0].startTime,0);
  assert.equal(cues[0].outPoint,2);
  assert.ok(cues[0].audioEnabled);
});
test('Missing scan sound keeps visual results intact',()=>{
  const {a,b,e,apply}=setup();
  e.context.File=function(){this.exists=false;};
  const result=apply({sound:true});
  assert.ok(result.ok);
  assert.match(result.value.message,/sound unavailable/);
  assert.ok(!a.enabled&&b.enabled);
});

test('Both comps are trimmed and the applied footage stays continuous',()=>{
  const {a,b,c,apply}=setup();
  a.selected=false;c.time=6;
  assert.ok(apply({frames:30,playhead:true}).ok);
  for(const layer of [c.layer(1),c.layer(2)]){
    assert.equal(layer.source.duration,1);
    assert.deepEqual([layer.startTime,layer.inPoint,layer.outPoint],[6,6,7]);
  }
  assert.equal(c.layer(2).source.layer(2).startTime,-6);
  assert.equal(c.layer(1).source.layer(2).startTime,0);
  assert.deepEqual([b.inPoint,b.outPoint],[4,9]);
  assert.deepEqual(fx(b)[0].property(1).keys.map(k=>[k.time,k.value]),[[4,100],[7,0]]);
  assert.equal(c.numLayers,4);
  assert.equal(b.outPoint,9);
  assert.equal(c.duration,10);
});
test('Short footage limits the precomps and sound together',()=>{
  const {a,c,apply}=setup();
  a.selected=false;c.time=8;
  assert.ok(apply({playhead:true,sound:true}).ok);
  assert.equal(c.layer(1).outPoint,9);
  assert.equal(c.layer(2).source.duration,1);
  assert.equal(c.layer(1).source.layer(1).outPoint,1);
});

test('Stereo SFX fades meet inside short scans and respect linear volume',()=>{
  const {a,c,apply}=setup();a.selected=false;
  assert.ok(apply({sound:true,frames:6,volume:50,fadeIn:6,fadeOut:12}).ok);
  const keys=c.layer(1).source.layer(1).property('ADBE Audio Group').property('ADBE Audio Levels').keys;
  assert.equal(keys[0].time,0);
  assert.equal(keys.at(-1).time,4.2-4);
  assert.equal(keys[0].value[0],-96);
  assert.equal(keys.at(-1).value[0],-96);
  const peak=keys.find(k=>Math.abs(k.time-2/30)<1e-7);
  assert.ok(Math.abs(peak.value[0]+6.0206)<.001);
  assert.ok(keys.every(k=>k.value[0]===k.value[1]));
});
test('Zero fade durations leave static stereo levels',()=>{
  const {a,c,apply}=setup();a.selected=false;
  assert.ok(apply({sound:true,fadeIn:0,fadeOut:0,volume:100}).ok);
  const levels=c.layer(1).source.layer(1).property('ADBE Audio Group').property('ADBE Audio Levels');
  assert.equal(levels.numKeys,0);
  assert.deepEqual(Array.from(levels.value),[0,0]);
});
