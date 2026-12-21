'use strict';
// Run a fresh profile through every map, round-tripping a JSON save after every win.
// No progress is seeded. All purchases and drops use the production rules.
const A=require('node:assert/strict');
const C=require('../src/campaign.js');
const Sim=require('../src/sim.js');
const {rng,play}=require('./expedition.cjs');
const rolls=rng(818);
const maps=[1,2,3,4,5,6,7,0],heroes=[4,5,1,2,6,3,7,0];
let d=C.fresh(),elapsed=0,suit=0,third=0,record=[];
const checkpoint=()=>{
  const before=C.loadout(d);
  d=C.normalize(JSON.parse(JSON.stringify(d)));
  A.deepEqual(C.loadout(d),before);
  A(d.coins>=0&&d.metal>=0);
};
for(let i=0;i<maps.length;i++){
  const z=maps[i],h=heroes[i];
  d.hero=h;d.stage=z;
  if(i<2)C.tactics(d,true);
  if(i===2)d.wear=[4,5,6,7];
  if(i>=3)C.tactics(d,true);
  const atStart=C.loadout(d);
  if(i===1)A(atStart.bonus.xp>=C.SIGILS[3].stats.xp+4);
  if(i===2)A(atStart.sets.includes(1));
  if(i>=3&&C.totalStars(d)>=9)A.equal(d.signs.length,3);
  const {s,g}=play({d,h,z,seed:212,dt:1/60,score:true});
  A.deepEqual(g.gearIds,atStart.gearIds);A.deepEqual(g.signs,atStart.signs);A.deepEqual(g.sets,atStart.sets);
  A.equal(s.state,'win',C.ZONES[z].name+' '+s.state);
  elapsed+=s.t;
  const result=C.settle(d,g,false,rolls);
  A(result.first);A.equal(result.gear.length,2);A.equal(d.runs,i+1);
  A(d.xp[h]>=45);A.equal(d.record[0].stage,z);
  const points=C.totalStars(d);
  if(!third&&C.maxSigns(d)===3)third=i+1;
  const claims=C.BADGES.filter(b=>C.claim(d,b.id)).length;
  let made=0;
  if(i===0){
    for(const id of [4,5,6,7])if(!d.gear[id]){A(C.craft(d,id,rolls));made++}
    A.equal(made,2);d.wear=[4,5,6,7];A(C.loadout(d).sets.includes(1));
    suit=i+1;
    d.plans[0]={wear:d.wear.slice(),signs:d.signs.slice()};
    A(C.buy(d,'learn'));A(C.buy(d,'power'));A(C.buy(d,'hull'));
  }else{
    for(const id of ['hunt','stride','coil','focus','aegis','scope','radar','clock'])if(!d.meta[id]&&d.coins>=35)A(C.buy(d,id));
    if(i===1)A(C.strengthen(d,4));
  }
  record.push({run:i+1,stage:C.ZONES[z].name,hero:Sim.heroes[h].model,elapsed,stars:points,slots:C.maxSigns(d),owned:Object.keys(d.gear).length,made,claims,coins:d.coins,metal:d.metal});
  checkpoint();
}
console.table(record);
A.equal(suit,1);A(third>=3&&third<=5);A.equal(d.wins,8);
A(C.totalStars(d)>=21);A(d.xp.every(x=>C.mastery(x)>=1));A.deepEqual(d.plans[0].wear,[4,5,6,7]);
A(d.clears.every(n=>n===1));A(d.gear[4].lv===1);
A.equal(JSON.stringify(d).includes('undefined'),false);
console.log('Fresh campaign: first set after',suit,'win, third slot after',third,'wins, stars',C.totalStars(d),'all hero masteries and saved equipment restored.');

