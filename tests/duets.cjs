'use strict';
const A=require('node:assert/strict'),Sim=require('../src/sim.js'),R=require('../src/resonance.js'),C=require('../src/campaign.js');
const {rng}=require('./expedition.cjs'),{targets}=require('./paths.cjs');
let joins=0;
for(const p of R.paths){
  const d=C.fresh(),h=(p.hero+1)%8;d.hero=h;
  for(const bits of [1,2,3]){
    let events=0;
    d.vault.paths[p.id]=bits;d.vault.echo[h]=p.id;
    const g=new Sim(h,0,e=>{if(e.type==='duet'){events++;A.equal(e.hero,p.hero)}},{...C.loadout(d),random:rng(96)});
    g.p.energy=100;targets(g,24);
    for(let i=0;i<179;i++){
      g.step(1/60,{ult:i===0});
      if(g.state==='level')g.choose(0);
      if(i===35&&bits===3){A(g.res.duet);A.equal(g.res.duet.hero,p.hero)}
    }
    A.equal(g.res.duet,null);A.equal(events,bits===3?1:0);A.equal(g.res.duets,events);
    if(bits===3){
      A(g.damageLog.duet?.total>0,p.name+' duet failed');
      A.equal(C.summary(g).res.duets,1);joins++;
    }else A(!g.damageLog.duet);
  }
}
const d=C.fresh();
for(const p of R.paths){
  d.hero=p.hero;
  for(const side of [1,0,1]){
    const first=d.vault.paths[p.id]===0,complete=d.vault.paths[p.id]===3;
    const sim=new Sim(p.hero,0,()=>{},C.loadout(d));
    sim.res.path=p.id;sim.res.fork=side;sim.state='win';
    const r=C.settle(d,sim);
    A.equal(r.res.duet,!complete&&!first);A.equal(r.res.newFork,!complete);A.equal(r.res.newEcho,first);
    A.equal(d.vault.paths[p.id],first?2:3);
  }
}
A.deepEqual(C.normalize(JSON.parse(JSON.stringify(d))).vault,d.vault);
console.log('PASS',joins,'duets with distinct damage source, 48 single-fork negatives and 72 settlements');

