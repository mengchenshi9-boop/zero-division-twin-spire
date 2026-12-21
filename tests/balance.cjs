'use strict';
// Standalone, no browser or renderer. node tests/balance.cjs [seeds] [compact]
const assert=require('node:assert/strict');
const Sim=require('../src/sim.js');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
function simulate(hero,difficulty,seed,mode='circle',meta={}){
  const stats={hero,difficulty,seed,mode,peak:0,seen:0,ult:0,hit:0,hurt:0,elite:0,evolve:0,dash:0,bossTime:0,hp:0,snapshots:[]};
  let game;
  const random=rng(seed);
  const emit=e=>{
    if(typeof stats[e.type]==='number')stats[e.type]++;
    if(e.type==='level' && !stats.first)stats.first=game.t;
    if(e.type==='wave'&&e.wave===6) stats.hp=game.p.hp;
    assert(Number.isFinite(e.x)&&Number.isFinite(e.y)&&e.type);
  };
  game=new Sim(hero,difficulty,emit,{...meta,random});
  const dt=1/60;
  const turn=rng(seed*42);
  let phase=0;
  for(let tick=0;tick<420*60;tick++){
    if(game.state==='level'){
      assert.equal(game.choices.length,3);
      assert.equal(new Set(game.choices.map(c=>c.id)).size,3);
      assert(game.choose(mode==='chaos'?Math.floor(turn()*3):0));
    }
    if(game.state!=='play')break;
    const s=game.p;
    if(tick%90===0) phase=turn()*2*Math.PI;
    const move=mode==='idle'?0:mode==='chaos'?phase:game.t;
    const input=mode==='idle'?{}:{x:Math.cos(move),y:Math.sin(move),ult:s.energy>=100,dash:mode==='chaos'&&turn()<.003};
    game.step(dt,input);
    if(tick%60===0){
      assert(Number.isFinite(s.x)&&Number.isFinite(s.y)&&Number.isFinite(s.hp));
      assert(game.enemies.length<=265);
      assert(game.build.filter(c=>c.kind==='weapon').length<=4);
      assert(game.build.filter(c=>c.kind==='passive').length<=5);
      stats.peak=Math.max(stats.peak,game.enemies.length);
      stats.seen+=game.enemies.length;
      if(tick%3600===0) stats.snapshots.push([Math.round(game.t),game.kills,s.level,Math.round(s.hp),game.enemies.length]);
    }
  }
  stats.t=game.t;stats.state=game.state;stats.kills=game.kills;stats.level=game.p.level;
  stats.elites=game.elites;stats.seen=stats.seen/Math.max(1,game.t);
  stats.bossTime=game.t>300?game.t-300:0;
  stats.build=game.build.map(b=>b.id+b.level).join('/');
  return stats;
}
function report(seeds,compact=false){
  const results=[];
  for(const mode of ['idle','circle','chaos']) for(const difficulty of [0,1]){
    if(compact&&mode==='idle'&&difficulty)continue;
    for(let h=0;h<Sim.heroes.length;h++)for(let seed=0;seed<seeds;seed++) results.push(simulate(h,difficulty,2701+seed,mode));
  }
  const table=[];
  for(const mode of ['idle','circle','chaos']) for(const difficulty of [0,1])for(const hero of Sim.heroes.keys()){
    const row={mode,difficulty,hero};
    const group=results.filter(r=>Object.keys(row).every(k=>r[k]===row[k]));
    if(!group.length)continue;
    row.win=group.filter(r=>r.state==='win').length+'/'+group.length;
    for(const k of ['t','bossTime','first','kills','level','ult','hurt','elites','evolve','peak','seen','hp']){
      const sample=group.filter(r=>k!=='bossTime'||r.t>=300).map(r=>r[k]||0);
      row[k]=sample.length?+mean(sample).toFixed(1):'-';
    }
    table.push(row);
  }
  console.table(table);
  if(!compact)for(const r of results.filter(r=>r.seed===2701&&r.mode==='circle'&&!r.difficulty)){
    console.log('hero',r.hero,r.build,'[time,kills,level,hp,alive]',r.snapshots);
  }
  return results;
}
function endlessContract(){
  const seen=[];
  const g=new Sim(0,0,e=>{if(e.type==='wave'&&e.round&&e.boss)seen.push(g.t);},{random:rng(2701)});
  function tick(){
    if(g.state==='level')assert(g.choose(0));
    g.step(1/60,{x:Math.cos(g.t),y:Math.sin(g.t),ult:g.p.energy>=100});
  }
  assert.equal(g.round,0);assert(!g.continueEndless());
  for(let i=0;i<360*60&&g.state!=='win';i++)tick();
  assert.equal(g.state,'win');
  const carry=()=>[g.p.level,g.p.xp,g.t,g.kills,g.build.map(c=>[c.id,c.level])];
  const before=carry(); assert(g.continueEndless()); assert(!g.continueEndless());
  assert.deepEqual(carry(),before);
  assert(g.endless&&g.p.hp===g.p.maxHp&&g.p.inv>=2);
  assert.equal(g.state,'play');assert.equal(g.round,1);assert(!g.boss);
  assert.equal(g.enemies.length+g.warnings.length+g.shots.length,0);
  for(let i=0;i<140*60&&g.round<3;i++){
    tick();
    assert(g.state==='play'||g.state==='level');
    assert(g.enemies.length<=260);
    if(g.boss)assert(g.boss.maxHp>28500);
  }
  assert.equal(g.round,3);assert.equal(seen.length,2);
  assert(Math.abs(seen[0]-g.endlessStart-50)<1e-6);
  assert(Math.abs(seen[1]-seen[0]-50)<1e-6);
  assert(g.kills>before[3]+2000);
  // Near the long-run cap, equivalent enemies must remain bounded.
  g.round=14; const a=g.addEnemy('bug',0,0);
  g.round=10000; const b=g.addEnemy('bug',0,0);
  assert.equal(a.maxHp,b.maxHp);assert.equal(a.damage,b.damage);assert(b.speed<5);
  g.p.inv=0;g.p.hp=1;g.drops.length=0;
  g.warn('danger',g.p.x,g.p.y,2,.01,99);g.step(1/60,{});
  assert.equal(g.state,'lose');assert(!g.continueEndless());
}
function contracts(){
  const dt=1/60;
  for(let h=0;h<Sim.heroes.length;h++){
    const events=[], game=new Sim(h,0,e=>events.push(e),{random:rng(897),power:5,hull:5,luck:5});
    assert.equal(game.p.maxHp,150); assert.equal(game.dmg,1.25); assert.equal(game.rerolls,7);
    assert.equal(game.build[0].id,Sim.heroes[h].weapon);
    game.step(dt,{x:1,y:1,dash:true,ult:true});
    assert(game.p.inv>0&&game.p.dash>0&&game.p.dashCd>0);
    assert(!game.p.ult);
    const hp=game.p.hp;
    game.hurt(25); assert.equal(game.p.hp,hp);
    for(let i=0;i<10;i++)game.step(dt,{});
    assert(Math.abs(Math.hypot(game.p.x,game.p.y)-5.04)<.001);
    game.p.energy=100;
    game.step(dt,{ult:true});
    assert(game.p.ult>0&&game.p.energy===0);
    assert(events.some(e=>e.type==='ult'&&e.hero===h));
    for(let i=0;i<1800&&game.state==='play';i++)game.step(dt,{});
    assert.equal(game.state,'level');
    const t=game.t,prev=game.choices.map(c=>c.id);
    game.step(dt,{x:1}); assert.equal(game.t,t);
    assert(!game.choose(-1)); assert(!game.choose(3)); assert(!game.choose('map'));
    assert(game.reroll()); assert.equal(game.rerolls,6);
    assert(!game.choices.some(c=>prev.includes(c.id)));
    assert(game.choose(0)); assert(!game.choose(0)); assert(!game.reroll());
    assert.equal(game.state,'play');
  }
  // Fix the draft input for each pair and verify the gate and all weapon upgrades.
  for(const it of Object.values(Sim.items).filter(item=>item.kind==='weapon')){
    const events=[],g=new Sim(0,0,e=>events.push(e),{random:rng(77)});
    function grant(id){
      g.state='level';g.choices=[g.card(id,g.lv[id]+1)];assert(g.choose(0));
    }
    while(g.lv[it.id]<5) grant(it.id);
    g.draft();assert(!g.choices.some(c=>c.id===it.id));
    grant(it.need);
    g.draft();
    assert.equal(g.choices[0].id,it.id);
    assert(g.choices[0].awakened);
    g.state='level';assert(g.choose(0));
    assert(g.build.some(c=>c.id===it.id&&c.level===6&&c.awakened));
    assert(events.some(e=>e.type==='evolve'&&e.name===it.awaken));
    for(let t=0;t<60;t++){
      g.step(dt,{});if(g.state==='level')g.choose(0);
    }
    assert(g.kills>0);
  }
  const g=new Sim(0,0,()=>{},{random:rng(16)});
  g.p.hp=12;g.drop(g.p,'heal');g.drop(g.p,'magnet');g.drop({x:19,y:19},'gem');
  g.collect(dt);assert.equal(g.p.hp,38); assert(g.drops[0].pulling);
  g.drop(g.p,'bomb');g.addEnemy('bug',3,3);g.collect(dt);
  assert.equal(g.kills,1); assert(g.drops.length>1);
  for(let i=0;i<90;i++)g.collect(dt);
  assert(g.p.xp>=3);
  g.hurt(999);g.step(dt,{});assert.equal(g.state,'lose');
  assert.deepEqual(simulate(3,0,2701),simulate(3,0,2701));
  const victory=simulate(0,0,2701);
  assert.equal(victory.state,'win');assert(victory.t>=300&&victory.kills>3000);
  endlessContract();
  console.log('Passed: 8 heroes, dash, ult, pause/reroll, 11 evolutions, drops, replay, loss, victory and endless rounds.');
}
module.exports={rng,simulate,report,contracts};
if(require.main===module){
  contracts();
  if(process.argv[2]!=='test')report(Math.max(1,+process.argv[2]||1),process.argv[3]==='compact');
}

