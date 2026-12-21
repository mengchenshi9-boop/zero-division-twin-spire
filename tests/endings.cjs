'use strict';
// Every permutation of the three non-default endings must have the same total
// cost and milestones, no matter which hero is in front.
const A=require('node:assert/strict'),C=require('../src/campaign.js'),F=require('../src/forge.js');
const D=require('../src/concert.js'),T=require('../src/relay.js'),W=require('../src/armory.js'),{start}=require('./team.cjs');
let unlocks=0,runs=0;
for(const [k,pair] of T.pairs.entries()){
  for(const order of [[1,2,3],[1,3,2],[2,3,1],[2,1,3],[3,1,2],[3,2,1]]){
    const d=C.fresh(),w=d.forge;
    A.equal(w.ends[k],0);A.equal(w.unlocks[k],0);A(!W.unlockEnd(w,-1,1));A(!W.unlockEnd(w,k,0));
    for(const [i,id] of order.entries()){
      const need=[1,4,9][i],cost=[25,45,75][i],x=9*k;
      w.pages.fill(3,x,x+need-1);w.pages[x+need-1]=1;
      w.ore=cost;A(!W.unlockEnd(w,k,id));A.equal(w.ore,cost);
      w.pages[x+need-1]=2;A(!W.unlockEnd(w,k,id));A.equal(w.ore,cost);
      w.pages[x+need-1]=3;w.ore=cost-1;A(!W.unlockEnd(w,k,id));A.equal(w.ore,cost-1);
      A.deepEqual(W.endTier(w,k),{progress:need,need,cost,n:i});
      w.ore=cost;A(W.unlockEnd(w,k,id));unlocks++;A.equal(w.ore,0);
      w.ore=999;A(!W.unlockEnd(w,k,id));A.equal(w.ore,999);w.ends[k]=id;
      for(const [a,b] of [pair,pair.slice().reverse()]){
        d.hero=a;d.band.mate=b;A.equal(D.config(C.normalize(d)).items.end,id);
      }
    }
    A.equal(w.unlocks[k],7);A.equal(W.endTier(w,k).n,3);
    A.equal(W.book(w).ends[(k+1)%28],0);
  }
}
A.equal(W.book({unlocks:[1],ends:[2]}).ends[0],0);A.equal(W.book({unlocks:[5],ends:[3]}).ends[0],3);
A.equal(W.book({unlocks:['x'],ends:[-1]}).ends[0],0);
A.equal(W.detail({chart:Array(9).fill(0),end:9}).end,0);
A.equal(unlocks,504);console.log('PASS 28 teams × 6 unlock orders × 3 purchases, gates, refunds prevented, save isolation');
function prep(k,id,rev=false){
  const d=C.fresh(),order=T.pairs[k].slice();if(rev)order.reverse();
  d.forge.pages.fill(3,9*k,9*k+9);d.forge.ore=150;
  if(id===4){d.sky.xp[k]=6;d.sky.dedicated[k]=1}
  else{if(id)A(W.unlockEnd(d.forge,k,id));d.forge.ends[k]=id}
  const {g}=start(...order,1,{d}),log=[],emit=g.emit;
  g.emit=e=>{emit(e);if(e.type==='answerHit'||e.type==='joint'||g.source==='reply')log.push(e)};
  A(F.lab(g));return {g,log};
}
const splits=[0,0,0,0,0],wins=Array.from({length:3},()=>[0,0,0,0,0]),peaks=[[],[],[]];
for(let k=0;k<28;k++)for(const reverse of [true,false])for(let mode=0;mode<3;mode++){
  const samples=[];
  for(let id=0;id<5;id++){
    const {g,log}=prep(k,id,reverse);
    const forms=[k%6,(k*5+1)%6],r=F.measure(g,mode,forms,k%3);
    A.equal(r.replies,1);A.equal(r.casts,2);A(r.reply>0&&r.total>=r.reply);
    A.deepEqual(log.filter(e=>e.type==='joint').map(e=>[e.reply,e.end]),[[false,0],[true,id]]);
    A.deepEqual(log.filter(e=>e.type==='answerHit').map(e=>e.end),[id]);
    A.equal(C.summary(g).forge.end,id);
    A.equal(g.res.wait.length,0);A.equal(g.res.nodes.length,0);
    A.equal(g.band.forge.answers,1);A.equal(g.band.forge.end,id);
    if(id===1)A.equal(g.damageLog.reply.hits,3);
    if(id===2)A(g.shield>=18);
    samples.push(r.reply);splits[id]+=r.reply;runs++;
  }
  const peak=samples.indexOf(Math.max(...samples));wins[mode][peak]++;
  if(peak===4)peaks[mode].push(k);
}
A.equal(runs,840);console.log('Top dedicated samples by pair',peaks);console.log('PASS',runs,'return casts, replies by end',splits,'top counts vs crowd, boss, ring',wins);
for(const id of [1,2,3]){
  const {g,log}=prep(22,id);
  A(F.routine(g,0,[4,0],2));
  // Pin the six test positions so the upstream black hole cannot stack them.
  if(id===3)g.enemies.forEach(u=>u.charging=true);
  const hits=[],hit=g.hit;
  g.hit=function(e,b,c,d,ignore){
    if(g.source==='reply'){
      hits.push([e.id,!!ignore]);
      if(id===1)e.hp=1;
    }
    hit.call(g,e,b,c,d,ignore);
    // Training dummies restore their HP on the next frame. A slain target in a real match is removed.
    if(id===1&&g.source==='reply'&&e.hp===0)g.enemies=g.enemies.filter(t=>t!==e);
  };
  for(let j=0;j<320;j++){
    if(id===2&&j===260)g.shots.push({type:'bullet',x:1,y:1,vx:0,vy:0,r:.05,life:3});
    if(id===2&&j===270){A(!g.shots.some(s=>s.type==='bullet'));g.p.x=5}
    g.step(1/60);
  }
  if(id===1){
    A.equal(new Set(hits.map(q=>q[0])).size,3);A(hits.every(v=>v[1]));
  }
  if(id===2){
    const rings=log.filter(e=>e.form==='shield'&&e.color===W.ends[2].color);
    A.deepEqual(rings.map(e=>[e.x,e.r]),[[0,6.5],[5,10]]);
    A(g.shield>=18);
  }
  if(id===3){
    const petals=log.filter(e=>e.form==='petal'&&e.color===W.ends[3].color);
    A.equal(new Set(petals.map(e=>e.x+'-'+e.y)).size,6);
  }
}
console.log('PASS armor piercing and retarget, moving ice and bullet purge, six different delayed blooms');

