/* Serialized host calls with a build handshake; user data is encoded, never code. */
(function () {
  'use strict';
  var connection = window.__adobe_cep__ ? new CSInterface() : null;
  var queue = Promise.resolve(), hostReady = null, pending = 0;
  var build = window.GoatFXBuild && window.GoatFXBuild.hostId;
  var matchesBuild = '($.global.GoatFXCEP && $.global.GoatFXCEP.version === ' + JSON.stringify(build) + ' && typeof $.global.GoatFXCEP.dispatch === "function")';
  var reloadReply = 'GOAT_FX_HOST_RELOAD';
  function ensureHost() {
    if (!connection) return Promise.reject(new Error('Open GOAT FX from After Effects → Window → Extensions.'));
    if (!build) return Promise.reject(new Error('Panel build information is missing. Reload the panel or reinstall GOAT FX.'));
    if (hostReady) return hostReady;
    hostReady = new Promise(function (resolve, reject) {
      var check = matchesBuild + ' ? "ready" : "reload"';
      connection.evalScript(check, function (raw) {
        if (raw === 'ready') { resolve(); return; }
        var path;
        try { path = connection.getSystemPath(SystemPath.EXTENSION).replace(/\/$/, '') + '/host.jsx'; }
        catch (error) { reject(new Error('Cannot locate the installed host engine. Reopen GOAT FX.')); return; }
        var script = '(function(){try{if(!' + matchesBuild + '){$.evalFile(new File(' + JSON.stringify(path) + '));}return ' + matchesBuild + ' ? "ready" : "version mismatch";}catch(e){return e.toString();}})()';
        connection.evalScript(script, function (loaded) {
          if (loaded === 'ready') resolve();
          else reject(new Error('The updated tools could not load. Reopen GOAT FX. ' + String(loaded).slice(0, 180)));
        });
      });
    });
    hostReady = hostReady.catch(function (error) { hostReady = null; throw error; });
    return hostReady;
  }
  function call(command, args) {
    pending++;
    function dispatch(reconnecting) {
      return ensureHost().then(function () {
        return new Promise(function (resolve, reject) {
          var encoded = encodeURIComponent(JSON.stringify({command: command, args: args || {}}));
          var script = matchesBuild + ' ? $.global.GoatFXCEP.dispatch(' + JSON.stringify(encoded) + ') : ' + JSON.stringify(reloadReply);
          connection.evalScript(script, function (raw) {
            if (raw === reloadReply) {
              hostReady = null;
              // This marker means dispatch never ran. Only that case is safe to replay.
              if (!reconnecting) { resolve(dispatch(true)); return; }
              reject(new Error('The GOAT FX host changed while connecting. Reload the panel.'));
              return;
            }
            try {
              var reply = JSON.parse(raw);
              if (!reply || typeof reply.ok !== 'boolean') throw new Error('Invalid bridge response');
              resolve(reply);
            } catch (error) {
              hostReady = null;
              reject(new Error('After Effects bridge did not respond. Wait for After Effects to finish, then try again. ' + String(raw).slice(0, 120)));
            }
          });
        });
      });
    }
    var run = function () { return dispatch(false); };
    var result = queue.then(run, run); queue = result.catch(function () {});
    return result.then(function (value) { pending--; return value; }, function (error) { pending--; throw error; });
  }
  window.GoatFXBridge = {call: call, connected: !!connection, isBusy: function () { return pending > 0; }};
}());
