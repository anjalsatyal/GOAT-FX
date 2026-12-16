const test = require('node:test'), assert = require('node:assert/strict');
const {host} = require('./motion-mock.cjs');
const {properties}=require('./ae-mock.cjs');
const catalog=require('node:vm').runInNewContext(
  require('node:fs').readFileSync('src/lib/transition-data.js','utf8')+';GoatFXTransitionData.catalog'
);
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

// Execute generated expressions after edits, without invoking the host again.
// Sample at the curve's original time to verify timing independently of AE easing.
function expressionAt(prop, layer, comp, time, sample=t=>prop.valueAtTime(t)){
  const vm=require('node:vm');
  assert(prop.expressionEnabled,prop.matchName);
  function owner(l){
    return {source:l.source,startTime:l.startTime,inPoint:l.inPoint,outPoint:l.outPoint,marker:{key(name){
      const key=l.property('ADBE Marker').keys.find(k=>k.value.comment===name);
      if(!key)throw Error('Missing marker');
      return key;
    }}};
  }
  return vm.runInNewContext(prop.expression,{
    time, thisLayer:owner(layer),thisComp:layer.containingComp,
    comp(name){assert.equal(name,comp.name);return {layer:n=>owner(comp.layer(n))};},
    key:i=>prop.keys[i-1],numKeys:prop.numKeys,valueAtTime:sample,
    linear(t,a,b,x,y){return x+(y-x)*Math.min(1,Math.max(0,(t-a)/(b-a)));}
  });
}
function close(actual,expected){assert(Math.abs(actual-expected)<1e-6,actual+' vs '+expected);}
for(const id of ['push','dissolve','zoom','dip','blur']){
  test(id+' follows independently edited layer edges and CUT with no reapply',()=>{
    const {e,c}=setup();
    c.name='Main "shot" \\ v1';
    const r=e.call('transitionApply',{options:{id,frames:12,blur:40,fadeIn:100}});
    assert(r.ok,JSON.stringify(r));
    const top=c.layer(1), marker=top.property('ADBE Marker');
    const nested=id==='push'||id==='dissolve';
    const layer=nested?top.source.layer(1):top;
    const prop=nested?transform(layer,'Opacity'):id==='zoom'?transform(layer,'Scale'):fx(layer).property(1).property(id==='dip'?3:1);
    const clock=t=>expressionAt(prop,layer,c,t,s=>s);
    top.inPoint=2;top.outPoint=7;
    close(clock(3),3.91);close(clock(5.5),4.11);
    marker.keys[0].time=5;
    close(clock(2),3.8);close(clock(3.5),3.89);close(clock(5),4);close(clock(6),4.09);close(clock(7),4.2);
    // Move to both extremes as well as the center. Require monotonic
    // progress and the same instantaneous speed through every midpoint.
    for(const cut of [2.1,3,4.5,6.9]){
      marker.keys[0].time=cut;
      // Three samples per side cancel the quadratic term when measuring slope.
      const dt=0.001, pivot=clock(cut);
      close(pivot,4);
      close((3*pivot-4*clock(cut-dt)+clock(cut-2*dt))/(2*dt),0.4/5);
      close((-3*pivot+4*clock(cut+dt)-clock(cut+2*dt))/(2*dt),0.4/5);
      let prev=clock(2);
      for(let i=1;i<=16;i++){
        const sample=clock(2+i*5/16);
        assert(sample>prev&&sample<=4.2);
        prev=sample;
      }
    }
    marker.keys[0].time=5;
    if(!top.adjustmentLayer)close(expressionAt(top.property('ADBE Time Remapping'),top,c,3.5),3.5);
    if(nested){
      const other=top.source.layer(2);
      close(expressionAt(layer.property('ADBE Time Remapping'),layer,c,3.5),4);
      close(expressionAt(other.property('ADBE Time Remapping'),other,c,5.8),4-c.frameDuration);
      close(expressionAt(other.property('ADBE Time Remapping'),other,c,3.5),3.5);
      close(expressionAt(prop,layer,c,5),50);
      if(id==='push')for(const side of [layer,other]){
        close(expressionAt(transform(side,'Position'),side,c,5,t=>t),4);
        close(expressionAt(fx(side).property(1).property(1),side,c,5),40);
      }
    }
    marker.keys[0].time=8;close(clock(4.5),4);
    marker.removeKey(1);close(clock(4.5),4);
    assert.equal(e.begins,1);
  });
}
test('successive pushes keep independent timing',()=>{
  const {e,c}=setup();
  const apply=()=>e.call('transitionApply',{options:{id:'push',frames:12}});
  assert(apply().ok);const first=c.layer(1);
  c.time=6;assert(apply().ok);const second=c.layer(1);
  assert.notEqual(first.name,second.name);
  first.property('ADBE Marker').keys[0].time=4.1;
  for(const [top,expected] of [[first,4],[second,6]]){
    const incoming=top.source.layer(1);
    close(expressionAt(incoming.property('ADBE Time Remapping'),incoming,c,3),expected);
    const midpoint=top.property('ADBE Marker').keyTime(1);
    close(expressionAt(transform(incoming,'Position'),incoming,c,midpoint,t=>t),expected);
    top.startTime+=1;top.inPoint+=1;top.outPoint+=1;top.property('ADBE Marker').keys[0].time+=1;
    close(expressionAt(incoming.property('ADBE Time Remapping'),incoming,c,3),expected+1);
    close(expressionAt(transform(incoming,'Position'),incoming,c,midpoint+1,t=>t),expected);
  }
});

