const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const {makeEnvironment}=require('./ae-mock.cjs');
const {convert,encode,decode}=require('../cep/nepali-data.js').GoatFXNepaliData;

test('Roman drafts preserve line breaks and existing Nepali',()=>{
  assert.equal(convert('Namaste\nmero naam anjal ho\nmalai nepal man parchha\ntimi k gardai chau?\nma timilai maya garchu'),
    'नमस्ते\nमेरो नाम अन्जल हो\nमलाई नेपाल मन पर्छ\nतिमी के गर्दै छौ?\nम तिमीलाई माया गर्छु');
  assert.equal(convert('cha chha xa, किताब 123'), 'छ छ छ, किताब १२३');
  assert.equal(convert('kitaab'), 'किताब');
  assert.equal(convert('ma ma',(_,v,i)=>v[i?1:0]), 'म मा');
});
test('Preeti handles clusters, short i, reph and digits',()=>{
  assert.equal(encode('नमस्ते नेपाल स्थिति कर्म धर्मी श्री क्षेत्र ज्ञ रु रू ०१२३४५६७८९।'),"gd:t] g]kfn l:ylt sd{ wdL{ >L If]q 1 ? ¿ )!@#$%^&*(.");
  const sample='नमस्ते नेपाल स्थिति कर्म धर्मी श्री क्षेत्र ज्ञ रु रू ०१२३४५६७८९।';
  assert.equal(decode(encode(sample)),sample);
  assert.throws(()=>encode('English'), /Unicode/);
  assert.throws(()=>encode('😊'), /Unicode/);
});
function setup(){
  const env=makeEnvironment(),ctx=env.context;
  ctx.$.global={};
  vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),ctx);
  const call=(command,args)=>JSON.parse(ctx.$.global.GoatFXCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));
  ctx.app.fonts={getFontsByPostScriptName:name=>['Preeti','DevanagariMT'].includes(name)?[{postScriptName:name}]:[]};
  return {call,env,comp:env.project.activeItem};
}
const source=l=>l.property('ADBE Text Properties').property('ADBE Text Document');
test('create verifies font and composition before editing',()=>{
  const {call,env,comp}=setup(), args={create:true,mode:'preeti',rows:[{text:'gd:t]'}]};
  assert.ok(call('nepaliApply',args).ok);
  assert.equal(source(comp.layer(1)).value.font,'Preeti');
  env.context.app.fonts=null;
  assert.match(call('nepaliApply',args).notices.join(),/Install the Preeti/);
  assert.equal(comp.numLayers,1);
  env.project.activeItem=null;
  assert.equal(call('nepaliApply',args).ok,false);
  assert.equal(env.begins,env.ends);
});
test('reviewed selection rejects stale text and skips locked or animated sources',()=>{
  const {call,env,comp}=setup();
  for(const [i,text] of ['namaste','nepal','ma','ho','cha'].entries())comp.layers.addText(text).id=i+1;
  comp.layer(1).locked=true;
  source(comp.layer(2)).expressionEnabled=true;
  source(comp.layer(3)).setValueAtTime(0,source(comp.layer(3)).value);
  const data=call('nepaliRead').value;
  assert.equal(data.rows.length,2);
  data.mode='unicode';
  data.rows.forEach(row=>row.text=convert(row.original));
  source(comp.layer(5)).value.text='changed';
  assert.equal(call('nepaliApply',data).ok,false);
  assert.equal(source(comp.layer(4)).value.text,'nepal');
  source(comp.layer(5)).value.text='namaste';
  assert.equal(call('nepaliApply',data).value.count,2);
  assert.deepEqual([1,2,3,4,5].map(i=>source(comp.layer(i)).value.text),['cha','ho','ma','नेपाल','नमस्ते']);
  assert.equal(env.begins,env.ends);
});
test('Preeti captions keep the playhead offset',()=>{
  const {comp,call}=setup();
  const r=call('createCaptions',{cues:[{text:'gd:t]',start:0,end:2,reviewed:true}],anchor:call('captionContext').value,style:'clean',nepali:'preeti'});
  assert.ok(r.ok,JSON.stringify(r));
  assert.equal(source(comp.layer(1)).value.font,'Preeti');
  assert.equal(comp.layer(1).inPoint,1);
  assert.equal(comp.layer(1).outPoint,3);
});
