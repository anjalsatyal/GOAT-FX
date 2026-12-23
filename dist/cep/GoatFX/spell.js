(function () {
  'use strict';
  // Providers own tokenization and suggestions. Keep AE offsets in the unmodified source.
  const english = {
    tokens(text) { return text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g); },
    check(words) {
      const path = new CSInterface().getSystemPath(SystemPath.EXTENSION) + '/spell-english.js';
      return new Promise((resolve,reject) => {
        const child = window.cep_node.require('child_process').execFile('/usr/bin/osascript',
          ['-l','JavaScript',path], {timeout:30000}, (err,out) => {
            if (err) return reject(Error('macOS spell check failed. ' + err.message));
            try { resolve(JSON.parse(out)); } catch (e) { reject(e); }
          });
        child.stdin.on('error',reject);
        child.stdin.end(JSON.stringify(words));
      });
    }
  };
  function node(parent,tag,text,cls) {
    const n=document.createElement(tag);
    if (cls) n.className=cls;
    if (text) n.textContent=text;
    parent.appendChild(n);
    return n;
  }
  async function call(command,args) {
    const r=await GoatFXBridge.call(command,args);
    if (!r.ok) throw Error(r.error || r.notices[0] || 'Scan again.');
    return r.value;
  }
  function attach(parent,grid,provider=english) {
    const launch=node(grid,'button','Spell Check');
    const panel=node(parent,'section','','surface spell');
    panel.hidden=true;
    node(panel,'h3','Spell Check · English');
    const scope=node(panel,'select');
    scope.setAttribute('aria-label','Spell check scope');
    for (const [key,label] of [['auto','Selection or whole comp'],['comp','Whole comp'],['project','Whole project']]) {
      node(scope,'option',label).value=key;
    }
    const controls=node(panel,'div','','actions');
    const status=node(panel,'p','Scan to review English text.','muted');
    status.setAttribute('role','status');
    const warnings=node(panel,'div','','spell-notes');
    const list=node(panel,'div','','spell-results');
    let busy=false, stop=false, matches=[], token, summary, limit;
    function button(parent,label,fn,cls) {
      const b=node(parent,'button',label,cls);
      b.onclick=async () => {
        if (busy) return;
        busy=true;
        scope.disabled=true;
        panel.setAttribute('aria-busy','true');
        try { await fn(); }
        catch (e) { status.textContent=e.message; }
        finally { busy=false; scope.disabled=false; cancel.hidden=true; panel.removeAttribute('aria-busy'); }
      };
      return b;
    }
    button(controls,'Scan',scan,'primary');
    const cancel=node(controls,'button','Cancel');
    cancel.hidden=true;
    cancel.onclick=()=>{ stop=true; status.textContent='Stopping…'; };
    launch.onclick=()=>{
      const open=panel.hidden;
      GoatFXMotion.setVisible(panel,open,{collapse:true,trigger:launch});
      launch.setAttribute('aria-expanded',String(open));
      if (open) panel.scrollIntoView({block:'start'});
    };
    function clear() {
      list.textContent=warnings.textContent='';
      matches=[]; limit=25;
      status.textContent='Scan to review English text.';
    }
    scope.onchange=clear;
    async function scan() {
      clear(); stop=false; cancel.hidden=false;
      status.textContent='Reading text layers…';
      const known=new Set(await call('spellDictionary',{}));
      const candidates=[], words=new Set(), notes=[];
      let batch, count=0;
      do {
        batch=await call('spellRead',{scope:scope.value,token:batch && batch.token});
        token=batch.token;
        for (const row of batch.rows) {
          count++;
          for (const m of provider.tokens(row.text)) {
            const word=m[0], pos=m.index;
            if (known.has(word.toLowerCase()) || row.blocked.some(([a,b])=>pos<b && pos+word.length>a)) continue;
            candidates.push({row,word,pos});
            words.add(word);
          }
        }
        notes.push(...batch.warnings);
        status.textContent='Reading '+batch.scope+' · '+count+' text values · '+batch.progress+' items';
        await new Promise(resolve=>setTimeout(resolve,12));
        if (stop) { status.textContent='Scan canceled.'; return; }
      } while (!batch.done);
      const unique=Array.from(words), suggestions=new Map();
      for (let i=0;i<unique.length;i+=400) {
        status.textContent='Checking English · '+i+' / '+unique.length+' words';
        for (const [word,choices] of await provider.check(unique.slice(i,i+400))) suggestions.set(word,choices);
        if (stop) { status.textContent='Scan canceled.'; return; }
      }
      matches=candidates.filter(m=>suggestions.has(m.word));
      for (const m of matches) m.choices=suggestions.get(m.word);
      summary=batch.scope+' · '+count+' text values';
      warnings.textContent=notes.join('\n');
      render();
    }
    async function fix(match,to,all) {
      const groups=new Map();
      for (const m of matches) {
        if (m.row.reason || (all ? m.word!==match.word : m!==match)) continue;
        if (!groups.has(m.row.id)) groups.set(m.row.id,[]);
        groups.get(m.row.id).push(m.pos);
      }
      const edits=Array.from(groups,([id,offsets])=>({id,offsets}));
      const result=await call('spellFix',{token,word:match.word,to,edits});
      const updated=new Map(result.fixed.map(item=>[item.id,item.text]));
      let total=0;
      matches=matches.filter(m=>{
        if (!updated.has(m.row.id)) return true;
        m.row.text=updated.get(m.row.id);
        const offsets=groups.get(m.row.id);
        if (offsets.includes(m.pos)) { total++; return false; }
        m.pos+=offsets.filter(p=>p<m.pos).length*(to.length-match.word.length);
        return true;
      });
      warnings.textContent=result.warnings.concat(warnings.textContent || []).join('\n');
      render('Fixed '+total+'. '+(result.warnings[0] || ''));
    }
    function render(info='') {
      list.textContent='';
      status.textContent=info+' '+summary+' · '+matches.length+' flagged';
      const counts=new Map();
      for (const m of matches) if (!m.row.reason) counts.set(m.word,(counts.get(m.word)||0)+1);
      for (const m of matches.slice(0,limit)) {
        const {row,word,pos,choices}=m;
        const card=node(list,'article','','spell-row');
        const location=row.comp+' / '+row.layer+(row.key?' · #'+row.key:'')+' · '+row.time.toFixed(3)+'s';
        const jump=button(card,location,async()=>{status.textContent=await call('spellJump',{token,id:row.id});},'spell-jump');
        card.onclick=e=>{ if (!e.target.closest('button,select,input')) jump.click(); };
        const context=node(card,'div');
        context.append(document.createTextNode(row.text.slice(Math.max(0,pos-24),pos)));
        node(context,'strong',word);
        context.append(document.createTextNode(row.text.slice(pos+word.length,pos+word.length+24)));
        const field=node(card,choices.length?'select':'input');
        field.setAttribute('aria-label','Replacement for '+word);
        if (choices.length) choices.forEach(choice=>node(field,'option',choice));
        else { field.placeholder='No suggestions · type a correction'; field.spellcheck=false; }
        field.disabled=!!row.reason;
        if (row.reason) node(card,'span',row.reason+' · read only','muted');
        const actions=node(card,'div','','spell-buttons');
        if (!row.reason) {
          button(actions,'Fix',()=>fix(m,field.value,false),'primary');
          button(actions,'Fix All',()=>fix(m,field.value,true)).title='Replace '+counts.get(word)+' exact matches in this scan';
        }
        button(actions,'Ignore',()=>{matches=matches.filter(x=>x!==m); render();});
        button(actions,'Add to Dictionary',async()=>{
          await call('spellDictionary',{word});
          matches=matches.filter(x=>x.word.toLowerCase()!==word.toLowerCase());
          render('Saved '+word+' in GOAT FX.');
        });
      }
      if (matches.length>limit) button(list,'Show more',()=>{limit+=25; render();});
    }
  }
  window.GoatFXSpell={attach};
}());
