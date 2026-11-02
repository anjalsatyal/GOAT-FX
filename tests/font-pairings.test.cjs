const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {makeEnvironment}=require('./ae-mock.cjs');
const recipes=require('../src/lib/font-pairing-data.js');
function environment(missing){const e=makeEnvironment();class MixedText {
 constructor(text){this.text=text;this.ranges={};}
 characterRange(a,b){const key=a+':'+b;if(!this.ranges[key]){const style={};Object.defineProperty(style,'font',{get(){return this.fontObject.postScriptName;}});this.ranges[key]=style;}return this.ranges[key];}
}
e.context.TextDocument=MixedText;e.context.app.fonts={getFontsByPostScriptName:name=>name===missing?[]:[{postScriptName:name,isSubstitute:false}]};
for(const file of ['src/core/utils.jsx','src/lib/font-pairing-data.js','src/core/fontPairings.jsx'])vm.runInContext(fs.readFileSync(file,'utf8'),e.context);return e;}
for(const recipe of recipes.catalog)test(recipe.name+' creates one mixed-font layer at playhead',()=>{const e=environment(),c=e.project.activeItem;c.time=2;const result=e.context.bcPairCreate(recipe.id);assert(result);assert.equal(c.numLayers,1);const layer=c.layer(1),doc=layer.property('ADBE Text Properties').property('ADBE Text Document').value;assert.equal(doc.text,recipe.lines.map(l=>l.text).join('\r'));let start=0;for(const line of recipe.lines){const range=doc.characterRange(start,start+line.text.length);assert.equal(range.font,line.font);assert.equal(range.fontSize,line.size);assert.equal(range.tracking,line.tracking);assert.deepEqual(Array.from(range.fillColor),line.color);start+=line.text.length+1;}assert.equal(layer.inPoint,2);assert.equal(e.begins,e.ends);});
test('missing Gilroy Regular never substitutes Light and creates no layer',()=>{const e=environment('Gilroy-Regular');assert.equal(e.context.bcPairCreate('editorial'),null);assert.equal(e.project.activeItem.numLayers,0);assert.match(e.alerts[0],/Gilroy Regular/);assert.deepEqual(Array.from(e.context.bcPairContext()[2].missing),['Gilroy Regular']);});
test('invalid recipe and inactive comp leave project untouched',()=>{const e=environment();assert.equal(e.context.bcPairCreate('unknown'),null);e.project.activeItem=null;assert.equal(e.context.bcPairCreate('compressed'),null);assert.equal(e.begins,e.ends);});
test('old hosts fail before adding layers',()=>{const e=environment();e.context.TextDocument=function(text){this.text=text;};assert.equal(e.context.bcPairCreate('compressed'),null);assert.equal(e.project.activeItem.numLayers,0);assert.match(e.alerts[0],/24.3/);});
