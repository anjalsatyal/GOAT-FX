// Gallery resizing must preserve cards, preferences, and the AE project.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:1100,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__host',s=>vm.runInContext(s,env.context));
  await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
  const nav=page.locator('#navigation');await nav.getByRole('button',{name:'Presets',exact:true}).click();
  const slider=page.getByRole('slider',{name:'Preview size',exact:true});
  assert.equal(await page.locator('footer').getByRole('slider',{name:'Preview size'}).count(),1,'Size control belongs in the footer');
  assert(await page.locator('#status').isHidden(),'Idle Ready status is replaced by sizing');
  assert.equal(await slider.inputValue(),'100');
  const count=await page.locator('.preset-card').count();await page.evaluate(()=>{window.originalCard=document.querySelector('.preset-card');});
  for(const width of [1100,420,240]){
   await page.setViewportSize({width,height:850});
   await slider.fill('70');const small=await page.locator('.preset-preview').first().boundingBox();
   const first=page.locator('.preset-card').first();
   assert(small.height>=120 && small.height>=(await first.boundingBox()).height-3);
   const cropped=await page.locator('.preset-library .preset-name').evaluateAll(names=>names.filter(name=>{
    const style=getComputedStyle(name);
    return parseFloat(style.borderTopLeftRadius)>0 || name.scrollHeight>name.clientHeight+1 ||
      name.scrollWidth>name.clientWidth+1;
   }).map(name=>name.textContent));
   assert.deepEqual(cropped,[],'All preset names fit at '+width);
   await first.locator('.preset-preview').click();
   assert(Math.abs((await first.boundingBox()).height-small.height-2)<0.1);
   // A previously hovered tile can still be fading out after resizing.
   await page.locator('.preset-card:not(.selected) .favorite:visible').first().waitFor({state:'hidden',timeout:2000});
   assert.equal(await page.locator('.preset-card .favorite:visible').count(),1);
   assert(await first.evaluate(card=>Array.from(card.querySelectorAll('.preset-edges button')).every(b=>b.scrollWidth<=b.clientWidth+1)));
   if(width===1100)await page.locator('.preset-grid').first().screenshot({path:'/private/tmp/goat-text-grid.png'});
   await page.keyboard.press('Escape');
   await slider.fill('150');const large=await page.locator('.preset-preview').first().boundingBox();
   assert(large.height>small.height+20,'Slider visibly resizes previews at '+width);
   assert.equal(await page.locator('.preset-card').count(),count);
   assert(await page.evaluate(()=>originalCard===document.querySelector('.preset-card')),'Resizing preserves existing cards');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow at '+width);
  }
  assert.equal(await page.locator('.preset-preview-size output').textContent(),'150%');
  await page.locator('#scroll-area').evaluate(n=>n.scrollTop=n.scrollHeight);assert(await slider.isVisible(),'Slider stays visible while scrolling');
  await nav.getByRole('button',{name:'Quick Actions',exact:true}).click();assert(await slider.isHidden(),'Gallery control is hidden outside Presets');assert(await page.locator('#status').isVisible());await nav.getByRole('button',{name:'Presets',exact:true}).click();assert.equal(await slider.inputValue(),'150');
  await page.reload();await nav.getByRole('button',{name:'Presets',exact:true}).click();assert.equal(await slider.inputValue(),'150','Preference survives reload');
  await page.getByRole('searchbox',{name:'Search presets',exact:true}).fill('Word Focus');assert.equal(await slider.inputValue(),'150');assert(await page.locator('.preset-card').count()>0);
  for(const [tab,preview] of [['Transitions','.transition-card .preset-preview'],['Font Pairings','.font-pairing-preview']]){
   await page.getByRole('button',{name:tab,exact:true}).click();assert(await slider.isVisible());assert.equal(await slider.inputValue(),'150');
   for(const width of [1100,420,240]){
    await page.setViewportSize({width,height:850});await slider.fill('70');const small=await page.locator(preview).first().boundingBox();
    await slider.fill('150');const large=await page.locator(preview).first().boundingBox();assert(large.height>small.height+15,tab+' resizes at '+width);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab+' does not overflow');
   }
  }
  await page.getByRole('button',{name:'Text animations',exact:true}).click();assert(await slider.isVisible());assert.equal(await slider.count(),1);
  await page.waitForFunction(()=>GoatFXMotion.stats().running===0&&GoatFXMotion.stats().exits===0);
  for(const width of [240,420,1100]){
   await page.setViewportSize({width,height:850});
   const motion=await page.evaluate(async()=>{
    document.getElementById('scroll-area').scrollTop=0;
    const group=document.querySelector('.preset-sections'),header=document.querySelector('.preset-heading'),slider=document.querySelector('#preset-size-footer input');
    const highlight=group.querySelector('.segment-selection'),fonts=group.querySelector('[data-section=fonts]');
    highlight.getAnimations().forEach(animation=>animation.finish());
    const origin=highlight.getBoundingClientRect().left,destination=fonts.getBoundingClientRect().left;
    const top=group.getBoundingClientRect().top;
    fonts.focus({preventScroll:true});fonts.click();await Promise.resolve();
    const first=highlight.getAnimations()[0];first.pause();
    const duration=first.effect.getTiming().duration;
    first.currentTime=0;
    const start=highlight.getBoundingClientRect().left;
    const travel=[.25,.50,.75].map(fraction=>{
     first.currentTime=duration*fraction;
     return (highlight.getBoundingClientRect().left-origin)/(destination-origin);
    });
    first.currentTime=duration;
    const end=highlight.getBoundingClientRect().left;
    first.currentTime=duration/2;
    const x=highlight.getBoundingClientRect().left;
    group.querySelector('[data-section=transitions]').click();await Promise.resolve();
    const shift=Math.abs(highlight.getBoundingClientRect().left-x);
    const body=document.querySelector('.preset-collection'),animation=body.getAnimations()[0],frames=animation.effect.getKeyframes();
    const state={
     sameShell:group===document.querySelector('.preset-sections')&&header===document.querySelector('.preset-heading')&&slider===document.querySelector('#preset-size-footer input'),
     shift,topShift:Math.abs(group.getBoundingClientRect().top-top),focused:document.activeElement===fonts,
     snapshots:document.querySelectorAll('.motion-departure').length, nested:body.querySelectorAll('[data-motion-enter]').length,
     duration:animation.effect.getTiming().duration,offset:frames[0].transform,
     travel,startsAtSource:Math.abs(start-origin)<1,endsAtTarget:Math.abs(end-destination)<1
    };
    group.querySelector('[data-section=text]').click();await Promise.resolve();
    return state;
   });
   assert(motion.sameShell&&motion.focused,'Tab switches retain the header, selector, footer, and focus');
   assert(motion.shift<1&&motion.topShift<1,'The indicator retargets from its current position and the strip stays anchored at '+width+'px: '+JSON.stringify(motion));
   assert(motion.startsAtSource&&motion.endsAtTarget,'The same indicator travels all the way across the strip');
   assert(motion.travel[0]>.05&&motion.travel[0]<.30);
   assert(motion.travel[1]>.40&&motion.travel[1]<.60);
   assert(motion.travel[2]>.70&&motion.travel[2]<.95);
   assert.equal(motion.snapshots,0);assert.equal(motion.nested,0);
   assert.equal(motion.duration,260);assert.match(motion.offset,/5px/);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:'Font Pairings',exact:true}).click();
  assert.equal(await page.locator('.preset-collection').evaluate(n=>n.getAnimations().length),0);
  assert.equal(await page.locator('.segment-selection').evaluate(n=>n.getAnimations().length),0);
  assert.equal(env.begins,0,'Changing display size must not mutate AE');assert.deepEqual(errors,[]);
  console.log('PASS: all three preset collections resize and switch smoothly at 240/420/1100px, with continuous selection, stable controls, and Reduce Motion.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
