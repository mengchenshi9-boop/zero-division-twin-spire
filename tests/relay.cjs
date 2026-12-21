'use strict';
const assert=require('node:assert/strict');
const C=require('../src/campaign.js'),T=require('../src/relay.js'),Sim=require('../src/sim.js');
function pilot(g,mode=1){
  const t=g.t,c=g.relay,p=g.p,e=g.boss;
  let x=Math.cos(t*1.54+.77),y=Math.sin(t*1.54+.77);
  if(Math.hypot(e.x-p.x,e.y-p.y)>7){x=e.x-p.x;y=e.y-p.y}
  if(g.res.path===0&&t%4<2.37){x=0;y=0}
  if([1,5,9,14].includes(g.res.path)&&!p.dashCd){x=e.x-p.x;y=e.y-p.y}
  const tag=(mode===1||mode===3&&((c.perfect+c.missed)%3!==1))?(c.next-t<=.87&&t<c.next):mode===2&&c.ready<t;
  return {x,y,tag,ult:!p.ult&&p.energy>=100,dash:[1,5,9,14].includes(g.res.path)&&!p.dashCd};
}
function play(t,mode=1,db=C.fresh(),choice=0){
  let n=0,events=[];
  const g=new Sim(T.hero(t.team[0]),0,e=>{
    if(e.type==='tag')events.push(e);
    if(!Number.isFinite(e.x)||!Number.isFinite(e.y))throw Error(e.type);
  },T.config(t));
  const prev=JSON.stringify([db.hero,db.gear,db.wear,db.signs,db.meta,db.stars,db.xp,db.vault.paths,db.vault.book,db.vault.stars,db.clears]);
  assert(T.start(g,t));assert(!g.startTrial());assert(!g.startRush());
  while(['level','play'].includes(g.state)){
    if(g.state==='level'){
      assert.equal(g.special,'relay');assert.equal(g.choices.length,3);
      assert(g.choose(choice));continue;
    }
    assert(++n<60*91);g.step(1/60,pilot(g,mode));
    assert.equal(g.hero,T.hero(t.team[g.relay.active]));
    assert.equal(g.res.path,T.id(t.team[g.relay.active]));
    assert.equal(g.res.injuries,g.relay.hits);
    assert.equal(g.res.links.length,2);
    assert(g.p.hp>=0&&g.p.energy>=0&&g.p.maxHp>=g.p.hp);
  }
  assert(!g.continueEndless());assert.equal(g.relay.swaps,events.length);
  assert.equal(g.relay.perfect,events.filter(e=>e.perfect).length);
  const record=C.summary(g);
  assert.equal(Object.values(record.damage).reduce((s,d)=>s+d.boss,0),g.boss.maxHp-g.boss.hp);
  const r=C.settle(db,g);assert(r);assert.equal(C.settle(db,g),null);
  assert.deepEqual(C.normalize(db).record,db.record);assert.deepEqual(C.normalize(db).vault,db.vault);
  assert.equal(JSON.stringify([db.hero,db.gear,db.wear,db.signs,db.meta,db.stars,db.xp,db.vault.paths,db.vault.book,db.vault.stars,db.clears]),prev);
  if(g.state==='win'){
    assert.equal(new Set(g.relay.picks).size,2);
    assert(db.vault.relay.stars[t.key]&1);
    if(mode===1){assert(g.relay.perfect>=3);assert.equal(g.relay.missed,0);assert(record.damage.counter?.total>0);assert(record.damage.duet?.total>0)}
    if(t.day)assert(db.vault.relay.daily.find(k=>k.day===t.day).stars);
  }
  return {day:t.day,id:t.key,team:t.team.join('/'),zone:t.zone,rule:t.rule,s:mode,win:+(g.state==='win'),hp:Math.round(g.p.hp),
    time:+g.t.toFixed(2),boss:Math.round(g.boss.hp/1000),swaps:g.relay.swaps,perfect:g.relay.perfect,missed:g.relay.missed,
    picks:g.relay.picks.join('/'),score:r.pts,stars:r.flags,coins:r.coins};
}
if(require.main===module){
  assert.equal(T.ticket(0,0,1),null);assert.equal(T.ticket(-1),null);
  assert.equal(T.clockDay(new Date(2026,11,20,23,59)),T.clockDay(new Date(2026,11,20,0,0)));
  const time=T.clockDay(new Date(2026,11,20));
  const sweep=process.argv.includes('sweep'),result=[];
  const teams=Array.from({length:28},(_,i)=>T.ticket(time+i));
  assert.equal(new Set(teams.map(t=>t.key)).size,28);
  const db=C.fresh(),a=play(T.ticket(),1,db),b=play(T.ticket(),1,db);
  assert(a.win);assert(a.coins);assert.equal(b.coins,0);assert.deepEqual({...a,coins:0},b);
  for(let i=0;i<(sweep?56:28);i++){
    const t=i>=28?T.ticket(0,...T.pairs[i%28].map((h,j)=>h*6+(i+j*3)%6),i%8,i%6):teams[i];
    for(const mode of (i>=8&&!sweep?[1]:[1,2,0,3]))result.push(play(t,mode,C.fresh(),i%3));
  }
  const d=C.fresh();
  let q=result.find(v=>v.day&&v.win&&v.s===1);
  if(q){const t=T.ticket(q.day),at=(q.day-time)%3;
    assert(play(t,1,d,at).coins>=180);assert.equal(play(t,1,d,at).coins,0);assert.equal(d.vault.relay.days,1)}
  console.table(result.filter(r=>r.s===1));
  for(let m of [0,2,3,1]){
    const a=result.filter(r=>r.s===m),wins=a.filter(r=>r.win);
    const mean=(a,k)=>+(a.reduce((n,r)=>n+r[k],0)/Math.max(1,a.length)).toFixed(2);
    console.log(['No swap','Timed swap','Rapid swap','Miss every third'][m],wins.length,'of',a.length,'mean time won',mean(wins,'time'),'stars 3',wins.filter(k=>k.stars===7).length,'score',mean(wins,'score'),'hits missed',mean(a,'missed'));
  }
  assert(result.filter(k=>k.s===1&&k.win).length>=24);
}
module.exports={pilot,play};

