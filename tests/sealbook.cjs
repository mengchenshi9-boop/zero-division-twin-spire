'use strict';
// One evolving save. Every new insignia is earned via actual team inputs.
// A second trip with the lead/guest reversed must never reissue the rewards.
const A=require('node:assert/strict'),C=require('../src/campaign.js'),D=require('../src/concert.js'),T=require('../src/relay.js'),B=require('../src/bonds.js');
const {drive,start}=require('./team.cjs'),{rng}=require('./expedition.cjs');
let d=C.fresh(),issued=0,runs=0,paid=0,coins=0,metal=0;
const reload=()=>{const next=C.normalize(JSON.parse(JSON.stringify(d)));A.deepEqual(next.band,d.band);A.deepEqual(next.record,d.record);d=next};
function settle(g,k,won){
  const old=d.band.seals[k],count=d.band.casts[k],sum=g.band.paid,before=d.coins;
  const r=C.settle(d,g,!won,rng(425+k));
  A(r?.band);A.equal(C.settle(d,g),null);
  A.equal(d.band.casts[k],count+g.band.combo-sum);
  A.equal(d.band.clears[k],won?1+Math.floor((runs-1)/28):1);
  A.equal(r.band.earned,B.bits(d.band.seals[k]&~old));
  issued+=r.band.earned;A.equal(issued,B.total(d.band));A.equal(d.coins,before+r.coins);
  A.equal(d.runs,runs);A.equal(d.record.length,Math.min(runs,12));
  A.equal(d.record[0].summary.band.key,k);A.equal(d.record[0].summary.band.combo,g.band.combo);
  reload();
  return r.band;
}
for(const second of [false,true])for(const [k,pair] of T.pairs.entries()){
  const [a,b]=second?pair.slice().reverse():pair;
  const {g}=start(a,b,1,{d,seed:255+k,auto:true});
  A.equal(g.band.marks,second?15:0);
  drive(g,210,{style:k%3});A.equal(g.state,'win');runs++;
  const receipt=settle(g,k,true);
  A.equal(receipt.earned,second?0:3,JSON.stringify({k,receipt,u:g.band.ults,c:g.band.combo}));
  if(second){A.equal(receipt.total,4);continue}
  A(g.continueEndless());
  const end=g.t+(k<5?280:176);
  drive(g,end,{style:k%3});A.equal(g.state,'play');A(g.round>=(k<5?6:4));
  A.equal(settle(g,k,false).earned,1);A.equal(d.band.seals[k],15);
  if(issued<112)A(!C.claim(d,31));
}
A.equal(issued,112);A.equal(runs,56);
for(const b of C.BADGES.slice(27,32)){
   const before=[d.coins,d.metal];
   A(C.claim(d,b.id),b.name);A(!C.claim(d,b.id));reload();A(!C.claim(d,b.id));
   A.equal(d.coins-before[0],b.coins);A.equal(d.metal-before[1],b.metal);paid++;
   coins+=b.coins;metal+=b.metal;
}
A.equal(paid,5);
console.log('PASS one profile:',runs,'wins',issued,'new seals, reversed leads 0 repeats,',paid,'one-time badges worth',coins,'+',metal,'record cap',d.record.length);
