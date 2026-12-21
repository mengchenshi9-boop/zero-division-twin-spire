/* Branch decisions, fusion order and combat effects. Timings in seconds.
   Damage attribution stays with the attack, including delayed payloads. */
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js');
const Finale=globalThis.Finale||require('./finale.js');
const Duo=globalThis.Concert||require('./concert.js'),Bonds=globalThis.Bonds||require('./bonds.js');
const {sin,cos,PI,hypot,min,max,atan2}=Math,TAU=PI*2;
const target=(g,a=g.p,dist=17)=>g.nearest(a,dist,-1,true);
const direction=(p,e)=>atan2(e.y-p.y,e.x-p.x);
const distance=(p,e)=>hypot(e.y-p.y,e.x-p.x);
const offset=(a,b,r)=>({x:a.x+r*cos(b),y:a.y+r*sin(b)});
const look=(g,p)=>{const e=target(g,p);return e?direction(p,e):g.p.angle};
const snap=a=>({x:a.x,y:a.y});
const addEnergy=(g,n)=>g.p.energy=min(100,g.p.energy+n);
const delay=(g,s,fn)=>{if(g.res.wait.length<96)g.res.wait.push({time:g.t+s,source:g.source,fn})};
const flare=(g,at,type,r,color,life=.64,extra={})=>g.event('resonance',at,{form:type,r,color,life,...extra});
const general=(g,kind,name,col)=>g.event('transform',g.p,{typeName:kind,name,color:col});
function init(g,config){
  if(!config)return;
  g.res={path:-1,fork:-1,chordTarget:config.chordTarget??-1,focus:config.focus,branch:config.branch??-1,echo:config.echo,goal:config.target,halo:config.halo,
    known:config.known,book:config.book,links:[],seen:{},used:[],wire:1+Math.min(2,config.rank||0),bookRank:config.rank||0,casts:0,injuries:0,
    sync:0,finals:0,burstReady:0,lastFinal:-12,next:0,nextEcho:12,lastShot:0,walk:0,charge:0,meter:0,total:0,seq:0,fresh:[],wait:[],nodes:[],
    prevX:0,prevY:0,aug:0,duets:0,duet:null,surge:-1,carry:-1,cycles:[],surgeRound:1,surgeTime:[],surgeKills:0,contract:null,challenges:0,chords:[],keep:-1};
}
function options(g,omit=-1,reset=false){
  const occupied=new Set();
  if(!reset)g.res.links.forEach((q,i)=>{
    if(omit!==i){occupied.add(q.a);occupied.add(q.b)}
  });
  return R.pairs.filter(x=>g.lv[x.a]>=2&&g.lv[x.b]>=2&&!occupied.has(x.a)&&!occupied.has(x.b));
}
function hold(g){
  if(!g.res||g.special!=='fusion'||g.state!=='level'||g.rush||g.endless)return false;
  g.res.hold=g.p.level+1;g.choices=[];g.special='';g.state='play';return true;
}
function rankPairs(g,options){
  const r=g.res,w=g.base.weapon,mate=R.paths[r.path]?.partner;
  const score=q=>q.id===r.goal?1e3:((q.a===w?8:q.b===w?3:0)+(q.b===mate?4:q.a===mate?2:0)+(r.book[q.id]?0:1));
  return options.slice().sort((a,b)=>score(b)-score(a));
}
function ask(g,type,cards){
  g.special=type;g.choices=cards;g.state='level';
  g.event('level',g.p,{level:g.p.level});
  return true;
}
function check(g){
  const r=g.res;
  if(!r||g.duel||g.relay)return false;
  if(g.band&&Duo.check(g))return true;
  if(g.endless&&!g.rush&&g.round>r.surgeRound&&r.fork>=0){
    const ban=new Set([...r.cycles.flat(),r.carry,r.surge]);
    r.keep=r.contract?.done?r.surge:-1;
    if(g.band)Duo.deal(g);
    const goal=R.chords[r.chordTarget],pursuing=goal&&!r.chords.includes(r.chordTarget);
    // Offer only the first ingredient while the second one needs to stay out of the recent history.
    let want=-1;
    if(pursuing){
      const kept=r.contract?.done?goal.find(id=>id===r.surge||id===r.carry):undefined;
      if(kept!==undefined)r.keep=kept;
      const need=goal.find(id=>id!==kept&&!ban.has(id));
      if(need!==undefined&&(kept!==undefined||goal.every(id=>!ban.has(id))))want=need;
      for(const id of goal)if(id!==want)ban.add(id);
    }
    const picks=R.surges.filter(c=>!ban.has(c.id)).map(c=>({c,score:c.id===want?-1:g.rand()})).sort((a,b)=>a.score-b.score).slice(0,3).map(x=>x.c);
    r.cycles=[...r.cycles.slice(-1),picks.map(c=>c.id)];
    return ask(g,'surge',picks.map(c=>({...c,kind:'surge',id:'surge-'+c.id,token:c.id})));
  }
  if(r.showcase)return false;
  if(!g.band&&r.path<0&&g.p.level>=4&&(!g.rush||g.rushWon>=1)){
    const a=R.guide(g.hero);
    return ask(g,'path',a.map(x=>({...x,kind:'path',token:x.id,id:'path-'+x.id})));
  }
  if(!g.band&&r.fork<0&&r.path>=0&&g.p.level>=15&&(!g.rush||g.rushWon>=3)){
    return ask(g,'fork',R.paths[r.path].forks.map((f,i)=>({...f,kind:'fork',id:'fork-'+i,token:i})));
  }
  if(g.p.level>=7&&!(r.hold>g.p.level)&&r.path>=0&&r.links.length<2&&(!g.rush||g.rushWon>=2+2*r.links.length)){
    const pool=rankPairs(g,options(g));
    if(pool.length)return ask(g,'fusion',pool.map(q=>({...q,kind:'fusion',id:'fusion-'+q.id,token:q.id})));
  }
  return false;
}
function grant(g,id){
  const old=g.state,prior=g.choices,special=g.special;
  g.choices=[g.card(id,g.lv[id]+1)];g.state='level';g.special='';g.choose(0);
  g.state=old;g.choices=prior;g.special=special;
}
function partnerOf(g,p){
  if(g.lv[p.partner])return p.partner;
  const goal=R.pairs[g.res.goal];
  const reserved=goal?[goal.a,goal.b].filter(k=>!g.lv[k]&&k!==p.partner).length:0;
  return g.ownedWeapons+reserved<4?p.partner:g.base.weapon;
}
function prepare(g,chosen){
  const r=g.res,p=R.paths[chosen];
  if(!p||p.hero!==g.hero||r.path>=0)return false;
  r.path=chosen;r.next=g.t+.44;r.nextEcho=g.t+7;r.prevX=g.p.x;r.prevY=g.p.y;
  if(g.rush&&!g.band)full(g,chosen);
  else if(g.trial||g.duel||g.relay)return true;
  else{
    // Grant a partner if there is room. If four slots have already been filled,
    // upgrade one existing weapon instead. No weapon is silently removed.
    const partner=partnerOf(g,p);
    if(g.lv[partner]<5)grant(g,partner);
  }
  return true;
}
function full(g,id,custom){
  const r=g.res,c=R.paths[id],alt=R.pairs[custom??r.goal],team=g.band&&!g.relay;
  const gear=team?[g.base.weapon,g.constructor.heroes[Duo.reserve(g)].weapon]:[g.base.weapon,c.partner];
  if(alt)gear.push(alt.a,alt.b);
  if(team)gear.push(c.partner,R.paths[Duo.companion(g)].partner);
  const weapons=[...new Set([...gear,...g.build.filter(v=>v.kind==='weapon').map(v=>v.id),'nova','rail','star','blade','chain'])].slice(0,4);
  const needs=weapons.map(k=>g.constructor.items[k].need);
  const passive=[...new Set([...needs,'power','haste','multi','armor','crit','area'])].slice(0,5);
  for(const k of Object.keys(g.lv))g.lv[k]=g.cd[k]=0;
  for(const k of [...weapons,...passive])g.lv[k]=g.constructor.items[k].max;
  g.build=[...weapons,...passive].map(k=>g.card(k,g.lv[k]));
  g.ownedWeapons=4;g.passives=5;
  g.p.level=g.build.reduce((a,k)=>a+k.level,0);
  g.p.next=Math.round(6+1.8*(g.p.level-1)+.285*(g.p.level-1)**2);
  g.stats();
}
function preset(g,id,side,pair){
  if(!prepare(g,id)||![0,1].includes(side))return false;
  const r=g.res;r.fork=side;
  full(g,id,pair);g.stats();
  const q=R.pairs[pair]||R.find(g.base.weapon,R.paths[id].partner);
  connect(g,q.id);
  const second=rankPairs(g,options(g))[0];
  if(second)connect(g,second.id);
  g.special='';g.state='play';g.choices=[];
  return true;
}
function setVariation(g,token){
  const r=g.res;
  r.surge=token;r.surgeRound=g.round;r.surgeTime=R.surges.map(()=>g.t+1);r.surgeKills=g.kills+35;
  r.frostPos=null;r.keep=-1;
  const last=r.contract?.id,goal=R.goals.filter(o=>o.id!==last&&(o.id!==4||r.links.length));
  const job=goal[Math.floor(g.rand()*goal.length)];
  r.contract={...job,value:0,done:false,start:g.kills,hits:r.injuries,x:g.p.x,y:g.p.y};
}
function tryChord(g,index){
  const r=g.res,duo=R.chords[index];
  if(!duo||!g.trial||!g.endless||!r?.showcase||g.round!==1||r.surge>=0)return false;
  r.carry=duo[0];r.chordTarget=-1;setVariation(g,duo[1]);g.stats();return true;
}
function choose(g,c){
  const r=g.res,p=R.paths[r.path];
  if(c.kind==='surge'){
    if(!g.endless||g.rush||r.surgeRound>=g.round||!R.surges[c.token]||r.fork<0)return false;
    r.carry=r.contract?.done&&r.keep!==c.token&&[r.surge,r.carry].includes(r.keep)?r.keep:-1;
    setVariation(g,c.token);if(g.band)Duo.shiftForm(g);
    if(r.switchFork){r.fork=1-r.fork;r.switchFork=false}
    general(g,'无尽变奏',(r.carry>=0?R.surges[r.carry].name+' × ':'')+c.name,g.base.color);g.stats();
  }else if(c.kind==='path'){
    if(!prepare(g,c.token))return false;
    general(g,'专属进化',c.name,g.base.color);
  }else if(c.kind==='fork'){
    if(!p||r.fork!==-1||![0,1].includes(c.token))return false;
    r.fork=c.token;general(g,'二阶进化',p.forks[c.token].name,g.base.color);g.stats();
  }else if(c.kind==='fusion'){
    if(!connect(g,c.token))return false;
    general(g,'技能融合',c.name,c.color);
  }else return false;
  g.choices=[];g.special='';g.state='play';return true;
}
function connect(g,id){
  const r=g.res,link=R.pairs[id];
  if(!link||r.links.length>=2||!options(g).includes(link))return false;
  r.links.push({...link,ready:g.t+.42+r.links.length*.53,casts:0});
  return true;
}
function rewire(g,id,slot=0){
  const r=g.res,q=R.pairs[id];
  if(!q||!r||g.state!=='play'||!Number.isInteger(slot)||!r.links[slot]||!r.wire||r.links.some(x=>x.id===id)||!options(g,-1,true).includes(q))return false;
  const left=r.links.find((e,i)=>i!==slot),first=r.links[slot];
  const rest=left?[first.a,first.b,left.a,left.b].filter(k=>k!==q.a&&k!==q.b):[];
  const next=left?R.find(...rest):null;
  if(left&&!next)return false;
  r.links[slot]={...q,ready:max(g.t+.2,first.ready),casts:0};
  if(left)r.links[1-slot]={...next,ready:max(g.t+.3,left.ready),casts:left.id===next.id?left.casts:0};
  if(r.bookRank<4)r.wire--;return true;
}
function focus(g,bag,ban){
  const r=g.res;
  if(!r)return;
  // Mark the next missing component of the tracked fusion. The player can
  // choose to ignore it or reroll, and completed partner passives are respected.
  const plan=r.path>=0?r.path:r.focus>=0?g.hero*3+r.focus:-1;
  const q=R.pairs[r.goal]||R.find(g.base.weapon,R.paths[plan]?.partner);
  if(!q)return;
  const priorities=[q.a,q.b];
  const need=id=>g.constructor.items[id].need;
  let key=priorities.find(k=>!g.lv[k]&&g.ownedWeapons<4)||priorities.find(k=>g.lv[k]===1);
  if(!key&&g.passives<5){
    const linked=priorities.find(k=>g.lv[k]&&!g.lv[need(k)]);
    if(linked)key=need(linked);
  }
  if(!key||ban.includes(key))return;
  const candidate=bag.find(x=>x.id===key);
  if(candidate)candidate.score=r.goal>=0&&!g.lv[key]?-1:candidate.score*.045;
}
function stats(g){
  const r=g.res;if(!r)return;
  if(r.surge===6||r.carry===6)g.p.dashMax=max(.52,g.p.dashMax*.5);
  if(r.fork!==1)return;
  if([1,5,9].includes(r.path))g.p.dashMax=max(.52,g.p.dashMax*[.68,.72,.58][[1,5,9].indexOf(r.path)]);
  if(r.path===16)g.move*=1.18;
}
function hit(g,e,crit){
  const r=g.res;if(!r)return;
  if(r.path===3&&g.source==='blade')r.meter++;
  if(r.path===11&&g.source==='slash'&&e.hp>0){
    r.meter++;if(r.meter>=3){r.meter=0;if(!r.finish||e.elite)r.finish=e}
  }
  if(r.path===12&&g.source==='twin'&&crit)r.meter++;
}
function fired(g,id,n=1){
  const r=g.res;if(!r)return;
  if(r.path===3&&id==='spin')r.meter+=3;
  if((r.path===6&&id==='fall')||(r.path===15&&id==='return')||(r.path===22&&id==='beat'))r.meter+=n;
}
function hurt(g){
  const r=g.res;if(!r)return;
  r.injuries++;if(r.path===10&&g.t>r.lastShot+1)r.next=g.t;
}
function reset(g){
  const r=g.res;if(!r)return;
  r.wait.length=r.nodes.length=0;r.finish=r.duet=null;r.prevX=g.p.x;r.prevY=g.p.y;
  if(g.endless||g.route?.won||g.rush){r.hold=0;r.wire=min(3,r.wire+(r.bookRank>=3?2:1))}
}
function snare(g,pos,radius,power){
  for(const e of g.enemies){
    if(e.hp<=0||e.elite||e.charging)continue;
    const d=distance(e,pos);
    if(d<radius&&d>.09){
      const v=power>0?min(power,d):power;
      e.x+=(pos.x-e.x)*v/d;e.y+=(pos.y-e.y)*v/d;
    }
  }
}
function chill(g,point,r,s){
  for(const e of g.enemies)if(e.hp>0&&distance(point,e)<=r+e.r){
    e.slow=max(e.slow,s+.5);if(!e.elite)e.freeze=max(e.freeze,s);
  }
}
function spots(g,n,off=g.p,limit=14){
  const order=[...g.enemies].filter(e=>e.hp>0&&distance(off,e)<=limit);
  order.sort((a,b)=>b.elite-a.elite||distance(a,off)-distance(b,off));
  if(!order.length)return [];
  return Array.from({length:n},(_,i)=>order[i%order.length]);
}
function ray(g,origin,a,width,dmg,tint='#fff',len=22,unarmored=false){
  const p=offset(origin,a,len),ax=cos(a),ay=sin(a);
  flare(g,origin,'lance',width,tint,.37,{x2:p.x,y2:p.y});
  for(const enemy of g.enemies){
    if(enemy.hp<=0)continue;
    const dx=enemy.x-origin.x,dy=enemy.y-origin.y,d=dx*ax+dy*ay;
    if(d<-enemy.r||d>len+enemy.r||Math.abs(dx*ay-dy*ax)>width+enemy.r)continue;
    g.hit(enemy,dmg,tint,true,unarmored);
  }
}
function slice(g,at,radius,dmg,tint,freeze=0){
  flare(g,at,freeze?'ice':'pulse',radius,tint,.48);
  for(const e of g.enemies)if(e.hp>0&&distance(e,at)<=radius+e.r)g.hit(e,dmg,tint,true);
  if(freeze)chill(g,at,radius,freeze);
}
function area(g,at,kind,size,time,cd,dm,extra={}){
  const r=g.res;
  if(r.nodes.length>=30)r.nodes.shift();
  // Fused turrets also hover when their first target is already gone.
  if(kind==='turret'&&extra.phase===undefined)extra={phase:at.x*.44+at.y*.31,...extra};
  r.nodes.push({...snap(at),kind,size,until:g.t+time,born:g.t,tick:g.t,cd,dm,path:r.path,fork:r.fork,source:g.source,...extra});
}
function orbit(g,size,count){
  return Array.from({length:count},(_,i)=>offset(g.p,g.t*1.6+i*TAU/count,size));
}
function entities(g,dt){
  const r=g.res,now=g.t,p=g.p;
  const old=g.source;
  let k=0;
  for(const v of r.nodes){
    const main=v.path??r.path,a=(v.fork??r.fork)===0,b=(v.fork??r.fork)===1;
    g.source=v.source;
    if(now>v.until){
      if(v.kind==='ink'&&a&&main===16&&v.source==='path')slice(g,v,4.1,v.dm*5,'#b5a8ff',1.2);
      if(v.kind==='gravity'){
        const q=snap(v),blast=()=>slice(g,q,v.size,v.dm,'#ff8c52');
        blast();
        if(b&&main===13&&v.source==='path'){delay(g,.26,blast);delay(g,.52,blast)}
      }
      continue;
    }
    r.nodes[k++]=v;
    if(v.kind==='gravity'){
      snare(g,v,v.size,dt*8.8);
      if(a&&main===13&&v.source==='path'&&now>=v.tick){v.tick=now+.15;const before=g.shots.length;g.clearBullets(v,v.size);addEnergy(g,min(8,(before-g.shots.length)*1.8))}
      continue;
    }
    if(v.kind==='turret'&&b&&main===2&&v.source==='path'){ 
      const point=offset(p,g.t*1.4+v.phase,2.55);v.x=point.x;v.y=point.y;
    }
    if(v.kind==='shade'&&b&&main===5&&v.source==='path'){ 
      const e=target(g,v,18);
      if(e){const d=distance(v,e),u=min(1,dt*8/(d||1));v.x+=(e.x-v.x)*u;v.y+=(e.y-v.y)*u}
    }
    if(now<v.tick)continue;
    v.tick=now+v.cd;
    if(v.kind==='turret'){
      const focused=a&&main===2&&v.source==='path';
      const e=focused?target(g):g.nearest(v,13);
      if(e){v.angle=direction(v,e);ray(g,v,v.angle,.36,v.dm,'#54deff',focused?22:14)}
    }else if(v.kind==='shade')g.slash(v,0,TAU,v.size,v.dm,true);
    else{
      for(const e of g.enemies)if(e.hp>0&&distance(v,e)<v.size+e.r){
        if(v.kind==='ink'){e.slow=max(.9,e.slow);if(v.freeze&&!e.elite)e.freeze=max(.56,e.freeze)}
        g.hit(e,v.dm,v.kind==='ink'?'#c9a8ff':'#ff92e7',true);
      }
    }
  }
  r.nodes.length=k;
  const tasks=r.wait;
  for(let i=tasks.length-1;i>=0;i--){
    const task=tasks[i];if(now+1e-7<task.time)continue;
    tasks.splice(i,1);g.source=task.source;task.fn();
  }
  g.source=old;
}


