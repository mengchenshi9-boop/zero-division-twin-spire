'use strict';
const {run}=require('./paths.cjs'),{veteran,follow}=require('./court.cjs'),C=require('../src/campaign.js'),Sim=require('../src/sim.js'),R=require('../src/resonance.js'),D=require('../src/corona.js'),{rng}=require('./expedition.cjs');
const A=require('node:assert/strict');
function measure(id,side) {
  const d=veteran(Math.floor(id/3)),g=new Sim(d.hero,0,()=>{},{...C.loadout(d),contracts:[],random:rng(152)});
  D.start(g,id,side,1);
  for(let i=0;i<60*115+2&&g.state==='play';i++)g.step(1/60,follow(g));
  const log=C.summary(g).damage;
  const share=(s,k)=>Math.round(1000*(s.path?.[k]||0)/Object.values(s).reduce((t,r)=>t+r[k],0))/10;
  const m=Object.entries(log).filter(([k])=>k.startsWith('mix')).reduce((n,[_,s])=>n+s.boss,0);
  const boss=share(log,'boss');
  const other=run(id,side).g;
  return {id,side,name:R.paths[id].name,time:Math.round(g.t),win:g.state==='win',hp:Math.round(g.p.hp),casts:g.res.casts,signature:share(other.damageLog,'total'),finish:Math.round(1000*(other.damageLog.finale?.total||0)/Object.values(other.damageLog).reduce((n,r)=>n+r.total,0))/10,fb:Math.round((log.finale?.boss||0)/5380),boss,fused:Math.round(m/5380),
    top:Object.entries(log).sort((a,b)=>b[1].boss-a[1].boss)[0][0]};
}
const rows=[];
for(let i=0;i<24;i++)for(let j=0;j<2;j++)rows.push(measure(i,j));
for(let i=0;i<24;i++){
  const l=rows.slice(i*2,i*2+2);
  console.log(i,l[0].name,...['signature','finish','boss','fb','time'].map(k=>k+'='+l.map(x=>x[k]).join('/')));
}
console.log('PASS',rows.filter(q=>q.win).length,'wins, average signature',rows.reduce((s,q)=>s+q.signature,0)/48,'average boss',rows.reduce((s,q)=>s+q.boss,0)/48,'with finisher',rows.reduce((s,q)=>s+q.signature+q.finish,0)/48,rows.reduce((s,q)=>s+q.boss+q.fb,0)/48);
A(rows.every(q=>q.casts>0));

