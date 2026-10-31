// Inspect the actual gallery draw calls and pixels; AE is mocked.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BOKACHODA_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try {
  const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:900,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__testEvalScript',s=>vm.runInContext(s,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__testEvalScript(s).then(cb)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/BokaChoda/index.html')).href);
  await page.getByRole('button',{name:'Presets',exact:true}).click();
  assert.equal(await page.evaluate(async()=>{const faces=await document.fonts.load('900 28px \"Skia Black\"');return faces.length;}),1,'Skia Black must resolve to the installed native face');
  await page.evaluate(()=>{
   window.__focusFrames={};const original=window.bcPaintPreview;
   window.bcPaintPreview=function(canvas,o,p,sample,d){
    if(!/^(wordCurrent|wordFocus|letterFocus)$/.test(o.preset)||!o.editorialCard)return original(canvas,o,p,sample,d);
    const glyphs=[],g=canvas.graphics,draw=g.drawGlyph;
    g.drawGlyph=function(ch,pen,x,y,font,style){glyphs.push({ch,pen,x,y,blur:style.blur});return draw(ch,pen,x,y,font,style);};
    original(canvas,o,.25,sample,d);g.drawGlyph=draw;
    window.__focusFrames[o.preset]={sample,font:o.font,pair:o.fontPair,mode:o.mode,glyphs};
   };BokaPreview.refresh();
  });
  await page.waitForFunction(()=>Object.keys(window.__focusFrames).length===3);
  const frames=await page.evaluate(()=>window.__focusFrames);
  for(const [id,f] of Object.entries(frames)){
   assert.equal(f.sample,'BokaChoda');assert.equal(f.font,'Skia Black');assert.equal(f.pair,false);
   const ink=f.glyphs.filter(g=>!/\s/.test(g.ch));if(id==='letterFocus')assert(new Set(ink.map(g=>g.pen)).size>1,id+' must show distinct letter reveal amounts');
   else assert.equal(new Set(ink.map(g=>g.pen)).size,1,id+' must treat BokaChoda as one word');
   if(id==='letterFocus')assert(new Set(ink.map(g=>g.blur)).size>1,id+' must show distinct letter blur amounts');
   assert.equal(f.mode,id==='letterFocus'?'Characters':'Words');
  }
  await page.screenshot({path:'/tmp/bokachoda-focus-previews.png'});
  // Filtering changes card positions; sample and type must stay the same.
  await page.evaluate(()=>{delete window.__focusFrames.wordFocus;});
  await page.getByRole('searchbox',{name:'Search presets',exact:true}).fill('Word Focus');
  await page.waitForFunction(()=>!!window.__focusFrames.wordFocus);
  const filtered=await page.evaluate(()=>window.__focusFrames.wordFocus);
  assert.equal(filtered.sample,frames.wordFocus.sample);assert.equal(filtered.font,frames.wordFocus.font);assert.equal(filtered.pair,false);
  assert.equal(env.project.activeItem.numLayers,0);assert.deepEqual(errors,[]);
  console.log('PASS: uniform BokaChoda samples, word/letter timing, blur, stable fonts after filtering, and no project mutations.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