const pathPower=[1.75,1.1,1,1.05,1.72,1.22,1,1.67,1.62,1,1.3,1,1.2,2.1,1.19,1,1,1,1,1.46,1.77,1.5,1.1,1.59];
Finale.setup({area,delay,ray,slice,snare,flare,snap,offset,chill});
const kit={area,delay,ray,slice,snare,flare,snap,offset,chill,spots};
Bonds.setup(kit);globalThis.Armory.setup(kit);(globalThis.Sky||require('./sky.js')).setup(kit);(globalThis.Spire||require('./spire.js')).setup(kit);
function skill(g,dt,ult){
  const r=g.res,n=r.path,p=g.p,t=g.t,A=r.fork===0,B=r.fork===1;
  if(n<0)return;
  const color=g.base.color,scale=(.62+g.lv[g.base.weapon]*.105)*(r.fork<0?1:1.23)*pathPower[n];
  const areaScale=.82+g.area*.18;
  const dash=g.justDashed,u=g.dashAngle||0;
  const moved=min(.8,hypot(p.x-r.prevX,p.y-r.prevY));
  r.walk+=moved;r.prevX=p.x;r.prevY=p.y;
  function record(cool=0,loc=p){
    r.casts++;r.lastShot=t;r.next=t+cool;r.seq++;
    g.event('signature',loc,{index:n,color});
    Finale.trigger(g);
  }
  function ready(v,maxValue){r.charge=min(1,max(0,v/maxValue));r.limit=maxValue}
  const directionOf=e=>direction(p,e);
  if([1,5,9].includes(n)){
    r.charge=1-p.dashCd/p.dashMax;
    if(!dash)return;
    record();const from=snap(g.dashOrigin),to=offset(from,u,5.04);
    if(n===1){
      flare(g,from,'whale',3.1,color,.76,{angle:u});
      for(let i=0;i<4;i++)delay(g,.13*i,()=>slice(g,offset(from,u,3.4*i),2.82*areaScale,116*scale,color,1.3));
      const hunt=target(g,from,19);
      if(hunt){const aim=direction(from,hunt);
        ray(g,from,aim,1.38,161*scale,color,21);
        flare(g,hunt,'ice',2.66,color,.34);chill(g,hunt,2.66,1.1);
      }
      if(A)delay(g,.61,()=>slice(g,offset(from,u,9.2),6.5,248*scale,color,1.5));
      if(B)delay(g,.54,()=>{const a=offset(from,u,10.3);flare(g,a,'whale',2.8,color,.62,{angle:u+PI});ray(g,a,u+PI,2.2,172*scale,color,12)});
    }else if(n===5){
      area(g,from,'shade',4.2,3,.42,74*scale);if(A)area(g,to,'shade',4.2,3,.42,74*scale);
    }else{
      ray(g,from,u,2.2,238*scale,color,12);
      flare(g,from,'blade',10,color,.46,{angle:u});
      delay(g,.19,()=>g.slash(to,u,TAU,5.2*areaScale,165*scale,true));
      delay(g,.22,()=>{const e=target(g);if(e)ray(g,to,direction(to,e),1.06,187*scale,color,21)});
      if(A)delay(g,.38,()=>ray(g,offset(from,u,11),u+PI,3,261*scale,'#ffbe6e',15));
      if(B)g.haste=max(g.haste,1.25);
    }
    return;
  }
  if(n===0||n===16||n===18){
    if(n===0){
      r.stand=g.still?(r.stand||0)+dt:0;
      ready(r.stand,B?.8:1.2);
    }else ready(r.walk,n===16?(B?4:7):9);
    if(r.charge<1||t<r.next)return;
    const e=target(g);if(!e&&n!==16)return;
    const a=e?directionOf(e):p.angle;
    r.walk=0;r.stand=0;record(.12);
    if(n===0){
      const point=snap(e);
      ray(g,p,a,1.64,286*scale,color);
      if(A)for(const side of [-1,1])ray(g,offset(p,a+PI/2,side*2.7),a,.77,185*scale,color);
      if(B)slice(g,point,4,135*scale,'#9cfdff',1.5);
    }else if(n===16)area(g,p,'ink',3.76*areaScale,4.4,.45,47*scale);
    else{
      ray(g,p,a,B?1.86:.75,(B?231:153)*scale,color);
      if(A)for(const s of [-1,1])g.arrow(p,a+s*.31,5,1.4*scale,true);
      if(B)g.warn('moon',e.x,e.y,4.5,.31,163*scale,true);
    }
    return;
  }
  if(n===8){
    const points=orbit(g,A?5.44:4.42,A?3:2);r.orbit=points;r.charge=B?1-min(1,max(0,(r.aug-t)/3)):1;
    for(const w of points)snare(g,w,3.35,dt*4.6);
    if(t<r.next)return;
    record(.36);const nova=B&&t>=r.aug;
    for(const w of points){
      if(r.seq%4===1)ray(g,w,direction(p,w),1.24,111*scale,color,11);
      if(nova){snare(g,w,6.2,2.1);slice(g,w,4.4,146*scale,color)}
      for(const e of g.enemies)if(e.hp>0&&distance(w,e)<1.98+e.r)g.hit(e,69*scale,color,true);
    }
    if(nova)r.aug=t+3;
    return;
  }
  if(n===11){
    const e=r.finish?.hp>0?r.finish:(r.finish||r.sync===6&&t>=r.burstReady?target(g):null);
    r.charge=r.meter/3;
    if(t<r.next||!e)return;
    r.finish=null;record(.26,e);
    const targets=B?[e,...spots(g,4,e).filter((a,i,list)=>a!==e&&list.indexOf(a)===i).slice(0,2)]:[e];
    for(const dest of targets){
      const power=A&&dest.elite&&dest.hp<=dest.maxHp*.5?2.9:1;
      for(const a of [-.78,.78])ray(g,offset(dest,a,-4),a,1.1,110*power*scale,color,8);
      flare(g,dest,'bloom',4.2,color,.45);
    }
    return;
  }
  const count=({3:B?4:7,6:7,12:B?5:8,15:B?4:6,22:B?3:4})[n];
  if(count){
    ready(r.meter,count);
    if(r.charge<1||t<r.next)return;
  }else if(r.next>t&&!(n===14&&dash&&B)&&!(n===23&&ult)){
    r.charge=1-min(1,(r.next-t)/max(.1,r.next-r.lastShot));return;
  }
  const e=target(g),a=e?directionOf(e):p.angle;
  if(!e&&![2,4,10,22].includes(n))return;
  if(count)r.meter=min(count*2,r.meter-count);
  const q=snap(e||p),origin=snap(p);
  switch(n){
    case 2:{
      record(4);area(g,p,'turret',1.1,11.95,B?.58:.9,(A?95:76)*scale,{phase:r.seq*TAU/3,angle:a});
      break;
    }
    case 3:{
      record(.71);g.slash(p,a,TAU,7.35*areaScale,120*scale,true);
      for(let j=0;j<6;j++){
        const dir=g.phase+j*TAU/6,tip=offset(origin,dir,9.77);
        delay(g,.17,()=>g.slash(tip,dir,TAU,2.81,96*scale,true));
      }
      if(A)for(let i=0;i<2;i++)delay(g,.16*(i+1),()=>g.slash(origin,a,TAU,(7+i*2)*areaScale,76*scale,true));
      if(B)delay(g,.165,()=>g.slash(p,a,TAU,3.9*areaScale,134*scale,true));
      break;
    }
    case 4:{
      record(3);const rad=A?8:5.8,k=g.shots.length;
      g.clearBullets(p,rad);const removed=min(12,k-g.shots.length);
      if(A)g.shield=min(75,g.shield+8);
      flare(g,p,'shield',rad,color,.78);slice(g,p,rad,(150+removed*22)*scale,color);
      if(e){
        ray(g,p,a,1.29,(109+removed*25)*scale,color,21);
        for(let i=0;i<(B?5:0)+min(removed,5);i++)ray(g,p,a+(i%5-2)*.24,.44,87*scale,color);
      }
      break;
    }
    case 6:{
      record(1.05);
      if(B)g.warn('star',q.x,q.y,5.4,.4,198*scale,true,true);
      if(B)delay(g,.95,()=>slice(g,q,5.4,153*scale,color));
      if(!B)spots(g,A?7:4).forEach((s,i)=>g.warn('star',s.x,s.y,2.9,.22+i*.083,114*scale,true));
      break;
    }
    case 7:{
      record(2.8);
      for(const dir of A?[a,a+PI,a+PI/2,a-PI/2]:[a,a+PI]){
        const base=offset(q,dir,-6.4);
        flare(g,base,'prism',1.51,color,.82,{angle:dir});
        delay(g,.18,()=>ray(g,base,dir,.98,183*scale,color,16));
      }
      if(B)delay(g,.33,()=>{slice(g,q,5.66,210*scale,'#ffacef');addEnergy(g,14)});
      break;
    }
    case 10:{
      record(5);g.p.hp=min(g.p.maxHp,p.hp+(A?14:7));if(A)g.shield=min(75,g.shield+7);
      flare(g,p,'phoenix',5.7,'#ff7145',.82,{angle:a});
      for(const angle of B?[a-.5,a,a+.5]:[a])ray(g,p,angle,2.6,214*scale,'#ff7040',15);
      for(let i=0;i<4;i++)area(g,offset(p,a,3.3*i),'fire',2.1,2,.53,52*scale);
      break;
    }
    case 12:{
      record(.8);g.crossfire(p,a,B?3:2,8,54*scale,5.4,true);
      if(A){const enemy=target(g);if(enemy)g.zap(enemy,6,12,129*scale,true)}
      break;
    }
    case 13:{
      record(4);area(g,q,'gravity',A?7.4:5.57,1.76,.1,252*scale);
      break;
    }
    case 14:{
      record(2.6);const power=(167+min(11,distance(p,e))*22)*scale;
      flare(g,e,'lock',1.83,color,.51);ray(g,p,a,.66,power,color);
      if(A)delay(g,.18,()=>ray(g,origin,a,.9,power*.95,'#fff6af',22,true));
      if(B)g.haste=max(1.05,g.haste);
      break;
    }
    case 15:{
      record(1.11);g.fold(p,a,B?14:9,59*scale,5,true,true);
      if(A)delay(g,1.03,()=>slice(g,p,6,192*scale,'#cdb0ff'));
      break;
    }
    case 17:{
      record(2.5);const fan=(start,angle)=>{
        for(const d of [-.42,0,.42]){ray(g,start,angle+d,1.25,177*scale,color,13);flare(g,start,'blade',9,color,.6,{angle:angle+d})}
      };
      fan(origin,a);snare(g,origin,7,-1.25);
      if(A)delay(g,.32,()=>{fan(offset(origin,a,2.6),a);g.slash(origin,a,2.35,7.35,100*scale,true)});
      if(B)delay(g,.38,()=>{fan(offset(origin,a,10),a+PI);snare(g,origin,11,2.5)});
      break;
    }
    case 19:{
      record(3);const rad=4.8*areaScale;
      slice(g,q,rad,119*scale,'#7eeaff',1.5);
      delay(g,.78,()=>{
        slice(g,q,rad,202*scale,color,A?1.34:0);
        if(A)g.clearBullets(q,rad);
        if(B)for(let j=0;j<6;j++)ray(g,q,a+j*TAU/6,.89,112*scale,color,12);
      });
      break;
    }
    case 20:{
      record(4);const volley=angle=>{for(let j=-3;j<=3;j++){
        const v=offset(q,angle,j*1.4);
        g.warn('moon',v.x,v.y,2.47,.17+.082*(j+3),117*scale,true);
      }};
      volley(0);
      if(A)delay(g,.42,()=>volley(PI/2));
      if(B)delay(g,.21,()=>{g.eclipse=max(1.6,g.eclipse)});
      break;
    }
    case 21:{
      record(2.4);
      spots(g,A?5:3).forEach((s,i)=>{
        const start=offset(p,i*2.4,2.4),dest=snap(B?e:s);
        flare(g,start,'jet',1.25,color,.44,{x2:dest.x,y2:dest.y});
        delay(g,.37,()=>{slice(g,dest,2.85,132*scale,color);if(B)ray(g,start,direction(start,dest),.61,82*scale,'#ffb8e1')});
      });
      break;
    }
    case 22:{
      record(.38);g.clearBullets(p,6.2);
      slice(g,p,6.2,134*scale,color);
      for(const s of spots(g,3)){
        const launch=g.drones[r.seq%Math.max(1,g.drones.length)]||p;
        g.event('note',launch,{x2:s.x,y2:s.y,lift:launch.lift||1,color,big:true});
        slice(g,s,2.82,108*scale,color);
      }
      flare(g,p,'speaker',6.2,color,.6);
      if(A)delay(g,.43,()=>slice(g,p,9,148*scale,color));
      if(B&&e)addEnergy(g,8);
      break;
    }
    case 23:{
      record(5);const k=A&&ult;
      for(let j=0;j<4;j++){
        const s=offset(q,t+j*PI/2,6.3);
        ray(g,s,direction(s,q),.82,108*scale,color,13);
        if(k)g.warn('star',s.x,s.y,3.62,.3,168*scale,true);
      }
      if(A)addEnergy(g,15);if(B)area(g,q,'stage',5.5,3.2,.41,53*scale);
      break;
    }
  }
}

