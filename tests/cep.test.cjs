const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {makeEnvironment}=require('./ae-mock.cjs');
function host(){const e=makeEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);e.call=(command,args={})=>JSON.parse(e.context.$.global.GoatFXCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));return e;}
test('CEP excludes the retired Documentary commands and bundle files',()=>{
 const e=host();
 for(const command of ['documentary','documentaryRead','documentaryContext','documentaryOpen']){
  const reply=e.call(command);
  assert.equal(reply.ok,false);
  assert.match(JSON.stringify(reply),/Unknown panel command/);
 }
 assert.equal(e.begins,0);
 for(const file of ['documentary.js','documentary-data.js']){
  assert.equal(fs.existsSync('dist/cep/GoatFX/'+file),false);
 }
});
test('CEP creates all 12 format, resolution and frame-rate combinations',()=>{
 for(const format of ['vertical','youtube']) for(const resolution of ['1080','4k']) for(const frameRate of [24,30,60]) {
  const e=host(),r=e.call('action',{id:'New Composition',name:'Social video',duration:10,compSettings:{format,resolution,frameRate}});
  assert(r.ok,JSON.stringify(r));const comp=e.project.activeItem;
  const dimensions=resolution==='4k'?[3840,2160]:[1920,1080];if(format==='vertical')dimensions.reverse();
  assert.deepEqual([comp.width,comp.height],dimensions);assert.equal(comp.frameRate,frameRate);assert.equal(comp.duration,10);assert.equal(e.begins,1);assert.equal(e.ends,1);
 }
});
test('CEP rejects invalid comp choices and durations without creating a comp',()=>{
 for(const settings of [{format:'square'},{resolution:'720'},{frameRate:25},{duration:0.001}]) {
  const e=host(),count=e.items.length,compSettings=Object.assign({format:'vertical',resolution:'4k',frameRate:60},settings);
  const r=e.call('action',{id:'New Composition',name:'Invalid',duration:settings.duration||10,compSettings});
  assert.equal(r.ok,false);assert.equal(e.items.length,count);assert.equal(e.begins,e.ends);assert(r.notices.length);
 }
});
test('CEP initializes all presets and shared settings without creating a ScriptUI window',()=>{const e=host(),r=e.call('init');assert(r.ok);assert.equal(r.value.catalog.length,23);assert.equal(r.value.shortcuts.length,12);assert.equal(r.value.options.duplicate,true);assert.equal(e.begins,0);});
test('CEP starts and later refreshes when After Effects invalidates project or composition handles', () => {
  for (const [objectName, property] of [['app', 'project'], ['project', 'activeItem'], ['comp', 'frameRate'], ['comp', 'selectedLayers']]) {
    const e = host(), comp = e.project.activeItem;
    const object = {app: e.context.app, project: e.project, comp}[objectName];
    const original = Object.getOwnPropertyDescriptor(object, property) ||
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(object), property);
    let unavailable = true;
    Object.defineProperty(object, property, {configurable: true, get() {
      if (unavailable) throw new ReferenceError('Object is invalid');
      return original.get ? original.get.call(this) : original.value;
    }});
    const startup = e.call('init');
    assert.equal(startup.ok, true, JSON.stringify(startup));
    assert.equal(startup.value.shortcuts.length, 12);
    assert.deepEqual(e.call('status').value, {status: startup.value.status, fps: 30});
    assert.match(startup.value.status, /Composition unavailable/);
    unavailable = false;
    const recovered = e.call('status').value;
    assert.match(recovered.status, / selected$/);
    assert.equal(recovered.fps, comp.frameRate);
    assert.equal(e.begins, 0);
  }
});
test('CEP direct application modifies selected text, preserves wording, and uses one undo group',()=>{const e=host(),layer=e.project.activeItem.layers.addText('Original');const o=e.call('init').value.options;o.preset='bounce';const r=e.call('studio',{options:o,kind:'apply',direct:true});assert(r.ok,JSON.stringify(r));assert.equal(e.project.activeItem.numLayers,1);assert.equal(layer.property('ADBE Text Properties').property('ADBE Text Document').value.text,'Original');assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(r.value.count,1);});
test('CEP direct application rejects no selection, locked selection and protected expressions',()=>{for(const mode of ['empty','locked','expression']){const e=host(),o=e.call('init').value.options;if(mode!=='empty'){const l=e.project.activeItem.layers.addText('Protect');l.locked=mode==='locked';if(mode==='expression')l.property('ADBE Text Properties').property('ADBE Text Document').expression='value';}o.preset='decoder';const r=e.call('studio',{options:o,kind:'apply',direct:true});assert.equal(r.ok,false);assert(r.notices.length);assert.equal(e.project.activeItem.numLayers,mode==='empty'?0:1);assert.equal(e.begins,e.ends);}});
test('CEP host errors and warnings cross as data, not native alerts or host objects',()=>{const e=host();const r=e.call('action',{id:'New Composition',name:'',duration:10,presetIndex:0});assert.equal(r.ok,false);assert(r.notices[0].includes('composition name'));assert.equal(e.alerts.length,0);const success=e.call('action',{id:'New Composition',name:'Test',duration:10,presetIndex:0});assert(success.ok);assert.deepEqual(success.value,{name:'Test'});});
test('CEP strings are data and malformed commands do not execute code',()=>{const e=host(),o=e.call('init').value.options;o.text='Quotes " \\ and \n $.global.hacked=true; 🐈';const r=e.call('studio',{options:o,kind:'create'});assert(r.ok,JSON.stringify(r));assert.equal(e.context.$.global.hacked,undefined);assert.equal(e.call('constructor').ok,false);assert.equal(JSON.parse(e.context.$.global.GoatFXCEP.dispatch('%bad')).ok,false);});
test('CEP favorites, saved presets, and dashboard persistence reuse existing settings',()=>{const e=host(),o=e.call('init').value.options;assert(e.call('favorite',{id:'bounce'}).ok);assert(e.call('savePreset',{name:'Saved',options:o}).ok);assert(e.call('shortcuts',{ids:['Fade In','missing','Fade In']}).ok);const r=e.call('init').value;assert.equal(r.library.length,24);assert.equal(r.library.find(p=>p.id==='bounce').favorite,true);assert.deepEqual(r.shortcuts,['Fade In']);});
test('CEP exact preview is replaceable and close removes only its temporary comp',()=>{const e=host(),o=e.call('init').value.options;assert(e.call('studio',{options:o,kind:'preview'}).ok);assert.equal(e.items.length,2);assert(e.call('studio',{options:o,kind:'preview'}).ok);assert.equal(e.items.length,2);assert(e.call('closePreview').ok);assert.equal(e.items.length,1);});
test('browser bridge queues host calls and quotes encoded payloads safely',async()=>{const calls=[],window={__adobe_cep__:{},GoatFXBuild:{id:'queue-test',hostId:'queue-test'}};function CSInterface(){}CSInterface.prototype.evalScript=(script,callback)=>{if(script.indexOf(' ? "ready" : "reload"')>=0)callback('ready');else calls.push({script,callback});};const context=vm.createContext({window,CSInterface,Promise,JSON,encodeURIComponent});vm.runInContext(fs.readFileSync('cep/bridge.js','utf8'),context);const first=window.GoatFXBridge.call('studio',{text:'";evil();\n🐈'}),second=window.GoatFXBridge.call('status');await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert(!calls[0].script.includes('evil();'));new vm.Script(calls[0].script);calls[0].callback('{"ok":true,"value":1}');assert.equal((await first).value,1);await new Promise(r=>setImmediate(r));assert.equal(calls.length,2);calls[1].callback('EvalScript error.');await assert.rejects(second,/bridge did not respond/);});

