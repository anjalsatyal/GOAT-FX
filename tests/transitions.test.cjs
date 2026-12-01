const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),acorn=require('acorn');
const {transitionEnvironment}=require('./transition-mock.cjs');const {properties}=require('./ae-mock.cjs');const data=require('../src/lib/transition-data.js');
const defaults={id:'punch',duration:.4,strength:35,direction:'left',color:'FFF3E0',handles:'hold',sourceMode:'shots'};
function host(){const e=transitionEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);e.call=(command,options=defaults)=>JSON.parse(e.context.$.global.GoatFXCEP.dispatch(encodeURIComponent(JSON.stringify({command,args:{options}}))));return e;}
function expr(p,time){
 let parent=p.parent;while(parent&&parent.matchName!=='Layer')parent=parent.parent;
 const layer=parent&&parent.owner,comp=layer&&layer.containingComp;
 const marker=layer&&layer.property('ADBE Marker');
 const markerKey=name=>{const key=marker.keys.find(k=>k.value.comment===name);if(!key)throw Error('Missing marker');return {time:key.time};};
 return p.expression?vm.runInNewContext(p.expression,{time,createPath:vertices=>({vertices}),value:p.value,
  inPoint:layer&&layer.inPoint,outPoint:layer&&layer.outPoint,thisLayer:{marker:{key:markerKey}},thisComp:{frameDuration:comp&&comp.frameDuration}}):p.valueAtTime(time);
}
function finite(v){if(typeof v==='number')assert(Number.isFinite(v));else if(Array.isArray(v))v.forEach(finite);else if(v&&v.vertices)v.vertices.forEach(finite);}
for(const preset of data.catalog)test('native '+preset[1]+' builds editable treatment and preserves original shots/audio',()=>{const e=host(),{c,a,b}=e.shots();a.property('ADBE Transform Group').property('ADBE Position').setValueAtTime(1,[900,500]);const before=JSON.stringify(properties(a.groups).map(p=>[p.matchName,p.value,p.keys,p.expression]));const result=e.call('transitionApply',Object.assign({},defaults,{id:preset[0]}));assert(result.ok,JSON.stringify(result));assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(c.numLayers,3);assert.equal(c.layer(1).name,'Transition / '+preset[1]);assert.equal(a.inPoint,0);assert.equal(a.outPoint,4);assert.equal(b.inPoint,4);assert.equal(b.audioEnabled,true);assert.equal(JSON.stringify(properties(a.groups).map(p=>[p.matchName,p.value,p.keys,p.expression])),before);const root=c.layer(1),comp=root.source;assert.equal(root.audioEnabled,false);assert.equal(root.inPoint,3.8);assert.equal(root.outPoint,4.2);assert.equal(e.items.length,7);assert(comp.layer('Opaque transition backing'));assert.equal(comp.layer('A / outgoing').source.layer(1).audioEnabled,false);
 for(const item of e.items)if(item._layers)for(const layer of item._layers)for(const p of properties(layer.groups))if(p.expression){acorn.parse(p.expression,{ecmaVersion:3});for(const t of [root.inPoint,4,root.outPoint-c.frameDuration])finite(expr(p,t));}
 const incoming=comp.layer('B / incoming'),start=expr(incoming.property('ADBE Transform Group').property('ADBE Opacity'),root.inPoint),end=expr(incoming.property('ADBE Transform Group').property('ADBE Opacity'),root.outPoint-c.frameDuration);assert.equal(end,100);if(!/^(circle|ripple|ink|paper|burn|luma|split)$/.test(preset[0]))assert.equal(start,0);
});
test('27 distinct treatments have meaningful branches and validated shared motion/geometry',()=>{assert.equal(data.catalog.length,27);assert.equal(new Set(data.catalog.map(p=>p[0])).size,27);for(const kind of ['circle','ripple','ink','paper','burn'])for(const p of [0,.25,.5,.75,1])for(const dir of ['left','right','up','down'])finite(data.geometry(kind,p,1080,1920,1,dir,10));assert.notDeepEqual(data.geometry('ink',.5,1920,1080,1,'left'),data.geometry('circle',.5,1920,1080,1,'left'));assert.notDeepEqual(data.motion('spin',.5,.35,'left'),data.motion('whip',.5,.35,'left'));assert.throws(()=>data.validate({...defaults,id:'unknown'}));assert.throws(()=>data.validate({...defaults,color:'0);evil()'}));});
test('frame-aligned windows at 24/30/60fps and 1080/4K portrait landscape; endpoints are clean',()=>{for(const fps of [24,30,60])for(const [w,h] of [[1920,1080],[1080,1920],[3840,2160],[2160,3840]]){const e=host(),{c}=e.shots(fps,w,h);const r=e.call('transitionInspect',{...defaults,duration:.43});assert(r.ok,JSON.stringify(r));assert.equal(r.value.frames,Math.round(.43*fps));assert(Math.abs(r.value.start*fps-Math.round(r.value.start*fps))<1e-8);assert(e.call('transitionApply',{...defaults,id:'spin',duration:.43}).ok);const root=c.layer(1),b=root.source.layer('B / incoming');assert(Math.abs(expr(b.property('ADBE Transform Group').property('ADBE Rotate Z'),root.outPoint-c.frameDuration))<1e-8);assert(Math.abs(expr(b.property('ADBE Transform Group').property('ADBE Scale'),root.outPoint-c.frameDuration)[0]-100)<1e-8);}});
test('short source handles are explicitly reported and held only on generated copies; strict mode aborts',()=>{const e=host(),{a,b,c}=e.shots();a.source.duration=4;b.startTime=4;const r=e.call('transitionInspect');assert(r.ok);assert.equal(r.value.held.length,2);const before=e.items.length;assert.equal(e.call('transitionApply',{...defaults,handles:'strict'}).ok,false);assert.equal(e.items.length,before);assert(e.call('transitionApply').ok);assert.equal(a.timeRemapEnabled,false);assert.equal(b.timeRemapEnabled,false);for(const name of ['A / outgoing','B / incoming']){const copy=c.layer(1).source.layer(name).source.layer(1),p=copy.property('ADBE Time Remapping');assert(copy.timeRemapEnabled);for(const t of [3.8,4,4.2]){const n=expr(p,t);assert(n>=0);assert(n<copy.source.duration);}}});
test('validation rejects unsafe selections, dependencies, gaps and overlaps before creating resources',()=>{for(const mutate of [({a})=>a.locked=true,({a})=>a.threeDLayer=true,({a})=>a.parent={},({a})=>a.timeRemapEnabled=true,({a})=>a.stretch=50,({a})=>a.hasTrackMatte=true,({a})=>a.blendingMode=2,({a})=>a.enabled=false,({a})=>a.source.footageMissing=true,({a})=>a.outPoint-=.1,({b})=>b.inPoint-=.2,({a})=>a.property('ADBE Transform Group').property('ADBE Position').expressionEnabled=true&&Boolean(a.property('ADBE Transform Group').property('ADBE Position').expression='[0,0]')]){const e=host(),shots=e.shots();mutate(shots);const count=e.items.length;assert.equal(e.call('transitionApply').ok,false);assert.equal(e.items.length,count);assert.equal(shots.c.numLayers,2);}});
test('invalid explicit pairs, no active comp and invalid durations are rejected',()=>{
 const e=host(),{c,a,b}=e.shots();const text=c.layers.addText('Title');text.selected=false;text.moveBefore(a);
 assert.equal(e.call('transitionApply').ok,false);text.remove();
 assert.equal(e.call('transitionApply',{...defaults,duration:20}).ok,false);
 e.project.activeItem=null;assert.equal(e.call('transitionApply').ok,false);
});
test('failure removes all generated folders and comps; no source properties are touched',()=>{for(const failure of ['copy','effect','order']){const e=host(),{c,a,b}=e.shots(),count=e.items.length;if(failure==='copy')e.failCopy=true;if(failure==='effect')e.unavailable.add('ADBE Gaussian Blur 2');if(failure==='order')e.failOrder=true;assert.equal(e.call('transitionApply').ok,false);assert.equal(e.items.length,count);assert.equal(c.numLayers,2);assert.equal(a.audioEnabled,true);assert.equal(b.audioEnabled,true);}});
test('duplicate application is rejected; remove is scoped and preserves reused generated resources',()=>{const e=host(),{c,a,b}=e.shots();assert(e.call('transitionApply').ok);const root=c.layer(1),folder=root.source.parentFolder;a.selected=b.selected=true;root.selected=false;const count=e.items.length;assert.equal(e.call('transitionApply').ok,false);assert.equal(e.items.length,count);a.selected=b.selected=false;root.selected=true;const external=e.project.items.addComp('Reused',1920,1080,1,10,30);external.layers.add(root.source);assert(e.call('transitionRemove').ok);assert.equal(c.numLayers,2);assert(e.items.includes(folder));assert(e.items.includes(external.layer(1).source));});
test('remove without external users deletes only its private resources and leaves the sources',()=>{const e=host(),{c}=e.shots(),count=e.items.length;assert(e.call('transitionApply').ok);assert(e.call('transitionRemove').ok);assert.equal(c.numLayers,2);assert.equal(e.items.length,count);assert.equal(e.call('transitionRemove').ok,false);assert.equal(e.begins,e.ends);});

