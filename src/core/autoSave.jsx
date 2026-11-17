// A host-side timer keeps saving even when the user changes CEP workspaces.
function bcAutoSaveController() {
    if ($.global.BokaChodaAutoSave) { return $.global.BokaChodaAutoSave; }
    var enabled=false, task=null, generation=0, project=null, path='', lastSaved=0, message='Auto Save is off.', failure='', saving=false;
    function cancel() {
        generation++;
        if (task!==null) { try { app.cancelTask(task); } catch (error) {} task=null; }
    }
    function stop(reason) { cancel();enabled=false;project=null;path='';message=reason||'Auto Save is off.';return status(); }
    function checkProject() {
        if (enabled && (!app.project || app.project!==project || !app.project.file || String(app.project.file.fsName)!==path)) {
            stop('Auto Save stopped: the project changed. Click Auto Save to enable it for this project.');
        }
    }
    function status() {
        checkProject();
        return {enabled:enabled,interval:10,path:path,lastSaved:lastSaved,message:message,error:failure};
    }
    function write(p,prompt) {
        var errorMessage='';
        var result=runAction('Save Project',function () {
            try {
                // Saving a project works even when no composition is active.
                if (!p) { throw new Error('Open a project first.'); }
                if (!p.file) {
                    if (!prompt) { throw new Error('Save the project first, then enable Auto Save.'); }
                    if (!p.saveWithDialog() || !p.file) { return {canceled:true}; }
                } else { p.save(); }
                return {canceled:false};
            } catch (error) { errorMessage=String(error.message||error);throw error; }
        });
        if (!result) { throw new Error(errorMessage||'The project could not be saved.'); }
        return result;
    }
    function schedule() {
        var token=generation;
        task=app.scheduleTask('if ($.global.BokaChodaAutoSave) { $.global.BokaChodaAutoSave.tick('+token+'); }',10000,false);
        if (typeof task!=='number') { throw new Error('After Effects could not start the Auto Save timer.'); }
    }
    function start() {
        stop();failure='';lastSaved=0;
        try {
            var p=app.project,result=write(p,true);
            if (result.canceled) { message='Save canceled. Auto Save is off.';return status(); }
            project=p;path=String(p.file.fsName);lastSaved=new Date().getTime();enabled=true;
            message='Project saved. Auto Save is on · every 10 seconds.';schedule();
        } catch (error) { failure=String(error.message||error);stop('Auto Save is off. '+failure); }
        return status();
    }
    function tick(token) {
        if (!enabled || token!==generation || saving) { return; }
        task=null;checkProject();if (!enabled) { return; }
        saving=true;
        try {
            // AE runs tasks when it is available; do not save during a render.
            if (!(project.renderQueue && project.renderQueue.rendering)) {
                write(project,false);lastSaved=new Date().getTime();message='Project saved. Auto Save is on · every 10 seconds.';
            }
            schedule();
        } catch (error) { failure=String(error.message||error);stop('Auto Save stopped. '+failure); }
        finally { saving=false; }
    }
    $.global.BokaChodaAutoSave={start:start,stop:function(){failure='';return stop();},status:status,tick:tick};
    return $.global.BokaChodaAutoSave;
}
