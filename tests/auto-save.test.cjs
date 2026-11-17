const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {autoSaveEnvironment}=require('./auto-save-mock.cjs');
test('Auto Save starts off and performs no background write without an explicit click',()=>{const e=autoSaveEnvironment();assert.equal(e.call('autoSaveStatus').value.enabled,false);assert.equal(e.saves,0);assert.equal(e.tasks.size,0);});
test('saved projects save immediately and use one ten-second native task at a time',()=>{
 const e=autoSaveEnvironment();e.project.activeItem=null;assert(e.call('autoSaveStart').value.enabled);assert.equal(e.saves,1);assert.equal(e.dialogs,0);
 for(let i=0;i<3;i++){assert.equal(e.tasks.size,1);const task=[...e.tasks.values()][0];assert.equal(task.delay,10000);assert.equal(task.repeat,false);e.fire();assert.equal(e.saves,i+2);}
 assert.equal(e.begins,e.ends);
});
test('unsaved projects ask for their first save before starting the timer',()=>{const e=autoSaveEnvironment();e.project.file=null;assert(e.call('autoSaveStart').value.enabled);assert.equal(e.dialogs,1);assert.equal(e.saves,1);e.fire();assert.equal(e.saves,2);assert.equal(e.dialogs,1);});
test('canceling the first save leaves Auto Save off with no scheduled tasks',()=>{const e=autoSaveEnvironment();e.project.file=null;e.cancelSave=true;const state=e.call('autoSaveStart').value;assert.equal(state.enabled,false);assert.match(state.message,/canceled/i);assert.equal(e.tasks.size,0);assert.equal(e.saves,0);});
test('Stop cancels the timer and stale queued callbacks cannot save',()=>{const e=autoSaveEnvironment();e.call('autoSaveStart');const task=[...e.tasks.values()][0];assert.equal(e.call('autoSaveStop').value.enabled,false);assert.equal(e.tasks.size,0);vm.runInContext(task.script,e.context);assert.equal(e.saves,1);});
test('restarting does not duplicate timers or accept callbacks from the old run',()=>{const e=autoSaveEnvironment();e.call('autoSaveStart');const old=[...e.tasks.values()][0];e.call('autoSaveStart');assert.equal(e.tasks.size,1);vm.runInContext(old.script,e.context);assert.equal(e.saves,2);e.fire();assert.equal(e.saves,3);});
test('switching projects or using Save As stops without saving the new project',()=>{
 for(const change of [e=>e.context.app.project={file:{fsName:'/project/other.aep'}},e=>e.project.file=null,e=>e.project.file={fsName:'/project/renamed.aep'}]){
  const e=autoSaveEnvironment();e.call('autoSaveStart');change(e);e.fire();assert.equal(e.saves,1);assert.equal(e.tasks.size,0);assert.equal(e.call('autoSaveStatus').value.enabled,false);assert.equal(e.dialogs,0);
 }
});
test('checking status cancels a timer immediately after the project changes',()=>{const e=autoSaveEnvironment();e.call('autoSaveStart');e.project.file=null;assert.equal(e.call('autoSaveStatus').value.enabled,false);assert.equal(e.tasks.size,0);});
test('rendering skips the write and schedules the next check',()=>{const e=autoSaveEnvironment();e.call('autoSaveStart');e.project.renderQueue.rendering=true;e.fire();assert.equal(e.saves,1);assert.equal(e.tasks.size,1);e.project.renderQueue.rendering=false;e.fire();assert.equal(e.saves,2);});
test('save failures stop the loop and preserve the useful error',()=>{const e=autoSaveEnvironment();e.call('autoSaveStart');e.saveError='Disk is full';e.fire();const state=e.call('autoSaveStatus').value;assert.equal(state.enabled,false);assert.match(state.error,/Disk is full/);assert.equal(e.tasks.size,0);assert.equal(e.begins,e.ends);});
test('initial save and scheduling failures never leave Auto Save enabled',()=>{for(const kind of ['saveError','scheduleError']){const e=autoSaveEnvironment();e[kind]='Cannot save';assert.equal(e.call('autoSaveStart').value.enabled,false);assert.equal(e.tasks.size,0);}});
test('host reload keeps the existing timer and exposes its stop control',()=>{const e=autoSaveEnvironment();e.call('autoSaveStart');const controller=e.context.$.global.BokaChodaAutoSave;e.load();assert.equal(e.call('autoSaveStatus').value.enabled,true);assert.equal(e.context.$.global.BokaChodaAutoSave,controller);assert.equal(e.tasks.size,1);e.fire();assert.equal(e.saves,2);e.call('autoSaveStop');assert.equal(e.tasks.size,0);});
