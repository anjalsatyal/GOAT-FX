const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {autoSaveEnvironment}=require('./auto-save-mock.cjs');
test('Auto Save starts automatically with ten seconds as its default interval',()=>{const e=autoSaveEnvironment();e.call('init');assert(e.call('autoSaveStatus').value.enabled);assert.equal([...e.tasks.values()][0].delay,250);e.fire();assert.equal(e.saves,1);assert.equal([...e.tasks.values()][0].delay,10000);assert.equal([...e.tasks.values()][0].repeat,false);});
test('a stale project file handle keeps the panel and Auto Save timer available', () => {
 const e = autoSaveEnvironment();
 const saved = e.call('autoSaveNow').value;
 const file = e.project.file;
 let switching = true;
 Object.defineProperty(e.project, 'file', {get() {
  if (switching) throw new ReferenceError('Object is invalid');
  return file;
 }});
 assert(e.call('init').ok);
 const state = e.call('autoSaveStatus').value;
 assert.equal(state.enabled, true);
 assert.equal(state.path, '');
 assert.equal(state.lastSaved, 0);
 assert.match(state.message, /switching projects/);
 assert.equal(e.tasks.size, 1);
 switching = false;
 assert.equal(e.call('autoSaveStatus').value.path, saved.path);
});
test('the same named project file is overwritten without backup copies',()=>{const e=autoSaveEnvironment();e.call('autoSaveNow');for(let i=0;i<25;i++){e.content='edit '+i;e.fire();}assert.equal(e.saves,26);assert.equal(e.copies,0);assert.equal(e.disk.size,1);assert.equal(e.disk.get('/project/edit.aep').data,'edit 24');assert.equal(e.begins,e.ends);});
test('untitled projects get one file without a dialog, reused on every save',()=>{const e=autoSaveEnvironment();e.project.file=null;e.project.activeItem=null;e.call('init');e.fire();const path=e.project.file.fsName;assert.match(path,/\/AutoSave\/Untitled-.*\.aep$/);for(let i=0;i<5;i++){e.content='untitled edit '+i;e.fire();assert.equal(e.project.file.fsName,path);}assert.equal(e.dialogs,0);assert.equal(e.copies,0);assert.equal([...e.disk.keys()].filter(p=>p.includes('/AutoSave/')).length,1);assert.equal(e.disk.get(path).data,e.content);});
test('choosing three seconds replaces the old timer immediately',()=>{const e=autoSaveEnvironment();e.call('init');e.fire();const old=[...e.tasks.values()][0];const r=e.call('autoSaveInterval',{seconds:3});assert(r.ok);assert.equal(r.value.interval,3);assert.equal(e.tasks.size,1);assert.equal([...e.tasks.values()][0].delay,3000);const before=e.saves;vm.runInContext(old.script,e.context);assert.equal(e.saves,before);e.fire();assert.equal(e.saves,before+1);assert.equal([...e.tasks.values()][0].delay,3000);});
test('the interval is remembered across host reloads and new AE sessions',()=>{const e=autoSaveEnvironment();e.call('init');e.call('autoSaveInterval',{seconds:3});e.load();e.call('init');assert.equal(e.call('autoSaveStatus').value.interval,3);assert.equal(e.tasks.size,1);e.tasks.clear();e.context.$.global={};e.load();e.call('init');assert.equal(e.call('autoSaveStatus').value.interval,3);e.fire();assert.equal([...e.tasks.values()][0].delay,3000);});
test('invalid intervals do not change the active setting or timer',()=>{const e=autoSaveEnvironment();e.call('init');for(const seconds of [0,-3,1.5,3601,'bad',null]){assert.equal(e.call('autoSaveInterval',{seconds}).ok,false);assert.equal(e.call('autoSaveStatus').value.interval,10);assert.equal(e.tasks.size,1);}for(const seconds of [1,3,30,3600])assert.equal(e.call('autoSaveInterval',{seconds}).value.interval,seconds);});
test('Pause cancels stale callbacks and changing the interval does not resume it',()=>{const e=autoSaveEnvironment();e.call('init');const old=[...e.tasks.values()][0];e.call('autoSaveStop');e.call('autoSaveInterval',{seconds:3});e.call('init');assert.equal(e.tasks.size,0);vm.runInContext(old.script,e.context);assert.equal(e.saves,0);e.call('autoSaveNow');assert.equal(e.saves,1);assert.equal([...e.tasks.values()][0].delay,3000);});
test('new projects and Save As continue saving in place at the selected interval',()=>{const e=autoSaveEnvironment();e.call('autoSaveNow');e.call('autoSaveInterval',{seconds:3});e.project.file=null;e.content='new project';e.fire();const untitled=e.project.file.fsName;e.project.file=new e.File('/project/save-as.aep');e.content='saved as';e.fire();assert.equal(e.project.file.fsName,'/project/save-as.aep');assert.equal(e.disk.get(untitled).data,'new project');assert.equal(e.disk.get('/project/save-as.aep').data,'saved as');assert.equal(e.copies,0);assert.equal([...e.tasks.values()][0].delay,3000);});
test('rendering defers saves while retaining the selected timer',()=>{const e=autoSaveEnvironment();e.call('init');e.call('autoSaveInterval',{seconds:3});e.project.renderQueue.rendering=true;e.fire();assert.equal(e.saves,0);assert.equal([...e.tasks.values()][0].delay,3000);e.project.renderQueue.rendering=false;e.fire();assert.equal(e.saves,1);});
test('failures are reported and retried at the selected interval',()=>{const e=autoSaveEnvironment();e.call('autoSaveNow');e.call('autoSaveInterval',{seconds:3});e.saveError='Disk full';e.fire();assert.match(e.call('autoSaveStatus').value.error,/Disk full/);assert.equal([...e.tasks.values()][0].delay,3000);e.saveError='';e.fire();assert.equal(e.call('autoSaveStatus').value.error,'');assert.equal(e.saves,2);});
test('snapshot recovery commands are no longer exposed',()=>{const e=autoSaveEnvironment();assert.equal(e.call('autoSaveRecoveries').ok,false);assert.equal(e.call('autoSaveRecover',{id:'anything'}).ok,false);});


