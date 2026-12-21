'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),G=require('../src/sim.js');
const T=require('../src/relay.js'),D=require('../src/concert.js'),B=require('../src/bonds.js'),R=require('../src/resonance.js');
const {start,pick}=require('./team.cjs'),{pilot}=require('./relay.cjs');
A.equal(B.list.length,28);A.equal(B.finales.length,8);
for(const field of ['bond','name','passive','desc'])A.equal(new Set(B.list.map(t=>t[field])).size,28);
const results=[],patterns=new Set();
for(const q of B.list){
  for(const [a,b] of [q.pair,q.pair.slice().reverse()]){
    const {g,checks}=start(a,b),c=g.band;
    A.equal(g.lv[g.base.weapon],1);A.equal(c.key,q.id);
    c.link=100;A(!D.cast(g));A.equal(c.link,100);
    const events=[],send=g.emit;
    g.emit=e=>{send(e);if(['joint','coda','bond','resonance','tag'].includes(e.type))events.push(e)};
    // Stable targets at several angles. Track the simulation's real damage attribution.
    for(let i=0;i<17;i++){
      const u=i*2.39996,dist=1.73+(i%6);
      const e=g.addEnemy(i?'tank':'elite',Math.cos(u)*dist,Math.sin(u)*dist);
      e.maxHp=e.hp=1e8;e.speed=0;
    }
    g.source='extra';A(D.cast(g));A.equal(g.source,'extra');
    A.equal(c.link,0);A(!D.cast(g));A.equal(c.combo,1);
    A.equal(checks.joint,1);
    const j=events.find(e=>e.type==='joint');A.deepEqual([j.hero,j.partner,j.key],[a,b,q.id]);
    A.equal(c.codaEnd,2.4);A(!B.passive(g,q.trigger==='dash'?'tag':'dash'));
    A(B.passive(g,q.trigger));A.equal(c.passives,1);
    A(D.swap(g));A.equal(g.hero,b);A(!D.swap(g));A.equal(D.reserve(g),a);A.equal(g.source,'extra');
    A.deepEqual(c.codas,[0,1]);A.equal(events.find(e=>e.type==='coda').hero,b);
    for(let i=0;i<164;i++){
      if(g.state==='level')pick(g);
      g.step(1/60,{});
    }
    A.equal(c.combo,1);A(g.damageLog.joint?.hits>1,q.name+' '+g.damageLog.joint?.hits);
    A(g.damageLog.coda?.hits>0,B.finales[b].name);
    A.equal(D.snap(g).codas[1],1);
    const raw=C.summary(g);
    A.equal(raw.damage.coda.total,g.damageLog.coda.total);
    A(raw.damage.joint.total>0);A.equal(raw.band.swaps,1);
    for(const row of Object.values(g.damageLog))A(Number.isFinite(row.total)&&row.total>=0);
    if(a<b){
      const track=events.filter(e=>e.type==='resonance').map(e=>[e.form,Math.round(e.r*10)]).slice(0,55);
      patterns.add(JSON.stringify(track));
    }
    results.push({key:c.key,hero:b,dmg:g.damageLog.joint.total,hits:g.damageLog.joint.hits,sign:g.damageLog.coda.total});
  }
}
A.equal(patterns.size,28);
console.log('PASS',results.length,'joint attacks, 28 distinct sequences, 28 bonds, 8 tag finishers, both orders and HP accounting');
let tested=0;
for(const [a,b] of T.pairs.flatMap(([a,b])=>[[a,b],[b,a]])){
  for(let first=0;first<6;first++)for(let second=0;second<6;second++){
    const data=C.fresh(),id=T.index(a,b);
    const style=(first+second)%3;
    data.band.routes[a]=first;data.band.routes[b]=second;data.band.presets[id]=style;
    data.signs=[2,11,14];data.stars.fill(7);
    if(first===0)data.vault.targets[a]=(13*a+second)%110;
    const v=start(a,b,id%8,{d:data}),g=v.g,c=g.band;
    A(g.startTrial());A.equal(g.state,'level');A.equal(c.link,100);A.equal(c.style,style);
    A.equal(g.ownedWeapons,4);A.equal(g.passives,5);
    A.equal(g.res.links.length,2);A.equal(new Set(g.res.links.flatMap(x=>[x.a,x.b])).size,4);
    for(const h of [a,b])A.equal(g.lv[G.heroes[h].weapon],G.items[G.heroes[h].weapon].max);
    A.deepEqual(D.snap(g).forms,[first,second]);A(!D.swap(g));A(!D.cast(g));
    pick(g);g.step(1/60,{joint:true});
    A.equal(c.combo,1);A.equal(g.res.duet.hero,b);
    g.step(1/60,{tag:true,dash:true});A.equal(g.hero,b);A.equal(c.perfect,1);
    A.deepEqual(c.codas,[0,1]);A.equal(g.res.duet.hero,a);A.equal(c.calls,2);
    A.deepEqual(D.snap(g).forms,[first,second]);A.equal(c.style,style);
    const expected=(style===2?41:29)+1.45/60;A(c.link>=expected-1e-6&&c.link<=expected+1.50001);
    if(style===1)A(g.shield>=22&&g.p.inv>1.8);
    if(style===0)A(c.repeatAt>g.t);
    tested++;
  }
}
console.log('PASS',tested,'trial setups, all pairs, both orders, all 6 x 6 forks, tactics, initial items and fusion loads');

