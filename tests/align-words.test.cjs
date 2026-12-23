const test=require('node:test'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('fs'),vm=require('vm');
const {makeEnvironment}=require('./ae-mock.cjs');
test('alignment mapping preserves mixed words including conjuncts and flags merged tokens',()=>{
  execFileSync('python3',['-B','-c',`
from types import SimpleNamespace as T
import runpy
restore=runpy.run_path('cep/align-words.py')['restore_words']
def tok(word,start,end):return T(word=word,start=start,end=end,probability=.9)
rows=restore('मेरो name हो।',[tok(' मे',0,.2),tok('रो',.2,.4),tok('name हो।',.4,1)])
assert [r['word'] for r in rows]==['मेरो','name','हो।']
assert rows[0]['end']==.4 and rows[1]['confidence']==0
try: restore('hello',[tok('wrong',0,1)])
except ValueError:pass
else:raise AssertionError()
`]);
});
test('saved comp audio context and alignment origin are stable across playhead changes',()=>{
  const e=makeEnvironment(),c=e.project.activeItem;
  e.context.$.global={};e.context.app.version='26.5';c.hasAudio=true;
  e.project.file={fsName:'/demo.aep'};
  vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);
  const call=(command,args)=>JSON.parse(e.context.$.global.GoatFXCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));
  const aligned=call('alignContext',{origin:'Playhead'}).value;
  assert.equal(aligned.first,30);assert.equal(aligned.last,299);assert.equal(e.begins,0);
  c.time=4;
  const style={origin:'Playhead',size:64,wordsPerLine:4,maxLines:2,font:'',color:'#ffffff',position:'Bottom'};
  const args={aligned,style,words:[{start:0,end:1,line:1,text:'Word'}],update:false};
  assert(call('autoCaptions',args).ok);assert.equal(c.layer(1).inPoint,1);
  e.project.dirty=true;assert(!call('alignContext',{origin:'Comp start'}).ok);
  e.project.file.fsName='/changed.aep';assert(!call('autoCaptions',{...args,update:true}).ok);
});

test('alignment delivers finished rows even when worker pipes stay open',async()=>{
  const {PassThrough}=require('node:stream');
  const child=new (require('node:events').EventEmitter)();
  child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin=new PassThrough();
  const module={exports:{}};
  vm.runInNewContext(fs.readFileSync('cep/align-words.cjs','utf8'),{
    module,process,__dirname,setTimeout,clearTimeout,
    require:name=>name==='child_process'?{spawn:()=>child}:name==='fs'?{
      existsSync:()=>true,mkdtempSync:()=>'/mock',rmSync:()=>{}
    }:require(name)
  });
  const job=module.exports.start({},'hello',()=>{});
  child.stdout.write('{"result":{"rows":[{"word":"hello"}]}}\n');
  assert.equal((await job.done).rows[0].word,'hello');
  child.emit('close',0);
});
