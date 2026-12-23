'use strict';
const fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
function start(context, transcript, progress) {
  const home=path.join(os.homedir(),'Library/Application Support/GOAT FX/AlignWords');
  const python=path.join(home,'env/bin/python');
  if (!fs.existsSync(python)||!fs.existsSync(path.join(home,'models/large-v3-turbo.pt'))) throw Error('Install the local Align Words runtime.');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'goat-align-'));
  let child, canceled=false, timer;
  function cancel(){
    if (!child || !child.pid || child.exitCode!==null || canceled) return;
    canceled=true;
    const stop=signal=>{try{process.kill(-child.pid,signal);}catch(_){}};
    stop('SIGTERM');
    timer=setTimeout(()=>stop('SIGKILL'),2000);
  }
  const done=new Promise((resolve,reject)=>{
    child=cp.spawn(python,['-I','-B',path.join(__dirname,'align-words.py')],{
      detached:true,cwd:dir,env:{...process.env,PATH:'/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin',
        NUMBA_CACHE_DIR:path.join(home,'jit'),OMP_NUM_THREADS:'2',OPENBLAS_NUM_THREADS:'1',MKL_NUM_THREADS:'2'}
    });
    let result,error,buffer='';
    child.on('error',()=>{error='Cannot start local alignment.';});
    child.stdin.on('error',()=>{});
    child.stderr.resume();
    child.stdout.setEncoding('utf8');
    child.stdout.on('data',chunk=>{
      const lines=(buffer+chunk).split('\n');
      buffer=lines.pop();
      for(const line of lines){
        let event;
        try{event=JSON.parse(line);}catch(_){continue;}
        if(event.error)error=event.error;
        if(event.stage&&!canceled)progress(event);
        if(event.result&&!canceled){
          // The worker has flushed its final payload. Don't wait for inherited pipes.
          result=event.result;
          resolve(result);
        }
        if(event.error&&!canceled)reject(Error(event.error));
      }
    });
    child.on('exit',(code,signal)=>{
      if(!canceled&&!result){
        timer=setTimeout(()=>reject(Error(error||'Alignment exited ('+(signal||code)+'). Retry a shorter clip.')),2000);
      }
    });
    child.on('close',code=>{
      clearTimeout(timer);
      if(canceled){
        try{process.kill(-child.pid,'SIGKILL');}catch(_){}
        reject(Error('Alignment canceled.'));
      }
      else if(code!==0||!result)reject(Error(error||'Alignment stopped. Check available memory.'));
      else resolve(result);
    });
    child.stdin.end(JSON.stringify({context,transcript,home}));
   }).finally(()=>{
    try{fs.rmSync(dir,{recursive:true,force:true});}catch(_){/* Cleanup must not discard completed timings. */}
  });
  return {done,cancel};
}
module.exports={start};
