'use strict';
// Isolated fixtures for the 40 tower items, law breaks, summit and damage caps.
// Full, unmodified combat from fresh profiles is tested in spire.cjs.
const A=require('node:assert/strict'),{start}=require('./team.cjs'),{resume}=require('./spire.cjs');
const {Spire:S,Campaign:C,Forge:F,Concert:D,Arts,Armory:W,Sky}=globalThis;
const clone=v=>JSON.parse(JSON.stringify(v));
const near=(x,y)=>A(Math.abs(x-y)<.0001,'got '+x+', expected '+y);
const tick=(g,t)=>{g.t+=t;Arts.entities(g,t)};
function camp(scale=0){
  const x=start(4,5,0,{d:C.fresh()});
  A(S.start(x.g,{seed:468,scale}));
  const t=x.g.tower;
  t.pick=0;t.offers=[];
  return {...x,t};
}
function field({b,r,scale=0,won=0,risk=false}={}){
  const {g,d,checks,t}=camp(scale);
  if(b!=null)t.boons[b]=1;
  if(r!=null)t.relics[r]=1;
  t.family=S.count(t);t.won=won;t.risk=risk;
  if(won===30)t.stars=12;
  A(S.enter(g));g.stats();
  const c=g.band,p=g.p;
  g.enemies.length=0;
  const enemy=g.addEnemy('tank',0,0);enemy.hp=enemy.maxHp=1e7;
  p.inv=0;
  return {g,d,checks,t,p,c,enemy};
}
function factor(b,opts={},prep=()=>{}){
  const x=field({b,...opts});prep(x);return S.factor(x.g,x.enemy);
}
function delta(b,r,event,seconds=0){
  const {g,enemy}=field({b,r});
  g.band.codaEnd=g.t+2;g.band.sharp=false;g.shield=0;
  S.on(g,event);if(seconds)tick(g,seconds);
  const log=g.damageLog.spire;
  A(log?.total>0||enemy.hp<enemy.maxHp,'failed '+[b,r,event]);return log;
}
const base=field();
delta(0,null,'tag');
{
 const {g}=field({b:1});S.on(g,'dash');A.equal(g.res.nodes.at(-1).kind,'fire');
}
near(factor(2),1.16);near(factor(2,{},({g})=>g.t+=6.01),1);
near(field({b:3}).g.hunt/base.g.hunt,1.18);
delta(4,null,'coda');
near(factor(5,{},({enemy:e})=>e.hp=.33*e.maxHp),1.25);
{
 const {g}=field({b:6});A.equal(g.shield,12);S.on(g,'ult');A.equal(g.shield,24);
 const y=field({b:7});y.p.hp=1;y.c.swaps++;S.on(y.g,'tag');A.equal(y.p.hp,10);y.c.swaps++;S.on(y.g,'tag');A.equal(y.p.hp,10);
 const z=field({b:8});S.on(z.g,'dash');A(z.enemy.freeze>0||z.enemy.slow>0);
}
{
 const harm=b=>{const {g,p}=field({b}),old=p.hp;g.hurt(32);return old-p.hp};
 A(harm(9)<harm(null));
 const {g}=field({b:10});g.shield=65;g.hurt(2);A(g.damageLog.spire?.total>0);
 const y=field({b:11});S.on(y.g,'evolve');A.equal(y.g.shield,7);
}
delta(12,null,'evolve',.4);
near(factor(13,{},({g})=>g.source='reply'),1.3);
{
 const {g}=field({b:14});S.on(g,'tag');near(g.eclipse,.8);
 const y=field({b:15});S.on(y.g,'gravity');A.equal(y.g.res.nodes.at(-1).kind,'gravity');
}
delta(16,null,'tag',.66);near(factor(17,{},({p})=>p.ult=1),1.24);
{
 const {g,c}=field({b:18});c.link=0;S.encounter(g,.1);near(c.link,.83);
 const x=field({b:19});x.p.energy=0;S.on(x.g,'joint');A.equal(x.p.energy,15);
}
near(field({b:20}).p.dashMax/base.p.dashMax,.86);
near(factor(21,{},({c,g})=>c.flash=g.t),1.19);
delta(22,null,'reply');
near(field({b:23}).g.rate-base.g.rate,.10);near(field({b:23}).g.move/base.g.move,1.05);
console.log('PASS 24 boons');
{
 const {g,p,t}=field({r:0});p.hp=10;p.inv=0;g.hurt(9999);A(t.saved);A.equal(p.hp,Math.round(.6*p.maxHp));
 p.inv=0;g.hurt(9999);A.equal(p.hp,0);
 const y=field({r:1});y.p.dashCd=6;y.c.sharp=true;y.p.energy=0;S.on(y.g,'tag');A.equal(y.p.dashCd,0);A.equal(y.p.energy,25);
 const z=field({r:2});z.g.shield=0;S.on(z.g,'evolve');A.equal(z.g.shield,15);S.on(z.g,'joint');A.equal(z.g.shield,30);
 z.g.shield=74;S.on(z.g,'joint');A.equal(z.g.shield,75);
}
delta(null,3,'tag',.38);
{
 const {g,p}=field({r:4});p.hp=20;g.kills+=30;S.encounter(g,0);A.equal(p.hp,27);A(g.pull>0);
}
delta(null,5,'reply',1.55);
near(factor(null,{r:6},({g})=>S.on(g,'evolve')),1.42);
{
 const {g,t}=camp();t.pick=2;t.offers=[7,11,15];t.won=5;
 A(S.choose(g,0));A.equal(t.rolls,7);g.p.hp=10;t.pick=1;t.offers=[2,3,4];A(S.reroll(g));A.equal(g.p.hp,18);
}
near(factor(null,{r:8,risk:true}),1.35);
A.deepEqual(field({r:9}).t.family,[1,1,2,1]);
{
 const {g,c}=field({r:10});c.link=0;S.on(g,'dash');A.equal(c.link,18);A(g.damageLog.spire?.total>0);
 const y=field({r:11});y.g.hurt(1e4);A(y.t.lock);A.equal(y.p.hp,1);A.equal(y.p.inv,3);y.p.inv=0;y.g.hurt(99);A.equal(y.p.hp,0);
 const z=field({r:12});z.c.sharp=true;S.on(z.g,'tag');A(z.g.damageLog.spire?.total>0);
}
for(const source of ['vow','temper'])near(factor(null,{r:13},({g})=>g.source=source),2);
delta(null,14,'reply',1.84);near(factor(null,{r:15},({t})=>t.stars=30),1.5);
console.log('PASS 16 relics');

