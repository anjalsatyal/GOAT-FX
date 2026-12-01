const fs=require('node:fs');
const acorn=require('acorn');
const source=fs.readFileSync('dist/EDIT SUITE.jsx','utf8');
acorn.parse(source,{ecmaVersion:3});
if(/^\s*#include/m.test(source))throw new Error('Unresolved include in distribution');
console.log('PASS: generated panel parses as ES3 and contains no include directives.');

const host=fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8');
acorn.parse(host,{ecmaVersion:3});
if(/^\s*#include/m.test(host))throw new Error('Unresolved CEP host include');
for(const name of ['auto-save','youtube-downloader','app','bridge','preview','preview-engine','captions','captions-data','documentary','documentary-data','selects','organizer','transitions','transition-data','updates','font-pairings','font-pairing-data','build-info'])acorn.parse(fs.readFileSync('dist/cep/EditSuite/'+name+'.js','utf8'),{ecmaVersion:2020});
console.log('PASS: CEP host parses as ES3 and browser modules parse successfully.');

acorn.parse(fs.readFileSync('dist/cep/EditSuite/interactions.js','utf8'),{ecmaVersion:2020});

acorn.parse(fs.readFileSync('dist/cep/EditSuite/frame-clock.js','utf8'),{ecmaVersion:2020});

for(const name of ['motion-bootstrap','motion-style-data'])acorn.parse(fs.readFileSync('dist/cep/EditSuite/'+name+'.js','utf8'),{ecmaVersion:2020});
