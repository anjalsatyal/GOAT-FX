const fs=require('node:fs');
const acorn=require('acorn');
const source=fs.readFileSync('dist/BokaChoda.jsx','utf8');
acorn.parse(source,{ecmaVersion:3});
if(/^\s*#include/m.test(source))throw new Error('Unresolved include in distribution');
console.log('PASS: generated panel parses as ES3 and contains no include directives.');
