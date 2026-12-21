'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),G=require('../src/sim.js');
const {start,drive,save,pick}=require('./team.cjs'),D=require('../src/concert.js'),T=require('../src/relay.js');
const W=require('../src/armory.js'),F=require('../src/forge.js'),B=require('../src/bonds.js');
function rig(wear,signs=[9,4],level=2){
 const d=C.fresh(),b=d.forge;b.gear.fill(level);b.kits[22]={wear,signs};
 const v=start(4,5,0,{d});
 const {g}=v,c=g.band;
 g.startSupport=false;g.p.hp=15;g.p.energy=0;g.p.dashCd=2;
 g.res.path=13;g.res.fork=0;c.units[1].path=16;c.units[1].fork=1;
 const u=g.addEnemy('tank',1,-2);u.hp=u.maxHp=1e7;u.speed=0;
 c.sharp=true;g.p.inv=0;g.haste=0;g.source='manual';g.pull=0;g.shield=0;
 return {...v,c,f:c.forge,p:g.p,t:e=>{W.trigger(g,e);A.equal(g.source,'manual')}};
}
A.equal(W.sets.length,8);A.equal(W.signs.length,16);A.equal(W.items.length,16);
for(let n=0;n<16;n++){
 const v=C.fresh(),b=v.forge;b.ore=0;
 A(!W.craft(b,n));b.ore=26;let cost=0;
 const entry=W.items[n];
 for(let i=b.gear[n];i<3;i++){
   const paid=b.ore;A(W.craft(b,n));A.equal(b.gear[n],i+1);
   cost+=W.price(i);A.equal(paid-W.price(i),b.ore);
   A(!W.description(n,i+1).includes('{'));A(W.power(n,i+1)>0);
   if(i)A(W.power(n,i)<W.power(n,i+1));
 }
 A(!W.craft(b,n));A.equal(b.ore,26-cost);A(!W.craft(b,-1)&&!W.craft(b,16)&&!W.craft(b,2.5));
}
for(let w=0;w<8;w++)for(let a=8;a<16;a++){
  const {g,c,d,f,t}=rig([w,a]);
  A.equal(f.suit,w+8===a?w:-1);
  for(const t0 of ['tag','ult','evolve','coda','reply','parry'])t(t0);
  A.deepEqual(f.procs,[1,1,w+8===a?1:0],[w,a]+' '+f.procs);
  A.equal(g.source,'manual');
  A(Number.isFinite(g.haste+g.shield+g.p.hp+c.link+g.p.inv+g.p.energy));
  if(w===0||w===1||w===4)A(g.damageLog.regalia?.hits>0);
  if(w===2||w===6)A(g.res.wait.some(x=>x.source==='regalia'));
  if(w===3)A(g.shield>=W.power(w,2));
  if(w===5)A.equal(g.cranes.filter(x=>x.source==='regalia').length,6);
  if(w===7)A(g.res.nodes.some(x=>x.kind==='gravity'&&x.source==='regalia'));
  if(a===8)A.equal(g.haste,2.5);
  if(a===9||a===13)A.equal(g.p.hp,15+W.power(a,2));
  if(a===10)A.equal(W.follow(c),3.4);
  if(a===11)A(g.enemies[0].freeze>=1.4);
  if(a===12)A(g.p.energy>=12);
  if(a===14||a===15)A.equal(c.link,26+W.power(a,2));
  if(f.suit===0)A(g.res.nodes.some(x=>x.kind==='shade'));
  if(f.suit===1)A(g.res.nodes.some(x=>x.kind==='fire'));
  if(f.suit===2)A.equal(g.eclipse,1.2);
  if(f.suit===3)A(g.damageLog.regalia?.hits&&g.shield>=9);
  if(f.suit===4)A.equal(g.p.dashCd,0);
  if(f.suit===5)A(g.res.nodes.some(x=>x.kind==='ink'));
  if(f.suit===6)A(g.p.energy>=18&&g.pull>=2);
  if(f.suit===7)A(g.res.wait.some(x=>x.time===.8&&x.source==='regalia'));
  const report=C.summary(g);A.deepEqual(C.normalize({...d,record:[{summary:report}]}).record[0].summary,report);A.deepEqual(report.forge.wear,[w,a]);
  A.deepEqual(C.normalize(d).forge,d.forge);
}
for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){
  const {g,d,c,f,t}=rig([2,8],[i,j]);A.deepEqual(f.signs,[i,j]);
  A.equal(c.link,[i,j].includes(3)?71:26);A.equal(W.windowSec(c),i===0?1.9:1.35);
  A.equal(W.duration(c),[i,j].includes(14)?26:16);
  t('tag');
  A.equal(c.link,26+([i,j].includes(3)?45:0)+([i,j].includes(2)?5:0));
  A.equal(g.p.dashCd,[i,j].includes(1)?.7:2);A.equal(g.shield,[i,j].includes(6)?7:0);
  A.equal(g.pull,[i,j].includes(4)?1.6:0);A.equal(g.p.inv,j===15?1.5:0);
  t('coda');A.equal(g.eclipse,[i,j].includes(5)?1.4:0);
  if([i,j].includes(10))A.equal(g.p.dashCd,0);
  t('parry');A.equal(!!g.damageLog.regalia,[i,j].includes(8));
  t('evolve');A.equal(g.p.hp,[i,j].includes(12)?20:15);
  const before=c.link;D.feed(g);
  A(Math.abs(c.link-before-([i,j].includes(11)?2.95:1.35))<1e-6);
  g.source='reply';A.equal(D.factor(g),[i,j].includes(7)?1.55:1);
  g.source='coda';A.equal(D.factor(g),[i,j].includes(9)?1.24:1);
  g.source='fan';c.flash=0;A.equal(D.factor(g),[i,j].includes(13)?1.16:.58);
  g.t=3;A.equal(D.factor(g),.58);
}
console.log('PASS all 64 weapon/trinket combinations, 8 matched sets, ranks and costs, all 120 imprint pairs and real resource/effect checks');
{
 const b=W.book({gear:[-1,2,99,0,0,0,0,1],ore:-1,pages:[7,-1,4.78],kits:[{wear:[5,2],signs:[0,0,555,'bad',6]}]});
 A.deepEqual(b.kits[0],{wear:[0,8],signs:[0,6]});A.equal(b.ore,0);A.deepEqual(b.pages.slice(0,3),[3,0,3]);A.equal(b.pages.length,252);
 A(!W.craft(b,1));A.deepEqual(W.book(b),b);
 A.equal(W.detail(null),null);A.equal(W.detail({chart:[1]}),null);
 const invalid=W.detail({chart:Array(9).fill(200),wear:[-1,15],last:{front:44,back:0},signs:['x','y'],procs:Array(99)});
 A.equal(invalid.last,null);A.deepEqual(invalid.wear,[]);A.deepEqual(invalid.signs,[]);A.equal(invalid.procs.length,3);
 const p=C.fresh();p.forge.kits[22]={wear:[3,11],signs:[15,1]};p.hero=5;p.band.mate=4;
 A.deepEqual(D.config(p).items.wear,[3,11]);p.hero=7;A.deepEqual(D.config(p).items.wear,[0,8]);
 for(let n=3;n<6;n++){p.schema=n;const body=C.normalize(p);A.deepEqual(body.forge,W.book())}
}
{
 const v=start(4,5,1),{g,d}=v;
 drive(g,240);A.equal(g.state,'win');const r=save(v);
 A.equal(r.forge.drops.length,1);const old=W.book(d.forge);
 A(g.continueEndless());A.equal(C.settle(d,g,true).forge.ore,0);
 A.deepEqual(d.forge,old);A.equal(C.settle(d,g,true),null);
 const u=start(4,5,1);drive(u.g,240);save(u);
 A(u.g.continueEndless());let rounds=0;
 while(u.g.t<420&&rounds<3){
   drive(u.g,u.g.t+1);
   if(u.g.state!=='play')break;
   rounds=u.g.round-1;
 }
 A(rounds>=2);const b=u.d.forge.gear.filter(Boolean).length;
 const receipt=C.settle(u.d,u.g,true);A.equal(receipt.forge.drops.length,1);A.equal(u.d.forge.gear.filter(Boolean).length,b+1);
 const trial=start(0,1);trial.g.startTrial();pick(trial.g);drive(trial.g,344);save(trial);
 const l=start(4,5),before=C.normalize(l.d);A(F.lab(l.g));A(!l.g.startRush()&&!l.g.startTrial());
 for(let k=0;k<3;k++){
   A(F.targets(l.g,k));A.equal(l.g.enemies.length,[18,1,30][k]);
   for(let i=0;i<300;i++)l.g.step(1/60,{joint:i===1||i===192,tag:i===37});
   A.equal(l.g.band.forge.answers,1);A(l.g.damageLog.forge.total>0);A(l.g.damageLog.reply.total>0);
   A.equal(C.settle(l.d,l.g),null);A.deepEqual(C.normalize(l.d),before);
 }
}
console.log('PASS corrupt fields, reversed leads, v3/v4/v5 defaults, trial/lab isolation, story to endless increment-only rewards');
