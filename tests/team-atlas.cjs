'use strict';
// All fresh teams on every map in both starting orders. This is intentionally
// broader than the routine smoke suite. Use the same seed across a map.
const {stage}=require('./team.cjs'),A=require('node:assert/strict');
const C=require('../src/campaign.js'),B=require('../src/bonds.js');
const rows=[];
for(let z=0;z<8;z++){
  const map=[];
  for(let k=0;k<28;k++)for(const rev of [false,true]){
    const {v,win,result:r}=stage(k,rev,z,false,{seed:719+33*z,style:(z+k)%3});
    const g=v.g;
    A.equal(g.band.key,k);A(g.p.hp>=0);
    const boss=g.boss?Math.round(10*(g.t-C.ZONES[z].seconds))/10:null;
    const row={...r,boss,hp:Math.round(100*g.p.hp/g.p.maxHp),casts:g.band.combo,ults:g.band.ults.join('/'),parry:g.band.guards,win};
    map.push(row);rows.push(row);
  }
  const avg=key=>+(map.reduce((s,x)=>s+x[key],0)/56).toFixed(2);
  console.log(C.ZONES[z].name,map.filter(x=>x.win).length,'/56',avg('time'),avg('hp'),avg('boss'),avg('joint'));
}
const average=(arr,k)=>+(arr.reduce((n,q)=>n+q[k],0)/arr.length).toFixed(1);
for(const [key,q] of B.list.entries()){
 const pair=rows.filter(r=>r.key===key);
 console.log('PAIR',q.name,pair.filter(r=>r.win).length,'of',pair.length,'boss',average(pair,'boss'),'hp',average(pair,'hp'),'joint',average(pair,'joint'),'passive',average(pair,'passive'));
}
const losses=rows.filter(q=>!q.win),empty=rows.filter(q=>q.casts<1||q.bonds<1);
console.log('Summary',rows.length-losses.length,'wins of',rows.length,'no trigger',empty.length,'mean boss',average(rows,'boss'),'hp',average(rows,'hp'));
for(const row of losses.slice(0,20))console.log('loss',JSON.stringify(row));
A(!empty.length);A(losses.length<=rows.length*.16);
