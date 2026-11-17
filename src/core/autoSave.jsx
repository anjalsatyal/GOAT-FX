// Recovery is on by default. AE's native task survives CEP navigation/reloads.
function bcAutoSaveController() {
    var previous=$.global.BokaChodaAutoSave;
    if (previous && previous.version===3) { return previous; }
    if (previous) { try { previous.stop(); } catch (oldError) {} }
    var enabled=false,initialized=false,task=null,generation=new Date().getTime(),saving=false;
    var project=null,bucket=null,boundPath='',lastSaved=0,latest='',failure='',message='Starting recovery protection…',sequence=0;
    function cancel() { generation++;if(task!==null){try{app.cancelTask(task);}catch(e){}task=null;} }
    function pathOf(p) { return p && p.file ? String(p.file.fsName) : ''; }
    function errorText(e) { return String(e.message||e); }
    function root() {
        var parent=new Folder(Folder.userData.fsName+'/BokaChoda');
        if(!parent.exists&&!parent.create())throw new Error('Cannot create the BokaChoda recovery folder. Allow scripts to write files in AE Preferences > Scripting & Expressions.');
        var folder=new Folder(parent.fsName+'/Recovery');
        if(!folder.exists&&!folder.create())throw new Error('Cannot create the Recovery folder. Check folder permissions and available disk space.');
        return folder;
    }
    function hash(text) { var h=0,i;for(i=0;i<text.length;i++)h=(h*31+text.charCodeAt(i))%2147483647;return h.toString(16); }
    function stamp() { var d=new Date();function pad(n,w){var s=String(n);while(s.length<w)s='0'+s;return s;}return d.getFullYear()+pad(d.getMonth()+1,2)+pad(d.getDate(),2)+'-'+pad(d.getHours(),2)+pad(d.getMinutes(),2)+pad(d.getSeconds(),2)+'-'+pad(d.getMilliseconds(),3); }
    function isRecovery(path) { var base=root().fsName+'/';return path.indexOf(base)===0; }
    function bind(p) {
        var current=pathOf(p),base=root(),name,folder;
        if(project===p && boundPath===current && bucket)return;
        project=p;bucket=null;boundPath=current;lastSaved=0;latest='';
        if(current && isRecovery(current)){folder=p.file.parent;}
        else {
            name=current?String(p.file.name).replace(/\.[^.]+$/,'').replace(/[^A-Za-z0-9_-]/g,'_').substr(0,48)+'-'+hash(current):'Untitled-'+stamp()+'-'+(++sequence);
            folder=new Folder(base.fsName+'/'+name);
            while(!current && folder.exists)folder=new Folder(base.fsName+'/'+name+'-'+(++sequence));
        }
        if(!folder.exists&&!folder.create())throw new Error('Cannot create a recovery session folder. Check available disk space.');
        bucket=folder;
    }
    function snapshots(folder) {
        var files=folder.getFiles('Recovery-*.aep'),out=[],i;
        for(i=0;i<files.length;i++)if(files[i] instanceof File && /^Recovery-[0-9-]+\.aep$/.test(files[i].name)&&files[i].length>0)out.push(files[i]);
        out.sort(function(a,b){return a.name<b.name?1:a.name>b.name?-1:0;});return out;
    }
    function copySnapshot(source) {
        var name='Recovery-'+stamp()+'-'+(++sequence)+'.aep',target=new File(bucket.fsName+'/'+name),pending;
        while(target.exists){name='Recovery-'+stamp()+'-'+(++sequence)+'.aep';target=new File(bucket.fsName+'/'+name);}
        pending=new File(bucket.fsName+'/Pending-'+stamp()+'-'+sequence+'.aep');
        if(!source.copy(pending.fsName)||!pending.exists||pending.length<1){try{pending.remove();}catch(cleanupError){}throw new Error('Recovery copy could not be written. Earlier recovery files are retained. Check disk space and permissions.');}
        if(!pending.rename(name)){try{pending.remove();}catch(renameCleanupError){}throw new Error('Recovery copy could not be finalized. Earlier recovery files are retained.');}
        target=new File(bucket.fsName+'/'+name);
        if(!target.exists||target.length<1)throw new Error('Recovery file verification failed. Earlier recovery files are retained.');
        latest=target.fsName;
        // Prune only this plugin's completed snapshots after the new copy is verified.
        var files=snapshots(bucket),i;for(i=20;i<files.length;i++){try{files[i].remove();}catch(pruneError){}}
        return target;
    }
    function checkpoint() {
        var p=app.project,errorMessage='';
        if(!p){message='Protection is on. Waiting for a project.';return;}
        if(p.renderQueue&&p.renderQueue.rendering){message='Protection is on. Recovery will resume when AE is available.';return;}
        var result=runAction('Save Recovery',function(){
            try{
                bind(p);
                // Keep an existing on-disk version before the first overwrite.
                if(p.file&&p.file.exists&&p.file.length>0&&!snapshots(bucket).length)copySnapshot(p.file);
                if(!p.file){p.save(new File(bucket.fsName+'/Untitled-working.aep'));}
                else if(isRecovery(pathOf(p))&&/^Recovery-/.test(p.file.name)){p.save(new File(bucket.fsName+'/Recovered-working.aep'));}
                else {p.save();}
                boundPath=pathOf(p);
                if(!p.file||!p.file.exists||p.file.length<1)throw new Error('AE did not finish saving a project file.');
                copySnapshot(p.file);lastSaved=new Date().getTime();failure='';
                message='Recovery protected · every 10 seconds.';
                if(isRecovery(boundPath))message+=' Working file is in Recovery; use Save As to choose your own location.';
                return true;
            }catch(e){errorMessage=errorText(e);throw e;}
        });
        if(!result)throw new Error(errorMessage||'AE could not save a recovery copy.');
    }
    function schedule(delay) {
        task=app.scheduleTask('if ($.global.BokaChodaAutoSave) { $.global.BokaChodaAutoSave.tick('+generation+'); }',delay||10000,false);
        if(typeof task!=='number')throw new Error('AE could not start the recovery timer.');
    }
    function status() { var current=project===app.project&&boundPath===pathOf(app.project);return {enabled:enabled,interval:10,path:current?boundPath:'',lastSaved:current?lastSaved:0,recoveryPath:current?latest:'',message:enabled&&!current&&!failure?'Recovery protection is on. Waiting for this project’s first checkpoint.':message,error:failure}; }
    function tick(token) {
        if(!enabled||token!==generation||saving)return;task=null;saving=true;
        try{checkpoint();}catch(e){failure=errorText(e);message='Recovery save failed. '+failure+' Retrying in 10 seconds.';}
        finally{saving=false;}
        if(enabled){try{schedule();}catch(e){failure=errorText(e);enabled=false;message='Recovery timer stopped. '+failure;}}
    }
    function start(defer) {
        cancel();initialized=true;enabled=true;failure='';message='Recovery protection is on · every 10 seconds.';
        if(!defer){try{checkpoint();}catch(e){failure=errorText(e);message='Recovery save failed. '+failure+' Retrying in 10 seconds.';}}
        try{schedule(defer?250:10000);}catch(e){enabled=false;failure=errorText(e);message='Recovery timer stopped. '+failure;}
        return status();
    }
    function ensure() { if(!initialized)start(true);return status(); }
    function saveNow() { return start(false); }
    function stop() { cancel();enabled=false;initialized=true;failure='';message='Recovery protection is paused. Click Auto Save to resume.';return status(); }
    function list() {
        var base=root(),folders=base.getFiles(),out=[],i,j,files,f;
        for(i=0;i<folders.length;i++)if(folders[i] instanceof Folder){
            files=snapshots(folders[i]);
            // A completed working file is a fallback if the first copy could not finish.
            if(!files.length)files=folders[i].getFiles('*-working.aep');
            for(j=0;j<files.length;j++){f=files[j];if(f instanceof File&&f.length>0)out.push({id:folders[i].name+'/'+f.name,name:folders[i].name,path:f.fsName,modified:f.modified?f.modified.getTime():0,size:f.length});}
        }
        out.sort(function(a,b){return b.modified-a.modified||(a.id<b.id?1:-1);});return {folder:base.fsName,files:out.slice(0,20)};
    }
    function recoveryFile(id) {
        id=String(id||'');
        if(!/^[A-Za-z0-9_-]+\/(Recovery-[0-9-]+|Untitled-working|Recovered-working)\.aep$/.test(id))throw new Error('Choose a listed BokaChoda recovery copy.');
        var file=new File(root().fsName+'/'+id);if(!file.exists||file.length<1)throw new Error('This recovery copy is no longer available. Refresh the list.');return file;
    }
    function recover(id) {
        var file=recoveryFile(id);
        // AE asks about current unsaved changes before replacing the open project.
        if(app.project&&!app.project.close(CloseOptions.PROMPT_TO_SAVE_CHANGES))return {canceled:true};
        if(!app.open(file))throw new Error('AE could not open this recovery copy. Try an earlier version.');
        project=null;bucket=null;boundPath='';message='Recovery copy opened. Use Save As to choose a project location.';
        ensure();return {canceled:false,message:message};
    }
    $.global.BokaChodaAutoSave={version:3,ensure:ensure,start:function(){return start(false);},saveNow:saveNow,stop:stop,status:status,tick:tick,list:list,recover:recover,openFolder:function(){if(!root().execute())throw new Error('Open the Recovery folder manually: '+root().fsName);return true;}};
    return $.global.BokaChodaAutoSave;
}
