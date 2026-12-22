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
  const comp = Object.assign(new CompItem(),{id:1,time:2,duration:10,width:1000,height:800,pixelAspect:1,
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
