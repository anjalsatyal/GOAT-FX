/* Bound application drawing when the opt-in CEP runtime has no frame-rate limit. */
(function () {
  'use strict';
  var nativeRequest=window.requestAnimationFrame.bind(window),nativeCancel=window.cancelAnimationFrame.bind(window);
  if(!window.BokaBuild||!BokaBuild.frameExperiment){window.BokaFrames={request:nativeRequest,cancel:nativeCancel,mode:'native'};return;}
  var callbacks=new Map(),nextId=1,timer=null,frame=null,pumping=false,deadline=0,interval=1000/60;
  function arm(){timer=null;if(callbacks.size)frame=nativeRequest(pump);}
  function schedule(){
    if(pumping||timer!==null||frame!==null||!callbacks.size)return;
    var wait=deadline-performance.now();
    // Join the next native refresh slightly early; waiting until its exact boundary
    // would miss it on a vsynced host and accidentally halve the drawing rate.
    if(wait>2)timer=setTimeout(arm,Math.max(1,wait-2));else frame=nativeRequest(pump);
  }
  function pump(timestamp){
    frame=null;var now=performance.now();
    if(now<deadline-.5){timer=setTimeout(arm,Math.max(1,Math.ceil(deadline-now)));return;}
    // The native timestamp keeps the clock aligned; never replay missed frames.
    deadline=timestamp+interval;pumping=true;
    var batch=Array.from(callbacks.keys());
    batch.forEach(function(id){var callback=callbacks.get(id);if(!callback)return;callbacks.delete(id);try{callback(timestamp);}catch(error){setTimeout(function(){throw error;},0);}});
    pumping=false;schedule();
  }
  function request(callback){var id=nextId++;callbacks.set(id,callback);schedule();return id;}
  function cancel(id){callbacks.delete(id);if(!callbacks.size&&!pumping){if(timer!==null){clearTimeout(timer);timer=null;}if(frame!==null){nativeCancel(frame);frame=null;}}}
  window.BokaFrames={request:request,cancel:cancel,mode:'paced-60'};
}());