test('automatic checks skip clean projects without an undo group, while manual Save still writes',()=>{const e=autoSaveEnvironment();e.project.dirty=false;e.call('init');e.fire();assert.equal(e.saves,0);assert.equal(e.begins,0);assert.match(e.call('autoSaveStatus').value.message,/All changes saved/);e.project.dirty=true;e.fire();assert.equal(e.saves,1);e.project.dirty=false;e.fire();assert.equal(e.saves,1);e.call('autoSaveNow');assert.equal(e.saves,2);});
test('untitled projects save even if the dirty flag is false',()=>{const e=autoSaveEnvironment();e.project.file=null;e.project.dirty=false;e.call('init');e.fire();assert.equal(e.saves,1);assert(e.project.file);});
test('scripting progress is suppressed only for the save, and the previous setting is restored',()=>{for(const previous of [false,true]){const e=autoSaveEnvironment();e.context.app.disableScriptingProgressDialog=previous;e.call('autoSaveNow');assert.deepEqual(e.progressDuringSave,[true]);assert.equal(e.context.app.disableScriptingProgressDialog,previous);e.saveError='Disk full';e.fire();assert.equal(e.context.app.disableScriptingProgressDialog,previous);assert.match(e.call('autoSaveStatus').value.error,/Disk full/);}});
test('hosts without the scripting progress setting still save normally',()=>{const e=autoSaveEnvironment();e.call('autoSaveNow');assert.equal(e.saves,1);assert.equal('disableScriptingProgressDialog' in e.context.app,false);});


test('saving never opens/closes undo groups, even if AE resets undo during Save',()=>{const e=autoSaveEnvironment();e.clearUndoOnSave=true;assert(e.call('autoSaveNow').ok);e.fire();assert.equal(e.saves,2);assert.equal(e.begins,0);assert.equal(e.ends,0);assert.equal(e.nativeUndoDepth,0);assert.equal(e.call('autoSaveStatus').value.error,'');});
test('timer callbacks defer during plugin edits and save only after the undo group closes',()=>{
 const e=autoSaveEnvironment();e.call('init');const layers=e.project.activeItem.layers,original=layers.addText;
 layers.addText=function(){assert.equal(e.nativeUndoDepth,1);e.fire();assert.equal(e.saves,0);return original.apply(this,arguments);};
 assert(e.call('action',{id:'Add Text Layer',text:'Edited'}).ok);assert.equal(e.begins,1);assert.equal(e.ends,1);assert.equal(e.tasks.size,1);e.fire();assert.equal(e.saves,1);assert.equal(e.begins,1);assert.equal(e.ends,1);
});
test('a hot host reload shares edit-depth state with the existing save controller',()=>{
 const e=autoSaveEnvironment();e.call('init');e.load();const layers=e.project.activeItem.layers,original=layers.addText;
 layers.addText=function(){e.fire();assert.equal(e.saves,0);return original.apply(this,arguments);};
 assert(e.call('action',{id:'Add Text Layer',text:'Edited'}).ok);e.fire();assert.equal(e.saves,1);assert.equal(e.nativeUndoDepth,0);
});
test('upgrading the unsafe timer pauses it until AE restarts',()=>{
 const e=autoSaveEnvironment();let stopped=false;e.context.$.global.GoatFXAutoSave={version:5,stop(){stopped=true;}};e.call('init');assert(stopped);let state=e.call('autoSaveStatus').value;assert.equal(state.enabled,false);assert.equal(state.restartRequired,true);assert.equal(e.tasks.size,0);e.call('autoSaveNow');assert.equal(e.saves,0);assert.equal(e.call('autoSaveStatus').value.enabled,false);
 e.context.$.global={};e.load();e.call('init');state=e.call('autoSaveStatus').value;assert.equal(state.restartRequired,false);assert.equal(state.enabled,true);
});
