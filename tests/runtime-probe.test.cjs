const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('cep/runtime-probe.js','utf8');
test('runtime probe is completely off in normal builds',()=>{
 let calls=0;vm.runInNewContext(source,{EditSuiteBuild:{runtimeProbe:false},window:{EditSuiteBuild:{runtimeProbe:false},cep_node:{require(){calls++;}}}});assert.equal(calls,0);
});
test('opt-in runtime probe writes temporary timing data and restores the renderer',()=>{
 let clock=0,next,output,file,painted=0;const events={};
 const base=()=>{painted++;clock+=2;return 'frame';};
 const build={runtimeProbe:true,version:'1.3.4',id:'test-build'};
 const requireMock=name=>({fs:{writeFileSync:(name,data)=>{file=name;output=JSON.parse(data);}},path:{join:(a,b)=>a+'/'+b},os:{tmpdir:()=>'/tmp'}}[name]);
 const window={EditSuiteBuild:build,cep_node:{require:requireMock},bcPaintPreview:base,addEventListener:(name,fn)=>events[name]=fn};
 const context={window,EditSuiteBuild:build,cep_node:window.cep_node,document:{getElementById:()=>null,hidden:false,body:{dataset:{workspace:'Presets'}}},performance:{now:()=>clock},requestAnimationFrame:fn=>{next=fn;return 1;},cancelAnimationFrame(){},navigator:{userAgent:'CEP test'},innerWidth:440,innerHeight:700,devicePixelRatio:2};
 vm.runInNewContext(source,context);window.EditSuiteBuild={runtimeProbe:true,version:'future',id:'future-build'};context.EditSuiteBuild=window.EditSuiteBuild;assert.equal(window.bcPaintPreview(),'frame');
 for(let i=0;i<=190;i++){clock=i*16.667;next(clock);}
 assert.equal(file,'/tmp/edit-suite-cep-frame-probe.json');assert.equal(output.version,'1.3.4');assert.equal(output.snapshots.find(s=>s.frameSamples>0).rafMedianMs,16.67);assert.equal(output.snapshots.find(s=>s.frameSamples>0).textPaintP95Ms,2);assert.match(output.note,/NOT a measurement/);
 events.beforeunload();assert.equal(window.bcPaintPreview,base);assert.equal(painted,1);
});
