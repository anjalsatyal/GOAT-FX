// Strict, deliberately limited AE mock: verifies host calls, not visual rendering.
const vm = require('node:vm');
let nextId = 1;
class TextDocument {
  constructor(text) { this.text=text; this.font='ArialMT'; this.fontSize=80; this.fillColor=[1,1,1]; }
  toString(){return this.text;}
}
class Shape { constructor(){this.vertices=[];this.inTangents=[];this.outTangents=[];this.closed=true;} }
function clone(v){ if(v instanceof TextDocument)return Object.assign(new TextDocument(v.text),v);if(v instanceof Shape)return Object.assign(new Shape(),v);return Array.isArray(v)?v.slice():v; }
class Prop {
  constructor(name,value=0){this.matchName=name;this.name=name;this.value=clone(value);this.keys=[];this.expression='';this.expressionEnabled=false;this.canSetExpression=true;this.canVaryOverTime=true;this.propertyValueType=0;this.expressionError='';}
  get numKeys(){return this.keys.length;}
  setValue(value){if(Array.isArray(this.value)&&(!Array.isArray(value)||value.length!==this.value.length))throw Error(`${this.matchName}: expected ${this.value.length} components`);this.value=clone(value);}
  setValueAtTime(time,value){if(!Number.isFinite(time))throw Error('Non-finite key time');const existing=this.keys.find(k=>Math.abs(k.time-time)<1e-8);if(existing)existing.value=clone(value);else this.keys.push({time,value:clone(value)});this.keys.sort((a,b)=>a.time-b.time);}
  valueAtTime(time){if(!this.keys.length)return clone(this.value);if(time<=this.keys[0].time)return clone(this.keys[0].value);for(let i=1;i<this.keys.length;i++){const a=this.keys[i-1],b=this.keys[i];if(time<=b.time){const p=(time-a.time)/(b.time-a.time);if(typeof a.value==='number')return a.value+(b.value-a.value)*p;return clone(a.value);}}return clone(this.keys.at(-1).value);}
  keyTime(i){return this.keys[i-1].time;}keyValue(i){return this.keys[i-1].value;}
  removeKey(i){this.keys.splice(i-1,1);}nearestKeyIndex(t){return this.keys.findIndex(k=>Math.abs(k.time-t)<1e-8)+1;}
  setInterpolationTypeAtKey(){}setTemporalEaseAtKey(i,a,b){const v=this.keyValue(i);const count=Array.isArray(v)?v.length:1;if(a.length!==count||b.length!==count)throw Error('Wrong ease dimensions');}
  setSpatialAutoBezierAtKey(){}
  remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);}
  moveTo(index){const list=this.parent.children;list.splice(list.indexOf(this),1);list.splice(index-1,0,this);}
  get propertyIndex(){return this.parent?this.parent.children.indexOf(this)+1:0;}
}
const animatorValues={'ADBE Text Opacity':100,'ADBE Text Position 3D':[0,0,0],'ADBE Text Scale 3D':[100,100,100],'ADBE Text Tracking Amount':0,'ADBE Text Rotation X':0,'ADBE Text Rotation Y':0,'ADBE Text Rotation':0,'ADBE Text Blur':[0,0],'ADBE Text Fill Color':[1,1,1],'ADBE Text Fill Opacity':100,'ADBE Text Stroke Opacity':0,'ADBE Text Stroke Color':[0,0,0],'ADBE Text Stroke Width':0};
class Group extends Prop {
  constructor(name,env){super(name);this.children=[];this.env=env;}
  get numProperties(){return this.children.length;}
  property(name){return typeof name==='number'?this.children[name-1]||null:this.children.find(p=>p.name===name||p.matchName===name)||null;}
  append(p){p.parent=this;this.children.push(p);return p;}
  canAddProperty(name){return !this.env.unavailable.has(name)&&(['ADBE Vector Group','ADBE Vector Shape - Rect','ADBE Vector Graphic - Fill','ADBE Vector Graphic - Stroke','ADBE Slider Control','ADBE Glo2','ADBE Spherize','ADBE 4ColorGradient','ADBE Text Animator','ADBE Text Selector','ADBE Text Expressible Selector','ADBE Mask Atom'].includes(name)||name in animatorValues);}
  addProperty(name){
    if(!this.canAddProperty(name))throw Error('Unsupported '+name);
    if(this.env.failOn===name)throw Error('Injected creation failure: '+name);
    if(name in animatorValues)return this.append(new Prop(name,animatorValues[name]));
    const g=this.append(new Group(name,this.env));
    if(name==='ADBE Vector Group'){g.append(new Group('ADBE Vectors Group',this.env));}
    else if(name==='ADBE Vector Shape - Rect'){g.append(new Prop('ADBE Vector Rect Size',[100,100]));g.append(new Prop('ADBE Vector Rect Position',[0,0]));g.append(new Prop('ADBE Vector Rect Roundness',0));}
    else if(name==='ADBE Vector Graphic - Fill'){g.append(new Prop('ADBE Vector Fill Color',[1,1,1,1]));g.append(new Prop('ADBE Vector Fill Opacity',100));}
    else if(name==='ADBE Vector Graphic - Stroke'){g.append(new Prop('ADBE Vector Stroke Color',[1,1,1,1]));g.append(new Prop('ADBE Vector Stroke Width',2));}
    else if(name==='ADBE Text Animator'){g.append(new Group('ADBE Text Animator Properties',this.env));g.append(new Group('ADBE Text Selectors',this.env));}
    else if(name==='ADBE Text Expressible Selector'){g.append(new Prop('ADBE Text Range Type2',1));g.append(new Prop('ADBE Text Expressible Amount',100));}
    else if(name==='ADBE Text Selector'){g.append(new Prop('ADBE Text Percent Start',0));g.append(new Prop('ADBE Text Percent End',100));g.append(new Prop('ADBE Text Percent Offset',0));const a=g.append(new Group('ADBE Text Range Advanced',this.env));a.append(new Prop('ADBE Text Range Type2',1));a.append(new Prop('ADBE Text Selector Smoothness',100));a.append(new Prop('ADBE Text Selector Max Amount',100));a.append(new Prop('ADBE Text Range Units',1));a.append(new Prop('ADBE Text Range Shape',1));a.append(new Prop('ADBE Text Levels Max Ease',0));a.append(new Prop('ADBE Text Levels Min Ease',0));}
    else if(name==='ADBE Mask Atom'){g.append(new Prop('ADBE Mask Shape',new Shape()));g.append(new Prop('ADBE Mask Feather',[0,0]));g.append(new Prop('ADBE Mask Opacity',100));}
    else if(name==='ADBE Slider Control')g.append(new Prop(name+'-0001',0));
    else if(name==='ADBE Glo2'){for(let i=1;i<=4;i++)g.append(new Prop(name+'-000'+i,1));}
    else if(name==='ADBE Spherize'){g.append(new Prop(name+'-0001',0));g.append(new Prop(name+'-0002',[0,0]));}
    else if(name==='ADBE 4ColorGradient'){for(let i=1;i<=8;i++)g.append(new Prop(name+'-000'+i,i%2?[0,0]:[1,1,1]));}
    if(['ADBE Glo2','ADBE Spherize','ADBE 4ColorGradient'].includes(name)){const built=g.append(new Group('ADBE Effect Built In Params',this.env));built.append(new Prop('ADBE Effect Mask Opacity',100));}
    return g;
  }
}
function copyTree(from,to){to.name=from.name;to.value=clone(from.value);to.keys=from.keys.map(k=>({time:k.time,value:clone(k.value)}));to.expression=from.expression;to.expressionEnabled=from.expressionEnabled;to.propertyValueType=from.propertyValueType;if(from.children){to.children=[];for(const child of from.children)copyTree(child,to.append(child.children?new Group(child.matchName,from.env):new Prop(child.matchName)));}return to;}
class Layer {
  constructor(comp,text){this.env=comp.env;this.containingComp=comp;this.name='Text';this.comment='';this.locked=false;this.motionBlur=false;this.threeDPerChar=false;this.threeDLayer=false;this.parent=null;this.inPoint=0;this.outPoint=comp.duration;this.selected=true;this.label=0;this.groups=new Group('Layer',this.env);
    const textGroup=this.groups.append(new Group('ADBE Text Properties',this.env));textGroup.append(new Prop('ADBE Text Document',new TextDocument(text)));textGroup.append(new Group('ADBE Text Animators',this.env));
    this.groups.append(new Group('ADBE Effect Parade',this.env));this.groups.append(new Group('ADBE Mask Parade',this.env));
    const transform=this.groups.append(new Group('ADBE Transform Group',this.env));for(const [name,value] of Object.entries({'ADBE Position':[960,540,0],'ADBE Anchor Point':[0,0,0],'ADBE Scale':[100,100,100],'ADBE Rotate Z':0,'ADBE Opacity':100}))transform.append(new Prop(name,value));
  }
  get index(){return this.containingComp._layers.indexOf(this)+1;}
  property(name){return this.groups.property(name);}
  sourceRectAtTime(){const d=this.property('ADBE Text Properties').property('ADBE Text Document').value;
    if(this.containingComp.name.startsWith('EDIT SUITE Documentary / ')){
      const charWidth=d.fontSize*.55,lines=d.text.replace(/\r\n?/g,'\n').split('\n'),limit=this.boxSize?this.boxSize[0]:Infinity;
      const width=Math.max(1,Math.min(limit,Math.max(...lines.map(line=>line.length*charWidth))));
      const rows=lines.reduce((n,line)=>n+Math.max(1,Math.ceil(line.length*charWidth/limit)),0);
      return {left:0,top:-d.fontSize*.8,width,height:rows*(d.leading||d.fontSize*1.22)};
    }
    return {left:0,top:-60,width:Math.max(1,d.text.length*35),height:90};}
  duplicate(){const result=new Layer(this.containingComp,'');copyTree(this.groups,result.groups);for(const k of ['name','comment','locked','motionBlur','threeDPerChar','threeDLayer','parent','inPoint','outPoint','label'])result[k]=this[k];this.containingComp._layers.unshift(result);return result;}
  copyToComp(comp){const copy=new Layer(comp,'');copyTree(this.groups,copy.groups);comp._layers.unshift(copy);}
  moveAfter(){}moveBefore(){}moveToEnd(){const list=this.containingComp._layers;list.splice(list.indexOf(this),1);list.push(this);}
  replaceSource(source){if(this.env.failReplace){this.env.failReplace=false;throw Error('Injected replaceSource failure');}this.source=source;}
  remove(){if(!this.containingComp)throw Error('Removed');const comp=this.containingComp;comp._layers.splice(comp._layers.indexOf(this),1);this.containingComp=null;}
}
class CompItem {
  constructor(env,name='Comp',width=1920,height=1080,aspect=1,duration=10,fps=30){Object.assign(this,{env,name,width,height,pixelAspect:aspect,duration,frameRate:fps,frameDuration:1/fps,time:1,comment:'',motionBlur:false,id:nextId++});this._layers=[];this._workStart=0;this._workDuration=duration;this.layers={addText:text=>{const layer=new Layer(this,text);this._layers.unshift(layer);return layer;},addBoxText:(size,text)=>{const layer=new Layer(this,text);layer.boxSize=size;this._layers.unshift(layer);return layer;},add:source=>{const layer=new Layer(this,'');layer.property('ADBE Text Properties').remove();layer.source=source;layer.startTime=0;layer.stretch=100;this._layers.unshift(layer);return layer;},addShape:()=>{const layer=new Layer(this,'');layer.property('ADBE Text Properties').remove();layer.groups.append(new Group('ADBE Root Vectors Group',this.env));this._layers.unshift(layer);return layer;}};}
  get selectedLayers(){return this._layers.filter(l=>l.selected);}get numLayers(){return this._layers.length;}layer(i){return typeof i==='string'?this._layers.find(l=>l.name===i):this._layers[i-1];}
  get usedIn(){return this.env.items.filter(c=>c._layers.some(l=>l.source===this));}
  get workAreaStart(){return this._workStart;}set workAreaStart(v){if(v<0||v+this._workDuration>this.duration+1e-6)throw Error('Invalid work area start');this._workStart=v;}
  get workAreaDuration(){return this._workDuration;}set workAreaDuration(v){if(v<=0||v+this._workStart>this.duration+1e-6)throw Error('Invalid work area duration');this._workDuration=v;}
  openInViewer(){this.env.project.activeItem=this;}
  remove(){this.env.items.splice(this.env.items.indexOf(this),1);if(this.env.project.activeItem===this)this.env.project.activeItem=null;}
}
function makeEnvironment(){const env={alerts:[],settings:{},items:[],unavailable:new Set(),begins:0,ends:0};env.project={activeItem:null,items:{addComp(...args){const comp=new CompItem(env,...args);env.items.push(comp);return comp;}}};const comp=env.project.items.addComp('Working');env.project.activeItem=comp;
  env.context=vm.createContext({console,CompItem,Shape,TextDocument,KeyframeEase:function(speed,influence){this.speed=speed;this.influence=influence;},KeyframeInterpolationType:{LINEAR:1,BEZIER:2},PropertyValueType:{TwoD_SPATIAL:20,ThreeD_SPATIAL:30},MaskMode:{ADD:1,INTERSECT:2},ParagraphJustification:{LEFT_JUSTIFY:1,CENTER_JUSTIFY:2,RIGHT_JUSTIFY:3},alert:m=>env.alerts.push(m),$:{colorPicker:()=>-1},app:{project:env.project,beginUndoGroup(){env.begins++;},endUndoGroup(){env.ends++;},settings:{haveSetting:(s,k)=>s+'.'+k in env.settings,getSetting:(s,k)=>env.settings[s+'.'+k],saveSetting:(s,k,v)=>{env.settings[s+'.'+k]=v;}}}});
  return env;
}
function properties(group){return group.children?group.children.flatMap(p=>[p,...properties(p)]):[];}
module.exports={makeEnvironment,properties,CompItem,Layer,Prop,Group};