// Recorded edit at 30 fps: extend the lead-in, move CUT five frames earlier,
// slide the overlay five frames later to realign CUT, then extend it again.
// Discover animated properties instead of maintaining a separate preset list.
for(const {id,name,source,steps} of catalog) {
  test(name+' stays aligned after trimming, moving CUT and sliding back to the edit',()=>{
    const {e,c,a,b}=setup(), frame=c.frameDuration, edit=56*frame;
    c.time=a.outPoint=b.inPoint=edit;
    const options={id,frames:12};
    if(id==='push')Object.assign(options,{blur:40,fadeIn:60});
    const result=e.call('transitionApply',{options});
    assert(result.ok,JSON.stringify(result));
    const top=c.layer(1), marker=top.property('ADBE Marker').keys[0];
    const layers=[top];
    assert.equal(!!top.adjustmentLayer,source==='adjustment');
    if(source==='shots')layers.push(top.source.layer(1),top.source.layer(2));
    const animated=[];
    for(const layer of layers){
      for(const prop of properties(layer.groups)){
        if(!prop.numKeys||['ADBE Marker','ADBE Time Remapping'].includes(prop.matchName))continue;
        assert(prop.expressionEnabled,prop.matchName+' needs linked timing');
        animated.push({layer,prop});
      }
    }
    if(steps||id==='gridReveal')assert(top.property('ADBE Time Remapping').expressionEnabled);
    else assert(animated.length>0, 'Expected native animation on '+name);
    const sample=(side,t)=>expressionAt(side.property('ADBE Time Remapping'),side,c,t);
    function checkTiming(){
      for(let i=Math.round(top.inPoint/frame);i<Math.round(top.outPoint/frame);i++){
        const t=i*frame;
        if(source==='sequence'){
          const local=sample(top,t);
          assert(local>=0&&local<top.source.duration);
          if(i>Math.round(top.inPoint/frame))assert(local>sample(top,t-frame));
        }else if(source!=='adjustment')close(sample(top,t),t);
        if(source==='shots'){
          close(sample(layers[2],t),Math.min(t,edit-frame));
          close(sample(layers[1],t),Math.max(t,edit));
        }
      }
      if(source==='sequence')close(sample(top,marker.time),top.source.duration/2);
      for(const {layer,prop} of animated){
        const clock=t=>expressionAt(prop,layer,c,t,x=>x);
        const start=prop.keyTime(1),end=prop.keyTime(prop.numKeys);
        close(clock(top.inPoint),start);
        close(clock(marker.time),prop.numKeys===3?prop.keyTime(2):(start+end)/2);
        close(clock(top.outPoint),end);
        assert(clock(marker.time-frame)<clock(marker.time+frame));
      }
      if(id==='push')close(expressionAt(fx(layers[1]).property(1).property(1),layers[1],c,marker.time),40);
    }
    for(const shift of [5,-5]){
      top.startTime=0;top.inPoint=edit-14*frame;top.outPoint=edit+6*frame;
      marker.time=edit-shift*frame;
      checkTiming();
      top.startTime=shift*frame;top.inPoint+=top.startTime;top.outPoint+=top.startTime;
      marker.time+=top.startTime;
      // AE moves the overlay's own keys but leaves nested comps untouched.
      for(const {layer,prop} of animated)if(layer===top)for(const key of prop.keys)key.time+=top.startTime;
      if(shift>0)top.inPoint-=3*frame;
      else top.outPoint+=10*frame;
      checkTiming();
      for(const {layer,prop} of animated)if(layer===top)for(const key of prop.keys)key.time-=top.startTime;
    }
  });
}
test('Flash Slide builds three frozen details, matched curves and editable sound cues',()=>{
  const {e,c,a,b}=setup(),before=e.items.length;
  const apply=()=>e.call('transitionApply',{options:{id:'flashSlide',frames:30}});
  const result=apply();assert(result.ok,JSON.stringify(result));
  const top=c.layer(1),seq=top.source;
  assert(top.audioEnabled&&seq.motionBlur);assert.equal(seq.shutterAngle,360);assert.equal(c.motionBlur,false);
  assert.equal(seq.numLayers,7);assert.equal(e.items.length,before+4);
  assert(a.audioEnabled&&b.audioEnabled);
  for(let i=0;i<3;i++){
    const l=seq.layer('Detail '+(i+1));
    assert(l.motionBlur&&!l.audioEnabled);
    close(l.inPoint,i/3);close(l.outPoint,(i+1)/3);
    const remap=l.property('ADBE Time Remapping');
    assert.equal(remap.numKeys,1);close(remap.keyValue(1),3.5+(i*10+5)/30);
    const lum=fx(l).property('ADBE Lumetri');
    const exposure=lum.property('ADBE Lumetri-0011'),lights=lum.property('ADBE Lumetri-0013');
    const pos=transform(l,'Position');
    assert.equal(fx(l).property('ADBE Noise').property('ADBE Noise-0001').value,40);
    for(let k=1;k<=pos.numKeys;k++){
      close(exposure.keyValue(k)/3.5,lights.keyValue(k)/95);
      close((pos.keyValue(k)[0]-pos.keyValue(pos.numKeys)[0])/(pos.keyValue(1)[0]-pos.keyValue(pos.numKeys)[0]),exposure.keyValue(k)/3.5);
    }
    if(i===2)assert(exposure.keyValue(exposure.numKeys)>4);
  }
  assert(apply().ok);assert.equal(e.items.length,before+6);
});
test('Flash Slide rejects bad settings and cleans up on native effect failure',()=>{
  const {e,c}=setup(),n=e.items.length;
  const apply=opts=>e.call('transitionApply',{options:{id:'flashSlide',frames:30,...opts}});
  for(const opts of [{target:'layers'},{stills:4},{frames:11},{noise:120},{crop:95},{sound:0}])assert(!apply(opts).ok);
  e.failOn='ADBE Noise';assert(!apply({}).ok);
  assert.equal(c.numLayers,2);assert.equal(e.items.length,n);assert.equal(e.begins,e.ends);
});
test('Flash Slide tolerates missing files and failed optional audio imports',()=>{
  for(const failure of ['missing','printer']){
    const e=host(''),{c}=e.shots(),load=e.project.importFile;
    e.project.importFile=opts=>{
      if(opts.file.name==='flash-printer.wav')throw Error('Import rejected');
      return load(opts);
    };
    const extensionRoot=failure==='missing'?'':require('node:path').resolve('dist/cep/GoatFX');
    const r=e.call('transitionApply',{options:{id:'flashSlide',frames:30,extensionRoot}});
    assert(r.ok,JSON.stringify(r));
    assert.match(r.value.message,failure==='missing'?/Audio unavailable: shutter and printer/:/Audio unavailable: printer/);
    assert.equal(c.layer(1).source.numLayers,failure==='missing'?3:6);
    assert.equal(c.layer(1).audioEnabled,failure!=='missing');
    assert.equal(e.begins,e.ends);
  }
});
for(const [id,frames] of [['shutterBlur',20],['filmBurn',6]]){
  test(id+' uses the recorded frame pattern, original sound and synchronized source',()=>{
    const {e,c}=setup();
    const result=e.call('transitionApply',{options:{id,frames}});
    assert(result.ok,JSON.stringify(result));
    const overlay=c.layer(1),seq=overlay.source;
    close(seq.duration,frames*c.frameDuration);
    const audio=seq.layer(1);
    assert(audio.audioEnabled&&overlay.audioEnabled);
    close(audio.startTime,0);close(audio.source.duration*audio.stretch/100,seq.duration);
    const scene=seq.layer('Scene');
    assert(!scene.audioEnabled);
    const prop=l=>l.property('ADBE Time Remapping');
    for(const cut of [4,3.97,4.03]){
      overlay.inPoint=3.25;overlay.outPoint=4.22;
      overlay.property('ADBE Marker').keys[0].time=cut;
      for(const t of [3.25,3.3,cut,4.1,4.2]){
        const local=expressionAt(prop(overlay),overlay,c,t);
        close(expressionAt(prop(scene),scene,c,local),t);
      }
    }
    if(id==='shutterBlur'){
      const l=seq.layer('Shutter / Highlights'),length=fx(l).property('ADBE Motion Blur').property(2);
      assert(fx(l).property('ADBE Luma Key'));assert(fx(l).property('ADBE Channel Blur'));
      const red=transform(seq.layer('Red fringe'),'Position'),blue=transform(seq.layer('Blue fringe'),'Position');
      assert(red.keyValue(6)[0]<blue.keyValue(6)[0]);close(red.keyValue(1)[0],blue.keyValue(1)[0]);
      assert.equal(length.numKeys,11);assert.equal(length.keyValue(6),100);
      for(let i=0;i<=10;i++){
        close(length.keyTime(i+1),2*i/30);assert.deepEqual(length.keys[i].interpolation,[3,3]);
      }
    }else{
      const l=seq.layer('Film / Negative'),leak=seq.layer('Film / Light leak');
      close(l.outPoint,3*c.frameDuration);assert.equal(fx(l).property('ADBE Noise').property(1).value,30);
      assert(fx(l).property('ADBE Tritone'));assert.equal(leak.blendingMode,'screen');
      close(transform(leak,'Opacity').valueAtTime(seq.duration/2),100);
    }
  });
  test(id+' respects silent mode, rejects invalid values and cleans up on failed writes',()=>{
    const {e,c}=setup(),before=e.items.length;
    const apply=opts=>e.call('transitionApply',{options:{id,frames,...opts}});
    for(const opts of [{target:'layers'},{amount:300},{sound:'false'}])assert(!apply(opts).ok);
    e.failOn=id==='shutterBlur'?'ADBE Motion Blur':'ADBE Ramp';
    assert(!apply({}).ok);assert.equal(e.items.length,before);assert.equal(c.numLayers,2);
    e.failOn=null;assert(apply({sound:false}).ok);assert(!c.layer(1).audioEnabled);
    assert.equal(e.items.length,before+2);
  });
}