test('browser bridge reloads a lost host and never repeats an edit with an ambiguous response', async () => {
  const e = host(), global = e.context.$.global, engine = global.GoatFXCEP;
  const window = {__adobe_cep__: {}, GoatFXBuild: {hostId: engine.version}};
  let loads = 0, loseReply = false;
  e.context.$.evalFile = () => { loads++; global.GoatFXCEP = engine; };
  e.context.File = function () {};
  function CSInterface() {}
  CSInterface.prototype.getSystemPath = () => '/path with spaces';
  CSInterface.prototype.evalScript = (script, callback) => {
    const reply = vm.runInContext(script, e.context);
    callback(loseReply ? 'EvalScript error.' : reply);
  };
  vm.runInNewContext(fs.readFileSync('cep/bridge.js', 'utf8'), {window, CSInterface, SystemPath: {EXTENSION: 'extension'}});
  assert((await window.GoatFXBridge.call('status')).ok);
  const edit = {id: 'New Composition', name: 'Recovery test', duration: 10, presetIndex: 0};
  delete global.GoatFXCEP;
  assert((await window.GoatFXBridge.call('action', edit)).ok);
  assert.equal(loads, 1);
  assert.equal(e.items.length, 2);
  loseReply = true;
  await assert.rejects(window.GoatFXBridge.call('action', edit), /bridge did not respond/);
  assert.equal(e.items.length, 3);
  loseReply = false;
  assert((await window.GoatFXBridge.call('status')).ok);
  assert.equal(loads, 1);
});

