const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {autoSaveEnvironment}=require('./auto-save-mock.cjs');
test('opening the panel arms recovery by default, with a quick first checkpoint and ten-second checks',()=>{
 const e=autoSaveEnvironment();assert(e.call('init').ok);assert.equal(e.call('autoSaveStatus').value.enabled,true);assert.equal([...e.tasks.values()][0].delay,250);assert.equal(e.saves,0);
 e.fire();assert.equal(e.saves,1);assert.equal(e.tasks.size,1);assert.equal([...e.tasks.values()][0].delay,10000);assert.equal([...e.tasks.values()][0].repeat,false);assert(e.call('autoSaveStatus').value.recoveryPath);
});
test('untitled projects are protected without a dialog or manual Cmd+S',()=>{
 const e=autoSaveEnvironment();e.project.file=null;e.project.activeItem=null;e.call('init');e.fire();assert.equal(e.dialogs,0);assert.match(e.project.file.fsName,/Recovery\/Untitled-.*\/Untitled-working.aep$/);assert.equal(e.saves,1);const first=e.call('autoSaveStatus').value.recoveryPath;assert.equal(e.disk.get(first).data,'initial project');
 e.content='ten seconds of new work';e.fire();assert.equal(e.saves,2);const latest=e.call('autoSaveStatus').value.recoveryPath;assert.equal(e.disk.get(latest).data,e.content);assert.equal(e.disk.get(first).data,'initial project');
});
test('named projects save in place with independent immutable recovery versions',()=>{
 const e=autoSaveEnvironment();e.content='new edit';e.call('autoSaveNow');assert.equal(e.project.file.fsName,'/project/edit.aep');assert.equal(e.disk.get('/project/edit.aep').data,'new edit');const files=e.call('autoSaveRecoveries').value.files;assert.equal(files.length,2);assert(files.some(f=>e.disk.get(f.path).data==='initial project'));assert(files.some(f=>e.disk.get(f.path).data==='new edit'));assert.equal(e.begins,e.ends);
});
test('a failed partial project write cannot overwrite the previous completed recovery',()=>{
 const e=autoSaveEnvironment();e.call('autoSaveNow');const good=e.call('autoSaveStatus').value.recoveryPath;e.content='unsaved changes';e.saveError='Disk write failed';e.partialSave=true;e.fire();assert.equal(e.disk.get('/project/edit.aep').data,'broken write');assert.equal(e.disk.get(good).data,'initial project');assert(e.call('autoSaveStatus').value.enabled);assert.match(e.call('autoSaveStatus').value.error,/Disk write failed/);assert.equal(e.tasks.size,1);
});
test('failed copies do not remove good history and retry successfully',()=>{
 const e=autoSaveEnvironment();e.call('autoSaveNow');const good=e.call('autoSaveStatus').value.recoveryPath;e.copyError=true;e.fire();assert(e.disk.has(good));assert(e.call('autoSaveStatus').value.enabled);assert.equal([...e.disk.keys()].filter(p=>p.includes('Pending-')).length,0);e.copyError=false;e.fire();assert.equal(e.call('autoSaveStatus').value.error,'');
});
test('only twenty verified versions per project are retained',()=>{
 const e=autoSaveEnvironment();e.call('autoSaveNow');for(let i=0;i<25;i++){e.content='version '+i;e.fire();}const files=e.call('autoSaveRecoveries').value.files;assert.equal(files.length,20);assert.equal(e.disk.get(files[0].path).data,'version 24');assert.equal([...e.disk.keys()].filter(p=>p.includes('/Recovery-')).length,20);
});
test('a new project or Save As is automatically protected instead of stopping the loop',()=>{
 const e=autoSaveEnvironment();e.call('autoSaveNow');const old=e.call('autoSaveStatus').value.recoveryPath;e.project.file=null;e.content='new untitled';e.fire();assert.equal(e.dialogs,0);assert.equal(e.disk.get(old).data,'initial project');assert.match(e.project.file.name,/Untitled-working/);e.project.file=new e.File('/project/save-as.aep');e.content='renamed project';e.fire();assert(e.call('autoSaveStatus').value.enabled);assert.equal(e.disk.get(e.call('autoSaveStatus').value.recoveryPath).data,'renamed project');
});
test('host reload keeps one timer; a simulated crash leaves recoverable copies on disk',()=>{
 const e=autoSaveEnvironment();e.call('init');e.fire();const controller=e.context.$.global.BokaChodaAutoSave;e.load();e.call('init');assert.equal(e.context.$.global.BokaChodaAutoSave,controller);assert.equal(e.tasks.size,1);const good=e.call('autoSaveStatus').value.recoveryPath;
 e.tasks.clear();e.context.$.global={};e.project.file=null;e.load();const files=e.call('autoSaveRecoveries').value.files;assert(files.some(f=>f.path===good));e.call('init');assert(e.call('autoSaveStatus').value.enabled);
});
test('Pause cancels stale callbacks and Save now resumes automatic protection',()=>{const e=autoSaveEnvironment();e.call('init');const stale=[...e.tasks.values()][0];e.call('autoSaveStop');e.call('init');assert.equal(e.tasks.size,0);vm.runInContext(stale.script,e.context);assert.equal(e.saves,0);e.call('autoSaveNow');assert.equal(e.saves,1);assert.equal(e.tasks.size,1);});
test('rendering defers a checkpoint without turning protection off',()=>{const e=autoSaveEnvironment();e.call('init');e.project.renderQueue.rendering=true;e.fire();assert.equal(e.saves,0);assert.equal(e.tasks.size,1);e.project.renderQueue.rendering=false;e.fire();assert.equal(e.saves,1);});
test('recovering prompts about current changes, rejects path traversal, and preserves the opened snapshot',()=>{
 const e=autoSaveEnvironment();e.call('autoSaveNow');const file=e.call('autoSaveRecoveries').value.files[0];e.cancelClose=true;assert(e.call('autoSaveRecover',{id:file.id}).value.canceled);assert(!e.opened);assert.equal(e.call('autoSaveRecover',{id:'../edit.aep'}).ok,false);e.cancelClose=false;assert.equal(e.call('autoSaveRecover',{id:file.id}).value.canceled,false);e.content='working from recovery';e.fire();assert.equal(e.disk.get(file.path).data,'initial project');assert.equal(e.project.file.name,'Recovered-working.aep');assert.equal(e.disk.get(e.call('autoSaveStatus').value.recoveryPath).data,e.content);
});
test('recovery storage and timer errors are visible rather than claiming protection',()=>{
 const e=autoSaveEnvironment();e.folderError=true;e.call('init');e.fire();assert.match(e.call('autoSaveStatus').value.error,/folder/);assert.equal(e.saves,0);e.folderError=false;e.fire();assert.equal(e.call('autoSaveStatus').value.error,'');
 const broken=autoSaveEnvironment();broken.scheduleError=true;broken.call('init');assert.equal(broken.call('autoSaveStatus').value.enabled,false);assert.match(broken.call('autoSaveStatus').value.error,/Timer unavailable/);
});

test('a failed final rename retains good history and cleans up its staged copy',()=>{const e=autoSaveEnvironment();e.call('autoSaveNow');const good=e.call('autoSaveStatus').value.recoveryPath;e.renameError=true;e.fire();assert(e.disk.has(good));assert.equal([...e.disk.keys()].filter(p=>p.includes('Pending-')).length,0);assert.match(e.call('autoSaveStatus').value.error,/finalized/);});
