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
 await button('Presets').click();await button('Effects').click();
 const custom=page.locator('.pixel-scan [data-key=customColors]');
 assert.equal(await custom.isChecked(),false);
 await page.locator('.pixel-scan [data-key=mid]').fill('#ff4488');
 assert.ok(await custom.isChecked());
 await custom.uncheck();
 await button('Preview scan').click();
 for(const width of [480,240]){
   await page.setViewportSize({width,height:850});
   await page.evaluate(()=>{document.querySelector('#scroll-area').scrollTop=0;});
   await page.screenshot({path:'/private/tmp/scan-ui-'+width+'.png'});
   assert(await page.locator('.pixel-scan').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 await page.locator('.pixel-scan [data-key=frames]').fill('15');
 await button('Apply Pixel Scan').click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Select at least one layer'));
 assert.deepEqual(errors,[]);
 console.log('PASS: Pixel Scan preview, narrow panel and host dispatch.');
}finally{await browser.close();}})().catch(err=>{console.error(err);process.exitCode=1;});
