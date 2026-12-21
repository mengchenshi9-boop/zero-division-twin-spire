'use strict';
const assert=require('node:assert/strict'),C=require('../src/campaign.js'),J=require('../src/journey.js'),G=require('../src/sim.js');
const F=require('../src/forge.js'),D=require('../src/concert.js'),W=require('../src/armory.js'),T=require('../src/relay.js');
const {start,drive,pick,inputs,save}=require('./team.cjs'),{rng}=require('./expedition.cjs'),{veteran}=require('./court.cjs');
let swaps=0,replies=0,hops=0,guards=0,tunes=0;
function run(k,rush,full,breakAfter=0,stable=false){
  const [a,b]=(rush?T.pairs[k].slice().reverse():T.pairs[k]);
  const d=full?veteran(a):C.fresh();d.signs=[1,3];d.contracts=[];d.hard=0;d.selectedDepth.fill(0);
  if(full)d.forge.gear.fill(3);
  const f=d.forge;
  if(full)f.kits[k]={wear:[k%8,8+k%8],signs:[k%16,(k+7)%16]};
  const v=start(a,b,k%8,{seed:5+k*29,d,auto:k%2===0}),{g}=v,c=g.band;
  const l=c.forge;
  const launch=rush?g.startRush():J.start(g,J.plan(rng(351+k)),k%2);
  assert(launch);assert(!g.trial&&!g.depth&&!!g.rush===rush);assert.equal(l,c.forge);
  const startTime=g.t,members=c.team.map(h=>G.heroes[h].weapon);
  assert(!J.start(g,J.plan(rng(77)),1));assert(!g.startRush());
  let transitions=0,frags=0,changed=0,boss=null,t1=0,falls=0;
  const shift=()=>{
    if(!F.canTune(g)||stable)return;
    const p=F.forms(g),m=g.build.map(x=>x.id),links=g.res.links.map(q=>q.id);
    assert(!F.tune(g,[-1,1],1)&&!F.tune(g,[2,8],2)&&!F.tune(g,[5,0],4));
    const pair=[(p[0]+2)%6,(p[1]+(changed%2?2:1))%6];
    assert(F.tune(g,pair,(c.style+1)%3));assert.deepEqual(F.forms(g),pair);
    assert.deepEqual(g.build.map(x=>x.id),m);assert.deepEqual(g.res.links.map(q=>q.id),links);
    changed++;tunes++;
  };
  const check=()=>{
    assert.equal(g.res.wait.length,0);assert.equal(g.res.nodes.length,0);
    assert(!c.signal&&!c.repeatAt&&c.codaEnd<g.t);assert.equal(c.ready,g.t);
    assert.equal(l,c.forge);
    assert(g.enemies.length===0);assert.equal(g.shots.length,0);
    if(rush)assert.equal(c.link,100);
    assert(!F.remaining(g));hops++;
  };
  while(g.t<startTime+750){
    if(g.state==='level'){
      if(rush){
        assert(['support','relic',''].includes(g.special),g.special);
        if(g.special){
          assert(F.canTune(g));assert.equal(g.res.links.length,2);
          if(breakAfter&&g.rushWon===breakAfter)break;
          if(g.rushWon>0)check();shift();transitions++;
        }
      }
      pick(g,{style:k%3});continue;
    }
    if(g.state==='route'){
      if(breakAfter&&g.route.won===breakAfter)break;
      shift();const rank=g.p.level,stored=c.swaps,lead=g.hero;
      assert(J.enter(g,(k+g.route.won)%2));assert(!J.enter(g,0));transitions++;check();
      assert.equal(g.p.level,rank);assert.equal(g.hero,lead);assert.equal(c.swaps,stored);
      continue;
    }
    if(g.state!=='play')break;
    assert(!F.canTune(g));
    for(const gun of members)assert(g.lv[gun]>0,gun);
    const inp=inputs(g,1);if(c.auto)delete inp.joint;
    g.step(1/60,inp);
    if(g.boss&&!boss){boss=g.boss;t1=g.t}
    if(boss&&boss.hp<=0){falls+=g.t-t1;boss=null;frags++}
    assert(Number.isFinite(g.p.hp)&&g.p.hp>=0&&g.p.hp<=g.p.maxHp);
    assert.equal(g.hero,c.team[c.active]);assert.equal(g.res.links.length<=2,true);
    assert(g.res.wait.length<96&&g.res.nodes.length<=30);
  }
  const won=g.state==='win';
  if(!won&&!breakAfter)console.log('incomplete',k,rush,full,g.state,g.t,c.swaps,g.rushWon,g.route?.won);
  assert(won||breakAfter);assert.equal(frags,breakAfter||(rush?8:3));
  assert.equal(c.forge.changes,changed);
  if(!breakAfter){assert.equal(transitions,rush?8:2);assert(changed>0||stable)}
  assert(c.swaps&&c.combo&&c.perfect&&l.casts&&g.damageLog.forge?.hits);
  assert.equal(c.ults.length,2);
  const old=C.normalize(d),receipt=save(v,won);
  assert.equal(d.stars.reduce((a,x)=>a+x,0),old.stars.reduce((a,x)=>a+x,0));
  assert.deepEqual(d.clears,old.clears);assert.deepEqual(d.band.rounds,old.band.rounds);
  assert.equal(d.band.clears[k],old.band.clears[k]);assert(!(receipt.band.got&1));
  assert.equal(f.marathon[k],rush?frags:0);assert.equal(f.journeys[k],!rush&&won?1:0);
  assert.equal(d.record[0].summary.forge.changes,changed);
  const count=rush?Math.floor(frags/2):frags;
  assert.equal(receipt.forge.drops.length,full?0:count);
  assert.equal(new Set(receipt.forge.drops).size,receipt.forge.drops.length);
  assert.equal(f.ore,old.forge.ore+receipt.forge.ore);
  assert.deepEqual(C.normalize(d).forge,f);
  swaps+=c.swaps;replies+=l.answers;guards+=c.guards;
  return [g.t-startTime,c.swaps,c.guards,c.missed,l.casts,l.answers,falls];
}
const mean=rows=>rows[0].map((_,i)=>+(rows.reduce((a,n)=>a+n[i],0)/rows.length).toFixed(2));
for(const rush of [true,false])for(const full of process.argv.includes('full')?[false,true]:[false]){
  const rows=T.pairs.map((_,k)=>run(k,rush,full));
  const t=rows.map(r=>r[0]);
  console.log('PASS',rush?'rush':'route',full?'max':'starter',rows.length,'avg seconds, swaps, counters, misses, casts, replies, boss time',mean(rows).join('/'),'duration range',Math.round(Math.min(...t)),Math.round(Math.max(...t)));
}
run(22,false,false,1);run(18,false,false,2);run(24,true,false,5);
console.log('PASS 3 early cash-outs, party gear and combat summary reload, no stage or endless credit. Swaps '+swaps+' replies '+replies+' counters '+guards+' retunes '+tunes+' clean transitions '+hops);