for(const {id,soundLabel} of catalog.filter(p=>p.soundLabel)){
  test(id+' '+soundLabel+' follows both edges and CUT without replaying scene audio',()=>{
    const {e,c}=setup();
    const r=e.call('transitionApply',{options:{id,frames:18,sound:true}});
    assert.ok(r.ok,JSON.stringify(r));
    const top=c.layer(1),seq=top.source,audio=seq.layer(2);
    assert.equal(audio.source.file.name,'transition-'+id+'.wav');
    assert.ok(top.audioEnabled&&audio.audioEnabled);
    close(audio.stretch*audio.source.duration/100,0.6);
    const marker=top.property('ADBE Marker').keys[0];
    for(const [start,cut,end] of [[3.7,4,4.3],[2,3,7],[4,4.08,4.2]]){
      top.inPoint=start;top.outPoint=end;marker.time=cut;
      const local=t=>expressionAt(top.property('ADBE Time Remapping'),top,c,t);
      close(local(start),0);close(local(cut),.3);close(local(end),.6);
      if(!top.adjustmentLayer){
        const scene=seq.layer(1);
        assert.equal(scene.audioEnabled,false);
        for(const t of [(start+cut)/2,cut,(cut+end)/2]){
          close(expressionAt(scene.property('ADBE Time Remapping'),scene,c,local(t)),t);
        }
      }
    }
  });
  test(id+' direct sound follows the chosen edit duration',()=>{
    const {e,c,a}=setup();
    if(id==='push'||id==='dissolve')a.outPoint=4.8;
    const r=e.call('transitionApply',{options:{id,frames:12,sound:true,target:'layers'}});
    assert.ok(r.ok,JSON.stringify(r));
    const sound=c.layer(1);
    assert.ok(sound.audioEnabled);close(sound.outPoint-sound.inPoint,.4);
    close(expressionAt(sound.property('ADBE Time Remapping'),sound,c,sound.property('ADBE Marker').keyTime(1)),.2);
  });
}

