'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),B=require('../src/bonds.js'),G=require('../src/sim.js'),D=require('../src/concert.js');
const {start,drive,save,stage}=require('./team.cjs'),{rng}=require('./expedition.cjs');
const span=Number(process.argv[2]||370),trial=process.argv.includes('trial'),jobs=process.argv.includes('jobs');
const seek=process.argv.includes('seek');
const team=trial?start(4,5,2,{auto:true}):stage(22,false,2,true,{auto:true}).v;
const {g,d}=team,c=g.band;
if(trial){A(g.startTrial());A.equal(c.link,100)}
else{A.equal(g.state,'win');A(g.continueEndless());A.equal(d.band.seals[22],7)}
A(g.res.links.length);const startAt=g.t,old=C.normalize(d),initial=c.combo;if(seek)c.auto=false;
const history=[];
const choose=g.choose;
g.choose=function(...args){
  if(g.special==='surge'){
    if(g.res.contract?.duo)history.push([g.res.contract.id,g.res.contract.done,g.band.bonus,g.res.contract.value]);
    c.bounty=jobs;
    c.bonusPick=(g.round+1)%3;
  }
  return choose.apply(this,args);
};
const result=drive(g,g.t+span,{seek});A.equal(g.state,'play');
A(g.round>=Math.floor(span/60));A(c.combo>initial);A.equal(g.res.challenges>0,true);
const rc=save(team);
if(jobs&&span>=450){
 A.equal(new Set(history.map(x=>x[0])).size,6);
 if(seek&&span>=3600){A(history.length>=70);A(history.every(x=>x[1]));A.equal(c.missed,0)}
 A(c.bounties>0);A(c.guards>0);A(c.style!==c.bonus);
 console.log('Results by objective',B.jobs.map(q=>[q.name,history.filter(v=>v[0]===q.id&&v[1]).length,history.filter(v=>v[0]===q.id&&!v[1]).map(v=>v[3])]));
 console.log('Bounties',c.bounties,'6 types',history.filter(x=>!x[1]).length,'failed. Parried',c.guards,'missed',c.missed);
}
if(!trial){
  A.equal(d.band.seals[c.key],15);A.equal(rc.band.earned,1);A.equal(d.record.length,old.record.length);A.equal(d.runs,old.runs);
  A.equal(d.band.clears[c.key],1);A.equal(d.band.rounds[c.key],g.round-1);
  A.deepEqual(d.vault.paths,old.vault.paths);
  A.equal(d.record[0].summary.band.combo,g.band.combo);
}
console.log('PASS', {trial,time:g.t-startAt,round:g.round,kills:g.kills,goals:g.res.challenges,pairs:g.res.chords.length,swaps:c.swaps,perfect:c.perfect,combos:c.combo,passives:c.passives,duets:c.calls,result,record:JSON.stringify(d.record).length});