test('CEP Create animated text runs the actual renderer for every preset',()=>{
  for(const p of host().call('init').value.catalog) {
    const e=host(),o=Object.assign(e.call('init').value.defaults,p.defaults,{preset:p.id,text:'Animation test'});
    const r=e.call('studio',{options:o,kind:'create'});assert(r.ok,p.id+': '+JSON.stringify(r));
    const layer=e.project.activeItem._layers.find(l=>l.comment.endsWith(' '+p.id));assert(layer,p.id+' created plain text');
    assert(layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress'),p.id+' missing progress');
    assert.equal(e.begins,1);assert.equal(e.ends,1);
  }
});

test('every preset applies In, Out and Both to each selected layer edge, ignoring playhead and offsets',()=>{
 for(const p of host().call('init').value.catalog)for(const edgeTiming of ['in','out','both'])for(const fps of [24,30,60]) {
  const e=host(),comp=e.project.activeItem;comp.frameRate=fps;comp.frameDuration=1/fps;comp.time=9.9;
  const first=comp.layers.addText('First'),second=comp.layers.addText('Second');first.inPoint=1;first.outPoint=5;second.inPoint=2;second.outPoint=8;
  const o=Object.assign(e.call('init').value.defaults,p.defaults,{preset:p.id,units:'Frames',duration:12,startOffset:500,endOffset:500});
  const r=e.call('studio',{options:o,kind:'apply',direct:true,edgeTiming});assert(r.ok,p.id+' '+edgeTiming+': '+JSON.stringify(r));
  assert.equal(r.value.count,2);assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(comp.time,9.9);
  for(const layer of [first,second]) {
   const keys=layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1).keys,d=12/fps;
   const expected=edgeTiming==='in'?[[layer.inPoint,0],[layer.inPoint+d,100]]:edgeTiming==='out'?[[layer.outPoint-d,100],[layer.outPoint,0]]:[[layer.inPoint,0],[layer.inPoint+d,100],[layer.outPoint-d,100],[layer.outPoint,0]];
   assert.deepEqual(keys.map(k=>[k.time,k.value]),expected,p.id+' '+edgeTiming+' wrong edge timing');
  }
 }
});
test('edge actions validate the full selection and reject overlap or unknown timing without partial changes',()=>{
 for(const mode of ['short','locked','empty','invalid']) {
  const e=host(),comp=e.project.activeItem;
  if(mode!=='empty') {const short=comp.layers.addText('Short');short.inPoint=2;short.outPoint=mode==='short'?2.5:8;short.locked=mode==='locked';comp.layers.addText('Valid first');}
  const o=e.call('init').value.defaults;o.duration=.8;
  const r=e.call('studio',{options:o,kind:'apply',direct:true,edgeTiming:mode==='invalid'?'unknown':'both'});
  assert.equal(r.ok,false,mode);assert.equal(e.begins,e.ends);
  for(const layer of comp._layers) {assert.equal(layer.property('ADBE Effect Parade').numProperties,0);assert.equal(layer.comment,'');}
 }
});

