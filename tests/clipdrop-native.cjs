// macOS integration smoke test. Inject a private pasteboard in a temporary helper.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const assert = require('assert/strict'), {execFileSync} = require('child_process');
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'clipdrop-test-'));
const logo = path.resolve('cep/assets/goat-fx-logo-v1.png');
const server = http.createServer((req,res)=>{
  res.setHeader('Content-Type','image/png');
  res.end(fs.readFileSync(logo));
});
(async()=>{
  try {
    fs.mkdirSync(path.join(dir,'bin'));
    fs.copyFileSync('cep/clipdrop.cjs',path.join(dir,'clipdrop.cjs'));
    const fixture=path.join(dir,'main.swift');
    fs.writeFileSync(fixture,fs.readFileSync('native/clipdrop/main.swift','utf8').replace('let board = NSPasteboard.general',`
let board = NSPasteboard.withUniqueName()
defer { board.releaseGlobally() }
let input = URL(fileURLWithPath: ProcessInfo.processInfo.environment["TEST_IMAGE"]!)
let mode = ProcessInfo.processInfo.environment["TEST_MODE"]!
if mode == "file" { board.writeObjects([input as NSURL]) }
else if mode == "png" { board.setData(try! Data(contentsOf:input), forType:.png) }
else { board.setString(mode,forType:.string) }
`));
    execFileSync('swiftc',['-module-cache-path',path.join(os.tmpdir(),'goatfx-swift-cache'),fixture,'-o',path.join(dir,'bin','clipdrop')]);
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const {prepare}=require(path.join(dir,'clipdrop.cjs'));
    const context={project:path.join(dir,'demo.aep'), highest:0};
    process.env.TEST_IMAGE=logo;
    process.env.TEST_MODE='hello 🌱';
    assert.equal((await prepare(context,null,'Paste')).text,'hello 🌱');
    await assert.rejects(prepare(context,null,'Replace'),/Copy an image/);
    for(const mode of ['file','png','http://127.0.0.1:'+server.address().port+'/test?x=1&y=2']){
      process.env.TEST_MODE=mode;
      const {file}=await prepare(context,null,'Paste');
      assert.equal(fs.readFileSync(file).toString('hex',0,8),'89504e470d0a1a0a');
    }
    console.log('Private pasteboard text, file URL, PNG, and local HTTP image passed.');
  } finally {server.close(); fs.rmSync(dir,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
