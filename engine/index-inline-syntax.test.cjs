const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const scripts=Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi));
let checked=0;
for(const match of scripts){if(/\bsrc\s*=/.test(match[1]))continue;const code=match[2].trim();if(!code)continue;new vm.Script(code,{filename:'index.html:inline-script-'+(++checked)});}
const pickerStart=html.indexOf('function showAssetPicker(){');
const pickerEnd=html.indexOf('function openAssetPicker(){',pickerStart);
assert.ok(pickerStart>=0&&pickerEnd>pickerStart,'Shared asset drawer must be present.');
const pickerSource=html.slice(pickerStart,pickerEnd);
assert.ok(pickerSource.includes("type='search'"),'Asset drawer must provide native search input.');
assert.ok(pickerSource.includes("a.code"),'Asset search must support asset codes.');
assert.ok(pickerSource.includes("a.name"),'Asset search must support asset names.');
assert.ok(pickerSource.includes("group.label"),'Asset search must include group names.');
assert.ok(pickerSource.includes("addAsset(a.code)"),'Search results must retain the existing add-to-plan action.');
assert.ok(checked>0,'No inline JavaScript blocks were checked.');
console.log('PASS: '+checked+' inline JavaScript blocks in index.html parse successfully.');