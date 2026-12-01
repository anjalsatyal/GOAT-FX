/* Pure caption editing helpers. Transliteration preserves words; it does not translate. */
(function (root) {
  'use strict';
  var consonants = {'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'ng','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'ny','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'w','श':'sh','ष':'sh','स':'s','ह':'h','ळ':'l'};
  var vowels = {'अ':'a','आ':'aa','इ':'i','ई':'i','उ':'u','ऊ':'u','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au'};
  var marks = {'ा':'aa','ि':'i','ी':'i','ु':'u','ू':'u','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au'};
  function romanize(text) {
    var common={'छ':'chha','म':'ma','र':'ra'};
    text = String(text).replace(/[\u0900-\u0963\u0966-\u097f]+/g,function(word){return common[word]||word;}); var out = '', i;
    for (i = 0; i < text.length; i++) {
      var c = text.charAt(i), next = text.charAt(i + 1);
      if (consonants[c]) {
        out += consonants[c];
        if (marks[next]) { out += marks[next]; i++; }
        else if (next === '्') { i++; }
        else if (/[\u0900-\u097f]/.test(next) && next !== '।' && next !== '॥') { out += 'a'; }
      } else if (vowels[c]) { out += vowels[c]; }
      else if (c === 'ं' || c === 'ँ') { out += 'n'; }
      else if (c === 'ः') { out += 'h'; }
      else if (c === '।' || c === '॥') { out += '.'; }
      else if (c >= '०' && c <= '९') { out += String(c.charCodeAt(0) - '०'.charCodeAt(0)); }
      else if (c !== '्' && c !== '़') { out += c; }
    }
    return out;
  }
  function scriptDraft(text) {
    var lines=String(text).replace(/\r\n?/g,'\n').split('\n').filter(function(line){return /\S/.test(line);});
    if(!lines.length||lines.length>300)throw new Error('Use 1–300 non-empty script lines, one caption per line.');
    return lines.map(function(line){return {start:null,end:null,text:romanize(line.trim()),original:line.trim(),reviewed:false,note:'Untimed script. Enter start/end seconds from your audio or import a timed SRT. No timing has been guessed.'};});
  }
  function exportSrt(cues) {
    function stamp(value){var ms=Math.round(Number(value)*1000),h=Math.floor(ms/3600000);ms%=3600000;var m=Math.floor(ms/60000);ms%=60000;var sec=Math.floor(ms/1000);ms%=1000;function pad(n,width){return (new Array(width+1).join('0')+n).slice(-width);}return pad(h,2)+':'+pad(m,2)+':'+pad(sec,2)+','+pad(ms,3);}
    return cues.map(function(cue,i){return (i+1)+'\n'+stamp(cue.start)+' --> '+stamp(cue.end)+'\n'+cue.text;}).join('\n\n')+'\n';
  }
  function parseSrt(text) {
    text = String(text).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
    var blocks = text.split(/\n\s*\n/), cues = [];
    function seconds(h,m,s,ms) { return Number(h)*3600+Number(m)*60+Number(s)+Number(ms)/1000; }
    blocks.forEach(function (block, index) {
      var lines = block.split('\n'); if (/^\d+$/.test(lines[0])) { lines.shift(); }
      var match = /^(\d{2,}):(\d{2}):(\d{2})[,.](\d{3})\s+-->\s+(\d{2,}):(\d{2}):(\d{2})[,.](\d{3})\s*$/.exec(lines.shift() || '');
      if (!match || [match[2],match[3],match[6],match[7]].some(function (v) { return Number(v)>59; })) { throw new Error('Invalid SRT time in cue '+(index+1)+'.'); }
      var original=lines.join('\n').replace(/<\/?(?:i|b|u)>/gi,'');
      cues.push({start:seconds(match[1],match[2],match[3],match[4]),end:seconds(match[5],match[6],match[7],match[8]),text:romanize(original),original:original,reviewed:false,note:'Imported timing; check placement and spelling.'});
    });
    if (!cues.length || cues.length > 300) { throw new Error('Import 1–300 SRT cues at a time.'); } return cues;
  }
  var api={romanize:romanize,scriptDraft:scriptDraft,parseSrt:parseSrt,exportSrt:exportSrt};
  if (typeof module !== 'undefined' && module.exports) { module.exports=api; } root.EditSuiteCaptionData=api;
}(typeof window !== 'undefined' ? window : globalThis));
