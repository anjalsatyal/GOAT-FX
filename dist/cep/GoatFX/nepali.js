(function () {
  'use strict';
  const {convert, encode} = GoatFXNepaliData;
  // Ganess uses legacy glyph positions. Only the display copy is encoded.
  const ganess = new FontFace('Goat Ganess','local("Ganess")');
  document.fonts.add(ganess);
  const ganessReady = ganess.load().then(()=>true,()=>false);
  function showNepali(face,text) {
    face.textContent = '';
    text.split(/([ऀ-ॿ]+)/u).forEach((part,index)=>{
      if (!part) return;
      if (index%2) {
        try { node(face,'span','ganess-run',encode(part)); return; }
        catch (error) { /* Keep unsupported words readable in Unicode. */ }
      }
      face.appendChild(document.createTextNode(part));
    });
  }
  function attachPreview(edit,sample) {
    const wrap = node(edit.parentNode,'div','nepali-spelling');
    wrap.appendChild(edit);
    const face = node(wrap,'div','ganess-preview');
    face.setAttribute('aria-hidden','true');
    face.hidden = true;
    function sync() {
      const text = edit.value || sample || '';
      face.hidden = ganess.status!=='loaded' || !/[ऀ-ॿ]/u.test(text) ||
        (document.activeElement===edit && !!edit.value);
      if (face.hidden) return;
      showNepali(face,text);
      face.classList.toggle('sample',!edit.value);
      face.scrollTop = edit.scrollTop;
    }
    edit.addEventListener('focus',sync);
    edit.addEventListener('blur',sync);
    edit.addEventListener('input',sync);
    face.onclick = () => edit.focus();
    ganessReady.then(sync);
    return sync;
  }
  function displayLabel(label,text) {
    if (!/[ऀ-ॿ]/u.test(text)) return;
    ganessReady.then(ready=>{
      if (!ready) return;
      label.setAttribute('aria-label',text);
      showNepali(label,text);
    });
  }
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
  // Finish the write inside this click. CEP may defer asynchronous Node
  // callbacks until the next interaction, leaving the previous text on paste.
  function copyText(target) {
    const text = target.value;
    let native;
    try {
      if (window.cep_node && window.cep_node.require('process').platform === 'darwin') {
        native = window.cep_node.require('child_process');
      }
    } catch (error) { /* Use the focused field when Node is unavailable. */ }
    const options = {encoding:'utf8',env:{LC_ALL:'en_US.UTF-8'},timeout:1500,maxBuffer:Math.max(1024*1024,text.length*4)};
    function matches() {
      return native.execFileSync('/usr/bin/pbpaste',options) === text;
    }
    if (native) {
      try {
        native.execFileSync('/usr/bin/pbcopy',Object.assign({input:text},options));
        if (matches()) return true;
      } catch (error) { /* Try CEP's synchronous selection copy below. */ }
    }
    target.focus({preventScroll:true});
    target.select();
    // Supply the whole output even if CEP restores a partial selection.
    function writeAll(event) {
      if (!event.clipboardData) return;
      event.clipboardData.setData('text/plain',text);
      event.preventDefault();
    }
    document.addEventListener('copy',writeAll,true);
    try {
      return document.execCommand('copy') && (!native || matches());
    } finally {
      document.removeEventListener('copy',writeAll,true);
    }
  }
  function build(parent) {
    node(parent,'h1','','Type Nepali');
    const panel = node(parent,'section','surface nepali-type');
    const live = node(panel,'p','muted');
    live.hidden = true;
    const editors = node(panel,'div','nepali-editors');
    const input = field(editors,'Roman Nepali or Devanagari','textarea');
    input.classList.add('roman-text');
    const syncInput = attachPreview(input);
    input.placeholder = 'mero naam anjal ho';
    input.rows = 3;
    const preview = field(editors,'Edit Nepali spelling','textarea');
    preview.rows = 3;
    preview.lang = 'ne';
    const syncPreview = attachPreview(preview,'नमस्ते');
    const choices = node(panel,'div','actions nepali-choices');
    const outputGroup = node(panel,'div','nepali-output');
    const mode = field(outputGroup,'Output for text and selected layers','select');
    mode.parentNode.firstChild.textContent = 'Output format';
    mode.parentNode.classList.add('nepali-format');
    node(mode,'option','','Preeti').value = 'preeti';
    node(mode,'option','','Unicode').value = 'unicode';
    const hint = node(outputGroup,'p','muted');
    const raw = field(outputGroup,'Preeti clipboard text','textarea');
    raw.readOnly = true;
    raw.rows = 2;
    raw.onclick = () => raw.select();
    const actions = node(outputGroup,'div','actions');
    const create = button(actions,'Create text layer',() => run(async () => {
      const result = await host('nepaliApply',{create:true,mode:mode.value,rows:[{text:output(preview.value)}]});
      return 'Created a text layer in '+result.font+'.';
    }),true);
    // Copy has no dependency on an AE action, including pending layer reads.
    const copy = button(actions,'Copy Preeti',() => {
      const target = mode.value==='preeti' ? raw : preview;
      let copied = false;
      try {
        if (target === raw) raw.value = output(preview.value);
        copied = !!target.value.trim() && copyText(target);
      } catch (error) { /* Keep the exact output selected for manual copy. */ }
      if (!copied) {
        target.focus();
        target.select();
      }
      copyFeedback.className = copied ? 'muted' : 'caption-error';
      copyFeedback.textContent = copied ? 'Copied the entire '+(target===raw?'Preeti':'Unicode')+' output.' :
        'Automatic copy failed. Press ⌘C to copy the selected text.';
    });
    const copyFeedback = node(outputGroup,'p','muted');
    copyFeedback.setAttribute('role','status');
    const batch = node(parent,'section','surface nepali-type');
    node(batch,'h3','','Selected layers');
    node(batch,'p','muted','Convert each layer separately. Locked layers, existing Ganess or Preeti and animated Source Text are skipped.');
    button(batch,'Load selected text',() => run(async () => {
      const data = await host('nepaliRead');
      list.textContent = '';
      const fields = data.rows.map(row => {
        const edit = field(list,row.name,'textarea');
        edit.lang = 'ne';
        edit.rows = 2;
        edit.value = convert(row.original);
        displayLabel(edit.parentNode.firstChild,row.name);
        attachPreview(edit);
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
    const list = node(batch,'div','nepali-layer-list');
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
      syncPreview();
      copyFeedback.textContent = '';
      const legacy = mode.value==='preeti';
      copy.textContent = legacy ? 'Copy Preeti' : 'Copy Unicode';
      create.disabled = copy.disabled = !preview.value.trim();
      raw.value = '';
      raw.parentNode.hidden = !legacy || !preview.value.trim();
      hint.textContent = legacy ? (preview.value.trim() ? 'After pasting, use Ganess or Preeti.' : 'Enter text to see the Preeti encoding.') : 'Use a Devanagari font for Nepali text.';
      if (legacy && preview.value.trim()) {
        try { raw.value = encode(preview.value); }
        catch (error) { raw.parentNode.hidden = true; hint.textContent = error.message; create.disabled = copy.disabled = true; }
      }
    }
    function refresh(edit = true) {
      choices.textContent = '';
      const picked = Object.create(null);
      function render(show,changed = edit) {
        preview.value = convert(input.value,(word,variants,index) => {
          if (show && variants.length>1) {
            if (!choices.firstChild) node(choices,'span','muted','Spelling options');
            const select = field(choices,word,'select');
            variants.forEach(v => { node(select,'option','',v).value = v; });
            ganessReady.then(ready=>{
              if (!ready) return;
              try {
                const glyphs = variants.map(v=>encode(v));
                Array.from(select.options).forEach((option,i)=>{
                  option.setAttribute('aria-label',option.value);
                  option.textContent = glyphs[i];
                });
                select.classList.add('ganess-choice');
              } catch (error) { /* Keep Unicode options for unsupported spellings. */ }
            });
            select.onchange = () => { picked[index] = select.value; render(false,true); };
          }
          return picked[index] || variants[0];
        });
        update();
        if (changed) queueEdit();
      }
      render(true);
    }
    let target = null, draft = null, pending = null, running = false, timer;
    function message(text,error = false) {
      live.hidden = !text;
      live.className = error ? 'caption-error' : 'muted';
      live.textContent = text || '';
    }
    function follow(row) {
      if (target && row.id === target.id && row.compId === target.compId &&
          row.original === target.original && row.font === target.font) return;
      pending = null;
      if (row.id == null) {
        target = null;
        message(row.warning);
        if (!draft) return;
        input.value = draft.input;
        preview.value = draft.preview;
        mode.value = draft.mode;
        choices.replaceChildren(...draft.options);
        draft = null;
        syncInput();
        update();
        return;
      }
      if (!draft) draft = {input:input.value,preview:preview.value,mode:mode.value,options:Array.from(choices.childNodes)};
      target = row;
      const legacy = /^(preeti|ganess)/i.test(row.font);
      mode.value = legacy ? 'preeti' : /[ऀ-ॿ]/.test(row.original) ? 'unicode' : draft.mode;
      input.value = legacy ? GoatFXNepaliData.decode(row.original) : row.original;
      syncInput();
      refresh(false);
      message('Live · '+row.name);
    }
    function schedule(ms) {
      clearTimeout(timer);
      timer = setTimeout(sync,ms);
    }
    function queueEdit() {
      if (!target) return;
      const queued = !!pending;
      pending = null;
      try {
        const text = mode.value === 'preeti' ? encode(preview.value) : preview.value;
        pending = {text,mode:mode.value};
        if (!running && !queued) schedule(100);
      } catch (error) { message(error.message,true); }
    }
    // Serialize reads and writes so typing during a slow host call stays local.
    async function sync() {
      if (!pending && (!panel.isConnected || document.hidden || busy || GoatFXBridge.isBusy())) {
        schedule(350);
        return;
      }
      running = true;
      const edit = pending;
      pending = null;
      try {
        const reply = await GoatFXBridge.call(edit ? 'nepaliEdit' : 'nepaliSelection',
          edit ? Object.assign({},target,edit) : {});
        if (!reply.ok) throw new Error(reply.error || (reply.notices || []).join(' ') || 'Live editing unavailable.');
        const row = reply.value;
        if (edit && row.id != null) {
          target = row;
          message('Live · '+row.name);
        } else if (row.changed) {
          pending = null;
          target = null;
          message('Selection or text changed. Refreshing…');
        } else if (panel.isConnected) follow(row);
      } catch (error) {
        message(error.message,true);
      } finally {
        running = false;
        schedule(pending ? 60 : 320);
      }
    }
    input.oninput = () => refresh();
    preview.oninput = () => { choices.textContent = ''; update(); queueEdit(); };
    mode.onchange = () => { update(); queueEdit(); };
    update();
    if (GoatFXBridge.connected) schedule(0);
  }
  window.GoatFXNepali = {build,attachPreview,displayLabel};
}());
