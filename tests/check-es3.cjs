const fs=require('node:fs');
const acorn=require('acorn');
const source=fs.readFileSync('dist/GOAT FX.jsx','utf8');
acorn.parse(source,{ecmaVersion:3});
if(/^\s*#include/m.test(source))throw new Error('Unresolved include in distribution');
console.log('PASS: generated panel parses as ES3 and contains no include directives.');

const host=fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8');
acorn.parse(host,{ecmaVersion:3});
if(/^\s*#include/m.test(host))throw new Error('Unresolved CEP host include');
for(const name of ['auto-save','auto-captions','youtube-downloader','app','bridge','preview','preview-engine','captions','captions-data','selects','organizer','transitions','transition-data','updates','font-pairings','font-pairing-data','build-info','motion-data','motion-studio'])acorn.parse(fs.readFileSync('dist/cep/GoatFX/'+name+'.js','utf8'),{ecmaVersion:2020});
console.log('PASS: CEP host parses as ES3 and browser modules parse successfully.');

acorn.parse(fs.readFileSync('dist/cep/GoatFX/interactions.js','utf8'),{ecmaVersion:2020});

acorn.parse(fs.readFileSync('dist/cep/GoatFX/frame-clock.js','utf8'),{ecmaVersion:2020});

for(const name of ['motion-bootstrap','motion-style-data'])acorn.parse(fs.readFileSync('dist/cep/GoatFX/'+name+'.js','utf8'),{ecmaVersion:2020});
