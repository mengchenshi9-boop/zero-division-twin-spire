'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),G=require('../src/sim.js');
const T=require('../src/relay.js'),D=require('../src/concert.js'),B=require('../src/bonds.js'),R=require('../src/resonance.js');
const {rng,pilot}=require('./expedition.cjs'),{veteran}=require('./court.cjs');
function start(a,b,zone=1,opts={}){
  const d=opts.d||C.fresh();d.hero=a;d.stage=zone;
  d.band.enabled=true;d.band.mate=b;d.band.auto=!!opts.auto;
  const checks={},ev=e=>{
    A(Number.isFinite(e.x)&&Number.isFinite(e.y),e.type);
    checks[e.type]=(checks[e.type]||0)+1;
  };
  const g=new G(a,d.hard,ev,{...C.loadout(d),random:rng(opts.seed||222)});
  A(D.start(g,D.config(d)));A(!D.start(g,D.config(d)));
  return {g,d,checks};
}
function pick(g,opts={}){
  let index=0,c=g.band,s=g.special;
  if(s==='path'||s==='fork'){
    const i=c.asking,n=c.team[i];A.equal(g.p.level,(s==='path'?4:15)+i*2);
    A(!g.reroll());const route=opts.routes?.[i]??c.routes[i];index=s==='path'?route>>1:route%2;
    if(s==='path')A.equal(g.choices[index].hero,n);
  }else if(s==='tactic'){A(!g.reroll());index=opts.style??0;A.equal(g.p.level,10)}
  else if(s==='surge'){
    g.band.otherFlip=g.round%2===0;g.band.pendingStyle=g.round%3;g.res.switchFork=g.round%2===1;
  }else if(!s){
    const guns=c.team.map(i=>G.heroes[i].weapon);
    const weight=g.choices.map(t=>t.awakened?16:guns.includes(t.id)?14:guns.some(k=>G.items[k].need===t.id)?11:t.kind==='weapon'?10:['crit','multi','power','haste'].includes(t.id)?9:t.kind==='assist'&&t.mode===2?7:3);
    index=weight.indexOf(Math.max(...weight));
  }
  A(g.choose(index));A(g.ownedWeapons<=4&&g.passives<=5);
}
function inputs(g,mode=1,seek=false){
  const m=pilot(g);if(!g.p.dashCd)m.dash=true;
  m.tag=mode===1?(D.charging(g)?D.counter(g):D.perfect(g)||g.band.bounty&&g.band.codaEnd>g.t&&g.t>g.band.jointAt+.48):mode===2&&g.band.ready<=g.t;
  m.joint=mode!==0&&g.band.link>=100;
  const c=g.band,q=g.res.contract,i=c.active;
  if(seek&&q?.duo&&!q.done&&!D.charging(g)){
    const done=(row,ini,k=i)=>row[k]>ini[k];
    if(q.id===7||q.id===9){
      const ok=q.id===7?done(c.ults,q.ults):done(c.byHero,q.joint);
      m.tag=ok&&c.ready<=g.t;
      if(ok&&q.id===7)m.ult=false;
      if(ok&&q.id===9)m.joint=false;
    }
    if(q.id===10)m.tag=c.times[i]-q.times[i]>=12&&c.ready<=g.t;
    if(q.id===11){
      const guestDone=done(c.codas,q.codas,1-i);
      m.tag=guestDone?c.ready<=g.t:(c.codaEnd>=g.t||D.perfect(g)&&c.link<=56);
    }
    if(q.id===8&&c.codaEnd>=g.t)m.tag=true;
  }
  return m;
}
function drive(g,until,opts={}){
  let i=0,shots=0,waits=0,area=0,cranes=0,units=[0,0],br=0;
  const zones=new Set();
  while(g.t<until-1e-6&&['play','level'].includes(g.state)){
    if(g.state==='level'){pick(g,opts);continue}
    const next=inputs(g,opts.mode??1,opts.seek);
    g.step(1/60,next);i++;
    if(i%60===0){
      const c=g.band;A.equal(g.hero,c.team[c.active]);A(g.lv[g.base.weapon]>0);
      for(let j=0;j<2;j++){
        const r=D.pilot(g,j);
        if(r.path>=0)A.equal(R.paths[r.path].hero,c.team[j]);
        if(r.fork>=0)units[j]++;
      }
      shots=Math.max(shots,g.shots.length);waits=Math.max(waits,g.res.wait.length);
      cranes=Math.max(cranes,g.cranes.length);area=Math.max(area,g.res.nodes.length);
      A(waits<=96&&area<=30&&cranes<1500);
      A(Number.isFinite(g.p.hp)&&g.p.hp>=0&&g.p.hp<=g.p.maxHp);A(c.link>=0&&c.link<=100);
      A(g.res.links.length<=2);A.equal(new Set(g.res.links.flatMap(q=>[q.a,q.b])).size,2*g.res.links.length);
      zones.add(g.stage);br=Math.max(br,g.round);
    }
  }
  return {shots,waits,area,cranes,units,br,zones:zones.size};
}
function save({g,d,checks},ok=false){
  const c=g.band,a=c.team[0],b=c.team[1],old=C.normalize(d),trial=!!g.trial;
  A.equal(c.swaps,checks.tag||0);A.equal(c.combo,checks.joint||0);
  A.equal(c.passives,checks.bond||0);
  const r=C.settle(d,g,g.state==='play',rng(31));
  if(trial){A.equal(r,null);A.deepEqual(C.normalize(d),old);return}
  A(r);A.equal(C.settle(d,g),null);
  A.equal(d.xp[a],old.xp[a]+r.xp);A.equal(d.xp[b],old.xp[b]+(c.times[1]>0?r.xp:0));
  A.equal(d.coins,old.coins+r.coins);A.equal(d.metal,old.metal+r.metal+r.gear.reduce((s,q)=>s+q.metal,0));
  A.equal(d.record[0].h,a);A.equal(d.record[0].summary.band.key,c.key);
  A.equal(d.band.casts[c.key],c.combo);A.equal(d.band.seals[c.key],D.snap(g).flags);
  A.deepEqual(C.normalize(d).record,d.record);
  if(ok&&g.state==='win')for(const i of [0,1]){
    const u=D.pilot(g,i);A(d.vault.paths[u.path]&(1<<u.fork));A.equal(u.fork>=0,true);
  }
  return r;
}
function stage(key,swap=false,zone=1,full=false,opts={}){
  const order=T.pairs[key].slice();if(swap)order.reverse();
  const [a,b]=order,v=start(a,b,zone,{d:full?veteran(a):C.fresh(),...opts}),{g}=v;
  const metrics=drive(g,372,{style:key%3,...opts}),c=g.band;
  const win=g.state==='win';
  const receipt=save(v,opts.mode===undefined||opts.mode===1);
  const percentage=source=>Math.round(1000*(g.damageLog[source]?.total||0)/Object.values(g.damageLog).reduce((s,x)=>s+x.total,0))/10;
  const result={key,zone,team:order.join(''),state:g.state,level:g.p.level,time:+g.t.toFixed(1),swaps:c.swaps,perfect:c.perfect,
    casts:c.combo,bonds:c.passives,kills:g.kills,links:g.res.links.length,joint:percentage('joint'),passive:percentage('bond'),duet:percentage('duet'),seals:receipt.band.earned};
  return {v,metrics,result,win};
}
if(require.main===module){
  const rows=[],sweep=process.argv.includes('sweep');
  for(let k=0;k<28;k++){
    const q=stage(k,false,1,false);rows.push(q.result);
    if(sweep)rows.push(stage(k,true,k%8,true,{auto:true,routes:[k%6,(3*k+1)%6]}).result);
  }
  const wins=rows.filter(x=>x.state==='win'),stats=k=>+(rows.reduce((sum,n)=>sum+n[k],0)/rows.length).toFixed(2);
  console.table(rows);
  const gaps=rows.filter(x=>x.bonds<1||x.casts<1||!x.joint||x.links<1);
  console.log('Win',wins.length,'of',rows.length,'no trigger',gaps.map(v=>v.key),'avg dmg% joint',stats('joint'),'passive',stats('passive'),'duet',stats('duet'));
  A(wins.length>=rows.length*.85);A(!gaps.length);
}
module.exports={start,drive,save,pick,inputs,stage};
