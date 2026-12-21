'use strict';
// Reconstruct the simulation from a serialised camp every floor. Each boss and
// every route objective is defeated by normal input with no forced HP changes.
const A=require('node:assert/strict'),{inputs,start}=require('./team.cjs');
const {Campaign:C,Spire:S,Relay:T,Concert:D,Forge:F}=globalThis,Game=require('../src/sim.js');
const clone=d=>JSON.parse(JSON.stringify(d));
function resume(d,cp){
  const v=S.roster(d,cp),config=C.loadout(v);
  Object.assign(config,{bonus:cp.meta,depth:0,gearIds:cp.report.gear,sets:cp.sets});
  const g=new Game(v.hero,0,()=>{},config);
  A(D.start(g,D.config(v)));
  A(S.start(g,{checkpoint:cp}));
  return g;
}
function moves(g){
  const p=inputs(g),c=g.band,t=g.tower;
  p.tag=D.charging(g)?D.counter(g):c.ready<=g.t&&(D.perfect(g)||c.codaEnd>=g.t&&g.t-c.jointAt>.16);
  if(t.room.id===3&&t.count===1){
    const acted=c.byHero[c.active]>t.by[c.active];
    p.tag=acted&&g.t>=c.ready;
    p.joint=!acted&&c.link>=100;
  }
  if(t.target){
    p.x=t.target.x-g.p.x;p.y=t.target.y-g.p.y;
    p.dash=Math.hypot(p.x,p.y)>6&&!g.p.dashCd;
  }
  return p;
}
function play(g){
  A(S.enter(g));A(!S.choose(g,0));A(!F.canTune(g));A(!S.reroll(g));A(!S.checkpoint(g));
  for(let i=0;i<=60*150&&g.state==='play';i++){
    const p=moves(g);
    g.step(1/60,p);
    A(Number.isFinite(g.p.hp+g.p.x+g.p.y+g.t+g.band.link+g.tower.points));
    A(g.enemies.length<130&&g.res.wait.length<=96&&g.res.nodes.length<=30);
  }
  A(['camp','win','lose'].includes(g.state));
}
function run(k=22,rev=false,scale=0,seed=468,swapLoad=false,change=false,risk=false){
  let {g,d}=start(...(rev?T.pairs[k].slice().reverse():T.pairs[k]),0,{auto:true,d:C.normalize(C.fresh())});
  A(S.start(g,{seed,scale,vow:rev?2:1}));A(!S.start(g));A(!S.enter(g));
  const seen=new Set(),chosen=[],marks=[],costs=[],before=clone(d);
  while(g.state==='camp'){
    const t=g.tower;
    while(t.pick){
      if(!t.won&&!t.roll){const old=t.offers.slice();A(S.reroll(g));A(t.offers.every(i=>!old.includes(i)))}
      d.sky.camp=S.checkpoint(g);A(d.sky.camp);const backup=C.normalize(clone(d));
      A.deepEqual(backup.sky.camp,d.sky.camp);
      const cp=S.checkpoint(resume(d,d.sky.camp));A.deepEqual(cp,d.sky.camp);
      const kind=t.pick;A(!S.choose(g,3));A(!S.choose(g,-1));A(S.choose(g,(k+t.won+kind)%3));chosen.push(kind);
    }
    A(F.canTune(g));
    if(change&&t.won%5===2){A(F.tune(g,[k%6,t.won%6],(t.won+2)%3,t.won%5));g.band.forge.vow=1+t.won%2}
    t.risk=risk;
    const cp=S.checkpoint(g);
    if(swapLoad){
      const old=clone(d);
      old.hero=7;old.band.mate=1;old.forge.kits[k].wear=[3,11];old.forge.routes[k]=[0,0];
      g=resume(old,cp);
      A.deepEqual(S.checkpoint(g),cp);
    }
    play(g);const h=g.tower;
    seen.add(h.room.id);marks.push(h.lastStar);
    costs.push(round(g.t-h.start));if(costs.length>31)throw Error('too many gates');
  }
  const {won,hidden,stars,points,danger,fail}=g.tower;
  const txt={k,rev,scale,won,hidden,stars,fail,points,danger,seconds:costs.reduce((a,b)=>a+b,0),hp:round(g.p.hp),odes:g.band.forge.odes};
  const result=C.settle(d,g);
  A(!C.settle(d,g));A(!d.sky.camp);
  A.equal(d.runs,1);A.equal(d.sky.best[k],won);A.equal(d.sky.stars[k],stars);
  A.equal(d.record[0].tower,true);A.equal(d.record[0].round,won);A.equal(d.record[0].summary.sky.hidden,hidden);
  A.equal(result.tower.points,points);
  for(const y of ['stars','marathon','highRound','hardWins','bestDepth'])A.deepEqual(d[y],before[y]);
  for(const y of ['marathon','octave','journeys'])A.deepEqual(d.forge[y],before.forge[y]);
  A.deepEqual(C.normalize(clone(d)),d);
  A.equal(S.maxScale(d),won===30?Math.min(5,scale+1):0);
  return {d,g,marks,chosen,seen,txt};
}
const round=Math.round;
if(require.main===module){
  const first=run(22,false,0,468,true,true);
  console.log('reconstructed',first.txt);
  A.equal(first.txt.won,30);A(first.txt.hidden);A.equal(first.seen.size,8);
  A.equal(first.chosen.filter(n=>n===1).length,16);
  A.equal(first.chosen.filter(n=>n===2).length,6);
  const second=run(22,false,0,468,false,true);console.log('uninterrupted',second.txt);
  A.deepEqual(second.txt,first.txt);
  const cases=process.argv.includes('sweep')?T.pairs.map((_,i)=>i):[0,5,12,19,22,27];
  const out=[];
  for(const id of cases){
    const standard=run(id,!!(id%2),0,495+id*3,false,false,false);out.push(standard.txt);
    if(process.argv.includes('sweep'))out.push(run(id,!(id%2),5,198+id*705,false,false,true).txt);
  }
  console.table(out);
  for(const level of [0,5]){
    const list=out.filter(q=>q.scale===level);
    if(!list.length)continue;
    const wins=list.filter(q=>q.won===30).length;
    console.log('Scale',level,'clear',wins,'/',list.length,'hidden',list.filter(q=>q.hidden).length,'mean time',round(list.reduce((a,q)=>a+q.seconds,0)/list.length));
    if(!level)A(wins>=list.length*.86);
  }
}
module.exports={run,play,resume,moves};
