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
    input.placeholder='Plain text, SRT, VTT or start | end | word (seconds)';
    input.spellcheck=false;
    const file=node(panel,'input');
    file.type='file'; file.accept='.srt,.vtt,.txt,text/plain,text/vtt'; file.hidden=true;
    const tools=node(panel,'div','actions');
    const importer=ui.button(tools,'Import transcript',()=>file.click());
    const align=ui.button(tools,'Align Words',alignWords);
    align.title='Align plain text with saved comp audio locally';
    const cancel=ui.button(tools,'Cancel',()=>{cancel.disabled=true;if(job)job.cancel();});
    cancel.hidden=true;
    const progress=node(panel,'progress');
    progress.setAttribute('aria-label','Word alignment');
    progress.max=100;progress.hidden=true;
    const reportBox=node(panel,'div','alignment-result');
    let job=null, aligned=null, original='', stopping=false;
    function resetAlignment() {
      origin.disabled=false;
      aligned=null;
      original='';
      reportBox.textContent='';
    }
    function displayResult(result) {
      const {rows,seconds,peakMiB,swapBefore,swapAfter}=result;
      const flagged=[];
      input.value=rows.map((row,index)=>{
        if(row.confidence<0.6 || row.end<=row.start || (index && row.start<rows[index-1].end))flagged.push(index);
        return [row.start.toFixed(3),row.end.toFixed(3),row.word].join(' | ');
      }).join('\n');
      reportBox.textContent='';
      const swap=swapBefore==null||swapAfter==null?'Swap unavailable':'System swap '+Math.round(swapBefore)+' → '+Math.round(swapAfter)+' MiB';
      node(reportBox,'p','muted',seconds+' s · Peak '+peakMiB+' MiB · '+swap);
      if(swapAfter-swapBefore>=512)node(reportBox,'p','caption-error','High swap growth. Consider Whisper small.');
      const restore=ui.button(reportBox,'Restore transcript',()=>{
        input.value=original;resetAlignment();show('');
      });
      restore.title='Discard timings and restore the exact input';
      if(flagged.length){
        const list=node(reportBox,'details');
        node(list,'summary','','Review words · '+flagged.length);
        const buttons=node(list,'div','actions');
        flagged.forEach(index=>{
          const row=rows[index];
          ui.button(buttons,(index+1)+' · '+row.word+' · '+Math.round(row.confidence*100)+'%',()=>{
            const lines=input.value.split('\n');
            if(!lines[index])return;
            const at=lines.slice(0,index).join('\n').length+(index?1:0);
            input.focus();
            input.setSelectionRange(at,at+lines[index].lastIndexOf('|'));
            input.scrollTop=Math.max(0,(index-1)*parseFloat(getComputedStyle(input).lineHeight));
          });
        });
      }
      show(rows.length+' words aligned · '+flagged.length+' to review');
    }
    async function alignWords() {
      const text=input.value;
      if(!text.trim()||text.includes('|')||text.includes('-->')){show('Paste plain transcript text first.',[],true);return;}
      lock(true);cancel.hidden=false;cancel.disabled=false;progress.hidden=false;progress.value=0;
      show('Checking saved comp…');
      try {
        const context=await call('alignContext',{origin:options.origin});
        if(cancel.disabled||stopping)throw Error('Alignment canceled.');
        const load=window.cep_node.require;
        const path=new CSInterface().getSystemPath(SystemPath.EXTENSION)+'/align-words.cjs';
        if(load.cache&&load.resolve)delete load.cache[load.resolve(path)];
        job=load(path).start(context,text,event=>{progress.value=event.percent;show(event.stage+' · '+event.percent+'%');});
        const result=await job.done;
        const words=text.trim().split(/\s+/);
        if(result.rows.length!==words.length||result.rows.some((row,i)=>row.word!==words[i]))throw Error('Word mismatch. Transcript unchanged.');
        original=text;
        aligned=context;
        displayResult(result);
      } catch(error){show(error.message,[],true);}
      finally{job=null;lock(false);cancel.hidden=progress.hidden=true;}
    }
    window.addEventListener('beforeunload',()=>{stopping=true;if(job)job.cancel();},{once:true});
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
    const origin=ui.field(fields,'origin',options,['Comp start','Playhead'],'Timing start');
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
    function lock(value) { origin.disabled=value||!!aligned; align.disabled=create.disabled=update.disabled=importer.disabled=input.disabled=value; }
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
        resetAlignment();
        input.value=text;
        show('');
      } catch (_) { show('Use UTF-8 or Unicode text with a byte order mark.',[],true); }
      finally { file.value=''; lock(false); }
    });
    input.addEventListener('input',()=>{if(!input.value.includes('|'))resetAlignment();show('');});
    async function apply(updating) {
      if(aligned){
        const rows=input.value.trim().split(/\r?\n/);
        const source=original.trim().split(/\s+/);
        if(rows.length!==source.length || rows.some((line,i)=>line.split('|').length!==3||line.split('|')[2].trim()!==source[i])){
          show('Only edit the times, or restore the transcript.',[],true);return;
        }
      }
      const {words,skipped}=parse(input.value);
      if(aligned && skipped.length){show('Fix the flagged times first.',skipped,true);return;}
      if (!words.length) { show('Enter a valid transcript.',skipped,true); return; }
      if (!size.value || !size.checkValidity()) { show('Use a size from 1 to 1296 px.',skipped,true); return; }
      lock(true);
      show(updating?'Updating…':'Creating…');
      try {
        const style=Object.assign({},options,{font:font.value,color:color.value,size:Number(size.value),
          wordsPerLine:Number(options.wordsPerLine),maxLines:Number(options.maxLines)});
        const result=await call('autoCaptions',{words,style,update:updating,aligned});
        show(result.message,skipped.concat(result.skipped),!result.count);
      } catch (e) { show(e.message,skipped,true); }
      finally { lock(false); }
    }
  }
  root.GoatFXAutoCaptions={parse,build};
}(typeof window==='undefined'?module.exports:window));
