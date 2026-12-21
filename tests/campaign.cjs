'use strict';
const A=require('node:assert/strict');
const C=require('../src/campaign.js'),M=require('../src/missions.js'),Sim=require('../src/sim.js');
const {rng}=require('./expedition.cjs');
const plain=()=>({...C.fresh(),hero:0,signs:[],wear:[-1,-1,-1,-1]});
const profile=()=>({...plain(),stars:Array(8).fill(7),clears:Array(8).fill(1),coins:1e6,metal:1e6});
const near=(x,y)=>A(Math.abs(x-y)<.0001,x+' is not '+y);
function make(settings={},events=[]){
  const d={...plain(),...settings};
  return new Sim(d.hero,d.hard,e=>events.push(e),{...C.loadout(d),random:rng(98)});
}

function contracts(){
  const normal=make();
  const p=make({contracts:[0,1,2]}),other=make({contracts:[3,4,5],signs:[12]});
  const a=normal.addEnemy('gun',7,0),b=p.addEnemy('gun',7,0),c=other.addEnemy('gun',7,0);
  A.equal(p.density,1.32);A.equal(b.maxHp,Math.round(a.maxHp*1.35));near(b.speed,a.speed*1.22);
  A.equal(other.p.maxHp,65);A.equal(other.hitFactor,1.45);a.cd=c.cd=0;
  normal.moveEnemies(1/60);other.moveEnemies(1/60);near(c.cd,a.cd*.7);
  other.hurt(300);A(!other.revived);A.equal(other.p.hp,0);
  const low=C.settle(plain(),victory(normal),false,rng(93));
  A(C.settle(plain(),victory(p),false,rng(93)).coins>low.coins);
  const hard=make({hard:1});A(C.settle(plain(),victory(hard),false,rng(93)).coins>low.coins);
}
function progression(){
  const d=plain(),random=rng(89),g=make(d);
  g.p.hp=43;
  const start=C.settle(d,victory(g,{objectDone:false}),false,random);
  A.equal(d.stars[0],1);A.equal(start.earned,1);A.equal(start.gear.length,2);A(start.first);
  A.equal(C.settle(d,g),null);
  const first={...d};
  A(g.continueEndless());A(!g.continueEndless());
  g.kills+=840;g.elites+=2;g.t+=120;g.rerolls=9;g.nextRound();g.nextRound();g.state='lose';
  A.equal(g.rerolls,9);A.equal(g.stage,2);
  const end=C.settle(d,g,false,random);
  A.equal(end.gear.length,1);A.equal(d.highRound,3);
  A.equal(first.coins+end.coins,d.coins);A.equal(d.record.length,1);A.equal(d.runs,1);A.equal(d.wins,1);A.equal(d.kills,1840);
  A.equal(C.settle(d,g),null);
  const two=C.settle(d,victory(make(d),{objectDone:false}),false,random);
  A.equal(two.earned,1);A(!two.first);A.equal(d.stars[0],5);
  const three=C.settle(d,victory(make(d),{revived:true}),false,random);
  A.equal(three.earned,1);A.equal(three.stars,3);A.equal(d.stars[0],7);
  const normal=C.settle(d,victory(make(d)),false,random);
  A.equal(normal.earned,0);
  const every=profile();
  for(let j=0;j<4;j++)every.gear[j]={rank:1,lv:6,mod:11};
  const same=C.settle(every,victory(make(every)),false,()=>0);
  A.equal(same.gear[0].change,'品质提升');A.equal(same.gear[1].metal,9);
  A.deepEqual(every.gear[0],{rank:3,lv:6,mod:11});
  for(let j=0;j<17;j++)C.settle(d,victory(make(d)),false,random);
  A.equal(d.record.length,12);A.equal(d.runs,21);
  const partial=plain();
  const retreat=C.settle(partial,Object.assign(make(),{kills:51,t:42,elites:1}),true);
  A.equal(retreat.gear.length,1);A.equal(partial.wins,0);A.equal(C.totalStars(partial),0);
  const trial=make();A(trial.startTrial());A.equal(C.settle(d,trial),null);
  const rush=make(),log=plain();A(rush.startRush());
  const index=rush.choices.findIndex(c=>c.mode===2);A(index>=0);A(rush.choose(index));
  A.equal(rush.pending.length,1);walk(rush,1.5);A.equal(rush.pending.length,1);
  walk(rush,1);A(rush.boss);A.equal(rush.pending.length,0);
  rush.rerolls=11;M.nextRush(rush);A.equal(rush.rerolls,11);
  rush.rushWon=8;rush.state='win';rush.t=423;
  const prize=C.settle(log,rush);A.equal(log.marathon,8);A.equal(prize.gear.length,4);
  A.equal(C.totalStars(log),0);A.equal(log.record[0].t,123);
  console.log('Settlement OK. Split stars, repeated drops, retreats, trials, rush, endless and 6 contracts.');
}
function depths(){
  const d=plain();
  for(let z=0;z<8;z++){
    d.stage=z;A.equal(C.maxDepth(d),0);
    C.settle(d,victory(make(d)),false,rng(z));
    for(let f=1;f<=5;f++){
      A.equal(C.maxDepth(d),f);d.selectedDepth[z]=f;
      const g=make(d);A.equal(g.depth,f);g.t=18;
      const elite=g.addEnemy('elite',7,0);A(elite.variant);M.eliteVolley(g,elite,7);
      M.tick(g,1/60);
      const native=g.enemies.find(e=>e.type==='native');A(native);g.volley(native,6);
      A.equal(g.enemies.filter(e=>e.hunter).length,f>=2?3:0);
      A.equal(g.warnings.filter(e=>e.r===1.94).length,f>=3?8:0);
      g.kills=35;M.killed(g,g.addEnemy('bug',6,2));
      A.equal(g.warnings.filter(e=>e.r===2.53).length,f>=4?1:0);
      M.createFinal(g);A(g.boss);A.equal(!!g.mirror,f===5);
      if(f===5){
        A.notEqual(g.mirror.zoneId,g.boss.zoneId);
        if(z%2)g.mirror.hp=0;else g.boss.hp=0;
        M.checkBoss(g);A(!g.mirror);A(g.boss.hp>0);A.equal(g.state,'play');
      }
      g.boss.hp=0;g.t=g.zone.seconds+2;g.wave=6;g.elites=3;g.step(1/60);
      A.equal(g.state,'win');
      const prize=C.settle(d,g,false,()=>.95);
      A.equal(prize.newDepth,f);A.equal(prize.gear.length,3);A.equal(d.bestDepth[z],f);
      if(f===5)A.equal(prize.gear.at(-1).rank,3);
      A.equal(C.normalize(d).bestDepth[z],f);
    }
  }
  console.log('Rift rules OK. All 40 unlocks, native skills, both boss orders and guaranteed legendary.');
}
saves();economy();signs();relicsAndSets();contracts();progression();depths();

