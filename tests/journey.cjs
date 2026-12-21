'use strict';
const A=require('node:assert/strict');
const Sim=require('../src/sim.js'),C=require('../src/campaign.js'),J=require('../src/journey.js'),{pilot,rng}=require('./expedition.cjs');
function run(seed=1,side=0,hero=4,d=C.fresh()){
  const options=J.plan(rng(seed*3523));
  A.equal(new Set(options.flat().map(n=>n.z)).size,6);
  A.equal(new Set(options.flat().map(n=>n.boon)).size,6);
  d.hero=hero;const g=new Sim(hero,d.hard,()=>{},{...C.loadout(d),random:rng(seed)});
  const branch=i=>typeof side==='function'?side(i,g):((side>>i)&1);
  A(J.start(g,options,branch(0)));A(!J.start(g,options,0));
  const levels=[],timings=[],hp=[],score=[];
  const sample=()=>{levels.push(g.p.level);timings.push(Math.round(g.t-g.route.origin));hp.push(Math.floor(g.p.hp));score.push(g.kills)};
  while(g.t<590){
    if(g.state==='route'){
      sample();
      const r=g.route,previous={weapons:g.build.slice(),kills:g.kills,items:g.relics.slice(),hp:g.p.hp,roll:g.rerolls};
      A(!J.enter(g,3));A(J.enter(g,branch(r.won)));A(!J.enter(g,1));
      A.deepEqual(previous.weapons,g.build);A.deepEqual(previous.items,g.relics);
      A.equal(previous.kills,g.kills);A(g.rerolls>previous.roll);
      A(!g.boss&&!g.object&&!g.enemies.length&&!g.fields.length&&!g.warnings.length);
      const boon=r.path.at(-1).boon;
      if(![0,5].includes(boon))A.equal(g.p.hp,previous.hp);
    }
    if(g.state==='level'){
      A(g.choices.length>=2);A.equal(new Set(g.choices.map(x=>x.id)).size,g.choices.length);
      A(g.choose(0));A(g.relics.length===new Set(g.relics).size);
    }
    if(g.state!=='play')break;
    g.step(1/60,pilot(g));
    A(Number.isFinite(g.p.hp)&&Number.isFinite(g.p.x)&&Number.isFinite(g.p.y));
  }
  sample();
  A(['win','lose'].includes(g.state));A.equal(g.state==='win',g.route.won===3);A(!g.continueEndless());
  const original=d.stars.slice(),out=C.settle(d,g,false,rng(100));
  A.deepEqual(d.stars,original);A.equal(d.bestRoute,g.route.won);A.equal(d.runs,1);
  A.equal(out.gear.length,g.route.won+g.route.path.slice(0,g.route.won).filter(n=>n.boon>=3).length);
  if(g.state==='win'){A(out.gear.some(j=>j.rank===3));A.equal(d.journeys,1)}
  for(const n of g.route.path.slice(0,g.route.won))A(out.gear.some(k=>C.GEAR[k.id].set===n.z));
  A.equal(C.settle(d,g),null);A.deepEqual(C.normalize(d).record,d.record);
  return {seed,side,hero,path:g.route.path.map(n=>n.z).join(''),n:g.route.won,z:g.stage,t:timings.join('/'),hp:hp.join('/'),lv:levels.join('/'),kills:score.join('/'),stars:g.route.goals,relics:g.relics.length,coins:out.coins,gear:out.gear.length};
}
if(require.main===module){
  const rows=[],count=Number(process.argv[2])||8;
  for(let i=0;i<count;i++)rows.push(run(211+i%8+Math.floor(i/8)*37,i%8,(i+Math.floor(i/8))%8));
  console.table(rows);
  console.log('Journey completions',rows.filter(r=>r.n===3).length,'of',count);
}
module.exports={run};

