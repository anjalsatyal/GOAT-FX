const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.GOAT_FX_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:420,height:650}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
 await page.evaluate(()=>{
 window.CSInterface=function(){};window.CSInterface.prototype.getSystemPath=()=>'/extension';
 window.downloads=[];window.cep_node={require:()=>{window.moduleWasFresh=!window.cep_node.require.cache['/extension/youtube-process.cjs'];return ({validateUrl:s=>s,parseTime:s=>{if(!/^\d+(?::\d+){0,2}(?:\.\d+)?$/.test(s))throw new Error('Invalid trim time');return s.split(':').reduce((n,v)=>n*60+Number(v),0);},validateTrim:t=>{if(t.start<0||t.end<=t.start||(t.duration!==null&&t.end>t.duration))throw new Error('Invalid trim range');return t;},qualities:()=>[{value:'1080',label:'1080p · 60 fps · mp4'}],create:(root,notify)=>({detect:async()=>{},info:async()=>window.videoInfo||({title:'A <special> title',duration:20,formats:[{}]}),download:async(...args)=>{window.downloads.push(args);notify(42,'Downloading…');return '/project/GOAT FX/Video/test.mp4';},update:async()=>'Current',cancel:()=>{}})});}};window.cep_node.require.resolve=s=>s;window.cep_node.require.cache={'/extension/youtube-process.cjs':{exports:{}}};
 window.GoatFXBridge={call:async(command)=>({ok:true,value:command==='youtubeContext'?{projectPath:'/project/test.aep',folder:'/project'}:{message:'Imported at 4.25 seconds.'}})};
 document.getElementById('workspace').textContent='';GoatFXYoutube.build(document.getElementById('workspace'));
 });
 await page.getByLabel('Video URL',{exact:true}).fill('https://www.instagram.com/p/DfpD3plhZcw/');await page.getByRole('button',{name:'Fetch Info',exact:true}).click();
 await page.getByText('A <special> title',{exact:true}).waitFor();assert(await page.getByLabel('Import to timeline',{exact:true}).isChecked());
 assert(await page.locator('.youtube-downloader [role=status]').isHidden());
 assert.equal(await page.locator('.youtube-downloader .workspace-heading').innerText(),'FETCH Anything');
 assert.equal(await page.locator('.youtube-storage summary').innerText(),'Storage & tools');
 assert.equal(await page.evaluate(()=>moduleWasFresh),true);assert.equal(await page.getByLabel('Quality',{exact:true}).inputValue(),'best');
 const toggle=page.getByRole('switch',{name:'Trim clip'});
 assert.equal(await toggle.getAttribute('aria-checked'),'false');assert(await page.getByLabel('Start time',{exact:true}).isHidden());
 await page.getByRole('button',{name:'Download',exact:true}).click();await page.getByText(/Imported at 4.25/).waitFor();assert.equal(await page.evaluate(()=>downloads[0][4]),null);
 await toggle.click();assert.equal(await page.getByLabel('End time',{exact:true}).inputValue(),'20');
 await page.getByLabel('Start time',{exact:true}).fill('0:05');await page.getByLabel('End time',{exact:true}).fill('12.5');
 await page.getByText('Clip length · 7.5 s',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Download',exact:true}).click();await page.getByText(/Imported at 4.25/).waitFor();assert.deepEqual(await page.evaluate(()=>downloads[1][4]),{start:5,end:12.5,duration:20});
 await page.getByLabel('End time',{exact:true}).fill('3');await page.getByRole('button',{name:'Download',exact:true}).click();await page.locator('.youtube-downloader [role=status]').getByText('Invalid trim range',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>downloads.length),2);
 await page.getByLabel('End time',{exact:true}).fill('30');await page.getByRole('button',{name:'Download',exact:true}).click();assert.equal(await page.evaluate(()=>downloads.length),2);
 await page.getByLabel('End time',{exact:true}).fill('15');
 await page.locator('.youtube-trim').screenshot({path:'/tmp/goat-fx-downloader-trim.png'});
 await toggle.click();await page.getByRole('button',{name:'Download',exact:true}).click();await page.getByText(/Imported at 4.25/).waitFor();assert.equal(await page.evaluate(()=>downloads[2][4]),null);
 await toggle.click();
 for(const width of [240,420,900]){await page.setViewportSize({width,height:650});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');}
 await page.getByLabel('Video URL',{exact:true}).fill('https://vm.tiktok.com/ZMabc/');await page.getByRole('button',{name:'Fetch Info',exact:true}).click();await page.getByText('A <special> title',{exact:true}).waitFor();
 assert.equal(await toggle.getAttribute('aria-checked'),'false');await page.getByLabel('Start time',{exact:true}).waitFor({state:'hidden'});await page.evaluate(()=>{window.videoInfo={title:'Unknown length',formats:[{}]};});await page.getByRole('button',{name:'Fetch Info',exact:true}).click();await page.getByText('Unknown length',{exact:true}).waitFor();await toggle.click();
 await page.getByText('Enter an end time.',{exact:true}).waitFor();
 await page.getByLabel('End time',{exact:true}).fill('4.5');
 await page.getByRole('button',{name:'Download',exact:true}).click();await page.getByText(/Imported at 4.25/).waitFor();
 assert.deepEqual(await page.evaluate(()=>downloads[3][4]),{start:0,end:4.5,duration:null});
 await page.evaluate(()=>{window.videoInfo={title:'Live video',live_status:'is_live',formats:[{}]};});await page.getByRole('button',{name:'Fetch Info',exact:true}).click();await page.getByText('Live video',{exact:true}).waitFor();assert(await toggle.isDisabled());
 assert.deepEqual(errors,[]);console.log('PASS: YouTube UI fetch, selection, import feedback and narrow layouts.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
