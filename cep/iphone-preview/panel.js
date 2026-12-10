(function () {
  'use strict';
  var toggle = document.getElementById('iphone-preview-toggle');
  var copy = document.getElementById('iphone-preview-copy');
  var url = document.getElementById('iphone-preview-url');
  var status = document.getElementById('iphone-preview-status');
  var session, network, monitor, leaving = false;

  function show(message) {
    if (status.textContent !== message) status.textContent = message;
  }

  async function stop(message) {
    clearInterval(monitor);
    var previous = session;
    session = null;
    copy.disabled = true;
    url.hidden = true;
    url.value = '';
    toggle.textContent = 'Start preview';
    toggle.disabled = true;
    try {
      if (previous) await previous.stop();
    } finally {
      toggle.disabled = false;
      show(message);
    }
  }

  function checkSession() {
    if (session.error()) {
      stop('Error: ' + session.error().message);
    } else if (!network.isAvailable()) {
      stop('Wi-Fi address changed. Start again for a new URL.');
    } else {
      show(!session.connected() ? 'Waiting for phone' :
           session.hasFrame() ? 'Connected' : 'Phone connected · Waiting for After Effects');
    }
  }

  toggle.addEventListener('click', async function () {
    if (session) {
      await stop('Stopped');
      return;
    }
    toggle.disabled = true;
    show('Starting…');
    try {
      if (!window.cep_node || !window.cep_node.require) throw new Error('CEP Node is unavailable.');
      var root = new CSInterface().getSystemPath(SystemPath.EXTENSION);
      var requireNode = window.cep_node.require;
      var modulePath = root + '/iphone-preview/server.cjs';
      if (requireNode.resolve && requireNode.cache) delete requireNode.cache[requireNode.resolve(modulePath)];
      var api = requireNode(modulePath);
      network = await api.wifiAddress();
      if (leaving) return;
      session = await api.start(network.host);
      if (leaving) {
        await session.stop();
        return;
      }
      url.value = session.url;
      url.hidden = false;
      copy.disabled = false;
      toggle.textContent = 'Stop preview';
      checkSession();
      if (session) monitor = setInterval(checkSession, 1000);
    } catch (error) {
      show('Error: ' + (error.code === 'EADDRINUSE' ? 'The preview port is already in use.' : error.message));
    } finally {
      toggle.disabled = false;
    }
  });

  copy.addEventListener('click', function () {
    url.focus();
    url.select();
    document.execCommand('copy');
  });
  window.addEventListener('beforeunload', function () {
    leaving = true;
    stop('Stopped');
  });
}());