test('motion overscan covers the frame during whips and spins in portrait and landscape',()=>{for(const aspect of [16/9,9/16])for(const id of ['whip','spin'])for(const dir of ['left','right','up','down'])for(const p of [.1,.25,.5,.75,.9]){const m=data.motion(id,p,1,dir,aspect);for(const side of ['a','b']){const angle=-m[side+'r']*Math.PI/180;for(const x of [-.5,.5])for(const y of [-.5,.5]){const px=(x-m[side+'x'])*aspect,py=y-m[side+'y'],lx=(px*Math.cos(angle)-py*Math.sin(angle))/m[side+'s'],ly=(px*Math.sin(angle)+py*Math.cos(angle))/m[side+'s'];assert(Math.abs(lx)<=aspect*.5+1e-7);assert(Math.abs(ly)<=.5+1e-7);}}}});

test('peak marker is placed exactly at the playhead, including non-frame-aligned times',()=>{
 for(const fps of [24,30,60])for(const peak of [3.91,4,4.07321]){
  const e=host(),{c}=e.shots(fps);c.time=peak;
  const inspect=e.call('transitionInspect');assert(inspect.ok,JSON.stringify(inspect));assert.equal(inspect.value.cut,peak);
  assert(e.call('transitionApply',{...defaults,id:'flash'}).ok);
  const root=c.layer(1),marker=root.property('ADBE Marker'),remap=root.property('ADBE Time Remapping');
  assert.equal(marker.keyValue(1).comment,'CUT');assert.equal(marker.keyTime(1),peak);assert.equal(root.timeRemapEnabled,true);
  assert.equal(remap.numKeys,2,'Keep native Time Remap keys so AE does not disable the property');assert.equal(remap.canSetExpression,true);assert.equal(remap.expressionEnabled,true);
  assert(Math.abs(expr(remap,peak)-peak)<1e-9);
  const flash=root.source.layer('Flash color').property('ADBE Transform Group').property('ADBE Opacity');
  assert(Math.abs(expr(flash,expr(remap,peak))-Math.min(100,(25+65*.35)*2))<1e-7,'flash must be at its maximum exactly at the marker');
 }
});

