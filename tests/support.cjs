'use strict';
const assert=require('node:assert/strict');
const Sim=require('../src/sim.js');
const {rng}=require('./balance.cjs');
assert.equal(Sim.heroes.length,8);
assert.equal(new Set(Sim.heroes.map(h=>h.weapon)).size,8);
assert.equal(new Set(Sim.assists.map(c=>c.id)).size,24);
assert.equal(new Set(Sim.assists.map(c=>c.name)).size,24);

let screens=0,swaps=0,rerolls=0;
for(let h=0;h<8;h++)for(let seed=0;seed<12;seed++){
  const r=rng(seed*23+100+h);
  const g=new Sim(h,0,()=>{},{random:r,luck:5});
  assert(g.startTrial());assert(!g.startTrial());assert(!g.continueEndless());
  assert.equal(g.p.energy,100);assert.equal(g.build.length,9);
  assert.equal(g.build.filter(s=>s.awakened).length,4);
  for(const c of g.build)if(c.kind==='weapon')assert(g.lv[Sim.items[c.id].need]>0);
  const seen=new Set(),recent=[];
  function check(){
    const offers=g.choices;
    assert.equal(offers.length,3);
    assert.equal(new Set(offers.map(c=>c.hero)).size,3);
    assert(offers.some(c=>c.mode!==2));
    const ids=offers.map(c=>c.id);
    assert(!ids.some(k=>recent.flat().includes(k)),'Two-screen repeat');
    for(const c of offers){
      assert.equal(c.kind,'assist');
      assert(!g.assists.some(t=>t.id===c.id));
      seen.add(c.id);
    }
    recent.push(ids);if(recent.length>2)recent.shift();screens++;
  }
  for(let round=0;round<150;round++){
    check();
    if(round%7===0&&g.rerolls){
      assert(g.reroll());rerolls++;check();
    }
    let j=g.choices.findIndex(c=>c.mode!==2);
    if(round>=6)j=Math.floor(r()*3);
    const before=g.assists.map(s=>s.id);
    const c=g.choices[j],replace=Math.floor(r()*6);
    if(c.mode!==2&&before.length===6){
      assert(!g.choose(j,10));assert(!g.choose(j,NaN));
      ++swaps;
    }
    assert(g.choose(j,replace));g.pending.length=0;
    assert.equal(g.build.length,9);assert(g.assists.length<=6);
    if(c.mode===2)assert.deepEqual(g.assists.map(c=>c.id),before);
    else if(before.length===6){
      before.splice(replace,1);before.push(c.id);
      assert.deepEqual(g.assists.map(c=>c.id),before);
    }
    assert.equal(g.aidCount,round+1);
    if(round<149){g.draft();g.state='level'}
  }
  assert.equal(seen.size,24);
}
// Exercise each trigger and confirm that each has an actual effect.
for(const c of Sim.assists){
  const emitted=[];
  const g=new Sim(0,0,e=>emitted.push(e),{random:rng(172)});
  g.startTrial();g.choices=[c];g.choose(0);g.p.hp=52;g.p.energy=10;g.p.inv=0;
  g.dashOrigin={x:0,y:0};g.dashAngle=0;
  g.bullet(g.enemies[0],0,2,.1,1);
  g.t+=.2;
  if(c.mode===1){g.tickSupport();assert(!emitted.some(e=>e.type==='assist'));g.kills=100;g.justDashed=true}
  const before=emitted.length;
  g.tickSupport();
  const effects=emitted.slice(before);
  assert.equal(effects.filter(e=>e.type==='assist').length,1);
  assert(effects.length>1||g.well||g.eclipse>0||g.warnings.length||g.cranes.length||g.p.energy>10||g.p.hp>52);
  g.justDashed=false;g.tickSupport();
  assert.equal(emitted.filter(e=>e.type==='assist').length,1);
  for(let i=0;i<280;i++){if(g.state==='level')g.choose(0);g.step(1/60,{})}
  assert(Number.isFinite(g.kills)&&Number.isFinite(g.p.hp));
}
console.log({screens,swaps,rerolls,unique:Sim.assists.length,repeatInTwo:0});
for(let h=0;h<8;h++){
  const r=rng(104822+h);
  const events=new Set(),g=new Sim(h,0,e=>{if(e.type==='assist')events.add(e.id)},{random:r});
  g.startTrial();let peak=0,levels=0;
  for(let step=0;step<60*170;step++){
    if(g.state==='level'){
      levels++;
      const preferred=g.choices.findIndex(c=>c.mode!==2);
      assert(g.choose(preferred>=0?preferred:0,levels%6));
    }
    const t=g.t;
    g.step(1/60,{x:Math.cos(t),y:Math.sin(t),dash:step%240===0,ult:g.p.energy>=100});
    if(step%60===0){
      peak=Math.max(peak,g.enemies.length);
      assert(g.enemies.length<=260&&g.assists.length<=6);
      assert(g.warnings.length<650&&g.cranes.length<180&&g.shots.length<340);
      assert(g.drops.length<1500);
      for(const item of [...g.enemies,...g.cranes,...g.shots,...g.drones])assert(Number.isFinite(item.x)&&Number.isFinite(item.y));
    }
    if(g.state==='lose')break;
  }
  console.log(g.base.model,'round',g.round,'kills',g.kills,'peak',peak,'support picks',levels,'types triggered',events.size);
  assert(levels>=6&&events.size>=5&&g.round>=2);
}

