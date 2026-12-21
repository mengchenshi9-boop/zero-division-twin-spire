'use strict';
// Equip a mastered pair and exercise the same launch paths as the client.
// These builds represent late-game accounts, not starter power.
const A=require('node:assert/strict'),C=require('../src/campaign.js'),{start,drive,stage,inputs,pick,save}=require('./team.cjs');
const {rng}=require('./expedition.cjs'),{veteran}=require('./court.cjs');
const {Relay:T,Concert:D,Spire:S,Journey:J,Forge:F,Sky}=globalThis;
function load(key){
 const d=veteran(T.pairs[key][0]);
 d.sky.xp[key]=48;d.sky.dedicated[key]=1;d.sky.branches[key]=1+key%2;d.sky.secret[key]=1;
 d.forge.gear.fill(3);d.forge.kits[key]={wear:[key%8,8+(key*5+1)%8],signs:[0,2]};
 d.sky.plans[Sky.code(d.forge.kits[key].wear)]=1;d.sky.bound[key]=1;
 return d;
}
function inspect(g,d,key){
 const f=g.band.forge,r=d.record[0].summary,A1=r.sky;
 A.equal(f.end,4);A.equal(f.odes,f.answers);A.equal(f.crowned,true);
 A.equal(A1.odes,f.odes);A.equal(f.echoes,A1.echoes);A(f.temps>=f.echoes);
 A.equal(f.vow,1+key%2);A.equal(A1.vows,f.vows);A.equal(A1.temps,f.temps);
 A(!A1.tower);A(!d.sky.camp);A(!d.sky.climbs);A.equal(d.sky.best[key],0);
 A.deepEqual(C.normalize(d).sky,d.sky);
 return [f.odes,f.echoes,f.vows,f.temps];
}
let totals={};
function account(label,values){const z=totals[label]||=[0,0,0,0,0];z[0]++;values.forEach((v,i)=>z[i+1]+=v)}
const keys=process.argv.includes('full')?T.pairs.map((_,i)=>i):[0,6,12,18,22,27];
for(const k of keys){
 const d=load(k),{win,v}=stage(k,false,1,true,{auto:true,d,seed:11+k});
 A(win);A(v.g.band.forge.odes>0);A(v.g.band.forge.vows>0);A(v.g.band.forge.temps>0);
 const st=inspect(v.g,d,k);A(st[1]>0);account('story',st);
 const ore=d.forge.ore,xp=d.sky.xp[k],runs=d.runs,rec=d.record.length;
 A(v.g.continueEndless());
 drive(v.g,v.g.t+(k===22?600:146),{seek:true});
 const re=save(v);
 A(d.forge.ore===ore+re.forge.ore);A.equal(d.sky.xp[k],xp+re.sky.xp);A(!re.sky.first&&!re.sky.alloy);
 A.equal(d.runs,runs);A.equal(d.record.length,rec);
 const end=inspect(v.g,d,k);A(end[0]>st[0]);A(end[1]>st[1]);
 account('endless',end.map((v,i)=>v-st[i]));
 for(const rush of [true,false]){
   const duo=T.pairs[k].slice();if(rush)duo.reverse();
   const run=start(...duo,2,{d:load(k),auto:true,seed:122+k}),{g}=run;
   A(rush?g.startRush():J.start(g,J.plan(rng(123+k)),k%2));
   while(g.t<1050&&['play','level','route'].includes(g.state)){
     if(g.state==='play'){g.step(1/60,inputs(g));continue}
     if(F.canTune(g)&&g.special!==''){const old=F.forms(g);A(F.tune(g,[old[0],(old[1]+1)%6],g.band.style,4))}
     if(g.state==='route'){A(J.enter(g,0));continue}
     pick(g,{style:k%3});
   }
   A.equal(g.state,'win');save(run,true);
   const m=inspect(g,run.d,k);A(m[3]>0);account(rush?'rush':'journey',m);
 }
}
for(const [label,row] of Object.entries(totals)){
 A(row.every(v=>v>0));console.log('PASS',label,'runs, finishers, echoes, vows, fusions',row.join('/'));
}