test('dragging CUT and trimming either edge retimes the precomp while keeping the peak on CUT',()=>{
 const e=host(),{c,a,b}=e.shots();assert(e.call('transitionApply').ok);const root=c.layer(1),remap=root.property('ADBE Time Remapping'),markers=root.property('ADBE Marker');
 const sourceStart=root.inPoint,sourceEnd=root.outPoint-c.frameDuration,sourcePeak=c.time;
 markers.keys[0].time=4.1;assert(Math.abs(expr(remap,4.1)-sourcePeak)<1e-9);
 root.inPoint=2;root.outPoint=7;
 assert(Math.abs(expr(remap,root.inPoint)-sourceStart)<1e-9);
 assert(Math.abs(expr(remap,4.1)-sourcePeak)<1e-9);
 assert(Math.abs(expr(remap,root.outPoint-c.frameDuration)-sourceEnd)<1e-9);
 let previous=-Infinity;for(let i=0;i<=100;i++){const t=root.inPoint+(root.outPoint-root.inPoint-c.frameDuration)*i/100,n=expr(remap,t);assert(n>=previous-1e-9);previous=n;}
 root.name='Renamed clip';root.source.name='Renamed precomp';assert(Math.abs(expr(remap,4.1)-sourcePeak)<1e-9);
 root.inPoint+=1;root.outPoint+=1;root.startTime+=1;markers.keys[0].time+=1;
 assert(Math.abs(expr(remap,5.1)-sourcePeak)<1e-9,'moving the clip must move its peak');
 assert.equal(a.inPoint,0);assert.equal(a.outPoint,4);assert.equal(b.inPoint,4);assert.equal(a.audioEnabled,true);assert.equal(b.audioEnabled,true);
});

