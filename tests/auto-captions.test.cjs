const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {makeEnvironment}=require('./ae-mock.cjs');
const {parse}=require('../cep/auto-captions.js').GoatFXAutoCaptions;
function host(){
  const e=makeEnvironment(), comp=e.project.activeItem;
  const faces=['ArialMT','DevanagariMT'].map(name=>({postScriptName:name,fullName:name,hasGlyphsFor:()=>name==='DevanagariMT'}));
  e.context.app.fonts={allFonts:[faces],getFontsByPostScriptName:name=>faces.filter(f=>f.postScriptName===name)};
  e.context.ComposerEngine={UNIVERSAL_TYPE_ENGINE:42};
  e.context.$.global={};
  let id=0;
  const add=comp.layers.addText;
  // AE returns an independent, layer-associated document on each Source Text read.
  const Document=e.context.TextDocument;
  e.context.TextDocument=class extends Document {
    set composerEngine(value){throw Error('Unable to set value as it is not associated with a layer.');}
  };
  comp.layers.addText=text=>{
    const layer=Object.assign(add(text),{id:++id});
    const source=layer.property('ADBE Text Properties').property('ADBE Text Document');
    let stored=source.value;
    Object.defineProperty(source,'value',{
      get(){return Object.assign(new Document(stored.text),stored);},
      set(value){stored=value;}
    });
    return layer;
  };
  vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);
  const call=(command,args)=>JSON.parse(e.context.$.global.GoatFXCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));
  const style={wordsPerLine:4,maxLines:2,size:64,position:'Bottom',color:'#ff8000',font:'',origin:'Comp start'};
  const apply=(text,changes={},update=false)=>call('autoCaptions',{words:parse(text).words,style:{...style,...changes},update});
  return {e,comp,apply,call};
}
const doc=l=>l.property('ADBE Text Properties').property('ADBE Text Document').value;
const vector=(l,key)=>Array.from(l.property('ADBE Transform Group').property('ADBE '+key).value);
test('multiline SRT and WebVTT use grapheme weights and exact cue endpoints',()=>{
  const {words,skipped}=parse('\ufeff1\r\n00:00:01,000 --> 00:00:03,000\r\n<i>a</i>\r\nbbb\r\n\r\n2\r\n00:60:02,100 --> 00:00:05,200\r\nbad');
  assert.deepEqual(words.map(w=>[w.start,w.end,w.text]),[[1,1.5,'a'],[1.5,3,'bbb']]);
  assert.match(skipped[0],/Line 7/);
  const vtt=parse('WEBVTT\n\nNOTE test\n\nname\n00:01.000 --> 00:04.000 align:center\n<v Speaker>ने &amp; 🌱</v>');
  assert.deepEqual(vtt.words.map(w=>[w.text,w.end]),[['ने',2],['&',3],['🌱',4]]);
  assert.deepEqual(vtt.skipped,[]);
});
test('reports malformed, negative, reversed, overlapping and empty word rows',()=>{
  const r=parse('broken\n-1 | 0 | no\n0 | 1 | good\n.8|1|bad\n2|1|bad\n1|2|\n1.5|2|ok');
  assert.deepEqual(r.words.map(w=>w.text),['good','ok']);
  assert.deepEqual(r.skipped.map(t=>parseInt(t.slice(5))),[1,2,4,5,6]);
});
test('sentence ends, 0.5s boundary, line caps and Devanagari shaping',()=>{
  const {comp,e,apply,call}=host();
  const text='0|.2|one\n.7|1|two\n1|2|तीन।\n2|3|four!\n3|4|five\n4.501|5|six';
  const r=apply(text,{wordsPerLine:2,font:'ArialMT'});
  assert(r.ok,JSON.stringify(r));
  assert.deepEqual(comp._layers.slice().reverse().map(l=>doc(l).text),['one two\rतीन।','four!','five','six']);
  const layer=comp.layer('Caption 001');
  assert.equal(doc(layer).composerEngine,42);
  assert.equal(doc(layer).font,'DevanagariMT');
  assert.equal(doc(layer).justification,2);
  assert.equal(doc(layer).fontSize,64);
  assert.deepEqual(Array.from(doc(layer).fillColor),[1,128/255,0]);
  assert.equal(layer.label,9);
  assert.equal(call('autoCaptionFonts').value.length,2);
  assert.deepEqual([e.begins,e.ends],[1,1]);
});
test('reflow reuses layers, preserves playhead origin and unrelated captions, and trims to comp end',()=>{
  const {comp,e,apply}=host();
  const other=comp.layers.addText('other');other.comment='[GOAT FX Captions v1] Reviewed';other.name='Caption 001';
  const text='0|1|a\n1|2|b\n2|3|c\n3|6|d\n6|7|e';
  comp.time=5;
  const r=apply(text,{origin:'Playhead',wordsPerLine:1,maxLines:1});
  assert.equal(r.value.count,4);
  assert.match(r.value.skipped[0],/Line 5/);
  assert.equal(comp.layer('Caption 004').outPoint,10);
  const first=comp.layer('Caption 001');
  first.comment+=' user note';
  comp.time=8;
  const changed=apply(text,{wordsPerLine:2,maxLines:1,size:45,position:'Top'},true);
  assert.equal(changed.value.count,2);
  assert.equal(comp.numLayers,3);
  assert.equal(comp.layer('Caption 001'),first);
  assert.equal(first.inPoint,5);
  assert.equal(first.outPoint,7);
  assert.equal(doc(first).text,'a b');
  assert.equal(doc(first).fontSize,45);
  assert.equal(vector(first,'Position')[1],153);
  assert.match(first.comment,/user note/);
  assert.equal(doc(other).text,'other');
  assert.equal(apply(text,{wordsPerLine:1,maxLines:1},true).value.count,4);
  assert.equal(comp.numLayers,5);
  assert.deepEqual([e.begins,e.ends],[3,3]);
  assert.equal(apply(text).ok,false);
});
test('safe area fitting and skipped short/out-of-comp captions',()=>{
  const {comp,apply}=host();
  const r=apply('0|.001|bad!\n1|3|'+'A'.repeat(100)+'\n11|12|late',{position:'Center'});
  assert.equal(r.value.count,1);
  assert.equal(r.value.skipped.length,2);
  const layer=comp.layer(1);
  assert.deepEqual(vector(layer,'Position'),[960,540,0]);
  const scale=vector(layer,'Scale');
  assert.equal(scale[0],scale[1]);assert(3500*scale[0]/100<=comp.width*.8+.001);
  assert.equal(apply('12|13|outside',{},true).value.count,0);
  assert.equal(comp.layer(1),layer);
});
test('validation rejects unsafe updates before editing',()=>{
  const {comp,apply,e}=host(), text='0|1|first.\n1|2|second';
  for(const invalid of [{wordsPerLine:11},{maxLines:0},{size:-1},{color:'bad'},{font:'Missing'}])assert.equal(apply(text,invalid).ok,false);
  assert.equal(comp.numLayers,0);
  assert.equal(apply(text,{},true).ok,false);
  assert(apply(text).ok);
  comp.layer(1).locked=true;
  assert.equal(apply(text,{size:20},true).ok,false);
  assert.equal(doc(comp.layer(2)).fontSize,64);
  comp.layer(1).locked=false;
  comp.layer(1).property('ADBE Transform Group').property('ADBE Scale').setValueAtTime(0,[1,1,1]);
  assert.equal(apply(text,{size:20},true).ok,false);
  e.project.activeItem=null;
  assert.equal(apply(text).ok,false);
  assert.equal(e.begins,e.ends);
});
test('a mid-update write failure restores reused layers and removes new ones',()=>{
  const {comp,apply,e}=host(), text='0|1|one\n1|2|two\n2|3|three';
  assert(apply(text).ok);
  const original=comp.layer(1);
  const add=comp.layers.addText;
  comp.layers.addText=t=>{
    const layer=add(t);
    if(t==='three')layer.sourceRectAtTime=()=>{throw Error('Write failure');};
    return layer;
  };
  assert.equal(apply(text,{maxLines:1,wordsPerLine:1,size:22},true).ok,false);
  assert.equal(comp.numLayers,1);
  assert.equal(comp.layer(1),original);
  assert.equal(doc(original).text,'one two three');
  assert.equal(doc(original).fontSize,64);
  assert.equal(original.outPoint,3);
  assert.equal(e.begins,e.ends);
});
test('exactly ten words by three lines, sentence punctuation in quotes and fractional frame rate',()=>{
  const {comp,apply}=host();
  comp.frameDuration=1001/30000;
  const text=Array.from({length:32},(_,i)=>[i/10,(i+1)/10,i===30?'“done?”':'go'].join('|')).join('\n');
  assert.equal(apply(text,{maxLines:3,wordsPerLine:10}).value.count,3);
  assert.deepEqual(doc(comp.layer('Caption 001')).text.split('\r').map(line=>line.split(' ').length),[10,10,10]);
  assert.equal(comp.layer('Caption 002').inPoint,90*comp.frameDuration);
  assert.equal(doc(comp.layer('Caption 003')).text,'go');
});

