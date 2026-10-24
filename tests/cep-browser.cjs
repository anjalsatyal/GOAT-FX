// Real Chromium layout/input tests; the AE host is explicitly mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const executable=process.env.BOKACHODA_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
 const browser=await chromium.launch({executablePath:executable,headless:true});
 try {
  const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:420,height:520},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__testEvalScript',script=>vm.runInContext(script,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__testEvalScript(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/BokaChoda/index.html')).href);
  await page.getByRole('button',{name:'Quick Actions',exact:true}).waitFor();
  assert.equal(await page.locator('#navigation button').count(),5);
  for(const size of [{width:240,height:300},{width:320,height:420},{width:800,height:800}]){
   await page.setViewportSize(size);await page.getByRole('button',{name:'Presets',exact:true}).click();
   await page.locator('.preset-card').first().waitFor();assert.equal(await page.locator('.preset-card').count(),20);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Page must not overflow horizontally');
   await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
   const area=await page.locator("#scroll-area").boundingBox();assert(area.height>20,"Scroll area must remain usable");await page.mouse.move(area.x+area.width/2,area.y+area.height/2);await page.mouse.wheel(0,160);await page.waitForFunction(()=>document.getElementById('scroll-area').scrollTop>0);
   assert(await page.locator('#scroll-area').evaluate(el=>el.scrollHeight>el.clientHeight));
  }
  await page.setViewportSize({width:480,height:640});
  const card=page.locator('.preset-card').filter({has:page.locator('[data-id="bounce"]')}).first();
  const preview=page.locator('.preset-card[data-id="bounce"] .preset-preview');
  await preview.click();assert.equal(env.project.activeItem.numLayers,0,'Preview cannot change project');
  assert(await page.evaluate(()=>BokaPreview.playing()));
  await page.getByRole('button',{name:'Pause',exact:true}).click();assert.equal(await page.evaluate(()=>BokaPreview.playing()),false);
  const original=env.project.activeItem.layers.addText('Timeline title');
  await preview.dblclick();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Applied directly'));
  assert.equal(env.project.activeItem.numLayers,1);assert(original.comment.includes('bounce'));assert.equal(env.begins,env.ends);
  await page.getByRole('button',{name:'Animate',exact:true}).click();
  await page.getByText('Typography · new text only',{exact:true}).click();
  await page.locator('[data-key="fontSize"]').fill('96');
  await page.getByText('Target & protection',{exact:true}).click();
  await page.locator('[data-key="target"]').selectOption('New text');
  await page.locator('#workspace textarea').fill('First line\nSecond line');
  await page.getByRole('button',{name:'Create Text',exact:true}).click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Created'));
  assert.equal(env.project.activeItem.numLayers,2);
  assert.equal(env.project.activeItem.layer(1).property('ADBE Text Properties').property('ADBE Text Document').value.fontSize,96);
  await page.getByRole('button',{name:'Presets',exact:true}).click();
  await page.getByRole('searchbox',{name:'Search presets'}).fill('decoder');assert.equal(await page.locator('.preset-card').count(),1);
  await page.getByRole('searchbox',{name:'Search presets'}).fill('no such preset');assert.equal(await page.locator('.preset-card').count(),0);
  await page.getByRole('searchbox',{name:'Search presets'}).fill('');
  await page.locator('#global-search').fill('Typography');await page.getByRole('button',{name:'Tool · Typography',exact:true}).click();assert(await page.locator('#typography').evaluate(el=>el.open));
  await page.getByRole('button',{name:'Quick Actions',exact:true}).click();await page.getByText('Customize shortcuts',{exact:true}).click();
  await page.getByRole('button',{name:'Move down',exact:true}).first().click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('saved'));
  const saved=JSON.parse(env.settings['BokaChoda.workspace.shortcuts']);assert.equal(saved[0],'Add Solid');
  await page.getByRole('button',{name:'Presets',exact:true}).click();await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
  await page.screenshot({path:'/tmp/bokachoda-cep-480.png'});
  assert.deepEqual(errors,[]);console.log('PASS: Chromium UI at 240/320/800 px, native wheel scrolling, all 20 cards, preview transport, double-click direct apply, typography, search and saved shortcut ordering. AE is mocked.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
