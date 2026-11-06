const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {makeEnvironment}=require('./ae-mock.cjs');
const recipes=require('../src/lib/font-pairing-data.js');
function environment(missing){const e=makeEnvironment();class MixedText {
 constructor(text){this.text=text;this.fontSize=80;this.ranges={};this.associated=false;}
 characterRange(a,b){if(!this.associated)throw Error('Unable to set value as it is not associated with a layer.');
 const doc=this;if(!doc.characters)doc.characters=Array.from(doc.text,()=>({}));
 const range={};for(const prop of ['font','fontSize','tracking','fillColor','applyStroke','fauxBold','fauxItalic'])Object.defineProperty(range,prop,{get(){const values=doc.characters.slice(a,b).map(c=>c[prop]);return values.every(v=>JSON.stringify(v)===JSON.stringify(values[0]))?values[0]:undefined;},set(value){for(let i=a;i<b;i++)doc.characters[i][prop]=value;}});
 // Reject the previous fontObject path: the engine must use the explicit font setter.
 Object.defineProperty(range,'fontObject',{set(){throw Error('Use the native font name setter');}});return range;
 }
}
const add=e.project.activeItem.layers.addText;e.project.activeItem.layers.addText=text=>{const l=add(text),doc=new MixedText(text);doc.associated=true;l.property('ADBE Text Properties').property('ADBE Text Document').value=doc;return l;};
e.context.TextDocument=MixedText;e.context.app.fonts={getFontsByPostScriptName:name=>name===missing?[]:[{postScriptName:name,isSubstitute:false}]};
for(const file of ['src/core/utils.jsx','src/lib/font-pairing-data.js','src/core/fontPairings.jsx'])vm.runInContext(fs.readFileSync(file,'utf8'),e.context);return e;}
for(const recipe of recipes.catalog)test(recipe.name+' creates one mixed-font layer at playhead',()=>{const e=environment(),c=e.project.activeItem;c.time=2;const result=e.context.bcPairCreate(recipe.id);assert(result);assert.equal(c.numLayers,1);const layer=c.layer(1),doc=layer.property('ADBE Text Properties').property('ADBE Text Document').value;assert.equal(doc.text,recipe.lines.map(l=>l.text).join('\r'));let start=0;for(const line of recipe.lines){const range=doc.characterRange(start,start+line.text.length);assert.equal(range.font,line.font);assert.equal(range.fontSize,line.size);assert.equal(range.tracking,line.tracking);assert.deepEqual(Array.from(range.fillColor),line.color);start+=line.text.length+1;}assert.equal(layer.inPoint,2);assert.equal(e.begins,e.ends);});
test('missing Gilroy Light is reported exactly and creates no layer',()=>{const e=environment('Gilroy-Light');assert.equal(e.context.bcPairCreate('editorial'),null);assert.equal(e.project.activeItem.numLayers,0);assert.match(e.alerts[0],/Gilroy Light/);assert.deepEqual(Array.from(e.context.bcPairContext()[2].missing),['Gilroy Light']);});
test('invalid recipe and inactive comp leave project untouched',()=>{const e=environment();assert.equal(e.context.bcPairCreate('unknown'),null);e.project.activeItem=null;assert.equal(e.context.bcPairCreate('compressed'),null);assert.equal(e.begins,e.ends);});
test('old hosts fail before adding layers',()=>{const e=environment();e.context.TextDocument=function(text){this.text=text;};assert.equal(e.context.bcPairCreate('compressed'),null);assert.equal(e.project.activeItem.numLayers,0);assert.match(e.alerts[0],/24.3/);});

test('native 2D text transforms accept pairing placement without deleting the new layer',()=>{const e=environment(),c=e.project.activeItem,add=c.layers.addText;c.layers.addText=text=>{const layer=add(text),t=layer.property('ADBE Transform Group');for(const name of ['ADBE Anchor Point','ADBE Position','ADBE Scale'])t.property(name).value=[0,0];return layer;};const result=e.context.bcPairCreate('compressed');assert(result,e.alerts.join('\n'));assert.equal(c.numLayers,1);const t=c.layer(1).property('ADBE Transform Group');assert.equal(t.property('ADBE Anchor Point').value.length,2);assert.deepEqual(Array.from(t.property('ADBE Position').value),[960,540]);assert.equal(t.property('ADBE Scale').value.length,2);});

test('packaged CEP bridge creates one text layer through the allowlisted command',()=>{const e=environment(),c=e.project.activeItem,add=c.layers.addText;c.layers.addText=text=>{const l=add(text),t=l.property('ADBE Transform Group');t.property('ADBE Position').value=[0,0];t.property('ADBE Anchor Point').value=[0,0];return l;};e.context.$.global={};vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);const reply=JSON.parse(e.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command:'fontPairingCreate',args:{id:'compressed'}}))));assert.equal(reply.ok,true,JSON.stringify(reply));assert.equal(c.numLayers,1);assert.match(reply.value.message,/one editable text layer/);});

test('paragraph break receives first font and selected existing layers are deselected',()=>{const e=environment(),c=e.project.activeItem,old=c.layers.addText('Existing');old.selected=true;assert(e.context.bcPairCreate('compressed'));const recipe=recipes.catalog[0],doc=c.layer(1).property('ADBE Text Properties').property('ADBE Text Document').value,n=recipe.lines[0].text.length;assert.equal(doc.characterRange(n,n+1).font,recipe.lines[0].font);assert.equal(doc.characterRange(n+1,n+2).font,recipe.lines[1].font);assert.equal(old.selected,false);assert.equal(c.layer(1).selected,true);});
test('font substitution on second run rolls back the new layer',()=>{const e=environment(),c=e.project.activeItem,add=c.layers.addText;c.layers.addText=text=>{const layer=add(text),source=layer.property('ADBE Text Properties').property('ADBE Text Document'),set=source.setValue.bind(source);source.setValue=doc=>{set(doc);if(doc.characters)for(const character of doc.characters)if(character.font==='Poppins-Light')character.font='WrongFont';};return layer;};assert.equal(e.context.bcPairCreate('compressed'),null);assert.equal(c.numLayers,0);assert.match(e.alerts[0],/substituted/);assert.equal(e.begins,e.ends);});

test('library contains fifteen distinct recipes with installed-face names and matching preview aliases',()=>{
 assert.equal(recipes.catalog.length,15);assert.equal(new Set(recipes.catalog.map(p=>p.id)).size,15);
 const css=fs.readFileSync('cep/styles.css','utf8');
 for(const recipe of recipes.catalog){assert.equal(recipe.lines.length,2);for(const line of recipe.lines)assert(css.includes("font-family:'Pair-"+line.font+"';src:local('"+line.font+"')"),line.font);}
 assert.equal(recipes.find('editorial').lines[1].font,'Gilroy-Light');
 assert.equal(recipes.find('editorial').lines[1].label,'Gilroy Light');
});
