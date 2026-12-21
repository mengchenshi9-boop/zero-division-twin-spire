'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),S=require('../src/sim.js');
const {start,inputs,pick}=require('./team.cjs'),D=require('../src/concert.js'),T=require('../src/relay.js');
const W=require('../src/armory.js'),F=require('../src/forge.js'),{veteran}=require('./court.cjs');
let total=0,miss=0,tag=0,urgent=0;
const profile=C.fresh();
{
  const g=new S(4,0,()=>{},C.loadout(profile));
  A(!g.startRush(true));A(!g.octave&&!g.rush);
  A(g.startRush());A(!g.octave);A(!g.band);
}
function test(k,reverse,auto,d){
 const pair=T.pairs[k].slice();if(reverse)pair.reverse();
 const [a,b]=pair;
 const {g,checks}=start(a,b,0,{seed:k*281+9,d,auto}),c=g.band,prev=d.forge.octave[k],ore=d.forge.ore;
 A(g.startRush(true));A(!g.trial);const x=g.octave;
 g.rand=(()=>{let t=912;return ()=>((t=(1664525*t+1013904223)>>>0)/4294967296)})();
 const seen=[];
 while(g.t<660&&['level','play'].includes(g.state)){
   if(g.state==='level'){
     if(g.special){
       A.equal(x.used.length,g.rushWon);A(F.canTune(g));A(F.fresh(g,F.plan(g)));
       if(x.used.length){
         const old=F.forms(g);
         const cell=x.used.at(-1),forms=[Math.floor(cell/3)*2,cell%3*2];
         if(a>b)forms.reverse();
         A(!F.tune(g,forms,(c.style+2)%3));A.deepEqual(F.forms(g),old);
         A(!F.tune(g,forms.map(v=>v+1),(c.style+1)%3));
       }
       seen.push(g.round);
     }
     pick(g,{style:k%3});continue;
   }
   const m=inputs(g);
   if(!x.open){
     if(!g.boss){m.tag=false;A(!D.cast(g));A.equal(c.link,100)}
     else if(x.last===g.hero){
       A(!D.cast(g));A(c.link===100);
       m.tag=c.ready<=g.t;
     }else m.tag=false;
   }
   if(auto)m.joint=false;
   g.step(1/60,m);
   if(g.boss&&!x.open)A(g.boss.hp>=g.boss.maxHp*.5||g.state==='win');
 }
 A.equal(g.state,'win',JSON.stringify({k,t:g.t,won:g.rushWon,hp:g.p.hp}));
 A.deepEqual(seen,[1,2,3,4,5,6,7,8]);
 A.equal(new Set(x.used).size,8);A.equal(checks.wardBreak,8);A.equal(x.order.length,8);
 for(let i=1;i<8;i++)A.notEqual(x.order[i-1],x.order[i]);
 const r=C.settle(d,g);
 A.equal(r.forge.firstEight,prev!==8);A.equal(d.forge.octave[k],8);
 A.equal(d.forge.ore,ore+r.forge.ore);A(r.forge.ore>=(prev?8:24)+16);
 A.equal(C.settle(d,g),null);A.equal(d.forge.ore,ore+r.forge.ore);
 A.deepEqual(d.record[0].summary.forge.octave,x.used);
 A.deepEqual(d.record[0].summary.forge.history,x.history);
 A.deepEqual(x.history.map(v=>Math.floor(v.front/3)),x.order);
 A.deepEqual(C.normalize(d).forge,d.forge);
 total+=g.t-300;tag+=c.swaps;miss+=c.missed;urgent+=c.guards;
}
for(let k=0;k<28;k++)test(k,k%2===0,k%3===0,profile);
A.equal(W.count(profile.forge),224);
for(let k=0;k<28;k++)test(k,k%2!==0,k%3!==0,profile);
A.equal(W.count(profile.forge),252);
A.equal(profile.forge.octave.filter(x=>x===8).length,28);
for(const b of C.BADGES.slice(38,40)){A(C.claim(profile,b.id));A(!C.claim(profile,b.id))}
console.log('PASS 56 optional gauntlets, reversed leads, 448 unique-per-run seals, first-time rewards, two one-time achievements, auto/manual controls. Average seconds '+Math.round(total/56)+', swaps '+tag+' parries '+urgent+' missed '+miss);
{
 const {g,d}=start(4,5);A(g.startRush(true));pick(g);const x=g.octave;
 while(!g.boss)g.step(1/60,{});
 const b=g.boss;g.hit(b,1e10,'#fff',true,true);A.equal(b.hp,Math.ceil(b.maxHp*.5));
 g.hit(b,1e10,'#fff',true,true);A.equal(b.hp,Math.ceil(b.maxHp*.5));A(!x.open);
 A(D.cast(g)&&x.open);g.hit(b,1e10,'#fff',true,true);g.step(1/60,{});
 A.equal(x.used.length,1);A.equal(g.state,'level');pick(g);
 while(!g.boss)g.step(1/60,{});
 A(!D.cast(g));A(D.swap(g));A(D.cast(g));A(x.open);
 const r=C.settle(d,g,true);A.equal(r.forge.octave,1);A(!r.forge.firstEight);A.equal(d.forge.octave[22],1);
 console.log('PASS pre-break damage floor, no premature energy use, partial cash-out excludes live boss');
}
