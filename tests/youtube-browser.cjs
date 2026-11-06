const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BOKACHODA_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:420,height:650}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve('dist/cep/BokaChoda/index.html')).href);
 await page.evaluate(()=>{
 window.CSInterface=function(){};window.CSInterface.prototype.getSystemPath=()=>'/extension';
 window.cep_node={require:()=>({validateUrl:s=>s,qualities:()=>[{value:'1080',label:'1080p · 60 fps · mp4'}],create:(root,notify)=>({detect:async()=>{},info:async()=>({title:'A <special> title',duration:20,formats:[{}]}),download:async()=>{notify(42,'Downloading…');return '/project/BokaChoda/Video/test.mp4';},update:async()=>'Current',cancel:()=>{}})})};
 window.BokaBridge={call:async(command)=>({ok:true,value:command==='youtubeContext'?{projectPath:'/project/test.aep',folder:'/project'}:{message:'Imported at 4.25 seconds.'}})};
 document.getElementById('workspace').textContent='';BokaYoutube.build(document.getElementById('workspace'));
 });
 await page.getByLabel('Video URL',{exact:true}).fill('https://www.instagram.com/reel/ABC123/');await page.getByRole('button',{name:'Fetch Info',exact:true}).click();
 await page.getByText('A <special> title',{exact:true}).waitFor();assert(await page.getByLabel('Import to timeline after download',{exact:true}).isChecked());
 assert.equal(await page.getByLabel('Quality',{exact:true}).inputValue(),'best');
 await page.getByRole('button',{name:'Download',exact:true}).click();await page.getByText(/Imported at 4.25/).waitFor();
 for(const width of [240,420,900]){await page.setViewportSize({width,height:650});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');}
 await page.getByLabel('Video URL',{exact:true}).fill('https://vm.tiktok.com/ZMabc/');await page.getByRole('button',{name:'Fetch Info',exact:true}).click();await page.getByText('A <special> title',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);console.log('PASS: YouTube UI fetch, selection, import feedback and narrow layouts.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
