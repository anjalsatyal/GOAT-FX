// Real Chromium layout/input tests; the AE host is explicitly mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const executable=process.env.GOAT_FX_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
 const browser=await chromium.launch({executablePath:executable,headless:true});
 try {
  const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:420,height:520},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__testEvalScript',script=>vm.runInContext(script,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__testEvalScript(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
  await page.getByRole('button',{name:'Quick Actions',exact:true}).waitFor();
  await page.getByRole('button',{name:'Comps',exact:true}).click();
  const format=page.locator('[data-key="compFormat"]');
  const stillEntering=await format.evaluate(node=>{
   const panel=node.closest('.surface');
   GoatFXMotion.enter(panel);
   const entrance=panel.getAnimations().find(animation=>animation.effect.getKeyframes().some(frame=>frame.opacity!==undefined));
   entrance.pause();entrance.currentTime=35;
   node.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}));
   return panel.hasAttribute('data-motion-enter');
  });
  assert.equal(stillEntering,false,'Dropdown opens after its control settles');
  const popup=page.getByRole('listbox');await popup.waitFor();assert.equal(await popup.getByRole('option').count(),2);
  await popup.getByRole('option',{name:'Reel / TikTok (9:16)',exact:true}).click();assert.equal(await format.inputValue(),'vertical');assert.equal(await popup.count(),0);
  await format.press('Space');await format.press('ArrowDown');await format.press('Enter');assert.equal(await format.inputValue(),'youtube');
  await format.click();await format.press('r');await format.press('Enter');assert.equal(await format.inputValue(),'vertical');
  await format.click();await format.press('Escape');assert.equal(await popup.count(),0);assert.equal(await format.inputValue(),'vertical');
  await format.click();await format.press('Tab');assert.equal(await popup.count(),0);
  await format.click();await page.locator('h1').click();assert.equal(await popup.count(),0);
  await page.locator('[data-key="compResolution"]').click();await popup.getByRole('option',{name:'4K',exact:true}).click();
  await page.locator('[data-key="compFrameRate"]').click();await popup.getByRole('option',{name:'60 fps',exact:true}).click();
  await page.getByRole('button',{name:'New Composition',exact:true}).click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('New Composition completed'));
  assert.deepEqual([env.project.activeItem.width,env.project.activeItem.height,env.project.activeItem.frameRate],[2160,3840,60]);
  await format.click();await page.waitForTimeout(100);assert.equal(await popup.count(),1);await page.screenshot({path:'/tmp/goat-fx-dropdown.png'});await format.press('Escape');
  await page.getByRole('button',{name:'Animate',exact:true}).click();await page.locator('[data-key="animateMode"]').selectOption('text');await page.locator('[data-key="preset"]').click();
  const box=await popup.boundingBox();assert(box.y>=0&&box.y+box.height<=520,'Long menu must fit viewport');assert(await popup.evaluate(el=>el.scrollHeight>el.clientHeight));
  await page.setViewportSize({width:240,height:300});await popup.waitFor({state:'detached'});
  await page.getByRole('button',{name:'Documentary',exact:true}).click();await page.locator('[data-doc-key=style]').click();assert.equal(await popup.count(),1);
  await page.getByRole('button',{name:'Captions',exact:true}).click();assert.equal(await popup.count(),0);
  assert.deepEqual(errors,[]);console.log('PASS: shared dropdown click, keyboard, typeahead, dismiss, real select events, host choices, menu scrolling and workspace changes. AE is mocked.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
