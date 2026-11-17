const fs=require('node:fs'),vm=require('node:vm');
const {makeEnvironment}=require('./ae-mock.cjs');
function autoSaveEnvironment(){
 const e=makeEnvironment();e.context.$.global={};e.saves=0;e.dialogs=0;e.tasks=new Map();e.nextTask=0;
 e.project.file={fsName:'/project/edit.aep'};e.project.renderQueue={rendering:false};
 e.project.save=()=>{if(e.saveError)throw Error(e.saveError);e.saves++;};
 e.project.saveWithDialog=()=>{e.dialogs++;if(e.cancelSave)return false;e.project.file={fsName:'/project/new.aep'};e.project.save();return true;};
 e.context.app.scheduleTask=(script,delay,repeat)=>{if(e.scheduleError)throw Error('Timer unavailable');const id=++e.nextTask;e.tasks.set(id,{script,delay,repeat});return id;};
 e.context.app.cancelTask=id=>e.tasks.delete(id);
 e.load=()=>vm.runInContext(fs.readFileSync('dist/cep/BokaChoda/host.jsx','utf8'),e.context);e.load();
 e.call=command=>JSON.parse(e.context.$.global.BokaChodaCEP.dispatch(encodeURIComponent(JSON.stringify({command}))));
 e.fire=()=>{const [id,task]=e.tasks.entries().next().value;e.tasks.delete(id);vm.runInContext(task.script,e.context);};
 return e;
}
module.exports={autoSaveEnvironment};
