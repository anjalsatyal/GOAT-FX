/* Serialized host calls with a build handshake; user data is encoded, never code. */
(function () {
  'use strict';
  var connection = window.__adobe_cep__ ? new CSInterface() : null;
  var queue = Promise.resolve(), hostReady = null, pending = 0;
  var build = window.EditSuiteBuild && window.EditSuiteBuild.hostId;
  function ensureHost() {
    if (!connection) return Promise.reject(new Error('Open EDIT SUITE from After Effects → Window → Extensions.'));
    if (!build) return Promise.reject(new Error('Panel build information is missing. Reload the panel or reinstall EDIT SUITE.'));
    if (hostReady) return hostReady;
    hostReady = new Promise(function (resolve, reject) {
      var check = '($.global.EditSuiteCEP && $.global.EditSuiteCEP.version === ' + JSON.stringify(build) + ') ? "ready" : "reload"';
      connection.evalScript(check, function (raw) {
        if (raw === 'ready') { resolve(); return; }
        var path;
        try { path = connection.getSystemPath(SystemPath.EXTENSION).replace(/\/$/, '') + '/host.jsx'; }
        catch (error) { reject(new Error('Cannot locate the installed host engine. Reopen EDIT SUITE.')); return; }
        var script = '(function(){try{$.evalFile(new File(' + JSON.stringify(path) + '));return ($.global.EditSuiteCEP && $.global.EditSuiteCEP.version === ' + JSON.stringify(build) + ') ? "ready" : "version mismatch";}catch(e){return e.toString();}})()';
        connection.evalScript(script, function (loaded) {
          if (loaded === 'ready') resolve();
          else reject(new Error('The updated tools could not load. Reopen EDIT SUITE. ' + String(loaded).slice(0, 180)));
        });
      });
    });
    hostReady = hostReady.catch(function (error) { hostReady = null; throw error; });
    return hostReady;
  }
  function call(command, args) {
    pending++;
    var run = function () {
      return ensureHost().then(function () {
        return new Promise(function (resolve, reject) {
          var encoded = encodeURIComponent(JSON.stringify({command: command, args: args || {}}));
          var script = '$.global.EditSuiteCEP.dispatch(' + JSON.stringify(encoded) + ')';
          connection.evalScript(script, function (raw) {
            try {
              var reply = JSON.parse(raw);
              if (!reply || typeof reply.ok !== 'boolean') throw new Error('Invalid bridge response');
              resolve(reply);
            } catch (error) { reject(new Error('After Effects bridge did not respond. Reload the panel. ' + String(raw).slice(0, 120))); }
          });
        });
      });
    };
    var result = queue.then(run, run); queue = result.catch(function () {});
    return result.then(function (value) { pending--; return value; }, function (error) { pending--; throw error; });
  }
  window.EditSuiteBridge = {call: call, connected: !!connection, isBusy: function () { return pending > 0; }};
}());
