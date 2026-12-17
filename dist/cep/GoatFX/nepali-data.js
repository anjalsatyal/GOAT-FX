// Offline Roman spelling choices. First spelling is the default.
(function (root) {
  'use strict';
  const words = Object.create(null);
  const entries = `
namaste नमस्ते
namaskar नमस्कार
mero मेरो
merai मेरै
meri मेरी
ma म मा
maa मा म
malai मलाई
maile मैले
naam,name,nam नाम
anjal अन्जल अञ्जल
ho हो
hoina,haina होइन हैन
hai है
nepal नेपाल
nepali नेपाली
man,mann मन मान
parchha,parcha,parxa पर्छ
timi तिमी
timro तिम्रो
timilai तिमीलाई
timile तिमीले
tapaai,tapai,tapain तपाईं तपाईँ
tapailai तपाईंलाई
tapaiko तपाईंको
hajur,hajoor हजुर
k,ke के
ko को
ka का कहाँ
ki कि की
kasari कसरी
kaha,kahan कहाँ
kina किन
kasto कस्तो
kasti कस्ती
kati कति
kahile,kaile कहिले
gardai गर्दै
garchu,garchhu,garxu गर्छु
garcha,garchha,garxa गर्छ
garna गर्न
garne गर्ने
gara गर
cha,chha,xa छ च
chu,chhu,xu छु
chau,chhau,xau छौ
chhaun,chaun,xaun छौँ
chan,chhan,xan छन्
chaina,chhaina,xaina छैन
chai,chahi चाहिँ चाइ
ramro राम्रो
ramri राम्री
maya माया
dherai धेरै
pani पनि पानी
paani पानी
ra र
ta त ट
ni नि नी
nai नै
la ल
lai लाई
le ले
aaja,aja आज
bholi भोलि
hijo हिजो
aba अब
ahile,aile अहिले
yo यो
tyo त्यो
yaha,yahan यहाँ
tyaha त्यहाँ
hamro,haamro हाम्रो
hami,haami हामी
sabai सबै
sathi,saathi साथी
sanga सँग
sangai सँगै
sang सँग
bhayo भयो
bhayeko भएको
huncha,hunchha,hunxa हुन्छ
hunuhuncha,hunuhunchha,hunuhunxa हुनुहुन्छ
thik,theek ठीक ठिक
dhanyabad,dhanyavad,dhanyavaad,dhanyabaad धन्यवाद
swagat स्वागत
kathmandu,ktm काठमाडौं काठमाडौँ
pokhara पोखरा
desh देश
sundar सुन्दर
sansar संसार
shubh,subha,shubha शुभ
din दिन
raat रात
khusi,khushi खुशी खुसी
janmadin जन्मदिन
badhai बधाई
shubhakamana शुभकामना
jindagi जिन्दगी
jiwan,jeevan जीवन
ghar घर
bata बाट
aama आमा
buba,buwa बुवा
dai दाइ
didi दिदी
bhai भाइ
bahini बहिनी
ek एक
dui दुई
tin तीन तिन
hoin होइन
thiyo थियो
aau आऊ
jaau जाऊ
feri फेरि
sanchai सञ्चै सन्चै
preeti,priti प्रीति
ram,raam राम
sita,seeta सीता
aakash,akash आकाश
sagar सागर
suman सुमन
sushil सुशील
sanjay सञ्जय
rajesh राजेश
kumar कुमार
sharma शर्मा
thapa थापा
gurung गुरुङ
shrestha श्रेष्ठ
nepalma नेपालमा
nepalko नेपालको
nepaliko नेपालीको
nepalima नेपालीमा
nepalilai नेपालीलाई
khabar खबर
samachar समाचार
video भिडियो
geet गीत
katha कथा
sapana सपना
aafno,afno आफ्नो
aafai,afai आफैँ
sabaile सबैले
sabailai सबैलाई
hajurko हजुरको
hajurlai हजुरलाई
tapaiharu तपाईंहरू
timiharu तिमीहरू
hamilai हामीलाई
hamile हामीले
usle उसले
uha उहाँ
uni उनी
unko उनको
uniharu उनीहरू
jasle जसले
kasle कसले
kohi,koi कोही
kehi केही
kun कुन
euta एउटा
arko अर्को
sano सानो
thulo ठूलो
naya नयाँ
purano पुरानो
sadhai सधैँ
jasto जस्तो
jindagima जिन्दगीमा
samaya,samay समय
bela बेला
aayo आयो
aayeko आएको
auna,aauna आउन
aaucha,aucha,aauchha,aauxa आउँछ
jancha,janchha,janxa जान्छ
jana जान जना
jaane जाने
janma जन्म
baschu,baschhu,basxu बस्छु
bascha,baschha,basxa बस्छ
garchau,garchhau,garxau गर्छौ
gardachhu,gardachu गर्दछु
gareko गरेको
gare गरें गरे
gari गरी गरि
garnu गर्नु
garnus गर्नुहोस्
bhanna भन्न
bhane भने
bhanera भनेर
bhanne भन्ने
bhanda भन्दा
bhaye भए
bhayena भएन
hun हुन हुन्
huna हुन
hunuhos हुनुहोस्
hunu हुनु
hune हुने
hu हुँ
hau हौ
lagcha,lagchha,lagxa लाग्छ
lagyo लाग्यो
chahanchu,chahanchhu,chahanxu चाहन्छु
chahincha,chahinchha चाहिन्छ
sakcha,sakchha,sakxa सक्छ
sakchu,sakchhu,sakxu सक्छु
paryo पर्यो पर्‍यो
parne पर्ने
thye,thiye थिए थिएँ
thiyen थिएँ
thiyau थियौ
chhuina,chuina,xuina छुइनँ छैन
bihan बिहान
beluka बेलुका
sajha साँझ साझा
khana खाना खान
khaye खाएँ खाए
khayau खायौ
chiso चिसो
mitho मीठो मिठो
sukha सुख
dukha दुःख
prem प्रेम
mutu मुटु
yaad याद
samjhana सम्झना
namskar नमस्कार
hajurle हजुरले
tara तर तारा
ani अनि
athawa अथवा
matra मात्र
bhitra भित्र
bahira बाहिर
pachi,pachhi पछि
agadi अगाडि
samman सम्मान
shree,shri श्री
krishna कृष्ण
`;
  entries.trim().split('\n').forEach(line => {
    const [keys, ...choices] = line.split(' ');
    keys.split(',').forEach(key => { words[key] = choices; });
  });
  const vowels = {a:'अ',aa:'आा',i:'इि',ee:'ईी',ii:'ईी',u:'उु',oo:'ऊू',uu:'ऊू',e:'एे',ai:'ऐै',o:'ओो',au:'औौ'};
  const consonants = {k:'क',kh:'ख',g:'ग',gh:'घ',ng:'ङ',ch:'च',chh:'छ',c:'क',j:'ज',jh:'झ',ny:'ञ',t:'त',th:'थ',d:'द',dh:'ध',n:'न',p:'प',ph:'फ',f:'फ',b:'ब',bh:'भ',m:'म',y:'य',r:'र',l:'ल',w:'व',v:'व',sh:'श',s:'स',h:'ह',x:'छ',ksh:'क्ष',gy:'ज्ञ',z:'ज',q:'क'};
  function phonetic(word) {
    let out = '', pending = false;
    for (let i=0; i<word.length;) {
      let key = word.slice(i,i+3);
      while (key.length>1 && !vowels[key] && !consonants[key]) key = key.slice(0,-1);
      if (vowels[key]) {
        out += vowels[key].charAt(pending ? 1 : 0);
        pending = false;
      } else {
        out += (pending ? '्' : '') + consonants[key];
        pending = true;
      }
      i += key.length;
    }
    return out;
  }
  function convert(text, alternatives) {
    return text.replace(/[a-z]+|[0-9]/gi, (token, offset) => {
      if (/\d/.test(token)) return '०१२३४५६७८९'[Number(token)];
      const key = token.toLowerCase(), choices = words[key] || [phonetic(key)];
      return alternatives ? alternatives(token, choices, offset) : choices[0];
    });
  }

  // Preeti uses visual order. Resolve conjuncts before moving i and reph.
  const keys = {
    क:'s',ख:'v',ग:'u',घ:'3',ङ:'ª',च:'r',छ:'5',ज:'h',झ:'em',ञ:'\x60',ट:'6',ठ:'7',ड:'8',ढ:'9',ण:'0f',
    त:'t',थ:'y',द:'b',ध:'w',न:'g',प:'k',फ:'km',ब:'a',भ:'e',म:'d',य:'o',र:'/',ल:'n',व:'j',श:'z',ष:'if',स:';',ह:'x',
    अ:'c',आ:'cf',इ:'O',ई:'O{',उ:'p',ऊ:'pm',ऋ:'C',ए:'P',ऐ:'P]',ओ:'cf]',औ:'cf}',ॐ:'ç',
    'ा':'f','ी':'L','ु':"'",'ू':'"','ृ':'[','े':']','ै':'}','ो':'f]','ौ':'f}','ं':'+','ँ':'F','ः':'M','्':'\\',
    क्ष:'If',त्र:'q',ज्ञ:'1',श्र:'>',द्ध:'4',द्य:'B',द्व:'å',द्म:'ß',द्द:'2',द्र:'›',ट्ट:'§',ट्ठ:'Ý',ड्ड:'•',
    ङ्क:'Í',ङ्ख:'Î',ङ्ग:'Ë',ङ्घ:'‹',क्त:'Qm',क्र:'qm',त्त:'Q',हृ:'Å',रु:'?',रू:'¿',
    '।':'.','॥':'..','?':'<','(':'-',')':'_','-':'–','!':'Û',';':'Ù','.':'=','/':'÷','+':'±','=':'Ö','%':'Ü',',':',',':':'M'
  };
  const half = {क:'S',ख:'V',ग:'U',घ:'£',च:'R',ज:'H',झ:'‰',ञ:'~',ण:'0',त:'T',थ:'Y',ध:'W',न:'G',प:'K',फ:'ˆ',ब:'A',भ:'E',म:'D',ल:'N',व:'J',श:'Z',ष:'i',स:':',ह:'X',क्ष:'I'};
  function encode(text) {
    return text.normalize('NFC').replace(/(र्‍|र्)?([क-ह](?:्[क-ह])*)([ािीुूृेैोौ]?)|[०-९0-9]|[^\s]/gu, (token, prefix, body, mark) => {
      if (!body) {
        if (keys[token]) return keys[token];
        if (/[०-९0-9]/.test(token)) return ')!@#$%^&*('[/[0-9]/.test(token) ? Number(token) : token.charCodeAt(0)-0x0966];
        throw new Error('Preeti cannot encode “'+token+'”. Edit the preview or choose Unicode.');
      }
      let result = prefix==='र्‍' ? '¥' : '';
      while (body.length>1 && !keys[body]) {
        if (body.length===3 && body.endsWith('्र')) {
          result += keys[body[0]] + (/[टठडढ]/.test(body[0]) ? '«' : '|');
          body = '';
          break;
        }
        const part = body.startsWith('क्ष्') ? 'क्ष' : body[0];
        if (!keys[part]) throw new Error('Unsupported Preeti character '+part+'. Choose Unicode.');
        result += half[part] || keys[part]+'\\';
        body = body.slice(part.length+1);
      }
      if (body && !keys[body]) throw new Error('Unsupported Preeti character '+body+'. Choose Unicode.');
      if (body && mark && keys[body+mark]) { result += keys[body+mark]; mark=''; }
      else result += keys[body] || '';
      return (mark==='ि' ? 'l'+result : result+(keys[mark]||'')) + (prefix==='र्' ? '{' : '');
    });
  }
  // Reverse the same glyph table, then restore logical vowel and reph order.
  const glyphs = Object.create(null);
  Object.keys(keys).forEach(ch => { glyphs[keys[ch]] = ch; });
  Object.keys(half).forEach(ch => { glyphs[half[ch]] = ch+'्'; });
  Array.from(')!@#$%^&*(').forEach((ch,i) => { glyphs[ch] = '०१२३४५६७८९'[i]; });
  Object.assign(glyphs, {l:'ि','|':'्र','«':'्र','¥':'र्‍',M:'ः'});
  function decode(text) {
    let result = '';
    for (let i=0; i<text.length;) {
      let size = 3;
      while (size>1 && !glyphs[text.slice(i,i+size)]) size--;
      const part = text.slice(i,i+size);
      result += glyphs[part] || part;
      i += size;
    }
    return result.replace(/ि([क-ह](?:्[क-ह])*)/gu,'$1ि')
      .replace(/([क-ह](?:्[क-ह])*[ािीुूृेैोौ]?)\{/gu,'र्$1');
  }
  root.GoatFXNepaliData = {convert,encode,decode};
}(typeof window==='undefined' ? module.exports : window));
