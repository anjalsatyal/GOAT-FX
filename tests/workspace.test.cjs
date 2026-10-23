const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {makeEnvironment} = require('./ae-mock.cjs');
const {Panel,Window,descendants} = require('./scriptui-mock.cjs');
function setup() {
  const e=makeEnvironment(); e.context.$.global=e.context.$;
  Object.assign(e.context,{Panel,Window,ScriptUI:{newFont:(name,style,size)=>({name,style,size})}});
  for(const name of ['utils','comps','layers','keyframes','textCatalog','textStudio','textAnimation','textPresets','workspace'])vm.runInContext(fs.readFileSync('src/core/'+name+'.jsx','utf8'),e.context);
  for(const name of ['preview','workspace','textStudio'])vm.runInContext(fs.readFileSync('src/ui/'+name+'.jsx','utf8'),e.context);
  vm.runInContext(fs.readFileSync('src/ui.jsx','utf8'),e.context);return e;
}
test('dashboard order roundtrips, invalid IDs are discarded and corrupt settings recover',()=>{
  const e=setup(),c=e.context;
  vm.runInContext('bcSaveShortcuts(["Fade Out","Add Null","Fade Out","missing"])',c);
  assert.deepEqual(Array.from(c.bcLoadShortcuts()),['Fade Out','Add Null']);
  c.saveSetting('workspace.shortcuts','null');assert.equal(c.bcLoadShortcuts().length,11);
  c.saveSetting('workspace.shortcuts','[]');assert.equal(c.bcLoadShortcuts().length,0);
});
test('five top tabs default to dashboard; search navigates without executing actions',()=>{
  const e=setup(),panel=e.context.buildPanel(new Panel()),all=descendants(panel);
  const tabs=panel.children.find(x=>x.type==='tabbedpanel');
  assert.deepEqual(tabs.children.map(x=>x.text),['Quick Actions','Layers','Comps','Animate','Presets']);assert.equal(tabs.selection.text,'Quick Actions');
  const search=all.find(x=>x.helpTip&&x.helpTip.startsWith('Search actions'));
  const hits=all.find(x=>x.helpTip&&x.helpTip.startsWith('Search results'));
  search.text='Fade In';search.onChanging();hits.selection=0;hits.onChange();assert.equal(tabs.selection.text,'Animate');assert.equal(e.project.activeItem.numLayers,0);
  search.text='Typography';search.onChanging();hits.selection=0;hits.onChange();assert(all.some(x=>x.type==='tabbedpanel'&&x.selection&&x.selection.text==='Type'));
  search.text='bounce';search.onChanging();hits.selection=0;hits.onChange();assert.equal(tabs.selection.text,'Presets');
});
test('dashboard actions call existing undo-wrapped handlers and report errors',()=>{
  const e=setup(),panel=e.context.buildPanel(new Panel()),all=descendants(panel);
  const buttons=all.filter(x=>x.type==='button'&&x.text==='Add Text Layer');assert.equal(buttons.length,2);
  buttons[0].onClick();assert.equal(e.project.activeItem.numLayers,1);assert.equal(e.begins,e.ends);
  e.project.activeItem=null;buttons[0].onClick();assert(e.alerts.length);assert(all.some(x=>x.type==='statictext'&&/unavailable/.test(x.text)));
});
test('all 20 previews draw at beginning, middle and end without project mutation',()=>{
  const e=setup(),root=new Panel(),preview=e.context.buildLivePreview(root);let options=e.context.tasDefaults();preview.bind(()=>options);
  const all=descendants(root),canvas=all.find(x=>x.type==='panel'&&x.onDraw),slider=all.find(x=>x.type==='slider');
  let calls=[];canvas.graphics.drawString=(text,pen,x,y)=>{assert(Number.isFinite(x)&&Number.isFinite(y));calls.push([text,x,y,pen.color]);};
  const variants=new Set();
  for(const preset of e.context.tasCatalog()) {
    options=e.context.tasDefaults();Object.assign(options,preset.defaults,{preset:preset.id});
    for(const p of [0,50,100]){slider.value=p;slider.onChanging();calls=[];canvas.onDraw();assert(calls.length);if(p===50)variants.add(JSON.stringify(calls));}
  }
  assert(variants.size>=16,'Preset previews should not all use one generic animation');assert.equal(e.project.activeItem.numLayers,0);assert.equal(e.begins,0);
});
test('preview timer is cancelable, one-shot and disposed on replacement; sample resets',()=>{
  const e=setup();let tasks=new Map(),id=0,canceled=[];
  e.context.app.scheduleTask=(script,delay,repeat)=>{assert.equal(repeat,false);tasks.set(++id,script);return id;};e.context.app.cancelTask=id=>{canceled.push(id);tasks.delete(id);};
  const root=new Panel(),preview=e.context.buildLivePreview(root),all=descendants(root);
  all.find(x=>x.text==='Play').onClick();assert.equal(tasks.size,1);
  all.find(x=>x.text==='Pause').onClick();assert.equal(tasks.size,0);
  all.find(x=>x.text==='Replay').onClick();assert.equal(tasks.size,1);
  e.context.buildLivePreview(new Panel());assert.equal(tasks.size,0);assert(canceled.length>=2);
  const sample=all.find(x=>x.type==='edittext');sample.text='Two\nlines';all.find(x=>x.text==='Reset Preview').onClick();assert.equal(sample.text,'BokaChoda');preview.dispose();
});
test('customization dialog saves reordered shortcuts and restore defaults',()=>{
  const e=setup();let restore=false;
  class Dialog extends Window {show(){const all=descendants(this);if(restore)all.find(x=>x.text==='Restore Defaults').onClick();else{const list=all.find(x=>x.type==='listbox');list.selection=0;all.find(x=>x.text==='Move Down').onClick();all.find(x=>x.text==='Remove').onClick();}return 1;}}
  e.context.Window=Dialog;const panel=e.context.buildPanel(new Panel());
  const customize=descendants(panel).find(x=>x.text==='Customize shortcuts…');customize.onClick();
  assert.equal(e.context.bcLoadShortcuts()[0],'Add Solid');assert.equal(e.context.bcLoadShortcuts().length,10);
  restore=true;customize.onClick();assert.equal(e.context.bcLoadShortcuts().length,11);
});

