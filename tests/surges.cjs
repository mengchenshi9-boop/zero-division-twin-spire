'use strict';
const A=require('node:assert/strict'),R=require('../src/resonance.js'),Arts=require('../src/arts.js'),C=require('../src/campaign.js'),Sim=require('../src/sim.js');
const {rng}=require('./expedition.cjs'),{targets}=require('./paths.cjs');
function setup(seed=21){
  const d=C.fresh();d.hero=3;d.vault.focus[3]=0;
  const g=new Sim(3,0,()=>{},{...C.loadout(d),random:rng(seed)});
  g.startTrial();A(g.choose(0));targets(g,52);
  return g;
}
const g=setup(),recent=[],seen=new Set();
for(let n=2;n<=126;n++){
  g.nextRound();
  A(Arts.check(g));A.equal(g.special,'surge');A.equal(g.choices.length,3);A.equal(g.reroll(),false);
  const ids=g.choices.map(v=>v.token);
  A.equal(new Set(ids).size,3);
  for(const i of ids){A(!recent.flat().includes(i));seen.add(i)}
  recent.push(ids);if(recent.length>2)recent.shift();
  const old=g.res.fork;g.res.switchFork=true;
  A(g.choose(0));A.notEqual(g.res.fork,old);A.equal(g.res.surge,ids[0]);
  A(!Arts.check(g));A(g.res.wire<=3);A(g.res.cycles.length<=2);
}
A.equal(seen.size,R.surges.length);
for(const v of R.surges){
  const g=setup(16+v.id),r=g.res;
  const cd=g.p.dashMax,initial=Arts.period(g,r.links[0]);
  g.nextRound();targets(g,44);
  g.state='level';g.special='surge';g.choices=[{kind:'surge',token:v.id}];A(g.choose(0));
  g.kills=40;g.p.energy=100;
  if(v.id===14)r.sync=6;
  for(let k=0;k<272;k++){
    g.step(1/60,{dash:k===0||k===175,x:1,y:0,ult:k===0});
    A.equal(g.state,'play');
  }
  if(![0,1,5,6].includes(v.id))A(g.damageLog.surge?.total>0,v.name+' missing damage');
  if(v.id===0){A(r.used.length>=4);for(const q of r.links)A(r.used.includes(R.find(q.b,q.a).id))}
  if(v.id===1)A.equal(Arts.period(g,r.links[0]),initial*.5);
  if(v.id===5)A(g.shield>0);
  if(v.id===6){A.equal(g.p.dashMax,cd*.5);A(g.damageLog.surge.total>0)}
  A.deepEqual(C.summary(g).damage,{...g.damageLog});
}
for(const n of [0,11,12,35,36,71,72,109,110]){
  const d=C.fresh();d.vault.book.fill(4,0,n);
  const g=new Sim(4,0,()=>{},C.loadout(d));
  g.startTrial();g.choose(0);
  const allowed=n<12?1:n<36?2:3;
  A.equal(g.res.wire,allowed);
  const [x,y]=g.res.links;
  const reversed=R.find(y.b,x.a);
  A(Arts.rewire(g,reversed.id,0));
  const ids=g.res.links.flatMap(q=>[q.a,q.b]);A.equal(new Set(ids).size,4);
  A.equal(g.res.wire,n===110?3:allowed-1);
  g.res.wire=0;g.nextRound();A.equal(g.res.wire,n>=72?2:1);
}
for(const [x,y] of R.chords){
  const g=setup(79),r=g.res;
  r.surge=x;r.contract={done:true};g.nextRound();A(Arts.check(g));A.equal(r.keep,x);
  A(!g.choices.some(c=>c.token===x));
  g.choices=[{kind:'surge',token:y}];A(g.choose(0));
  A.deepEqual([r.carry,r.surge],[x,y]);
  A.equal(r.chords.length,0);
  for(let i=0;i<153;i++)g.step(1/60,{x:1,y:0,dash:i===0,ult:i===0});
  g.nextRound();A.deepEqual(r.chords,[R.chordId(y,x)]);A(Arts.check(g));
  A(!g.choices.some(c=>[x,y].includes(c.token)));
  r.keep=x;A(g.choose(0));A.equal(r.carry,-1);
}
for(const [i,[a,b]] of R.chords.entries()){
  const d=C.fresh();d.vault.chordTarget=i;
  A.equal(C.normalize(d).vault.chordTarget,i);
  const g=new Sim(d.hero,0,()=>{},{...C.loadout(d),random:rng(i+193)});
  g.startTrial();g.choose(0);
  const r=g.res;
  A.equal(r.chordTarget,i);
  g.nextRound();A(Arts.check(g));A.equal(g.choices[0].token,a);
  A(!g.choices.some(c=>c.token===b));
  g.choose(0);r.contract.done=true;
  g.nextRound();A(Arts.check(g));A.equal(r.keep,a);A.equal(g.choices[0].token,b);
  g.choose(0);A.equal(r.carry,a);A.equal(r.surge,b);g.nextRound();
  A.deepEqual(r.chords,[i]);A.equal(C.settle(d,g),null);A.equal(d.vault.chordTarget,i);
  g.trial=false;const end=C.settle(d,g,true);A.equal(d.vault.chordTarget,-1);
  A.deepEqual(end.res.chords,[i]);
  const preview=setup(10+i);A(Arts.tryChord(preview,i));A(!Arts.tryChord(preview,i));A.equal(preview.res.surge,b);A.equal(preview.res.carry,a);
  A.equal(C.settle(C.fresh(),preview,true),null);
}
const ignored=setup(16);ignored.res.chordTarget=0;const old=[];
for(let i=0;i<20;i++){
  ignored.nextRound();A(Arts.check(ignored));
  const ids=ignored.choices.map(c=>c.token);
  for(const id of ids)A(!old.flat().includes(id));
  if(i%3===0)A.equal(ids[0],0);
  old.push(ids);if(old.length>2)old.shift();
  ignored.choose(2);
}
const profile=C.fresh(),official=setup();
official.trial=false;official.res.challenges=3;official.res.chords=[0,84,119];
const finished=C.settle(profile,official,true,rng(456));
A.equal(finished.res.chords.length,3);A.deepEqual(profile.vault.chords,[0,84,119]);A.equal(profile.vault.challenges,3);
A.deepEqual(C.normalize(profile).vault,profile.vault);A.deepEqual(C.normalize(profile).record,profile.record);
console.log('PASS',R.surges.length,'surges,',R.chords.length,'chords, 125 rounds, and all rewire milestones');

