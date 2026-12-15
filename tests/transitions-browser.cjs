const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const e=host(),{a,b,c}=e.shots();a.selected=b.selected=false;
 const page=await browser.newPage({viewport:{width:480,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));
 await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
 const button=name=>page.getByRole('button',{name,exact:true});
 await button('Presets').click();await button('Transitions').click();
 assert.equal(await page.locator('.transition-card').count(),5);
 for(const name of ['Cross Dissolve','Dip to Black','Push Frame','Zoom In','Blur']){
   await button('Preview '+name).click();
   assert(await button('Apply '+name).isVisible());
 }
 assert.equal(e.begins,0);
 const duration=page.getByLabel('Duration (frames)');
 await duration.fill('1');await button('Apply Blur').click();
 assert.equal(e.begins,0);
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
 const incoming=c.layer(1).source.layer(1);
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
 assert.deepEqual(errors,[]);console.log('PASS: five previews, duration, native apply and responsive layout');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
