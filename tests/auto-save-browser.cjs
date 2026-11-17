const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{autoSaveEnvironment}=require('./auto-save-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.BOKACHODA_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const e=autoSaveEnvironment();e.project.file=null;e.cancelSave=true;
 const page=await browser.newPage({viewport:{width:1100,height:850}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.exposeFunction('__host',script=>vm.runInContext(script,e.context));
 await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__host(script).then(callback)};});
 await page.goto(pathToFileURL(path.resolve('dist/cep/BokaChoda/index.html')).href);
 const button=page.getByRole('button',{name:'Auto Save',exact:true});await button.waitFor();await page.waitForFunction(()=>!document.querySelector('.auto-save-shortcut').disabled);
 assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal(e.saves,0);
 await button.click();await page.getByText('Save canceled. Auto Save is off.',{exact:true}).waitFor();assert.equal(e.tasks.size,0);
 e.cancelSave=false;await button.click();await page.waitForFunction(()=>document.querySelector('.auto-save-shortcut').getAttribute('aria-pressed')==='true');assert.equal(e.saves,1);assert.equal(e.dialogs,2);
 const nav=page.locator('#navigation');await nav.getByRole('button',{name:'Captions',exact:true}).click();e.fire();assert.equal(e.saves,2);
 await nav.getByRole('button',{name:'Quick Actions',exact:true}).click();assert.equal(await button.getAttribute('aria-pressed'),'true');
 await page.reload();await page.waitForFunction(()=>document.querySelector('.auto-save-shortcut')?.getAttribute('aria-pressed')==='true');assert.equal(e.tasks.size,1);
 await button.click();await page.getByText('Auto Save is off.',{exact:true}).waitFor();assert.equal(e.tasks.size,0);
 await button.click();await page.waitForFunction(()=>document.querySelector('.auto-save-shortcut').getAttribute('aria-pressed')==='true');e.saveError='Cannot write to disk';e.fire();
 await page.evaluate(()=>BokaAutoSave.refresh());await page.getByText(/Auto Save stopped.*Cannot write to disk/).waitFor();assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal(e.tasks.size,0);
 for(const width of [240,420,1100]){await page.setViewportSize({width,height:850});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.screenshot({path:'/tmp/boka-auto-save-quick-actions.png'});assert.deepEqual(errors,[]);console.log('PASS: Auto Save toggle, canceled first save, ten-second native timer, tab switching, reload, Stop, failures, and responsive layouts. AE mocked.');
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