test('the same edge preset can be applied to a different fresh layer in the same comp',()=>{
 const e=host(),comp=e.project.activeItem,o=e.call('init').value.defaults;
 const first=comp.layers.addText('First');assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
 first.selected=false;const second=comp.layers.addText('Second');
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
 assert(second.comment.includes('typewriter'));assert.equal(comp.numLayers,2);
});

test('ordinary duplicate application still blocks an identical repeat on the same source selection',()=>{
 const e=host(),comp=e.project.activeItem,source=comp.layers.addText('Original'),o=e.call('init').value.defaults;o.target='Selected text';
 assert(e.call('studio',{options:o,kind:'apply'}).ok);
 for(const l of comp._layers)l.selected=l===source;
 const count=comp.numLayers;assert.equal(e.call('studio',{options:o,kind:'apply'}).ok,false);assert.equal(comp.numLayers,count);
});

test('every preset accepts In then Out and Out then In without stacking systems',()=>{
 for(const preset of host().call('init').value.catalog)for(const first of ['in','out']) {
  const e=host(),comp=e.project.activeItem,layer=comp.layers.addText('Hello world');
  const o=Object.assign(e.call('init').value.defaults,preset.defaults,{preset:preset.id,duration:.8});
  assert(e.call('studio',{options:o,kind:'apply',edgeTiming:first}).ok,preset.id+' first edge');
  const originals=comp._layers.slice(),counts=originals.map(l=>[l.property('ADBE Effect Parade').numProperties,l.property('ADBE Text Properties').property('ADBE Text Animators').numProperties,l.property('ADBE Mask Parade').numProperties]);
  for(const l of comp._layers)l.selected=l===layer;
  o.duration=1.2;
  const reply=e.call('studio',{options:o,kind:'apply',edgeTiming:first==='in'?'out':'in'});
  assert(reply.ok,preset.id+' '+first+': '+JSON.stringify(reply));
  assert.equal(comp.numLayers,originals.length);
  originals.forEach((l,index)=>{
   assert.deepEqual([l.property('ADBE Effect Parade').numProperties,l.property('ADBE Text Properties').property('ADBE Text Animators').numProperties,l.property('ADBE Mask Parade').numProperties],counts[index]);
   const keys=l.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1).keys;
   assert.deepEqual(keys.map(k=>k.value),[0,100,100,0],preset.id+' helper timing');
   const times=first==='in'?[0,.8,8.8,10]:[0,1.2,9.2,10];
   keys.forEach((k,i)=>assert(Math.abs(k.time-times[i])<1e-6));
  });
  assert.equal(e.begins,e.ends);
 }
});
test('adding an edge preserves existing mask keys and unrelated layer animation',()=>{
 const e=host(),comp=e.project.activeItem,layer=comp.layers.addText('Ink');
 const position=layer.property('ADBE Transform Group').property('ADBE Position');position.setValueAtTime(2,[10,20,0]);
 const o=Object.assign(e.call('init').value.defaults,e.call('init').value.catalog.find(p=>p.id==='ink').defaults,{preset:'ink',duration:1});
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
 const mask=layer.property('ADBE Mask Parade').property(1).property('ADBE Mask Shape'),before=JSON.stringify(mask.keys);
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'out'}).ok);
 assert.equal(JSON.stringify(mask.keys.slice(0,9)),before);
 assert.equal(mask.numKeys,18);assert.deepEqual(mask.keys.at(-1).value,mask.keys[0].value);
 assert.equal(position.numKeys,1);assert.deepEqual(position.keyValue(1),[10,20,0]);
});
test('complement preflight rejects overlaps and locked helpers without changing keys',()=>{
 for(const scenario of ['overlap','locked-helper']) {
  const e=host(),comp=e.project.activeItem,layer=comp.layers.addText('Safe');
  const o=Object.assign(e.call('init').value.defaults,{preset:scenario==='locked-helper'?'glitch':'split',duration:1});
  assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
  for(const l of comp._layers)l.selected=l===layer;
  const progress=layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1),before=JSON.stringify(progress.keys);
  if(scenario==='overlap')o.duration=9.5;
  if(scenario==='locked-helper')comp._layers.find(l=>l!==layer).locked=true;
  assert.equal(e.call('studio',{options:o,kind:'apply',edgeTiming:scenario==='repeat'?'in':'out'}).ok,false,scenario);
  assert.equal(JSON.stringify(progress.keys),before);
 }
});
test('adding Out to an earlier installed In animation works without link metadata',()=>{
 const e=host(),layer=e.project.activeItem.layers.addText('Existing'),o=Object.assign(e.call('init').value.defaults,{preset:'split'});
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
 layer.comment=layer.comment.replace(/\[GOAT FX Text Link [^\]]+\]\n/,'');
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'out'}).ok);
 assert.equal(layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1).numKeys,4);
});

