// Shared micro-interactions in Chrome; host actions are mocked, never real AE.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BOKACHODA_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try {
  const e=makeEnvironment();e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);
  const page=await browser.newPage({viewport:{width:480,height:780}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/BokaChoda/index.html')).href);
  const nav=page.locator('#navigation');await nav.getByRole('button',{name:'Presets',exact:true}).click();await page.waitForTimeout(300);
  const radii=await page.evaluate(()=>['#navigation button','#navigation .nav-selection','.preset-sections button','button.primary'].map(s=>getComputedStyle(document.querySelector(s)).borderTopLeftRadius));
  assert(radii.every(r=>r===radii[0]),'Tabs and controls must share the same corner radius');
  await page.getByRole('button',{name:'Transitions',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.workspace-view').getAnimations().some(a=>a.playState==='running'));
  assert.equal(await page.locator('.preset-sections .segment-selection').count(),1,'Nested tabs share one sliding glass selection');
  assert(await page.locator('.segment-selection').evaluate(n=>n.getAnimations().some(a=>a.playState==='running')));
  const frameKeys=await page.locator('.workspace-view').evaluate(n=>n.getAnimations().flatMap(a=>a.effect.getKeyframes()).map(f=>Object.keys(f)));
  assert(frameKeys.every(keys=>!keys.includes('opacity')&&!keys.includes('filter')),'Glass content transitions only transform');
  await page.getByRole('button',{name:'Text animations',exact:true}).click();
  await page.waitForTimeout(280);
  const details=page.locator('.gallery-preview'),summary=details.locator(':scope > summary');
  await summary.click();assert(await details.evaluate(n=>n.open));
  assert(await details.evaluate(n=>n.getAnimations().some(a=>a.effect.getKeyframes().some(f=>'height' in f))));
  await page.waitForTimeout(240);await summary.click();await page.waitForTimeout(240);
  assert.equal(await details.evaluate(n=>n.open),false);assert.equal(await details.getAttribute('style'),null,'Disclosure height must not remain fixed');
  // Rapid programmatic clicks exercise cancellation without Playwright waiting for stability.
  await summary.evaluate(n=>{for(let i=0;i<7;i++)n.click();});await page.waitForTimeout(260);
  assert(await details.evaluate(n=>n.open));await summary.click();await page.waitForTimeout(240);
  const category=page.getByRole('group',{name:'Preset categories'});
  await category.getByRole('button',{name:'Bold Motion',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.preset-grid').getAnimations().some(a=>a.playState==='running'));
  await page.waitForTimeout(260);
  assert.equal(await page.locator('.preset-preview').first().evaluate(n=>getComputedStyle(n,'::after').pointerEvents),'none');
  const pixel=await page.locator('.preset-preview canvas').first().evaluate(c=>Array.from(c.getContext('2d').getImageData(1,1,1,1).data));
  assert(Math.abs(pixel[0]-pixel[1])<18,'Text preview background must be graphite, not evergreen');
  await page.screenshot({path:'/tmp/bokachoda-glass-presets.png',animations:'disabled'});
  await nav.getByRole('button',{name:'Comps',exact:true}).click();await page.waitForTimeout(300);
  const format=page.locator('[data-key=compFormat]');await format.click();
  await page.waitForFunction(()=>document.querySelector('.dropdown-menu').getAnimations().some(a=>a.playState==='running'));
  await page.waitForTimeout(200);await page.screenshot({path:'/tmp/bokachoda-glass-menu.png',animations:'disabled'});
  await format.press('Escape');assert.equal(await page.getByRole('listbox').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await format.click();await page.waitForTimeout(20);assert.equal(await page.locator('.dropdown-menu').evaluate(n=>n.getAnimations().length),0);await format.press('Escape');
  await nav.getByRole('button',{name:'Presets',exact:true}).click();await page.getByRole('button',{name:'Transitions',exact:true}).click();await page.waitForTimeout(30);
  assert.equal(await page.locator('.workspace-view').evaluate(n=>n.getAnimations().length),0);
  for(const width of [240,480,1000]){await page.setViewportSize({width,height:780});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await page.locator('.preset-sections').evaluate(g=>{const box=g.getBoundingClientRect();return Array.from(g.querySelectorAll('button')).every(b=>{const r=b.getBoundingClientRect();return r.left>=box.left&&r.right<=box.right;});}),'All nested tabs must fit at '+width);await page.screenshot({path:'/tmp/bokachoda-interactions-'+width+'.png',animations:'disabled'});}
  assert.equal(e.begins,0);assert.deepEqual(errors,[]);
  console.log('PASS: nested tabs, filters, disclosure open/close/rapid reversal, menu entry, shared radii, graphite preview glass, reduced motion and project safety. AE mocked.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
