const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),vm=require('node:vm');
const {host}=require('./motion-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const e=host(),c=e.project.activeItem,a=c.layers.addText('Source');a.name='Source';c.time=3;
 const page=await browser.newPage({viewport:{width:480,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.exposeFunction('__host',s=>vm.runInContext(s,e.context));await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
 await page.evaluate(()=>{
  window.logoFrames=[];
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   if(image instanceof HTMLImageElement&&image.src.endsWith('/assets/goat-fx-logo-v1.png'))window.usedGoatLogo=true;
   return draw.call(this,image,...args);
  };
  const sample=GoatFXMotionData.sample;
  GoatFXMotionData.sample=function(preset,phase,options){
   if(preset.id==='motion-0-0')window.logoFrames.push({phase,duration:options.duration});
   return sample(preset,phase,options);
  };
 });
 await page.getByRole('button',{name:'Universal Motion',exact:true}).click();
 await page.evaluate(()=>GoatFXMotionStudio.refresh());
 assert(await page.locator('.ms-settings').isHidden());
 assert.equal(await page.locator('.ms-card .ms-favorite,.ms-card .ms-card-name').count(),0);
 await page.waitForFunction(()=>{
  const phases=logoFrames.map(frame=>frame.phase),entered=phases.indexOf(1),exited=phases.indexOf(0,entered+1);
  return window.usedGoatLogo&&entered>=0&&exited>entered&&phases.slice(exited+1).some(phase=>phase>.15);
 });

 const searchToggle=page.getByRole('button',{name:'Search studio presets',exact:true}),search=page.locator('#ms-search');
 assert.equal(await page.locator('.ms-selection').count(),0);
 assert(await search.isHidden());assert.equal(await searchToggle.getAttribute('aria-expanded'),'false');
 assert.equal(await page.locator('#navigation button').count(),10);
 assert.equal(await page.locator('#navigation').getByRole('button',{name:'ClipDrop',exact:true}).count(),1);
 assert.equal(await page.locator('#navigation').getByRole('button',{name:'Transition Studio',exact:true}).count(),0);assert.equal(await page.locator('.ms-card').count(),8);
 await page.getByRole('button',{name:'Preview Slide From Top',exact:true}).click();assert.equal(await page.locator('.ms-settings h3').textContent(),'Slide From Top');
 assert.equal(await page.locator('.ms-settings .ms-favorite').count(),1);
 assert.equal(await page.locator('.ms-card .ms-favorite').count(),0);
 await page.getByLabel('Duration (seconds)').fill('0.2');
 await page.waitForFunction(()=>{
  const phases=logoFrames.filter(frame=>frame.duration===.2).map(frame=>frame.phase);
  const entered=phases.indexOf(1),exited=phases.indexOf(0,entered+1);
  return entered>=0&&exited>entered&&phases.slice(exited+1).some(phase=>phase>.15);
 });
 await page.getByLabel('Duration (seconds)').fill('0.7');
 const before=e.begins;await page.getByRole('button',{name:'Preview',exact:true}).click();await page.getByRole('button',{name:'Pause',exact:true}).click();assert.equal(e.begins,before);
 await page.getByLabel('Studio preview timeline').fill('80');await page.locator('.ms-settings').screenshot({path:'/tmp/goat-fx-universal-studio.png'});
 await page.getByRole('button',{name:'Apply Motion',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ms-status').textContent.includes('Applied Slide From Top'));assert(a.property('ADBE Transform Group').property('ADBE Position').numKeys>0);assert.equal(c.numLayers,1);
 await page.getByRole('button',{name:'Favorite Slide From Top',exact:true}).click();await page.getByLabel('Studio collection').selectOption('favorites');assert.equal(await page.locator('.ms-card').count(),1);await page.getByLabel('Studio collection').selectOption('recent');assert.equal(await page.locator('.ms-card').count(),1);
 await page.getByLabel('Studio collection').selectOption('all');await page.getByLabel('Studio category').selectOption('Swing');assert.equal(await page.locator('.ms-card').count(),8);await page.getByRole('button',{name:'Preview Pendulum',exact:true}).click();await page.getByLabel('Loop motion',{exact:true}).check();assert(await page.getByLabel('Loop cycles',{exact:true}).isVisible());
 await page.getByLabel('Animation mode').selectOption('exit');assert.equal(await page.getByLabel('Loop motion',{exact:true}).count(),0);
 await searchToggle.press('Enter');assert.equal(await searchToggle.getAttribute('aria-expanded'),'true');
 assert(await search.evaluate(n=>n===document.activeElement));
 await search.fill('pop');assert(await page.locator('.ms-card').count()<=8);assert(await page.getByRole('button',{name:'Next',exact:true}).isVisible());await page.getByRole('button',{name:'Next',exact:true}).click();assert(await page.locator('.ms-card').count()<=8);
 await search.fill('no match at all');assert.equal(await page.locator('.ms-card').count(),0);
 await search.press('Escape');assert(await search.isHidden());assert(await searchToggle.evaluate(n=>n===document.activeElement));
 assert.equal(await searchToggle.getAttribute('aria-expanded'),'false');assert.equal(await page.locator('.ms-card').count(),8);

 await page.locator('.ms-transitions').click();assert.equal(await page.locator('.transition-card').count(),16);
 await page.locator('#navigation').getByRole('button',{name:'Universal Motion',exact:true}).click();
 for(const width of [240,480,900]){await page.setViewportSize({width,height:850});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await page.locator('.ms-card').count()<=8);const spill=await page.locator('.motion-studio').evaluate(n=>n.scrollWidth>n.clientWidth+1);assert.equal(spill,false,'studio overflow at '+width);
  const shape=await searchToggle.evaluate(n=>{const r=n.getBoundingClientRect(),heading=n.parentElement.getBoundingClientRect();return {width:r.width,height:r.height,offset:Math.abs(heading.right-r.right),radius:getComputedStyle(n).borderTopRightRadius};});
  assert(Math.abs(shape.width-shape.height)<0.01);assert(shape.offset<1);assert.equal(shape.radius,'50%');
  await searchToggle.click();assert(await search.isVisible());assert(await search.evaluate(n=>{const r=n.getBoundingClientRect(),b=n.parentElement.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;}));
  await search.press('Escape');assert(await search.isHidden());
 }
 await searchToggle.click();await search.fill('no match at all');
 await page.getByRole('button',{name:'Quick Actions',exact:true}).click();assert(await page.getByRole('button',{name:'Organize Project',exact:true}).isVisible());await page.getByRole('button',{name:'Universal Motion',exact:true}).click();assert.equal(await page.getByRole('searchbox',{name:'Search studio presets'}).inputValue(),'no match at all');await page.getByRole('searchbox',{name:'Search studio presets'}).fill('');await page.getByLabel('Studio collection').selectOption('favorites');assert.equal(await page.locator('.ms-card').count(),1);assert.deepEqual(errors,[]);console.log('PASS: studio browsing, settings, native apply, favorites/recent, selection switching, 240/480/900px layouts; AE mocked.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