test('generated helpers stay deselected so the next edge click uses the original text',()=>{
 const e=host(),comp=e.project.activeItem,layer=comp.layers.addText('Echo'),o=Object.assign(e.call('init').value.defaults,{preset:'glitch'});
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
 assert.equal(comp.selectedLayers.length,1);assert.equal(comp.selectedLayers[0],layer);
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'out'}).ok);
});
test('a failure adding the second edge rolls back only the new keys across selected layers',()=>{
 const e=host(),comp=e.project.activeItem,first=comp.layers.addText('First'),second=comp.layers.addText('Second'),o=Object.assign(e.call('init').value.defaults,{preset:'split'});
 assert(e.call('studio',{options:o,kind:'apply',edgeTiming:'in'}).ok);
 const p=first.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1);
 const setter=p.setValueAtTime.bind(p);let writes=0;
 p.setValueAtTime=(t,v)=>{if(++writes===2)throw Error('Injected second-edge failure');setter(t,v);};
 assert.equal(e.call('studio',{options:o,kind:'apply',edgeTiming:'out'}).ok,false);
 for(const layer of [first,second])assert.deepEqual(layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1).keys.map(k=>k.value),[0,100]);
});


test('legacy edges are identified by position despite native numeric rounding or boxed values',()=>{
 for(const firstEdge of ['in','out'])for(const representation of ['rounded','boxed','reversed']) {
  const e=host(),layer=e.project.activeItem.layers.addText('Legacy edge'),o=Object.assign(e.call('init').value.defaults,{preset:'split'});
  assert(e.call('studio',{options:o,kind:'apply',edgeTiming:firstEdge}).ok);
  layer.comment=layer.comment.replace(/\[GOAT FX Text Edges (in|out|both)\]\n/,'');
  const progress=layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1);
  const original=progress.keyValue.bind(progress);
  progress.keyValue=i=>representation==='boxed'?new Number(original(i)):representation==='rounded'?original(i)+1e-8:100-original(i);
  const reply=e.call('studio',{options:o,kind:'apply',edgeTiming:firstEdge==='in'?'out':'in'});
  assert(reply.ok,firstEdge+' '+representation+': '+JSON.stringify(reply));
  assert.equal(progress.numKeys,4);assert(layer.comment.includes('[GOAT FX Text Edges both]'));
 }
});
test('repeated edge clicks are harmless before and after adding the other edge',()=>{
 for(const initial of ['in','out','both']) {
  const e=host(),layer=e.project.activeItem.layers.addText('Repeat'),o=Object.assign(e.call('init').value.defaults,{preset:'split'});
  const apply=edgeTiming=>e.call('studio',{options:o,kind:'apply',edgeTiming});
  assert(apply(initial).ok);
  const progress=layer.property('ADBE Effect Parade').property('GOAT FX Text / Progress').property(1),before=JSON.stringify(progress.keys);
  assert(apply(initial).ok);assert.equal(JSON.stringify(progress.keys),before);
  assert(apply(initial==='in'?'out':'in').ok);assert.equal(progress.numKeys,4);
  const both=JSON.stringify(progress.keys);
  for(const edge of ['in','out','both']){assert(apply(edge).ok);assert.equal(JSON.stringify(progress.keys),both);}
  assert.equal(layer.property('ADBE Effect Parade').numProperties,2);
 }
});
