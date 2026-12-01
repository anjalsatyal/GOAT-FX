/* Bound preview work when the opt-in CEP runtime bypasses its native frame limit. */
(function () {
  'use strict';
  var nativeRequest=window.requestAnimationFrame.bind(window),nativeCancel=window.cancelAnimationFrame.bind(window);
  if(!window.EditSuiteBuild||!EditSuiteBuild.frameExperiment){window.EditSuiteFrames={request:nativeRequest,cancel:nativeCancel,mode:'native'};return;}
  var callbacks=new Map(),nextId=1,timer=null,pumping=false,deadline=0,interval=1000/60;
  function schedule(){
    if(pumping||timer!==null||!callbacks.size)return;
    timer=setTimeout(pump,Math.max(0,deadline-performance.now()));
  }
  function pump(){
    timer=null;if(!callbacks.size)return;
    if(window.document&&window.document.hidden){timer=setTimeout(pump,100);return;}
    var now=performance.now();
    if(now<deadline-.25){timer=setTimeout(pump,Math.max(1,Math.ceil(deadline-now)));return;}
    // CEF's uncapped frame timestamp is not the timer clock. Use one clock for
    // both deadlines and delivered animation time, with no missed-frame replay.
    deadline=!deadline||now-deadline>2?now+interval:deadline+interval;pumping=true;
    var batch=Array.from(callbacks.keys());
    batch.forEach(function(id){var callback=callbacks.get(id);if(!callback)return;callbacks.delete(id);try{callback(now);}catch(error){setTimeout(function(){throw error;},0);}});
    pumping=false;schedule();
  }
  function request(callback){var id=nextId++;callbacks.set(id,callback);schedule();return id;}
  function cancel(id){callbacks.delete(id);if(!callbacks.size&&!pumping&&timer!==null){clearTimeout(timer);timer=null;}}
  if(window.document)window.document.addEventListener('visibilitychange',function(){if(!window.document.hidden&&callbacks.size){if(timer!==null)clearTimeout(timer);timer=null;deadline=performance.now();schedule();}});
  window.EditSuiteFrames={request:request,cancel:cancel,mode:'paced-60'};
}());
