const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage({viewport:{width:310,height:600}});
    await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/styles.css')).href);
    await page.setContent('<div id="grid"></div><main></main>');
    await page.addStyleTag({path:'dist/cep/GoatFX/styles.css'});
    for(const name of ['safe-guides','social'])await page.addScriptTag({path:'dist/cep/GoatFX/'+name+'.js'});
    await page.evaluate(rows=>{
      window.cep_node={require:()=>({presets:()=>rows})};
      window.CSInterface=function(){this.getSystemPath=()=>'';};
      window.SystemPath={};
      window.GoatFXMotion={setVisible:(p,v)=>p.hidden=!v};
      window.calls=[];
      window.GoatFXBridge={call:async(cmd,args)=>{calls.push({cmd,args});return {ok:true,value:{rows:[],done:true}};}};
      GoatFXSocial.attach(document.querySelector('main'),document.querySelector('#grid'));
    },require('../cep/social.cjs').presets());
    const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:3000});
    await click('Safe Zones');
    assert.equal(await page.locator('.safe-designs canvas').count(),3);
    await page.screenshot({path:'/private/tmp/goat-safe-panel.png'});
    await click('Apply guide');await click('Check text');
    await page.locator('select').selectOption({label:'Reels · Android sample'});
    await click('Phone');await click('Apply guide');await click('Check text');
    await page.locator('select').selectOption({label:'Wide · 1010 × 1220'});
    await click('Phone');await click('Apply guide');await click('Check text');await click('Remove guide');
    const [all,scan,android,phoneScan,apply,check,remove]=await page.evaluate(()=>calls);
    assert.equal(all.args.profile,'all');
    assert.equal(scan.args.profile,'all');
    assert.equal(android.args.profile,'android');
    assert.equal(phoneScan.args.profile,'android');
    assert.equal(apply.args.style,'Phone');
    assert.deepEqual(apply.args.margins,check.args.margins);
    assert.equal(Math.round(check.args.margins[0]*19.2),250);
    assert.equal(remove.args.remove,true);
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=310));
  }finally{await browser.close();}
})();
