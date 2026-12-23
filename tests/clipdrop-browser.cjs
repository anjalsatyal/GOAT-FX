// Visual and interaction verification of the CEP interface; AE itself is mocked.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const e=makeEnvironment();e.project.file={fsName:'/project/test.aep',parent:{fsName:'/project'}};e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),e.context);
  const face={postScriptName:'DevanagariMT',fullName:'Devanagari MT'};
  e.context.app.fonts={allFonts:[[face]],getFontsByPostScriptName:name=>name===face.postScriptName?[face]:[]};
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
  const ac=page.locator('.auto-captions');
  await ac.getByText('Auto Captions',{exact:true}).click();
  const input=ac.locator('textarea');
  await page.evaluate(compId=>{
    const original=window.GoatFXBridge.call;
    window.GoatFXBridge.call=(command,...args)=>command==='alignContext'?Promise.resolve({ok:true,value:{compId,project:'/project/test.aep',offset:0,duration:10}}):original(command,...args);
    window.CSInterface.prototype.getSystemPath=()=>'/extension';
    window.cep_node={require:()=>({start:(_,text,progress)=>{
      progress({percent:45,stage:'Loading'});
      let stop;
      const done=new Promise((resolve,reject)=>{
        stop=()=>reject(Error('Alignment canceled.'));
        window.finishAlign=()=>resolve({rows:text.split(' ').map((word,i)=>({word,start:i,end:i+1,confidence:i?.4:.98})),seconds:9,peakMiB:3120,swapBefore:150,swapAfter:890});
      });
      return {done,cancel:stop};
    }})};
  },e.project.activeItem.id);
  const align=ac.getByRole('button',{name:'Align Words'});
  await input.fill('नमस्ते hello');
  await align.click();
  await ac.getByText('Loading · 45%').waitFor({timeout:3000});
  await ac.getByRole('button',{name:'Cancel',exact:true}).click();
  await ac.getByText('Alignment canceled.').waitFor({timeout:3000});
  assert.equal(await input.inputValue(),'नमस्ते hello');
  await align.click();
  await page.evaluate(()=>window.finishAlign());
  await ac.getByText(/High swap growth/).waitFor({timeout:3000});
  assert.equal(await input.inputValue(),'0.000 | 1.000 | नमस्ते\n1.000 | 2.000 | hello');
  await ac.getByText('Review words · 1').click();
  await ac.getByText('2 · hello · 40%').click();
  assert.equal(await input.evaluate(el=>el.selectionStart), '0.000 | 1.000 | नमस्ते\n'.length);
  const broken='0.000 | 1.000 | नमस्ते\n1.000 | 1.000 | hello';
  await input.fill(broken);
  await ac.getByText('Auto Fix',{exact:true}).click({timeout:3000});
  assert.equal(await input.inputValue(),broken.replace('1.000 | hello','1.250 | hello'));
  await ac.getByText('Undo Auto Fix').click();
  assert.equal(await input.inputValue(),broken);
  await ac.getByText('Restore transcript').click();
  assert.equal(await input.inputValue(),'नमस्ते hello');
  await ac.getByRole('button',{name:'Create captions'}).click();
  await ac.getByText('Loading · 45%').waitFor({timeout:3000});
  await page.evaluate(()=>window.finishAlign());
  await ac.getByText('Created 1 caption',{exact:true}).waitFor({timeout:3000});
  assert.equal(await ac.locator('progress').evaluate(el=>el.value),100);
  assert.equal(e.project.activeItem.numLayers,1);
  e.project.activeItem.layer(1).remove();
  await ac.getByText('Restore transcript').click();
  await input.fill('bad | row');
  assert(await input.evaluate(el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'v',metaKey:true,bubbles:true,cancelable:true}))));
  await ac.getByRole('button',{name:'Create captions'}).click();
  await ac.getByText('Enter a valid transcript.').waitFor({timeout:3000});
  assert.equal(e.project.activeItem.numLayers,0);
  await ac.locator('input[type=file]').setInputFiles({name:'timed.vtt',mimeType:'text/vtt',buffer:Buffer.from('WEBVTT\n\n00:00.000 --> 00:03.000\nनमस्ते hello world\n\ninvalid')});
  await page.waitForFunction(()=>document.querySelector('.auto-captions textarea').value.startsWith('WEBVTT'));
  await ac.locator('select[data-key=font]').selectOption('DevanagariMT');
  await ac.locator('select[data-key=origin]').selectOption('Playhead');
  await ac.locator('select[data-key=maxLines]').selectOption('1');
  await ac.locator('select[data-key=wordsPerLine]').selectOption('1');
  await ac.getByRole('button',{name:'Create captions'}).click();
  await ac.getByText('Created 3 captions').waitFor({timeout:3000});
  await ac.getByText('Skipped · 1').click();
  await ac.getByText(/Line 6/).waitFor({timeout:3000});
  assert.equal(e.project.activeItem.numLayers,3);
  await ac.locator('select[data-key=wordsPerLine]').selectOption('3');
  await ac.locator('input[type=number]').fill('91');
  await ac.getByRole('button',{name:'Update captions'}).click();
  await ac.getByText('Updated 1 caption').waitFor({timeout:3000});
  assert.equal(e.project.activeItem.numLayers,1);
  assert.equal(e.project.activeItem.layer(1).inPoint,1);
  assert.equal(e.project.activeItem.layer(1).property('ADBE Text Properties').property('ADBE Text Document').value.fontSize,91);
  for(const width of [240,320,420,800]){
    await page.setViewportSize({width,height:820});
    assert(await ac.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Auto Captions overflow at '+width);
    if(width===420)await ac.screenshot({path:'/private/tmp/goat-auto-captions.png'});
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