// Tier laws, checkpoint boundaries, failed and successful challenges.
{
 const x=field({scale:1});x.g.t=x.t.thunder;S.encounter(x.g,0);A.equal(x.t.bolts,1);
 const y=field({scale:2});S.on(y.g,'tag');A(y.g.warnings.some(w=>w.type==='danger'&&w.r===3.64));
 A.equal(S.level({scale:2,seed:0},5).id,5);A.equal(S.level({scale:3,seed:0},5).id,6);
 const v=field({scale:4});v.t.health=5;v.p.hp=13;S.limitHealing(v.g);A.equal(v.p.hp,9);
 const z=field({scale:5});z.g.t=z.t.chainTime;S.on(z.g,'tag');near(z.t.chainTime,z.g.t+7);
 z.g.t+=7.1;S.encounter(z.g,0);A(z.p.hp<z.p.maxHp);A(z.t.chainTime>z.g.t);
 const a=field(),b=field({scale:3});a.g.hurt(40);b.g.hurt(40);A(b.g.p.hp<a.g.p.hp);
}
{
 const {g,d,t}=field();g.t=t.start+t.room.cap+.016;S.advance(g);A.equal(g.state,'lose');A.equal(t.fail,'挑战超时');A.equal(t.won,0);
 A(C.settle(d,g));A(!C.settle(d,g));A.equal(d.sky.climbs,0);
 const q=camp();q.t.won=30;q.t.stars=11;
 A(!S.enter(q.g));A(!S.checkpoint(q.g));
 q.t.stars=12;A(S.retire(q.g));A.equal(q.g.state,'win');
 const receipt=C.settle(q.d,q.g);A.equal(receipt.tower.unlock,true);A.equal(q.d.sky.secret[22],0);
 const z=field({won:30});z.p.hp=0;z.g.state='lose';const r=C.settle(z.d,z.g);
 A.equal(r.tower.won,30);A(!r.tower.hidden);A(z.d.record[0].win);A.equal(z.d.sky.secret[22],0);A.equal(S.maxScale(z.d),1);
 const f=field({won:30});f.t.count=4;S.advance(f.g);A(f.t.hidden);A(C.settle(f.d,f.g).tower.crown);A.equal(f.d.sky.secret[22],1);
}
{
 const {g,d,t,c,checks}=field({won:1});A.equal(t.room.id,3);
 A(D.cast(g));g.t+=.1;S.advance(g);A.equal(t.count,1);A(D.swap(g));
 g.t+=3.1;A(D.cast(g));S.advance(g);A(t.exit);A.equal(t.won,1);
 const total=c.swaps;
 for(let i=0;i<130;i++)g.step(1/60,{tag:true,ult:true,dash:true,joint:true});
 A.equal(c.swaps,total);A.equal(t.won,2);A.equal(checks.answerHit,1);A.equal(g.state,'camp');
 A.equal(t.pick,1);A.equal(t.points,Math.round(120+18+(34-3.2)*4));
 const safe=S.checkpoint(g);A(safe);
 for(const [k,v] of Object.entries({won:31,version:11,pick:2,offers:[0,0,7],report:{},boons:Array(24).fill(3)}))A.equal(S.normalize({...safe,[k]:v}),null);
 const c2=clone(safe);delete c2.report.res;A(!S.normalize(c2));
 A.deepEqual(S.checkpoint(resume(d,safe)),safe);
 const beforeExtra=clone(safe);
 for(const k of ['bookRank','wire','pilotFrames'])delete beforeExtra[k];
 const old=S.normalize(beforeExtra);A(old);A.equal(old.wire,-1);
 const continued=resume(d,old);A.equal(continued.tower.won,2);
 A.equal(continued.res.bookRank,0);A(continued.res.wire>0);
 A.deepEqual(S.checkpoint(continued).report.band.times,safe.report.band.times);
}
{
 // Reprise is pair-specific and ignores the normal gate without advancing it.
 for(const crowned of [0,1])for(let n=0;n<64;n++){
  const d=C.fresh();d.forge.gear.fill(2);d.sky.xp[22]=48;d.sky.dedicated[22]=1;
  d.forge.kits[22].wear=[n>>3,8+n%8];d.sky.bound[22]=d.sky.plans[n]=1;d.sky.secret[22]=crowned;
  A(!Sky.config(d,21).crowned);
  const {g,checks}=start(4,5,0,{d});A(F.lab(g));A(F.routine(g,0,[4,3],0));
  for(let i=0;i<315;i++)g.step(1/60);
  const f=g.band.forge;
  near(f.nextAlloy,61/60+2.4);A.equal(f.echoes,crowned);A.equal(f.temps,1+crowned);A.equal(checks.temper,1+crowned);
  A.equal(checks.answerHit,1);A.equal(C.summary(g).sky.echoes,crowned);
 }
}
console.log('PASS five laws, timeout, hidden loss, banking, locked encore and 128 echo cases');
