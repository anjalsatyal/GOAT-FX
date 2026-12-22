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
  const panel=page.locator('#view-clipdrop section.surface');
  const titleSize=()=>page.locator('#workspace .workspace-heading h1').evaluate(el=>getComputedStyle(el).fontSize);
  assert.equal(await panel.count(),0);
  const tab=page.locator('#navigation').getByRole('button',{name:'ClipDrop',exact:true});
  await page.locator('#navigation').getByRole('button',{name:'Comps',exact:true}).click();
  const expectedSize=await titleSize();
  await tab.click();
  await panel.waitFor();
  assert.equal(await page.getByRole('heading',{name:'ClipDrop',exact:true,level:1}).count(),1);
  assert.equal(await titleSize(),expectedSize);
  assert.equal(await tab.getAttribute('aria-current'),'page');
  assert.equal(await panel.locator('button').filter({hasText:/^(Paste|Replace|Swap|Remove BG|Restore)$/}).count(),5);
  assert.equal(await panel.locator('select').inputValue(),'Auto');
  for(const width of [240,320,420,800]){
    await page.setViewportSize({width,height:750});
    await panel.scrollIntoViewIfNeeded();
    assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'overflow at '+width);
    if(width===320)await panel.screenshot({path:'/private/tmp/goat-clip-panel.png'});
  }
  await page.evaluate(()=>{
    window.clipCalls=[];
    window.GoatFXBridge.call=async command=>{window.clipCalls.push(command);return {ok:false,canceled:true};};
  });
  await panel.getByText('Paste',{exact:true}).click();
  await page.keyboard.press('Meta+v');
  assert.deepEqual(await page.evaluate(()=>window.clipCalls.filter(c=>c==='clipContext')),['clipContext','clipContext']);
  await page.locator('#global-search').focus();
  const normal=await page.evaluate(()=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'v',metaKey:true,bubbles:true,cancelable:true})));
  assert(normal);
  assert.deepEqual(errors,[]);
  console.log('ClipDrop layout and keyboard tests passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
