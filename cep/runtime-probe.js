/* Opt-in local diagnostic build only. No project data or host commands are collected. */
(function () {
  'use strict';
  var build=window.EditSuiteBuild;
  if (!build || !build.runtimeProbe || !window.cep_node || !cep_node.require) { return; }
  var requestFrame=window.EditSuiteFrames?EditSuiteFrames.request:requestAnimationFrame, cancelFrame=window.EditSuiteFrames?EditSuiteFrames.cancel:cancelAnimationFrame;
  var fs, file;
  try { fs=cep_node.require('fs');file=cep_node.require('path').join(cep_node.require('os').tmpdir(),'edit-suite-cep-frame-probe.json'); } catch(e) { return; }
  var version=document.getElementById('build-version');if(version)version.style.display='inline';
  var snapshots=[],frames=[],paints=[],tasks=[],visibleMs=0,previous=null,lastSave=0,frame=null,observer=null,active=true;
  var original=window.bcPaintPreview;
  function wrapped(){var start=performance.now();try{return original.apply(this,arguments);}finally{paints.push(performance.now()-start);}}
  if(original)window.bcPaintPreview=wrapped;
  try { observer=new PerformanceObserver(function(list){list.getEntries().forEach(function(e){tasks.push(e.duration);});});observer.observe({entryTypes:['longtask']}); } catch(e) {}
  function quantile(list,p){var sorted=list.slice().sort(function(a,b){return a-b;});return sorted.length?Math.round(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]*100)/100:null;}
  function save(){
    snapshots.push({time:new Date().toISOString(),workspace:document.body.dataset.workspace,width:innerWidth,height:innerHeight,scale:devicePixelRatio,hidden:document.hidden,motion:window.EditSuiteMotion?{tokens:EditSuiteMotion.tokens,state:EditSuiteMotion.stats()}:null,frameSamples:frames.length,rafMedianMs:quantile(frames,.5),rafP95Ms:quantile(frames,.95),rafWorstMs:quantile(frames,1),gapsOver50ms:frames.filter(function(n){return n>50;}).length,longTasks:tasks.length,longTaskWorstMs:quantile(tasks,1),textPaintCalls:paints.length,textPaintP95Ms:quantile(paints,.95)});
    try{fs.writeFileSync(file,JSON.stringify({version:build.version,build:build.id,userAgent:navigator.userAgent,frameClock:window.EditSuiteFrames?EditSuiteFrames.mode:'native',startedAt:new Date().toISOString(),note:'Callback cadence (possibly application-paced) is NOT a measurement of native CEP presentation FPS.',snapshots:snapshots},null,2));}catch(e){}
    frames=[];paints=[];tasks=[];
  }
  function stop(){if(!active)return;active=false;if(frame!==null)cancelFrame(frame);if(observer)observer.disconnect();if(window.bcPaintPreview===wrapped)window.bcPaintPreview=original;save();}
  function tick(){var now=performance.now();frame=null;if(!active)return;if(document.hidden){previous=null;}else{if(previous!==null){var delta=now-previous;frames.push(delta);visibleMs+=delta;}previous=now;}if(visibleMs-lastSave>=3000){save();lastSave=visibleMs;}if(visibleMs>=30000){stop();return;}frame=requestFrame(tick);}
  save();frame=requestFrame(tick);window.addEventListener('beforeunload',stop);
}());
