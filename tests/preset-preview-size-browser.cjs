// Gallery resizing must preserve cards, preferences, and the AE project.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDIT_SUITE_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:1100,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__host',s=>vm.runInContext(s,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/EditSuite/index.html')).href);
  const nav=page.locator('#navigation');await nav.getByRole('button',{name:'Presets',exact:true}).click();
  const slider=page.getByRole('slider',{name:'Preview size',exact:true});
  assert.equal(await page.locator('footer').getByRole('slider',{name:'Preview size'}).count(),1,'Size control belongs in the footer');
  assert(await page.locator('#status').isHidden(),'Idle Ready status is replaced by sizing');
  assert.equal(await slider.inputValue(),'100');
  const count=await page.locator('.preset-card').count();await page.evaluate(()=>{window.originalCard=document.querySelector('.preset-card');});
  for(const width of [1100,420,240]){
   await page.setViewportSize({width,height:850});
   await slider.fill('70');const small=await page.locator('.preset-preview').first().boundingBox();
   await slider.fill('150');const large=await page.locator('.preset-preview').first().boundingBox();
   assert(large.height>small.height+20,'Slider visibly resizes previews at '+width);
   assert.equal(await page.locator('.preset-card').count(),count);
   assert(await page.evaluate(()=>originalCard===document.querySelector('.preset-card')),'Resizing preserves existing cards');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow at '+width);
  }
  assert.equal(await page.locator('.preset-preview-size output').textContent(),'150%');
  await page.locator('#scroll-area').evaluate(n=>n.scrollTop=n.scrollHeight);assert(await slider.isVisible(),'Slider stays visible while scrolling');
  await nav.getByRole('button',{name:'Quick Actions',exact:true}).click();assert(await slider.isHidden(),'Gallery control is hidden outside Presets');assert(await page.locator('#status').isVisible());await nav.getByRole('button',{name:'Presets',exact:true}).click();assert.equal(await slider.inputValue(),'150');
  await page.reload();await nav.getByRole('button',{name:'Presets',exact:true}).click();assert.equal(await slider.inputValue(),'150','Preference survives reload');
  await page.getByRole('searchbox',{name:'Search presets',exact:true}).fill('Word Focus');assert.equal(await slider.inputValue(),'150');assert(await page.locator('.preset-card').count()>0);
  for(const [tab,preview] of [['Transitions','.transition-card .preset-preview'],['Font Pairings','.font-pairing-preview']]){
   await page.getByRole('button',{name:tab,exact:true}).click();assert(await slider.isVisible());assert.equal(await slider.inputValue(),'150');
   for(const width of [1100,420,240]){
    await page.setViewportSize({width,height:850});await slider.fill('70');const small=await page.locator(preview).first().boundingBox();
    await slider.fill('150');const large=await page.locator(preview).first().boundingBox();assert(large.height>small.height+15,tab+' resizes at '+width);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab+' does not overflow');
   }
  }
  await page.getByRole('button',{name:'Text animations',exact:true}).click();assert(await slider.isVisible());assert.equal(await slider.count(),1);
  assert.equal(env.begins,0,'Changing display size must not mutate AE');assert.deepEqual(errors,[]);
  console.log('PASS: all three preset collections resize at 240/420/1100px, stable cards, saved size, filtering, reload and AE safety.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
