'use strict';
// Run a full hour AFTER clearing a map, switching both heroes' builds every surge.
const A=require('node:assert/strict'),C=require('../src/campaign.js'),F=require('../src/forge.js');
const {drive,save,stage}=require('./team.cjs');
const {v}=stage(22,false,2,true,{auto:false});
const {g,d}=v,c=g.band,f=c.forge,chart=new Set(),masks=new Set();
A.equal(g.state,'win');A(g.continueEndless());
const old=C.normalize(d),before=g.t,startOre=d.forge.ore,initial=f.casts,previous=f.changes;
let seq=0;
const choose=g.choose;
g.choose=function(...args){
  if(g.special==='surge'){
    const index=(seq*13)%36,routes=[index%6,Math.floor(index/6)],tactic=seq%3;
    const old=[c.link,g.p.hp,g.p.level,c.swaps,c.combo,g.ownedWeapons];
    A(F.canTune(g));A(F.tune(g,routes,tactic));A.deepEqual(F.forms(g),routes);
    A.deepEqual(old,[c.link,g.p.hp,g.p.level,c.swaps,c.combo,g.ownedWeapons]);
    const plan=F.preview(c.team,routes,c.active);
    A.deepEqual(F.plan(g),plan);A.equal(c.style,tactic);
    chart.add(plan.cell);masks.add(index);
    c.bounty=true;c.bonusPick=(seq+1)%3;seq++;
  }
  return choose.apply(this,args);
};
const result=drive(g,g.t+3600,{seek:true});
A.equal(g.state,'play');A(!F.canTune(g));
A(g.round>=70);A(f.casts>initial+80);A(f.changes-previous>=seq-1);
A.equal(chart.size,9);A.equal(masks.size,36);A.deepEqual(f.chart,new Array(9).fill(3));
const missing=old.forge.gear.filter(i=>!i).length;
const rc=save(v),r=rc.forge;
A.equal(r.drops.length,missing);A.equal(new Set(r.drops).size,missing);
A(r.drops.every(id=>!old.forge.gear[id]));A(d.forge.gear.every(i=>i>0));
A(r.crown);A.equal(r.stamps,18-old.forge.pages.slice(c.key*9,c.key*9+9).reduce((s,n)=>s+(n===3?2:n?1:0),0));
A.equal(startOre+r.ore,d.forge.ore);A.deepEqual(d.forge.pages.slice(c.key*9,c.key*9+9),f.chart);
A.equal(d.record.length,old.record.length);A.equal(d.runs,old.runs);
A.deepEqual(C.normalize(d).forge,d.forge);
A.equal(d.record[0].summary.band.combo,c.combo);
console.log('PASS', {seconds:Math.round(g.t-before),round:g.round,kills:g.kills,objectives:c.bounties,retunes:f.changes-previous,variants:masks.size,directions:18,swaps:c.swaps,combos:c.combo,evolutions:f.casts,replies:f.answers,ore:r.ore,drops:r.drops.length,record:JSON.stringify(d.record).length,result});
