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
vm.runInContext(fs.readFileSync('src/lib/safe-guides.js','utf8'),host);
test('safe designs share the text boundary and scale to double resolution',()=>{
  const margins=[140/1920*100,70/1080*100,420/1920*100,70/1080*100];
  for(const scale of [1,2]){
    const c={width:1080*scale,height:1920*scale};
    const rect=host.socialRect(c,margins);
    for(const style of ['Measure','Reel','Phone']){
      const parts=host.safeGuideParts(c.width,c.height,rect,style);
      const zone=parts.find(p=>p.name==='Safe area');
      assert.deepEqual([zone.x,zone.y,zone.w,zone.h].map(v=>Math.round(v/scale)),[70,140,940,1360]);
      assert.equal(!!zone.dash,style==='Reel');
      assert.ok(parts.every(p=>p.w>0&&p.h>0&&Number.isFinite(p.x+p.y)));
    }
  }
});
test('guide replacement keeps the old guide on failure and ignores unrelated layers',()=>{
  const items=[{id:1,guideLayer:true,locked:true,comment:'other'}];
  let id=1,fail=false;
  const prop={property:()=>prop,addProperty:()=>{if(fail)throw Error('draw');return prop;},setValue(){}};
  host.getActiveComp=()=>({width:1080,height:1920,duration:4,numLayers:items.length,layer:i=>items[i-1],
    layers:{addShape(){
      const shape={id:++id,property:()=>prop,remove(){items.splice(items.indexOf(this),1);}};
      items.unshift(shape);return shape;
    }}});
  const args={style:'Measure',margins:[10,5,20,5],name:'Test'};
  host.socialToggle(args);
  const original=items[0];
  fail=true;assert.throws(()=>host.socialToggle(args),/draw/);fail=false;
  assert.equal(items[0],original);assert.ok(original.locked);
  host.socialToggle({...args,style:'Reel'});
  assert.equal(items.length,2);assert.ok(items[0].guideLayer&&items[0].locked);
  host.socialToggle({remove:true});
  assert.deepEqual(items.map(l=>l.id),[1]);
});
test('phone profiles map the screenshot video viewport and intersect safe bounds',()=>{
  const c={width:1080,height:1920};
  for(const [profile,crop,heart,avatar] of [['pro',49,1127,1708],['max',54,1202,1728],['android',27,1127,1708]]){
    const p=host.safeReelProfile(profile,c.width,c.height);
    assert.deepEqual([p.crop,p.actions[0],p.account].map(Math.round),[crop,heart,avatar]);
    assert.ok(p.stepX<p.rail-p.size/3&&p.bottom<p.account);
    const r=host.socialBounds(c,{profile});
    const all=host.socialBounds(c,{profile:'all'});
    assert.ok(all[0]>=r[0]&&all[1]>=r[1]&&all.slice(2).every((n,i)=>n<=r[i+2]));
    for(const style of ['Measure','Reel','Phone']){
      const parts=host.safeGuideParts(1080,1920,r,style,profile);
      const zone=parts.find(part=>part.name==='Safe area');
      assert.equal(zone.points[3][0],r[4]);assert.equal(zone.points[3][1],r[5]);
      if(style!=='Measure')assert.ok(parts.some(part=>part.name==='Save'));
    }
  }
  assert.throws(()=>host.socialBounds({width:1920,height:1080},{profile:'all'}),/9:16/);
  assert.throws(()=>host.socialBounds(c,{profile:'unknown'}),/supported/);
});
test('the real title clears the header while lower controls block the same width',()=>{
  const r=host.socialBounds({width:1080,height:1920},{profile:'all'});
  assert.equal(host.socialCrosses([218,258],[918,258],r),false);
  assert.equal(host.socialCrosses([918,480],[218,480],r),false);
  assert.equal(host.socialCrosses([918,1300],[218,1300],r),true);
  assert.equal(host.socialCrosses([990,1050],[880,1200],r),true);
  assert.equal(host.socialCrosses([100,1700],[200,1700],r),true);
  const c={id:8,width:1080,height:1920,time:0,duration:2,frameDuration:1,numLayers:1};
  c.layer=()=>({id:9,name:'Title',enabled:true,inPoint:0,outPoint:2,property:()=>true,
    sourceRectAtTime:()=>({left:218,top:258,width:700,height:222}),
    sourcePointToComp:([x,y])=>[x,y+c.time*1000]});
  host.getActiveComp=()=>c;
  assert.equal(host.socialCheck({profile:'all'}).rows[0].time,1);
  assert.equal(c.time,0);
});
