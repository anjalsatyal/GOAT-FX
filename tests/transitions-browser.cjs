const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const e=host('/wrong/host.jsx'),{a,b,c}=e.shots();a.selected=b.selected=false;
 const page=await browser.newPage({viewport:{width:480,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));
 await page.addInitScript(root=>{window.__adobe_cep__={getSystemPath:()=>root,getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};},pathToFileURL(path.resolve('dist/cep/GoatFX')).href);
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
 const button=name=>page.getByRole('button',{name,exact:true});
 await button('Presets').click();await button('Transitions').click();
 assert.equal(await page.locator('.transition-card').count(),16);
 for(const name of ['Cross Dissolve','Dip to Black','Push Frame','Zoom In','Blur']){
   await button('Preview '+name).click();
   assert(await button('Apply '+name).isVisible());
 }
 for(const name of ['Film Scan','Film Rise','Film Sweep','Film Split']){
   await button('Preview '+name).click();
   await button('Replay '+name).click();
   assert.equal(await page.locator('.film-settings .scan-print').count(),16);
   assert.equal(await page.locator('.transition-duration input').inputValue(),'16');
 }
 assert.equal(e.begins,0);
 await button('Preview Flash Slide').click();
 assert(await page.getByLabel('Frames per still').isVisible());
 assert.equal(await page.getByLabel('Frames per still').inputValue(),'10');
 assert(await page.getByLabel('Edit two selected layers directly').isHidden());
 await button('2 stills').click();
 await page.getByRole('slider',{name:'Noise',exact:true}).fill('27');
 await button('Apply Flash Slide').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Flash Slide').waitFor({timeout:3000});
 assert.equal(c.layer(1).source.numLayers,5);
 assert.deepEqual(e.items.filter(i=>i.hasAudio).map(i=>i.file.name),['flash-shutter.wav','flash-printer.wav']);
 await page.getByLabel('Shutter + printer sounds').uncheck();
 await page.waitForTimeout(1600);
 await page.screenshot({path:'/private/tmp/goat-flash.png'});
 await page.setViewportSize({width:240,height:840});
 await button('Apply Flash Slide').scrollIntoViewIfNeeded();
 assert(await page.locator('.flash-settings').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 await page.screenshot({path:'/private/tmp/goat-flash-small.png'});
 await page.setViewportSize({width:480,height:800});
 await button('Apply Flash Slide').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Flash Slide').waitFor({timeout:3000});
 assert.equal(c.layer(1).source.numLayers,2);
 assert.equal(c.layer(1).audioEnabled,false);
 assert.equal(c.layer(1).source.layer(1).property('ADBE Effect Parade').property(2).property(1).value,27);
 await button('Preview Blur').click();
 const duration=page.getByLabel('Duration (frames)');
 await duration.fill('1');await button('Apply Blur').click();
 assert.equal(e.begins,2);
 await duration.fill('12');await button('Apply Blur').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Blur').waitFor({timeout:3000});
 assert.equal(c.layer(1).adjustmentLayer,true);
 assert.equal(a.property('ADBE Effect Parade').numProperties,0);
 assert(await page.locator('.push-settings').isHidden());
 await button('Preview Push Frame').click();
 assert.equal(await button('Left').getAttribute('aria-pressed'),'true');
 await button('Top').click();
 const blur=page.getByRole('slider',{name:'Blur',exact:true});
 await blur.click();
 assert.equal(await blur.evaluate(n=>getComputedStyle(n).outlineStyle),'none');
 await page.keyboard.press('Tab');
 const fade=page.getByRole('slider',{name:'Fade in',exact:true});
 assert(await fade.evaluate(n=>n.matches(':focus-visible')&&getComputedStyle(n).outlineStyle==='none'));
 await blur.fill('36');
 await page.getByRole('slider',{name:'Fade in',exact:true}).fill('70');
 await button('Replay Push Frame').click();
 assert.equal(await button('Top').getAttribute('aria-pressed'),'true');
 c.layer(1).selected=false;
 await button('Apply Push Frame').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Push Frame').waitFor({timeout:3000});
 const mix=c.layer(1).source;
 assert.equal(mix.layer(2).source.file.name,'transition-push-vertical.wav');
 const incoming=mix.layer(1).source.layer(1);
 assert.equal(c.layer(1).property('ADBE Marker').keyTime(1),4);
 assert.equal(incoming.property('ADBE Effect Parade').property(1).property(1).keys[1].value,36);
 assert.equal(Math.round(incoming.property('ADBE Transform Group').property('ADBE Opacity').keys[0].value),30);
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const width of [240,480,900]){
   await page.setViewportSize({width,height:800});
   assert(await page.locator('.transition-grid').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await button('Apply Push Frame').scrollIntoViewIfNeeded();
   assert(await page.locator('.transition-settings').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   if(width===240) await page.screenshot({path:'/private/tmp/goat-push-small.png'});
   if(width===480) await page.screenshot({path:'/private/tmp/goat-transitions.png'});
 }
 for (const [name,frames,label,cue] of [['Shutter Blur',20,'Blur length','Vinyl whoosh'],['Film Burn',6,'Grain','Film burn sound']]){
   await button('Preview '+name).click();
   assert.equal(await duration.inputValue(),String(frames));
   assert(await page.getByLabel('Edit two selected layers directly').isHidden());
   await page.getByRole('slider',{name:label,exact:true}).fill('42');
   await page.getByLabel(cue).uncheck();
   await button('Replay '+name).click();
   for(const width of [240,480]){
     await page.setViewportSize({width,height:820});
     await button('Apply '+name).scrollIntoViewIfNeeded();
     assert(await page.locator('.transition-settings').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
     await page.screenshot({path:'/private/tmp/goat-'+frames+'-'+width+'.png'});
   }
   await button('Apply '+name).click();
   await page.locator('.transition-settings [role=status]').getByText('Applied '+name).waitFor({timeout:3000});
   const seq=c.layer(1).source;
   assert(!c.layer(1).audioEnabled);
   const fx=l=>seq.layer(l).property('ADBE Effect Parade');
   if(frames===6)assert.equal(fx('Film / Negative').property('ADBE Noise').property(1).value,42);
   else assert.equal(fx('Shutter / Highlights').property('ADBE Motion Blur').property(2).keyValue(6),42);
 }
 for(const [name,frames,label] of [['Flash Block',5,'Gain'],['Invert Blur Strobe',4,'Intensity'],['Multi-Frame Punch Cut',6,'Punch']]){
   await button('Preview '+name).click();
   assert.equal(await duration.inputValue(),String(frames));
   await page.getByRole('slider',{name:label,exact:true}).fill('60');
   await button('Replay '+name).click();
   await button('Apply '+name).click();
   await page.locator('.transition-settings [role=status]').getByText('Applied '+name).waitFor({timeout:3000});
   assert.equal(c.layer(1).source.numLayers,frames+2);
 }
 await button('Preview Grid Reveal').click();
 await page.getByText('7 × 4 tiles',{exact:false}).waitFor({timeout:3000});
 await page.locator('.film-settings').screenshot({path:'/private/tmp/goat-grid.png'});
 await button('Apply Grid Reveal').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Grid Reveal').waitFor({timeout:3000});
 assert.equal(c.layer(1).source.layer('Grid / Incoming').property('ADBE Mask Parade').numProperties,28);
 c.width=1080;c.height=1920;
 await page.setViewportSize({width:240,height:840});
 await button('Preview Grid Reveal').click();
 await page.getByText('4 × 7 tiles',{exact:false}).waitFor({timeout:3000});
 await page.selectOption('[name=gridStyle]','Spiral');
 await page.selectOption('[name=gridDensity]','5');
 await page.getByLabel('Grid lines').uncheck();
 assert.equal(await page.locator('.film-settings .grid-cell').count(),45);
 assert(await page.locator('.transition-settings').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 await page.locator('.film-settings').screenshot({path:'/private/tmp/goat-grid-portrait.png'});
 await button('Apply Grid Reveal').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Grid Reveal').waitFor({timeout:3000});
 assert.equal(c.layer(1).source.layer('Grid / Incoming').property('ADBE Mask Parade').numProperties,45);
 assert(!c.layer(1).source.layer('Grid / Lines'));
 assert.deepEqual(errors,[]);console.log('PASS: sixteen previews, duration, native apply and responsive layout');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
