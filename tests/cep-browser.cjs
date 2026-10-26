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
  for(const workspace of ['Quick Actions','Comps','Animate','Presets'])assert(await page.locator('#navigation').getByRole('button',{name:workspace,exact:true}).isVisible());
  for(const size of [{width:240,height:300},{width:320,height:420},{width:800,height:800}]){
   await page.setViewportSize(size);await page.getByRole('button',{name:'Presets',exact:true}).click();
   await page.locator('.preset-card').first().waitFor();assert.equal(await page.locator('.preset-card').count(),20);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Page must not overflow horizontally');
   await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
   const area=await page.locator("#scroll-area").boundingBox();assert(area.height>20,"Scroll area must remain usable");await page.mouse.move(area.x+area.width/2,area.y+area.height/2);await page.mouse.wheel(0,160);await page.waitForFunction(()=>document.getElementById('scroll-area').scrollTop>0);
   assert(await page.locator('#scroll-area').evaluate(el=>el.scrollHeight>el.clientHeight));
  }
  await page.setViewportSize({width:480,height:640});
  await page.getByRole('button',{name:'Comps',exact:true}).click();
  assert.equal(await page.locator('[data-key="compFormat"] option').count(),2);
  assert.equal(await page.locator('[data-key="compResolution"] option').count(),2);
  assert.equal(await page.locator('[data-key="compFrameRate"] option').count(),3);
  assert.equal(await page.locator('[data-key="compPreset"]').count(),0);
  await page.locator('[data-key="compFormat"]').selectOption('vertical');
  await page.locator('[data-key="compResolution"]').selectOption('4k');
  await page.locator('[data-key="compFrameRate"]').selectOption('60');
  await page.getByRole('button',{name:'New Composition',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('New Composition completed'));
  assert.deepEqual([env.project.activeItem.width,env.project.activeItem.height,env.project.activeItem.frameRate],[2160,3840,60]);
  await page.getByRole('button',{name:'Presets',exact:true}).click();
  const card=page.locator('.preset-card').filter({has:page.locator('[data-id="bounce"]')}).first();
  const preview=page.locator('.preset-card[data-id="bounce"] .preset-preview');
  await preview.click();assert.equal(env.project.activeItem.numLayers,0,'Preview cannot change project');
  assert(await page.evaluate(()=>BokaPreview.playing()));
  await page.getByRole('button',{name:'Pause',exact:true}).click();assert.equal(await page.evaluate(()=>BokaPreview.playing()),false);
  const original=env.project.activeItem.layers.addText('Timeline title');
  await preview.dblclick();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Applied directly'));
  assert.equal(env.project.activeItem.numLayers,1);assert(original.comment.includes('bounce'));assert.equal(env.begins,env.ends);
  await page.getByRole('button',{name:'Animate',exact:true}).click();
  assert(await page.getByRole('button',{name:'Apply to selected layers',exact:true}).isVisible());
  assert.equal(await page.locator('[data-key="target"]').count(),0,'Text controls stay out of the layer workflow');
  assert.equal(await page.locator('[data-key="startAt"]').isVisible(),false);
  assert.equal(await page.locator('[data-key="direction"]').count(),0);
  const beforePreview=env.begins;
  await page.getByRole('button',{name:'Preview effect',exact:true}).click();assert.equal(env.begins,beforePreview,'Preview does not change AE');
  await page.locator('[data-key="duration"]').fill('0.8');
  await page.getByRole('button',{name:'Apply to selected layers',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('animated 1 layer'));
  assert.equal(original.property('ADBE Transform Group').property('ADBE Opacity').numKeys,2);
  const opacity=original.property('ADBE Transform Group').property('ADBE Opacity');
  assert(Math.abs(opacity.keyTime(2)-opacity.keyTime(1)-0.8)<1e-6,'Apply uses the freshly edited duration');
  await page.locator('[data-key="motion"]').selectOption('Slide In');
  assert(await page.locator('[data-key="direction"]').isVisible());
  await page.locator('[data-key="direction"]').selectOption('right');
  for(const size of [{width:240,height:300},{width:480,height:640}]) {
   await page.setViewportSize(size);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Animate must fit narrow panels');
  }
  await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
  await page.screenshot({path:'/tmp/bokachoda-animate-layers.png'});
  await page.locator('[data-key="animateMode"]').selectOption('text');
  assert.equal(await page.locator('#typography').evaluate(el=>el.open),false);
  assert.equal(await page.locator('[data-key="fontSize"]').isVisible(),false);
  await page.getByText('More text options',{exact:true}).click();
  await page.getByText('Typography · new text only',{exact:true}).click();
  await page.locator('[data-key="fontSize"]').fill('96');
  await page.locator('[data-key="target"]').selectOption('New text');
  await page.locator('#workspace textarea').fill('First line\nSecond line');
  await page.getByRole('button',{name:'Create animated text',exact:true}).click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Created'));
  assert.equal(env.project.activeItem.numLayers,2);
  assert.equal(env.project.activeItem.layer(1).property('ADBE Text Properties').property('ADBE Text Document').value.fontSize,96);
  await page.locator('[data-key="preset"]').selectOption('decoder');
  assert.equal(await page.locator('[data-key="preset"]').inputValue(),'decoder');
  assert.equal(env.project.activeItem.numLayers,2,'Style choice cannot create layers');
  await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
  await page.screenshot({path:'/tmp/bokachoda-animate-text.png'});
  await page.getByRole('button',{name:'Presets',exact:true}).click();
  await page.getByRole('searchbox',{name:'Search presets'}).fill('decoder');assert.equal(await page.locator('.preset-card').count(),1);
  await page.getByRole('searchbox',{name:'Search presets'}).fill('no such preset');assert.equal(await page.locator('.preset-card').count(),0);
  await page.getByRole('searchbox',{name:'Search presets'}).fill('');
  await page.locator('#global-search').fill('Typography');await page.getByRole('button',{name:'Tool · Typography',exact:true}).click();assert(await page.locator('#typography').evaluate(el=>el.open));
  await page.getByRole('button',{name:'Quick Actions',exact:true}).click();await page.getByText('Customize shortcuts',{exact:true}).click();
  await page.getByRole('button',{name:'Move down',exact:true}).first().click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('saved'));
  const saved=JSON.parse(env.settings['BokaChoda.workspace.shortcuts']);assert.equal(saved[0],'Add Solid');
  // Each gallery card must apply its own native renderer to a fresh selection.
  const catalog=JSON.parse(env.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command:'init'})))).value.catalog;
  await page.getByRole('button',{name:'Presets',exact:true}).click();
  for(const preset of catalog) {
   const comp=env.project.items.addComp('Audit '+preset.id,1920,1080,1,10,30);comp.openInViewer();comp.time=9.9;
   const text=comp.layers.addText('Preset audit');text.inPoint=2;text.outPoint=8;
   const card=page.locator('.preset-card[data-id="'+preset.id+'"]');
   await card.locator('.preset-preview').click();assert.equal(text.comment,'','Preview click changed the layer');
   for(const label of ['In','Out','Both'])assert(await card.getByRole('button',{name:label,exact:true}).isVisible());
   assert.equal(await page.locator('.preset-card:not(.selected) .preset-edges button:visible').count(),0);
   await card.locator('.preset-preview').dblclick();
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Applied directly')&&!document.body.hasAttribute('aria-busy'));
   assert(text.comment.endsWith(' '+preset.id),preset.id+' applied the wrong preset');
   assert(text.property('ADBE Effect Parade').property('BokaChoda Text / Progress'),preset.id+' has no animation');
   assert.equal(text.property('ADBE Effect Parade').property('BokaChoda Text / Progress').property(1).keyTime(1),2,preset.id+' double-click did not apply at the layer start');
  }
  for(const id of ['bounce','marquee'])for(const edge of ['In','Out','Both']) {
   const comp=env.project.items.addComp('Card '+id+' '+edge,1920,1080,1,10,30);comp.openInViewer();comp.time=9.9;
   const text=comp.layers.addText('Card action');text.inPoint=2;text.outPoint=8;
   const card=page.locator('.preset-card[data-id="'+id+'"]');await card.locator('.preset-preview').click();
   await card.getByRole('button',{name:edge,exact:true}).click();
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Applied directly')&&!document.body.hasAttribute('aria-busy'));
   const progress=text.property('ADBE Effect Parade').property('BokaChoda Text / Progress').property(1);
   assert.equal(progress.numKeys,edge==='Both'?4:2);assert.equal(progress.keyTime(edge==='In'?1:progress.numKeys),edge==='In'?2:8);
  }
  await page.setViewportSize({width:240,height:420});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Card edge controls overflow a narrow panel');
  await page.locator('.preset-card.selected').screenshot({path:'/tmp/bokachoda-preset-edge-buttons.png'});
  // Saved styles keep the underlying renderer ID when drawing their cards.
  const savedOptions=Object.assign({},catalog.find(p=>p.id==='wave').defaults,{preset:'wave'});
  const defaults=JSON.parse(env.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command:'init'})))).value.defaults;
  const response=JSON.parse(env.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command:'savePreset',args:{name:'Saved wave',options:Object.assign(defaults,savedOptions)}}))));assert(response.ok);
  await page.reload();await page.getByRole('button',{name:'Presets',exact:true}).click();
  await page.setViewportSize({width:1200,height:1500});
  await page.evaluate(()=>{window.__previewIds=[];const paint=window.bcPaintPreview;window.bcPaintPreview=function(canvas,o,p,text,seconds){window.__previewIds.push(o.preset);return paint(canvas,o,.55,text,seconds);};BokaPreview.refresh();});
  await page.locator('.preset-card[data-id="user:0"]').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>window.__previewIds.includes('wave'));
  assert.equal(await page.evaluate(()=>window.__previewIds.some(id=>/^user:/.test(id))),false,'Saved card lost its renderer ID');
  await page.screenshot({path:'/tmp/bokachoda-preset-audit.png'});
  await page.getByRole('button',{name:'Presets',exact:true}).click();await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);
  await page.screenshot({path:'/tmp/bokachoda-cep-480.png'});
  assert.deepEqual(errors,[]);console.log('PASS: Chromium UI at 240/320/800 px, native wheel scrolling, all 20 cards, preview transport, double-click direct apply, typography, search and saved shortcut ordering. AE is mocked.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