test('Push Frame matches stereo travel and degrades to silent visuals when the asset is missing',()=>{
  const {e,c}=setup();
  const apply=()=>e.call('transitionApply',{options:{id:'push',direction:'right',frames:10,sound:true}});
  assert.ok(apply().ok);
  assert.equal(c.layer(1).source.layer(2).source.file.name,'transition-push-right.wav');
  e.context.File=function(){this.exists=false;};
  const result=apply();
  assert.ok(result.ok);assert.match(result.value.message,/Audio unavailable/);
  assert.equal(c.layer(1).audioEnabled,false);
});
for(const preset of catalog.filter(p=>p.steps&&!p.scan)){
  test(preset.name+' uses editable single-frame slices with synced sound',()=>{
    const {e,c}=setup();
    const r=e.call('transitionApply',{options:{id:preset.id,frames:preset.frames}});
    assert.ok(r.ok,JSON.stringify(r));
    const top=c.layer(1),seq=top.source;
    assert.equal(seq.numLayers,preset.frames+2);
    assert.equal(seq.layer(1).source.file.name,'flash-'+preset.cue+'.wav');
    close(seq.duration,preset.frames*c.frameDuration);
    for(let i=0;i<preset.frames;i++){
      const l=seq.layer(preset.name+' / '+(i+1));
      close(l.inPoint,i*c.frameDuration);close(l.outPoint,(i+1)*c.frameDuration);
      assert.ok(!l.audioEnabled);
      if(preset.id==='flashBlock'){
        assert.equal(l.property('ADBE Mask Parade').numProperties,1);
        assert.equal(fx(l).property(1).property(11).value,3);
      }else if(preset.id==='invertStrobe'){
        assert.equal(!!fx(l).property('ADBE Motion Blur'),i<3);
        assert.equal(!!fx(l).property('ADBE Invert'),i===0||i===3);
        assert.equal(!!fx(l).property('ADBE Tint'),i===2);
      }else assert.ok(transform(l,'Scale').value[0]>100);
    }
  });
}
for(const [style,w,h,cols,rows] of [['Scatter',1920,1080,7,4],['Diagonal',1080,1920,4,7],['Center Ripple',1080,1080,4,4],['Spiral',2560,1080,9,4],['Snake',853,1281,4,6]]){
 test('Grid Reveal '+style+' fits '+w+'x'+h,()=>{
  const e=host(),{c}=e.shots(30,w,h);
  const r=e.call('transitionApply',{options:{id:'gridReveal',style,frames:24}});
  assert.ok(r.ok,JSON.stringify(r));
  const top=c.layer(1),seq=top.source, incoming=seq.layer('Grid / Incoming'),outgoing=seq.layer('Grid / Outgoing');
  const masks=incoming.property('ADBE Mask Parade');
  assert.equal(masks.numProperties,cols*rows);
  let area=0;
  for(const m of masks.children){
    const v=m.property('ADBE Mask Shape').value.vertices;
    area+=(v[2][0]-v[0][0])*(v[2][1]-v[0][1]);
    const opacity=m.property('ADBE Mask Opacity');
    assert.equal(opacity.keyValue(1),0);assert.equal(opacity.keyValue(2),100);
  }
  assert.equal(area,w*h);
  assert.equal(seq.layer('Grid / Lines').property('ADBE Root Vectors Group').numProperties,cols+rows-2);
  assert.equal(seq.layer(1).source.file.name,'flash-grid.wav');
  close(expressionAt(incoming.property('ADBE Time Remapping'),incoming,c,0),4);
  close(expressionAt(outgoing.property('ADBE Time Remapping'),outgoing,c,seq.duration*.9),4-c.frameDuration);
 });
}
test('Grid styles produce five distinct orders and account for anamorphic pixels',()=>{
  const data=require('node:vm').runInNewContext(require('node:fs').readFileSync('src/lib/transition-data.js','utf8')+';GoatFXTransitionData');
  const orders=data.gridStyles.map(style=>data.gridLayout(1440,1080,4/3,4,style).cells.map(cell=>cell.id).join(','));
  assert.equal(new Set(orders).size,5);
  assert.equal(orders[0].split(',').length,28);
});
test('Grid Reveal rejects invalid settings and cleans up failed masks',()=>{
  const {e,c}=setup(), count=e.items.length;
  const apply=opts=>e.call('transitionApply',{options:{id:'gridReveal',frames:24,...opts}});
  for(const opts of [{density:9},{style:'Other'},{lines:0},{target:'layers'}])assert(!apply(opts).ok);
  e.failOn='ADBE Mask Atom';
  assert(!apply({}).ok);
  assert.equal(c.numLayers,2);assert.equal(e.items.length,count);
  e.failOn=null;
  assert.ok(apply({lines:false,amount:0,sound:false}).ok);
  assert.equal(c.layer(1).source.numLayers,2);
});

for(const preset of catalog.filter(p=>p.scan)){
 test(preset.name+' flashes across CUT with editable gates and soft print',()=>{
   const {e,c}=setup();
   const r=e.call('transitionApply',{options:{id:preset.id,frames:16,amount:72,sound:false}});
   assert.ok(r.ok,JSON.stringify(r));
   const seq=c.layer(1).source;
   close(seq.duration,16*c.frameDuration);
   close(seq.layer('Film gate / 8').outPoint,8*c.frameDuration);
   close(seq.layer('Film gate / 9').inPoint,8*c.frameDuration);
   assert.equal(transform(seq.layer('Film gate / 8'),'Opacity').value,72);
   assert.equal(seq.layer('Film number / 12').property('ADBE Text Properties').property('ADBE Text Document').value.text,'00A');
   assert.ok(!seq.layer('Film gate / 16'));
 });
}
