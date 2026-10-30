const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const acorn=require('acorn');
const {makeEnvironment}=require('./ae-mock.cjs');
// Reproduce Adobe's native parser bug, confirmed by the captured AE 26.5 In
// request producing [100,0] and an Exit expression. Node alone misses this.
function nativeConditionals(source){
 const edits=[];
 function visit(node){
  if(!node||typeof node!=='object')return;
  if(node.type==='ConditionalExpression'&&node.alternate.type==='ConditionalExpression'){
   const other=node.alternate,slice=n=>source.slice(n.start,n.end);
   edits.push({start:node.start,end:node.end,text:'('+slice(node.test)+'?'+slice(node.consequent)+':'+slice(other.test)+')?'+slice(other.consequent)+':'+slice(other.alternate)});return;
  }
  for(const key in node){const v=node[key];if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);}
 }
 visit(acorn.parse(source,{ecmaVersion:3,preserveParens:true}));
 for(const edit of edits.sort((a,b)=>b.start-a.start))source=source.slice(0,edit.start)+edit.text+source.slice(edit.end);
 return source;
}
test('native parser model reproduces the captured In-to-Exit failure',()=>{
 const expression='edge === "in" ? "Entrance" : edge === "out" ? "Exit" : "Entrance + Exit"';
 assert.equal(vm.runInNewContext(expression,{edge:'in'}),'Entrance');
 assert.equal(vm.runInNewContext(nativeConditionals(expression),{edge:'in'}),'Exit');
});
test('every preset keeps the requested phase under native conditional associativity',()=>{
 const e=makeEnvironment();
 for(const name of ['utils','workspace','textCatalog','textStudio','textAnimation','textPresets']){
  const source=fs.readFileSync('src/core/'+name+'.jsx','utf8');
  if(name.startsWith('text'))assert.equal(nativeConditionals(source),source,name+' contains an unsafe nested conditional');
  vm.runInContext(nativeConditionals(source),e.context);
 }
 for(const preset of e.context.tasCatalog())for(const [edge,phase,values] of [['in','Entrance',[0,100]],['out','Exit',[100,0]],['both','Entrance + Exit',[0,100,100,0]]]){
  const layer=e.project.activeItem.layers.addText('Direction');
  const o=Object.assign(e.context.tasDefaults(),preset.defaults,{preset:preset.id,seconds:.8});
  const resolved=e.context.tasLayerEdgeOptions(layer,o,edge);
  assert.equal(resolved.phase,phase,preset.id+' '+edge);
  assert.deepEqual(Array.from(e.context.tasTimingKeys(layer,resolved),p=>p[1]),values,preset.id+' '+edge);
 }
});
