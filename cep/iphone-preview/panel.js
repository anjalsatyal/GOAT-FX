(function () {
  'use strict';
  var card = document.getElementById('iphone-preview');
  var toggle = document.getElementById('iphone-preview-toggle');
  var copy = document.getElementById('iphone-preview-copy');
  var copyFeedback = document.getElementById('iphone-preview-copy-feedback');
  var url = document.getElementById('iphone-preview-url');
  var qr = document.getElementById('iphone-preview-qr');
  var pairing = document.getElementById('iphone-preview-pairing');
  var pairingHelp = document.getElementById('iphone-preview-pairing-help');
  var edge = document.getElementById('iphone-preview-edge');
  var quality = document.getElementById('iphone-preview-quality');
  var encodingLabel = document.getElementById('iphone-preview-encoding');
  var status = document.getElementById('iphone-preview-status');
  var message = document.getElementById('iphone-preview-message');
  var session, network, monitor, copyTimer;
  var busy = false, leaving = false, renewed = false;
  var storageKey = 'goat-fx.iphone-preview.encoding';

  function settings() { return {edge:Number(edge.value), quality:Number(quality.value)}; }

  try {
    var saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved) {
      if ([640, 960, 1280, 1920].includes(saved.edge)) edge.value = String(saved.edge);
      if ([40, 55, 70, 85, 95].includes(saved.quality)) quality.value = String(saved.quality);
    }
  } catch (error) { /* The defaults work without local storage. */ }

  function updateEncodingLabel() {
    encodingLabel.textContent = edge.value + ' px · ' + quality.value + '% JPEG';
  }

  function saveSettings() {
    var encoding = settings();
    updateEncodingLabel();
    if (session) session.setEncoding(encoding);
    try { localStorage.setItem(storageKey, JSON.stringify(encoding)); }
    catch (error) { /* Settings still apply for this panel session. */ }
  }
  edge.addEventListener('change', saveSettings);
  quality.addEventListener('change', saveSettings);
  updateEncodingLabel();

  function show(state, label, detail) {
    card.dataset.state = state;
    if (status.textContent !== label) status.textContent = label;
    if (message.textContent !== (detail || '')) message.textContent = detail || '';
    message.hidden = !detail;
  }

  function explain(error) {
    if (error.code === 'EADDRINUSE') return 'The preview port is already in use. Start again to try a new port.';
    if (error.code === 'EACCES' || error.code === 'EPERM') return 'macOS blocked the connection. Check Local Network and Firewall settings.';
    if (error.code === 'EADDRNOTAVAIL') return 'The Wi-Fi address changed. Connect to Wi-Fi and start again.';
    return error.message;
  }

  function setRunning(running) {
    toggle.textContent = running ? 'Stop preview' : 'Start preview';
    toggle.classList.toggle('primary', !running);
  }

  function clearCopyFeedback() {
    clearTimeout(copyTimer);
    copy.textContent = 'Copy URL';
    copyFeedback.hidden = true;
    copyFeedback.textContent = '';
    copyFeedback.removeAttribute('data-copied');
  }

  async function closeSession() {
    clearInterval(monitor);
    clearCopyFeedback();
    var previous = session;
    session = null;
    pairing.hidden = true;
    qr.removeAttribute('src');
    url.value = '';
    if (previous) await previous.stop();
  }

  async function perform(task) {
    if (busy || leaving) return;
    busy = true;
    toggle.setAttribute('aria-disabled', 'true');
    try {
      await task();
    } catch (error) {
      try { await closeSession(); }
      catch (closeError) { error = closeError; }
      show('error', 'Preview unavailable', explain(error));
    } finally {
      setRunning(Boolean(session));
      busy = false;
      toggle.removeAttribute('aria-disabled');
    }
  }

  function showPairing() {
    url.value = session.url;
    try {
      var code = qrcode(0, 'M');
      code.addData(session.url, 'Byte');
      code.make();
      qr.src = code.createDataURL(4, 16);
      qr.hidden = false;
      pairingHelp.textContent = 'Connect to the same Wi-Fi as this Mac and scan with the iPhone Camera.';
    } catch (error) {
      qr.hidden = true;
      pairingHelp.textContent = 'Copy the URL and open it in Safari on your iPhone.';
    }
    pairing.hidden = false;
  }

  function updateConnection() {
    if (!session.connected()) {
      show('waiting', 'Waiting for phone', renewed ? 'Wi-Fi changed. Scan the new QR code or copy the new URL.' : '');
      return;
    }
    renewed = false;
    if (session.hasFrame()) {
      show('connected', 'Connected');
    } else if (session.hasProducer()) {
      show('waiting', 'Waiting for After Effects', 'Open a composition and scrub the playhead to send a frame.');
    } else {
      show('waiting', 'Waiting for Mercury Transmit', 'In After Effects → Settings → Video, enable GOAT FX iPhone Preview.');
    }
  }

  function checkSession() {
    if (!session || busy || leaving) return;
    var error = session.error();
    if (error) {
      perform(function () { throw error; });
    } else if (!network.isAvailable()) {
      perform(async function () {
        show('busy', 'Updating Wi-Fi address…');
        await closeSession();
        if (!leaving) await start(true);
      });
    } else {
      updateConnection();
    }
  }

  async function start(reconnect) {
    if (!reconnect) show('busy', 'Starting preview…');
    if (!window.cep_node || !window.cep_node.require) throw new Error('Reload the GOAT FX panel to restore CEP Node access.');
    var root = new CSInterface().getSystemPath(SystemPath.EXTENSION);
    var requireNode = window.cep_node.require;
    var modulePath = root + '/iphone-preview/server.cjs';
    if (requireNode.resolve && requireNode.cache) delete requireNode.cache[requireNode.resolve(modulePath)];
    var api = requireNode(modulePath);
    network = await api.wifiAddress();
    if (leaving) return;
    var initial = settings();
    var opened = await api.start(network.host, 0, undefined, initial);
    if (leaving) {
      await opened.stop();
      return;
    }
    session = opened;
    var current = settings();
    if (current.edge !== initial.edge || current.quality !== initial.quality) session.setEncoding(current);
    renewed = reconnect;
    showPairing();
    updateConnection();
    monitor = setInterval(checkSession, 1000);
  }

  toggle.addEventListener('click', function () {
    perform(async function () {
      if (session) {
        show('busy', 'Stopping preview…');
        await closeSession();
        show('stopped', 'Stopped');
      } else {
        await start(false);
      }
    });
  });

  copy.addEventListener('click', async function () {
    var active = session;
    if (!active) return;
    clearCopyFeedback();
    url.focus();
    url.select();
    var copied = false;
    try {
      copied = document.execCommand('copy');
      if (!copied && navigator.clipboard) {
        await navigator.clipboard.writeText(active.url);
        copied = true;
      }
    } catch (error) { /* Leave the URL selected for manual copying. */ }
    if (session !== active) return;
    copyFeedback.hidden = false;
    if (!copied) {
      copyFeedback.textContent = 'Press ⌘C to copy the selected URL.';
      return;
    }
    if (document.activeElement === url) copy.focus();
    copy.textContent = 'Copied';
    copyFeedback.dataset.copied = 'true';
    copyFeedback.textContent = 'URL copied to the clipboard.';
    copyTimer = setTimeout(clearCopyFeedback, 2000);
  });

  window.addEventListener('beforeunload', function () {
    leaving = true;
    closeSession().catch(function () { /* The listener is already closing. */ });
  });
  window.GoatFXIPhonePreview = {
    attach: function (parent) {
      parent.appendChild(card);
      card.hidden = false;
    }
  };
}());
