(function () {
  'use strict';
  const {convert, encode} = GoatFXNepaliData;
  function node(parent, tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls || '';
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  function button(parent, text, fn, primary) {
    const b = node(parent,'button',primary ? 'primary' : '',text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function field(parent, label, tag) {
    const wrap = node(parent,'label','field');
    node(wrap,'span','',label);
    const input = node(wrap,tag);
    input.setAttribute('aria-label',label);
    input.spellcheck = false;
    return input;
  }
  // CEP can acknowledge a browser copy without updating the macOS pasteboard.
  // Use stdin so punctuation, quotes and line breaks remain literal text.
  async function copyText(text) {
    if (window.cep_node && window.cep_node.require('process').platform === 'darwin') {
      const childProcess = window.cep_node.require('child_process');
      await new Promise((resolve,reject) => {
        const child = childProcess.execFile('/usr/bin/pbcopy', [], {
          env:{LC_ALL:'en_US.UTF-8'}, timeout:5000
        }, error => error ? reject(error) : resolve());
        child.stdin.on('error',reject);
        child.stdin.end(text,'utf8');
      });
      return;
    }
    if (window.__adobe_cep__ && /Mac/.test(navigator.platform)) {
      throw new Error('Native clipboard unavailable.');
    }
    await navigator.clipboard.writeText(text);
  }
  function build(parent) {
    node(parent,'h1','','Nepali Type');
    const panel = node(parent,'section','surface nepali-type');
    const input = field(panel,'Roman Nepali or Devanagari','textarea');
    input.placeholder = 'mero naam anjal ho';
    input.rows = 3;
    const preview = field(panel,'Edit Nepali spelling','textarea');
    preview.rows = 3;
    preview.lang = 'ne';
    const choices = node(panel,'div','actions');
    const mode = field(panel,'Output for text and selected layers','select');
    node(mode,'option','','Preeti').value = 'preeti';
    node(mode,'option','','Unicode').value = 'unicode';
    const hint = node(panel,'p','muted');
    const raw = field(panel,'Preeti clipboard text','textarea');
    raw.readOnly = true;
    raw.rows = 2;
    raw.onclick = () => raw.select();
    const actions = node(panel,'div','actions');
    const create = button(actions,'Create text layer',() => run(async () => {
      const result = await host('nepaliApply',{create:true,mode:mode.value,rows:[{text:output(preview.value)}]});
      return 'Created a text layer in '+result.font+'.';
    }),true);
    const copy = button(actions,'Copy Preeti',() => run(async () => {
      const legacy = mode.value==='preeti';
      const text = output(preview.value);
      try { await copyText(text); }
      catch (error) {
        const target = legacy ? raw : preview;
        if (target.value === text && !target.parentNode.hidden) {
          target.focus();
          target.select();
          throw new Error('Automatic copy failed. Press ⌘C to copy the selected text before pasting.');
        }
        throw new Error('Copy failed. Check the current text and try again.');
      }
      return legacy ? 'Copied Preeti text. Paste into a layer using Preeti.' : 'Copied Unicode text.';
    }));
    const batch = node(parent,'section','surface nepali-type');
    node(batch,'h3','','Selected layers');
    node(batch,'p','muted','Convert each layer separately. Locked layers, existing Preeti and animated Source Text are skipped.');
    button(batch,'Load selected text',() => run(async () => {
      const data = await host('nepaliRead');
      list.textContent = '';
      const fields = data.rows.map(row => {
        const edit = field(list,row.name,'textarea');
        edit.lang = 'ne';
        edit.rows = 2;
        edit.value = convert(row.original);
        return edit;
      });
      button(list,'Apply to selected layers',() => run(async () => {
        const rows = data.rows.map((row,i) => ({id:row.id, original:row.original, text:output(fields[i].value)}));
        const result = await host('nepaliApply',{compId:data.compId,mode:mode.value,rows});
        list.textContent = '';
        return 'Updated '+result.count+' layer(s) in '+result.font+'. Undo once to revert.';
      }),true);
      return 'Review each spelling before applying.';
    }));
    const list = node(batch,'div');
    const status = node(parent,'p','muted');
    status.setAttribute('role','status');
    let busy = false, notices = [];
    async function host(command,args) {
      const reply = await GoatFXBridge.call(command,args);
      if (!reply.ok) throw new Error(reply.error || (reply.notices||[]).join(' ') || 'Unable to complete the action.');
      notices = reply.notices || [];
      return reply.value;
    }
    async function run(fn) {
      if (busy) return;
      busy = true;
      notices = [];
      status.className = 'muted';
      status.textContent = 'Working…';
      try { status.textContent = [await fn()].concat(notices).join(' '); }
      catch (error) { status.className = 'caption-error'; status.textContent = error.message; }
      finally {
        busy = false;
        const footer = document.getElementById('status');
        footer.textContent = status.textContent;
        footer.className = status.className==='caption-error' ? 'error' : 'success';
      }
    }
    function output(text) {
      if (!text.trim()) throw new Error('Enter Nepali text first.');
      return mode.value==='preeti' ? encode(text) : text;
    }
    function update() {
      const legacy = mode.value==='preeti';
      copy.textContent = legacy ? 'Copy Preeti' : 'Copy Unicode';
      create.disabled = copy.disabled = !preview.value.trim();
      raw.value = '';
      raw.parentNode.hidden = !legacy || !preview.value.trim();
      hint.textContent = legacy ? (preview.value.trim() ? 'The letters and symbols below display as Nepali in the Preeti font.' : 'Enter text to see the Preeti encoding.') : 'Uses an installed Devanagari font. English can be typed in the preview.';
      if (legacy && preview.value.trim()) {
        try { raw.value = encode(preview.value); }
        catch (error) { raw.parentNode.hidden = true; hint.textContent = error.message; create.disabled = copy.disabled = true; }
      }
    }
    function refresh() {
      choices.textContent = '';
      const picked = Object.create(null);
      function render(show) {
        preview.value = convert(input.value,(word,variants,index) => {
          if (show && variants.length>1) {
            const select = field(choices,word,'select');
            variants.forEach(v => { node(select,'option','',v).value = v; });
            select.onchange = () => { picked[index] = select.value; render(false); };
          }
          return picked[index] || variants[0];
        });
        update();
      }
      render(true);
    }
    input.oninput = refresh;
    preview.oninput = () => { choices.textContent = ''; update(); };
    mode.onchange = update;
    update();
  }
  window.GoatFXNepali = {build};
}());