// An in-run finisher selection must never spend ore, unlock another pair's
// recipe, refill a resource, reset a weapon, or overwrite the saved preset.
{
  const J=require('../src/journey.js'),{rng}=require('./expedition.cjs'),{drive,save}=require('./team.cjs');
  function boot(reverse){
    const d=C.fresh(),w=d.forge;
    w.ore=111;w.pages.fill(3,198,207);w.unlocks[22]=5;w.ends[22]=1;
    const v=start(...(reverse?[5,4]:[4,5]),1,{d});
    A.equal(v.g.band.key,22);A.equal(v.g.band.forge.end,1);
    return v;
  }
  function adjust(v,end){
    const {g,d}=v,c=g.band,f=c.forge;
    const snapshot=()=>[c.link,c.swaps,c.combo,c.active,g.hero,g.p.energy,g.p.hp,g.p.level,g.p.maxHp,g.shield,g.ownedWeapons,d.forge.ore,JSON.stringify(g.lv)];
    const prev=snapshot(),forms=F.forms(g),style=c.style,before=f.changes;
    A(F.canTune(g));
    A(!F.tune(g,forms,(style+1)%3,2));A.equal(c.style,style);A.equal(f.changes,before);
    A(F.tune(g,forms,style,end));A.equal(f.end,end);A.deepEqual(F.forms(g),forms);
    A.equal(f.changes,before+1);A(F.tune(g,forms,style,end));A.equal(f.changes,before+1);
    A.deepEqual(prev,snapshot());A.equal(d.forge.ends[22],1);A.equal(d.forge.unlocks[22],5);
  }
  for(const rev of [false,true]){
    const v=boot(rev),{g,d}=v;
    A(J.start(g,J.plan(rng(373)),0));
    let stops=0;
    for(let i=0;i<2;i++){
      drive(g,g.t+300);A.equal(g.state,'route');
      if(F.canTune(g)){adjust(v,stops?0:3);stops++}
      const end=g.band.forge.end;
      A(J.enter(g,1));A(!F.tune(g,F.forms(g),g.band.style,1));A.equal(g.band.forge.end,end);
    }
    A(stops>0);drive(g,g.t+300);A.equal(g.state,'win');save(v,true);
    A.equal(d.record[0].summary.forge.end,g.band.forge.end);A.equal(d.forge.ends[22],1);
    const t=boot(rev),s=t.g;A(s.startTrial());let shifts=0;
    const choose=s.choose;
    s.choose=function(...args){
      const changed=s.special==='surge',end=[3,0,1][shifts%3];
      if(changed){adjust(t,end);shifts++}
      const result=choose.apply(this,args);
      if(changed)A.equal(s.band.forge.end,end);
      return result;
    };
    drive(s,s.t+180);A(shifts>=3);A.equal(s.state,'play');save(t);
    console.log('PASS',rev?'reverse':'forward','route intermissions',stops,'endless surges',shifts,'unlocked only, run history, saved preset intact');
  }
}
