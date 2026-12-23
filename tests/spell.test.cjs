const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function fixture() {
  class CompItem {}
  const comp=Object.assign(new CompItem(),{id:1,name:'Test',selectedLayers:[],numLayers:1,layer:()=>layer});
  const values=Array(125).fill('😀\rspeling');
  const layer={id:7,containingComp:comp,name:'Title',property:()=>({property:()=>source})};
  const source={
    numKeys:values.length,keyTime:k=>k/25,
    keyValue(k){
      return {text:values[k-1],characterRange(a,b){
        const doc=this;
        return new Proxy({font:'Regular',get text(){return doc.text.slice(a,b);},
          set text(v){doc.text=doc.text.slice(0,a)+v+doc.text.slice(b);}},
          {get:(r,key)=>key in r?r[key]:false});
      }};
    },
    setValueAtKey(k,d){values[k-1]=d.text;}
  };
  const host=vm.createContext({CompItem,getActiveComp:()=>comp,app:{project:{activeItem:comp}}});
  vm.runInContext(fs.readFileSync('src/core/spell.jsx','utf8'),host);
  return {host,source,layer,values};
}

test('spell scan yields between keys, preserves UTF-16 offsets and rejects stale or locked targets',()=>{
  const {host,source,layer,values}=fixture();
  let batch=host.spellRead({scope:'auto'});
  const {token}=batch, rows=[...batch.rows];
  assert.equal(batch.done,false);
  while (!batch.done) {
    batch=host.spellRead({token});
    rows.push(...batch.rows);
  }
  assert.equal(rows.length,125);
  assert.equal(rows[124].time,5);
  const fix=id=>host.spellFix({token,word:'speling',to:'spelling',edits:[{id,offsets:[3]}]});
  assert.equal(fix(124).fixed.length,1);
  assert.equal(values[124],'😀\rspelling');
  values[0]='changed';
  assert.match(fix(0).warnings[0],/Text changed/);
  layer.locked=true;
  assert.match(fix(1).warnings[0],/Read only/);
  layer.locked=false;
  source.expressionEnabled=true;
  assert.match(fix(2).warnings[0],/Read only/);
  assert.equal(values[1],'😀\rspeling');
  assert.equal(values[2],'😀\rspeling');
});
