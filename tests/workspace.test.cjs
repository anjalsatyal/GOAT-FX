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
  c.saveSetting('workspace.shortcuts','null');assert.equal(c.bcLoadShortcuts().length,12);
  c.saveSetting('workspace.shortcuts','[]');assert.equal(c.bcLoadShortcuts().length,0);
});
test('renamed panel reads and copies saved shortcuts and presets on demand',()=>{
  const e=setup(),c=e.context,previous=['EDIT','SUITE'].join(' '),older=['Boka','Choda'].join('');
  e.settings[older+'.workspace.shortcuts']='["Add Null"]';
  e.settings[older+'.compDuration']='12';
  e.settings[previous+'.workspace.shortcuts']='["Fade Out"]';
  e.settings[previous+'.workspace.colorCorrectorAdded']='1';
  e.settings[previous+'.tas.favorites']='["wordCurrent"]';
  assert.deepEqual(Array.from(c.bcLoadShortcuts()),['Fade Out']);
  assert.equal(c.loadSetting('compDuration','10'),'12');
  assert.equal(c.loadSetting('tas.favorites','[]'),'["wordCurrent"]');
  assert.equal(e.settings['GOAT FX.tas.favorites'],'["wordCurrent"]');
  c.saveSetting('tas.favorites','[]');
  assert.equal(c.loadSetting('tas.favorites','fallback'),'[]');
});
test('five top tabs default to dashboard; search navigates without executing actions',()=>{
  const e=setup(),panel=e.context.buildPanel(new Panel()),all=descendants(panel);
  const tabs=descendants(panel).find(x=>x.type==='tabbedpanel');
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
  const sample=all.find(x=>x.type==='edittext');sample.text='Two\nlines';all.find(x=>x.text==='Reset Preview').onClick();assert.equal(sample.text,'GOAT FX');preview.dispose();
});
test('customization dialog saves reordered shortcuts and restore defaults',()=>{
  const e=setup();let restore=false;
  class Dialog extends Window {show(){const all=descendants(this);if(restore)all.find(x=>x.text==='Restore Defaults').onClick();else{const list=all.find(x=>x.type==='listbox');list.selection=0;all.find(x=>x.text==='Move Down').onClick();all.find(x=>x.text==='Remove').onClick();}return 1;}}
  e.context.Window=Dialog;const panel=e.context.buildPanel(new Panel());
  const customize=descendants(panel).find(x=>x.text==='Customize shortcuts…');customize.onClick();
  assert.equal(e.context.bcLoadShortcuts()[0],'Add Solid');assert.equal(e.context.bcLoadShortcuts().length,11);
  restore=true;customize.onClick();assert.equal(e.context.bcLoadShortcuts().length,12);
});

test('theme traversal handles native leaf controls without children and still visits siblings',()=>{
  const e=setup(),root=new Panel();
  const leaf=root.add('statictext',undefined,'Heading');
  const group=root.add('group');const button=group.add('button',undefined,'Play');
  assert.equal(leaf.children,undefined);assert.equal(button.children,undefined);
  assert.doesNotThrow(()=>e.context.bcTheme(root));
  assert.equal(button.onDraw,undefined,'Native button drawing must preserve its label');
});