test('Auto Fix estimates invalid runs, keeps exact words and respects comp end',()=>{
  const {repair}=require('../cep/auto-captions.js').GoatFXAutoCaptions;
  const input='0 | 1 | ठीक\n1 | 1 | छ\n? | ? | yes\n2 | 3 | done';
  assert.equal(repair(input,3),'0 | 1 | ठीक\n1.000 | 1.500 | छ\n1.500 | 2.000 | yes\n2 | 3 | done');
  const fixed=parse(repair('0|0|a\n0|1|b\n0.5|1|c\n1|2|d\n2|2|e',2));
  assert.deepEqual(fixed.skipped,[]);
  assert.deepEqual(fixed.words.map(w=>w.text),['a','b','c','d','e']);
  assert.equal(fixed.words.at(-1).end,2);
  assert.throws(()=>repair('0|0|a'),/valid word/);
});

test('caption creation and updates tolerate a rejected composer setting',()=>{
  const {comp,apply,e}=host();
  Object.defineProperty(e.context.ComposerEngine,'UNIVERSAL_TYPE_ENGINE',{
    get(){throw Error('Unable to set value as it is not associated with a layer.');}
  });
  const result=apply('0|1|नमस्ते');
  assert.equal(result.ok,true);
  assert.match(result.value.message,/Check shaping/);
  assert.equal(apply('0|1|hello',{},true).ok,true);
  assert.equal(doc(comp.layer(1)).text,'hello');
  assert.equal(comp.numLayers,1);
  comp.layer(1).sourceRectAtTime=()=>{throw Error('Bounds unavailable');};
  const failure=apply('0|1|again',{},true);
  assert.match(failure.notices.join(' '),/Caption 1 · measure/);
  assert.equal(doc(comp.layer(1)).text,'hello');
});
