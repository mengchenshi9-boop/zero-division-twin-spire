'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),Sim=require('../src/sim.js');
const R=require('../src/resonance.js'),Arts=require('../src/arts.js'),F=require('../src/finale.js');
const {rng}=require('./expedition.cjs'),{targets}=require('./paths.cjs');
for(const path of R.paths)for(let side=0;side<2;side++){
  const d=C.fresh(),i=path.id;d.hero=path.hero;
  const h=d.hero;let count=0;
  const g=new Sim(h,0,e=>{if(e.type==='finisher'){A.equal(e.index,i);count++}A(Number.isFinite(e.x)&&Number.isFinite(e.y));},{...C.loadout(d),random:rng(975)});
  const pair=R.find(g.base.weapon,path.partner),rev=R.find(path.partner,g.base.weapon);
  g.res.demo={id:i,fork:side,pair:side?rev.id:pair.id};
  g.startTrial();targets(g,64);
  const r=g.res;
  A(F.matches(g,pair));A(F.matches(g,rev));A(!F.matches(g,r.links[1]));
  A.equal(r.sync,0);r.fork=-1;F.feed(g,pair);A.equal(r.sync,0);r.fork=side;
  F.feed(g,pair);F.feed(g,rev);A.equal(r.sync,4);F.feed(g,r.links[1]);A.equal(r.sync,5);
  F.trigger(g);A.equal(count,0);
  F.feed(g,pair);A.equal(r.sync,6);
  g.dashAngle=0;g.source='path';
  F.trigger(g);A.equal(g.source,'path');A.equal(count,1);A.equal(r.finals,1);A.equal(r.sync,0);
  for(let j=0;j<3;j++)F.feed(g,rev);
  F.trigger(g);A.equal(count,1);A.equal(r.sync,6);
  // Run natural projectiles and pending effects, verify damage attribution.
  for(let j=0;j<132;j++){
    g.t+=1/60;Arts.tick(g,1/60,false);g.projectiles(1/60);g.flyCranes(1/60);
  }
  A(g.damageLog.finale?.total>0,'No damage '+path.name+' '+side);
  A.equal(C.summary(g).res.finals,1);A.equal(C.summary(g).damage.finale.total,g.damageLog.finale.total);
  A.equal(C.settle(d,g),null);
  // Now exercise the full chain from a natural start with an active pilot.
  const q=new Sim(h,0,()=>{},{...C.loadout(d),random:rng(911)});
  q.res.demo={id:i,fork:side,pair:side?rev.id:pair.id};
  q.startTrial();
  for(let j=0;j<60*27&&q.res.finals<1;j++){
    const t=q.t-300,wait=i===0&&t%4<2.61;
    if(q.state==='level')q.choose(0);
    q.step(1/60,{x:wait?0:Math.cos(t),y:wait?0:Math.sin(t),dash:[1,5,9,14].includes(i)&&!q.p.dashCd});
  }
  A(q.res.finals>=1,'Missing natural trigger '+i+' '+side);
  A(q.res.sync>=0&&q.res.sync<=6);
}
console.log('PASS 24 distinct finishers, both directions and 48 natural triggers with isolated log checks');

