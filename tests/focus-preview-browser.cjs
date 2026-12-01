// Inspect the actual gallery draw calls and pixels; AE is mocked.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDIT_SUITE_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try {
  const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:900,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__testEvalScript',s=>vm.runInContext(s,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__testEvalScript(s).then(cb)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/EditSuite/index.html')).href);
  await page.getByRole('button',{name:'Presets',exact:true}).click();
  assert.equal(await page.evaluate(async()=>{const faces=await document.fonts.load('900 28px \"Skia Black\"');return faces.length;}),1,'Skia Black must resolve to the installed native face');
  await page.evaluate(()=>{
   window.__focusFrames={};const original=window.bcPaintPreview;window.__basePreviewPaint=original;
   window.bcPaintPreview=function(canvas,o,p,sample,d){
    if(!/^(wordCurrent|wordFocus|letterFocus)$/.test(o.preset)||!o.editorialCard)return original(canvas,o,p,sample,d);
    const glyphs=[],g=canvas.graphics,draw=g.drawGlyph;
    g.drawGlyph=function(ch,pen,x,y,font,style){glyphs.push({ch,pen,x,y,blur:style.blur});return draw(ch,pen,x,y,font,style);};
    original(canvas,o,.25,sample,d);g.drawGlyph=draw;
    window.__focusFrames[o.preset]={sample,font:o.font,pair:o.fontPair,mode:o.mode,glyphs};
   };EditSuitePreview.refresh();
  });
  await page.waitForFunction(()=>Object.keys(window.__focusFrames).length===3);
  const frames=await page.evaluate(()=>window.__focusFrames);
  for(const [id,f] of Object.entries(frames)){
   assert.equal(f.sample,'EDIT SUITE');assert.equal(f.font,'Skia Black');assert.equal(f.pair,false);
   const ink=f.glyphs.filter(g=>!/\s/.test(g.ch));if(id==='letterFocus')assert(new Set(ink.map(g=>g.pen)).size>1,id+' must show distinct letter reveal amounts');
   else {
    assert.equal(new Set(ink.slice(0,4).map(g=>g.pen)).size,1,id+' must keep EDIT together');
    assert.equal(new Set(ink.slice(4).map(g=>g.pen)).size,1,id+' must keep SUITE together');
    assert.notEqual(ink[0].pen,ink[4].pen,id+' must animate the words separately');
   }
   if(id==='letterFocus')assert(new Set(ink.map(g=>g.blur)).size>1,id+' must show distinct letter blur amounts');
   assert.equal(f.mode,id==='letterFocus'?'Characters':'Words');
  }
  await page.screenshot({path:'/tmp/edit-suite-focus-previews.png'});
  // Filtering changes card positions; sample and type must stay the same.
  await page.evaluate(()=>{delete window.__focusFrames.wordFocus;});
  await page.getByRole('searchbox',{name:'Search presets',exact:true}).fill('Word Focus');
  await page.waitForFunction(()=>!!window.__focusFrames.wordFocus);
  const filtered=await page.evaluate(()=>window.__focusFrames.wordFocus);
  assert.equal(filtered.sample,frames.wordFocus.sample);assert.equal(filtered.font,frames.wordFocus.font);assert.equal(filtered.pair,false);
  await page.getByRole('searchbox',{name:'Search presets',exact:true}).fill('');
  await page.evaluate(()=>{
   window.__typeAudit={};
   window.bcPaintPreview=function(canvas,o,p,sample,d){
    const glyphs=[],g=canvas.graphics,draw=g.drawGlyph;
    g.drawGlyph=function(ch,pen,x,y,font,style){glyphs.push({ch,pen,font:font.name});return draw(ch,pen,x,y,font,style);};
    window.__basePreviewPaint(canvas,Object.assign({},o,{previewOpacity:1,phase:o.phase==='Loop'?'Loop':'Entrance + Exit'}),.5,sample,d);g.drawGlyph=draw;
    window.__typeAudit[o.preset]={sample,font:o.font,pair:o.fontPair,size:o.fontSize,tracking:o.tracking,alignment:o.alignment,fill:o.fill,glyphs};
   };EditSuitePreview.refresh();
  });
  const ids=await page.locator('.preset-card').evaluateAll(cards=>cards.map(c=>c.dataset.id));
  for(const id of ids){
   await page.locator('.preset-card[data-id="'+id+'"]').scrollIntoViewIfNeeded();
   await page.waitForFunction(id=>!!window.__typeAudit[id],id);
  }
  const audit=await page.evaluate(()=>window.__typeAudit);
  for(const id of ids){
   const f=audit[id];assert.equal(f.sample,'EDIT SUITE',id+' sample case');assert.equal(f.font,'Skia Black');assert.equal(f.pair,false);
   assert.equal(f.size,132);assert.equal(f.tracking,0);assert.equal(f.alignment,'Center');assert.equal(f.fill,'FFFFFF');
   assert(f.glyphs.every(g=>g.font==='Skia Black'),id+' used a different face');
   if(id!=='marquee'){
    const visible=f.glyphs.filter(g=>!/,0\)$/.test(g.pen)).map(g=>g.ch).join('');
    assert.equal(visible.replace(/\s/g,''),'EDITSUITE',id+' changed case at rest');
   }
  }
  assert.equal(await page.locator('#sample').inputValue(),'EDIT SUITE');assert(await page.locator('#sample').getAttribute('readonly')!==null);
  await page.locator('#scroll-area').evaluate(n=>n.scrollTop=0);
  await page.screenshot({path:'/tmp/edit-suite-consistent-typography.png'});
  assert.equal(env.project.activeItem.numLayers,0);assert.deepEqual(errors,[]);
  console.log('PASS: uniform EDIT SUITE samples, word/letter timing, blur, stable fonts after filtering, and no project mutations.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
