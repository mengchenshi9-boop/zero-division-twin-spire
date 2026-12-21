// Switch the whole base profile between camps, use a weapon rewire after
// floor four, and compare the resumed simulation with the live original.
'use strict';
const assert=require('node:assert/strict'),{veteran}=require('./court.cjs'),{start}=require('./team.cjs'),{resume,play,moves}=require('./spire.cjs');
const {Campaign:C,Spire:S,Relay:T,Forge:F,Arts}=globalThis;
function profile(z){
 const d=veteran(z);d.sky.xp.fill(48);d.sky.secret.fill(1);d.sky.plans.fill(1);
 d.forge.gear.fill(3);d.forge.octave.fill(8);d.forge.unlocks.fill(7);
 d.vault.book.fill(3);d.vault.paths.fill(3);
 for(let i=0;i<28;i++){
   d.forge.kits[i]={wear:[i%8,8+((i+2)%8)],signs:[(i+4)%16,(i+6)%16]};
   d.forge.routes[i]=[i%6,(i+5)%6];d.band.presets[i]=i%3;
 }
 return C.normalize(d);
}
const load=g=>({bookRank:g.res.bookRank,wire:g.res.wire,hero:g.hero,hp:g.p.hp,max:g.p.maxHp,shield:g.shield,times:g.band.times.map(v=>Math.round(v*60)),forms:F.forms(g),gear:g.gearIds,bonus:g.bonus,plan:g.band.forge.alloy,level:g.p.level,weapons:g.build.map(x=>x.id),links:g.res.links.map(q=>q.id),kit:g.band.forge.wear,rank:g.band.forge.levels,cs:g.res.casts,clock:Math.round(g.t*60),kills:g.kills,points:g.tower.points,stars:g.tower.stars,answer:g.band.forge.answers,echo:g.band.forge.echoes});
for(const id of T.pairs.keys()){
 let [a,b]=T.pairs[id];if(id%2)[a,b]=[b,a];
 const d=profile(a);
 if(id%2===1)d.vault.book.fill(0);
 const {g}=start(a,b,2,{d,seed:117,auto:true});
 const seed=468+id;
 assert(S.start(g,{scale:3,seed,vow:id%2+1}));
 let total=0;
 while(g.state==='camp'){
   const t=g.tower;
   while(t.pick)assert(S.choose(g,0));
   if(t.won%4===2)F.tune(g,[t.won%6,(2*t.won)%6],t.won%3,4);
   if(t.won===7||t.won===23)t.risk=!t.risk;
   const cp=S.checkpoint(g),other=C.fresh();
   other.sky.camp=JSON.parse(JSON.stringify(cp));
   other.vault.targets.fill(81);if(id%2===1)other.vault.book.fill(1);
   const alt=C.normalize(other),r=resume(alt,alt.sky.camp);
   const pre=load(g),res=load(r);
   try{
     assert.deepEqual(res,pre);
     assert.deepEqual(S.checkpoint(r),cp);
     if(t.won===4){
       assert(S.enter(g)&&S.enter(r));
       for(const battle of [g,r]){
         const candidate=Arts.options(battle,-1,true).find(x=>!battle.res.links.some(q=>q.id===x.id));
         assert(candidate&&Arts.rewire(battle,candidate.id,0));
         while(battle.state==='play'&&battle.t-battle.tower.start<160)battle.step(1/60,moves(battle));
       }
       assert.equal(g.state,'camp');
     }else{play(g);play(r)}
     assert.deepEqual(load(r),load(g));
     assert.equal(r.state,g.state);
   }catch(e){
     console.log('diverged',id,t.won,pre,res);
     throw e;
   }
   total++;
 }
 assert.equal(total,31);assert.equal(g.state,'win');assert(g.tower.hidden);
 console.log('MATCH',id,total,g.state,g.tower.stars,g.tower.hidden,g.band.forge.echoes);
}
