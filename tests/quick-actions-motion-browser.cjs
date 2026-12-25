const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const {makeEnvironment}=require('./ae-mock.cjs');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try {
    const ctx=makeEnvironment().context;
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
    for (const width of [1000,320]) {
      await page.setViewportSize({width,height:820});
      await click('Comps');
      await click('Quick Actions');
      // Layout coordinates stay constant even when Chromium snaps the SVG to a new pixel.
      const entrances=await page.evaluateHandle(()=>{
        const animations=document.getAnimations().filter(a=>a.effect.target.matches('.shortcut-grid>[data-motion-enter]'));
        if (!animations.length) throw Error('Missing shortcut entrance');
        for (const animation of animations) {
          animation.pause();
          animation.currentTime=animation.effect.getComputedTiming().endTime-1;
        }
        return animations;
      });
      await page.waitForTimeout(300);
      const before=await page.screenshot();
      await entrances.evaluate(items=>items.forEach(a=>a.finish()));
      await entrances.dispose();
      await page.waitForTimeout(300);
      const after=await page.screenshot();
      const changes=await page.evaluate(async frames=>{
        const ctx=document.createElement('canvas').getContext('2d');
        ctx.canvas.width=innerWidth;
        ctx.canvas.height=innerHeight;
        const images=await Promise.all(frames.map(async data=>{
          const image=new Image();
          image.src='data:image/png;base64,'+data;
          await image.decode();
          return image;
        }));
        const results=[];
        for (const icon of document.querySelectorAll('.shortcut-icon svg')) {
          const r=icon.getBoundingClientRect();
          if (!r.width || !r.height || r.bottom>innerHeight || r.top<0) continue;
          const [a,b]=images.map(image=>{
            ctx.drawImage(image,0,0);
            return ctx.getImageData(r.left,r.top,r.width,r.height).data;
          });
          results.push(a.some((value,i)=>Math.abs(value-b[i])>5));
        }
        return results;
      },[before,after].map(frame=>frame.toString('base64')));
      assert.ok(changes.length>0 && !changes.includes(true),'Icons moved at '+width+'px');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS Quick Actions icons stay still after re-entry');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
