'use strict';
// Check that a fresh player can actually finish the tower collection, without
// modifying HP, enemies, timers, currencies, unlocks or scores. Runs through
// all pairs with unlocks earned only through normal battle/settlement.
const A=require('node:assert/strict'),C=require('../src/campaign.js'),{start}=require('./team.cjs'),{play,resume}=require('./spire.cjs');
const {Spire:S,Sky,Relay:T,Armory:W}=globalThis;
let d=C.normalize(C.fresh()),ore=d.forge.ore,paid=0,spent=0,issued=0,climbs=0,time=0,drops=0;
const clone=v=>JSON.parse(JSON.stringify(v));
const reload=()=>{
 const copy=C.normalize(clone(d));
 A.deepEqual(copy,d);A.equal(copy.forge.ore,ore+paid-spent);d=copy;
};
function spend(){
 for(const rank of [1,2])for(let j=0;j<16;j++){
   if(d.forge.gear[j]!==rank)continue;
   const cost=W.price(rank);
   if(W.craft(d.forge,j))spent+=cost;
 }
 for(let i=0;i<64;i++)if(Sky.unlock(d,i)){spent+=Sky.price;A(!Sky.unlock(d,i))}
 for(const b of C.BADGES.slice(40)){
   const canClaim=b.progress(d)>=b.goal&&!d.badges.includes(b.id);
   A.equal(C.claim(d,b.id),canClaim);A(!C.claim(d,b.id));if(canClaim)issued++;
 }
}
function climb(k,scale=0){
 A(scale<=S.maxScale(d));
 const pair=T.pairs[k],key=climbs%2?pair.slice().reverse():pair;
 const id=d.sky.plans.findIndex((owned,i)=>owned&&!d.sky.used[i]);
 if(id!==-1){d.forge.kits[k].wear=[id>>3,8+id%8];d.sky.bound[k]=1}
 const kit=clone(d.forge.kits[k]);
 const x=start(...key,0,{auto:true,d});
 let g=x.g;
 climbs++;
 A(S.start(g,{scale,seed:851+climbs*205,vow:2}));
 while(g.state==='camp'){
   let t=g.tower;
   while(t.pick){
     const card=t.pick===1,seen=card?d.sky.affixes:d.sky.relics;
     let option=t.offers.findIndex(i=>!seen[i]);
     if(option<0&&!card&&seen.some(n=>!n)&&t.rolls){A(S.reroll(g));continue}
     if(option<0)option=Math.max(0,t.offers.findIndex(i=>card?[3,6,9,11,15,18].includes(i):[0,2,6,11,13].includes(i)));
     A(S.choose(g,option));
   }
   if(t.won===10||t.won===22){
     d.sky.camp=S.checkpoint(g);A(d.sky.camp);reload();
     g=resume(d,d.sky.camp);A.deepEqual(S.checkpoint(g),d.sky.camp);
   }
   play(g);
 }
 const prev=clone(d),r=C.settle(d,g);A(r);A.equal(C.settle(d,g),null);
 const t=g.tower;
 A.equal(r.tower.crown,t.hidden&&!prev.sky.secret[k]);
 A.equal(d.sky.points[k],Math.max(prev.sky.points[k],t.points));A.equal(d.sky.camp,null);
 A.deepEqual(kit,d.forge.kits[k]);A.equal(d.runs,climbs);
 paid+=r.forge.ore;drops+=r.forge.drops.length;time+=Math.floor(g.t-300);
 A.equal(d.forge.ore,prev.forge.ore+r.forge.ore);
 if(d.sky.xp[k]>=6)d.sky.dedicated[k]=1;
 if(d.sky.xp[k]>=18)d.sky.branches[k]=1+k%2;
 spend();reload();
 if(t.won<30||!t.hidden)console.log('attempt',climbs,k,scale,t.won,t.stars,t.fail);
 return t.hidden;
}
for(let j=0;j<28;j++){
 const k=(j+22)%28;
 for(let i=0;i<3&&!d.sky.secret[k];i++)climb(k);
 A(d.sky.secret[k],'pair '+k);A(d.sky.seen[k]);
}
for(let tier=1;tier<=5;tier++){
 for(let i=0;i<3&&S.maxScale(d)===tier&&Math.max(...d.sky.apex)<tier;i++)climb(22,tier);
 A.equal(Math.max(...d.sky.apex),tier);
}
for(let j=0;j<48&&d.sky.used.includes(0);j++)climb(j%28);
A(!d.sky.used.includes(0));A(!d.sky.seen.includes(0));
A(d.forge.gear.every(x=>x===3));A(d.sky.plans.every(x=>x===1));
A(d.sky.relics.every(Boolean)&&d.sky.affixes.every(Boolean));A(d.sky.xp.every(x=>x>=48));A.equal(issued,10);
A.equal(d.sky.climbs,climbs);A.equal(d.record.length,12);
console.log('PASS one profile, 28 secret victories, 64 recipes equipped, 24/16 collection, 10 badges',JSON.stringify({climbs,time,ore,paid,spent,balance:d.forge.ore,drops,issued,floors:d.sky.total,bytes:JSON.stringify(d).length}));
