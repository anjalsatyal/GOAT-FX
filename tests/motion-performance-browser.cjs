const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{makeEnvironment}=require('./ae-mock.cjs');
(async()=>{const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const env=makeEnvironment();env.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),env.context);
 const page=await browser.newPage({viewport:{width:900,height:900},deviceScaleFactor:2});await page.exposeFunction('__host',s=>vm.runInContext(s,env.context));
 await page.addInitScript(()=>{window.__adobe_cep__={getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),evalScript:(s,cb)=>window.__host(s).then(cb)};});
 await page.goto(pathToFileURL(path.resolve('dist/cep/EditSuite/index.html')).href);await page.getByRole('button',{name:'Organize Project',exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);
 const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await page.evaluate(()=>{window.__paint=[];const draw=bcPaintPreview;window.bcPaintPreview=function(...args){const start=performance.now();draw(...args);window.__paint.push(performance.now()-start);};});
 const results=[];
 async function sample(name,action){if(action)await action();await page.waitForTimeout(450);results.push(await page.evaluate(async name=>{
  window.__paint=[];const tasks=[];const observer=new PerformanceObserver(list=>list.getEntries().forEach(e=>tasks.push(e.duration)));observer.observe({entryTypes:['longtask']});
  const frames=[];let previous=performance.now(),end=previous+1800;
  await new Promise(resolve=>{function frame(t){frames.push(t-previous);previous=t;if(t<end)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});observer.disconnect();
  const sorted=frames.slice(1).sort((a,b)=>a-b),paints=window.__paint.slice().sort((a,b)=>a-b),q=(a,p)=>a[Math.min(a.length-1,Math.floor(a.length*p))]||0;
  return {name,rafMedianMs:q(sorted,.5),rafP95Ms:q(sorted,.95),rafWorstMs:q(sorted,1),gapsOver50ms:sorted.filter(n=>n>50).length,longTasks:tasks.length,paintP95Ms:q(paints,.95),paints:paints.length};
 },name));}
 const nav=page.locator('#navigation');await sample('Comps idle',()=>nav.getByRole('button',{name:'Comps',exact:true}).click());
 await sample('Retina text gallery',()=>nav.getByRole('button',{name:'Presets',exact:true}).click());
 await sample('Gallery menu',()=>page.locator('.library-tools select').click());await page.keyboard.press('Escape');
 await sample('Rapid navigation',async()=>{await page.evaluate(()=>{let i=0;const names=['Comps','Presets','Animate','Quick Actions'];window.__switch=setInterval(()=>{const name=names[i++%names.length];Array.from(document.querySelectorAll('#navigation button')).find(b=>b.textContent===name).click();if(i>=14)clearInterval(window.__switch);},130);});});
 fs.writeFileSync('/tmp/edit-suite-motion-profile.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
