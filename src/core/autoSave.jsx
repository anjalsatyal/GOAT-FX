// Save the current project in place. AE owns the user-selected interval timer.
function bcAutoSaveController() {
    var version=8;
    var current=$.global.GoatFXAutoSave;
    var previous=current||$.global[["Edit","Suite","AutoSave"].join("")]||$.global[PREVIOUS_PANEL_NAMES[1]+"AutoSave"];
    if(current&&current.version===version)return current;
    var restartRequired=!!previous;
    if(previous){
        try{
            var stopped=previous.stop();
            if(previous===current&&(current.version===6||current.version===7))restartRequired=stopped.restartRequired;
        }catch(oldError){}
    }
    var enabled=false,task=null,generation=new Date().getTime(),saving=false;
    var project=null,boundPath='',lastSaved=0,failure='',message='Auto Save is paused. Click Auto Save to resume.';
    if(restartRequired)message='Auto Save is paused after the safety update. Save manually and restart After Effects before resuming.';
    var interval=Number(loadSetting('autoSave.interval','10'));
    if(!isFinite(interval)||interval<1||interval>3600||Math.floor(interval)!==interval)interval=10;
    function cancel(){generation++;if(task!==null){try{app.cancelTask(task);}catch(e){}task=null;}}
    function pathOf(p){return p&&p.file?String(p.file.fsName):'';}
    function errorText(e){return String(e.message||e);}
    function folder(){
        var parent=new Folder(Folder.userData.fsName+'/GOAT FX');
        if(!parent.exists&&!parent.create())throw new Error('Cannot create the Auto Save folder. Allow scripts to write files in AE Preferences > Scripting & Expressions.');
        var target=new Folder(parent.fsName+'/AutoSave');
        if(!target.exists&&!target.create())throw new Error('Cannot create the Auto Save folder. Check disk space and permissions.');
        return target;
    }
    function quietSave(fn){
        var previousProgress,supported=false;
        try{if(typeof app.disableScriptingProgressDialog==='boolean'){previousProgress=app.disableScriptingProgressDialog;app.disableScriptingProgressDialog=true;supported=true;}}catch(progressError){}
        try{return fn();}finally{if(supported){try{app.disableScriptingProgressDialog=previousProgress;}catch(restoreError){}}}
    }
    function write(force){
        var p=app.project,errorMessage='';
        if(!p){message='Auto Save is on. Waiting for a project.';return;}
        if(!p.file){failure='';return;}
        if(isUndoActionRunning()){message='Auto Save is waiting for the current edit to finish.';return;}
        if(p.renderQueue&&p.renderQueue.rendering){message='Auto Save is on. Waiting for AE to finish rendering.';return;}
        // A timer check must not rewrite a clean project or open an undo group.
        var unchanged=false;try{unchanged=p.dirty===false;}catch(dirtyError){}
        if(!force&&!failure&&unchanged&&p.file&&p.file.exists&&p.file.length>0){
            if(project!==p||boundPath!==pathOf(p)){project=p;boundPath=pathOf(p);lastSaved=p.file.modified?p.file.modified.getTime():0;}
            message='All changes saved · checking every '+interval+' seconds.';return;
        }
        var result=quietSave(function(){return runAction('Auto Save Project',function(){
            try{
                p.save();
                if(!p.file||!p.file.exists||p.file.length<1)throw new Error('AE did not finish saving the project file.');
                project=p;boundPath=pathOf(p);lastSaved=new Date().getTime();failure='';
                message='Project saved · every '+interval+' seconds.';
                return true;
            }catch(e){errorMessage=errorText(e);throw e;}
        },{undo:false});});
        if(!result)throw new Error(errorMessage||'AE could not save the project.');
    }
    function schedule(){
        task=app.scheduleTask('if ($.global.GoatFXAutoSave) { $.global.GoatFXAutoSave.tick('+generation+','+version+'); }',interval*1000,false);
        if(typeof task!=='number')throw new Error('AE could not start the Auto Save timer.');
    }
    function scheduleOrPause(){
        try{schedule();}catch(e){failure=errorText(e);enabled=false;message='Auto Save timer stopped. '+failure;}
    }
    function status(){
        var current=false,untitled=false,unavailable=false;
        try {
            var activeProject=app.project;
            var activePath=pathOf(activeProject);
            untitled=!!activeProject&&!activePath;
            current=!!activePath&&project===activeProject&&boundPath===activePath;
        } catch (projectError) { unavailable=true; }
        var detail=message;
        if(enabled&&untitled&&!failure){
            detail='Save this project once with Cmd+S. Auto Save will then use that file.';
        }else if(enabled&&!current&&!failure&&!isUndoActionRunning()){
            detail=unavailable?'Auto Save is on. Waiting for After Effects to finish switching projects.':'Auto Save is on · checking every '+interval+' seconds.';
        }
        return {enabled:enabled,restartRequired:restartRequired,waitingForFirstSave:enabled&&untitled,interval:interval,path:current?boundPath:'',lastSaved:current?lastSaved:0,message:detail,error:failure};
    }
    function tick(token,taskVersion){
        if(!enabled||taskVersion!==version||token!==generation||saving)return;task=null;saving=true;
        try{write(false);}catch(e){failure=errorText(e);message='Auto Save failed. '+failure+' Retrying in '+interval+' seconds.';}
        finally{saving=false;}
        if(enabled)scheduleOrPause();
    }
    function start(){
        if(restartRequired){enabled=false;message='Auto Save is paused after the safety update. Save manually and restart After Effects before resuming.';return status();}
        saveSetting('autoSave.enabled','true');
        cancel();enabled=true;failure='';message='Auto Save is on · every '+interval+' seconds.';
        try{write(true);}catch(e){failure=errorText(e);message='Auto Save failed. '+failure+' Retrying in '+interval+' seconds.';}
        scheduleOrPause();
        return status();
    }
    function setIntervalSeconds(value){
        var seconds=Number(value);
        if(!isFinite(seconds)||seconds<1||seconds>3600||Math.floor(seconds)!==seconds)throw new Error('Choose a whole number from 1 to 3600 seconds.');
        var remembered=saveSetting('autoSave.interval',String(seconds));interval=seconds;
        if(enabled){cancel();try{schedule();}catch(e){enabled=false;failure=errorText(e);}}
        message=restartRequired?'Save manually and restart After Effects before resuming Auto Save.':enabled?'Auto Save is on · every '+interval+' seconds.':'Auto Save is paused.';
        if(failure)message+=' '+failure;
        if(!remembered)message+=' This interval is applied for this session only.';
        return status();
    }
    function stop(){cancel();enabled=false;failure='';saveSetting('autoSave.enabled','false');message='Auto Save is paused. Click Auto Save to resume.';return status();}
    $.global.GoatFXAutoSave={version:version,start:start,saveNow:start,stop:stop,status:status,tick:tick,setInterval:setIntervalSeconds,openFolder:function(){if(!folder().execute())throw new Error('Open the Auto Save folder manually: '+folder().fsName);return true;}};
    // Check after the selected interval so opening the panel does not force a write.
    if(!restartRequired&&loadSetting('autoSave.enabled','true')!=='false'){enabled=true;scheduleOrPause();}
    return $.global.GoatFXAutoSave;
}
