const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),vm=require('node:vm');
(async()=>{const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const {e,c}=require('./break-fixture.cjs')();
 const page=await browser.newPage({viewport:{width:480,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));
 await page.addInitScript(root=>{window.__adobe_cep__={getSystemPath:()=>root,getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};},pathToFileURL(path.resolve('dist/cep/GoatFX')).href);
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
 const button=name=>page.getByRole('button',{name,exact:true});
 await button('Presets').click();await button('Effects').click();
 await button('Break').click();
 const panel=page.locator('.break-effect');
 await panel.locator('canvas').screenshot({path:'/private/tmp/goat-break.png'});
 for(const style of ['Glass','Tiles','Strips','Crumble']){
   await button(style).click();
   assert.equal(await button(style).getAttribute('aria-pressed'),'true');
 }
 await panel.getByLabel('Pieces',{exact:true}).fill('65');
 await button('Add Break Mask').click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Break Area added'),null,{timeout:4000});
 await button('Apply Break').click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Created 65 fragments'),null,{timeout:4000});
 assert.equal(c.layer(1).source.numLayers,67);
 await page.setViewportSize({width:260,height:740});
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 assert.deepEqual(errors,[]);console.log('PASS: break controls, mask, apply and narrow panel.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
