'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),Sim=require('../src/sim.js'),R=require('../src/resonance.js'),D=require('../src/corona.js');
const {rng}=require('./expedition.cjs');
function veteran(h){
  const d=C.fresh();d.hero=h;d.mute=true;
  d.meta=Object.fromEntries(C.TALENTS.map(t=>[t.id,t.max]));d.xp.fill(4500);
  d.clears.fill(1);d.stars.fill(7);
  const set=C.tactics(d).set;
  for(let i=0;i<4;i++)d.gear[set*4+i]={rank:3,lv:8,mod:[0,1,3,7][i]};
  C.tactics(d,true);return d;
}
function follow(g){
  const p=g.p,c=g.duel,t=g.t,enemy=g.boss;
  const distance=o=>Math.hypot(p.x-o.x,p.y-o.y);
  const o=c.locked?c.sigil.filter(x=>!x.lit).sort((a,b)=>distance(a)-distance(b))[0]:null;
  if(o)return {x:o.x-p.x,y:o.y-p.y,dash:distance(o)>4.55&&!p.dashCd};
  let x=Math.cos(t),y=Math.sin(t);
  const code=g.res.path;
  if(code===0&&t%4<2.65){x=0;y=0}
  if([3,8,11].includes(code)){
    x=enemy.x-p.x;y=enemy.y-p.y;
    if(distance(enemy)<2.9){x*=-.48;y*=-.48}
  }
  const dash=[1,5,9,14].includes(code)&&!p.dashCd;
  if(dash){x=enemy.x-p.x;y=enemy.y-p.y}
  return {x,y,dash,ult:p.energy>=100};
}
function court(id,tier,side=0,seed=152,d=veteran(Math.floor(id/3))){
  const profile=C.loadout(d);
  const before=JSON.stringify([d.stars,d.clears,d.bestDepth]);
  const c=new Sim(d.hero,0,e=>A(Number.isFinite(e.x)&&Number.isFinite(e.y)),{...profile,contracts:[],random:rng(seed)});
  A(D.start(c,id,side,tier));A.equal(c.state,'play');
  const hp=c.boss.hp;c.hit(c.boss,1e9,'#fff');A.equal(c.boss.hp,hp);
  let max=-1;
  for(let i=0;i<60*140&&c.state==='play';i++){
    c.step(1/60,follow(c));
    if(c.duel.phase>max)max=c.duel.phase;
    A(c.p.hp>=0&&Number.isFinite(c.boss.hp)&&c.boss.hp>=0);
  }
  A(['win','lose'].includes(c.state));A(!c.continueEndless());
  const r=C.settle(d,c,false,rng(seed));A.equal(C.settle(d,c,false),null);A.equal(before,JSON.stringify([d.stars,d.clears,d.bestDepth]));
  if(c.state==='win'){
    A.equal(c.duel.taken,c.duel.nodes*c.duel.shields);
    A.equal(max,c.duel.shields);A.equal(Object.values(C.summary(c).damage).reduce((t,k)=>t+k.boss,0),c.boss.maxHp);
    A(d.vault.stars[3*id+tier]&1);A(r.res.stars);
  }
  A.deepEqual(C.normalize(d).vault,d.vault);A.deepEqual(C.normalize(d).record,d.record);
  return {id,tier,side,state:c.state,hp:Math.round(c.p.hp),boss:Math.round(c.boss.hp),time:Math.round(c.t),taken:c.duel.taken,hits:c.res.injuries,cards:c.res.links.length,badges:R.countBits(r.res.stars),expired:!!c.duel.timeout};
}
if(require.main===module){
  const result=[];
  for(let id=0;id<24;id++)for(let t=0;t<3;t++){
    const d=veteran(Math.floor(id/3));result.push(court(id,t,id%2,152,d));
  }
  console.table(result);
  for(const t of [0,1,2]){
    const rows=result.filter(k=>k.tier===t);
    console.log('Tier',t,'wins',rows.filter(v=>v.state==='win').length,'stars',rows.reduce((sum,k)=>sum+k.badges,0),'times',Math.min(...rows.map(r=>r.time)),Math.max(...rows.map(r=>r.time)),'injuries',Math.max(...rows.map(x=>x.hits)));
  }
}
module.exports={veteran,follow,court};

