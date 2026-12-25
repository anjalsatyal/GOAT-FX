(function () {
  'use strict';
  var frame = document.getElementById('frame');
  var status = document.getElementById('status');
  var waiting = document.getElementById('waiting');
  var hint = document.getElementById('hint');
  var timer, objectUrl, controller, sequence = '';

  function clearFrame(message, advice) {
    frame.hidden = true;
    frame.removeAttribute('src');
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    if (status.textContent !== message) status.textContent = message;
    if (hint.textContent !== advice) hint.textContent = advice;
    waiting.hidden = false;
  }

  async function showFrame(blob) {
    var next = URL.createObjectURL(blob);
    try {
      var image = new Image();
      image.src = next;
      await image.decode();
      frame.src = next;
      frame.hidden = false;
      waiting.hidden = true;
    } catch (error) {
      URL.revokeObjectURL(next);
      throw error;
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = next;
  }

  async function check() {
    if (controller || document.hidden) return;
    controller = new AbortController();
    var deadline = setTimeout(function () { controller.abort(); }, 2500);
    var retryDelay = 0;
    try {
      var response = await fetch('frame.jpg?after=' + sequence, {signal:controller.signal});
      if (response.status === 200) {
        await showFrame(await response.blob());
      } else if (response.status === 204) {
        if (response.headers.get('X-Preview-State') === 'empty') clearFrame('Waiting for After Effects…', 'Open your composition and scrub the timeline on your Mac.');
      } else {
        throw new Error('Preview unavailable');
      }
      sequence = response.headers.get('X-Preview-Sequence') || '';
    } catch (error) {
      sequence = '';
      clearFrame('Reconnecting to GOAT FX…', 'Check Wi-Fi. If you restarted the preview, scan the new code.');
      retryDelay = 750;
    } finally {
      clearTimeout(deadline);
      controller = null;
      if (!document.hidden) timer = setTimeout(check, retryDelay);
    }
  }

  function resume() {
    clearTimeout(timer);
    if (controller) controller.abort();
    if (!document.hidden) {
      sequence = '';
      check();
    }
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
}());
