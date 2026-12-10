// Full CEP motion coverage. The AE bridge executes against a mock project only.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{host}=require('./motion-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const env=host(),comp=env.project.activeItem;comp.layers.addText('A');comp.layers.addText('B');
 const page=await browser.newPage({viewport:{width:1000,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__host',s=>vm.runInContext(s,env.context));
 await page.addInitScript(()=>{
  window.__motion=[];const animate=Element.prototype.animate;
  Element.prototype.animate=function(frames,options){window.__motion.push({id:this.id,cls:this.className,parent:this.parentElement&&this.parentElement.className,tag:this.tagName,frames,options,at:performance.now()});return animate.call(this,frames,options);};
  window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};
 });
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);await page.waitForFunction(()=>document.querySelectorAll('#navigation button').length===9);
 assert.equal(await page.locator('html').evaluate(n=>n.classList.contains('motion-boot')),false);
 const initial=await page.evaluate(()=>__motion.filter(e=>e.cls==='sidebar'||e.tag==='FOOTER'));
 assert.equal(initial.length,2);assert(initial.every(e=>e.frames[0].opacity==='0'&&e.frames[0].transform.includes('16px')&&e.options.duration===560));
 const nav=page.locator('#navigation'),routes=['Comps','Animate','Presets','Documentary','Captions','Video Downloader','Universal Motion','Transition Studio','Quick Actions'];
 for(const name of routes){
  await page.evaluate(()=>__motion=[]);await nav.getByRole('button',{name,exact:true}).click();
  await page.waitForFunction(()=>__motion.some(e=>e.options.kind===undefined&&e.options.duration===560&&e.frames[0].opacity!==undefined));
  assert.equal(await page.locator('.workspace-view').count(),1,name+' has only one live workspace');
  assert(await page.locator('.motion-departure').count()<=4);
  assert(await page.locator('.motion-departure').evaluateAll(nodes=>nodes.every(n=>n.getAttribute('aria-hidden')==='true'&&n.tabIndex===-1&&getComputedStyle(n).pointerEvents==='none'&&n.shadowRoot===null)));
  const conflicts=await page.locator('.workspace-view').evaluate(root=>Array.from(root.querySelectorAll('[data-motion-enter]')).filter(n=>{for(let p=n.parentElement;p&&p!==root.parentElement;p=p.parentElement)if(p.hasAttribute('data-motion-enter'))return true;return false;}).length);
  assert.equal(conflicts,0,name+' must not stack parent and child fades');
 }
 const stagger=await page.evaluate(()=>__motion.filter(e=>e.parent==='shortcut-grid'&&e.options.duration===560).map(e=>e.options.delay));assert(stagger.includes(0)&&stagger.some(n=>n>0)&&Math.max(...stagger)<=180);
 await page.waitForTimeout(800);
 const quickClose=await page.evaluate(async()=>{
  const button=Array.from(document.querySelectorAll('.shortcut-grid button')).find(n=>n.textContent.includes('Zoom Loop'));
  button.click();const panel=document.querySelector('[data-key=zoomFrom]').closest('section');
  const animationFor=node=>node.getAnimations().find(a=>a.effect.getKeyframes().some(f=>f.height));
  const seek=(node,time)=>{const a=animationFor(node);a.pause();a.currentTime=time;return node.getBoundingClientRect().height;};
  animationFor(panel).finish();await Promise.resolve();
  const full=panel.getBoundingClientRect().height;
  button.click();const mid=seek(panel,130), inaccessible=panel.getAttribute('aria-hidden');
  button.click();const reopened=seek(panel,0);
  animationFor(panel).finish();await Promise.resolve();
  button.click();animationFor(panel).finish();await Promise.resolve();
  const hidden=panel.hidden;
  const summary=document.querySelector('.auto-save-settings summary'),details=summary.parentElement;
  summary.click();animationFor(details).finish();await Promise.resolve();
  const expanded=details.getBoundingClientRect().height;
  summary.click();const closing=seek(details,130);
  summary.click();const reversed=seek(details,0);
  animationFor(details).finish();await Promise.resolve();
  summary.click();animationFor(details).finish();await Promise.resolve();
  return {full,mid,inaccessible,reopened,hidden,expanded,closing,reversed,disclosureClosed:!details.open};
 });
 assert(quickClose.mid>0&&quickClose.mid<quickClose.full);
 assert.equal(quickClose.inaccessible,'true');
 assert(Math.abs(quickClose.mid-quickClose.reopened)<1&&quickClose.hidden);
 assert(quickClose.closing>0&&quickClose.closing<quickClose.expanded);
 assert(Math.abs(quickClose.reversed-quickClose.closing)<1&&quickClose.disclosureClosed);
 await nav.getByRole('button',{name:'Comps',exact:true}).click();await page.locator('[data-key=compName]').fill('Preserved across every scene');
 await nav.getByRole('button',{name:'Documentary',exact:true}).click();await page.getByRole('button',{name:'Show a quote',exact:true}).click();await page.getByText('Advanced options',{exact:true}).click();
 await page.waitForTimeout(750);assert(await page.locator('[data-doc-key=motion]').isVisible());
 await nav.getByRole('button',{name:'Comps',exact:true}).click();assert.equal(await page.locator('[data-key=compName]').inputValue(),'Preserved across every scene');await page.waitForTimeout(750);
 const continuity=await page.evaluate(()=>{
  const highlight=document.querySelector('.nav-selection'),group=highlight.parentElement;GoatFXMotion.selection(highlight,{x:60,y:70,w:150,h:40});const animation=highlight.getAnimations()[0];animation.pause();animation.currentTime=100;const before=highlight.getBoundingClientRect();GoatFXMotion.selection(highlight,{x:6,y:10,w:180,h:40});const after=highlight.getBoundingClientRect();const properties=highlight.getAnimations().flatMap(a=>a.effect.getKeyframes()).flatMap(Object.keys);const selected=group.querySelector('[aria-current=page]');GoatFXMotion.selection(highlight,{x:selected.offsetLeft,y:selected.offsetTop,w:selected.offsetWidth,h:selected.offsetHeight},true);return {delta:Math.max(Math.abs(before.x-after.x),Math.abs(before.y-after.y),Math.abs(before.width-after.width)),properties};
 });assert(continuity.delta<.5);assert(!continuity.properties.includes('width')&&!continuity.properties.includes('height'));
 const navReads=await page.evaluate(async()=>{const original=Element.prototype.getBoundingClientRect;let reads=0;Element.prototype.getBoundingClientRect=function(){if(this.closest('#navigation'))reads++;return original.call(this);};for(let i=0;i<20;i++)document.getElementById('status').textContent='Progress '+i;await new Promise(r=>setTimeout(r,0));Element.prototype.getBoundingClientRect=original;return reads;});assert.equal(navReads,0,'Status updates must not scan navigation geometry');
 const format=page.locator('[data-key=compFormat]');await format.hover();await page.getByRole('tooltip').waitFor();assert.equal(await page.getByRole('tooltip').textContent(),'Format');assert.match(await format.getAttribute('aria-describedby'),/goat-fx-motion-tooltip/);
 await page.keyboard.press('Escape');assert.equal(await page.getByRole('tooltip').count(),0);assert.equal(await format.getAttribute('title'),'Format');
 await format.click();await page.getByRole('listbox').waitFor();await format.press('End');await format.press('Enter');assert.equal(await format.inputValue(),'youtube');assert.equal(await page.getByRole('listbox').count(),0);
 await format.click();await page.waitForTimeout(230);await format.press('Escape');assert.equal(await page.getByRole('listbox').count(),0);
 assert(await page.locator('.motion-departure[data-motion-kind=popup]').count()>0,'The dismissed dropdown still has an inert visual exit');
 await page.mouse.move(900,800);await format.hover();await page.getByRole('tooltip').waitFor();await page.mouse.move(900,800);assert.equal(await page.getByRole('tooltip').count(),0);
 // Search suggestions enter once, then stay anchored during consecutive typing.
 await page.locator('#global-search').fill('fade');await page.locator('#search-results button').first().waitFor();await page.waitForTimeout(250);await page.evaluate(()=>__motion=[]);
 await page.locator('#global-search').fill('fade o');assert.equal(await page.evaluate(()=>__motion.filter(e=>e.id==='search-results'&&e.options.duration===560).length),0);await page.keyboard.press('Escape');assert(await page.locator('#search-results').isHidden());await page.locator('#global-search').fill('');
 await nav.getByRole('button',{name:'Presets',exact:true}).click();await page.getByRole('button',{name:'Transitions',exact:true}).click();await page.getByRole('button',{name:'Preview Punch Zoom',exact:true}).click();assert(await page.locator('.transition-settings').isVisible());
 await page.getByRole('button',{name:'Font Pairings',exact:true}).click();await page.locator('.font-pairing-card').first().waitFor();assert.equal(await page.locator('.font-pairing-card').count(),15);
 await page.getByRole('button',{name:'Text animations',exact:true}).click();await page.getByText('Preview studio',{exact:true}).click();await page.getByRole('button',{name:'Play',exact:true}).click();const start=await page.locator('#progress').inputValue();await page.evaluate(()=>GoatFXMotion.enter(document.getElementById('preset-settings')));await page.waitForTimeout(220);assert(await page.evaluate(()=>GoatFXPreview.playing()));assert.notEqual(await page.locator('#progress').inputValue(),start,'UI feedback must not pause playback');
 await nav.getByRole('button',{name:'Captions',exact:true}).click();await page.getByLabel('Supplied script',{exact:true}).fill('First caption\nSecond caption');await page.getByRole('button',{name:'Prepare script for manual timing',exact:true}).click();await page.locator('.caption-cue').first().waitFor();assert.equal(await page.locator('.caption-cue').count(),2);await page.getByRole('button',{name:'Delete cue',exact:true}).last().click();assert.equal(await page.locator('.caption-cue').count(),1);
 // Resting state changes during an entrance must retarget without opacity jumps.
 const state=await page.evaluate(async()=>{const button=document.createElement('button');button.textContent='State fixture';button.disabled=true;document.body.appendChild(button);GoatFXMotion.enter(button);await new Promise(r=>setTimeout(r,90));const before=+getComputedStyle(button).opacity;button.disabled=false;await new Promise(r=>setTimeout(r,0));const after=+getComputedStyle(button).opacity;await new Promise(r=>setTimeout(r,300));const end=+getComputedStyle(button).opacity;button.remove();return {before,after,end};});assert(Math.abs(state.after-state.before)<.12);assert.equal(state.end,1);
 await nav.getByRole('button',{name:'Comps',exact:true}).click();await page.waitForTimeout(100);await page.screenshot({path:'/tmp/goat-fx-premium-motion-entrance.png'});await page.waitForTimeout(700);await format.click();await page.waitForTimeout(100);await page.screenshot({path:'/tmp/goat-fx-premium-motion-menu.png'});await format.press('Escape');
 // Mid-exit navigation and Reduce Motion must immediately settle every lifecycle.
 await page.evaluate(()=>{const names=['Presets','Animate','Documentary','Comps'];for(let i=0;i<20;i++)Array.from(document.querySelectorAll('#navigation button')).find(b=>b.textContent===names[i%names.length]).click();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(30);assert.deepEqual(await page.evaluate(()=>({running:GoatFXMotion.stats().running,exits:GoatFXMotion.stats().exits,pending:GoatFXMotion.stats().pending})),{running:0,exits:0,pending:0});
 await format.click();assert.equal(await page.getByRole('listbox').evaluate(n=>n.getAnimations().length),0);await format.press('Escape');
 for(const width of [240,480,1000]){await page.setViewportSize({width,height:700});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'/tmp/goat-fx-premium-motion-'+width+'.png',animations:'disabled'});}
 assert.equal(env.begins,0,'Motion/navigation must not mutate the AE project');assert.deepEqual(errors,[]);
 console.log('PASS: all nine routes, nested galleries/forms/cues, 560ms fade+16px entrances, bounded stagger, inert exits, tooltips, menus, live previews, search, state preservation, rapid switches, Reduce Motion and three layouts. AE mocked.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
