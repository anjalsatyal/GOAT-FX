// Visual and interaction verification of the CEP interface; AE itself is mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const e=makeEnvironment();e.project.file={fsName:'/project/test.aep',parent:{fsName:'/project'}};e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);
  const page=await browser.newPage({viewport:{width:1100,height:850},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.exposeFunction('__host',script=>vm.runInContext(script,e.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__host(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
  await page.getByRole('button',{name:'Organize Project',exact:true}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  assert.match(await page.locator('body').evaluate(el=>getComputedStyle(el).fontFamily),/apple-system|BlinkMacSystemFont/,'Use system typography');
  const palette=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return ['--ink','--pine','--forest','--jade','--sage','--mint'].map(k=>s.getPropertyValue(k).trim().toUpperCase());});
  assert.deepEqual(palette,['#18191D','#202126','#2B2D34','#3D414C','#A5ACBA','#F0F2F6'],'Use the graphite palette');
  assert(await page.locator('.shortcut-grid button').first().evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=16),'Shortcut corners should be soft');
  assert(await page.locator('#navigation button').first().evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=10),'Navigation should use rounded segments');
  for(const workspace of ['Quick Actions','Comps','Animate','Presets','Captions']){
   await page.locator('#navigation').getByRole('button',{name:workspace,exact:true}).click();
   for(const size of [{width:240,height:300},{width:320,height:600},{width:420,height:850},{width:800,height:800},{width:1100,height:320},{width:1100,height:850}]){
    await page.setViewportSize(size);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),workspace+' horizontal page overflow at '+size.width);
    assert(await page.locator('#scroll-area').evaluate(el=>el.clientHeight>25),workspace+' must keep a usable scroll area');
   }
   await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.screenshot({animations:'disabled',path:'/tmp/goat-fx-redesign-'+workspace.toLowerCase().replace(/ /g,'-')+'-wide.png'});
   await page.setViewportSize({width:420,height:850});await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.screenshot({animations:'disabled',path:'/tmp/goat-fx-redesign-'+workspace.toLowerCase().replace(/ /g,'-')+'-docked.png'});
  }
  await page.setViewportSize({width:420,height:700});
  const nav=page.locator('#navigation');
  await nav.getByRole('button',{name:'Comps',exact:true}).click();
  await page.locator('[data-key=compName]').fill('A long composition name — preserved across navigation');
  const backdrop=await page.locator('body').evaluate(el=>[getComputedStyle(el).backgroundImage,getComputedStyle(el).backgroundAttachment]);
  const corner=await page.screenshot({clip:{x:418,y:0,width:2,height:2}});
  for (const tab of ['Captions','Quick Actions','Presets','Animate','Comps','Quick Actions','Comps']) {
   await nav.getByRole('button',{name:tab,exact:true}).click();
   assert.deepEqual(await page.locator('body').evaluate(el=>[getComputedStyle(el).backgroundImage,getComputedStyle(el).backgroundAttachment]),backdrop);
   assert.equal(await page.locator('.workspace-view').count(),1,'Inactive controls must be detached from keyboard and accessibility trees');
   assert.equal(await page.locator('.workspace-view').evaluate(el=>getComputedStyle(el).opacity),'1');
   assert((await page.screenshot({clip:{x:418,y:0,width:2,height:2}})).equals(corner),'Backdrop pixels must stay stable');
  }
  assert.equal(await page.locator('[data-key=compName]').inputValue(),'A long composition name — preserved across navigation');
  assert.equal(await page.locator('#navigation .nav-selection').count(),1);
  await page.locator('[data-key=compFormat]').click();
  await page.keyboard.press('End');await page.keyboard.press('Enter');
  assert.equal(await page.locator('[data-key=compFormat]').inputValue(),'youtube');
  await page.locator('[data-key=compFormat]').click();
  await nav.getByRole('button',{name:'Captions',exact:true}).click();
  assert.equal(await page.getByRole('listbox').count(),0);
  await nav.getByRole('button',{name:'Comps',exact:true}).focus();await page.keyboard.press('ArrowRight');
  assert.equal(await nav.locator('[aria-current=page]').textContent(),'Animate');
  await page.emulateMedia({reducedMotion:'reduce'});
  await nav.getByRole('button',{name:'Comps',exact:true}).click();
  assert.equal(await page.locator('.workspace-view').evaluate(el=>el.getAnimations().filter(a=>a.playState==='running').length),0);
  assert.equal(await nav.locator('.nav-selection').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await nav.getByRole('button',{name:'FETCH Anything',exact:true}).click();
  assert(await page.locator('.youtube-progress').isHidden(),'Idle progress must be hidden');
  await page.locator('.youtube-downloader input[type=url]').fill('https://youtu.be/retained');
  await nav.getByRole('button',{name:'Quick Actions',exact:true}).click();
  await nav.getByRole('button',{name:'FETCH Anything',exact:true}).click();
  assert.equal(await page.locator('.youtube-downloader input[type=url]').inputValue(),'https://youtu.be/retained');
  // Deliberately leave a real UI job pending while navigating through other tools.
  await page.evaluate(()=>{
   CSInterface.prototype.getSystemPath=function(){return '/extension';};
   window.cep_node={require:()=>({validateUrl:s=>s,qualities:()=>[],create:(root,notify)=>({detect:async()=>{},info:async()=>({title:'Long <label> stays text',duration:20,formats:[{}]}),download:()=>new Promise(resolve=>{window.finishDownload=resolve;notify(42,'Downloading');}),cancel:()=>{}})})};
  });
  await page.getByRole('button',{name:'Fetch Info',exact:true}).click();
  await page.getByText('Long <label> stays text',{exact:true}).waitFor();
  await page.getByLabel('Import to timeline',{exact:true}).uncheck();
  await page.getByRole('button',{name:'Download',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.youtube-progress').value===42);
  await nav.getByRole('button',{name:'Captions',exact:true}).click();
  await nav.getByRole('button',{name:'FETCH Anything',exact:true}).click();
  assert.equal(await page.locator('.youtube-progress').evaluate(el=>el.value),42);
  assert(await page.getByRole('button',{name:'Download',exact:true}).isDisabled());
  await page.evaluate(()=>finishDownload('/project/finished.mp4'));
  await page.getByText('Saved: /project/finished.mp4',{exact:true}).waitFor();
  assert(await page.locator('.youtube-progress').isHidden());
  await page.keyboard.press('Meta+k');assert(await page.locator('#global-search').evaluate(el=>document.activeElement===el));
  await page.keyboard.type('fade');await page.locator('#search-results button').first().waitFor();
  await page.keyboard.press('Escape');assert(await page.locator('#search-results').isHidden());
  await page.locator('#global-search').fill('');
  await page.locator('#navigation').getByRole('button',{name:'Presets',exact:true}).click();
  const first=page.locator('.preset-card').first();
  const preview=first.locator('.preset-preview');
  assert.equal(await page.locator('.preset-library .preset-title:visible,.preset-library .preset-edges:visible').count(),0);
  assert(await page.locator('#preset-settings').isHidden());
  await preview.click();
  assert(await first.locator('.favorite').isVisible());
  assert(await page.locator('#preset-settings').isVisible());
  for(const edge of ['In','Out','Both'])assert(await first.getByRole('button',{name:edge,exact:true}).isVisible(),'All edge actions must stay discoverable');
  await page.keyboard.press('Escape');
  assert.equal(await preview.getAttribute('aria-expanded'),'false');
  await preview.press('Enter');
  assert.equal(await preview.getAttribute('aria-expanded'),'true');
  await page.locator('.preset-heading').click();
  assert(await first.locator('.favorite').isHidden());
  assert(await page.locator('#preset-settings').isHidden());
  assert.equal(e.begins,0,'Navigation and visual previews must not mutate AE');assert.deepEqual(errors,[]);
  await preview.click();
  await first.locator('.favorite').click();
  await first.locator('.favorite[aria-pressed=true]').waitFor({timeout:4000});
  await page.locator('.preset-library .preset-preview').nth(1).click();
  assert(await first.locator('.favorite').isHidden());
  assert.equal(await page.locator('.preset-library .favorite:visible').count(),1);
  await preview.click();
  assert.equal(await first.locator('.favorite').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS: six redesigned workspaces at six sizes, graphite glass, stable backdrop pixels, retained forms, rapid switching, Reduce Motion, keyboard navigation, keyboard search, discoverable edges, project safety and screenshots.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
