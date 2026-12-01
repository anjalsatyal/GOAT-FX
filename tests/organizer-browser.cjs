// Real Chromium layout/input tests; the AE host is explicitly mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {organizerEnvironment:makeEnvironment}=require('./organizer-mock.cjs');
(async()=>{
 const executable=process.env.EDIT_SUITE_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
 const browser=await chromium.launch({executablePath:executable,headless:true});
 try {
  const env=makeEnvironment(),copy=env.folder('Copy Pasta'),sub=env.folder('Plugin contents',copy),plugin=env.footage('Copy Pasta asset.mov'),custom=env.folder('My artwork'),art=env.footage('Artwork.psd'),loose=env.footage('clip.mov');plugin.parentFolder=sub;art.parentFolder=custom;env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:420,height:520},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__testEvalScript',script=>vm.runInContext(script,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__testEvalScript(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/EditSuite/index.html')).href);
  await page.getByRole('button',{name:'Quick Actions',exact:true}).waitFor();
  const launch=page.getByRole('button',{name:'Organize Project',exact:true}),undo=page.getByRole('button',{name:'Undo Organization',exact:true});assert(await undo.isDisabled());await launch.click();
  await page.getByRole('button',{name:'Review organization',exact:true}).waitFor();assert.equal(await page.locator('#organizer-scope').inputValue(),'loose');
  await page.getByText('Protected folders (3)',{exact:true}).click();for(const check of await page.locator('[data-org-kind=protect]').all())assert(await check.isChecked());
  const initial=env.items.length;await page.getByRole('button',{name:'Review organization',exact:true}).click();await page.locator('#organizer-apply').waitFor();assert.equal(env.items.length,initial);assert.equal(loose.parentFolder,env.project.rootFolder);
  await page.getByText('Review every move',{exact:true}).click();assert(await page.locator('.organizer-moves').textContent().then(t=>t.includes('clip.mov')));assert(!(await page.locator('.organizer-moves').textContent()).includes('Copy Pasta asset.mov'));
  await page.locator('#organizer-apply').click();await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Organized'));assert.equal(plugin.parentFolder,sub);assert.equal(art.parentFolder,custom);assert.equal(loose.parentFolder.name,'Video');assert(await undo.isEnabled());assert.equal(await page.locator('#organizer-apply').count(),0);
  loose.name='Edited later.mov';await undo.click();await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Restored'));assert.equal(loose.parentFolder,env.project.rootFolder);assert.equal(loose.name,'Edited later.mov');assert.equal(env.items.length,initial);assert(await undo.isDisabled());
  await launch.click();await page.locator('#organizer-scope').selectOption('all');await page.getByText('Protected folders (3)',{exact:true}).click();await page.locator('[data-org-kind=protect][value="'+custom.id+'"]').uncheck();
  await page.getByRole('button',{name:'Review organization',exact:true}).click();await page.locator('#organizer-apply').waitFor();await page.getByText('Review every move',{exact:true}).click();assert((await page.locator('.organizer-moves').textContent()).includes('Artwork.psd'));assert(!(await page.locator('.organizer-moves').textContent()).includes('Copy Pasta asset.mov'));
  await page.locator('#organizer-scope').selectOption('loose');assert.equal(await page.locator('#organizer-apply').count(),0,'Changing scope must invalidate the preview');
  for(const width of [240,480,900]){await page.setViewportSize({width,height:700});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  await page.setViewportSize({width:480,height:800});await page.getByRole('button',{name:'Review organization',exact:true}).click();await page.locator('#organizer-apply').waitFor();await page.locator('#organizer-apply').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/edit-suite-organizer.png'});
  loose.parentFolder=custom;await page.locator('#organizer-apply').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Project changed'));assert.equal(loose.parentFolder,custom);
  assert.deepEqual(errors,[]);assert.equal(env.begins,env.ends);console.log('PASS: organizer review, default plugin protection, apply, restore, entire-project exclusions, preview invalidation, stale-state rejection and narrow layouts. AE is mocked.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
