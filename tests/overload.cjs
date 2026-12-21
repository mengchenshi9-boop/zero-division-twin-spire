'use strict';
// Same input policy and seed for all three columns to compare the optional modifiers.
const C=require('../src/campaign.js'),{play}=require('./expedition.cjs'),A=require('node:assert/strict');
const rows=[],counts=[0,0,0];
const variants=[[],[0],[0,1,5]];
for(let z=0;z<8;z++){
  const row={stage:C.ZONES[z].name};
  for(const [mode,contracts] of variants.entries()){
    const d=C.fresh();d.stars.fill(7);d.clears.fill(1);d.stage=d.hero=z;d.hard=1;
    d.bestDepth[z]=4;d.selectedDepth[z]=5;d.contracts=contracts.slice();
    d.meta=Object.fromEntries(C.TALENTS.map(t=>[t.id,t.max]));d.xp.fill(4500);
    const set=C.tactics(d).set;
    for(let i=0;i<4;i++)d.gear[set*4+i]={rank:3,mod:[0,1,3,7][i],lv:8};
    C.tactics(d,true);
    const {s,g}=play({h:z,z,d,difficulty:d.hard,seed:212,score:true,dt:1/60});
    A.equal(g.depth,5);A.equal(g.difficulty,1);A.deepEqual(g.contracts,contracts);
    A(['win','lose'].includes(s.state));A.equal(g.p.hp>0,s.state==='win');
    const r=C.settle(d,g);A.equal(C.settle(d,g),null);A.equal(C.summary(g).level,s.level);
    if(s.state==='win'){counts[mode]++;A(r.gear.some(it=>it.rank===3))}
    if(contracts.includes(5))A(!g.revived);
    row[['hard','swarm','triple'][mode]]=s.state+' '+s.t+'s / '+s.hp+'HP / '+s.kills+' K';
  }
  rows.push(row);
}
console.table(rows);
console.log('Wins of 8 at depth 5',counts);

