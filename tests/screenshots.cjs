'use strict';
// Rebuild the full gallery with the shipped offline page at both sizes.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),gallery=path.join(root,'实机截图');
const begin=Date.now();
for(const id of ['gallery','res-gallery','relay-browser','chord-browser','coach-browser','team-browser','team-input','drill-input','forge-browser','end-browser','sky-browser','five']){
  const choice=process.argv.slice(2);
  if(choice.length&&!choice.includes(id))continue;
  const args=['tests/'+id+'.cjs',...(id.endsWith('gallery')?[]:['1440','390','gallery'])];
  const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',windowsHide:true,timeout:360000});
  if(result.error)throw result.error;
  A.equal(result.status,0,id);
}
const files=fs.readdirSync(gallery).filter(f=>f.endsWith('.png'));
console.log('Updated',files.filter(f=>fs.statSync(path.join(gallery,f)).mtimeMs>=begin).length,'of',files.length);
if(process.argv.length===2){
 const stale=files.filter(f=>fs.statSync(path.join(gallery,f)).mtimeMs<begin);A.deepEqual(stale,[]);
 A.deepEqual(files.map(f=>+f.split('-')[0]).sort((a,b)=>a-b),Array.from({length:204},(_,i)=>i+1));
}
