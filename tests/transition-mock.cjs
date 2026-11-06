// Native-like layer ordering, 2D values and effect signatures; not a pixel renderer.
const {organizerEnvironment}=require('./organizer-mock.cjs');
const {Group,Prop}=require('./ae-mock.cjs');
let next=200000;
const fx={'ADBE Gaussian Blur 2':[0,1,false],'ADBE Motion Blur':[0,0],'ADBE Tint':[[0,0,0,1],[1,1,1,1],100],'ADBE Mosaic':[100,100,true],'ADBE Gradient Wipe':[0,0,0,1,false]};
const can=Group.prototype.canAddProperty,add=Group.prototype.addProperty;
Group.prototype.canAddProperty=function(name){return this.env.transitionTest&&name in fx?!this.env.unavailable.has(name):can.call(this,name);};
Group.prototype.addProperty=function(name){if(!this.env.transitionTest||!(name in fx))return add.call(this,name);if(!this.canAddProperty(name)||this.env.failOn===name)throw Error('Injected unavailable effect '+name);const g=this.append(new Group(name,this.env));fx[name].forEach((v,i)=>{const p=g.append(new Prop(name+'-'+String(i+1).padStart(4,'0'),v));if(name==='ADBE Gradient Wipe'&&i===2)p.propertyValueType=1000;});return g;};
function transitionEnvironment(){const e=organizerEnvironment();e.context.MarkerValue=function(comment){this.comment=comment;this.duration=0;};e.transitionTest=true;e.context.BlendingMode={NORMAL:1,ADD:2,SCREEN:3};e.context.PropertyValueType.LAYER_INDEX=1000;e.context.FolderItem.prototype.item=function(i){return e.items.filter(x=>x.parentFolder===this)[i-1];};
 function prepare(l){if(l._transitionPrepared)return l;l._transitionPrepared=true;l.groups.owner=l;l.id=next++;l.enabled=true;l.hasVideo=true;l.startTime=0;l.stretch=100;l.audioEnabled=true;l.blendingMode=1;l.canSetTimeRemapEnabled=true;if(!l.property('ADBE Marker'))l.groups.append(new Group('ADBE Marker',e));
  const markers=l.property('ADBE Marker');markers.keys=markers.keys||[];Object.defineProperty(markers,'numKeys',{get:()=>markers.keys.length});markers.setValueAtTime=(time,value)=>{const old=markers.keys.find(k=>Math.abs(k.time-time)<1e-8);if(old)old.value=value;else markers.keys.push({time,value});markers.keys.sort((a,b)=>a.time-b.time);};markers.keyTime=i=>markers.keys[i-1].time;markers.keyValue=i=>markers.keys[i-1].value;markers.removeKey=i=>markers.keys.splice(i-1,1);
  for(const n of ['ADBE Position','ADBE Anchor Point','ADBE Scale']){const p=l.property('ADBE Transform Group').property(n);p.value=p.value.slice(0,2);p.keys.forEach(k=>k.value=k.value.slice(0,2));}
  Object.defineProperty(l,'numProperties',{get:()=>l.groups.numProperties});let remap=false;
  Object.defineProperty(l,'timeRemapEnabled',{get:()=>remap,set:value=>{
   if(value&&!remap){
    let p=l.property('ADBE Time Remapping');if(!p)p=l.groups.append(new Prop('ADBE Time Remapping',0));
    p.canSetExpression=true;p.keys=[];p.setValueAtTime(l.startTime,0);p.setValueAtTime(l.startTime+l.source.duration,l.source.duration);
    // AE hides Time Remap when its last key is removed before adding an expression.
    p.removeKey=i=>{Prop.prototype.removeKey.call(p,i);if(!p.numKeys&&!p.expressionEnabled){remap=false;p.canSetExpression=false;}};
   }
   remap=value;
  }});
  function move(target,after){if(e.failOrder){e.failOrder=false;throw Error('Injected reorder failure');}const list=l.containingComp._layers;list.splice(list.indexOf(l),1);list.splice(list.indexOf(target)+(after?1:0),0,l);}
  l.moveBefore=t=>move(t,false);l.moveAfter=t=>move(t,true);
  const copy=l.copyToComp.bind(l);l.copyToComp=c=>{if(e.failCopy)throw Error('Injected copy failure');copy(c);const result=prepare(c.layer(1));for(const key of ['source','startTime','stretch','enabled','audioEnabled','blendingMode','solo','guideLayer'])result[key]=l[key];};return l;
 }
 function comp(c){
  c.duplicate=()=>{
   if(e.failCopy)throw Error('Injected composition duplicate failure');
   const result=e.project.items.addComp(c.name+' copy',c.width,c.height,c.pixelAspect,c.duration,c.frameRate),pairs=[];
   result.bgColor=c.bgColor.slice();result.comment=c.comment;result.displayStartTime=c.displayStartTime;result.motionBlur=c.motionBlur;result.frameBlending=c.frameBlending;result._workStart=c._workStart;result._workDuration=c._workDuration;
   for(let i=c.numLayers;i>=1;i--){const original=c.layer(i);original.copyToComp(result);const fresh=result.layer(1);
    for(const key of ['name','comment','locked','motionBlur','threeDPerChar','threeDLayer','inPoint','outPoint','label','source','startTime','stretch','enabled','audioEnabled','blendingMode','solo','guideLayer','adjustmentLayer','nullLayer','hasTrackMatte','isTrackMatte','collapseTransformation','preserveTransparency'])fresh[key]=original[key];
    fresh.timeRemapEnabled=original.timeRemapEnabled;pairs.push([original,fresh]);
   }
   for(const [original,fresh] of pairs)fresh.parent=original.parent?(pairs.find(([p])=>p===original.parent)||[])[1]||original.parent:null;
   return result;
  };
  c.bgColor=[.02,.02,.02];c.displayStartTime=0;for(const method of ['add','addShape','addText','addBoxText']){const orig=c.layers[method];c.layers[method]=(...args)=>prepare(orig(...args));}return c;}
 const create=e.project.items.addComp;e.project.items.addComp=(...args)=>comp(create(...args));comp(e.project.activeItem);
 e.shots=(fps=30,width=1920,height=1080)=>{const c=e.project.activeItem;c.frameRate=fps;c.frameDuration=1/fps;c.time=4;c.width=width;c.height=height;const sA=e.project.items.addComp('Source A',width,height,1,10,fps),sB=e.project.items.addComp('Source B',width,height,1,10,fps);const a=c.layers.add(sA),b=c.layers.add(sB);a.name='Outgoing';b.name='Incoming';a.inPoint=0;a.outPoint=4;b.inPoint=4;b.outPoint=9;a.startTime=0;b.startTime=1;return {c,a,b};};return e;
}
module.exports={transitionEnvironment};
