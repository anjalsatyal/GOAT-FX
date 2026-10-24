/* One in-flight host operation. User data is encoded, never inserted as code. */
(function () {
  'use strict';
  var connection = window.__adobe_cep__ ? new CSInterface() : null;
  var queue = Promise.resolve();
  function call(command, args) {
    var run = function () {
      return new Promise(function (resolve, reject) {
        if (!connection) { reject(new Error('Open BokaChoda from After Effects → Window → Extensions.')); return; }
        var encoded = encodeURIComponent(JSON.stringify({command: command, args: args || {}}));
        var script = '$.global.BokaChodaCEP.dispatch(' + JSON.stringify(encoded) + ')';
        connection.evalScript(script, function (raw) {
          try {
            var reply = JSON.parse(raw);
            if (!reply || typeof reply.ok !== 'boolean') { throw new Error('Invalid bridge response'); }
            resolve(reply);
          } catch (error) { reject(new Error('After Effects bridge did not respond. Restart AE and reopen BokaChoda. ' + String(raw).slice(0, 120))); }
        });
      });
    };
    var result = queue.then(run, run); queue = result.catch(function () {}); return result;
  }
  window.BokaBridge = {call: call, connected: !!connection};
}());
