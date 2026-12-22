// Preserve transcript spelling. Only subtitle markup and whitespace are normalized.
(function (root) {
  'use strict';
  const clock = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)[.,](\d{3})$/;
  const seconds = /^(?:\d+(?:\.\d+)?|\.\d+)$/;
  function time(value) {
    const m = clock.exec(value);
    return m ? Number(m[1] || 0)*3600 + Number(m[2])*60 + Number(m[3]) + Number(m[4])/1000 : NaN;
  }
  function clean(text) {
    const entities = {amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"',apos:"'",lrm:'\u200e',rlm:'\u200f'};
    return text.replace(/<\/?(?:[a-z][^<>]*|[0-9:.]+)>/gi,'')
      .replace(/&(amp|lt|gt|nbsp|quot|apos|lrm|rlm);/g,(_,key)=>entities[key]);
  }
  function parse(input) {
    const lines = input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n');
    const words = [], skipped = [];
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
    function add(start,end,text,line) {
      const tokens = text.trim().split(/\s+/);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start<0 || end<=start || !tokens[0]) {
        skipped.push('Line '+line+' · invalid time or text');
        return;
      }
      if (words.length && words[words.length-1].end>start) {
        skipped.push('Line '+line+' · overlapping or out of order');
        return;
      }
      const weights = tokens.map(t=>Array.from(segmenter ? segmenter.segment(t) : t).length);
      const total = weights.reduce((a,b)=>a+b,0);
      let at=start, used=0;
      tokens.forEach((text,i)=>{
        used+=weights[i];
        const next = i===tokens.length-1 ? end : start+(end-start)*used/total;
        words.push({text,start:at,end:next,line});
        at=next;
      });
    }
    if (!input.includes('-->') && !/^\s*WEBVTT\b/.test(input)) {
      lines.forEach((row,i)=>{
        if (!row.trim()) return;
        const fields=row.split('|').map(v=>v.trim());
        if (fields.length!==3 || !seconds.test(fields[0]) || !seconds.test(fields[1])) {
          skipped.push('Line '+(i+1)+' · expected start | end | word');
        } else add(Number(fields[0]),Number(fields[1]),fields[2],i+1);
      });
    } else {
      for (let i=0;i<lines.length;) {
        if (!lines[i].trim()) { i++; continue; }
        const first=i;
        while (i<lines.length && lines[i].trim()) i++;
        if (/^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[first])) continue;
        const index = lines[first].includes('-->') ? first : first+1;
        const match = index<i && /^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/.exec(lines[index].trim());
        if (!match) { skipped.push('Line '+(first+1)+' · invalid subtitle cue'); continue; }
        const body = lines.slice(index+1,i);
        if (body.some(t=>t.includes('-->'))) {
          skipped.push('Line '+(index+1)+' · separate cues with a blank line');
          continue;
        }
        add(time(match[1]),time(match[2]),clean(body.join(' ')),index+1);
      }
    }
    return {words,skipped};
  }

  function build(parent,ui,call) {
    function node(parent,name,cls,text) {
      const element=document.createElement(name);
      if (cls) element.className=cls;
      if (text) element.textContent=text;
      parent.appendChild(element);
      return element;
    }
    const panel=node(parent,'details','auto-captions');
    node(panel,'summary','','Auto Captions');
    const field=node(panel,'label','field');
    node(field,'span','','Transcript');
    const input=node(field,'textarea');
    input.rows=5;
    input.placeholder='SRT, VTT or start | end | word (seconds)';
    input.spellcheck=false;
    const file=node(panel,'input');
    file.type='file'; file.accept='.srt,.vtt,.txt,text/plain,text/vtt'; file.hidden=true;
    const importer=ui.button(panel,'Import transcript',()=>file.click());
    importer.title='Import SRT, VTT or UTF-8 timed text';
    const options={wordsPerLine:4,maxLines:2,font:'',size:64,position:'Bottom',origin:'Comp start'};
    const fields=node(panel,'div','fields');
    const range=n=>Array.from({length:n},(_,i)=>String(i+1));
    ui.field(fields,'wordsPerLine',options,range(10),'Words per line');
    ui.field(fields,'maxLines',options,range(3),'Max lines');
    const font=ui.field(fields,'font',options,[{label:'Auto',value:''}],'Font');
    const size=ui.field(fields,'size',options,null,'Size (px)');
    size.type='number'; size.min='1'; size.max='1296';
    const colorLabel=node(fields,'label','field');
    node(colorLabel,'span','','Color');
    const color=node(colorLabel,'input');
    color.type='color'; color.value='#ffffff';
    ui.field(fields,'position',options,['Top','Center','Bottom'],'Position');
    ui.field(fields,'origin',options,['Comp start','Playhead'],'Timing start');
    const actions=node(panel,'div','actions');
    const create=ui.button(actions,'Create captions',()=>apply(false),true);
    const update=ui.button(actions,'Update captions',()=>apply(true));
    update.title='Reflow this comp’s Auto Captions at their original start';
    const status=node(panel,'p','muted');
    status.setAttribute('role','status');
    const issues=node(panel,'details');
    const summary=node(issues,'summary'), report=node(issues,'div');
    function show(text, skipped=[], error=false) {
      status.textContent=text;
      status.className=error?'caption-error':'muted';
      issues.hidden=!skipped.length;
      summary.textContent='Skipped · '+skipped.length;
      report.textContent=skipped.join('\n');
    }
    show('');
    let loaded=false;
    panel.addEventListener('toggle',async()=>{
      if (!panel.open || loaded) return;
      loaded=true;
      try {
        const faces=await call('autoCaptionFonts');
        faces.forEach(face=>font.add(new Option(face.label,face.name)));
      } catch (e) { loaded=false; show(e.message,[],true); }
    });
    function lock(value) { create.disabled=update.disabled=importer.disabled=input.disabled=value; }
    file.addEventListener('change',async()=>{
      const selected=file.files[0];
      if (!selected) return;
      lock(true);
      try {
        const data=await selected.arrayBuffer();
        const bytes=new Uint8Array(data);
        const encoding=bytes[0]===255 && bytes[1]===254 ? 'utf-16le' :
          bytes[0]===254 && bytes[1]===255 ? 'utf-16be' : 'utf-8';
        const text=new TextDecoder(encoding,{fatal:true}).decode(data);
        input.value=text;
        show('');
      } catch (_) { show('Use UTF-8 or Unicode text with a byte order mark.',[],true); }
      finally { file.value=''; lock(false); }
    });
    input.addEventListener('input',()=>show(''));
    async function apply(updating) {
      const {words,skipped}=parse(input.value);
      if (!words.length) { show('Enter a valid transcript.',skipped,true); return; }
      if (!size.value || !size.checkValidity()) { show('Use a size from 1 to 1296 px.',skipped,true); return; }
      lock(true);
      show(updating?'Updating…':'Creating…');
      try {
        const style=Object.assign({},options,{font:font.value,color:color.value,size:Number(size.value),
          wordsPerLine:Number(options.wordsPerLine),maxLines:Number(options.maxLines)});
        const result=await call('autoCaptions',{words,style,update:updating});
        show(result.message,skipped.concat(result.skipped),!result.count);
      } catch (e) { show(e.message,skipped,true); }
      finally { lock(false); }
    }
  }
  root.GoatFXAutoCaptions={parse,build};
}(typeof window==='undefined'?module.exports:window));