test('missing or out-of-range CUT markers and very short trims never sample outside the source treatment',()=>{
 const e=host(),{c}=e.shots();assert(e.call('transitionApply').ok);const root=c.layer(1),remap=root.property('ADBE Time Remapping'),markers=root.property('ADBE Marker');
 for(const markerTime of [-10,20]){markers.keys[0].time=markerTime;for(const t of [root.inPoint,4,root.outPoint]){const n=expr(remap,t);assert(Number.isFinite(n));assert(n>=3.8-1e-8&&n<=4.2-c.frameDuration+1e-8);}}
 markers.keys=[];assert(Number.isFinite(expr(remap,4)));
 root.outPoint=root.inPoint+c.frameDuration;assert(Number.isFinite(expr(remap,root.inPoint)));
});

test('shared transition progress and remapping keep the peak at one half',()=>{
 assert.equal(data.progressAt(4,3,4,9),.5);assert.equal(data.progressAt(3,3,4,9),0);assert.equal(data.progressAt(9,3,4,9),1);
 assert.equal(data.clipTime(6,2,10,6,1/30,3.8,4,4.2-1/30),4);
 for(const duration of [.08,.4,2,5]){const e=host(),{c}=e.shots();c.time=4;const r=e.call('transitionInspect',{...defaults,duration});assert(r.ok,JSON.stringify(r));assert(r.value.frames>=3);}
});

test('preview context reads comp dimensions and FPS without changing the project',()=>{
 const e=host(),{c}=e.shots(60,1080,1920),count=e.items.length;
 const r=e.call('transitionContext');assert(r.ok);assert.deepEqual(r.value,{width:1080,height:1920,fps:60});
 assert.equal(e.items.length,count);assert.equal(e.begins,0);assert.equal(c.numLayers,2);
});

test('built logo pixels are embedded so luminance previews remain origin-clean',()=>{
 const source=fs.readFileSync('dist/cep/GoatFX/transitions.js','utf8');
 assert(!source.includes('__GOAT_FX_TRANSITION_LOGO__'));
 const embedded=/logoData='data:image\/png;base64,([^']+)'/.exec(source);assert(embedded,'logo must be embedded');
 assert(Buffer.from(embedded[1],'base64').equals(fs.readFileSync('cep/assets/goat-fx-logo-v1.png')));
});

test('Apply auto-detects the edit with no selection, one shot or a title selected',()=>{
 for(const mode of ['none','outgoing','incoming','title','unrelated']) {
  const e=host(),{c,a,b}=e.shots();a.selected=b.selected=false;
  if(mode==='outgoing')a.selected=true;if(mode==='incoming')b.selected=true;
  let title;if(mode==='title'){title=c.layers.addText('Title');title.moveBefore(b);title.selected=true;}
  if(mode==='unrelated'){const elsewhere=c.layers.add(a.source);elsewhere.inPoint=6;elsewhere.outPoint=9;elsewhere.selected=true;}
  const r=e.call('transitionApply');assert(r.ok,mode+': '+JSON.stringify(r));
  const root=c._layers.find(l=>l.name==='Transition / Punch Zoom');assert(root);
  assert.equal(root.property('ADBE Marker').keyTime(1),4);
  assert.equal(a.inPoint,0);assert.equal(a.outPoint,4);assert.equal(b.inPoint,4);
  if(title)assert(title.index<root.index,'title must remain above the transition');
 }
});

