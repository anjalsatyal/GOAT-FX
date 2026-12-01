// Browser interaction tests with mocked AE; no native-render or font-accuracy claim.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDIT_SUITE_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
  const env=makeEnvironment(),root=env.project.activeItem;root.duration=30;env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),env.context);
  const page=await browser.newPage({viewport:{width:480,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__host',script=>vm.runInContext(script,env.context));await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(script,callback)=>window.__host(script).then(callback)};});
  await page.goto(pathToFileURL(path.resolve('dist/cep/EditSuite/index.html')).href);await page.getByRole('button',{name:'Presets',exact:true}).click();
  await page.getByRole('button',{name:'Documentary',exact:true}).click();assert.equal(await page.locator('[data-doc-tool]').count(),5);
  async function field(key,value){await page.locator('[data-doc-key="'+key+'"]').fill(value);}
  async function select(key,value){await page.locator('[data-doc-key="'+key+'"]').selectOption(value);}
  async function create(){await page.getByRole('button',{name:'Create new layout',exact:true}).click();await page.waitForFunction(()=>document.getElementById('doc-status').textContent.startsWith('Created'));}
  await field('end','1234567.895');await field('countDuration','2');await page.getByText('Advanced options',{exact:true}).click();await page.getByText('Number formatting',{exact:true}).click();await field('decimals','2');await select('grouping','indian');await field('prefix','Rs. ');await field('suffix',' units');await select('style','panel');
  assert.equal(await page.locator('.doc-number').textContent(),'Rs. 12,34,567.90 units');await page.locator('.doc-preview').screenshot({path:'/tmp/edit-suite-doc-preview-counter.png'});const before=env.begins;
  await page.getByRole('button',{name:'Play sketch',exact:true}).click();await page.getByRole('button',{name:'Pause sketch',exact:true}).click();assert.equal(env.begins,before,'Sketch changed the AE project');
  const playback=await page.evaluate(async()=>{
   const layout=document.querySelector('.doc-layout'),number=document.querySelector('.doc-number'),validate=EditSuiteDocData.validate;let validations=0,reads=0;const descriptors={};
   EditSuiteDocData.validate=function(...args){validations++;return validate.apply(this,args);};
   for(const key of ['clientWidth','clientHeight','scrollWidth','scrollHeight']){const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,key);descriptors[key]=descriptor;Object.defineProperty(Element.prototype,key,{configurable:true,get:function(){if(this.closest('#doc-sketch'))reads++;return descriptor.get.call(this);}});}
   Array.from(document.querySelectorAll('.doc-preview button')).find(b=>b.textContent==='Play sketch').click();await new Promise(r=>setTimeout(r,260));
   Array.from(document.querySelectorAll('.doc-preview button')).find(b=>b.textContent==='Pause sketch').click();
   for(const key of Object.keys(descriptors))Object.defineProperty(Element.prototype,key,descriptors[key]);EditSuiteDocData.validate=validate;
   return {sameLayout:layout===document.querySelector('.doc-layout'),sameNumber:number===document.querySelector('.doc-number'),validations,reads};
  });
  assert(playback.sameLayout&&playback.sameNumber,'Playback must retain its preview nodes');assert.equal(playback.validations,0,'Do not validate/rebuild the layout on each frame');assert.equal(playback.reads,0,'No forced fit/layout reads during steady playback');

  await create();assert.equal(root.numLayers,1);assert.equal(env.items.length,2);assert.equal(await page.getByRole('button',{name:'Create new layout',exact:true}).isEnabled(),false);
  const first=root.layer(1),old=first.source;await field('label','People reached in Nepal');await page.getByRole('button',{name:'Update selected',exact:true}).click();await page.waitForFunction(()=>document.getElementById('doc-status').textContent.startsWith('Updated'));assert.equal(root.numLayers,1);assert.equal(env.items.length,2);assert.notEqual(first.source,old);
  await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);await page.screenshot({path:'/tmp/edit-suite-documentary-statistic.png'});
  await page.getByRole('button',{name:'Highlight evidence',exact:true}).click();await field('text','First evidence.\nSecond evidence matters.');await field('phrase','evidence');await field('occurrence','2');await select('highlight','box');assert.equal(await page.locator('.doc-mark').count(),1);await create();assert.equal(root.numLayers,2);
  await page.getByRole('button',{name:'Show a quote',exact:true}).click();await field('quote','A clear explanation begins with credible evidence.');await field('speaker','Anjal Shrestha');await field('role','Research / documentary editing');await field('source','October 2026 · Interview notes');await select('placement','center');await select('style','panel');await page.getByText('Advanced options',{exact:true}).click();await field('emphasis','credible evidence');await select('motion','peek');await page.locator('.doc-preview').screenshot({path:'/tmp/edit-suite-doc-preview-quote.png'});await create();assert.equal(root.numLayers,3);assert(root.layer(1).source.layer('Quote').property('ADBE Mask Parade').numProperties);
  await page.getByRole('button',{name:'Introduce a person',exact:true}).click();await field('name','Anjal Shrestha');await field('role','Researcher\nDocumentary editor');await field('location','Kathmandu');await select('placement','right');await select('style','accent');await create();assert.equal(root.numLayers,4);await page.locator('#scroll-area').evaluate(el=>el.scrollTop=0);await page.screenshot({path:'/tmp/edit-suite-documentary-lower-third.png'});
  await page.getByRole('button',{name:'Show a date',exact:true}).click();await field('date','1990');await field('event','First milestone');await page.getByText('Optional date-to-date transition',{exact:true}).click();await field('nextDate','2026');await field('nextEvent','A new chapter');await create();assert.equal(root.numLayers,5);assert(root.layer(1).source.layer('Next date'));
  for(const size of [{width:240,height:420},{width:800,height:1000}]){await page.setViewportSize(size);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Documentary layout overflow');}
  for(const l of root._layers)l.selected=l===first;
  await page.getByRole('button',{name:'Load selected setup',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-doc-key="end"]').value==='1234567.895');assert.equal(await page.locator('[data-doc-key="label"]').inputValue(),'People reached in Nepal');
  await page.locator('#global-search').fill('lower third');await page.getByRole('button',{name:'Documentary · Name / role lower third',exact:true}).click();assert.equal(await page.locator('[data-doc-tool="lowerThird"]').getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Captions',exact:true}).click();assert(await page.getByRole('button',{name:'Prepare script for manual timing',exact:true}).isVisible());
  assert.equal(env.begins,env.ends);assert.deepEqual(errors,[]);console.log('PASS: five documentary tasks, exact-number sketch, no preview mutation, create/update, phrase occurrence, quote peek, lower third, date transition, load, search, captions and narrow layout. AE is mocked.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
