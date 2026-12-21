'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),D=require('../src/concert.js'),B=require('../src/bonds.js'),T=require('../src/relay.js');
const {start}=require('./team.cjs');
let passes=0;
for(const [h,m] of T.pairs)for(const [a,b] of [[h,m],[m,h]])for(const retry of [false,true]){
 const {g,d}=start(a,b,passes%8,{auto:true}),old=C.normalize(d);
 A(D.drill(g));A(!D.drill(g));const u=g.drill,c=g.band;
 const tick=(n=1,input={})=>{for(let i=0;i<n;i++)g.step(1/60,input)};
 A(!c.auto);tick(4,{tag:true,joint:true,ult:true});A.equal(c.swaps,0);
 if(retry){
   tick(1,{dash:true});tick(89);A.equal(u.tries,1);A(!g.p.dashCd);tick(10,{tag:true});A.equal(c.swaps,0);
 }
 tick(1,{dash:true});tick(20);tick(1,{tag:true});A.equal(g.hero,b);
 A.equal(u.step,1);A.equal(c.perfect,1);
 tick(34);
 if(retry){
   tick(1,{joint:true});tick(161);A.equal(u.tries,2);tick(1,{tag:true});A.equal(c.swaps,1);tick(34);
 }
 tick(1,{joint:true});A(c.codaEnd>g.t);tick(33);tick(1,{tag:true});A.equal(g.hero,a);A.equal(c.codas[0],1);
 A.equal(u.step,2);tick(103);A(g.boss);A(D.charging(g));tick(1,{tag:true});A.equal(c.guards,0);
 if(retry){tick(195);A.equal(u.tries,3);A.equal(c.missed,1);tick(133,{x:.23})}
 for(let j=0;j<280&&!D.counter(g);j++)tick();
 A(D.counter(g));tick(1,{tag:true});A.equal(u.step,3);
 A.equal(c.guards,1);A.equal(c.link,100);A.equal(c.swaps,3);A.equal(g.hero,b);
 tick(100);A.equal(g.state,'win');A.equal(g.p.hp,g.p.maxHp);
 A.equal(C.settle(d,g,false),null);A.deepEqual(C.normalize(d),old);passes++;
}
console.log('PASS',passes,'guided drills, all pair orders with and without missed timings, no rewards');
