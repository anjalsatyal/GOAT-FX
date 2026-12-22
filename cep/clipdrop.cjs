'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const exec = require('util').promisify(require('child_process').execFile);

function publish(project, highest, staged) {
  const folder = path.join(path.dirname(project), 'CopyPista');
  fs.mkdirSync(folder, {recursive:true});
  if (fs.lstatSync(folder).isSymbolicLink()) throw Error('Check the CopyPista folder.');
  // Keep reservations even after media is deleted or an import is undone.
  const ledger = path.join(folder, '.clipdrop');
  fs.mkdirSync(ledger, {recursive:true});
  if (fs.lstatSync(ledger).isSymbolicLink()) throw Error('Check CopyPista history.');
  for (const name of fs.readdirSync(folder).concat(fs.readdirSync(ledger))) {
    const match = /^CopyPista_(\d+)(?:\.|$)/i.exec(name);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  while (Number.isSafeInteger(++highest)) {
    const name = 'CopyPista_' + String(highest).padStart(4,'0') + '.png';
    const output = path.join(folder, name);
    try {
      fs.writeFileSync(path.join(ledger,name.slice(0,-4)), '', {flag:'wx'});
      fs.copyFileSync(staged, output, fs.constants.COPYFILE_EXCL);
      return output;
    } catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
  throw Error('Image number out of range.');
}

async function prepare(context, save, action) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goat-clip-'));
  const staged = path.join(dir,'image.png');
  async function native(mode, ...args) {
    try {
      const result = await exec(path.join(__dirname,'bin','clipdrop'), [mode,staged,...args],
        {timeout:60000, maxBuffer:2097152});
      return JSON.parse(result.stdout);
    } catch (error) { throw Error((error.stderr || 'Cannot read image.').slice(0,90)); }
  }
  try {
    let input = action === 'Remove BG' ? await native('mask',context.path) : await native('clipboard');
    const url = (input.text || '').trim();
    if (/^https?:\/\/[^\s]+$/i.test(url)) {
      const file = path.join(dir,'download');
      let mime;
      try {
        const response = await exec('/usr/bin/curl', ['-q','-gfsSL','--proto','=http,https',
          '--max-time','25','--max-filesize','104857600','-o',file,'-w','%{content_type}','--',url]);
        mime = response.stdout;
      } catch (_) { throw Error('Download failed.'); }
      if (/^image\//i.test(mime) || /\.(png|jpe?g|webp|tiff?|gif|heic|avif|bmp)(?:[?#]|$)/i.test(url) ||
          /^application\/octet-stream/i.test(mime)) input = await native('decode',file);
    }
    if (input.image) {
      if (!context.project) {
        const saved = await save();
        if (context.layer !== saved.layer || context.source !== saved.source || saved.comp !== context.comp ||
            saved.path !== context.path) throw Error('Selection changed.');
        context.project = saved.project;
        context.highest = saved.highest;
      }
      return {file:publish(context.project, context.highest, staged), context};
    }
    if (action === 'Replace') throw Error('Copy an image first.');
    if (!url) throw Error('Copy an image or text.');
    return {text:input.text, context};
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
module.exports = {prepare, publish};
