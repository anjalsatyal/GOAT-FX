const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const e=host(),{a}=e.shots();
 const page=await browser.newPage({viewport:{width:480,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));
 await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
 const button=name=>page.getByRole('button',{name,exact:true});
 await button('Presets').click();await button('Transitions').click();
 assert.equal(await page.locator('.transition-card').count(),5);
 for(const name of ['Cross Dissolve','Dip to Black','Push Left','Zoom In','Blur']){
   await button('Preview '+name).click();
   assert(await button('Apply '+name).isVisible());
 }
 assert.equal(e.begins,0);
 const duration=page.getByLabel('Duration (frames)');
 await duration.fill('1');await button('Apply Blur').click();
 assert.equal(e.begins,0);
 await duration.fill('12');await button('Apply Blur').click();
 await page.locator('.transition-settings [role=status]').getByText('Applied Blur').waitFor({timeout:3000});
 assert.equal(a.property('ADBE Effect Parade').numProperties,1);
 for(const width of [240,480,900]){
   await page.setViewportSize({width,height:800});
   assert(await page.locator('.transition-grid').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   if(width===480) await page.screenshot({path:'/private/tmp/goat-transitions.png'});
 }
 assert.deepEqual(errors,[]);console.log('PASS: five previews, duration, native apply and responsive layout');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
