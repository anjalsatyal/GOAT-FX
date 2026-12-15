const {test}=require('node:test'),assert=require('node:assert/strict'),fixture=require('./ui-slicer-fixture.cjs');
const masks=l=>l.property('ADBE Mask Parade');
test('UI Slicer separates nested regions, masks the background and preserves source',()=>{
 const {src,c,e,apply}=fixture();
 const r=apply([[10,20,150,90],[30,40,70,60]]);
 assert.ok(r.ok,JSON.stringify(r));
 assert.equal(c.numLayers,4);assert.equal(src.enabled,false);
 assert.equal(masks(src).numProperties,0);
 const copies=c._layers.filter(l=>l!==src);
 const child=copies.find(l=>l.name.startsWith('UI 1'));
 assert.deepEqual(Array.from(child.property('ADBE Transform Group').property('ADBE Anchor Point').value).slice(0,2),[50,50]);
 assert.equal(masks(child).numProperties,1);
 assert.equal(masks(copies.find(l=>l.name.startsWith('UI 2'))).property(2).maskMode,2);
 assert.equal(masks(copies.find(l=>l.name==='UI / Background')).numProperties,2);
 assert.equal(e.begins,1);assert.equal(e.ends,1);
});
test('Reject changed selection, bad boxes and roll back on mask failure',()=>{
 const {src,c,e,apply}=fixture();
 for(const b of [[],[[0,0,999,999]],[[1,1,1,1]]])assert.equal(apply(b).ok,false);
 assert.equal(apply([[1,1,3,3]],{token:'stale'}).ok,false);
 e.failOn='ADBE Mask Atom';
 assert.equal(apply([[1,1,3,3]]).ok,false);
 assert.equal(c.numLayers,1);assert.ok(src.enabled&&src.selected);
});
