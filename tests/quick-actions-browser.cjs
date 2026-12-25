// Visual and interaction verification of the CEP interface; AE itself is mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {autoSaveEnvironment}=require('./auto-save-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const e=autoSaveEnvironment();
  const page=await browser.newPage({viewport:{width:1100,height:850},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.exposeFunction('__host',script=>vm.runInContext(script,e.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__host(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
  await page.getByRole('button',{name:'Organize Project',exact:true}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  page.setDefaultTimeout(5000);
  const quick=page.locator('#view-quick-actions'),grid=quick.locator('.shortcut-grid');
  await page.waitForFunction(()=>!document.querySelector('.shortcut-grid [data-motion-enter]'));
  const ids=()=>grid.locator(':scope>[data-tile-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tileId));
  const order=await ids();
  assert.equal(await grid.locator(':scope>[data-family]').count(),order.length);
  for(const width of [1027,440,1100,420,240,320,360,800]){
    const dock=width===1027;
    await page.setViewportSize({width,height:dock?454:width===440?1050:850});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await quick.locator(".quick-glass").screenshot({path:'/private/tmp/qa-'+width+'.png',animations:'disabled'});
    assert(await grid.locator('.shortcut-icon:visible').evaluateAll(nodes=>nodes.every(n=>n.offsetWidth>=38&&n.offsetWidth<=62&&n.offsetWidth===n.offsetHeight)));
    if(dock){
      await page.screenshot({path:'/private/tmp/qa-dock.png',animations:'disabled'});
      assert(await grid.evaluate(n=>n.getBoundingClientRect().bottom<=document.getElementById('scroll-area').getBoundingClientRect().bottom),'All rows fit at 1027 × 454');
      const customize=quick.getByRole('button',{name:'Customize',exact:true});
      await customize.click();
      assert(await quick.locator('.quick-editor[open]').isVisible());
      assert(await quick.locator('.quick-editor summary').evaluate(el=>el===document.activeElement));
      await quick.locator('.quick-editor summary').click();
      await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
      assert(await quick.locator('.quick-new').evaluate(n=>n.getBoundingClientRect().bottom<=document.getElementById('scroll-area').getBoundingClientRect().bottom));
    }
    if(width===440)assert.equal(await grid.evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),4);
    assert(await quick.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'Overflow at '+width);
  }
  for(const name of ['Create','Animate','Tools']){
    await quick.getByRole('button',{name:'Show '+name.toLowerCase()+' shortcuts'}).click();
    const active=await grid.locator(':scope>[data-tile-id]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.family));
    assert(active.length&&active.every(x=>x===name));
  }
  const search=quick.getByLabel('Search actions');
  await search.fill('adjust');
  assert.equal(await grid.locator('[data-tile-id]:visible').count(),1);
  await search.fill('zzz');
  assert(await quick.locator('.quick-empty').isVisible());
  await search.press('Escape');
  assert.equal(await search.inputValue(),'');
  assert.equal(await quick.getByLabel('Show tools shortcuts').getAttribute('aria-pressed'),'true');
  const toggle=quick.getByLabel('Toggle auto save');
  await toggle.click();
  await page.waitForFunction(()=>document.querySelector('.quick-status button').getAttribute('aria-pressed')==='false');
  await toggle.click();
  await page.waitForFunction(()=>document.querySelector('.quick-status button').getAttribute('aria-pressed')==='true');
  await quick.getByRole('button',{name:'Rearrange shortcuts'}).click();
  await quick.getByRole('button',{name:'Done'}).click();
  assert.deepEqual(await ids(),order);
  await quick.getByRole('button',{name:'Compact view'}).click();
  await page.reload();
  await quick.locator('.quick-compact').waitFor();
  await quick.locator(".quick-glass").screenshot({path:'/private/tmp/qa-compact.png',animations:'disabled'});
  assert.deepEqual(await ids(),order);
  await quick.getByRole('button',{name:'Master Export',exact:true}).click();
  await page.locator('#view-master-export').waitFor();
  assert.equal(e.begins,0);assert.deepEqual(errors,[]);
  console.log('Quick Actions checked at eight widths, all filters, reorder mode and compact persistence.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
