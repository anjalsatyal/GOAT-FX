const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const {publish} = require('../cep/clipdrop.cjs');
test('reserves above project and disk, retains deleted numbers', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'clip-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const project = path.join(dir,'test.aep'), folder = path.join(dir,'CopyPista');
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder,'CopyPista_0032.jpg'),'old');
  const save = n => publish(project,n,__filename);
  assert.equal(path.basename(save(2)),'CopyPista_0033.png');
  fs.unlinkSync(save(45));
  assert.equal(path.basename(save(0)),'CopyPista_0047.png');
});
function host() {
  class CompItem {}
  class FootageItem {}
  const values = {}, undo = [], layer = {
    width:400,height:200,moveToBeginning(){this.top=true},
    sourceRectAtTime:()=>({left:10,top:-30,width:80,height:40}),
    property:()=>({property:key=>({setValue:v=>values[key]=Array.from(v)})})
  };
  const comp = Object.assign(new CompItem(),{id:1,time:2,duration:10,frameRate:25,frameDuration:0.04,width:1000,height:800,pixelAspect:1,
    layers:{add:()=>layer,addText:text=>Object.assign(layer,{text})}});
  const project = {activeItem:comp,file:{fsName:'/p.aep',parent:{fsName:''}},numItems:0,importFile:()=>({})};
  const h = vm.createContext({CompItem,FootageItem,app:{project,beginUndoGroup:()=>undo.push(1),endUndoGroup:()=>undo.push(-1)},
    alert:m=>{throw Error(m)}, File:function(){Object.assign(this,{exists:true,name:'CopyPista_0001.png',parent:{fsName:'/CopyPista'}})},
    ImportOptions:function(){},ImportAsType:{FOOTAGE:1}});
  for(const name of ['utils','clipDrop']) vm.runInContext(fs.readFileSync('src/core/'+name+'.jsx','utf8'),h);
  return {h,comp,layer,values,undo,project,FootageItem};
}
test('paste text at playhead through comp end, center glyphs, one undo',()=>{
  const {h,layer,values,undo}=host();
  h.clipApply({action:'Paste',context:h.clipContext({}),text:'hello'});
  assert.deepEqual([layer.top,layer.inPoint,layer.outPoint,layer.text],[true,2,10,'hello']);
  assert.deepEqual(values['ADBE Anchor Point'],[50,-10]);
  assert.deepEqual(undo,[1,-1]);
});
test('paste image at top centered',()=>{
  const {h,layer,values}=host();
  h.clipApply({action:'Paste',context:h.clipContext({}),file:'image'});
  assert.deepEqual(values['ADBE Position'],[500,400]);
  assert.deepEqual([layer.top,layer.startTime,layer.outPoint],[true,2,10]);
});
test('Center, Auto and Fit contain uniformly in either direction',()=>{
  const {h,comp}=host();
  assert.equal(h.clipScale(comp,400,200,'Center'),100);
  assert.equal(h.clipScale(comp,400,200),225);
  assert.equal(h.clipScale(comp,400,1600,'Auto'),45);
  assert.equal(h.clipScale(comp,400,1600,'Fit'),50);
});
function timeline(){
  const env=host(), {comp,layer,project,FootageItem,h}=env;
  function still(id,width=400,height=200){
    return Object.assign(new FootageItem(),{id,width,height,pixelAspect:1,hasVideo:true,
      file:{name:id+'.png',fsName:'/img/'+id+'.png'},mainSource:{isStill:true}});
  }
  const original=still(1), masked=still(2), items=[original,masked];
  project.item=i=>items[i-1]; project.numItems=2; project.importFile=()=>masked;
  comp.selectedLayers=[layer];
  Object.assign(layer,{id:17,source:original,startTime:-2,inPoint:1,outPoint:9,comment:'Keep',
    replaceSource(item){this.source=item; this.outPoint=0;}});
  function apply(action){h.clipApply({action,context:h.clipContext({action}),file:'image'});}
  return {...env,original,masked,items,still,apply};
}
test('mask and restore use original item ID without editing the layer comment',()=>{
  const {apply,layer,masked,original,undo}=timeline();
  apply('Remove BG');
  assert.equal(layer.source,masked);
  apply('Restore');
  assert.equal(layer.source,original);
  assert.deepEqual([layer.startTime,layer.inPoint,layer.outPoint,layer.comment],[-2,1,9,'Keep']);
  assert.deepEqual(undo,[1,-1,1,-1]);
});
function canvases(env) {
  const {project,layer,comp,h,items}=env;
  layer.containingComp=comp;
  const values={};
  project.items={addComp(name,width,height,pixelAspect,duration){
    const inner={property:()=>({property:key=>({setValue:v=>values[key]=Array.from(v)})})};
    const canvas=Object.assign(new h.CompItem(),{id:items.length+1,name,width,height,pixelAspect,duration,
      numLayers:1,layer:()=>inner,layers:{add:source=>Object.assign(inner,{source})}});
    items.push(canvas);project.numItems=items.length;
    return canvas;
  }};
  return values;
}
test('Replace letterboxes inside existing source bounds without touching transforms',()=>{
  const env=timeline(), inner=canvases(env);
  env.masked.width=100;
  env.apply('Replace');
  assert.deepEqual(inner['ADBE Scale'],[100,100]);
  assert.deepEqual(inner['ADBE Position'],[200,100]);
  assert.equal(env.h.clipStill(env.layer.source),env.masked);
  assert.deepEqual(env.values,{});
  assert.equal(env.layer.outPoint,9);
});
test('Swap toggles after reloading the engine, reuses canvas and keeps selection stable',()=>{
  const env=timeline(), {project,h,masked,layer,original,apply}=env;
  canvases(env);
  const prefs=new Map();
  h.app.settings={haveSetting:(s,k)=>prefs.has(k),getSetting:(s,k)=>prefs.get(k),saveSetting:(s,k,v)=>prefs.set(k,v)};
  project.selection=[masked];
  masked.height=800;
  apply('Swap');
  const canvas=layer.source;
  assert.equal(h.clipStill(canvas),masked);
  vm.runInContext(fs.readFileSync('src/core/clipDrop.jsx','utf8'),h);
  apply('Swap');
  assert.equal(layer.source,original);
  project.selection=[];
  apply('Swap');
  assert.equal(layer.source,canvas);
  assert.equal(project.numItems,3);
  // Undo to before the canvas existed, then repeat without a new selection.
  layer.source=original;
  env.items.pop();
  project.numItems=2;
  apply('Swap');
  assert.equal(h.clipStill(layer.source),masked);
  assert.equal(layer.source.duration,11.04);
});
test('rejects locked layers, stale selection and mismatched project',()=>{
  const {h,layer,original,project}=timeline();
  const action='Replace', context=h.clipContext({action});
  layer.locked=true;
  assert.throws(()=>h.clipContext({action}),/Unlock/);
  layer.locked=false;
  layer.id++;
  assert.throws(()=>h.clipApply({action,context}),/Selection changed/);
  project.file.fsName='/other.aep';
  assert.throws(()=>h.clipApply({action,context}),/Project or comp changed/);
  assert.equal(layer.source,original);
});
test('unsaved project save prompt runs outside undo and counts renamed footage',()=>{
  const {h,project,original,undo}=timeline();
  project.file=null;
  original.file.name='CopyPista_0810.jpeg';
  original.name='Renamed';
  project.saveWithDialog=()=>false;
  assert.equal(h.clipContext({save:true,comp:1}),null);
  project.saveWithDialog=()=>{project.file={fsName:'/saved.aep'};return true;};
  const context=h.clipContext({save:true,comp:1});
  assert.equal(context.highest,810);
  assert.equal(context.project,'/saved.aep');
  assert.deepEqual(undo,[]);
});

