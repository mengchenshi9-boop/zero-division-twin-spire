/* Twin relay. One simulation owns the battlefield. Only the pilot, the
   weapon rack and the active path change when control passes to a teammate. */
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js');
const {sin,cos,PI,min,max,ceil,floor}=Math,TAU=2*PI;
const id=code=>floor(code/2),hero=code=>floor(code/6);
const bounded=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
const int=(n,cap=9999999)=>Number.isFinite(n)?max(0,min(cap,floor(n))):0;
const pairs=[];
for(let a=0;a<8;a++)for(let b=a+1;b<8;b++)pairs.push([a,b]);
const index=(a,b)=>pairs.findIndex(([i,j])=>i===min(a,b)&&j===max(a,b));
const color=(g)=>g.base.color;
const clockDay=(d=new Date())=>floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
function random(seed){
  let x=seed>>>0;
  return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
}
const stages=[
  ['磁暴','chain','弹幕预警后在脚下落雷，打断会取消落雷。'],
  ['湍流','moon','预警期间首领放出扩散波，留好冲刺。'],
  ['集群','bao','每次预警时，四方射手包围战场。'],
  ['折射','rail','预警期间十字激光交叉，注意提前走位。'],
  ['炽土','fury','每次预警在脚下留下熔池，换人后立即离开。'],
  ['群星','star','预警时星落成环，中间是安全区。']
].map(([name,icon,desc],i)=>({name,icon,desc,i}));
const boosts=[
  ['接力回路','haste','换人冷却缩短 35%，出场重置冲刺。'],
  ['超频窗口','power','完美反击的增伤从 55% 提高到 125%，持续 4 秒。'],
  ['终点返还','radio','换人额外获得 40 点能量，并触发一次后援回响。'],
  ['星盾转移','armor','换人获得 22 点护盾，并恢复 8 点生命。'],
  ['强袭入场','slash','换人发动一次强袭，额外打掉首领 2% 最大生命。'],
  ['延时镜片','eclipse','完美换人窗口向前扩展 0.55 秒，反击后敌群减速 2 秒。'],
  ['临界追击','fury','生命高于一半时，所有普通攻击和技能伤害提高 35%。'],
  ['脉冲引擎','chain','每次冲刺清空附近弹幕并引爆一圈雷光。'],
  ['双向共振','swap','两个角色的每次融合都会反向再融合一次。']
].map(([name,icon,desc],i)=>({name,icon,desc,i}));
function ticket(day=0,first=26,second=33,zone=2,rule=0){
  if(day){
    if(!bounded(day,100000))return null;
    // All 28 duos appear once per cycle. The date also fixes each path, arena
    // and boss hazard, independent of the player's equipment or collection.
    const r=random(Math.imul(day,2654435761));
    const [h,j]=pairs[day*11%28];
    const a=r()>.5?h:j,b=h+j-a;
    first=a*6+floor(6*r());second=b*6+floor(6*r());
    zone=floor(8*r());rule=floor(stages.length*r());
  }
  if(![first,second].every(x=>bounded(x,48))||hero(first)===hero(second)||!bounded(zone,8)||!bounded(rule,stages.length))return null;
  const key=index(hero(first),hero(second));
  return {day,team:[first,second],zone,rule,key,seed:(Math.imul(day||1,179424673)+key*79+zone*511+rule*73)>>>0};
}
function book(raw={}){
  const arr=(field,n)=>pairs.map((_,i)=>int(raw?.[field]?.[i],n));
  const daily=[],seen=new Set();
  if(Array.isArray(raw?.daily))for(const v of raw.daily.slice(0,28)){
    if(!v?.day||!bounded(v.day,100000)||seen.has(v.day))continue;
    daily.push({day:v.day,best:int(v.best),stars:int(v.stars,7)});seen.add(v.day);
  }
  return {stars:arr('stars',7),best:arr('best',9999999),wins:int(raw?.wins),days:int(raw?.days),daily};
}
function detail(raw){
  const a=raw?.team;
  if(!Array.isArray(a)||a.length!==2||!ticket(0,...a))return null;
  return {team:[...a],day:int(raw.day,99999),rule:int(raw.rule,stages.length-1),swaps:int(raw.swaps),perfect:int(raw.perfect),missed:int(raw.missed),
    hits:int(raw.hits),pts:int(raw.pts),picks:[...new Set((Array.isArray(raw.picks)?raw.picks:[]).filter(i=>bounded(i,boosts.length)))].slice(0,2)};
}
function config(t){
  return {stage:t.zone,bonus:{life:126,damage:80,boss:56,rate:36,crit:16,area:16,speed:14,dash:21,energy:45,armor:10},
    resonance:{rank:0,focus:-1,target:-1,echo:-1,halo:0,known:Array(24).fill(0),book:Array(110).fill(0)},random:random(t.seed)};
}
const rackKeys=['hero','base','res','build','cd','lv','drones','beat','phase'];
function rack(g){
  const out={level:g.p.level,next:g.p.next};
  for(const k of rackKeys)out[k]=g[k];
  return out;
}
function prepare(g,k,mate){
  g.relay ||= {};
  const r=g.res,n=id(k),p=R.paths[n];
  r.echo=id(mate);r.known[r.echo]=3;
  const recipe=R.find(g.base.weapon,p.partner);
  globalThis.Arts.preset(g,n,k%2,recipe.id);
  r.nextEcho=Infinity;r.wire=0;r.next=.32;
  return rack(g);
}
function start(g,t,auto=false){
  if(!t||g.t||g.state!=='play'||g.endless||g.duel||g.route||g.relay||g.hero!==hero(t.team[0])||g.stage!==t.zone||!g.res)return false;
  const [a,b]=t.team;
  const guest=new g.constructor(hero(b),0,()=>{},config(t));
  const racks=[prepare(g,a,b),prepare(guest,b,a)];
  const roll=random(t.seed^0xa5a5a5a5);
  const order=boosts.map(b=>({b,n:roll()})).sort((a,b)=>a.n-b.n).map(x=>x.b.i);
  g.relay={...t,active:0,racks,order,picks:[],swaps:0,perfect:0,missed:0,hits:0,phase:1,chain:0,top:0,
    next:6,ready:0,pack:.5,time:90,until:-10,flash:-10,warn:false,swapped:false,sharp:false,timeout:false};
  g.wave=6;g.nextNative=Infinity;g.scenarioScale=1;g.p.energy=100;g.p.inv=2;
  const e=g.boss=g.addEnemy('boss',0,-5.7);
  e.zoneId=g.stage;e.hp=e.maxHp=1170000;e.damage=26;e.speed=2.69;e.cd=1.8;
  (globalThis.Concert||require('./concert.js')).startRace(g,auto);
  return true;
}
function options(g){
  const c=g.relay,idx=3*c.picks.length;
  g.special='relay';g.choices=c.order.slice(idx,idx+3).map(token=>({...boosts[token],token,kind:'relay',id:'relay-'+token}));
  g.state='level';g.event('level',g.p,{level:g.p.level});
}
function choose(g,card){
  const c=g.relay;
  if(!c||g.special!=='relay'||!g.choices.includes(card)||c.picks.length>=2)return false;
  c.picks.push(card.token);
  g.choices=[];g.state='play';g.special='';
  if(card.token===0)c.ready=min(c.ready,g.t+3);
  if(card.token===8)for(const rack of c.racks)rack.res.surge=0;
  g.event('transform',g.p,{typeName:'接力强化',name:card.name,color:color(g)});
  return true;
}
const has=(c,n)=>c.picks.includes(n);
const windowSec=c=>has(c,5)?1.9:1.35;
const gap=c=>6.5-(c.phase-1)*.45;
const counterNow=g=>g.relay.next-g.t<=windowSec(g.relay)+1e-6&&g.t<=g.relay.next+1e-6;
function factor(g){
  const c=g.relay;
  return (c.until>g.t?(has(c,1)?2.25:1.55):1)*(has(c,6)&&g.p.hp>g.p.maxHp*.5?1.35:1);
}
function swap(g){
  const c=g.relay,p=g.p;
  if(!c||g.t+1e-6<c.ready||g.state!=='play'||p.hp<=0||!g.boss.hp)return false;
  const perfect=counterNow(g);
  c.racks[c.active]=rack(g);
  const from=g.res;
  c.active=1-c.active;
  const next=c.racks[c.active];
  for(const k of rackKeys)g[k]=next[k];
  p.level=next.level;p.next=next.next;
  // Keep ground effects and scheduled hits alive across a swap. Signature
  // timers and fusion choices remain attached to the pilot that owns them.
  const r=g.res;
  r.nodes=from.nodes;r.wait=from.wait;from.nodes=[];from.wait=[];from.duet=null;
  r.prevX=p.x;r.prevY=p.y;r.stand=0;r.nextEcho=Infinity;r.injuries=c.hits;
  g.stats();
  c.swaps++;c.swapped=true;c.sharp=perfect;c.flash=g.t;
  c.ready=g.t+(perfect?3.8:5.6)*(has(c,0)?.65:1);
  if(has(c,0))p.dashCd=0;
  if(has(c,3)){g.shield=min(75,g.shield+22);p.hp=min(p.maxHp,p.hp+8)}
  p.inv=max(p.inv,perfect?1.35:.44);p.energy=min(100,p.energy+(perfect?35:12)+(has(c,2)?40:0));
  if(perfect){
    c.perfect++;c.top=max(c.top,++c.chain);c.warn=false;
    c.until=g.t+(has(c,1)?4:2.65);c.next+=gap(c);
    g.clearBullets(p,38);g.boss.load=0;
    if(has(c,5))g.eclipse=max(2,g.eclipse);
  }
  g.event('tag',p,{hero:g.hero,perfect,big:perfect,chain:c.chain,color:color(g)});
  g.event('resonance',p,{form:'seal',r:perfect?5.7:3.1,life:.59,color:color(g),index:g.hero,angle:p.angle});
  const n=(perfect?.042:0)+(has(c,4)?.02:0);
  if(n){
    g.source='counter';g.hit(g.boss,Math.round(g.boss.maxHp*n),'#fff0ae',true,true);
    g.event('resonance',g.boss,{form:'prism',r:5.82,life:.53,color:'#fff2a0'});
  }
  if(has(c,2)){g.source='echo';globalThis.Arts.echo(g,r.echo)}
  return true;
}