test('automatic edit detection fails clearly away from an edit and does not skip unsafe clips',()=>{
 for(const mode of ['away','locked','ambiguous']) {
  const e=host(),{c,a,b}=e.shots();a.selected=b.selected=false;const before=e.items.length;
  if(mode==='away')c.time=2;
  if(mode==='locked')a.locked=true;
  if(mode==='ambiguous'){
   const x=c.layers.add(a.source),y=c.layers.add(b.source);x.inPoint=0;x.outPoint=4;y.inPoint=4;y.outPoint=9;x.selected=y.selected=false;
  }
  const result=e.call('transitionApply');assert.equal(result.ok,false,mode);
  assert.equal(e.items.length,before);
  assert(result.notices.join(' ').includes(mode==='away'?'No adjoining':mode==='locked'?'Unlock':'More than one'));
 }
});

for(const preset of data.catalog)test('whole-scene '+preset[1]+' applies to animated graphics away from a footage cut',()=>{
 const e=host(),c=e.project.activeItem;c.time=6.5;c.workAreaDuration=3.2;
 const bg=c.layers.addShape();bg.name='Background';bg.label=1;bg.locked=true;
 const title=c.layers.addText('Layered scene');title.name='Title';title.label=9;title.inPoint=5.1;title.outPoint=10;title.parent=bg;title.threeDLayer=true;
 const source=title.property('ADBE Text Properties').property('ADBE Text Document');source.expression='value';source.expressionEnabled=true;
 const position=title.property('ADBE Transform Group').property('ADBE Position');position.setValueAtTime(6,[100,200]);
 const before=JSON.stringify(properties(title.groups).map(p=>[p.matchName,p.value,p.keys,p.expression]));
 title.selected=bg.selected=false;
 const o={...defaults,id:preset[0]};delete o.sourceMode; // New clients default to full composition.
 const result=e.call('transitionApply',o);assert(result.ok,JSON.stringify(result));assert.equal(c.numLayers,3);
 const root=c.layer(1),beforeShot=root.source.layer('A / outgoing').source.layer(1),afterShot=root.source.layer('B / incoming').source.layer(1),snapshot=beforeShot.source;
 assert.equal(root.property('ADBE Marker').keyTime(1),6.5);assert.equal(afterShot.source,snapshot);
 assert.equal(snapshot.numLayers,2);assert(snapshot.layer('Title'));assert(snapshot.layer('Background'));
 assert.equal(snapshot.layer('Title').parent,snapshot.layer('Background'));assert.equal(snapshot.layer('Title').threeDLayer,true);
 assert.equal(snapshot.layer('Title').property('ADBE Text Properties').property('ADBE Text Document').expression,'value');
 assert.equal(bg.locked,true);assert.equal(title.parent,bg);assert.equal(title.threeDLayer,true);assert.equal(c.workAreaDuration,3.2);
 assert.equal(JSON.stringify(properties(title.groups).map(p=>[p.matchName,p.value,p.keys,p.expression])),before);
 assert(Math.abs(expr(beforeShot.property('ADBE Time Remapping'),6.7)-(6.5-c.frameDuration))<1e-8);
 assert.equal(expr(afterShot.property('ADBE Time Remapping'),6.3),6.5);
 assert.equal(e.project.activeItem,c);assert.equal(c.time,6.5);assert.equal(root.audioEnabled,false);
 const resources=e.items.length;assert.equal(e.call('transitionApply',o).ok,false);assert.equal(e.items.length,resources);
 assert(e.call('transitionRemove').ok);assert.equal(c.numLayers,2);assert.equal(e.items.length,1);
});

