const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const service=require('../cep/social.cjs');
const host=vm.createContext({});
vm.runInContext(fs.readFileSync('src/core/social.jsx','utf8'),host);
test('social margins use top, right, bottom and left percentages',()=>{
  const presets=service.presets();
  assert.equal(presets.length>=4,true);
  for(const row of presets){
    const [left,top,right,bottom]=host.socialRect({width:1080,height:1920},row.margins);
    assert.ok(left<right&&top<bottom);
  }
  assert.throws(()=>host.socialRect({width:100,height:100},[50,0,50,0]));
});
test('text crossing checks intervening frames and restores playhead',()=>{
  const c={id:1,time:1.5,numLayers:1,width:100,height:100,duration:2,frameDuration:.25};
  const l={id:4,name:'A',enabled:true,inPoint:0,outPoint:2,property:()=>true,
    sourceRectAtTime:()=>({left:0,top:0,width:10,height:10}),
    sourcePointToComp:([x,y])=>[x+(c.time===.75?85:40),y+40]};
  c.layer=()=>l;host.getActiveComp=()=>c;
  const result=host.socialCheck({margins:[10,10,10,10]});
  assert.equal(result.rows[0].time,.75);
  assert.equal(c.time,1.5);
});
