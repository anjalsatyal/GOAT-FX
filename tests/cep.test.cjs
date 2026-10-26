const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {makeEnvironment}=require('./ae-mock.cjs');
function host(){const e=makeEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);e.call=(command,args={})=>JSON.parse(e.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));return e;}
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
test('CEP initializes all presets and shared settings without creating a ScriptUI window',()=>{const e=host(),r=e.call('init');assert(r.ok);assert.equal(r.value.catalog.length,20);assert.equal(r.value.shortcuts.length,11);assert.equal(r.value.options.duplicate,true);assert.equal(e.begins,0);});
test('CEP direct application modifies selected text, preserves wording, and uses one undo group',()=>{const e=host(),layer=e.project.activeItem.layers.addText('Original');const o=e.call('init').value.options;o.preset='bounce';const r=e.call('studio',{options:o,kind:'apply',direct:true});assert(r.ok,JSON.stringify(r));assert.equal(e.project.activeItem.numLayers,1);assert.equal(layer.property('ADBE Text Properties').property('ADBE Text Document').value.text,'Original');assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(r.value.count,1);});
test('CEP direct application rejects no selection, locked selection and protected expressions',()=>{for(const mode of ['empty','locked','expression']){const e=host(),o=e.call('init').value.options;if(mode!=='empty'){const l=e.project.activeItem.layers.addText('Protect');l.locked=mode==='locked';if(mode==='expression')l.property('ADBE Text Properties').property('ADBE Text Document').expression='value';}o.preset='decoder';const r=e.call('studio',{options:o,kind:'apply',direct:true});assert.equal(r.ok,false);assert(r.notices.length);assert.equal(e.project.activeItem.numLayers,mode==='empty'?0:1);assert.equal(e.begins,e.ends);}});
test('CEP host errors and warnings cross as data, not native alerts or host objects',()=>{const e=host();const r=e.call('action',{id:'New Composition',name:'',duration:10,presetIndex:0});assert.equal(r.ok,false);assert(r.notices[0].includes('composition name'));assert.equal(e.alerts.length,0);const success=e.call('action',{id:'New Composition',name:'Test',duration:10,presetIndex:0});assert(success.ok);assert.deepEqual(success.value,{name:'Test'});});
test('CEP strings are data and malformed commands do not execute code',()=>{const e=host(),o=e.call('init').value.options;o.text='Quotes " \\ and \n $.global.hacked=true; 🐈';const r=e.call('studio',{options:o,kind:'create'});assert(r.ok,JSON.stringify(r));assert.equal(e.context.$.global.hacked,undefined);assert.equal(e.call('constructor').ok,false);assert.equal(JSON.parse(e.context.$.global.BokaChodaCEP.dispatch('%bad')).ok,false);});
test('CEP favorites, saved presets, and dashboard persistence reuse existing settings',()=>{const e=host(),o=e.call('init').value.options;assert(e.call('favorite',{id:'bounce'}).ok);assert(e.call('savePreset',{name:'Saved',options:o}).ok);assert(e.call('shortcuts',{ids:['Fade In','missing','Fade In']}).ok);const r=e.call('init').value;assert.equal(r.library.length,21);assert.equal(r.library.find(p=>p.id==='bounce').favorite,true);assert.deepEqual(r.shortcuts,['Fade In']);});
test('CEP exact preview is replaceable and close removes only its temporary comp',()=>{const e=host(),o=e.call('init').value.options;assert(e.call('studio',{options:o,kind:'preview'}).ok);assert.equal(e.items.length,2);assert(e.call('studio',{options:o,kind:'preview'}).ok);assert.equal(e.items.length,2);assert(e.call('closePreview').ok);assert.equal(e.items.length,1);});
test('browser bridge queues host calls and quotes encoded payloads safely',async()=>{const calls=[],window={__adobe_cep__:{}};function CSInterface(){}CSInterface.prototype.evalScript=(script,callback)=>calls.push({script,callback});const context=vm.createContext({window,CSInterface,Promise,JSON,encodeURIComponent});vm.runInContext(fs.readFileSync('cep/bridge.js','utf8'),context);const first=window.BokaBridge.call('studio',{text:'";evil();\n🐈'}),second=window.BokaBridge.call('status');await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert(!calls[0].script.includes('evil();'));new vm.Script(calls[0].script);calls[0].callback('{"ok":true,"value":1}');assert.equal((await first).value,1);await new Promise(r=>setImmediate(r));assert.equal(calls.length,2);calls[1].callback('EvalScript error.');await assert.rejects(second,/bridge did not respond/);});

test('CEP Create animated text runs the actual renderer for every preset',()=>{
  for(const p of host().call('init').value.catalog) {
    const e=host(),o=Object.assign(e.call('init').value.defaults,p.defaults,{preset:p.id,text:'Animation test'});
    const r=e.call('studio',{options:o,kind:'create'});assert(r.ok,p.id+': '+JSON.stringify(r));
    const layer=e.project.activeItem._layers.find(l=>l.comment.endsWith(' '+p.id));assert(layer,p.id+' created plain text');
    assert(layer.property('ADBE Effect Parade').property('BokaChoda Text / Progress'),p.id+' missing progress');
    assert.equal(e.begins,1);assert.equal(e.ends,1);
  }
});
