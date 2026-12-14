const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try {
    const env=makeEnvironment(), ctx=env.context, comp=env.project.activeItem;
    ctx.$.global={};
    ctx.app.fonts={getFontsByPostScriptName:name=>[{postScriptName:name}]};
    vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),ctx);
    const page=await browser.newPage({viewport:{width:320,height:740}});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.exposeFunction('__testEvalScript',script=>vm.runInContext(script,ctx));
    await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__testEvalScript(s).then(cb)};});
    await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    await click('Nepali Type');
    await page.getByLabel('Roman Nepali or Devanagari').fill('ma timilai maya garchu');
    const preview=page.getByLabel('Edit Nepali spelling');
    assert.equal(await preview.inputValue(),'म तिमीलाई माया गर्छु');
    await page.getByLabel('ma',{exact:true}).selectOption('मा');
    assert.equal(await preview.inputValue(),'मा तिमीलाई माया गर्छु');
    await preview.fill('नमस्ते');
    await click('Create text layer');
    await page.getByText('Created a text layer in Preeti.',{exact:true}).first().waitFor();
    const source=l=>l.property('ADBE Text Properties').property('ADBE Text Document').value;
    assert.equal(source(comp.layer(1)).text,'gd:t]');
    comp.layers.addText('nepal').id=51;
    await click('Load selected text');
    await click('Apply to selected layers');
    await page.getByText(/Updated 1 layer/).first().waitFor();
    assert.equal(source(comp.layer(1)).text,'g]kfn');
    await page.setViewportSize({width:240,height:460});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('Captions');
    await page.getByLabel('Caption text output').selectOption('preeti');
    await page.getByLabel('Supplied script').fill('namaste');
    await click('Prepare script for manual timing');
    assert.equal(await page.getByLabel('Caption 1 text').inputValue(),'नमस्ते');
    assert.deepEqual(errors,[]);
    console.log('PASS Nepali Type, selection, caption draft and narrow layout');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
