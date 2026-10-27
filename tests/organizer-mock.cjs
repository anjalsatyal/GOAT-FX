const {makeEnvironment}=require('./ae-mock.cjs');
let id=10000;
function organizerEnvironment(){
 const env=makeEnvironment();
 function parent(item){if(item._layers)Object.defineProperty(item,'usedIn',{get:()=>env.items.filter(c=>c._layers&&c._layers.some(l=>l.source===item)),configurable:true});item._parent=env.project.rootFolder;Object.defineProperty(item,'parentFolder',{get(){return this._parent;},set(value){if(env.failMove===this.name){env.failMove=null;throw Error('Injected move failure');}if(!value)throw Error('Missing folder');this._parent=value;},configurable:true});return item;}
 class FolderItem {constructor(name){this.id=id++;this.name=name;this.comment='';parent(this);}get numItems(){return env.items.filter(i=>i.parentFolder===this).length;}remove(){if(this.numItems)throw Error('Refuse recursive deletion');env.items.splice(env.items.indexOf(this),1);}}
 class SolidSource {}
 class FootageItem {constructor(name,options={}){Object.assign(this,{id:id++,name,comment:'',file:{name},hasAudio:false,hasVideo:true,footageMissing:false,mainSource:{isStill:false}},options);parent(this);}remove(){env.items.splice(env.items.indexOf(this),1);}}
 const root=new FolderItem('Root');env.project.rootFolder=root;env.items.forEach(parent);
 const addComp=env.project.items.addComp;env.project.items.addComp=(...args)=>parent(addComp(...args));
 env.project.items.addFolder=name=>{const f=new FolderItem(name);env.items.push(f);return f;};env.project.item=i=>env.items[i-1];Object.defineProperty(env.project,'numItems',{get:()=>env.items.length});
 Object.assign(env.context,{FolderItem,FootageItem,SolidSource});
 env.footage=(name,o)=>{const item=new FootageItem(name,o);env.items.push(item);return item;};env.folder=(name,p=root)=>{const f=env.project.items.addFolder(name);f.parentFolder=p;return f;};return env;
}
module.exports={organizerEnvironment};