test('Swap accepts video on either side and reuses fitted video canvases without retiming',()=>{
  const env=timeline(), {project,h,masked,layer,original,apply,undo}=env;
  const transform=canvases(env),prefs=new Map();
  h.app.settings={haveSetting:(s,k)=>prefs.has(k),getSetting:(s,k)=>prefs.get(k),saveSetting:(s,k,v)=>prefs.set(k,v)};
  masked.mainSource.isStill=false;
  masked.duration=5;
  project.selection=[masked];
  apply('Swap');
  assert.equal(layer.source,masked);
  project.selection=[];
  apply('Swap');
  assert.equal(layer.source,original);
  original.mainSource.isStill=false;
  original.duration=12;
  masked.height=800;
  prefs.clear();
  project.selection=[masked];
  apply('Swap');
  const canvas=layer.source;
  assert.equal(canvas.layer(1).source,masked);
  assert.equal(canvas.layer(1).outPoint,5);
  assert.deepEqual(transform['ADBE Scale'],[25,25]);
  project.selection=[];
  apply('Swap');
  assert.equal(layer.source,original);
  apply('Swap');
  assert.equal(layer.source,canvas);
  assert.deepEqual([layer.startTime,layer.inPoint,layer.outPoint],[-2,1,9]);
  assert.deepEqual(undo,[1,-1,1,-1,1,-1,1,-1,1,-1]);
});
test('Swap excludes offline and audio-only sources, other actions still require stills',()=>{
  const {h,original,project,masked}=timeline();
  original.mainSource.isStill=false;
  for(const action of ['Remove BG','Replace','Restore'])assert.throws(()=>h.clipContext({action}),/still image/);
  project.selection=[masked];
  masked.hasVideo=false;
  assert.throws(()=>h.clipContext({action:'Swap'}),/image or video/);
  masked.hasVideo=true;masked.footageMissing=true;
  assert.throws(()=>h.clipContext({action:'Swap'}),/image or video/);
});
