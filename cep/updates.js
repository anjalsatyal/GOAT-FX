/* Show the actual loaded build and offer a panel-only reload when files change. */
(function () {
  'use strict';
  var current = window.GoatFXBuild, checking = false;
  var version = document.getElementById('build-version'), reload = document.getElementById('reload-panel');
  if (current && version) { version.textContent = 'v' + current.version; version.title = 'Loaded build ' + current.id; }
  function message(text, error) { var n=document.getElementById('status');if(n){n.textContent=text;n.className=error?'error':'success';} }
  reload.addEventListener('click',function () {
    if ((window.GoatFXMasterExport && GoatFXMasterExport.isBusy()) || (window.GoatFXBridge && GoatFXBridge.isBusy()) || (window.GoatFXYoutube && GoatFXYoutube.isBusy())) { message('Wait for the current action to finish, then click Reload.'); return; }
    window.location.reload();
  });
  function check() {
    if (!current || checking || document.hidden) return;
    checking = true; var script=document.createElement('script');script.src='build-info.js?check='+Date.now();
    script.onload=function () { checking=false;script.remove();if(window.GoatFXBuild&&window.GoatFXBuild.id!==current.id){reload.classList.add('update-ready');reload.textContent='Update';reload.title='A newer build is installed. Reload the panel to load it. AE project changes are preserved; panel forms reset, and an engine update resets session restore state.';message('An update is installed. Click Update to load the new tools.');} };
    script.onerror=function () { checking=false;script.remove(); };
    document.head.appendChild(script);
  }
  window.addEventListener('focus',check);
  document.getElementById('refresh').addEventListener('click',check);
  window.addEventListener('error',function (event) { if(event.message)message('Panel error: '+event.message,true); });
  window.addEventListener('unhandledrejection',function (event) { message('Panel error: '+String(event.reason&&event.reason.message||event.reason),true); });
}());
