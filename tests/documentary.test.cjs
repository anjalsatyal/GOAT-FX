const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const acorn=require('acorn');
const {makeEnvironment,properties}=require('./ae-mock.cjs');
const data=require('../src/lib/documentary-data.js');
function host(realExpressions=false){
 const e=makeEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),e.context);
 const raw=new WeakMap();
 function proxy(layer){return {text:{get sourceText(){const doc=layer.property('ADBE Text Properties').property('ADBE Text Document').value;return {toString:()=>doc.text,getStyleAt:()=>({setText:text=>text})};}},sourceRectAtTime:t=>layer.sourceRectAtTime(t,false),transform:{get position(){return evaluate(layer,layer.property('ADBE Transform Group').property('ADBE Position'),timeNow);},get anchorPoint(){return evaluate(layer,layer.property('ADBE Transform Group').property('ADBE Anchor Point'),timeNow);},get scale(){return layer.property('ADBE Transform Group').property('ADBE Scale').value;}}};}
 let timeNow=0;
 function evaluate(layer,prop,time){
  const base=raw.has(prop)?raw.get(prop)(time):prop.valueAtTime(time);
  if(!prop.expression)return base;
  const old=timeNow;timeNow=time;
  try{return vm.runInNewContext(prop.expression,{value:base,time,textIndex:1,textTotal:8,thisComp:{width:layer.containingComp.width,height:layer.containingComp.height,layer:name=>proxy(layer.containingComp.layer(name))},sourceRectAtTime:t=>layer.sourceRectAtTime(t,false),createPath:vertices=>({vertices})});}finally{timeNow=old;}
 }
 if(realExpressions){
  const add=e.project.items.addComp;
  e.project.items.addComp=(...args)=>{
   const c=add(...args);
   for(const method of ['addText','addBoxText']){const original=c.layers[method];c.layers[method]=(...params)=>{const layer=original(...params);const rect=layer.sourceRectAtTime.bind(layer);layer.sourceRectAtTime=function(t){const source=layer.property('ADBE Text Properties').property('ADBE Text Document');if(layer.guideLayer&&source.expression){const target=/thisComp\.layer\(("(?:[^"\\]|\\.)*")\)/.exec(source.expression),ref=layer.containingComp.layer(JSON.parse(target[1])),old=source.value,value=evaluate(layer,source,t);source.value=Object.assign({},ref.property('ADBE Text Properties').property('ADBE Text Document').value,{text:value});try{return rect(t);}finally{source.value=old;}}return rect(t);};for(const name of ['ADBE Position','ADBE Anchor Point']){const p=layer.property('ADBE Transform Group').property(name);raw.set(p,p.valueAtTime.bind(p));p.valueAtTime=t=>evaluate(layer,p,t);}return layer;};}
   return c;
  };
 }
 e.evaluate=evaluate;
 e.call=(command,args={})=>JSON.parse(e.context.$.global.EditSuiteCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));return e;
}
const kinds=['statistic','highlight','quote','lowerThird','date'];
function create(e,kind,extra={},mode='new'){return e.call('documentary',{options:Object.assign(data.defaults(kind),extra),mode});}
function primary(e){return e.project.activeItem._layers.find(l=>l.comment.startsWith('[EDIT SUITE Documentary v1]\n'));}
test('exact decimal formatting, signs, Western and Indian grouping, currencies and percentages',()=>{
 for(const [value,decimals,grouping,expected] of [['1250000',0,'western','1,250,000'],['1250000',0,'indian','12,50,000'],['123456789',2,'indian','12,34,56,789.00'],['1.005',2,'none','1.01'],['-1.005',2,'none','-1.01'],['-0.0001',2,'none','0.00'],['999.995',2,'western','1,000.00'],['.5',3,'none','0.500'],['1000000000000.123456',6,'western','1,000,000,000,000.123456']])assert.equal(data.format(value,decimals,grouping,'',''),expected);
 assert.equal(data.format('42.5',1,'western','Rs. ','%'),'Rs. 42.5%');
});
test('phrase matching selects a repeated occurrence explicitly, including a phrase spanning lines',()=>{
 assert.deepEqual(data.matches('Evidence, evidence. EVIDENCE!','evidence'),[0,10,20]);
 const parts=data.highlightLines('One fact\nthen another fact','fact',2);assert.equal(parts[0].some(p=>p.marked),false);assert.equal(parts[1].find(p=>p.marked).text,'fact');
 const cross=data.highlightLines('Important\nevidence here','Important\nevidence',1);assert.equal(cross[0].find(p=>p.marked).text,'Important');assert.equal(cross[1].find(p=>p.marked).text,'evidence');
 assert.throws(()=>data.highlightLines('No match','missing',1),/existing occurrence/);
});
for(const kind of kinds)test('creates native editable '+kind+' layout in one undo step',()=>{
 const e=host(true),r=create(e,kind,{style:'panel'});assert(r.ok,JSON.stringify(r));assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(e.project.activeItem.numLayers,1);assert.equal(e.items.length,2);
 const master=primary(e);assert.equal(master.inPoint,1);assert.equal(master.outPoint,7);assert(master.source._layers.some(l=>l.property('ADBE Text Properties')));assert(master.source._layers.some(l=>l.property('ADBE Root Vectors Group')));
 for(const layer of master.source._layers)for(const prop of properties(layer.groups))if(prop.expression){acorn.parse(prop.expression,{ecmaVersion:3});for(const t of [0,.25,3,5.75,6]){const result=e.evaluate(layer,prop,t);for(const v of Array.isArray(result)?result:[result])if(typeof v==='number')assert(Number.isFinite(v),kind+' '+prop.matchName);}}
});
test('counter counts up and down, then holds the exact final decimal value',()=>{
 for(const [start,end] of [['0','1234567.895'],['1234567.895','-42.005']]){
  const e=host(true);assert(create(e,'statistic',{start,end,decimals:2,grouping:'indian',prefix:'Rs. ',suffix:' units'}).ok);
  const layer=primary(e).source.layer('Number'),source=layer.property('ADBE Text Properties').property('ADBE Text Document');
  assert.equal(e.evaluate(layer,source,0),data.format(start,2,'indian','Rs. ',' units'));
  assert.equal(e.evaluate(layer,source,3),data.format(end,2,'indian','Rs. ',' units'));assert.equal(e.evaluate(layer,source,5),e.evaluate(layer,source,3));
  assert.notEqual(e.evaluate(layer,source,1.4),e.evaluate(layer,source,0));
 }
});
test('quote reveals its attribution later and all layouts preserve a readable hold and fade out',()=>{
 const e=host(true);assert(create(e,'quote',{source:'October 2026 · Interview',emphasis:'complex ideas'}).ok);const comp=primary(e).source;
 const quote=comp.layer('Quote'),speaker=comp.layer('Speaker');assert(speaker.property('ADBE Transform Group').property('ADBE Opacity').keyTime(1)>quote.property('ADBE Transform Group').property('ADBE Opacity').keyTime(1));
 for(const name of ['Quote','Speaker','Role','Source']){const p=comp.layer(name).property('ADBE Transform Group').property('ADBE Opacity');assert.equal(p.valueAtTime(3),100);assert.equal(p.valueAtTime(6),0);}
 assert(comp.layer('Quote').property('ADBE Text Properties').property('ADBE Text Animators').property('Emphasized phrase'));
});
test('editable name and role updates move linked rows and resize backing expressions',()=>{
 const e=host(true);assert(create(e,'lowerThird',{name:'Anjal',role:'Editor',location:'Kathmandu',style:'panel'}).ok);const comp=primary(e).source;
 const backing=comp.layer('Auto-fit panel'),size=backing.property('ADBE Root Vectors Group').property(1).property('ADBE Vectors Group').property('Bounds').property('ADBE Vector Rect Size');
 const before=e.evaluate(backing,size,3),role=comp.layer('Role'),beforeY=e.evaluate(role,role.property('ADBE Transform Group').property('ADBE Position'),3)[1];
 comp.layer('Name').property('ADBE Text Properties').property('ADBE Text Document').value.text='Anjal Shrestha — documentary researcher\rIndependent video producer';
 const after=e.evaluate(backing,size,3);assert(after[0]>before[0]);assert(after[1]>before[1]);assert(Math.abs(e.evaluate(role,role.property('ADBE Transform Group').property('ADBE Position'),3)[1]-beforeY)<1e-6,'Bottom anchoring should keep the role from being pushed offscreen');
});
test('long quotes and two-line roles fit across vertical, HD and 4K comps without touching existing layers',()=>{
 for(const [w,h] of [[1080,1920],[1920,1080],[3840,2160]])for(const kind of ['quote','lowerThird']){
  const e=host(true),root=e.project.activeItem;root.width=w;root.height=h;
  const original=root.layers.addText('Keep this selected layer unchanged');original.locked=true;original.label=12;
  const extra=kind==='quote'?{quote:'Clear evidence makes a good explanation. '.repeat(12),speaker:'Anjal Shrestha',role:'Researcher / independent editor',source:'Source: interview notes'}:{name:'Anjal Shrestha — Independent Documentary Producer',role:'Research and editorial direction\nVideo production and storytelling',location:'Kathmandu'};
  const r=create(e,kind,extra);assert(r.ok,w+'x'+h+' '+kind+' '+JSON.stringify(r));assert.equal(original.comment,'');assert.equal(original.label,12);assert.equal(original.locked,true);
  const source=primary(e).source;assert.equal(source.width,w);assert.equal(source.height,h);
  for(const layer of source._layers)if(layer.property('ADBE Text Properties')){const pos=e.evaluate(layer,layer.property('ADBE Transform Group').property('ADBE Position'),3);assert(pos[1]+layer.sourceRectAtTime(3,false).height<=h*.94+1);}
 }
});
test('date-to-date is a two-callout crossfade, not a fake timeline',()=>{
 const e=host(true);assert(create(e,'date',{date:'1990',event:'First milestone',nextDate:'2026',nextEvent:'A new chapter',style:'panel'}).ok);const source=primary(e).source;
 assert(source.layer('Next date'));assert(source.layer('Next event'));
 const first=source.layer('Date').property('ADBE Transform Group').property('ADBE Opacity'),next=source.layer('Next date').property('ADBE Transform Group').property('ADBE Opacity');
 assert.equal(first.valueAtTime(1.5),100);assert.equal(next.valueAtTime(1.5),0);assert.equal(first.valueAtTime(4.5),0);assert.equal(next.valueAtTime(4.5),100);
});
test('Update replaces selected generated source without duplicate stacks and preserves transforms',()=>{
 const e=host(true);assert(create(e,'lowerThird').ok);const root=e.project.activeItem,master=primary(e),old=master.source;master.property('ADBE Transform Group').property('ADBE Position').setValue([500,400,0]);
 const r=create(e,'lowerThird',{name:'Anjal Shrestha',role:'Editor\nResearcher'},'update');assert(r.ok,JSON.stringify(r));assert.equal(root.numLayers,1);assert.notEqual(master.source,old);assert.equal(e.items.length,2);assert.equal(master.startTime,1);assert.deepEqual(master.property('ADBE Transform Group').property('ADBE Position').value,[500,400,0]);assert(e.call('documentaryRead').ok);assert.equal(e.begins,2);assert.equal(e.ends,2);
});
test('failure rolls back new layouts and preserves selected original on failed Update',()=>{
 const e=host(true);e.failOn='ADBE Vector Shape - Rect';assert.equal(create(e,'lowerThird',{style:'panel'}).ok,false);assert.equal(e.project.activeItem.numLayers,0);assert.equal(e.items.length,1);assert.equal(e.begins,e.ends);
 e.failOn=null;assert(create(e,'lowerThird').ok);const master=primary(e),old=master.source,comment=master.comment;e.failReplace=true;
 assert.equal(create(e,'lowerThird',{name:'Changed'},'update').ok,false);assert.equal(master.source,old);assert.equal(master.comment,comment);assert.equal(e.items.length,2);assert.equal(e.project.activeItem.numLayers,1);
});
test('repeated creation, invalid numbers, missing phrases, short holds and locked Update are rejected before mutation',()=>{
 const e=host(true);assert(create(e,'statistic').ok);assert.equal(create(e,'statistic').ok,false);assert.equal(e.project.activeItem.numLayers,1);
 for(const [kind,extra] of [['statistic',{end:'NaN'}],['statistic',{decimals:2.5}],['highlight',{phrase:'missing'}],['quote',{onScreen:2,duration:1}],['date',{nextDate:'2027',onScreen:3,duration:1}]]){const e=host(true);assert.equal(create(e,kind,extra).ok,false);assert.equal(e.items.length,1);assert.equal(e.project.activeItem.numLayers,0);}
 primary(e).locked=true;assert.equal(create(e,'statistic',{},'update').ok,false);
});

test('highlight guards preserve fragment advances and all three highlight styles work across lines',()=>{
 for(const highlight of ['marker','underline','box']){
  const e=host(true),r=create(e,'highlight',{text:'First fact\nsecond fact matters.',phrase:'fact\nsecond fact',occurrence:1,highlight});assert(r.ok,JSON.stringify(r));const c=primary(e).source;
  const names=c._layers.filter(l=>l.name.startsWith('Evidence 1.')).sort((a,b)=>a.name.localeCompare(b.name));
  assert.equal(names.length,2);const a=e.evaluate(names[0],names[0].property('ADBE Transform Group').property('ADBE Position'),3),b=e.evaluate(names[1],names[1].property('ADBE Transform Group').property('ADBE Position'),3);
  assert(b[0]>a[0]+10,'Trailing space / prefix advance was lost');
  assert(c.layer('Phrase highlight 1'));assert(c.layer('Phrase highlight 2'));assert(c.layer('Measure / '+names[0].name).guideLayer);
 }
});
test('documentary mask/peek and tracking variants settle and remain editable',()=>{
 for(const motion of ['lift','peek','tracking']){
  const e=host(true),r=create(e,'quote',{motion,emphasis:'complex ideas'});assert(r.ok,JSON.stringify(r));const layer=primary(e).source.layer('Quote');
  const tracking=layer.property('ADBE Text Properties').property('ADBE Text Animators').property('Restrained tracking');assert(tracking);
  const amount=tracking.property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');assert.equal(e.evaluate(layer,amount,3),0);
  assert.equal(layer.property('ADBE Mask Parade').numProperties,motion==='peek'?1:0);
  if(motion==='peek'){const mask=layer.property('ADBE Mask Parade').property(1).property('ADBE Mask Shape');acorn.parse(mask.expression,{ecmaVersion:3});assert(mask.expression.includes('createPath'));const start=e.evaluate(layer,mask,0),hold=e.evaluate(layer,mask,3);assert.deepEqual(JSON.parse(JSON.stringify(start.vertices)),JSON.parse(JSON.stringify(hold.vertices)),'The clip window followed the animated text');assert.equal(hold.vertices.length,4);}
 }
});
test('font fallback is reported; punctuation and expression-like prefixes remain plain data',()=>{
 const e=host(true),add=e.project.items.addComp;
 e.project.items.addComp=(...args)=>{const c=add(...args);for(const method of ['addText','addBoxText']){const original=c.layers[method];c.layers[method]=(...values)=>{const l=original(...values),doc=l.property('ADBE Text Properties').property('ADBE Text Document').value;Object.defineProperty(doc,'font',{configurable:true,enumerable:true,get:()=> 'ArialMT',set:v=>{if(v==='MissingTestFont')throw Error('Missing');}});return l;};}return c;};
 const prefix='";$.global.x=1;// ',r=create(e,'statistic',{font:'MissingTestFont',prefix,end:'42.005',decimals:2,label:'Anjal’s research — Nepal / English'});assert(r.ok,JSON.stringify(r));assert(r.value.message.includes('unavailable'));
 const layer=primary(e).source.layer('Number'),value=e.evaluate(layer,layer.property('ADBE Text Properties').property('ADBE Text Document'),3);assert.equal(value,prefix+'42.01');assert.equal(e.context.$.global.x,undefined);
});
test('documentary timings fit 24/30/60fps comps, reject no comp and preserve failed update state',()=>{
 for(const fps of [24,30,60]){const e=host(true),c=e.project.activeItem;c.frameRate=fps;c.frameDuration=1/fps;const r=create(e,'statistic',{duration:.1,countDuration:.1});assert(r.ok,JSON.stringify(r));const meta=JSON.parse(primary(e).comment.split('\n')[1]);assert(Math.abs(meta.options.duration*fps-Math.round(meta.options.duration*fps))<1e-6);}
 const e=host();e.project.activeItem=null;assert.equal(create(e,'quote').ok,false);assert.equal(e.begins,e.ends);assert.equal(e.items.length,1);
});

test('automatic sizing scales evenly with resolution and gives portrait statistics a readable presence',()=>{
 const sizes=[];
 for(const [w,h] of [[540,960],[1080,1920],[2160,3840]]){
  const e=host(true);e.project.activeItem.width=w;e.project.activeItem.height=h;
  const r=create(e,'statistic',{end:'100'});assert(r.ok,JSON.stringify(r));
  const c=primary(e).source,number=c.layer('Number'),doc=number.property('ADBE Text Properties').property('ADBE Text Document').value;
  sizes.push(doc.fontSize);assert(doc.fontSize>w*.2,'Short statistics should have a substantial automatic size');
  const p=e.evaluate(number,number.property('ADBE Transform Group').property('ADBE Position'),3);
  assert(p[0]>=w*.06);assert(p[1]>=h*.06);assert(p[0]+number.sourceRectAtTime(3,false).width<=w*.94);
 }
 assert.equal(sizes[1],sizes[0]*2);assert.equal(sizes[2],sizes[1]*2);
});
test('text fit never measures empty paragraph boxes, including inherited tall-box defaults',()=>{
 for(const kind of kinds){
  const e=host(true),add=e.project.items.addComp;e.project.activeItem.width=1080;e.project.activeItem.height=1920;
  e.project.items.addComp=(...args)=>{const c=add(...args);c.layers.addBoxText=()=>{throw Error('Paragraph box bounds include the full empty height');};return c;};
  const r=create(e,kind,{style:'panel'});assert(r.ok,kind+': '+JSON.stringify(r));
  for(const l of primary(e).source._layers)assert(!l.boxSize,'Generated text must use measured glyphs');
 }
});
test('evidence auto-wraps without losing spaces, selected phrase characters or row spacing',()=>{
 const e=host(true),root=e.project.activeItem;root.width=1080;root.height=1920;
 const text='This is the evidence that matters. Make the key detail clear, with enough context to understand the result.';
 const r=create(e,'highlight',{text,phrase:'the key detail clear',style:'panel'});assert(r.ok,JSON.stringify(r));
 const c=primary(e).source,layers=c._layers.filter(l=>/^Evidence \d+\.\d+$/.test(l.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
 const value=l=>l.property('ADBE Text Properties').property('ADBE Text Document').value.text;
 assert.equal(layers.map(value).join(''),text);
 assert(layers.some(l=>l.name.startsWith('Evidence 2.')),'Long evidence should wrap automatically');
 const highlighted=c._layers.filter(l=>l.name.startsWith('Phrase highlight ')).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).map(l=>{const p=l.property('ADBE Root Vectors Group').property(1).property('ADBE Vectors Group').property('Bounds').property('ADBE Vector Rect Size');const names=JSON.parse(/var names=(\[[^;]*\])/.exec(p.expression)[1]);return names.map(n=>value(c.layer(n))).join('');}).join('');
 assert.equal(highlighted,'the key detail clear');
 for(const l of layers){const p=e.evaluate(l,l.property('ADBE Transform Group').property('ADBE Position'),3),b=l.sourceRectAtTime(3,false);assert(p[0]>=root.width*.06);assert(p[0]+b.width<=root.width*.94);assert(p[1]+b.height<=root.height*.94);}
 assert(!c._layers.some(l=>l.name==='Evidence measurement'));
});
test('wrapping preserves explicit lines and handles long unbroken tokens',()=>{
 const text='Leading  spaces and averylongunbrokenword\n\nlast line';
 const lines=data.wrapLines(text,12,s=>s.length);
 assert.equal(lines.join(''),text.replace(/\n/g,''));assert(lines.includes(''));assert(lines.every(l=>l.length<=12));
});

test('wrapped text reflows before rejecting the minimum readable font size',()=>{
 const context={EditSuiteDocData:data,tasSource:layer=>layer.source};
 vm.createContext(context);vm.runInContext(fs.readFileSync('src/core/documentary.jsx','utf8'),context);
 const layer={source:{value:{fontSize:200,text:'',leading:244},setValue(doc){this.value=Object.assign({},doc);}},sourceRectAtTime(){const d=this.source.value,lines=d.text.split('\r');return {width:Math.max(...lines.map(s=>s.length))*d.fontSize*.5,height:lines.length*d.leading};}};
 const text='A readable sentence with several words';
 context.bcDocFit(layer,200,100,text);
 assert(layer.source.value.fontSize>=14);
 assert(layer.source.value.fontSize>20);
 assert(layer.sourceRectAtTime().width<=201);
 assert(layer.sourceRectAtTime().height<=101);
 assert.equal(layer.source.value.text.replace(/\r/g,''),text);
 assert.throws(()=>context.bcDocFit(layer,1,1,text),/too small/);
});
