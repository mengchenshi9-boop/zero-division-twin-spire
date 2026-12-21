'use strict';
// Deterministic pilot vs every depth using a late-game gear profile. No damage,
// enemy HP or timing overrides; each depth is unlocked by winning the last.
const A=require('node:assert/strict');
const C=require('../src/campaign.js'),{rng,play}=require('./expedition.cjs');
function progression(z){
  const d=C.fresh();d.stars.fill(7);d.clears.fill(1);d.stage=z;d.hero=z;
  d.meta=Object.fromEntries(C.TALENTS.map(t=>[t.id,t.max]));d.xp.fill(4500);
  const set=C.tactics(d).set;
  for(let i=0;i<4;i++)d.gear[set*4+i]={rank:3,mod:[0,1,3,7][i],lv:8};
  C.tactics(d,true);
  return d;
}
const wins=[];
for(let z=0;z<8;z++){
  const d=progression(z);
  for(let f=1;f<=5;f++){
    A.equal(C.maxDepth(d,z),f);d.selectedDepth[z]=f;
    let cleared=false;
    for(let i=0;i<8;i++){
      const seed=212+118*i;
      const {s,g}=play({h:z,z,d,seed,score:true,dt:1/60});
      A.equal(g.depth,f);
      const reward=C.settle(d,g,false,rng(48*z+f));
      if(g.state==='win'){
        A.equal(d.bestDepth[z],f);
        A.equal(reward.gear.length,3);A.equal(g.mirror,null);
        if(f===5)A(reward.gear.some(item=>item.rank===3));
        wins.push({stage:z,hero:z,f,seed,attempt:i+1,seconds:s.t,hp:s.hp,maxHp:g.p.maxHp,kills:s.kills,level:s.level,peak:s.peak,damageTaken:s.hits,gear:reward.gear.length});
        cleared=true;break;
      }
      A.equal(d.bestDepth[z],f-1);
    }
    if(!cleared){console.log('Not cleared',z,f);break}
  }
}
console.table(wins);
console.log('Full combat rifts',wins.length,'/ 40. Attempts',wins.reduce((s,w)=>s+w.attempt,0));
A.equal(wins.length,40);

