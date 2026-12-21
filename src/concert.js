/* Story and endless teams share one living battlefield, level, loadout, fusion
   rack and variation contract. Only pilot-specific state moves on a tag. */
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js'),T=globalThis.Relay||require('./relay.js');
const B=globalThis.Bonds||require('./bonds.js');
const Arm=globalThis.Armory||require('./armory.js');
const {min,max,PI}=Math;
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const personal=['path','fork','focus','goal','halo','branch','echo','next','prevX','prevY','stand','walk','seq','aug','meter','sync','burstReady','lastFinal','finish','charge','lastShot','limit','orbit','casts','finals'];
const snapshot=r=>Object.fromEntries(personal.map(k=>[k,r[k]]));
const pilot=(g,i)=>g.relay?g.relay.racks[i].res:i===g.band.active?g.res:g.band.units[i];
const reserve=g=>g.band.team[1-(g.relay?.active??g.band.active)];
const heroes=g=>g.constructor.heroes;
const blade=(g,h)=>heroes(g)[h].weapon;
function config(d,mate=d.band.mate){
  if(!B.double(d.hero,mate))return null;
  const team=[d.hero,mate],key=T.index(...team),v=d.band;
  return {team,key,items:globalThis.Sky.config(d,key),auto:v.auto,routes:team.map((h,i)=>Arm.preferred(d,h,team[1-i])),style:v.presets[key],
    marks:v.seals[key],guest:R.profile({...d,hero:mate})};
}
const has=(c,k)=>c.style===k||c.bonus===k;
function stats(g){
  const c=g.band;
  if(!c||g.relay)return;
  // Lead weapon damage is applied in factor().
  if(has(c,2))g.p.dashMax=max(.5,g.p.dashMax*.89);
}
function state(g,team,auto=false){
  const race=!!g.relay,key=T.index(...team);
  return {signal:null,guards:0,missed:0,breakAt:-30,missAt:-30,team:team.slice(),key,auto:!!auto,race,active:0,units:[],ready:g.t,window:-1,swaps:0,perfect:0,
    chain:0,streak:0,passives:0,flash:-10,sharp:false,swapped:false,link:race?15:26,combo:0,jointAt:-20,until:0,repeatAt:0,
    nextMix:0,nextKills:B.list[key].every||Infinity,critUntil:0,lastPassive:-10,times:[0,0],ults:[0,0],calls:0,
    style:-1,bonus:-1,job:null,bounty:false,wonJob:false,bounties:0,bonusPick:-1,byHero:[0,0],asking:-1,codaEnd:-1,codas:[0,0],flags:0,enteredAt:0,paid:0,lastKill:0,marks:0,pendingStyle:-1,otherFlip:false};
}
function grant(g,k){
  if(g.lv[k]>=5||(!g.lv[k]&&g.ownedWeapons>=4))return false;
  const old=g.state,choices=g.choices,special=g.special;
  g.state='level';g.choices=[g.card(k,g.lv[k]+1)];g.special='';
  const ok=g.choose(0);g.state=old;g.choices=choices;g.special=special;
  return ok;
}
function start(g,t){
  if(!t||!t.guest||!g.res||g.band||g.relay||g.duel||g.route||g.endless||g.t||g.state!=='play'||!Array.isArray(t.team)||t.team.length!==2||
    !B.double(...t.team)||t.team[0]!==g.hero||!g.expedition)return false;
  const guest=t.team[1],gun=blade(g,guest);
  if(!grant(g,gun))return false;
  const c=g.band=state(g,t.team,t.auto);
  c.marks=t.marks;c.routes=t.team.map((_,i)=>valid(t.routes?.[i],6)?t.routes[i]:0);
  c.preferred=valid(t.style,3)?t.style:0;
  const slot={};globalThis.Arts.init(slot,t.guest);
  c.units=[snapshot(g.res),snapshot(slot.res)];
  Arm.start(g,t.items);
  g.stats();return true;
}
function startRace(g,auto){
  if(!g.relay||g.band)return false;
  g.band=state(g,g.relay.team.map(T.hero),auto);Arm.start(g,null);return true;
}
function trial(g){
  const c=g.band,r=g.res;
  if(!c||g.relay)return;
  const other=c.units[1],id=c.team[1]*3+(c.routes[1]>>1);
  other.path=id;other.fork=c.routes[1]%2;other.next=g.t+.22;
  c.style=c.preferred;c.link=100;c.ready=g.t;c.enteredAt=g.t;
  r.showcase=true;g.stats();
}
function companion(g){
  const c=g.band,h=reserve(g),r=pilot(g,1-c.active);
  return r.path>=0?r.path:h*3+((c.routes?.[1-c.active]||0)>>1);
}
function check(g){
  const c=g.band,l=g.p.level;
  if(!c||g.relay||g.res.showcase)return false;
  const ask=(kind,i,cards)=>{
    c.asking=i;g.special=kind;g.choices=cards;g.state='level';
    g.event('level',g.p,{level:l});return true;
  };
  for(const i of [0,1]){
    if(l>=4+2*i&&pilot(g,i).path<0){
      return ask('path',i,R.guide(c.team[i]).map(p=>({...p,kind:'path',id:'path-'+p.id,token:p.id})));
    }
  }
  if(l>=10&&c.style<0){
    return ask('tactic',-1,B.styles.map((p,i)=>({...p,kind:'tactic',id:'tactic-'+i,token:i})));
  }
  for(const i of [0,1]){
    const r=pilot(g,i);
    if(l>=15+2*i&&r.path>=0&&r.fork<0){
      return ask('fork',i,R.paths[r.path].forks.map((f,k)=>({...f,kind:'fork',id:'fork-'+k,token:k})));
    }
  }
  return false;
}
function gift(g,candidate){
  const i=g.band.asking,h=g.band.team[i],r=pilot(g,i),own=blade(g,h);
  const q=R.pairs[r.goal],p=candidate.partner;
  if(g.lv[p])return g.lv[p]<5?p:own;
  const needed=q?[q.a,q.b].filter(x=>x!==p&&!g.lv[x]).length:0;
  return g.ownedWeapons+needed<4?p:own;
}
function choose(g,card){
  const c=g.band,i=c.asking;
  if(!g.choices.includes(card)||g.special!==card.kind||g.relay||g.state!=='level')return false;
  let name,hero;
  if(card.kind==='tactic'){
    if(c.style>=0||!B.styles[card.token])return false;
    c.style=card.token;name='协奏战术';hero=g.hero;
  }else{
    if(!valid(i,2))return false;
    const r=pilot(g,i);hero=c.team[i];
    if(card.kind==='path'){
      if(R.paths[card.token]?.hero!==hero||r.path!==-1)return false;
      const item=gift(g,card);
      r.path=card.token;r.next=g.t+.4;r.prevX=g.p.x;r.prevY=g.p.y;
      grant(g,item);name='专属进化';
    }else if(card.kind==='fork'){
      if(r.path<0||r.fork!==-1||!valid(card.token,2))return false;
      r.fork=card.token;name='二阶进化';
    }else return false;
  }
  g.event('transform',g.p,{typeName:heroes(g)[hero].model+' · '+name,name:card.name,color:heroes(g)[hero].color});
  c.asking=-1;g.choices=[];g.state='play';g.special='';g.stats();return true;
}
function deal(g){
  const c=g.band,r=g.res;
  c.wonJob=!!(r.contract?.done&&r.contract.duo);
  c.bonusPick=-1;
  // No random draws on UI refresh. The current pair and round select the
  // offer, leaving the original variation odds and regular objective intact.
  const j=(c.key+5*g.round+Math.floor((g.round-2)/6)*2)%B.jobs.length;
  c.job=B.jobs[j];
}
function extra(c){
  const main=c.pendingStyle>=0?c.pendingStyle:c.style;
  return !c.wonJob?-1:valid(c.bonusPick,3)&&main!==c.bonusPick?c.bonusPick:(main+1)%3;
}
function loadJob(g){
  const c=g.band,j=c.job;
  if(!j||!c.bounty)return;
  g.res.contract={...j,value:0,done:false,perfect:c.perfect,ults:c.ults.slice(),joint:c.byHero.slice(),times:c.times.slice(),codas:c.codas.slice()};
}
function progress(g,q){
  const c=g.band,each=(a,b,n=1)=>a.filter((v,i)=>v-b[i]+1e-6>=n).length;
  switch(q.id){
    case 6:return c.perfect-q.perfect;
    case 7:return each(c.ults,q.ults);
    case 8:return c.codas[0]+c.codas[1]-q.codas[0]-q.codas[1];
    case 9:return each(c.byHero,q.joint);
    case 10:return each(c.times,q.times,12);
    case 11:return each(c.codas,q.codas);
  }
  return 0;
}
// Tell the player who still needs to act. Both the pause log and HUD use
// the same snapshots as the simulation, including when the order is reversed.
function jobHint(g){
  const q=g.res?.contract,c=g.band;if(!q?.duo||q.done)return '';
  const who=i=>heroes(g)[c.team[i]].model;
  const todo=(series,start)=>series.findIndex((n,i)=>n===start[i]);
  switch(q.id){
    case 7:case 9:case 11:{
      const i=q.id===7?todo(c.ults,q.ults):q.id===9?todo(c.byHero,q.joint):todo(c.codas,q.codas);
      if(i<0||!q.value)return '';
      return who(i)+(q.id===7?' 开大':q.id===9?' 合击':' 接追击');
    }
    case 10:{
      const left=c.times.map((n,i)=>max(0,Math.ceil(12-n+q.times[i]-1e-6)));
      const i=left[c.active]?c.active:1-c.active;
      return left[i]?who(i)+' 再战 '+left[i]+'s':'';
    }
  }
  return '';
}
function shiftForm(g){
  const c=g.band;if(!c||g.relay)return;
  const buddy=pilot(g,1-c.active);
  if(c.otherFlip&&buddy.fork>=0)buddy.fork=1-buddy.fork;
  if(valid(c.pendingStyle,3))c.style=c.pendingStyle;
  c.bonus=extra(c);loadJob(g);
  c.otherFlip=false;c.pendingStyle=-1;c.wonJob=false;c.bonusPick=-1;
}
function add(c,n){c.link=min(100,c.link+n)}
function factor(g,crit){
  const c=g.band;
  if(!c)return 1;
  let n=crit&&g.t<c.critUntil?1.4:1;
  if(!g.relay){
    if(g.source===blade(g,g.hero))n*=1.18;
    const gun=blade(g,reserve(g));
    if(g.source===gun)n*=.58;
    n*=Arm.factor(g,gun);
    if(g.source==='duet')n*=.16+.008*min(40,g.p.level);
    if(c.until>g.t)n*=1.26;
  }
  return n;
}
const gap=c=>(has(c,2)?.68:1)*(c.sharp?3.7:5.2);
// In higher difficulty and endless, the lead boss can be interrupted on
// the golden beat. The second boss in rift 5 takes over if the first dies.
function charging(g){
  const q=g.band?.signal;
  return !!(q&&g.boss?.hp>0&&q.id===g.boss.id&&g.t>=q.start&&g.t<=q.end+1e-6);
}
const counter=g=>charging(g)&&g.t+1e-6>=g.band.signal.end-1.35;
function signal(g){
  const c=g.band,b=g.boss,t=g.t;
  if(g.relay||(!g.endless&&!g.depth&&!g.difficulty&&!g.drill&&!g.route)||!b?.hp){c.signal=null;return}
  if(!c.signal||c.signal.id!==b.id){
    c.signal={id:b.id,start:t,end:t+3.05,warn:false,ring:false};
  }
  const q=c.signal;
  if(t<q.start)return;
  if(!q.warn){
    q.warn=true;c.ready=min(c.ready,q.end-1.35);
    g.event('windup',b,{color:'#ff8978'});
  }
  if(!q.ring&&counter(g)){q.ring=true;g.event('tagReady',b)}
  if(t<=q.end+1e-6)return;
  c.missed++;c.missAt=t;
  const a=Math.atan2(g.p.y-b.y,g.p.x-b.x),v=PI*2,phase=(c.missed+g.stage+g.round)%3;
  const n=phase===1?22:16,hit=19+g.depth+3*g.difficulty;
  for(let i=0;i<n;i++)g.bullet(b,a+i*v/n,phase===2?5.36:4.78,.213,hit);
  if(phase===0){
    for(let j=-3;j<=3;j++)g.bullet(b,a+j*.16,7.66,.24,hit);
  }else if(phase===1){
    for(let j=0;j<11;j++)g.bullet(b,a+(j+.24)*v/11,3.51,.21,hit);
  }else{
    for(let j=-2;j<=2;j++)g.warn('danger',g.p.x-j*3.23*Math.sin(a),g.p.y+j*3.23*Math.cos(a),1.54,1.08,hit);
  }
  g.event('volley',b,{color:'#ff875a'});q.warn=q.ring=false;q.start=t+5.42;q.end=q.start+3.05;
}
function parry(g){
  const c=g.band,e=g.boss,q=c.signal,last=g.source;
  q.warn=q.ring=false;q.start=g.t+6.1;q.end=q.start+3.05;c.guards++;c.breakAt=g.t;
  e.cd=max(e.cd,2.02);e.load=0;g.clearBullets(g.p,35);c.link=100;
  g.event('parry',e,{hero:g.hero,color:'#ffe476'});
  g.event('resonance',e,{form:'bloom',r:5.4,life:.54,color:'#ffe476',index:g.hero,angle:g.p.angle});
  g.source='counter';g.hit(e,Math.ceil(e.maxHp*.09),'#ffe476',true,true);g.source=last;Arm.trigger(g,'parry');
}
function perfect(g){
  const c=g.band;
  return !g.relay&&g.t+1e-6>=c.ready&&(g.t<=c.window+1e-6||counter(g));
}
function transfer(g,sharp,extra=false){
  const c=g.band;
  c.sharp=sharp;c.swapped=true;c.swaps++;c.flash=g.t;
  if(sharp){
    c.perfect++;c.streak=max(c.streak,++c.chain);
    if(has(c,1))g.p.hp=min(g.p.maxHp,g.p.hp+6);
  }else if(!extra)c.chain=0;
  add(c,(sharp?29:14)+(has(c,2)?12:0));
  if(!g.relay&&sharp&&c.chain%3===0){
    c.link=100;c.until=g.t+4;
    g.event('crescendo',g.p,{key:c.key,color:'#ffe570'});
  }
  B.passive(g,sharp&&B.list[c.key].trigger==='perfect'?'perfect':'tag');
}
function lead(g,i){
  const c=g.band,r=g.res;
  if(!c||i===c.active||![0,1].includes(i)||g.relay)return false;
  c.units[c.active]=snapshot(r);c.active=i;
  Object.assign(r,c.units[i]);
  g.hero=c.team[i];g.base=heroes(g)[g.hero];return true;
}
function swap(g){
  const c=g.band,p=g.p,t=g.t;
  if(!c||g.relay||t+1e-6<c.ready||g.state!=='play'||p.hp<=0)return false;
  const sharp=perfect(g),extra=c.codaEnd>=g.t,r=g.res;
  lead(g,1-c.active);
  r.prevX=p.x;r.prevY=p.y;r.stand=0;r.duet=null;
  if(r.finish?.hp<=0)r.finish=null;
  g.stats();if(counter(g))parry(g);transfer(g,sharp,extra);c.ready=t+gap(c);c.window=-1;
  p.inv=max(p.inv,sharp?1.08:.36);
  p.energy=min(100,p.energy+(sharp?15:6));
  Arm.trigger(g,'tag');
  if(extra){c.codaEnd=-1;B.coda(g);Arm.trigger(g,'coda')}
  if(sharp)g.clearBullets(p,10);
  g.event('tag',p,{hero:g.hero,perfect:sharp,big:sharp,chain:c.chain,color:g.base.color});
  g.event('resonance',p,{form:'seal',r:sharp?5.2:3.5,life:.58,color:g.base.color,index:g.hero,angle:p.angle});
  return true;
}
function input(g,inp){
  const c=g.band;c.swapped=false;
  if(g.relay){
    g.relay.swapped=false;
    if(inp.tag&&T.swap(g)){
      c.active=g.relay.active;transfer(g,g.relay.sharp);
      c.chain=g.relay.chain;c.streak=g.relay.top;
    }
  }else{
    if(inp.dash&&g.p.dashCd<=1/60&&c.ready<=g.t+Arm.windowSec(c))c.window=g.t+Arm.windowSec(c);
    if(inp.ult&&g.p.energy>=100&&g.p.ult<=0&&c.ready<=g.t+Arm.windowSec(c))c.window=g.t+Arm.windowSec(c);
    if(inp.tag)swap(g);
  }
  if(c.swapped&&g.p.ult>0)g.ultSeq=g.ultTick=0;
}
function feed(g){
  const c=g.band;add(c,1.35+(Arm.has(c,11)?1.6:0));
  B.passive(g,'mix');
}
function cast(g){
  const c=g.band;
  if(!c||c.link<100||g.t-c.jointAt<3||(g.octave&&!globalThis.Forge.canBreak(g))||!B.joint(g))return false;
  c.link=0;c.combo++;c.byHero[c.active]++;c.jointAt=g.t;
  if(!g.relay){
    c.codaEnd=g.t+Arm.follow(c);c.ready=g.t;
    Arm.trigger(g,c.castForm?'evolve':'joint');
    if(c.answer)Arm.trigger(g,'reply');
  }
  if(has(c,0))c.repeatAt=g.t+2;
  if(has(c,1)){g.shield=min(75,g.shield+22);g.p.inv=max(g.p.inv,2)}
  g.p.inv=max(g.p.inv,.78);return true;
}
function tick(g,dt,ult,inp){
  const c=g.band;
  c.times[c.active]+=dt;
  if(!g.relay)signal(g);
  if(g.justDashed)B.passive(g,'dash');
  if(ult){c.ults[c.active]++;add(c,9);B.passive(g,'ult');Arm.trigger(g,'ult')}
  if(!g.relay&&!c.swapped&&(g.justDashed||ult))c.window=g.t+Arm.windowSec(c);
  if(g.kills>=c.nextKills){
    const gap=B.list[c.key].every;
    // Defer kill-triggered synergies by a frame to prevent recursive damage.
    c.nextKills+=gap;B.passive(g,'kills');
  }
  const killed=g.kills-c.lastKill;c.lastKill=g.kills;
  add(c,dt*(g.relay?1.18:1.45)+min(1.5,killed*.046));
  if(c.repeatAt>0&&g.t>=c.repeatAt){
    const attempt=c.repeatAt;c.repeatAt=0;
    if(!B.joint(g,true)&&g.t-attempt<.85)c.repeatAt=attempt;
  }
  if(inp.joint||c.auto)cast(g);
}
function travel(g){
  const c=g.band;
  if(!c||g.relay)return;
  c.signal=null;c.window=c.codaEnd=-1;c.repeatAt=0;c.castForm=null;c.answer=false;
  c.ready=g.t;c.critUntil=c.until=0;c.flash=c.breakAt=c.missAt=c.lastPassive=-30;
  c.swapped=false;c.sharp=false;c.forge.lastAt=-100;
  for(let i=0;i<2;i++){
    const r=pilot(g,i);
    r.finish=null;r.prevX=g.p.x;r.prevY=g.p.y;r.stand=0;
  }
  if(g.rush&&g.rushWon>0){c.link=100;c.jointAt=-20}
  if(g.route?.won){add(c,36);c.jointAt=-20}
}
function round(g){
  const c=g.band;
  if(g.round>=3&&c.combo>c.enteredAt)c.flags|=8;
  c.roundCombos=c.combo;c.signal=null;
}
function flags(g,win){
  const c=g.band;
  return c.flags|(win?1:0)|(c.perfect>=5?2:0)|(c.ults.every(Boolean)&&c.combo>=3?4:0);
}
function snap(g){
  const c=g.band;if(!c)return null;
  const w=[pilot(g,0),pilot(g,1)];
  return B.normalize({...c,times:c.times.map(v=>g.tower?Math.round(Math.round(v*60)/6):Math.round(v*10)),forms:w.map(p=>p.path>=0&&p.fork>=0?2*(p.path%3)+p.fork:-1),
    signatures:w.map(p=>p.casts),finals:w.map(p=>p.finals),flags:g.relay?0:flags(g,g.state==='win'&&!g.route&&!g.rush)});
}
function reward(d,g,result,win,inf){
  const c=g.band,b=d.band,k=c.key,lead=c.team[0],buddy=c.team[1],w=[pilot(g,0),pilot(g,1)];
  if(win&&!g.rush&&!g.route)c.flags|=1;
  const got=flags(g,win&&!g.rush&&!g.route),earned=B.bits(got&~b.seals[k]);
  b.seals[k]|=got;
  if(win&&!g.rush&&!g.route)b.clears[k]++;
  if(inf)b.rounds[k]=max(b.rounds[k],g.round-1);
  b.perfect[k]=max(b.perfect[k],c.perfect);b.best[k]=max(b.best[k],c.streak);
  b.casts[k]+=max(0,c.combo-c.paid);c.paid=c.combo;
  result.coins+=earned*55;result.metal+=earned*5;
  // Both participating pilots earn mastery regardless of who finished off the boss.
  // A second settlement only grants XP that arrived after the story victory.
  const xp=c.times[1]>0?result.xp:0;
  d.xp[buddy]+=xp;
  const gains={lead,buddy,xp,earned,got,total:B.bits(b.seals[k]),other:-1,duet:false,newEcho:false};
  const i=1-c.active,other=w[i],path=other.path,v=d.vault;
  if(path>=0&&c.times[i]>0){
    if(inf)v.deep[path]=max(v.deep[path],g.round);
    v.best[path]=max(v.best[path],g.kills);
    if(win&&other.fork>=0){
      const bit=1<<other.fork;
      if(!(v.paths[path]&bit)){
        gains.other=path;gains.newEcho=!v.paths[path];
        v.paths[path]|=bit;gains.duet=v.paths[path]===3;
        result.coins+=80;result.metal+=8;
      }
    }
  }
  result.band=gains;return gains;
}
// The guided drill uses the normal input, attack and counter logic. Only the
// target and the wait between attempts are scripted. Nothing can be settled.
function drill(g){
  if(!g.band||g.relay||g.t||g.trial||g.endless||g.state!=='play')return false;
  g.trial=true;
  g.band.auto=false;Arm.start(g,null);g.band.link=26;
  g.p.inv=99;g.p.energy=0;
  const target=g.addEnemy('elite',0,-4.3);
  target.charging=true;target.cd=999;
  target.hp=target.maxHp=100000;
  g.drill={step:0,target,next:0,tries:0,used:false,miss:0,note:'',noteEnd:0,split:[]};
  return true;
}
function drillInput(g,inp){
  const d=g.drill,c=g.band,p=g.p,t=g.t,stage=d.step;
  // Let a late press produce a hint instead of swapping to the wrong hero.
  const dash=stage===0&&!d.used&&inp.dash;
  const joint=stage===1&&t>=d.next&&!d.used&&inp.joint;
  const tag=inp.tag&&(stage===0&&(perfect(g)||dash&&p.dashCd<=1/60)||stage===1&&c.codaEnd>=t||stage===2&&counter(g));
  if(inp.tag&&!tag&&stage<3){
    d.note=stage===0?'先冲刺，再换人':stage===1?'先放合击，再换人':'等金环亮起再换人';
    d.noteEnd=t+.72;
  }
  if(stage===2&&!g.boss&&t>=d.next){
    g.enemies.length=0;
    const e=g.boss=g.addEnemy('boss',p.x,p.y-4.15);
    e.charging=true;e.hp=e.maxHp=100000;d.target=e;
    c.ready=t;
  }
  p.inv=10;
  const e=d.target;
  if(stage<3){
    e.hp=e.maxHp;
    if(Math.hypot(e.x-p.x,e.y-p.y)>7){e.x=p.x;e.y=p.y-4.15}
  }
  if(stage===0)c.link=26;
  return {x:inp.x,y:inp.y,dash,joint,tag};
}
function advanceDrill(g){
  const d=g.drill,c=g.band,p=g.p,t=g.t;
  const retry=text=>{d.note=text;d.noteEnd=t+1.4;d.used=false;d.tries++;c.ready=t};
  const next=()=>{
    d.split.push(t);d.step++;d.note='';d.noteEnd=0;d.used=false;
    d.next=t+(d.step===1?.51:d.step===2?1.64:1.54);
    c.ready=t;c.window=-1;
  };
  if(d.step===0){
    if(g.justDashed)d.used=true;
    if(c.perfect){next();c.link=100}
    else if(d.used&&t>c.window){p.dashCd=0;retry('错过了，再冲刺一次')}
  }else if(d.step===1){
    if(c.jointAt===t)d.used=true;
    if(c.codas[0]+c.codas[1])next();
    else if(d.used&&t>c.codaEnd){
      retry('追击超时，重新合击');d.next=max(t,c.jointAt+3);c.link=100;
    }
  }else if(d.step===2){
    if(c.guards)next();
    else if(c.missed>d.miss){
      d.miss=c.missed;retry('晚了一步，下一圈再试');
      c.signal.start=t+1.43;c.signal.end=c.signal.start+3.05;
    }
  }else if(t>=d.next)g.state='win';
}
const api={lead,travel,drill,drillInput,advanceDrill,config,stats,charging,counter,deal,extra,progress,jobHint,has,start,startRace,trial,pilot,reserve,companion,check,gift,choose,shiftForm,feed,perfect,gap,factor,input,swap,cast,tick,round,snap,reward};
globalThis.Concert=api;if(typeof module!=='undefined')module.exports=api;
})();
