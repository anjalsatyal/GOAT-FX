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
 await button('Liquid Glass').click();
 const panel=page.locator('.liquid-glass');
 for(const name of ['Pill','Background','Card','Lens']){
   await panel.getByRole('button',{name,exact:true}).click();
   assert.equal(await panel.getByLabel('Roundness').isVisible(),name!=='Lens');
 }
 await button('Card').click();
 for(const name of ['Smoked','Frosted','Clear']){
   await panel.getByRole('button',{name,exact:true}).click();
   assert.equal(await panel.getByRole('button',{name,exact:true}).getAttribute('aria-pressed'),'true');
 }
 await panel.locator('canvas').screenshot({path:'/private/tmp/goat-crystal.png'});
 await panel.getByLabel('Light angle').fill('157');
 await panel.getByLabel('Thickness').fill('67');
 await panel.getByLabel('Intensity').fill('63');
 await panel.getByLabel('Glass color').fill('#91beff');
 await panel.getByRole('button',{name:'Create Liquid Glass'}).click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Liquid Glass created'),null,{timeout:4000});
 assert.equal(c.layer('Liquid Glass').property('ADBE Effect Parade').property('Light angle').property(1).value,157);
 assert.equal(c.layer('Liquid Glass').property('ADBE Effect Parade').property('Intensity').property(1).value,63);
 await button('Card').click();
 await panel.screenshot({path:'/private/tmp/goat-glass.png'});
 await page.setViewportSize({width:260,height:740});
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 assert.deepEqual(errors,[]);console.log('PASS: Liquid Glass controls, apply and narrow panel.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
