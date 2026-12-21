'use strict';
const {start,pick,inputs,save}=require('./team.cjs'),{veteran}=require('./court.cjs');
const {pilot}=require('./expedition.cjs'),C=require('../src/campaign.js'),D=require('../src/concert.js'),A=require('node:assert/strict');
const rows=[];
for(const max of [false,true])for(const mode of ['single','casual','timed']){
 const results=[];
 for(let z=0;z<8;z++)for(let i=0;i<2;i++){
   const a=(i*3+z)%8,b=(a+1+z%4)%8,d=max?veteran(a):C.fresh();
   if(max){
     d.hard=1;d.contracts=[3,4,5];d.bestDepth[z]=4;d.selectedDepth[z]=5;
   }
   const v=start(a,b,z,{d,seed:109+z+17*i,auto:mode==='casual'}),g=v.g;
   let next=8,used=0,inv=0,hits=0,hp=g.p.hp,low=1,first=0;
   if(max){A.equal(g.depth,5);A.equal(g.difficulty,1);A.deepEqual(g.contracts,[3,4,5])}
   while(['play','level'].includes(g.state)&&g.t<475){
     if(g.state==='level'){pick(g,{style:i?0:2});continue}
     const m=mode==='timed'?inputs(g):pilot(g);
     if(mode==='casual'&&g.t>=next){
       next+=8;
       if(next%16===0)m.dash=true;
       m.tag=true;
     }
     if(g.p.inv>0)inv++;
     g.step(1/60,m);
     if(g.p.hp<hp)hits++;
     low=Math.min(low,g.p.hp/g.p.maxHp);
     hp=g.p.hp;
     if(!first&&g.boss)first=g.t;
     used++;
   }
   A(['win','lose'].includes(g.state));save(v);
   const c=g.band;
   if(mode==='single')A.equal(c.swaps+c.combo,0);
   results.push({w:+(g.state==='win'),t:g.t,inv:100*inv/used,hits,low:100*low,hp:100*g.p.hp/g.p.maxHp,swap:c.swaps,perf:c.perfect,guard:c.guards,miss:c.missed,combo:c.combo,boss:first?g.t-first:0});
 }
 const out={gear:max?'max+3':'fresh',mode};
 for(const k of Object.keys(results[0]))out[k]=+(results.reduce((sum,r)=>sum+r[k],0)/(k==='w'?1:results.length)).toFixed(1);
 rows.push(out);console.log(JSON.stringify(out));
}