test('tool pages keep native layout managers and controls directly under their tabs',()=>{
  const e=setup(),root=new Panel(),manager=root.layout;
  assert.equal(e.context.bcPage(root),root);assert.equal(root.layout,manager);
  const panel=e.context.buildPanel(new Panel()),all=descendants(panel);
  for(const [name,label] of [['Quick Actions','Customize shortcuts…'],['Layers','Add Text Layer'],['Comps','New Composition'],['Presets','Save as Preset'],['Type','Font size'],['Motion','Duration']]) {
    const tab=all.find(c=>c.type==='tab'&&c.text===name);
    assert(tab,name+' missing');assert(descendants(tab).some(c=>c.text===label),name+' controls missing');
    assert(!tab.children.some(c=>c.type==='panel'),name+' must not wrap content in a clipped viewport');
    assert(tab.nav===tab || tab.children.some(c=>c.nav===tab),name+" native page missing");
  }
  assert.equal(all.filter(c=>c.type==='scrollbar').length,1,'One outer scrollbar must remain accessible');
});
test('small and large native pages expose every control without clipping managers',()=>{
  const e=setup(),host=new Panel(),tab=host.add('tab',undefined,'Test'),content=e.context.bcResponsivePage(tab,host);
  for(let i=0;i<12;i++){const b=content.add('button',undefined,'Action '+i);b.preferredSize.height=26;}
  let budget=80;host.bcReflow=()=>host.bcPages[0].update(budget);host.bcReflow();
  const seen=new Set(),next=descendants(tab).find(x=>x.text==='More');
  for(let i=0;i<12;i++){for(const c of content.children)if(c.visible)seen.add(c.text);if(!next.enabled)break;next.onClick();}
  assert.equal(seen.size,12);budget=800;host.bcReflow();assert(content.children.every(c=>c.visible));assert.equal(next.parent.visible,false);
});
test('preview loops after its duration, and preset click starts playback without Apply',()=>{
  const e=setup();let now=0,id=0,tasks=new Map();
  e.context.Date=class {getTime(){return now;}};
  e.context.app.scheduleTask=(code)=>{tasks.set(++id,code);return id;};e.context.app.cancelTask=id=>tasks.delete(id);
  const panel=e.context.buildPanel(new Panel()),all=descendants(panel),tabs=descendants(panel).find(x=>x.type==='tabbedpanel');
  tabs.selection=tabs.children.find(x=>x.text==='Presets');tabs.onChange();
  const card=all.find(x=>x.type==='button'&&/Typewriter Reveal/.test(x.text));card.onClick();assert.equal(tasks.size,1);
  now=1600;tasks.clear();e.context.$.global.GoatFXPreview.tick();assert.equal(tasks.size,1,'Must schedule next cycle');
  const slider=all.find(x=>x.type==='slider');assert.equal(slider.value,0);
  all.find(x=>x.text==='Pause').onClick();assert.equal(tasks.size,0);assert.equal(e.project.activeItem.numLayers,0);
});
test('preview supports native width measurements and advances glyph positions',()=>{
  const e=setup(),root=new Panel();e.context.buildLivePreview(root);
  const canvas=descendants(root).find(x=>x.type==='panel'&&x.onDraw),xs=[];
  canvas.graphics.measureString=()=>({width:40,height:32});canvas.graphics.drawString=(t,p,x)=>xs.push(x);
  canvas.onDraw();assert.equal(xs.length,7);for(let i=1;i<xs.length;i++)assert.equal(Math.round(xs[i]-xs[i-1]),40);
});

test('preview rejects implausibly small positive glyph measurements from AE',()=>{
  const e=setup(),root=new Panel();e.context.buildLivePreview(root);
  const canvas=descendants(root).find(x=>x.type==='panel'&&x.onDraw),xs=[];
  canvas.size={width:260,height:125};
  descendants(root).find(x=>x.type==='edittext').text='MMMMMMMMM';
  canvas.graphics.measureString=()=>({width:2,height:32});
  canvas.graphics.drawString=(t,p,x)=>xs.push(x);canvas.onDraw();
  assert.equal(xs.length,9);
  for(let i=1;i<xs.length;i++)assert(xs[i]-xs[i-1]>=20,'Glyphs must not pile up when AE reports tiny widths');
  for(const result of [{width:0},[NaN],{width:undefined}]) {
    assert(e.context.bcPreviewAdvance({measureString:()=>result},'W',{},34)>=34);
  }
  assert(e.context.bcPreviewAdvance({measureString(){throw Error('unavailable');}},'B',{},34)>26);
});