function fuse(g,q){
  const p=g.p,r=g.res,e=target(g);if(!e)return false;
  const tier=R.tier(g,q),a=direction(p,e),radius=g.area*.38+.62;
  const strength=[0,63,88,124,169][tier],arm=q.i,payload=q.j,col=R.colors[payload];
  const emit=(base,angle,power=1)=>{
    const pt=snap(base),dmg=strength*power;
    flare(g,pt,'seal',.97,col,.45,{index:payload,angle});
    switch(payload){
      case 0:ray(g,pt,angle,.79*radius,dmg,col);break;
      case 1:
        g.slash(pt,angle,TAU,2.72*radius,dmg*.77,true);
        delay(g,.28,()=>g.slash(pt,angle+PI,TAU,2.98*radius,dmg*.68,true));break;
      case 2:g.warn('star',pt.x,pt.y,3.6*radius,.27,dmg*1.55,true,false);break;
      case 3:g.slash(pt,angle,4.35,4.6*radius,dmg*1.33,true);break;
      case 4:g.crossfire(pt,angle,1,3,dmg*.73,5.1,false);break;
      case 5:g.fold(pt,angle,3,dmg*.46,4,true,false);break;
      case 6:g.warn('moon',pt.x,pt.y,3.45*radius,.24,dmg*1.15,true);break;
      case 7:g.clearBullets(pt,3.45*radius);slice(g,pt,4.25*radius,dmg*.96,col);flare(g,pt,'speaker',3.8*radius,col,.53);break;
      case 8:{
        let at=pt;const mark=++g.uid;
        for(let j=0;j<5;j++){
          const s=g.nearest(at,5,mark);if(!s)break;
          s.mark=mark;g.event('chain',at,{x2:s.x,y2:s.y,big:true,color:col});
          g.hit(s,dmg*.9,col,true);at=s;
        }
        break;
      }
      case 9:g.burst('missile',pt,3.47*radius,dmg*1.6,false,col,true);break;
      case 10:slice(g,pt,4.12*radius,dmg*.97,col,.61);break;
    }
  };
  const origin=snap(p),dest=snap(e);
  const point=(x,angle,f=1,after=0)=>{
    const at=snap(x);
    if(after>0)delay(g,after,()=>emit(at,angle,f));
    else emit(at,angle,f);
  };
  switch(arm){
    case 0:
      flare(g,p,'lance',.29,R.colors[0],.46,{x2:p.x+cos(a)*15,y2:p.y+sin(a)*15});
      for(let i=0;i<3;i++)point(offset(origin,a,1.9+4.2*i),a,1.08,.06*i);
      break;
    case 1:
      for(let i=-1;i<=1;i++){const b=a+i*TAU/3;point(offset(origin,b,2.78),b,1.16,.065*(i+1))}
      break;
    case 2:spots(g,3).forEach((s,i)=>point(s,direction(p,s),.95,.09*i));break;
    case 3:for(let i=-1;i<=1;i++)point(offset(origin,a+i*.97,2.94),a+i*.97,1.07,.068*(i+1));break;
    case 4:
      for(const side of [-1,1]){
        const x=offset(dest,a+side*1.12,-2.31);
        point(x,direction(x,dest),1.53,.055*(side+1));
      }break;
    case 5:{
      const middle=offset(origin,a,min(7,distance(p,e)*.64));
      point(middle,a);point(dest,a+PI,1,.26);point(middle,a+PI,1,.5);break;
    }
    case 6:point(dest,a+.88,1.55);point(dest,a-.88,1.55,.17);break;
    case 7:for(const side of [-1,1]){
      const pos=offset(origin,a+PI/2,3.3*side);
      flare(g,pos,'jet',.8,R.colors[7],.32,{x2:dest.x,y2:dest.y});
      point(pos,direction(pos,dest),1.63,.13);
    }break;
    case 8:{
      let o=origin;
      for(const s of spots(g,3)){
        g.event('chain',o,{x2:s.x,y2:s.y,color:R.colors[8],big:true});point(s,direction(o,s),.98);o=s;
      }break;
    }
    case 9:
      for(let i=0;i<3;i++)delay(g,.21*(i+1),()=>{
        const s=e.hp>0?e:target(g)||dest;
        flare(g,p,'jet',.68,col,.21,{x2:s.x,y2:s.y});emit(s,direction(p,s),1.06);
      });break;
    case 10:
      for(let i=0;i<4;i++){const b=a+i*PI/2;point(offset(origin,b,4.2),b,.87,.09*i)}break;
  }
  if(!r.used.includes(q.id))r.used.push(q.id);
  r.seen[q.id]=max(r.seen[q.id]||0,tier);
  q.casts++;
  g.event('link',p,{id:q.id,color:col,level:tier});
  return true;
}
// Each mastered path can lend a compact version of its signature to another pilot.
function echo(g,code){
  const x=target(g);if(!x)return false;
  const h=R.paths[code].hero,at=g.p,a=direction(at,x),c=R.colors[h],pos=snap(x);
  g.event('legacy',at,{index:code,color:c});
  flare(g,at,'seal',1.8,c,.73,{index:h,angle:a});
  switch(code){
    case 0:ray(g,at,a,1.94,250,c);break;
    case 1:flare(g,at,'whale',2.85,c,.7,{angle:a});slice(g,pos,6,182,c,1.25);break;
    case 2:area(g,at,'turret',1,4,.9,82,{phase:0,angle:a});break;
    case 3:g.slash(at,0,TAU,6.2,188,true);break;
    case 4:g.clearBullets(at,8);g.shield=min(75,g.shield+12);flare(g,at,'shield',6,c);slice(g,at,6,94,c);break;
    case 5:area(g,at,'shade',3.8,2.4,.55,77);break;
    case 6:for(const s of spots(g,4))g.warn('star',s.x,s.y,3.2,.36,132,true);break;
    case 7:for(const z of [1,-1])ray(g,offset(x,a+PI/2,z*6),a-z*PI/2,1,165,c,14);break;
    case 8:snare(g,x,7,3.3);slice(g,x,5,165,c);break;
    case 9:ray(g,at,a,2,136,c);g.slash(x,0,TAU,4,165,true);break;
    case 10:flare(g,at,'phoenix',4,c,.65,{angle:a});ray(g,at,a,2.5,155,c);g.p.hp=min(g.p.maxHp,g.p.hp+9);break;
    case 11:for(const dir of [-.8,.8])ray(g,offset(x,dir,-4),dir,1.2,166,c,8);break;
    case 12:g.crossfire(at,a,3,5,71,5,true);break;
    case 13:area(g,x,'gravity',5.1,1.5,.1,233);break;
    case 14:ray(g,at,a,.9,370,c,22,true);break;
    case 15:g.fold(at,a,10,86,5,true,true);break;
    case 16:area(g,x,'ink',4.53,3,.5,55);break;
    case 17:for(const f of [-.5,0,.5])ray(g,at,a+f,1.3,139,c,14);break;
    case 18:g.arrow(at,a,6,1.76,true);break;
    case 19:slice(g,x,6.6,183,c,2.3);break;
    case 20:for(const s of spots(g,5))g.warn('moon',s.x,s.y,2.5,.26,99,true);g.eclipse=max(g.eclipse,1.35);break;
    case 21:for(const e of spots(g,3)){flare(g,at,'jet',1,c,.28,{x2:e.x,y2:e.y});slice(g,e,2.86,119,c)}break;
    case 22:slice(g,at,6.64,172,c);g.clearBullets(at,8);break;
    case 23:ray(g,at,a,1.47,166,c);addEnergy(g,24);break;
  }
  return true;
}
// A mastered echo joins each ultimate as a separate fighter. Pausing or
// rendering faster cannot change the number of attacks.
function partnerAttack(g,cast){
  const r=g.res,k=g.band?Duo.companion(g):r.echo;
  if(k<0||(!g.band&&r.known[k]!==3))return;
  const id=R.paths[k].hero,color=R.colors[id],p=g.p;
  if(cast){
    const side=id%2?1:-1;
    const pos=offset(p,p.angle+side*PI/2,2.74);
    r.duet={...pos,hero:id,until:g.t+2.2,at:g.t,seq:0,angle:p.angle,side};
    r.duets++;
    if(g.band)g.band.calls++;
    if(!g.band?.swapped)g.event('duet',pos,{hero:id,name:R.together[id],color});
  }
  const q=r.duet;if(!q)return;
  if(g.t>q.until){r.duet=null;return}
  const age=g.t+2.2-q.until,a=q.side*(1.19+.67*age);
  q.x=p.x+2.85*cos(a);q.y=p.y+2.85*sin(a);
  const e=target(g,q,22);
  if(e)q.angle=direction(q,e);
  if(g.t<q.at||q.seq>=5)return;
  q.at+=.44;
  const n=q.seq++,t=q.angle,off=snap(q),goal=snap(e||offset(q,t,6));
  g.source='duet';
  flare(g,q,'seal',1.55,color,.46,{index:id,angle:t});
  switch(id){
    case 0:
      for(let j=-1;j<=1;j++)ray(g,q,t+j*.31,.86,118,color,21);
      break;
    case 1:
      g.slash(q,t,TAU,7.52,166,true);
      for(let i=0;i<3;i++)g.slash(offset(q,t+i*TAU/3,6),t,TAU,3.8,92,true);
      break;
    case 2:
      for(let i=0;i<4;i++){const s=offset(goal,t+i*TAU/4,i?2.35:0);g.warn('star',s.x,s.y,3.18,.25,68,true)}
      break;
    case 3:
      ray(g,q,t,1.83,152,color);
      g.slash(goal,t,TAU,4.65,114,true);
      flare(g,goal,'bloom',4.4,color,.29);break;
    case 4:
      snare(g,goal,7.32,2.1);
      if(n===0)area(g,goal,'gravity',6.85,1.76,.22,222);
      g.crossfire(q,t,3,5,58,5,true,true);break;
    case 5:
      g.fold(q,t+1.4*n,7,54,5,true,true);break;
    case 6:
      if(n===0)g.eclipse=max(g.eclipse,2.2);
      g.arrow(off,t,6,1.4,true);
      for(const s of [-1,1])g.warn('moon',goal.x+s*1.72,goal.y,3.1,.26,78,true);
      break;
    case 7:
      g.clearBullets(q,10);slice(g,q,9.82,137,color);
      flare(g,q,'speaker',9.6,color,.54);break;
  }
}
function variation(g,ult,n){
  const r=g.res,p=g.p,now=g.t;
  if(n<0)return;
  g.source='surge';
  switch(n){
    case 2:if(g.justDashed){
      const a=g.dashAngle;
      for(let j=0;j<4;j++)ray(g,p,a+PI*.5*j,1.27,282,'#64faff');
    }break;
    case 3:if(g.kills>=r.surgeKills){
      r.surgeKills+=35;
      for(const e of spots(g,6)){
        g.event('chain',p,{x2:e.x,y2:e.y,color:'#ffc251',big:true});
        slice(g,e,2.95,224,'#ffda75');
      }
    }break;
    case 4:if(ult)for(let j=0;j<2;j++)delay(g,3.13+j*.44,()=>slice(g,p,8+j*5,389,'#ffc169'));break;
    case 6:if(g.justDashed){
      area(g,g.dashOrigin,'shade',4,2.9,.41,111);
      area(g,offset(g.dashOrigin,g.dashAngle,5.04),'shade',4,2.9,.41,111);
    }break;
    case 7:if(now>r.surgeTime[n]){
      const available=R.paths.filter(p=>p.hero!==g.hero&&p.id!==r.echo);
      if(echo(g,available[Math.floor(g.rand()*available.length)].id))r.surgeTime[n]=now+7;
    }break;
    case 8:if(now>r.surgeTime[n]){
      const e=target(g);if(!e)break;
      const x=snap(e);r.surgeTime[n]=now+4;slice(g,x,6.45,223,'#8ce5ff',1.93);
      delay(g,.82,()=>slice(g,x,6.45,330,'#8ce5ff'));
    }break;
    case 10:if(now>r.surgeTime[n]){
      const s=target(g);if(!s)break;r.surgeTime[n]=now+4;
      const at=snap(s);
      for(let j=0;j<6;j++){
        const a=TAU*j/6+now,from=offset(at,a,7);
        flare(g,from,'blade',7,'#ffb283',.45,{angle:a+PI});
        delay(g,.24+j*.044,()=>ray(g,from,a+PI,1.32,168,'#ff844f',13));
      }
    }break;
    case 11:if(g.justDashed){
      for(const at of [g.dashOrigin,offset(g.dashOrigin,g.dashAngle,5.04)])area(g,at,'gravity',5.4,2,.12,346);
    }break;
    case 12:if(now>r.surgeTime[n]){
      r.surgeTime[n]=now+6;
      for(const s of [-1,1])area(g,offset(p,g.lastMove+PI/2,s*2.91),'turret',1,5.94,.58,169,{phase:s,angle:p.angle});
    }break;
    case 13:if(now>r.surgeTime[n]){
      const s=target(g);if(!s)break;
      r.surgeTime[n]=now+3;
      if(r.frostPos){
        if(distance(s,r.frostPos)<11.5)slice(g,r.frostPos,7.72,585,'#ffc978');
        area(g,s,'fire',5.5,3.2,.47,103);r.frostPos=null;
      }else{slice(g,s,6.1,259,'#8effff',2.4);r.frostPos=snap(s)}
    }break;
    case 15:if(ult){
      p.hp=min(p.maxHp,p.hp+24);g.shield=min(75,g.shield+12);
      g.clearBullets(p,22);slice(g,p,14,537,'#ff8ace');flare(g,p,'speaker',9.75,'#ffa5ec');
    }break;
    case 9:if(now>r.surgeTime[n]){
      r.surgeTime[n]=now+5;g.pull=max(g.pull,.75);
      for(const e of spots(g,6))g.warn('moon',e.x,e.y,3.5,.33,200,true);
    }break;
  }
}
function period(g,q){return (4.82-R.tier(g,q)*.48)/max(.8,1+(g.rate-1)*.32)*(g.res.surge===1||g.res.carry===1?.5:1)}
function tick(g,dt,ult){
  const r=g.res;
  if(!r||g.p.hp<=0)return;
  const was=g.source;
  entities(g,dt);
  partnerAttack(g,ult||g.band?.swapped||g.band?.jointAt===g.t);
  variation(g,ult,r.surge);
  if(r.carry>=0)variation(g,ult,r.carry);
  g.source='path';skill(g,dt,ult);
  for(const q of r.links){
    if(g.t<q.ready)continue;
    g.source='mix'+q.id;
    const cast=fuse(g,q);
    if(cast){
      Finale.feed(g,q);if(g.band)Duo.feed(g);
      if(r.contract?.id===4&&!r.contract.done)r.contract.value++;
    }
    q.ready=g.t+(cast?period(g,q):.14);
    if(cast&&(r.surge===0||r.carry===0)){
      const reverse=R.find(q.b,q.a);
      g.source='mix'+reverse.id;
      delay(g,.54,()=>fuse(g,{...reverse,casts:0}));
    }
    if(cast&&(r.surge===5||r.carry===5)){
      g.clearBullets(g.p,6.1);g.shield=min(75,g.shield+6);
      flare(g,g.p,'shield',3.81,'#8dffe1');
    }
  }
  if(r.echo>=0&&g.t>=r.nextEcho){
    g.source='echo';
    r.nextEcho=g.t+(echo(g,r.echo)?9:.24);
  }
  if(r.contract)advanceGoal(g,dt,ult);
  g.source=was;
}
function advanceGoal(g,dt,ult){
  const r=g.res,q=r.contract;
  if(q.done)return;
  if(q.duo)q.value=Duo.progress(g,q);
  else switch(q.id){
    case 0:if(g.justDashed)q.value++;break;
    case 1:if(ult)q.value++;break;
    case 2:q.value+=min(1,hypot(g.p.x-q.x,g.p.y-q.y));q.x=g.p.x;q.y=g.p.y;break;
    case 3:q.value=g.kills-q.start;break;
    case 5:
      if(r.injuries>q.hits){q.value=0;q.hits=r.injuries}
      else q.value+=dt;
      break;
  }
  if(q.value>=q.need-1e-6){
    q.value=q.need;q.done=true;r.challenges++;
    if(q.duo)g.band.bounties++;
    general(g,q.duo?'双人悬赏完成':'无尽目标达成',q.duo?'下轮双战术 · 可保留变奏':'下轮可保留一项变奏','#ffe276');
  }
}
function clearRound(g){
  const r=g.res;if(!r||!g.endless||g.rush)return;
  if(r.carry>=0&&r.surge>=0){
    const index=R.chordId(r.carry,r.surge);
    if(index>=0&&!r.chords.includes(index))r.chords.push(index);
  }
}
const api={entities,tryChord,clearRound,init,partnerOf,period,hold,options,rankPairs,check,prepare,choose,connect,rewire,stats,focus,tick,hit,hurt,fired,reset,preset,full,fuse,echo};
globalThis.Arts=api;
if(typeof module!=='undefined')module.exports=api;
})();
