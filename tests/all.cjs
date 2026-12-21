'use strict';
// node tests/all.cjs [rules | browser]  (run both suites by default)
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
process.chdir(path.resolve(__dirname,'..'));fs.mkdirSync('tests/inspect',{recursive:true});
const groups={
  rules:['balance test','support','campaign','progression','journey 8','expedition sweep','rift','paths','duets','finale','relay sweep','court','crown-route','coach','surges','endurance 1800','endurance 3600 auto','bonds','drill','forge','regalia','endings','forge-book','bench','forge-modes full','octave','forge-endless','team sweep','team-rift','band-endless 3600 jobs','band-endless 3600 jobs seek','band-endless 450 trial jobs','sky','sky-laws','spire sweep','sky-resume','sky-book','sky-modes full'],
  browser:['play','trial','profile','wardrobe','report','loot','hangar','forks','replay','hero --classic','hero','arena','audio','res-browser','free-demo','paths-layout','relay-browser','relay-input','chord-browser','burst','coach-browser','coach-input','team-browser','team-input','drill-input','forge-browser','end-browser','forge-fx','forge-layout','forge-live','sky-fx','sky-live','sky-arena','five','sky-browser']
};
const selected=process.argv[2]?[process.argv[2]]:Object.keys(groups);
const failed=[];
const run=(id,args)=>{
  const r=spawnSync(process.execPath,args,{encoding:'utf8',windowsHide:true,timeout:360000});
  const txt=r.stdout+'\n'+r.stderr;
  fs.writeFileSync('tests/inspect/last-'+id+'.txt',txt);
  if(r.status){console.error(txt.slice(-1370));failed.push(id)}
  else if(r.error)throw r.error;
  else console.log('PASS',id,txt.trim().split(/\r?\n/).at(-1).slice(0,120));
};
for(const file of ['build.cjs',...fs.readdirSync('src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),...fs.readdirSync('tests').filter(f=>f.endsWith('.cjs')).map(f=>'tests/'+f)]){
  const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8',windowsHide:true});
  if(r.status)throw Error(file+' '+r.stderr);
}
console.log('PASS source syntax');
for(const group of selected){
  for(const spec of groups[group]){
    const [name,...args]=spec.split(' ');run(spec.replaceAll(' ','-'),['tests/'+name+'.cjs',...args]);
  }
}
if(failed.length)throw Error('Review '+failed.join(', '));