function telegraph(g,c,p,b){
  const warn=(a,x,y,r,time)=>g.fields.push({type:'line',x,y,a,r,wait:time,duration:.38,age:0,damage:28,angle:0});
  const aim=Math.atan2(p.y-b.y,p.x-b.x);
  switch(c.rule){
    case 1:g.fields.push({type:'ring',x:b.x,y:b.y,age:0,r:1,wait:.31,duration:4,pace:5.3,angle:0,damage:27});break;
    case 2:for(let j=0;j<8;j++){
      const a=j*PI/4;
      const e=g.addEnemy('gun',p.x+8*cos(a),p.y+8*sin(a));
      e.hp=e.maxHp=1840;e.cd=.33;e.damage=22;
    }break;
    case 3:for(let i=0;i<2;i++)warn(aim+i*PI*.5,p.x,p.y,.66,1.26+.18*i);break;
    case 4:g.fields.push({type:'lava',x:p.x,y:p.y,r:3.7,wait:1.23,duration:4,age:0,damage:24,angle:0});break;
    case 5:for(let j=0;j<9;j++){
      const a=aim+j*TAU/9;
      g.warn('danger',p.x+4.5*cos(a),p.y+4.5*sin(a),2.1,1.35+.1*j,28);
    }break;
  }
}
function signal(g,dt){
  const c=g.relay,p=g.p,b=g.boss;
  if(!b.hp)return;
  if(g.t+1e-6>=c.time){c.timeout=true;g.state='lose';return}
  if(g.t>=c.pack){
    c.pack=g.t+2.45-.22*c.phase;
    const count=12+4*c.phase;
    for(let j=0;j<count&&g.enemies.length<110;j++){
      const a=g.t+j*TAU/count;
      const e=g.addEnemy(j%7===0?'gun':j%3===0?'bat':'bug',p.x+cos(a)*12,p.y+sin(a)*9.68);
      e.hp=e.maxHp=315+163*c.phase;e.damage=15+c.phase*2;e.speed*=1.27;
    }
  }
  if(!c.warn&&g.t>=c.next-2.48){
    g.event('lockon',b);
    c.warn=true;c.chimed=false;
    telegraph(g,c,p,b);
  }
  if(c.warn&&!c.chimed&&counterNow(g)){c.chimed=true;g.event('tagReady',b)}
  if(g.t>c.next+1e-6){
    c.missed++;c.chain=0;if(g.band)g.band.chain=0;c.warn=false;c.next+=gap(c);c.missAt=g.t;
    for(let i=0;i<22;i++)g.bullet(b,i*TAU/22+g.t,6.8,.25,26);
    g.event('resonance',b,{form:'speaker',r:8,life:.5,color:'#ff6476'});
    if(c.rule===0)for(let i=-2;i<=2;i++)g.warn('danger',p.x+3*i,p.y,2.4,.79+Math.abs(i)*.14,29);
    g.hurt(22+c.phase*5);
  }
  if(g.justDashed&&has(c,7)){
    g.clearBullets(g.dashOrigin,8);g.source='counter';
    g.burst('chain',g.dashOrigin,9.4,1260,false,'#85fff7',true);
  }
}
function advance(g){
  const c=g.relay;
  if(!g.boss.hp){g.state='win';return}
  if(c.phase<3&&g.boss.hp<=g.boss.maxHp*(3-c.phase)/3){
    c.phase++;options(g);
  }
}
function score(g){
  const c=g.relay;
  const win=g.state==='win';
  const life=floor(g.p.hp/g.p.maxHp*100);
  const pace=win?max(0,floor((c.time-g.t+1e-6)*100)):0;
  const skill=ceil(3500*c.perfect/max(1,c.perfect+c.missed));
  return {life:life*10,pace,skill,total:pace+skill+life*10};
}
function snap(g){
  const c=g.relay;
  return c?detail({...c,pts:score(g).total}):null;
}
function settle(d,g,quit){
  if(g.paidFinal)return null;
  const c=g.relay,win=!quit&&g.state==='win';
  const data=d.vault.relay,pts=score(g).total;
  const r={flags:0,earned:0,coins:0,metal:0,pts,best:data.best[c.key],newBest:false,first:false,dayBest:0,dayFirst:false};
  if(win){
    const flags=1+(c.perfect>=3&&!c.missed?2:0)+(g.t<=48+1e-6?4:0);
    const old=data.stars[c.key];
    r.first=!(old&1);r.flags=flags;
    r.earned=R.countBits(flags&~old);
    data.stars[c.key]|=flags;
    r.newBest=pts>r.best;data.best[c.key]=r.best=max(pts,r.best);
    data.wins++;
    if(c.day){
      let day=data.daily.find(a=>a.day===c.day);
      if(!day){
        day={day:c.day,best:0,stars:0};data.daily.unshift(day);data.daily.length=min(data.daily.length,28);
        r.dayFirst=true;data.days++;
      }
      day.stars|=flags;r.dayBest=day.best=max(day.best,pts);
    }
    r.coins=60*r.earned+(r.dayFirst?180:0);r.metal=6*r.earned+(r.dayFirst?18:0);
    d.coins+=r.coins;d.metal+=r.metal;d.wins++;
  }
  d.runs++;
  const C=globalThis.Campaign;
  d.record.unshift({h:g.hero,stage:g.stage,t:floor(g.t+1e-7),k:g.kills,mode:'标准',win,quit:!!quit,round:0,rush:false,route:false,depth:0,summary:C.summary(g)});
  d.record.length=min(12,d.record.length);
  g.paidFinal=true;
  return r;
}
const api={clockDay,random,ticket,book,config,id,hero,pairs,index,stages,boosts,detail,snap,start,swap,windowSec,counterNow,factor,signal,advance,choose,score,settle};
globalThis.Relay=api;
if(typeof module!=='undefined')module.exports=api;
})();
