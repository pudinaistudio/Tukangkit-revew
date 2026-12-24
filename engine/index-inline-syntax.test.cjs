const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const scripts=Array.from(html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi));
let checked=0;
for(const match of scripts){if(/\\bsrc\\s*=/.test(match[1]))continue;const code=match[2].trim();if(!code)continue;new vm.Script(code,{filename:'index.html:inline-script-'+(++checked)});}
assert.ok(checked>0,'No inline JavaScript blocks were checked.');
console.log('PASS: '+checked+' inline JavaScript blocks in index.html parse successfully.');