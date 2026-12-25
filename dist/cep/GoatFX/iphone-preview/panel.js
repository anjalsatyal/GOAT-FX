(function () {
  'use strict';
  var toggle = document.getElementById('iphone-preview-toggle');
  var copy = document.getElementById('iphone-preview-copy');
  var url = document.getElementById('iphone-preview-url');
  var qr = document.getElementById('iphone-preview-qr');
  var pairing = document.getElementById('iphone-preview-pairing');
  var edge = document.getElementById('iphone-preview-edge');
  var quality = document.getElementById('iphone-preview-quality');
  var status = document.getElementById('iphone-preview-status');
  var session, network, monitor, copyTimer, leaving = false;
  var storageKey = 'goat-fx.iphone-preview.encoding';

  function settings() { return {edge:Number(edge.value), quality:Number(quality.value)}; }

  try {
    var saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved) {
      if ([640, 960, 1280, 1920].includes(saved.edge)) edge.value = String(saved.edge);
      if ([40, 55, 70, 85, 95].includes(saved.quality)) quality.value = String(saved.quality);
    }
  } catch (error) { /* The defaults work without local storage. */ }

  function updateFormat(){
    document.getElementById('phone-format').textContent=edge.value+' px · '+quality.value+'% JPEG';
  }
  updateFormat();
  function saveSettings() {
    updateFormat();
    var encoding = settings();
    if (session) session.setEncoding(encoding);
    try { localStorage.setItem(storageKey, JSON.stringify(encoding)); }
    catch (error) { /* Settings still apply for this panel session. */ }
  }
  edge.addEventListener('change', saveSettings);
  quality.addEventListener('change', saveSettings);

  function show(message) {
    if (status.textContent !== message) status.textContent = message;
    var tone = message === 'Connected' ? 'connected' : message.indexOf('Error: ') === 0 ? 'error' : '';
    if (status.dataset.tone !== tone) status.dataset.tone = tone;
    var label = tone==='connected'?'Live':tone==='error'?'Error':message==='Stopped'?'Off':
      message==='Waiting for phone'?'Pairing':session?'Waiting':'Starting';
    var badge=document.getElementById('phone-badge');
    if(badge.textContent!==label){
      badge.textContent=label;
      document.body.dataset.phoneState=label;
    }
  }

  function explain(error) {
    if (error.code === 'EADDRINUSE') return 'The preview port is already in use. Try starting again.';
    if (error.code === 'EACCES' || error.code === 'EPERM') return 'macOS blocked preview access. Check Local Network and Firewall settings.';
    if (error.code === 'EADDRNOTAVAIL') return 'The Wi-Fi address changed. Try starting again.';
    return error.message;
  }

  async function stop(message) {
    clearInterval(monitor);
    clearTimeout(copyTimer);
    var previous = session;
    session = null;
    GoatFXMotion.setVisible(pairing,false,{collapse:!leaving,trigger:toggle,done:function(){
      qr.removeAttribute('src');
      url.value = '';
      copy.textContent = 'Copy URL';
    }});
    toggle.textContent = 'Start preview';
    toggle.disabled = true;
    try {
      if (previous) await previous.stop();
      show(message);
    } catch (error) {
      show('Error: ' + explain(error));
    } finally {
      toggle.disabled = false;
    }
  }

  async function checkSession() {
    if (!session) return;
    if (session.error()) {
      await stop('Error: ' + explain(session.error()));
    } else if (!network.isAvailable()) {
      await stop('Wi-Fi changed. Refreshing the pairing URL…');
      if (!leaving) await start('Wi-Fi changed. Finding the new address…');
    } else if (!session.connected()) {
      show('Waiting for phone');
    } else if (!session.hasFrame()) {
      show(session.hasProducer()
        ? 'Waiting for After Effects. Open a composition and scrub.'
        : 'Waiting for Mercury Transmit. Enable the GOAT FX preview device in After Effects Video settings.');
    } else {
      show('Connected');
    }
  }

  async function start(message) {
    toggle.disabled = true;
    show(message);
    try {
      if (!window.cep_node || !window.cep_node.require) throw new Error('CEP Node is unavailable.');
      var root = new CSInterface().getSystemPath(SystemPath.EXTENSION);
      var requireNode = window.cep_node.require;
      var modulePath = root + '/iphone-preview/server.cjs';
      if (requireNode.resolve && requireNode.cache) delete requireNode.cache[requireNode.resolve(modulePath)];
      var api = requireNode(modulePath);
      network = await api.wifiAddress();
      if (leaving) return;
      session = await api.start(network.host, 0, undefined, settings());
      if (leaving) {
        await session.stop();
        return;
      }
      var code = qrcode(0, 'M');
      code.addData(session.url, 'Byte');
      code.make();
      qr.src = code.createDataURL(5, 20);
      url.value = session.url;
      copy.textContent = 'Copy URL';
      GoatFXMotion.setVisible(pairing,true,{collapse:true,done:function(){
        if(session && !leaving && toggle.closest('details').open && document.body.dataset.workspace==='Quick Actions'){
          pairing.scrollIntoView({block:'nearest'});
        }
      }});
      toggle.textContent = 'Stop preview';
      monitor = setInterval(checkSession, 1000);
      await checkSession();
    } catch (error) {
      await stop('Error: ' + explain(error));
    } finally {
      toggle.disabled = false;
    }
  }

  toggle.addEventListener('click', function () {
    if (session) stop('Stopped');
    else start('Starting…');
  });
  copy.addEventListener('click', function () {
    url.focus();
    url.select();
    if (document.execCommand('copy')) {
      copy.textContent = 'Copied';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { copy.textContent = 'Copy URL'; }, 1500);
    }
  });
  window.addEventListener('beforeunload', function () {
    leaving = true;
    stop('Stopped');
  });
}());
