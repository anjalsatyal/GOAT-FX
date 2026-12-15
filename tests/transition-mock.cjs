// Native-like layer ordering, 2D values and effect signatures; not a pixel renderer.
const {organizerEnvironment}=require('./organizer-mock.cjs');
const {Group,Prop}=require('./ae-mock.cjs');
let next=200000;
const fx={
 'ADBE Invert':[1,0],
 'ADBE Luma Key':[1,0],'ADBE Tritone':[[1,1,1,1],[.5,.5,.5,1],[0,0,0,1]],
 'ADBE Ramp':[[0,0],[0,0,0,1],[0,0],[1,1,1,1],1],
 'ADBE Noise':[0,true,true],'ADBE Lumetri':Array(20).fill(0),'ADBE Gaussian Blur 2':[0,1,false],'ADBE Motion Blur':[0,0],'ADBE Tint':[[0,0,0,1],[1,1,1,1],100],'ADBE Mosaic':[100,100,true]};
const can=Group.prototype.canAddProperty,add=Group.prototype.addProperty;
Group.prototype.canAddProperty=function(name){return this.env.transitionTest&&name in fx?!this.env.unavailable.has(name):can.call(this,name);};
Group.prototype.addProperty=function(name){if(!this.env.transitionTest||!(name in fx))return add.call(this,name);if(!this.canAddProperty(name)||this.env.failOn===name)throw Error('Injected unavailable effect '+name);const g=this.append(new Group(name,this.env));fx[name].forEach((v,i)=>{const p=g.append(new Prop(name+'-'+String(i+1).padStart(4,'0'),v));p.setInterpolationTypeAtKey=(k,a,b)=>{p.keys[k-1].interpolation=[a,b];};});return g;};
function transitionEnvironment(){const e=organizerEnvironment();e.transitionTest=true;
 e.context.$.fileName=require('node:path').resolve('dist/cep/GoatFX/host.jsx');
 e.context.File=function(path){
   this.fsName=path;this.name=require('node:path').basename(path);
   this.parent={fsName:require('node:path').dirname(path)};this.exists=require('node:fs').existsSync(path);
 };
 e.context.ImportOptions=function(file){this.file=file;};
 e.project.importFile=({file})=>{
   const item=e.footage(file.name,{file,hasAudio:true,hasVideo:false,duration:file.name.includes('printer')?.49:.18});
   Object.defineProperty(item,'usedIn',{get:()=>e.items.filter(c=>c._layers?.some(l=>l.source===item))});
   return item;
 };
 e.context.BlendingMode={SCREEN:'screen'};
 e.context.KeyframeInterpolationType.HOLD=3;
 e.context.MarkerValue=function(comment){this.comment=comment;};
 function prepare(l){if(l._transitionPrepared)return l;l._transitionPrepared=true;l.groups.owner=l;l.id=next++;l.enabled=true;l.hasVideo=true;l.startTime=0;l.stretch=100;
  l.hasAudio=true;l.audioEnabled=true;
  l.groups.append(new Prop('ADBE Marker'));
  l.moveToBeginning=()=>{const list=l.containingComp._layers;list.splice(list.indexOf(l),1);list.unshift(l);};
  Object.defineProperty(l,'timeRemapEnabled',{set(on){
    if(!on)return;
    const p=l.groups.append(new Prop('ADBE Time Remapping'));
    p.setValueAtTime(0,0);p.setValueAtTime(l.source.duration,l.source.duration);
  }});
  for(const n of ['ADBE Position','ADBE Anchor Point','ADBE Scale']){const p=l.property('ADBE Transform Group').property(n);p.value=p.value.slice(0,2);p.keys.forEach(k=>k.value=k.value.slice(0,2));}
  Object.defineProperty(l,'numProperties',{get:()=>l.groups.numProperties});return l;
 }
 function comp(c){
  c.layers.byName=name=>c.layer(name);
  c.duplicate=()=>{
    const copy=e.project.items.addComp(c.name,c.width,c.height,c.pixelAspect,c.duration,c.frameRate);
    for(const l of c._layers.slice().reverse())l.copyToComp(copy);
    return copy;
  };
  c.layers.addSolid=(color,name)=>{
    const source=e.footage(name);source.remove=()=>e.items.splice(e.items.indexOf(source),1);
    return c.layers.add(source);
  };
  c.bgColor=[.02,.02,.02];c.displayStartTime=0;for(const method of ['add','addShape','addText','addBoxText']){const orig=c.layers[method];c.layers[method]=(...args)=>prepare(orig(...args));}return c;}
 const create=e.project.items.addComp;e.project.items.addComp=(...args)=>comp(create(...args));comp(e.project.activeItem);
 e.shots=(fps=30,width=1920,height=1080)=>{const c=e.project.activeItem;c.frameRate=fps;c.frameDuration=1/fps;c.time=4;c.width=width;c.height=height;const sA=e.project.items.addComp('Source A',width,height,1,10,fps),sB=e.project.items.addComp('Source B',width,height,1,10,fps);const a=c.layers.add(sA),b=c.layers.add(sB);a.name='Outgoing';b.name='Incoming';a.inPoint=0;a.outPoint=4;b.inPoint=4;b.outPoint=9;a.startTime=0;b.startTime=1;return {c,a,b};};return e;
}
module.exports={transitionEnvironment};