function walk(g,sec){for(let i=0;i<Math.round(sec*60);i++)g.step(1/60)}
function victory(g,opts={}){
  return Object.assign(g,{state:'win',kills:1000,elites:4,t:g.zone.seconds+4,objectDone:true},opts);
}
function saves(){
  A.throws(()=>C.normalize(null));A.throws(()=>C.normalize({schema:3,coins:8,meta:{}}));
  const s=C.normalize({coins:65,meta:{power:5,hull:2,luck:3},hero:3,record:[{h:3,k:11}]},true);
  A.equal(s.coins,185);A.equal(s.meta.power,5);A.equal(s.record[0].stage,0);A(s.imported);
  const d={...C.fresh(),wear:[1,0,2,3],signs:[19,18,1,1,3],contracts:[0,0,1,2,3],hero:999,stage:-7,autopick:-1};
  d.selectedDepth.fill(5);d.plans=[{wear:d.wear,signs:d.signs}];
  const saved=C.normalize(d);
  A.deepEqual(saved.wear,[-1,-1,-1,-1]);A.deepEqual(saved.signs,[1,3]);
  A.deepEqual(saved.contracts,[0,1,2]);A.deepEqual(saved.plans[0].signs,[1,3]);
  A.equal(saved.hero,7);A.equal(saved.stage,0);A.equal(saved.autopick,0);
  A.equal(C.depth(saved),0);A.equal(saved.selectedDepth[4],0);
  A.deepEqual(C.normalize(JSON.parse(JSON.stringify(saved))),saved);
}
function economy(){
  const d=profile();
  for(const t of C.TALENTS){
    for(let j=0;j<t.max;j++){
      const expected=d.coins-C.cost(d,t);
      A(C.buy(d,t.id));A.equal(d.coins,expected);A.equal(C.loadout(d).bonus[t.stat],t.value*(j+1));
    }
    A.equal(C.buy(d,t.id),false);
  }
  const poor=plain();poor.coins=poor.metal=0;
  for(const fn of [C.buy,C.strengthen,C.tune,C.promote])A(!fn(poor,fn===C.buy?'power':0));
  d.gear={};
  for(const it of C.GEAR){
    const i=it.id;A(!C.craft(plain(),i));A(C.craft(d,i,rng(i)));A(!C.craft(d,i));
    const g=d.gear[i],mod=g.mod;A(C.tune(d,i,rng(i)));A.notEqual(g.mod,mod);
    const old=C.gearStats(it,g)[it.stat];
    for(let j=0;j<8;j++){
      const price=C.price(g),coins=d.coins,metal=d.metal;
      A(C.strengthen(d,i));A.equal(d.coins,coins-price.coins);A.equal(d.metal,metal-price.metal);
    }
    A(!C.strengthen(d,i));A(C.promote(d,i));A(C.promote(d,i));A(!C.promote(d,i));
    A.equal(g.lv,8);A.equal(g.rank,3);A(C.gearStats(it,g)[it.stat]>old);
  }
  for(const s of C.SETS){
    d.wear=[0,1,-1,-1].map(i=>i<0?i:s.id*4+i);
    const bonus=d.wear.reduce((n,id)=>id<0?n:n+(C.gearStats(C.GEAR[id],d.gear[id])[s.stat]||0),0);
    A.equal(C.equipment(d).all[s.stat],bonus+s.value);
    A.equal(C.loadout(d).sets.length,0);
    d.wear=[0,1,2,3].map(j=>s.id*4+j);
    A.deepEqual(C.loadout(d).sets,[s.id]);
  }
  C.autoWear(d);A(d.wear.every((id,j)=>C.GEAR[id].slot===j));
  for(let h=0;h<8;h++){
    const n=C.fresh();n.hero=d.hero=h;
    const beginner=C.tactics(n,true);
    A.equal(beginner.signs.length,2);A(!beginner.signs.some(id=>C.SIGILS[id].need>0));
    const plan=C.tactics(d,true);
    A.deepEqual(C.loadout(d).sets,[plan.set]);A.equal(plan.signs.length,3);
    for(let i=0;i<=10;i++){
      d.xp[h]=C.threshold(i);A.equal(C.mastery(d.xp[h]),i);
      const load=C.loadout(d);A.equal(load.rank,i);
      const e=make(d);A.equal(e.p.maxHp,100+load.bonus.life);A.equal(e.rerolls,2+load.bonus.roll);
      near(e.dmg,1+load.bonus.damage/100);
    }
  }
  const test=profile();test.kills=3500;test.hardWins.fill(1);test.gear=d.gear;test.xp.fill(99);test.highRound=5;test.marathon=8;test.eliteKills=83;
  test.vault.paths.fill(3);test.vault.stars.fill(7);test.vault.book.fill(4);test.vault.deep.fill(10);
  for(const k of ['clears','best','casts','rounds'])test.band[k].fill(8);test.band.seals.fill(15);
  test.vault.relay.wins=28;test.vault.relay.stars.fill(7);
  test.vault.challenges=120;test.vault.chords=Array.from({length:120},(_,i)=>i);
  for(const key of ['gear','pages','journeys','marathon','octave'])test.forge[key].fill(['gear','pages'].includes(key)?3:8);
  for(const key of ['seen','used','relics','secret','plans'])test.sky[key].fill(1);
  test.sky.best.fill(30);test.sky.apex.fill(5);test.sky.xp.fill(48);
  for(const b of C.BADGES){
    A(!C.claim(plain(),b.id));const n=test.coins,m=test.metal;A(C.claim(test,b.id),b.name);A(!C.claim(test,b.id));A.equal(test.coins,n+b.coins);A.equal(test.metal,m+b.metal);
  }
  A.equal(test.badges.length,50);A.deepEqual(C.normalize(test).badges,test.badges);
  console.log('Progression OK. All cores, gear, plans, ranks, set bonuses, badges.');
}
function signs(){
  A.equal(C.maxSigns(plain()),2);
  const d=profile();A.equal(C.maxSigns(d),3);
  for(const sign of C.SIGILS){
    const b=make({signs:[sign.id]});
    for(const [key,n] of Object.entries(sign.stats))near(b.bonus[key],n);
    if(sign.grant)A.equal(b.lv[sign.grant],1);
    if(sign.id===1)A.equal(b.p.energy,100);
    if(sign.id===6){A.equal(b.shield,30);b.hurt(10);A.equal(b.p.hp,100);A(b.shield<30)}
    if(sign.id===7){b.bullet(b.p,0,1,.1,10);b.step(1/60,{dash:true});A(!b.shots.some(s=>s.type==='bullet'))}
    if(sign.id===9){b.p.hp=1;walk(b,.25);near(b.p.hp,1.15)}
    if(sign.id===12){b.hurt(1000);A(b.revived);A.equal(b.p.hp,50);b.p.inv=0;b.hurt(1000);A.equal(b.p.hp,0)}
    if(sign.id===14){const e=make({hero:1,signs:[14]});A.equal(e.lv.blade,2);A.equal(e.ownedWeapons,1)}
    if(sign.id===15){M.level(b);A.equal(b.warnings.filter(e=>e.type==='star').length,3)}
    if(sign.id===16){b.crit=0;b.p.hp=49;const e=b.addEnemy('elite',7,0);b.hit(e,100);A.equal(e.maxHp-e.hp,155)}
    if(sign.id===17){M.killed(b,{elite:true});A.equal(b.eclipse,5)}
    if(sign.id===18){b.step(1/60);A.equal(b.special,'support');A(b.choose(0));A.equal(b.aidCount,1)}
    if(sign.id===19){let n=0;b.beam=()=>n++;M.onUltimate(b);A.equal(n,8)}
  }
  // A med kit at exactly the same spot cannot undo a fatal collision.
  const b=make();b.p.hp=1;b.drop(b.p,'heal');const enemy=b.addEnemy('tank',0,0);enemy.hp=enemy.maxHp=1e6;
  walk(b,1/60);A.equal(b.state,'lose');A.equal(b.p.hp,0);
  console.log('Starting traits OK. All 20 loaded and special effects verified.');
}
function relicsAndSets(){
  const rolls=new Set();
  for(let s=1;s<220;s++){
    const g=make();g.rand=rng(s*13231);g.t=g.zone.seconds*.3;M.draftCheck(g);
    const ids=()=>g.choices.map(c=>c.token);
    const first=ids();A.equal(new Set(first).size,3);
    first.forEach(k=>rolls.add(k));A(g.reroll());A(ids().every(k=>!first.includes(k)));
    const chosen=g.choices[0].token;A(g.choose(0));A.deepEqual(g.relics,[chosen]);
    g.t=g.zone.seconds*.7;M.draftCheck(g);
    A(!ids().includes(chosen));A(g.choose(1));A.equal(g.relics.length,2);
    M.draftCheck(g);A.equal(g.state,'play');
  }
  A.equal(rolls.size,12);
  for(let i=0;i<8;i++){
    const events=[],g=make({},events);g.sets=[i];g.p.hp=70;
    g.justDashed=true;g.dashOrigin={x:0,y:0};
    M.tick(g,.02);g.justDashed=false;
    if(i===1)A.equal(events.filter(e=>e.type==='slash').length,2);
    g.t=15;M.tick(g,.02);
    if(i===0){A(g.pull>0);A.equal(events.filter(e=>e.type==='rail').length,4)}
    if(i===2){for(let j=0;j<18;j++)M.onCrit(g);A.equal(g.queuedArc,1)}
    if(i===3)A.equal(g.shield,15);
    if(i===4){M.level(g);A.equal(g.bounty,4);A.equal(g.p.hp,78)}
    if(i===5){g.bullet(g.p,0,1,.1,10);M.onUltimate(g);A.equal(g.p.energy,48);A.equal(g.shots.length,0)}
    if(i===6){M.killed(g,{elite:true});A.equal(g.chargeSet,1)}
    if(i===7)A(g.well);
  }
  console.log('Relics and sets OK. Collision-free rerolls and all 8 four-piece triggers.');
}

