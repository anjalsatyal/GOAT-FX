const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {makeEnvironment}=require('./ae-mock.cjs');
const data=require('../cep/captions-data.js');
function host(){const e=makeEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);e.call=(command,args={})=>JSON.parse(e.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));return e;}
function source(e){const l=e.project.activeItem.layers.addText('Video mock');Object.assign(l,{hasAudio:true,source:{file:{fsName:'/tmp/footage with spaces.mp4'}},stretch:100,startTime:1,inPoint:2,outPoint:8,id:123});return l;}
const approved=[{start:0,end:1,text:'Namaste everyone',reviewed:true},{start:1.2,end:2,text:'Yo demo ho',reviewed:true}];
test('romanization leaves English and spoken meaning intact, and converts Devanagari without translation',()=>{
 assert.equal(data.romanize('नमस्ते everyone! नेपाल राम्रो छ।'),'namaste everyone! nepaal raamro chha.');
 assert.equal(data.romanize('Price is १२३ rupees'),'Price is 123 rupees');
 assert.equal(data.romanize('English punctuation, 123 and emojis 🐈'),'English punctuation, 123 and emojis 🐈');
});
test('a supplied script stays untimed until the user enters real times',()=>{
 const cues=data.scriptDraft('Hello, my name is Anjal.\nयो demo हो।');
 assert.equal(cues.length,2);assert.equal(cues[0].text,'Hello, my name is Anjal.');assert.equal(cues[1].text,'yo demo ho.');
 assert(cues.every(c=>c.start===null&&c.end===null&&!c.reviewed));
 assert(cues.every(c=>c.note.includes('No timing has been guessed')));
 assert.equal(data.scriptDraft('First\rSecond').length,2);
});
test('SRT parser supports multiline wording and rejects malformed timecodes',()=>{
 const cues=data.parseSrt('1\r\n00:00:01,250 --> 00:00:02,500\r\nनमस्ते everyone\r\nLine two\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nDone');
 assert.equal(cues.length,2);assert.equal(cues[0].start,1.25);assert.equal(cues[0].end,2.5);assert.equal(cues[0].text,'namaste everyone\nLine two');
 assert.throws(()=>data.parseSrt('1\n00:99:00,000 --> 00:00:02,000\nBad'),/Invalid/);
 assert.throws(()=>data.parseSrt('not SRT'),/Invalid/);
});
test('caption source captures a footage origin without needing a model or decoding audio',()=>{
 const e=host(),l=source(e),r=e.call('captionSource');assert(r.ok);assert.equal(r.value.offset,2);assert.equal(r.value.end,8);
 l.stretch=50;assert(e.call('captionSource').ok);l.timeRemapEnabled=true;assert(e.call('captionSource').ok);l.locked=true;assert.equal(e.call('captionSource').ok,false);
});
test('reviewed captions create timed, styled, editable layers in one undo group and preserve media',()=>{
 for(const style of ['clean','yellow','outline']) {
  const e=host(),media=source(e),anchor=e.call('captionSource').value;
  const r=e.call('createCaptions',{anchor,cues:approved,style});assert(r.ok,JSON.stringify(r));assert.equal(r.value.count,2);assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(e.project.activeItem.numLayers,3);
  const layers=e.project.activeItem._layers.filter(l=>l!==media).reverse();
  assert.equal(layers[0].inPoint,2);assert.equal(layers[0].outPoint,3);assert.equal(layers[1].inPoint,3.2);assert.equal(layers[1].outPoint,4);
  const doc=layers[0].property('ADBE Text Properties').property('ADBE Text Document').value;assert.equal(doc.text,'Namaste everyone');assert.equal(doc.applyStroke,style!=='clean');assert.equal(media.inPoint,2);assert.equal(media.outPoint,8);assert.equal(media.comment,'');
 }
});
test('invalid, unreviewed, overlapping and out-of-source cues cause no partial mutation',()=>{
 for(const patch of [{reviewed:false},{start:null},{start:2,end:1},{start:0,end:7},{text:''}]) {
  const e=host();source(e);const anchor=e.call('captionSource').value,cues=JSON.parse(JSON.stringify(approved));Object.assign(cues[1],patch);
  assert.equal(e.call('createCaptions',{anchor,cues,style:'outline'}).ok,false);assert.equal(e.project.activeItem.numLayers,1);assert.equal(e.begins,e.ends);
 }
});
test('changing composition or source trim after review blocks stale caption placement',()=>{
 const e=host(),media=source(e),anchor=e.call('captionSource').value;media.inPoint=3;
 assert.equal(e.call('createCaptions',{anchor,cues:approved,style:'clean'}).ok,false);media.inPoint=2;
 const other=e.project.items.addComp('Other',1920,1080,1,10,30);other.openInViewer();assert.equal(e.call('createCaptions',{anchor,cues:approved,style:'clean'}).ok,false);assert.equal(other.numLayers,0);
});
test('caption creation rolls back all newly created layers if AE fails mid-operation',()=>{
 const e=host();source(e);const comp=e.project.activeItem,anchor=e.call('captionSource').value,add=comp.layers.addBoxText;let count=0;
 comp.layers.addBoxText=(size,text)=>{if(++count===2)throw Error('Injected AE creation failure');return add(size,text);};
 assert.equal(e.call('createCaptions',{anchor,cues:approved,style:'clean'}).ok,false);assert.equal(comp.numLayers,1);assert.equal(e.begins,e.ends);
});
test('timed SRT can use a captured playhead context without an audio provider',()=>{
 const e=host(),anchor=e.call('captionContext').value;assert.equal(anchor.offset,1);
 assert(e.call('createCaptions',{anchor,cues:approved,style:'clean'}).ok);assert.equal(e.project.activeItem.numLayers,2);
});

test('SRT export roundtrips edited wording and real timestamps',()=>{
 const original=[{start:1.234,end:2.5,text:'Edited Nepali + English\nSecond line'},{start:3,end:4.125,text:'Namaste!'}];
 const parsed=data.parseSrt(data.exportSrt(original));
 assert.deepEqual(parsed.map(c=>[c.start,c.end,c.text]),original.map(c=>[c.start,c.end,c.text]));
});
test('caption layers align to frames at 24, 30 and 60 fps, including sub-frame rejection',()=>{
 for(const fps of [24,30,60]) {
  const e=host(),comp=e.project.activeItem;comp.frameRate=fps;comp.frameDuration=1/fps;comp.time=0;
  const anchor=e.call('captionContext').value,cues=[{start:.123,end:.789,text:'Frame aligned',reviewed:true}];
  assert(e.call('createCaptions',{anchor,cues,style:'clean'}).ok);
  const layer=comp.layer(1);assert(Math.abs(layer.inPoint*fps-Math.round(layer.inPoint*fps))<1e-6);assert(Math.abs(layer.outPoint*fps-Math.round(layer.outPoint*fps))<1e-6);
  assert.equal(e.call('createCaptions',{anchor,cues:[{start:.1,end:.1001,text:'Too short',reviewed:true}],style:'clean'}).ok,false);
 }
});
test('captions bundle enables no AI worker, network client or Node integration',()=>{
 assert(!fs.readFileSync('cep/CSXS/manifest.xml','utf8').includes('--enable-nodejs'));
 assert(!/child_process|WhisperModel|fetch\(|XMLHttpRequest/.test(fs.readFileSync('cep/captions.js','utf8')));
 assert(!fs.existsSync('dist/cep/BokaChoda/captions/worker.py'));
});