test('theme traversal handles native leaf controls without children and still visits siblings',()=>{
  const e=setup(),root=new Panel();
  const leaf=root.add('statictext',undefined,'Heading');
  const group=root.add('group');const button=group.add('button',undefined,'Play');
  assert.equal(leaf.children,undefined);assert.equal(button.children,undefined);
  assert.doesNotThrow(()=>e.context.bcTheme(root));
  assert.equal(typeof button.onDraw,'function');
});

test('scroll layout initializes before AE supplies sizes, then clamps after resize',()=>{
  const e=setup(),root=new Panel(),content=e.context.bcScroll(root);
  const viewport=content.parent,bar=viewport.parent.children.find(c=>c.type==='scrollbar');
  viewport.size=undefined;content.size=undefined;
  let resized=0;
  content.layout={layout(){content.size={width:298,height:800};},resize(){resized++;}};
  assert.doesNotThrow(()=>viewport.layout.layout(true));
  assert.equal(viewport.size[0],300);assert.equal(bar.maxvalue,470);assert.equal(bar.enabled,true);
  bar.value=450;bar.onChanging();assert.equal(content.location[1],-450);
  viewport.size={width:500,height:700};viewport.layout.resize();
  assert.equal(content.size[0],498);assert.equal(bar.value,100);assert.equal(content.location[1],-100);
  viewport.size={width:500,height:900};viewport.layout.resize();
  assert.equal(bar.value,0);assert.equal(bar.enabled,false);assert.equal(resized,3);
});