test('outer scrolling measures natural content and reaches its bottom in a short dock',()=>{
  const e=setup(),root=new Panel();root.size={width:420,height:300};
  const scroll=e.context.bcScrollHost(root),native=scroll.content.layout;
  native.layout=()=>{scroll.content.size={width:398,height:900};};
  scroll.layout();assert.equal(scroll.content.layout,native);
  const bar=descendants(root).find(c=>c.type==='scrollbar');assert.equal(bar.maxvalue,608);
  bar.value=bar.maxvalue;bar.onChanging();assert.equal(scroll.content.location[1],-608);
  root.size={width:600,height:1000};scroll.layout();assert.equal(bar.maxvalue,0);assert.equal(bar.value,0);assert.equal(scroll.content.location[1],0);
});

test('double-click preview applies to existing selected text without a duplicate',()=>{
  const e=setup(),c=e.context;let now=1000;c.Date=class {getTime(){return now;}};
  const layer=e.project.activeItem.layers.addText('Keep this wording'),panel=c.buildPanel(new Panel());
  const thumb=descendants(panel).find(x=>x.type==='panel'&&x.helpTip&&x.helpTip.startsWith('Click to loop'));
  thumb.onClick();assert.equal(c.tasAnimators(layer).numProperties,0,'Single click only previews');
  now+=100;thumb.onClick();assert.equal(e.project.activeItem.numLayers,1);
  assert(c.tasAnimators(layer).numProperties>0);assert.equal(c.tasSource(layer).value.text,'Keep this wording');assert.equal(e.begins,e.ends);
});
test('double-click without a valid selection does not fall back to creating text',()=>{
  for(const locked of [false,true]) {
    const e=setup(),c=e.context;let now=1000;c.Date=class {getTime(){return now;}};
    if(locked)e.project.activeItem.layers.addText('Locked').locked=true;
    const panel=c.buildPanel(new Panel()),thumb=descendants(panel).find(x=>x.type==='panel'&&x.helpTip&&x.helpTip.startsWith('Click to loop'));
    thumb.onClick();now+=100;thumb.onClick();assert(e.alerts.length);assert.equal(e.project.activeItem.numLayers,locked?1:0);
  }
});
test('preset cards draw actual sample text and reflow to one and three columns',()=>{
  const e=setup(),panel=e.context.buildPanel(new Panel());
  for(const [width,columns] of [[340,1],[900,3]]) {
    panel.size={width,height:700};panel.bcReflow();
    const thumbs=descendants(panel).filter(x=>x.type==='panel'&&x.helpTip&&x.helpTip.startsWith('Click to loop'));
    assert.equal(thumbs.length,6);assert.equal(thumbs[0].parent.parent.children.length,columns);
    let chars='';thumbs[0].graphics.drawString=(s)=>{chars+=s;};thumbs[0].onDraw();assert.equal(chars,'GOAT FX');
  }
});

test('captured trackpad deltas and Shift-drag scroll without hijacking focused inputs',()=>{
  const e=setup(),root=new Panel(),events={};root.size={width:420,height:300};
  root.addEventListener=(name,fn,capture)=>{assert.equal(capture,true);events[name]=fn;};
  const scroll=e.context.bcScrollHost(root);scroll.content.layout.layout=()=>{scroll.content.size={width:398,height:900};};scroll.layout();
  const bar=descendants(root).find(c=>c.type==='scrollbar');let consumed=0;
  function event(extra){return Object.assign({preventDefault(){consumed++;},stopPropagation(){}},extra);}
  events.mousewheel(event({deltaY:2.5}));assert.equal(bar.value,2.5);
  events.mousewheel(event({wheelDelta:-120}));assert.equal(bar.value,42.5);
  events.mousewheel(event({deltaY:30,target:{type:'edittext',active:true}}));assert.equal(bar.value,42.5);
  events.mousedown(event({shiftKey:true,button:0,screenY:200}));events.mousemove(event({screenY:100}));assert.equal(bar.value,142.5);
  events.mouseup(event({}));events.mousemove(event({screenY:0}));assert.equal(bar.value,142.5);
  events.mousedown(event({shiftKey:false,button:0,screenY:200}));events.mousemove(event({screenY:100}));assert.equal(bar.value,142.5);
  events.mousewheel(event({deltaY:99999}));assert.equal(bar.value,bar.maxvalue);assert(consumed>0);
});
