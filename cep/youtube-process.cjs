/* Node-only downloader. Untrusted URLs and titles never enter shell commands. */
'use strict';
var cp = require('child_process'), fs = require('fs'), path = require('path');
var fsp = fs.promises;
function validateUrl(value) {
  var url, message = 'Enter a YouTube video, Instagram video post/Reel, or TikTok video URL.';
  try { url = new URL(String(value).trim()); } catch (e) { throw new Error(message); }
  var host = url.hostname, route = url.pathname;
  var youtube = /^(www\.|m\.|music\.)?youtube\.com$|^youtu\.be$/.test(host);
  var instagram = /^(www\.|m\.)?instagram\.com$/.test(host) && /^\/(?:p\/|reels?\/|share\/reel\/)[A-Za-z0-9_-]+\/?$/.test(route);
  var tiktok = /^(www\.|m\.)?tiktok\.com$/.test(host) && /^\/(?:@[^/]+\/video\/\d+|t\/[A-Za-z0-9_-]+)\/?$/.test(route);
  var shortTiktok = /^(vm|vt)\.tiktok\.com$/.test(host) && /^\/[A-Za-z0-9_-]+\/?$/.test(route);
  if (!/^https?:$/.test(url.protocol) || !(youtube || instagram || tiktok || shortTiktok) || url.username || url.password || url.port) throw new Error(message);
  return url.href;
}
function qualities(info, mode) {
  var seen = {}, result = [];
  (info.formats || []).forEach(function (f) {
    var audio = mode === 'audio', n = Number(audio ? f.abr : f.height);
    if (!n || !isFinite(n) || (audio ? !f.acodec || f.acodec === 'none' : !f.vcodec || f.vcodec === 'none')) return;
    var label = audio ? Math.round(n) + ' kbps · ' + f.ext : n + 'p · ' + (f.fps || '?') + ' fps · ' + f.ext;
    if (!seen[label]) { seen[label] = true; result.push({value:String(Math.round(n)),label:label,rank:n}); }
  });
  return result.sort(function (a,b) { return b.rank-a.rank; });
}
function formatArgs(mode, quality, trim) {
  var n = quality === 'best' ? null : Number(quality);
  if (n !== null && (!isFinite(n) || n < 1 || Math.floor(n) !== n)) throw new Error('Invalid quality.');
  if (mode === 'audio') return trim ? ['-f','ba/b'] : ['-f','ba/b','-x','--audio-format','mp3','--audio-quality',n ? n+'K' : '0'];
  if (mode !== 'video' && mode !== 'merged') throw new Error('Invalid download mode.');
  var format = mode === 'video' ? (n ? 'bv[height<='+n+']/b[height<='+n+']' : 'bv/b') : (n ? 'bv*[height<='+n+']+ba/b[height<='+n+']' : 'bv*+ba/b');
  return ['-f',format,'--merge-output-format','mp4','--remux-video','mp4'];
}
function parseTime(value) {
  var text=String(value).trim(), parts=text.split(':'), seconds=0;
  if (!/^\d+(?::\d{1,2}){0,2}(?:\.\d+)?$/.test(text)) throw new Error('Use seconds, MM:SS, or HH:MM:SS for trim times.');
  parts.forEach(function(part,index) {
    var n=Number(part);
    if(index>0&&n>=60)throw new Error('Minutes and seconds after a colon must be below 60.');
    seconds=seconds*60+n;
  });
  if(!isFinite(seconds))throw new Error('Enter a finite trim time.');
  return seconds;
}
function validateTrim(trim) {
  if(trim===undefined||trim===null)return null;
  var start=trim.start,end=trim.end,duration=trim.duration;
  if(duration!==null&&(typeof duration!=='number'||!isFinite(duration)||duration<=0))throw new Error('Invalid source duration.');
  if(typeof start!=='number'||typeof end!=='number'||!isFinite(start)||!isFinite(end)||start<0||end<=start)throw new Error('Trim start must be zero or later, and end must be after start.');
  if(duration!==null&&end>duration)throw new Error('Trim end cannot exceed the video length ('+duration+' seconds).');
  return {start:start,end:end,duration:duration};
}
function conversionInput(input, trim) {
  var args = ['-hide_banner','-nostdin','-n'];
  if (trim) args.push('-abort_on','empty_output','-ss',trim.start.toFixed(6));
  args.push('-i',input);
  if (trim) args.push('-t',(trim.end-trim.start).toFixed(6));
  return args;
}
// Remuxing alone can leave AV1/VP9 or unsupported audio inside an MP4.
function compatibleVideoArgs(input, output, mode, trim) {
  var args = conversionInput(input, trim).concat(['-map','0:v:0']);
  if (mode === 'video') args.push('-an');
  else args.push('-map','0:a:0?','-c:a','aac','-b:a','192k');
  return args.concat(['-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p',
    '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-tag:v','avc1','-movflags','+faststart',
    '-progress','pipe:1','-nostats',output]);
}
function trimmedAudioArgs(input, output, quality, trim) {
  var qualityArgs = quality === 'best' ? ['-q:a','0'] : ['-b:a',Number(quality)+'k'];
  return conversionInput(input, trim).concat(['-map','0:a:0','-c:a','libmp3lame'],qualityArgs,
    ['-progress','pipe:1','-nostats',output]);
}
function friendlyError(raw) {
  if (/private|sign in|log.?in|cookies|age.restrict|members.only|not available/i.test(raw)) return 'This video is private, requires login, or is unavailable. Try a public video; account login is not supported.\n'+raw;
  if (/network|resolve|timed out|connection|unable to download webpage/i.test(raw)) return 'Could not reach the video service. Check your network and try again.\n'+raw;
  return raw;
}
function create(root, notify) {
  var child = null, canceled = false, bins = {}, stopping = null;
  var env = Object.assign({}, process.env);
  if (process.platform === 'darwin') env.PATH = (env.PATH || '') + ':/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin';
  function run(executable, args, line, timeout) {
    return new Promise(function (resolve,reject) {
      var stdout = '', stderr = '', pending = '', errorPending = '', timer, settled = false;
      var proc = cp.spawn(executable,args,{shell:false,windowsHide:true,detached:process.platform !== 'win32',env:env}); child = proc;
      function finish(error) { if(settled)return;settled=true;clearTimeout(timer);child=null;if(error)reject(error);else resolve(stdout); }
      proc.stdout.setEncoding('utf8'); proc.stderr.setEncoding('utf8');
      proc.stdout.on('data',function (chunk) {
        stdout += chunk; if (stdout.length > 32*1024*1024) { cancel(); return; }
        pending += chunk; var lines = pending.split(/\r?\n/); pending=lines.pop(); lines.forEach(function (s) { if(line)line(s); });
      });
      proc.stderr.on('data',function (chunk) { stderr=(stderr+chunk).slice(-6000);errorPending+=chunk;var lines=errorPending.split(/\r?\n/);errorPending=lines.pop();lines.forEach(function(s){if(line)line(s);}); });
      proc.on('error',function (e) { finish(new Error(e.code === 'ENOENT' ? 'Executable missing: '+executable : e.message)); });
      proc.on('close',function (code) { if(pending&&line)line(pending);if(errorPending&&line)line(errorPending);finish(canceled ? new Error('Canceled.') : code !== 0 ? new Error(friendlyError(stderr || 'Process exited with code '+code)) : null); });
      if(timeout)timer=setTimeout(function () { cancel(); },timeout);
    });
  }
  function cancel() {
    canceled=true;if(!child)return;
    var proc=child;
    if(process.platform === 'win32') { cp.spawn('taskkill.exe',['/PID',String(proc.pid),'/T','/F'],{shell:false,windowsHide:true}).on('error',function(){proc.kill();}); }
    else {
      try { process.kill(-proc.pid,'SIGTERM'); } catch(e) { proc.kill(); }
      stopping=setTimeout(function(){try{process.kill(-proc.pid,'SIGKILL');}catch(e){}},1500);
    }
  }
  async function detect() {
    canceled=false;bins={};
    for (var name of ['yt-dlp','ffmpeg']) {
      var exe=name+(process.platform==='win32'?'.exe':'');
      var candidates=[path.join(root,'bin',process.platform,process.arch,exe),path.join(root,'bin',exe)].concat((env.PATH || '').split(path.delimiter).filter(function(p){return path.isAbsolute(p);}).map(function(p){return path.join(p,exe);} ));
      for(var candidate of candidates) {
        try { await run(candidate,[name==='ffmpeg'?'-version':'--version'],null,10000);bins[name]=candidate;break; } catch(e) { if(canceled)throw e; }
      }
    }
    if(!bins['yt-dlp']||!bins.ffmpeg)throw new Error('Missing '+(!bins['yt-dlp']?'yt-dlp ':'')+(!bins.ffmpeg?'ffmpeg':'')+'. macOS: brew install yt-dlp ffmpeg. Windows: install yt-dlp and FFmpeg, add their executable folders to PATH, then restart After Effects.');
    return bins;
  }
  function base() { return ['--ignore-config','--no-playlist','--socket-timeout','20','--retries','3']; }
  async function info(url) { canceled=false;return JSON.parse(await run(bins['yt-dlp'],base().concat(['-J','--',validateUrl(url)]),null,120000)); }
  async function download(url,mode,quality,projectFolder,trim) {
    canceled=false;url=validateUrl(url);
    trim=validateTrim(trim);
    var home=path.join(projectFolder,'GOAT FX');
    await fsp.mkdir(path.join(home,'Video'),{recursive:true});await fsp.mkdir(path.join(home,'Audio'),{recursive:true});
    var destination=path.join(home,mode==='audio'?'Audio':'Video'), staging=await fsp.mkdtemp(path.join(destination,'.download-')), finalPath='';
    try {
      if(canceled)throw new Error('Canceled.');
      var progressPrefix='GOAT_FX_PROGRESS:', filePrefix='GOAT_FX_FILE:';
      var args=base().concat(['--ffmpeg-location',bins.ffmpeg,'--no-overwrites','--restrict-filenames','--newline','--progress','--no-simulate','--progress-template','download:'+progressPrefix+'%(progress._percent_str)s','--print','after_move:'+filePrefix+'%(filepath)j','-P',staging,'-o','%(title).150B [%(id)s].%(ext)s'],formatArgs(mode,quality,trim),['--',url]);
      await run(bins['yt-dlp'],args,function (line) {
        if(line.indexOf(progressPrefix)===0) { var n=parseFloat(line.slice(progressPrefix.length));notify(isFinite(n)?n:0,'Downloading…'); }
        if(line.indexOf(filePrefix)===0) { try { finalPath=JSON.parse(line.slice(filePrefix.length)); } catch(e) {} }
        if(/\[Merger\]|\[ExtractAudio\]|\[VideoRemuxer\]/.test(line))notify(100,'Processing media…');
      });
      if(canceled)throw new Error('Canceled.');
      if(!finalPath || path.dirname(path.resolve(finalPath))!==path.resolve(staging))throw new Error('Download finished without a valid output file.');
      var stat=await fsp.stat(finalPath);if(!stat.isFile()||!stat.size)throw new Error('The downloaded file is empty.');
      var parsed=path.parse(finalPath), target, suffix=0;
      if(trim)parsed.name+=' [clip '+trim.start+'-'+trim.end+'s]';
      if(mode !== 'audio' || trim) {
        // Seek in the staged file so cuts do not depend on the remote stream.
        var extension=mode==='audio'?'.mp3':'.mp4';
        var compatible=path.join(staging,'ae-compatible'+extension);
        var conversion=mode==='audio'?trimmedAudioArgs(finalPath,compatible,quality,trim):compatibleVideoArgs(finalPath,compatible,mode,trim);
        var operation=trim?'Trimming clip':'Converting video for After Effects';
        notify(100,operation+'…');
        await run(bins.ffmpeg,conversion,function(line) {
          if(line.indexOf('out_time=')===0)notify(100,operation+' · '+line.slice(9));
        }).catch(function(error) {
          if(trim&&!canceled&&/output file is empty|empty output|no packets were passed/i.test(error.message))throw new Error('No media in the selected range. Check the start and end times.');
          throw error;
        });
        if(canceled)throw new Error('Canceled.');
        var converted=await fsp.stat(compatible);
        if(!converted.isFile()||!converted.size)throw new Error('Media conversion produced an empty file.');
        finalPath=compatible;parsed.ext=extension;
      }
      // Exclusive copy prevents overwrite even when another panel saves concurrently.
      while(true) { target=path.join(destination,parsed.name+(suffix?' ('+suffix+')':'')+parsed.ext);try{await fsp.copyFile(finalPath,target,fs.constants.COPYFILE_EXCL);break;}catch(e){if(e.code!=='EEXIST')throw e;suffix++;} }
      if(canceled)throw new Error('Canceled. File saved without importing: '+target);
      return target;
    } finally {
      // Only our flat, uniquely allocated staging directory is removed.
      var files=await fsp.readdir(staging);for(var file of files)await fsp.unlink(path.join(staging,file)).catch(function(){});await fsp.rmdir(staging).catch(function(){});
    }
  }
  return {detect:detect,info:info,download:download,cancel:cancel,update:async function(){canceled=false;return run(bins['yt-dlp'],['--ignore-config','-U'],null,120000);}};
}
module.exports={create:create,validateUrl:validateUrl,qualities:qualities,formatArgs:formatArgs,compatibleVideoArgs:compatibleVideoArgs,parseTime:parseTime,validateTrim:validateTrim};
