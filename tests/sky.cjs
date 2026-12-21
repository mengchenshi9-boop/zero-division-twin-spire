'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),{start}=require('./team.cjs');
const {Sky:S,Forge:F,Concert:D,Armory:W,Relay:T,Pledge:P}=globalThis;
const combinations=new Set(),variants=new Set();
A.equal(new Set(P.list.map(o=>o.name)).size,28);
A.equal(new Set(P.list.map(o=>o.attack)).size,28);
A.equal(new Set(P.list.map(o=>o.defend)).size,28);
const sums=Array(28).fill(0),miss=[];
for(let k=0;k<28;k++){
 const d=C.fresh(),pair=T.pairs[k],b=d.sky;
 d.forge.ore=999;
 A.deepEqual(P.list[k].pair,pair);
 for(const xp of [0,5,6,17,18,47,48]){
   b.xp[k]=xp;b.dedicated[k]=1;b.branches[k]=2;
   const out=C.normalize(d).sky;
   A.equal(out.dedicated[k],+(xp>=6));A.equal(out.branches[k],xp>=18?2:0);
   A.equal(S.tier(xp),+(xp>=6)+Number(xp>=18)+Number(xp>=48));
 }
 for(const side of [1,2])for(const rev of [true,false])for(let mode=0;mode<3;mode++){
   b.branches[k]=side;
   const {g}=start(...(rev?pair.slice().reverse():pair),1,{d});
   A(F.lab(g));A.equal(g.band.forge.end,4);A.equal(g.band.forge.vow,side);
   const ev=[];
   g.emit=e=>{A(Number.isFinite(e.x)&&Number.isFinite(e.y));if(e.type==='answerHit')ev.push(e)};
   const score=F.measure(g,mode,[k%6,(k*5+1)%6],k%3);
   A.equal(score.casts,2);A.equal(score.replies,1);
   A.equal(g.band.forge.odes,1);A.equal(ev.length,1);A.equal(ev[0].key,k);A.equal(ev[0].end,4);
   if(score.reply<=0)miss.push([k,mode,side,rev]);
   if(mode===1)sums[k]+=score.reply;
   A.equal(g.res.wait.length,0);A.equal(g.res.nodes.length,0);
   const z=C.summary(g);A.equal(z.forge.end,4);A.equal(z.sky.vow,side);A.equal(z.sky.odes,1);
   A.deepEqual(C.report(z),z);
   A.equal(C.settle(d,g),null);
   const proc=Bonds.list[k].trigger;
   g.band.nextMix=0;g.band.forge.nextVow=0;g.p.hp=57;g.shield=0;g.p.energy=0;
   const base=g.band.forge.vows,old=g.damageLog.vow?.total||0;
   A(Bonds.passive(g,proc));A.equal(g.band.forge.vows,base+1);
   g.band.nextMix=0;Bonds.passive(g,proc);A.equal(g.band.forge.vows,base+1);
   for(let i=0;i<180;i++)g.step(1/60);
   if(side===1&&!(g.damageLog.vow?.total>old))throw Error('attack '+k+' / '+mode);
   if(side===2)A(g.shield>=4||g.p.hp>57||g.p.energy>=3);
   variants.add([k,mode,rev,side].join('/'));
 }
}
console.log('Dedicated total',variants.size,'boss damage',sums.map(n=>n/4),'empty',miss);A.equal(miss.length,0);
const d=C.fresh(),k=22;
d.forge.ore=800;d.forge.gear.fill(3);
for(let id=0;id<64;id++){
  const wear=[id>>3,8+id%8];d.forge.kits[k].wear=wear;
  d.sky.bound[k]=1;
  const def=S.design(id,[3,3]);A.equal(def.power,144);combinations.add(def.name);
  A.equal(S.config(d,k).alloy,-1);const before=d.forge.ore;
  A(S.unlock(d,id));A(!S.unlock(d,id));A.equal(before-d.forge.ore,8);
  A.deepEqual(d.forge.gear,Array(16).fill(3));
  A.equal(S.config(d,k).alloy,id);
  const {g}=start(4,5,0,{d});
  A(F.lab(g));const f=g.band.forge;
  A(D.swap(g));A.equal(f.temps,0);A(D.cast(g));A(D.swap(g));
  A.equal(f.temps,1);A.equal(g.source,'field');
  g.band.ready=g.t;g.band.window=g.t+.8;A(D.swap(g));A.equal(f.temps,1);
  for(let t=0;t<178;t++)g.step(1/60);
  A(g.damageLog.temper?.total>0,'alloy '+id);
  A.equal(C.summary(g).sky.alloy,id);
  A(F.targets(g));A.equal(f.temps,0);A.equal(f.nextAlloy,0);
  A.deepEqual(C.normalize(d).sky,d.sky);
}
A.equal(combinations.size,64);console.log('PASS 64 distinct recipes, perfect/coda gates and cooldown');
const old=C.fresh();delete old.sky;old.schema=6;old.band.clears[22]=1;old.band.perfect[22]=12;old.forge.unlocks[22]=3;old.forge.ends[22]=2;
const m=C.normalize(old);A.equal(m.sky.xp[22],18);A.equal(m.sky.dedicated[22],0);A.equal(m.forge.ends[22],2);A.deepEqual(C.normalize(m),m);
const bad={...old,schema:7,sky:{camp:{version:1,won:3,report:[]},plans:new Array(909).fill(9),branches:[-1,NaN],seen:['<script>']}};
const cleaned=C.normalize(bad);A.equal(cleaned.sky.camp,null);A.equal(cleaned.sky.plans.length,64);A.equal(cleaned.sky.seen[0],0);
console.log('PASS schema 6 import, malformed 7 load and legacy unlocks');
