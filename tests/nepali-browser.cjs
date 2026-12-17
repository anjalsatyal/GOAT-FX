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
    await click('Type Nepali');
    await page.getByRole('heading',{name:'Type Nepali',exact:true}).waitFor();
    assert.equal(await page.locator('#navigation [aria-current=page]').getAttribute('data-tile-id'),'Nepali Type');
    await page.getByLabel('Search all tools').fill('type nepali');
    await click('Tool · Type Nepali');
    await page.getByLabel('Roman Nepali or Devanagari').fill('ma timilai maya garchu');
    const preview=page.getByLabel('Edit Nepali spelling');
    assert.equal(await preview.inputValue(),'म तिमीलाई माया गर्छु');
    await page.getByLabel('ma',{exact:true}).selectOption('मा');
    assert.equal(await preview.inputValue(),'मा तिमीलाई माया गर्छु');
    // Keep the host busy while copying twice without yielding to a callback.
    await page.evaluate(()=>{
      window.pasteboard='previous link';
      window.cep_node={require(name){
        if(name==='process')return {platform:'darwin'};
        if(name==='child_process')return {execFileSync(path,options){
          if(path==='/usr/bin/pbpaste')return window.pasteboard;
          if(path!=='/usr/bin/pbcopy')throw Error('Unexpected program');
          window.encoding=options.encoding;
          if(!window.failCopy)window.pasteboard=options.input;
        }};
      }};
      const call=GoatFXBridge.call;
      GoatFXBridge.call=(cmd,args)=>cmd==='nepaliRead'?new Promise(resolve=>{
        window.releaseRead=()=>{GoatFXBridge.call=call;resolve({ok:true,value:{rows:[]}});};
      }):call(cmd,args);
    });
    await click('Load selected text');
    assert.deepEqual(await page.evaluate(()=>{
      const input=document.querySelector('.nepali-type textarea');
      const copy=Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Copy Preeti');
      return ['mero naam','anjal','namaste'].map(word=>{
        input.value=word;
        input.dispatchEvent(new Event('input'));
        copy.click();
        return window.pasteboard;
      });
    }),['d]/f] gfd','cGhn','gd:t]']);
    await page.evaluate(()=>window.releaseRead());
    const raw=page.getByLabel('Preeti clipboard text');
    await page.getByLabel('Roman Nepali or Devanagari').fill('anjal');
    assert.equal(await raw.inputValue(),'cGhn');
    await click('Copy Preeti');
    assert.equal(await page.evaluate(()=>window.pasteboard),'cGhn');
    await page.getByText('Copied the entire Preeti output.',{exact:true}).waitFor();
    const longText='नमस्ते रू गर्छु १२३।\n\n'.repeat(100)+'अन्जल  ';
    await preview.fill(longText);
    const full=await raw.inputValue();
    assert.ok(full.endsWith('cGhn  '));
    await raw.evaluate(el=>{el.focus();el.setSelectionRange(2,6);});
    await click('Copy Preeti');
    assert.equal(await page.evaluate(()=>window.pasteboard),full);
    // Simulate a short native write and a browser retaining a partial selection.
    await page.evaluate(()=>{
      window.failCopy=true;
      window.pasteboard=window.pasteboard.slice(0,40);
      window.originalCommand=document.execCommand;
      document.execCommand=command=>{
        document.activeElement.setSelectionRange(1,3);
        const clipboardData=new DataTransfer();
        const event=new ClipboardEvent(command,{clipboardData,bubbles:true,cancelable:true});
        document.activeElement.dispatchEvent(event);
        if(event.defaultPrevented)window.pasteboard=clipboardData.getData('text/plain');
        return true;
      };
    });
    await click('Copy Preeti');
    assert.equal(await page.evaluate(()=>window.pasteboard),full);
    await page.evaluate(()=>{window.failCopy=false;document.execCommand=window.originalCommand;});
    await preview.fill('नमस्ते\nरू गर्छु');
    await click('Copy Preeti');
    assert.equal(await page.evaluate(()=>window.pasteboard),"gd:t]\n¿ u5'{");
    assert.equal(await page.evaluate(()=>window.encoding),'utf8');
    const mode=page.getByLabel('Output for text and selected layers');
    assert.deepEqual(await mode.locator('option').allTextContents(),['Preeti','Unicode']);
    const hasGaness=await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('24px "Goat Ganess"');});
    const face=page.locator('.nepali-editors .ganess-preview').last();
    if(hasGaness) assert.equal(await face.textContent(),"gd:t]\n¿ u5'{");
    await mode.selectOption('unicode');
    if(hasGaness) assert.equal(await face.textContent(),"gd:t]\n¿ u5'{");
    await click('Copy Unicode');
    assert.equal(await page.evaluate(()=>window.pasteboard),'नमस्ते\nरू गर्छु');
    await mode.selectOption('preeti');
    await preview.fill('नमस्ते');
    await page.evaluate(()=>{window.failCopy=true;document.execCommand=()=>true;});
    await click('Copy Preeti');
    await page.getByText(/Automatic copy failed/).first().waitFor();
    assert.equal(await raw.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),'gd:t]');
    await click('Create text layer');
    await page.getByText('Created a text layer in Ganess.',{exact:true}).first().waitFor();
    const source=l=>l.property('ADBE Text Properties').property('ADBE Text Document').value;
    assert.equal(source(comp.layer(1)).text,'gd:t]');
    comp.layers.addText('nepal').id=51;
    await click('Load selected text');
    await click('Apply to selected layers');
    await page.getByText(/Updated 1 layer/).first().waitFor();
    assert.equal(source(comp.layer(1)).text,'g]kfn');
    const roman=page.getByLabel('Roman Nepali or Devanagari');
    const waitInput=value=>page.waitForFunction(v=>document.querySelector('.roman-text').value===v,value);
    const first=comp.layer(1), second=comp.layer(2);
    second.selected=false;
    second.id=52;
    await waitInput('नेपाल');
    assert.equal(source(first).text,'g]kfn');
    await roman.fill('namaste');
    await page.getByText('Live · Text',{exact:true}).waitFor();
    async function waitText(layer,value) {
      for(let i=0;i<60 && source(layer).text!==value;i++) await page.waitForTimeout(40);
      assert.equal(source(layer).text,value);
    }
    await waitText(first,'gd:t]');
    await mode.selectOption('unicode');
    await waitText(first,'नमस्ते');
    await preview.fill('मेरो\nनाम');
    await waitText(first,'मेरो\rनाम');
    await roman.fill('');
    await waitText(first,'');
    await roman.fill('nepal');
    first.selected=false;
    second.selected=true;
    await waitInput('नमस्ते');
    assert.equal(source(first).text,'');
    assert.equal(source(second).text,'gd:t]');
    second.selected=false;
    await waitInput('anjal');
    assert.equal(await preview.inputValue(),'नमस्ते');
    await page.setViewportSize({width:240,height:460});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('Captions');
    await page.getByLabel('Caption text output').selectOption('preeti');
    await page.getByLabel('Supplied script').fill('namaste');
    await click('Prepare script for manual timing');
    assert.equal(await page.getByLabel('Caption 1 text').inputValue(),'नमस्ते');
    if(hasGaness) assert.equal(await page.locator('.caption-cue .ganess-run').textContent(),'gd:t]');
    assert.deepEqual(errors,[]);
    console.log('PASS Type Nepali, selection, caption draft and narrow layout');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
