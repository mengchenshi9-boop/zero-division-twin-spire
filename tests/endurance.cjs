'use strict';
// A normal stage and a long endless session share a receipt, snapshots and stats.
const C=require('../src/campaign.js'),A=require('node:assert/strict'),{play,rng}=require('./expedition.cjs');
const d=C.fresh();d.hero=4;d.stage=2;d.stars.fill(7);d.clears.fill(1);
d.meta=Object.fromEntries(C.TALENTS.map(t=>[t.id,t.max]));d.xp[4]=4500;
for(let i=0;i<4;i++)d.gear[8+i]={rank:3,mod:[0,1,3,7][i],lv:8};
C.tactics(d,true);
const {g}=play({d,h:4,z:2,seed:212,score:true,dt:1/60});
A.equal(g.state,'win');
const coins=d.coins,rc=rng(123);
const initial=C.settle(d,g,false,rc);A(g.continueEndless());
const span=Number(process.argv[2]||1200),auto=process.argv.includes('auto');
const zones=new Set(),cards=new Set(),peaks={shots:0,cranes:0,warnings:0,enemies:0,drops:0,fields:0};
let selections=0,bursts=0,duals=0,retained=0;
const objectives=new Set(),completed=new Set(),surges=new Set(),kept=new Set();
const recent=[];
for(let i=0;i<60*span;i++){
  if(g.state==='level'){
    const ids=g.choices.map(c=>c.id);
    A.equal(new Set(ids).size,3);
    A(!ids.some(id=>recent.flat().includes(id)));
    recent.push(ids);if(recent.length>2)recent.shift();
    for(const c of g.choices)if(c.kind==='assist')cards.add(c.id);
    if(g.special==='surge'&&g.res.contract){
      const job=g.res.contract;objectives.add(job.id);
      if(job.done)completed.add(job.id);
      A.equal(g.res.keep,job.done?g.res.surge:-1);
    }
    if(g.special==='surge')for(const v of g.choices)surges.add(v.token);
    const slot=selections++%6,full=g.assists.length===6&&g.choices.every(c=>c.kind==='assist');
    const found=auto&&full?g.choices.findIndex(c=>c.mode===2):-1;
    const prior=g.assists.map(x=>x.id);
    const variation=g.special==='surge',carry=g.res.keep;
    A(g.choose(found>=0?found:0,slot));
    if(found>=0){bursts++;A.deepEqual(g.assists.map(x=>x.id),prior)}
    if(variation){
      if(carry>=0)retained++;
      A.equal(g.res.carry,carry);
      if(g.res.carry>=0){duals++;kept.add(g.res.carry)}
    }
  }
  if(g.state!=='play')break;
  zones.add(g.stage);
  const t=g.t;
  g.step(1/60,{x:Math.cos(t),y:Math.sin(t),dash:i%240===0,ult:g.p.energy>=100});
  if(i%30===0){
    for(const k in peaks)peaks[k]=Math.max(peaks[k],g[k].length);
    A(g.assists.length<=6);A(g.recent.length<=2);
    A(Number.isFinite(g.p.hp)&&Number.isFinite(g.p.x)&&Number.isFinite(g.p.y));
  }
}
const end=C.settle(d,g,true,rc);
A.equal(d.record.length,1);A.equal(d.record[0].round,g.round);A.equal(d.runs,1);
A.equal(d.kills,g.kills);A.equal(d.coins,coins+initial.coins+end.coins);A.equal(C.settle(d,g,true,rc),null);
A.deepEqual(d.record,C.normalize(JSON.parse(JSON.stringify(d))).record);
A.equal(Object.values(d.record[0].summary.damage).reduce((n,c)=>n+c.kills,0),g.kills);
console.log('Endless session',{elapsed:Math.round(g.t-g.endlessStart),round:g.round,zones:[...zones],kills:g.kills,selections,bursts,duals,combinations:g.res.chords.length,objectives:[...objectives],completed:[...completed],variations:surges.size,cards:cards.size,locked:g.assists.map(x=>x.id),unseen:require('../src/sim.js').assists.filter(c=>!cards.has(c.id)).map(c=>c.id),peaks,recordBytes:Buffer.byteLength(JSON.stringify(d.record))});
A(peaks.enemies<270&&peaks.drops<1600&&peaks.shots<480&&peaks.fields<84);
if(span>=1800){A.equal(retained,duals);A(duals>4);A.equal(surges.size,16);A.equal(objectives.size,6);if(auto){A.equal(completed.size,6);A(bursts>20);A.equal([...cards].filter(k=>k.endsWith('-2')).length,8)}A.deepEqual(d.vault.chords,g.res.chords)}
if(span>=600){A.equal(zones.size,8);if(!auto)A.equal(cards.size,24);else A.equal(new Set([...cards,...g.assists.map(c=>c.id)]).size,24)}

