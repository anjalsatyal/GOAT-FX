(function () {
  'use strict';
  const {convert, encode} = GoatFXNepaliData;
  const ganess = new FontFace('Goat Ganess','local("Ganess")');
  document.fonts.add(ganess);
  const ganessReady = ganess.load().then(()=>true,()=>false);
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
    node(parent,'h1','','Nepali Type');
    const panel = node(parent,'section','surface nepali-type');
    const editors = node(panel,'div','nepali-editors');
    const input = field(editors,'Roman Nepali or Devanagari','textarea');
    input.classList.add('roman-text');
    input.placeholder = 'mero naam anjal ho';
    input.rows = 3;
    const preview = field(editors,'Edit Nepali spelling','textarea');
    const previewField = preview.parentNode;
    preview.rows = 3;
    preview.lang = 'ne';
    // Legacy fonts need visual-order glyphs. Keep the editable value in Unicode.
    let hasGaness = false;
    const mirrors = new Map();
    function attachPreview(edit) {
      if (!hasGaness) return;
      const wrap = node(edit.parentNode,'div','nepali-spelling');
      wrap.appendChild(edit);
      const face = node(wrap,'div','ganess-preview');
      face.setAttribute('aria-hidden','true');
      function sync() {
        face.hidden = mode.value !== 'ganess' || (document.activeElement===edit && !!edit.value);
        if (face.hidden) return;
        try { face.textContent = encode(edit.value || 'नमस्ते'); }
        catch (error) { face.hidden = true; return; }
        face.classList.toggle('sample',!edit.value);
        face.scrollTop = edit.scrollTop;
      }
      edit.addEventListener('focus',sync);
      edit.addEventListener('blur',sync);
      edit.addEventListener('input',sync);
      face.onclick = () => edit.focus();
      mirrors.set(edit,sync);
      sync();
    }
    const choices = node(panel,'div','actions nepali-choices');
    const outputGroup = node(panel,'div','nepali-output');
    const mode = field(outputGroup,'Output for text and selected layers','select');
    mode.parentNode.firstChild.textContent = 'Output format';
    mode.parentNode.classList.add('nepali-format');

    node(mode,'option','','Preeti').value = 'preeti';
    node(mode,'option','','Unicode').value = 'unicode';
    node(mode,'option','','English').value = 'english';
    function legacyMode() { return mode.value==='ganess' || mode.value==='preeti'; }
    function draft() { return mode.value==='english' ? input : preview; }
    const hint = node(outputGroup,'p','muted');
    const raw = field(outputGroup,'Preeti clipboard text','textarea');
    raw.readOnly = true;
    raw.rows = 2;
    raw.onclick = () => raw.select();
    const actions = node(outputGroup,'div','actions');
    const create = button(actions,'Create text layer',() => run(async () => {
      const result = await host('nepaliApply',{create:true,mode:mode.value,rows:[{text:output(draft().value)}]});
      return 'Created a text layer in '+result.font+'.';
    }),true);
    // Copy has no dependency on an AE action, including pending layer reads.
    const copy = button(actions,'Copy Preeti',() => {
      const target = legacyMode() ? raw : draft();
      let copied = false;
      try {
        if (target === raw) raw.value = output(draft().value);
        copied = !!target.value.trim() && copyText(target);
      } catch (error) { /* Keep the exact output selected for manual copy. */ }
      if (!copied) {
        target.focus();
        target.select();
      }
      copyFeedback.className = copied ? 'muted' : 'caption-error';
      copyFeedback.textContent = copied ? 'Copied the entire '+(target===raw?'Preeti':target===input?'English':'Unicode')+' output.' :
        'Automatic copy failed. Press ⌘C to copy the selected text.';
    });
    const copyFeedback = node(outputGroup,'p','muted');
    copyFeedback.setAttribute('role','status');
    const batch = node(parent,'section','surface nepali-type');
    node(batch,'h3','','Selected layers');
    node(batch,'p','muted','Convert each layer separately. Locked layers, existing Ganess or Preeti and animated Source Text are skipped.');
    button(batch,'Load selected text',() => run(async () => {
      const data = await host('nepaliRead');
      mirrors.forEach((sync,edit)=>{if(edit!==preview) mirrors.delete(edit);});
      list.textContent = '';
      const fields = data.rows.map(row => {
        const edit = field(list,row.name,'textarea');
        edit.lang = 'ne';
        edit.rows = 2;
        edit.value = convert(row.original);
        attachPreview(edit);
        const english = field(list,row.name,'textarea');
        english.value = row.original;
        english.className = 'roman-text';
        english.rows = 2;
        toggleLanguage(edit.parentNode.closest('label'),english.parentNode);
        return {edit,english};
      });
      button(list,'Apply to selected layers',() => run(async () => {
        const rows = data.rows.map((row,i) => ({id:row.id, original:row.original, text:output((mode.value==='english' ? fields[i].english : fields[i].edit).value)}));
        const result = await host('nepaliApply',{compId:data.compId,mode:mode.value,rows});
        fields.forEach(pair=>mirrors.delete(pair.edit));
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
    function toggleLanguage(nepali,english) {
      nepali.hidden = mode.value==='english';
      english.hidden = !nepali.hidden;
    }
    function output(text) {
      if (!text.trim()) throw new Error('Enter text first.');
      return legacyMode() ? encode(text) : text;
    }
    function update() {
      copyFeedback.textContent = '';
      mirrors.forEach(sync=>sync());
      const english = mode.value==='english';
      previewField.hidden = choices.hidden = english;
      input.parentNode.firstChild.textContent = english ? 'English text' : 'Roman Nepali or Devanagari';
      input.setAttribute('aria-label',input.parentNode.firstChild.textContent);
      input.placeholder = english ? 'Type your text' : 'mero naam anjal ho';
      list.querySelectorAll('.roman-text').forEach(el=>toggleLanguage(el.parentNode.previousElementSibling,el.parentNode));
      const legacy = legacyMode();
      copy.textContent = legacy ? 'Copy Preeti' : english ? 'Copy English' : 'Copy Unicode';
      create.disabled = copy.disabled = !draft().value.trim();
      raw.value = '';
      raw.parentNode.hidden = !legacy || !preview.value.trim();
      hint.textContent = english ? 'Poppins SemiBold · Tracking −50' : legacy ? (preview.value.trim() ? 'After pasting, set the font to '+mode.selectedOptions[0].textContent+'.' : 'Enter text to see the Preeti encoding.') : 'Use a Devanagari font for Nepali text.';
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
            if (!choices.firstChild) node(choices,'span','muted','Spelling options');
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
    let needsConversion = false;
    input.oninput = () => {
      needsConversion = mode.value==='english';
      if (needsConversion) update();
      else refresh();
    };
    preview.oninput = () => { choices.textContent = ''; update(); };
    let chosen = false;
    mode.onchange = () => {
      chosen = true;
      if (needsConversion && mode.value!=='english') {
        needsConversion = false;
        refresh();
      } else update();
    };
    ganessReady.then(available=>{
      if (!available) return;
      hasGaness = true;
      const option = node(mode,'option','','Ganess');
      option.value = 'ganess';
      mode.insertBefore(option,mode.firstChild);
      if (!chosen) mode.value = 'ganess';
      attachPreview(preview);
      list.querySelectorAll('textarea[lang=ne]').forEach(attachPreview);
      update();
    });
    update();
  }
  window.GoatFXNepali = {build};
}());
