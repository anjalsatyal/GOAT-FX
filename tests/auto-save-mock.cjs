const fs=require('node:fs'),vm=require('node:vm');
const {makeEnvironment}=require('./ae-mock.cjs');
function autoSaveEnvironment(){
 const e=makeEnvironment();e.context.$.global={};e.saves=0;e.dialogs=0;e.copies=0;e.tasks=new Map();e.nextTask=0;e.disk=new Map();e.dirs=new Set(['/userData','/project']);e.clock=Date.now();e.content='initial project';
 function File(path){if(!(this instanceof File))return new File(path);this.fsName=String(path);}
 Object.defineProperties(File.prototype,{name:{get(){return this.fsName.split('/').pop();}},parent:{get(){return new Folder(this.fsName.slice(0,this.fsName.lastIndexOf('/')));}},exists:{get(){return e.disk.has(this.fsName);}},length:{get(){return (e.disk.get(this.fsName)?.data||'').length;}},modified:{get(){return new Date(e.disk.get(this.fsName)?.modified||0);}}});
 File.prototype.copy=function(path){e.copies++;if(e.copyError){e.disk.set(path,{data:'',modified:++e.clock});return false;}const f=e.disk.get(this.fsName);if(!f)return false;e.disk.set(path,{data:f.data,modified:++e.clock});return true;};
 File.prototype.rename=function(name){if(e.renameError)return false;const path=this.parent.fsName+'/'+name;if(e.disk.has(path))return false;const f=e.disk.get(this.fsName);if(!f)return false;e.disk.delete(this.fsName);e.disk.set(path,f);this.fsName=path;return true;};
 File.prototype.remove=function(){return e.disk.delete(this.fsName);};
 function Folder(path){if(!(this instanceof Folder))return new Folder(path);this.fsName=String(path);}
 Object.defineProperties(Folder.prototype,{name:{get(){return this.fsName.split('/').pop();}},exists:{get(){return e.dirs.has(this.fsName);}}});
 Folder.prototype.create=function(){if(e.folderError)return false;e.dirs.add(this.fsName);return true;};
 Folder.prototype.execute=function(){e.openedFolder=this.fsName;return true;};
 Folder.prototype.getFiles=function(pattern){const prefix=this.fsName+'/';let paths=[...e.dirs].filter(p=>p.startsWith(prefix)&&!p.slice(prefix.length).includes('/')).map(p=>new Folder(p));paths=paths.concat([...e.disk.keys()].filter(p=>p.startsWith(prefix)&&!p.slice(prefix.length).includes('/')).map(p=>new File(p)));if(!pattern)return paths;const re=new RegExp('^'+pattern.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*')+'$');return paths.filter(f=>re.test(f.name));};
 Folder.userData=new Folder('/userData');e.context.File=File;e.context.Folder=Folder;e.context.CloseOptions={PROMPT_TO_SAVE_CHANGES:2};e.File=File;
 const textLayers=e.project.activeItem.layers,addText=textLayers.addText;
 textLayers.addText=function(){const layer=addText.apply(this,arguments);for(const name of ['ADBE Anchor Point','ADBE Position']){const prop=layer.property('ADBE Transform Group').property(name);prop.value=prop.value.slice(0,2);}return layer;};
 e.project.file=new File('/project/edit.aep');e.disk.set(e.project.file.fsName,{data:'initial project',modified:++e.clock});e.project.renderQueue={rendering:false};
 e.progressDuringSave=[];e.project.save=file=>{if(e.clearUndoOnSave)e.nativeUndoDepth=0;e.progressDuringSave.push(e.context.app.disableScriptingProgressDialog);if(e.saveError){if(e.partialSave)e.disk.set(e.project.file.fsName,{data:'broken write',modified:++e.clock});throw Error(e.saveError);}if(file)e.project.file=file;if(!e.project.file)throw Error('Save dialog would be required');e.saves++;e.disk.set(e.project.file.fsName,{data:e.content,modified:++e.clock});};
 e.project.saveWithDialog=()=>{e.dialogs++;throw Error('Recovery must never show a first-save dialog');};
 e.project.close=()=>!e.cancelClose;e.context.app.open=file=>{e.opened=file.fsName;e.project.file=file;return e.project;};
 e.context.app.scheduleTask=(script,delay,repeat)=>{if(e.scheduleError)throw Error('Timer unavailable');const id=++e.nextTask;e.tasks.set(id,{script,delay,repeat});return id;};
 e.context.app.cancelTask=id=>e.tasks.delete(id);
 e.nativeUndoDepth=0;const begin=e.context.app.beginUndoGroup,end=e.context.app.endUndoGroup;
 e.context.app.beginUndoGroup=()=>{e.nativeUndoDepth++;begin();};
 e.context.app.endUndoGroup=()=>{if(e.nativeUndoDepth<1)throw Error('Undo group mismatch');e.nativeUndoDepth--;end();};
 e.load=()=>vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);e.load();
 e.call=(command,args={})=>JSON.parse(e.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));
 e.fire=()=>{const [id,task]=e.tasks.entries().next().value;e.tasks.delete(id);vm.runInContext(task.script,e.context);};
 return e;
}
module.exports={autoSaveEnvironment};
