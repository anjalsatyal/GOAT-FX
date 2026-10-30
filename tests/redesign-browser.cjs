// Visual and interaction verification of the CEP interface; AE itself is mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BOKACHODA_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const e=makeEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);
  const page=await browser.newPage({viewport:{width:1100,height:850},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.exposeFunction('__host',script=>vm.runInContext(script,e.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__host(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/BokaChoda/index.html')).href);
  await page.getByRole('button',{name:'Organize Project',exact:true}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  assert(await page.evaluate(()=>document.fonts.check('600 12px "Inter Tight"')&&document.fonts.check('italic 30px "Bodoni Moda"')),'Bundled fonts must load offline');
  const palette=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return ['--ink','--pine','--forest','--jade','--sage','--mint'].map(k=>s.getPropertyValue(k).trim().toUpperCase());});
  assert.deepEqual(palette,['#051F20','#0B2B26','#163832','#235347','#8EB69B','#DAF1DE'],'Use the exact supplied reference palette');
  assert(await page.locator('.shortcut-grid button').first().evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=16),'Shortcut corners should be soft');
  assert(await page.locator('#navigation button').first().evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=100),'Navigation should use pills');
  for(const workspace of ['Quick Actions','Comps','Animate','Presets','Documentary','Captions']){
   await page.locator('#navigation').getByRole('button',{name:workspace,exact:true}).click();
   for(const size of [{width:240,height:300},{width:320,height:600},{width:420,height:850},{width:800,height:800},{width:1100,height:320},{width:1100,height:850}]){
    await page.setViewportSize(size);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),workspace+' horizontal page overflow at '+size.width);
    assert(await page.locator('#scroll-area').evaluate(el=>el.clientHeight>25),workspace+' must keep a usable scroll area');
   }
   await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.screenshot({animations:'disabled',path:'/tmp/bokachoda-redesign-'+workspace.toLowerCase().replace(/ /g,'-')+'-wide.png'});
   await page.setViewportSize({width:420,height:850});await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.screenshot({animations:'disabled',path:'/tmp/bokachoda-redesign-'+workspace.toLowerCase().replace(/ /g,'-')+'-docked.png'});
  }
  await page.keyboard.press('Meta+k');assert(await page.locator('#global-search').evaluate(el=>document.activeElement===el));
  await page.keyboard.type('fade');await page.locator('#search-results button').first().waitFor();
  await page.keyboard.press('Escape');assert(await page.locator('#search-results').isHidden());
  await page.locator('#global-search').fill('');
  await page.locator('#navigation').getByRole('button',{name:'Presets',exact:true}).click();
  const first=page.locator('.preset-card').first();
  for(const edge of ['In','Out','Both'])assert(await first.getByRole('button',{name:edge,exact:true}).isVisible(),'All edge actions must stay discoverable');
  assert.equal(e.begins,0,'Navigation and visual previews must not mutate AE');assert.deepEqual(errors,[]);
  console.log('PASS: six redesigned workspaces at six sizes, reference palette, rounded controls, offline font pair, keyboard search, discoverable edges, project safety and screenshots.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