test('whole-scene mode accepts staggered title/background cuts with any selection',()=>{
 for(const selection of ['none','one','two','all']) {
  const e=host(),c=e.project.activeItem;c.time=6.5;c.workAreaDuration=3.2;
  const layers=[];
  for(const [name,start,end] of [['BG 1',0,3.1],['BG 2',3.1,5.1],['BG 3',5.1,10],['Title 1',0,1.8],['Title 2',3.1,5.1],['Title 3',5.1,6.5],['Title 4',6.5,10]]){
   const l=name.startsWith('BG')?c.layers.addShape():c.layers.addText(name);l.name=name;l.inPoint=start;l.outPoint=end;l.selected=false;layers.push(l);
  }
  if(selection==='one')layers[6].selected=true;
  if(selection==='two')layers[0].selected=layers[6].selected=true;
  if(selection==='all')for(const l of layers)l.selected=true;
  const o={...defaults,sourceMode:'composition'},inspect=e.call('transitionInspect',o);
  assert(inspect.ok,JSON.stringify(inspect));assert.equal(inspect.value.scope,'composition');assert.equal(inspect.value.cut,6.5);
  assert(e.call('transitionApply',o).ok,selection);assert.equal(c.numLayers,8);assert.equal(c.layer(1).property('ADBE Marker').keyTime(1),6.5);
 }
});

test('whole-scene application failures remove all private resources and leave graphics intact',()=>{
 for(const failure of ['copy','effect','order']) {
  const e=host(),c=e.project.activeItem;c.time=6.5;const title=c.layers.addText('Keep me');title.locked=true;title.selected=false;
  const count=e.items.length;
  if(failure==='copy')e.failCopy=true;if(failure==='effect')e.unavailable.add('ADBE Gaussian Blur 2');if(failure==='order')e.failOrder=true;
  const result=e.call('transitionApply',{...defaults,sourceMode:'composition'});assert.equal(result.ok,false,failure);
  assert.equal(e.items.length,count);assert.equal(c.numLayers,1);assert.equal(title.locked,true);assert.equal(title.property('ADBE Text Properties').property('ADBE Text Document').value.text,'Keep me');
  assert.equal(e.begins,e.ends);
 }
});

test('whole-scene snapshots exclude previous generated overlays and clean up independently',()=>{
 const e=host(),c=e.project.activeItem;c.layers.addText('Scene');c.time=3;
 const o={...defaults,sourceMode:'composition'};assert(e.call('transitionApply',o).ok);const first=c.layer(1);
 c.time=6.5;assert(e.call('transitionApply',o).ok);const second=c.layer(1),snapshot=second.source.layer('A / outgoing').source.layer(1).source;
 assert.equal(snapshot.numLayers,1);assert.equal(snapshot.layer(1).property('ADBE Text Properties').property('ADBE Text Document').value.text,'Scene');
 second.selected=false;first.selected=true;assert(e.call('transitionRemove').ok);
 assert(second.containingComp===c);assert.equal(c.numLayers,2);
 for(const l of c._layers)l.selected=l===second;assert(e.call('transitionRemove').ok);assert.equal(e.items.length,1);assert.equal(c.numLayers,1);
});

test('whole-scene transition participates in Solo without changing the original Solo flags',()=>{
 const e=host(),c=e.project.activeItem;c.time=6.5;const title=c.layers.addText('Solo scene');title.solo=true;
 assert(e.call('transitionApply',{...defaults,sourceMode:'composition'}).ok);
 assert.equal(title.solo,true);assert.equal(c.layer(1).solo,true);
 const snapshot=c.layer(1).source.layer('A / outgoing').source.layer(1).source;
 assert.equal(snapshot.layer('Text').solo,true);
});


