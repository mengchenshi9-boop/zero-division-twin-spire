'use strict';
const T=require('node:test'),A=require('node:assert/strict'),{moves}=require('../tests/spire.cjs');
const {Campaign:C,Spire:S,Forge:F,Arts}=globalThis;
const Flight=require('../web/flight.js');
function record(cp,i=0){
  const g=Flight.load(cp),choices=[];
  if(g.tower.pick&&i===0){A(S.reroll(g));choices.push(3)}
  while(g.tower.pick){A(S.choose(g,0));choices.push(0)}
  if(i===2){g.band.forge.vow=2;A(F.tune(g,[3,5],2,4))}
  const settings=Flight.cabin(S.checkpoint(g),choices);
  const current=Flight.prepare(cp,settings);
  const sim=Flight.begin(current),tape=Flight.recorder(settings);
  for(let n=0;n<9100&&sim.state==='play';n++){
    const p=moves(sim);
    const len=Math.max(1,Math.hypot(p.x,p.y));p.x/=len;p.y/=len;
    if(i===3&&n===8){
      const q=Arts.options(sim,-1,true).find(x=>!sim.res.links.some(q=>q.id===x.id));
      if(q&&Arts.rewire(sim,q.id,0))tape.wire(q.id,0);
    }
    if(i===0&&n===40)sim.band.auto=!sim.band.auto;
    sim.step(1/60,tape.input(sim,p));
  }
  return {sim,packet:tape.finish(),current};
}
module.exports={record};
if(require.main===module)T('a complete tower climb is reproduced with frame-accurate inputs',()=>{
  const d=C.normalize(C.fresh());d.band.auto=true;
  let cp=Flight.initial(d,468,0),total=0,stage=0;
  for(;cp;stage++){
    const {sim,packet,current}=record(cp,stage);
    A.notEqual(sim.state,'lose','failed at '+stage);
    const result=Flight.verify(cp,JSON.parse(JSON.stringify(packet)));
    A.deepEqual(result.cp,current);
    A.equal(result.seq,stage+1);
    A.equal(sim.tower.points,result.points);
    A.equal(sim.tower.stars,result.stars);
    A.deepEqual(S.checkpoint(sim),result.next);
    total+=packet.tape.length;
    if(!stage){
      A.throws(()=>Flight.verify(cp,{...packet,tape:packet.tape.slice(0,4)}));
      A.throws(()=>Flight.verify(cp,{...packet,tape:'a'.repeat(50000)}));
      A.throws(()=>Flight.verify(cp,{...packet,settings:{...packet.settings,picks:[]}}));
      A.throws(()=>Flight.verify(cp,{...packet,wires:[[2,999,2]]}));
    }
    cp=result.next;
  }
  console.log({stage,total});A.equal(stage,31);
});

if(require.main===module)T('28 crews can replay from the initial camp through the hidden throne',()=>{
  const {veteran}=require('../tests/court.cjs'),{Relay}=globalThis;
  let total=0;
  for(const [k,team] of Relay.pairs.entries()){
    const [a,b]=k%2?team.slice().reverse():team;
    const d=veteran(a);
    d.band.mate=b;d.band.enabled=true;d.band.auto=true;
    d.sky.xp.fill(48);d.sky.secret.fill(1);d.sky.plans.fill(1);d.sky.best[k]=30;d.sky.apex[k]=4;
    d.forge.gear.fill(3);d.forge.unlocks.fill(7);d.forge.octave.fill(8);d.vault.book.fill(k%3===0?0:3);
    d.forge.kits[k]={wear:[k%8,8+(k+2)%8],signs:[(k+4)%16,(k+6)%16]};
    d.forge.routes[k]=[k%6,(k+5)%6];d.band.presets[k]=k%3;
    let previous=Flight.initial(C.normalize(d),468+k,2);
    for(let i=0;i<31;i++){
      const g=Flight.load(previous),choices=[];
      while(g.tower.pick){
        if(i%5===0&&g.tower.rolls){A(S.reroll(g));choices.push(3)}
        A(S.choose(g,0));choices.push(0);
      }
      if(i%4===2)A(F.tune(g,[i%6,(2*i)%6],i%3,4));
      if(i===7||i===23)g.tower.risk=!g.tower.risk;
      const cp=S.checkpoint(g);
      const opts=Flight.cabin(cp,choices);
      const sim=Flight.begin(cp),tape=Flight.recorder(opts);
      for(let n=0;n<9100&&sim.state==='play';n++){
        const p=moves(sim),len=Math.max(1,Math.hypot(p.x,p.y));p.x/=len;p.y/=len;
        if(i===4&&n===2){
          const q=Arts.options(sim,-1,true).find(x=>!sim.res.links.some(q=>q.id===x.id));
          if(q&&Arts.rewire(sim,q.id,0))tape.wire(q.id,0);
        }
        sim.step(1/60,tape.input(sim,p));
      }
      A.notEqual(sim.state,'lose','crew '+k+' stage '+(i+1));
      const result=Flight.verify(previous,JSON.parse(JSON.stringify(tape.finish())));
      A.equal(result.seq,i+1);A.equal(result.points,sim.tower.points);
      A.equal(result.stars,sim.tower.stars);
      const next=S.checkpoint(sim);
      if(next){A.equal(next.hp,result.next.hp);A.deepEqual(next.offers,result.next.offers)}
      previous=result.next;
      total++;
    }
  }
  A.equal(total,868);console.log('Replayed '+total+' individual floors');
});