{
  const {g}=start(4,5),c=g.band;
  A(!D.config({...C.fresh(),hero:4},4));
  A(!D.start(g,null));
  g.addEnemy('tank',0,-2);g.step(1/60,{dash:true});
  A(D.perfect(g));g.step(1/60,{tag:true});A.equal(c.chain,1);
  const first=c.ready;g.step(1/60,{tag:true});A.equal(c.swaps,1);A.equal(c.ready,first);
  c.link=100;g.addEnemy('tank',0,-2);g.step(1/60,{joint:true});A.equal(c.combo,1);A(c.ready<=g.t);
  g.step(1/60,{tag:true});A.equal(c.chain,1);A.equal(c.perfect,1);A.deepEqual(c.codas,[1,0]);
  // A spent follow-up cannot be consumed a second time. A missed follow-up expires.
  g.t=c.ready+.1;A(D.swap(g));A.deepEqual(c.codas,[1,0]);A.equal(c.chain,0);
  g.addEnemy('tank',1,-1);c.link=100;A(D.cast(g));g.t=c.codaEnd+.01;A(D.swap(g));A.deepEqual(c.codas,[1,0]);
  for(let i=0;i<3;i++){
    g.t=c.ready;g.p.dashCd=0;
    g.step(1/60,{dash:true});A(D.perfect(g));g.step(1/60,{tag:true});A.equal(c.chain,i+1);
    A(Math.abs(c.ready-g.t-3.7)<1e-6);
  }
  A.equal(c.link,100);A(c.until>g.t+3.9);A.equal(D.factor(g,false),1.26);
  g.t=c.ready+.01;g.p.dashCd=0;g.step(1/60,{dash:true});g.t+=1.351;A(!D.perfect(g));A(D.swap(g));A.equal(c.chain,0);
  g.t=c.ready+.01;g.p.energy=100;g.step(1/60,{ult:true});g.step(1/60,{tag:true});A.equal(c.chain,1);
  A.equal(c.ults[0]+c.ults[1],1);
}
A.equal(B.normalize({team:[1,1]}),null);
A.equal(B.normalize({team:[1,26]}),null);
const bad={...C.fresh(),band:{enabled:true,mate:4,auto:1,routes:[99,-1,NaN],seals:[77,-1],presets:[9]}};
const out=C.normalize(bad);
A.equal(out.band.mate,5);A.equal(out.band.auto,false);A.equal(out.band.seals[0],15);A.equal(out.band.seals[1],0);
A(out.band.routes.every(x=>x>=0&&x<6));A(out.band.presets.every(x=>x>=0&&x<3));A.equal(out.band.seals.length,28);
console.log('PASS cooldown, perfect and late tags, pursuit expiry, triple, Q transfer, invalid imports');
let race=0;
for(let [a,b] of T.pairs){
  const i=T.index(a,b),t=T.ticket(0,a*6+i%6,b*6+((i+3)%6),i%8,i%6);
  const g=new G(a,0,()=>{},T.config(t));
  A(T.start(g,t,true));const c=g.band;A.equal(c.key,i);
  while(g.state==='play'||g.state==='level'){
    if(g.state==='level'){A(g.choose(0));continue}
    const last=g.relay.ready,swaps=c.swaps,casts=c.combo;
    g.step(1/60,pilot(g));
    A.equal(D.reserve(g),c.team[1-g.relay.active]);A.equal(c.swaps,g.relay.swaps);
    if(c.combo>casts&&c.swaps===swaps)A.equal(g.relay.ready,last);
    A(c.codaEnd<0);A.equal(c.perfect,g.relay.perfect);
  }
  A(c.combo>0);A.deepEqual(c.codas,[0,0]);A.equal(D.snap(g).flags,0);
  const d=C.fresh(),before=B.book(d.band);T.settle(d,g);A.deepEqual(d.band,before);
  A.equal(d.record[0].summary.band.key,i);if(g.state==='win')race++;
}
console.log('PASS 28 relay auto-joints, no story rewards, preserved counter timing, wins',race);