test('seven light flashes have distinct, bounded profiles and clean endpoints',()=>{
 const flashes=data.catalog.filter(p=>data.isLightFlash(p[0]));assert.equal(flashes.length,7);
 const signatures=[];
 for(const [id] of flashes){
  const samples=[];
  for(let i=0;i<=100;i++){
   const p=i/100,parts=data.lightProfile(id,p,.8,'FFEEDD');assert(parts.length>0);
   for(const part of parts){assert(part.alpha>=0&&part.alpha<=1);if(i===0||i===100)assert.equal(part.alpha,0);if(part.kind!=='full')finite(data.lightGeometry(part,1080,1920));}
   samples.push(parts.map(part=>[part.alpha,part.cx,part.cy,part.rx,part.ry,part.color]));
  }
  signatures.push(JSON.stringify(samples));
 }
 assert.equal(new Set(signatures).size,7);
 assert(data.lightProfile('lightDouble',.35,1)[0].alpha>data.lightProfile('lightDouble',.5,1)[0].alpha*5);
 assert(data.lightProfile('lightStrobe',.5,1)[0].alpha>data.lightProfile('lightStrobe',.375,1)[0].alpha*5);
});
test('native light overlays match shared opacity profiles and stay editable after retiming',()=>{
 for(const [id,name] of data.catalog.filter(p=>data.isLightFlash(p[0]))){
  const e=host(),{c}=e.shots();assert(e.call('transitionApply',{...defaults,id}).ok);
  const root=c.layer(1),parts=data.lightProfile(id,.5,defaults.strength/100,defaults.color);
  for(let i=0;i<parts.length;i++){
   const layer=root.source.layer('Light flash / '+name+' / '+(i+1));assert(layer);assert.equal(layer.blendingMode,3);
   const opacity=layer.property('ADBE Transform Group').property('ADBE Opacity');assert(opacity.expressionEnabled);
   for(const p of [0,.25,.35,.5,.65,.75,1]){
    const end=root.outPoint-c.frameDuration,time=p<=.5?root.inPoint+(c.time-root.inPoint)*p*2:c.time+(end-c.time)*(p-.5)*2;
    assert(Math.abs(expr(opacity,time)-data.lightProfile(id,p,defaults.strength/100,defaults.color)[i].alpha*100)<1e-6,id+' opacity at '+p);
   }
  }
 }
});


test('transition intensity is doubled at the same strength while opacity stays valid',()=>{
 const strength=.35,punch=data.motion('punch',.5,strength,'left',16/9);
 assert(Math.abs((punch.as-1)-.175)<1e-9);assert(Math.abs(punch.blur-15.4)<1e-9);
 assert(Math.abs(data.motion('flash',.5,strength,'left').flash-.955)<1e-9);
 assert(Math.abs(data.lightProfile('lightWhite',.5,strength)[0].alpha-1)<1e-9);
 assert.equal(data.motion('flash',.5,1,'left').flash,1);
 assert(data.motion('dissolve',.25,strength,'left').bo<.01,'Simple fades have a stronger hand-off');
 for(const [id] of data.catalog)for(const p of [0,.1,.25,.5,.75,.9,1]){
  const m=data.motion(id,p,1,'left',9/16);finite(Object.values(m));
  assert(m.ao>=0&&m.ao<=1&&m.bo>=0&&m.bo<=1&&m.flash<=1);
 }
 const e=host(),{c}=e.shots();assert(e.call('transitionApply',{...defaults,id:'defocus'}).ok);
 const layer=c.layer(1).source.layer('A / outgoing'),blur=layer.property('ADBE Effect Parade').property(1).property(1);
 assert(Math.abs(expr(blur,c.time)-44*defaults.strength/100*2)<1e-8,'Native blur receives the same doubled intensity');
});

test('transitions tagged before the rename still protect their timeline range and can be removed',()=>{
 for(const previous of [['EDIT','SUITE'].join(' '),['Boka','Choda'].join('')]){
  const e=host(),{c}=e.shots();
  assert(e.call('transitionApply').ok);
  const root=c.layer(1);
  root.comment=root.comment.replace('GOAT FX',previous);
  for(const item of e.items)if(item.comment)item.comment=item.comment.replace('GOAT FX',previous);
  assert.equal(e.call('transitionInspect').ok,false);
  assert(e.call('transitionRemove').ok);
  assert.equal(c.numLayers,2);
 }
});
