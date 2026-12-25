const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true});
    page.setDefaultTimeout(4500);
    let mode='empty';
    await page.route('http://preview.test/**',async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==='/frame.jpg'){
        if(mode==='frame')return route.fulfill({path:path.resolve('tests/fixtures/iphone-preview.jpg'),contentType:'image/jpeg'});
        if(mode==='offline')return route.fulfill({status:503});
        return route.fulfill({status:204,headers:{'X-Preview-State':'empty'}});
      }
      return route.fulfill({path:path.resolve('dist/cep/GoatFX/iphone-preview',url.pathname==='/'?'viewer.html':'viewer.js')});
    });
    await page.goto('http://preview.test/');
    await page.getByText('Waiting for After Effects…').waitFor();
    await page.screenshot({path:'/private/tmp/goat-phone-wait.png'});
    mode='frame';
    await page.locator('#frame').waitFor();
    assert(await page.locator('#waiting').isHidden());
    await page.setViewportSize({width:844,height:390});
    const frame=await page.locator('#frame').boundingBox();
    assert.equal(frame.width,844);assert.equal(frame.height,390);
    mode='offline';
    await page.getByText('Reconnecting to GOAT FX…').waitFor();
    assert(await page.locator('#frame').isHidden());
    mode='frame';
    await page.locator('#frame').waitFor();
    assert(await page.locator('#waiting').isHidden());
    console.log('Phone waiting screen, full-frame view, disconnection and recovery passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
