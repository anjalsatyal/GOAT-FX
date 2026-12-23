(function () {
  'use strict';
  var busy = false, service, settings = {clipSize:'Auto'};
  async function call(command, args) {
    var reply = await GoatFXBridge.call(command, args);
    if (!reply.ok) {
      var message = reply.error || (reply.notices || []).join('\n').split('\n\n')[1] || 'Check the selection.';
      throw Error(reply.canceled ? 'Canceled.' : message.replace(/^Error: /,'').split('\n')[0]);
    }
    return reply.value;
  }
  function media() {
    if (!service) {
      if (!window.cep_node) throw Error('Open the panel in After Effects.');
      var load = window.cep_node.require;
      var file = new CSInterface().getSystemPath(SystemPath.EXTENSION) + '/clipdrop.cjs';
      if (load.cache && load.resolve) delete load.cache[load.resolve(file)];
      service = load(file);
    }
    return service;
  }
  window.GoatFXClipDrop = function (ui) {
    async function run(action) {
      if (busy) return;
      busy = true;
      ui.feedback('ClipDrop…');
      try {
        var size = settings.clipSize;
        var context = await call('clipContext', {action:action});
        var input = (action === 'Restore' || action === 'Swap') ? {context:context} : await media().prepare(context, function () {
          return call('clipContext', {action:action, comp:context.comp, save:true});
        }, action);
        input.action = action;
        input.size = size;
        await call('clipApply', input);
        ui.feedback('ClipDrop · ' + action + ' complete');
      } catch (error) {
        ui.feedback(error.code ? 'Check CopyPista permissions.' : error.message.slice(0,100), true);
      } finally { busy = false; }
    }
    document.addEventListener('keydown', function (e) {
      if (!e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'v' ||
          e.isComposing || e.defaultPrevented || !document.hasFocus() || e.target.isContentEditable ||
          e.target.closest('input,textarea,select,[contenteditable],[role="textbox"]')) return;
      e.preventDefault();
      if (!e.repeat) run('Paste');
    });
    return function (parent) {
      ui.heading(parent,'ClipDrop');
      var panel = ui.surface(parent);
      ui.field(panel,'clipSize',settings,['Center','Auto','Fit'],'Paste size').title =
        'Center · 100% scale   Auto · contain within 90%   Fit · contain within 100%';
      var row = document.createElement('div');
      row.className = 'actions';
      panel.appendChild(row);
      function add(name, tip) {
        ui.button(row, name, function () { run(name); }, name === 'Paste').title = tip;
      }
      add('Paste','Paste an image, image link or text at the playhead (⌘V)');
      add('Replace','Replace one selected image with a copied image or image link');
      add('Swap','Select an image or video in Project and one footage layer in the timeline. Click again to toggle.');
      add('Remove BG','Create a foreground PNG with Apple Vision (macOS 14+)');
      add('Restore','Restore the source from before Remove BG');
      GoatFXAutoCaptions.build(parent,ui,call);
    };
  };
}());
