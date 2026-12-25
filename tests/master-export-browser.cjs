const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const e=host(),errors=[];
  const page=await browser.newPage({viewport:{width:350,height:780}});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
  await page.addInitScript(()=>{localStorage.setItem('goat.masterExport.v1',JSON.stringify({preset:'Web · H.264',saved:{},s:{folder:'file:///Volumes/Test%20Drive/My%20Exports/'}}));});
  await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
  const open=page.locator('#navigation').getByRole('button',{name:'Master Export'});
  await open.waitFor();
  await page.evaluate(()=>{
    window.cep={fs:{showOpenDialog:()=>({data:["file:///Volumes/Editor's%20T7/Client%20Work/"]})}};
    const call=GoatFXBridge.call;
    GoatFXBridge.call=(cmd,args)=>cmd==='masterExportSource'?Promise.resolve({ok:true,value:{id:1,name:'My composition',project:'/tmp/Test.aep',width:1920,height:1080,par:1,fps:24,frames:96,start:0,end:48,audio:true}}):call(cmd,args);
    CSInterface.prototype.getSystemPath=()=>'/tmp';
    window.cep_node={require:()=>({capabilities:()=>Object.values(GoatFXExportPlan.formats).map(f=>f[2]),launch:()=>({done:Promise.resolve('/tmp/My composition.mp4')}),after:()=>Promise.resolve()})};
  });
  await open.click();
  const card=page.locator('.mx-card');
  await card.waitFor();
  assert.equal(await card.locator('.mx-path').textContent(),'/Volumes/Test Drive/My Exports/My composition.mp4');
  assert(await card.getByLabel('Alpha',{exact:true}).isDisabled());
  await card.getByLabel('Resolution').selectOption('Custom');
  assert(await card.locator('details').evaluate(n=>n.open));
  await card.getByText('Choose folder',{exact:true}).click();
  assert.equal(await card.locator('.mx-path').textContent(),"/Volumes/Editor's T7/Client Work/My composition.mp4");
  await card.getByLabel('Width').fill('1280');
  assert.equal(await card.getByLabel('Height').inputValue(),'720');
  await card.getByLabel('Format & codec').selectOption('pro4');
  await card.getByLabel('Alpha',{exact:true}).check();
  await card.locator('option[value=h264]:disabled').waitFor({state:'attached'});
  await card.getByLabel('New preset name').fill('Overlay test');
  await card.getByText('Save preset',{exact:true}).click();
  await page.locator('#navigation button').first().click();
  await open.click();
  assert.equal(await card.getByLabel('Preset',{exact:true}).inputValue(),'Overlay test');
  await card.getByLabel('Preset',{exact:true}).selectOption('Web · H.264');
  await card.getByRole('button',{name:'Export',exact:true}).click();
  await card.getByText(/Exported ·/).waitFor();
  assert(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log('Master Export browser checks passed');
 }finally{await browser.close();}
})();
