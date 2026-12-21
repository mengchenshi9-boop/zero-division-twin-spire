/* Expedition combat rules. Keep timing in simulation seconds, independent of frame rate. */
(function(){
'use strict';
const C=globalThis.Campaign||require('./campaign.js');
const {sin,cos,hypot,PI,abs}=Math, TAU=2*PI;
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const alive=(g)=>g.p.hp>0;
const relic=(g,k)=>g.relics.includes(k);
const shield=(g,n)=>g.shield=Math.min(75,g.shield+n);
const heal=(g,n)=>{if(alive(g))g.p.hp=Math.min(g.p.maxHp,g.p.hp+n)};
const note=(g,text,color=g.zone.color)=>g.event('mission',g.p,{text,color});
const energy=(g,n)=>g.p.energy=Math.min(100,g.p.energy+n);
function init(g,meta){
  g.expedition=!!C.ZONES[meta.stage]&&Number.isInteger(meta.stage);
  g.stage=g.expedition?meta.stage:0;
  g.zone=C.ZONES[g.stage];
  g.homeStage=g.stage;g.depth=meta.depth||0;g.mirror=null;g.nextNative=10;g.seenNative=false;
  g.nextRain=16;g.nextHunter=11;g.champions=0;
  g.bonus=Object.fromEntries(Object.keys(C.STATS).map(k=>[k,+meta.bonus?.[k]||0]));
  g.signs=meta.signs||[];g.sets=meta.sets||[];g.contracts=meta.contracts||[];
  g.fields=[];g.relics=[];g.objectDone=false;g.objectCount=g.bounty=0;
  g.hitFactor=g.contracts.includes(5)?1.45:1;
  g.recharge=1+g.bonus.energy/100;
  g.density=g.contracts.includes(0)?1.32:1;
  g.scenarioScale=g.expedition?300/g.zone.seconds:1;
  g.shield=g.signs.includes(6)?30:0;g.revived=false;
  g.object=null;g.objectDelay=.7;g.zoneTimer=5;g.eventNo=0;g.eventDeck=[];g.special='';
  g.air=100;g.cold=0;g.wind=0;g.haste=0;g.frosted=0;g.inSand=false;
  g.critSet=g.critRelic=g.chargeSet=g.queuedIce=g.queuedArc=0;
  g.timers={};g.marked=0;g.rushWon=0;
  g.rerolls+=g.bonus.roll;g.p.energy=Math.min(100,g.p.energy+g.bonus.start);
  g.p.hp=g.p.maxHp=Math.round(Math.max(40,g.p.maxHp+g.bonus.life)*(g.contracts.includes(3)?.65:1));
}
function initialCards(g){
  for(const i of g.signs){
    const id=C.SIGILS[i]?.grant;
    if(!id)continue;
    g.choices=[g.card(id,g.lv[id]+1)];g.state='level';g.choose(0);
  }
  g.startSupport=g.signs.includes(18);
}
function stats(g){
  const b=g.bonus;
  g.dmg+=b.damage/100+(relic(g,7)?.30:0);
  g.crit=Math.min(.98,g.crit+b.crit/100);
  g.rate+=b.rate/100+(relic(g,5)?.2:0);
  g.area+=b.area/100;
  g.move+=6*(b.speed/100+(relic(g,5)?.10:0));
  g.p.dashMax=Math.max(.65,g.p.dashMax*(1-b.dash/100));
  g.reach+=4.25*b.range/100;
  g.hunt=1+b.boss/100+(relic(g,6)?.40:0);
  g.experience=1+b.xp/100;
}
function prepare(g,e){
  const z=g.stage,boss=e.type==='boss';
  let mult=g.contracts.includes(1)?1.35:1;
  if(g.rush){
    mult*=boss?(1.12+.23*g.rushWon)*(g.octave?1.78:1):.90;
    e.damage=Math.round(e.damage*(1+.06*g.rushWon));
    e.speed*=1+.026*g.rushWon;
  }else if(!g.endless){
    mult*=[1,.91,.98,1.06,1.11,1.16,1.23,1.32][z];
    if(boss)mult*=[1,.96,1.07,1.10,1.18,1.26,1.35,1.50][z];
  }
  if(g.contracts.includes(2))e.speed*=1.22;
  if(e.type==='native'){
    e.cd=.74+g.rand()*.63;
    e.speed*=[1.04,1.27,.95,.75,1.14,.84,1.31,.9][z];
    mult*=[.9,1.04,1.19,1.67,1.18,1.26,.84,1.30][z];
  }
  if(z===1&&e.type==='bat')e.speed*=1.09;
  if(z===3&&e.type==='tank')mult*=1.24;
  if(z===4&&e.type==='bug')e.speed*=1.15;
  if(z===6&&e.type==='elite')mult*=1.18;
  if(g.band&&!g.relay){
    // A second starter and a partner's cover fire add power from the first wave.
    // Ramp armour as the player grows, without changing the encounter schedule.
    const level=Math.min(1,g.p.level/30);
    mult*=boss?1.42:e.elite?1.18+.18*level:1.14+.10*level;
  }
  if(g.depth&&!g.rush&&!g.trial){
    mult*=1+g.depth*(e.elite?.21:.24);
    e.damage=Math.round(e.damage*(1+.105*g.depth));e.speed*=1+.043*g.depth;
    if(e.type==='elite'){
      e.form=(g.champions++ + z)%4;
      e.variant=C.ELITE_FORMS[e.form];
      e.cd=1.38;e.hpBoost=1.48;mult*=1.48;
    }
  }
  e.hp=e.maxHp=Math.max(1,Math.round(e.hp*mult));
}
function population(g,type,roll,t){
  if(type!=='bug'||t<20)return type;
  switch(g.stage){
    case 1:if(roll>.57)return 'bat';break;
    case 2:if(roll>.62&&g.enemies.filter(e=>e.type==='gun').length<9)return 'gun';break;
    case 3:if(roll<.25)return 'tank';break;
    case 4:if(roll<.19)return 'bat';break;
    case 5:if(roll<.21)return 'tank';if(roll>.66)return 'bat';break;
    case 6:if(roll<.21)return 'tank';if(roll>.68&&g.enemies.filter(e=>e.type==='gun').length<7)return 'gun';break;
    case 7:if(roll>.57)return g.wave%2?'tank':'bat';break;
  }
  return type;
}
function onCrit(g){
  if(g.sets.includes(2)&&++g.critSet>=18){g.critSet=0;g.queuedArc++}
  if(relic(g,2)&&++g.critRelic>=24){g.critRelic=0;g.queuedArc++}
}
function killed(g,e){
  if(e.type==='native'&&g.stage===6)g.warn('danger',e.x,e.y,2.2,1.13,17+4*g.difficulty);
  if(!e.elite&&g.depth>=4&&g.kills%35===0)g.warn('danger',e.x,e.y,2.53,1.45,24);
  if(e.marked){
    g.object=null;g.objectDelay=8;complete(g);
  }
  if(e.elite&&g.signs.includes(17))g.eclipse=Math.max(5,g.eclipse);
  if(g.sets.includes(6)&&(e.elite||g.kills%100===0))g.chargeSet++;
  if(relic(g,10)&&g.kills%50===0)heal(g,6);
}
function ice(g,r){
  g.burst('nova',g.p,r,85,true,'#61f6ff',true);
  for(const e of g.enemies)if(!e.elite&&distance(g.p,e)<r+e.r)e.freeze=Math.max(e.freeze,2.4);
}
function hurt(g,damage){
  if(g.shield){
    const block=Math.min(g.shield,damage);
    g.shield-=block;damage-=block;
    g.event('burst',g.p,{id:'nova',r:2.4,color:'#6bfff0'});
  }
  if(g.p.hp<=damage&&g.signs.includes(12)&&!g.revived&&!g.contracts.includes(5)){
    g.revived=true;g.p.hp=Math.ceil(g.p.maxHp*.5);g.p.inv=3;
    g.queuedIce++;note(g,'险境重生 · 恢复一半生命','#61ffca');return 0;
  }
  if(relic(g,11)&&damage>0)g.queuedIce++;
  return damage;
}
function onUltimate(g){
  if(g.sets.includes(5)){energy(g,28);g.clearBullets(g.p,40)}
  if(g.signs.includes(19))for(let i=0;i<8;i++)g.beam(g.p,g.p.angle+i*TAU/8,.79*g.area,160,true);
  if(relic(g,8)){ice(g,9);energy(g,20)}
}
function stars(g){
  const p=g.p;
  for(let i=0;i<3;i++){
    const a=g.t+TAU*i/3,e=i===0&&g.nearest(p,13,-1,true);
    g.warn('star',e?e.x:p.x+cos(a)*5,e?e.y:p.y+sin(a)*5,3.2*g.area,.34+i*.12,115,true,true);
  }
}
function level(g){
  if(g.sets.includes(4)){g.bounty+=4;heal(g,8)}
  if(g.signs.includes(15))stars(g);
}
function every(g,key,s){
  if(g.t<(g.timers[key]??(g.timers[key]=g.t+s)))return false;
  g.timers[key]=g.t+s;return true;
}
function effects(g){
  const p=g.p;
  if(g.justDashed){
    if(g.signs.includes(7))g.clearBullets(g.dashOrigin,7);
    if(g.sets.includes(1)){g.slash(g.dashOrigin,0,TAU,5.4*g.area,135,true);g.finishSlash=true}
    if(relic(g,0))g.slash(g.dashOrigin,0,TAU,6.2*g.area,100,true);
  }
  if(g.finishSlash&&p.dash<=0){g.finishSlash=false;g.slash(p,0,TAU,5.4*g.area,135,true)}
  if(g.sets.includes(0)&&every(g,'rail',12)){
    g.pull=2;
    for(let i=0;i<4;i++)g.beam(p,p.angle+i*PI/2,.85*g.area,145,true);
  }
  if(g.sets.includes(3)&&every(g,'aegis',10)){shield(g,15);ice(g,8)}
  if(g.sets.includes(7)&&!g.well&&every(g,'void',14)){
    const e=g.nearest(p,12,-1,true)||p;
    g.well={x:e.x,y:e.y,t:2.1,scale:2.75};
  }
  if(relic(g,1)&&every(g,'pull',8))g.pull=1.8;
  if(relic(g,3)&&every(g,'stars',6))stars(g);
  if(relic(g,4)&&every(g,'ward',15))shield(g,12);
  // Process extra attacks at a stable boundary. A chain may itself crit or kill.
  if(g.chargeSet){g.chargeSet--;g.burst('bomb',p,23,240,false,'#ff954e',true)}
  if(g.queuedIce){g.queuedIce--;ice(g,8)}
  if(g.queuedArc){
    const e=g.nearest(p,18,-1,true);
    if(e)g.zap(e,6,8,107,true);
    g.queuedArc--;
  }
}
function draftRelic(g,ban=[]){
  let pool=C.EVENTS.filter(c=>!g.relics.includes(c.id)&&!ban.includes(c.id));
  const cards=[];
  for(let i=0;i<3;i++){
    const c=pool.splice(Math.floor(g.rand()*pool.length),1)[0];
    cards.push({...c,kind:'relic',id:'relic-'+c.id,token:c.id,tag:'遗物',hint:'持续至本局结束',color:['#ffe394','#89faff','#ebb2ff'][i]});
  }
  g.special='relic';g.state='level';g.choices=cards;
}
function support(g){
  g.special='support';g.choices=[];g.draftSupport([]);g.state='level';
}
function draftCheck(g){
  if(g.startSupport){g.startSupport=false;support(g);return}
  if(g.route?.startGift){
    if(g.route.startGift==='relic')draftRelic(g);else support(g);
    g.route.startGift=false;return;
  }
  const schedule=g.route?[.47]:[.27,.64];
  if(!g.endless&&g.eventNo<schedule.length&&g.t-(g.route?.origin||0)>=g.zone.seconds*schedule[g.eventNo]){
    g.eventNo++;draftRelic(g);
    g.event('level',g.p,{level:g.p.level});
  }
}
function reroll(g){
  if(g.special==='relic')draftRelic(g,g.choices.map(c=>c.token));
  else if(g.special==='support'){
    const ban=g.choices.map(c=>c.id);g.choices=[];g.draftSupport(ban);
  }else return false;
  --g.rerolls;return true;
}
function take(g,c){
  const id=c.token;
  g.relics.push(id);
  if(id===4)shield(g,30);
  if(id===7)g.p.hp=Math.max(1,Math.ceil(g.p.hp*.65));
  if(id===9){g.bounty+=45;g.rerolls++}
  g.event('mission',g.p,{text:'获得遗物 · '+c.name,color:c.color});
  g.stats();g.special='';g.state='play';g.choices=[];return true;
}
function complete(g){
  const z=g.stage;
  if(z!==7)++g.objectCount;
  if(g.objectDone&&z!==7&&g.objectCount>g.zone.need&&(g.objectCount-g.zone.need)%3===0){
    g.bounty+=8;shield(g,10);note(g,'额外补给 · 护盾 +10　晶核 +8','#8fffd8');
  }
  if(!g.objectDone&&g.objectCount>=g.zone.need){
    g.objectDone=true;note(g,g.route?'远征目标达成 · 击败首领奖励 +35 晶核':'战区目标达成 · 击败首领拿星','#ffe986');
    g.event('pickup',g.p,{id:'bomb'});
  }
  switch(z){
    case 0:g.burst('nova',g.p,24,185,true,'#56d9ff',true);g.clearBullets(g.p,26);g.pull=2;break;
    case 1:g.p.inv=Math.max(g.p.inv,1.8);g.haste=4;energy(g,12);break;
    case 2:energy(g,18);g.pull=1.3;break;
    case 3:g.cold=0;ice(g,10);break;
    case 4:g.bounty+=7;g.pull=1.4;break;
    case 5:g.air=100;heal(g,12);break;
    case 6:g.fields=g.fields.filter(f=>f.type!=='lava');ice(g,7);g.p.dashCd=0;break;
  }
  if(z!==2&&z!==7){
    g.event('pickup',g.p,{id:'magnet'});
    g.event('burst',g.p,{id:'nova',r:4.5,color:g.zone.color,big:true});
  }
}
function place(g){
  const z=g.stage,p=g.p;
  if(z===7){
    g.object={x:0,y:0,r:8.6,hold:0};return;
  }
  const angle=g.lastMove+(g.rand()-.5)*PI*1.36;
  const x=p.x+cos(angle)*(7+g.rand()*3),y=p.y+sin(angle)*(5+g.rand()*3);
  if(z===2){
    const e=g.addEnemy('gun',x,y);
    e.marked=true;e.hp=e.maxHp=Math.round(e.maxHp*2.3);
    g.object=e;g.marked++;
  }else g.object={x,y,r:[2.45,1.35,0,1.95,2.25,1.75,1.8][z],hold:0,angle};
}
function speed(g){
  return (g.haste>0?1.28:1)*(g.cold>=100?.67:1)*(g.frosted>0?.58:1)*(g.inSand?.55:1);
}
function objective(g,dt){
  const z=g.stage,p=g.p,t=g.t-(g.route?.origin||0);
  if(z===1){
    g.wind=Math.floor(t/9)*2.39996;
    if(!p.dash){p.x+=cos(g.wind)*1.4*dt;p.y+=sin(g.wind)*1.4*dt}
  }else if(z===3)g.cold=Math.min(100,g.cold+dt*6.2);
  else if(z===5){
    g.air=Math.max(0,g.air-dt*4.5);
    if(!g.air)g.hurt(6);
    if(!p.dash){p.x-=1.03*dt;p.y+=sin(t*.5)*dt}
  }
  if(!g.object&&(g.objectDelay-=dt)<=0)place(g);
  const o=g.object;
  if(z===7&&o){
    o.x=(g.route?.centerX||0)+sin(t*.21)*12+sin(t*.47)*2.2;o.y=(g.route?.centerY||0)+sin(t*.31)*7.8;
    o.r=8.7-Math.min(2.5,t/100);
    g.inside=distance(p,o)<=o.r;
    if(g.inside){
      const before=Math.floor((g.objectCount-g.zone.need)/24);
      g.objectCount+=dt;
      if(g.objectDone&&Math.floor((g.objectCount-g.zone.need)/24)>before){g.bounty+=8;shield(g,10);note(g,'光域补给 · 护盾 +10　晶核 +8','#8fffd8')}
      if(!g.objectDone&&g.objectCount>=g.zone.need)complete(g);
    }else if(t>3)g.hurt(7);
  }else if(o&&z!==2){
    if(z===1){o.x+=cos(g.wind)*1.65*dt;o.y+=sin(g.wind)*1.65*dt}
    if(z===5){o.x+=dt*.83;o.y+=sin(t*1.9)*dt*.82}
    if(distance(o,p)>22){place(g);return}
    const close=distance(o,p)<o.r;
    const need=z===0?1.5:z===4?1.2:0;
    if(close){
      o.hold+=dt;
      if(o.hold>=need&&(z!==6||p.dash>0||g.justDashed)){
        complete(g);g.object=null;
        g.objectDelay=[16,8,8,8,15,9,12][z];
      }
    }else o.hold=0;
  }
  if((g.zoneTimer-=dt)>0)return;
  g.zoneTimer=[9,8,7,9,6,8,4.6,7][z]-(g.difficulty?.9:0);
  const a=t*.58;
  if(z===2){
    stripe(g,p,Math.round(t/6)%2?0:PI/2,1.12,1.52,18);
    if(g.wave>=(g.route?3:4))stripe(g,p,Math.round(t/6)%2?PI/2:0,.84,2.12,18);
  }
  if(z===4)pool(g,'sand',p.x+2*cos(a),p.y+2*sin(a),3.4,.64,6.8,0);
  if(z===6)pool(g,'lava',p.x,p.y,2.75,1.34,7,16);
  if(z===7&&g.wave>=2)ripple(g,{x:p.x+cos(a)*7,y:p.y+sin(a)*7},1.2,4.2,14);
}
function stripe(g,pos,a,r,wait,damage){
  g.fields.push({type:'line',x:pos.x,y:pos.y,a,r,wait,age:0,duration:.38,damage});
}
function pool(g,type,x,y,r,wait,duration,damage){
  g.fields.push({type,x,y,r,wait,age:0,duration,damage,angle:g.rand()*TAU});
}
function ripple(g,pos,wait,pace,damage){
  g.fields.push({type:'ring',x:pos.x,y:pos.y,r:1,wait,age:0,duration:21/pace,damage,pace});
}
function lunge(g,e,a,d,wait,damage,r){
  const ux=cos(a),uy=sin(a),len=Math.max(6,d+4.5);
  const f={type:'dash',x:e.x,y:e.y,x2:e.x+len*ux,y2:e.y+len*uy,a,r,wait,age:0,duration:.43,damage,len,owner:e};
  e.charging=f;
  g.fields.push(f);
}
function fields(g,dt){
  const p=g.p;
  let n=0;g.inSand=false;
  for(const f of g.fields){
    f.age+=dt;
    const t=f.age-f.wait;
    if(f.type==='dash'&&(!f.owner||f.owner.hp<=0))continue;
    if(t>f.duration){
      if(f.owner){f.owner.charging=null;f.owner.x=f.x2;f.owner.y=f.y2}
      continue;
    }
    g.fields[n++]=f;
    if(t<0)continue;
    const dx=p.x-f.x,dy=p.y-f.y;
    let hit=false;
    switch(f.type){
      case 'dash':{
        const k=t/f.duration;
        f.owner.x=f.x+(f.x2-f.x)*k;f.owner.y=f.y+(f.y2-f.y)*k;
        hit=distance(p,f.owner)<f.r+.33;
        break;
      }
      case 'line':hit=abs(dx*sin(f.a)-dy*cos(f.a))<=f.r+.17;break;
      case 'ring':f.r=1+t*f.pace;hit=abs(hypot(dx,dy)-f.r)<.46;break;
      case 'sand':{
        f.x+=dt*cos(t+f.angle)*1.2;f.y+=dt*sin(t+f.angle)*1.2;
        if(hypot(dx,dy)<f.r&&!p.dash&&p.inv<=0){
          g.inSand=true;p.x-=dx*dt*.68;p.y-=dy*dt*.68;
        }
        break;
      }
      case 'ice':if(hypot(dx,dy)<f.r){hit=true;if(!p.inv)g.frosted=.92}break;
      default:hit=hypot(dx,dy)<f.r;
    }
    if(hit)g.hurt(f.damage);
  }
  g.fields.length=n;
}
function fissure(g){
  if(g.depth>=2&&g.t>=g.nextHunter){
    g.nextHunter=g.t+13.5;
    const a=g.t*1.138,p=g.p;
    for(let k=-1;k<=1;k++){
      if(g.enemies.length>=258)break;
      const b=a+k*.32,ux=cos(b),uy=sin(b);
      const e=g.addEnemy('bat',p.x+ux*11,p.y+uy*11);
      e.hunter=true;e.hp=e.maxHp=Math.round(e.hp*4.8);e.r=.59;e.damage+=9;
      lunge(g,e,b+PI,11,.96,19+g.depth,.64);
    }
  }
  if(g.depth>=3&&g.t>=g.nextRain){
    g.nextRain=g.t+8.6;
    const p=g.p,dir=g.t*1.2;
    for(let k=0;k<8;k++){
      const a=dir+k*PI/4,r=k%2?5.6:3.23;
      g.warn('danger',p.x+cos(a)*r,p.y+sin(a)*r,1.94,1.21+(k%2)*.4,22+g.depth);
    }
  }
}
function eliteVolley(g,e,d){
  const a=e.angle,p=g.p;
  e.cd=3.45-.24*g.difficulty;
  if(e.form===0)lunge(g,e,a,d,.96,23,1.53);
  if(e.form===1){
    for(let s of [-1,1])stripe(g,p,a+.7*s,.73,1.28+.08*s,19);
  }
  if(e.form===2)ripple(g,e,.51,4.37,18);
  if(e.form===3){
    for(let i=0;i<14&&g.enemies.length<258;i++){
      const b=a+i*TAU/14;
      g.addEnemy('bat',p.x+cos(b)*10,p.y+sin(b)*8).speed*=1.16;
    }
  }
}
function localWave(g){
  if(g.rush||g.t<g.nextNative||g.boss)return;
  g.nextNative=g.t+Math.max(7.6,13.3-g.wave*.65-g.depth*.43);
  const a=g.lastMove+(g.rand()-.5)*1.62;
  const n=g.wave>=4?4:g.wave>1?3:2;
  for(let i=0;i<n&&g.enemies.length<257;i++){
    const b=a+(i-(n-1)/2)*.56;
    g.addEnemy('native',g.p.x+cos(b)*10.82,g.p.y+sin(b)*8.75);
  }
  if(!g.seenNative){g.seenNative=true;g.event('native',g.p,{name:C.NATIVES[g.stage][0]})}
}
function nativeStep(g,e,v,dx,dy,d){
  const z=g.stage;
  const strafe=[0,1,2,5,7].includes(z)&&d<9;
  if(!strafe)return false;
  const k=z===1?.27:Math.min(1,Math.max(-.26,(d-6)*.53));
  const side=(e.id%2?1:-1)*(z===1?.94:.49);
  e.x+=(dx*k-dy*side)*v;e.y+=(dy*k+dx*side)*v;
  return true;
}
function nativeVolley(g,e,d){
  const p=g.p,a=e.angle;
  e.cd=4.35-.44*g.difficulty;
  switch(g.stage){
    case 0:for(const s of [-1,1])g.bullet(e,a+s*.085,4.8,.2,12);break;
    case 1:lunge(g,e,a,d,1.02,17,1.05);break;
    case 2:stripe(g,p,a,.61,1.69,14);break;
    case 3:pool(g,'ice',p.x,p.y,1.98,1.41,1.5,12);break;
    case 4:pool(g,'sand',p.x,p.y,2.21,.76,3.6,0);break;
    case 5:ripple(g,e,.52,3.75,11);break;
    case 6:e.speed=Math.min(8,e.speed*1.45);break;
    case 7:for(let i=0;i<7;i++)g.bullet(e,a+TAU*i/7,3.38,.18,13);break;
  }
}
function tick(g,dt){
  g.haste=Math.max(0,g.haste-dt);g.frosted=Math.max(0,g.frosted-dt);
  localWave(g);
  effects(g);
  if(!g.endless&&!g.duel&&!g.relay){g.source='field';objective(g,dt)}
  if(g.depth>=2)fissure(g);
  fields(g,dt);
}
function bossStep(g,e,dt,d,dx,dy,v){
  if(e.charging)return true;
  if((e.zoneId??g.stage)!==2||d>11||!v)return false;
  const side=sin(g.t*.8)>0?1:-1,delta=Math.max(-.62,Math.min(.62,(d-7)*.45));
  e.x+=v*(dx*delta-dy*side);e.y+=v*(dy*delta+dx*side);return true;
}
function volley(g,e,d){
  const p=g.p,s=e.zoneId??g.stage,a=e.angle,hard=g.difficulty,cycle=e.cycle++;
  const phase=e.hp<e.maxHp*.5;
  if(phase&&!e.rage){e.rage=true;note(g,C.ZONES[s].boss+' · 狂暴','#ff8d8d')}
  const z=s===7?(cycle*3+1)%7:s;
  const damage=16+hard*5+(g.endless?Math.min(10,g.round):0)+g.depth*2;
  e.cd=Math.max(1.42,(phase?2.35:3.35)-hard*.34-(g.endless?.055*Math.min(g.round,10):0));
  const fan=(n,step,v,dir=a)=>{for(let i=-n;i<=n;i++)g.bullet(e,dir+i*step,v,.214,damage)};
  const circle=(n,angle=a,speed=4.25)=>{for(let i=0;i<n;i++)g.bullet(e,angle+i*TAU/n,speed,.218,damage)};
  switch(z){
    case 0:
      g.warn('danger',p.x,p.y,2.32,1.24,damage+5);
      for(let i=0;i<6;i++){
        const b=a+i*TAU/6+cycle*.5;
        g.warn('danger',p.x+cos(b)*5,p.y+sin(b)*5,1.96,1.54,damage+5);
      }
      if(cycle%2)fan(4,.2,5.1);else circle(15+hard*4,a+cycle*.25);
      break;
    case 1:{
      const b=(cycle%2?.76:-.76)+a;
      e.x=p.x-8*cos(b);e.y=p.y-8*sin(b);
      lunge(g,e,b,8,.98,damage+6,1.85);
      for(let i=-2;i<=2;i++){
        g.warn('danger',p.x-i*2.25*sin(b),p.y+i*2.25*cos(b),1.52,1.57+abs(i)*.13,damage+1);
      }
      if(phase)circle(10,b,3.8);
      break;
    }
    case 2:{
      if(cycle%2===0){fan(6,.19,5.7);fan(4,.26,3.6)}
      else for(let i=-1;i<=1;i++){
        const angle=cycle*.77;
        stripe(g,{x:p.x-i*4.9*sin(angle),y:p.y+i*4.9*cos(angle)},angle,.97,1.32+i*.15,damage+2);
      }
      break;
    }
    case 3:
      for(let i=-1;i<=1;i++)pool(g,'ice',p.x+cos(a)*i*4.2,p.y+sin(a)*i*4.2,2.6,1.28+abs(i)*.2,3.4,damage-3);
      circle(12+4*hard,a+cycle*.31,3.66);
      break;
    case 4:
      lunge(g,e,a,d,1.16,damage+10,2.35);
      for(let i=0;i<4;i++){
        const f=(i+1)*.22;
        g.warn('danger',e.x+cos(a)*(d+4)*f,e.y+sin(a)*(d+4)*f,2,1.6+i*.1,damage);
      }
      if(phase)fan(3,.24,4.7);
      break;
    case 5:
      ripple(g,e,.65,5.65,damage+2);
      if(phase||cycle%2)ripple(g,e,1.78,5.65,damage+2);
      fan(3,.38,4.16);
      break;
    case 6:
      for(let i=0;i<4;i++){
        const b=cycle*.9+i*TAU/3;
        pool(g,'lava',p.x+(i?cos(b)*4.6:0),p.y+(i?sin(b)*4.6:0),2.25,1.1+i*.28,4.23,damage);
      }
      if(cycle%2||phase)circle(12,a,4.15);
      break;
  }
  if(s===7&&phase)stripe(g,p,a+PI/2,1.25,1.63,damage+2);
  if(g.endless&&!g.rush&&g.round>=3&&cycle%2===0)circle(10+hard*3,a+.47,3.45);
}
function resetTerrain(g){
  if(g.res)(globalThis.Arts||require('./arts.js')).reset(g);
  if(g.band)(globalThis.Concert||require('./concert.js')).travel(g);
  g.object=null;g.fields.length=0;g.cold=g.haste=g.frosted=0;g.inSand=false;g.air=100;
  for(const e of g.enemies)e.charging=null;
  g.nextNative=g.t+8;g.nextHunter=g.t+9;g.nextRain=g.t+15;g.seenNative=false;
}
function createFinal(g){
  const p=g.p,dual=g.depth===5;
  g.boss=g.addEnemy('boss',p.x+(dual?7.9:5.38),p.y-4.65);
  g.boss.cd=1.42;g.boss.zoneId=g.stage;
  if(dual){
    const zoneId=(g.stage+3)%8;
    g.mirror=g.addEnemy('boss',p.x-7.9,p.y+3.42);
    g.mirror.zoneId=zoneId;g.mirror.cd=2.55;g.mirror.secondary=true;
    g.mirror.hp=g.mirror.maxHp=Math.round(g.mirror.hp*.67);
    g.boss.hp=g.boss.maxHp=Math.round(g.boss.hp*.81);
  }
}
function checkBoss(g){
  if(!g.mirror)return;
  if(g.boss.hp<=0){g.boss=g.mirror;g.mirror=null}
  else if(g.mirror.hp<=0)g.mirror=null;
  if(!g.mirror&&g.boss.hp>0)note(g,'已击破一位首领 · 继续进攻','#ffbf7f');
}
function rotate(g){
  g.stage=(g.homeStage+g.round-1)%8;g.zone=C.ZONES[g.stage];
  g.enemies=g.enemies.filter(e=>e.type!=='native');
  resetTerrain(g);
}
function startRush(g,octave=false){
  if(octave&&!g.band)return false;
  if(g.t||g.state!=='play'||g.endless||g.duel||g.relay||g.route||g.trial)return false;
  if(octave)g.octave={used:[],order:[],history:[],open:false,cell:-1,last:-1};
  g.rush=true;g.depth=0;g.stage=0;g.zone=C.ZONES[0];
  g.startTrial();
  g.trial=false;
  g.nextBossAt=g.t+2;
  g.enemies.length=0;g.packIn=1;g.special='support';g.p.inv=3;
  return true;
}
function rushEncounter(g,dt){
  const p=g.p;
  if(!g.boss&&g.t>=g.nextBossAt){
    g.boss=g.addEnemy('boss',p.x+(g.round%2?7.75:-7.75),p.y-3.75);
    g.boss.cd=1.25;
    g.event('wave',p,{wave:6,round:g.round,boss:true,name:g.zone.boss});
  }
  if((g.packIn-=dt)>0)return;
  g.packIn=4.82;
  const count=Math.min(82-g.enemies.length,Math.round((13+g.rushWon)*g.density));
  for(let i=0;i<count;i++){
    const a=TAU*i/count+g.t;
    g.addEnemy(i%7?'bug':'bat',p.x+cos(a)*13,p.y+sin(a)*11);
  }
}
function nextRush(g){
  if(g.octave)globalThis.Forge.ward(g);
  g.rushWon++;
  if(g.rushWon>=8){g.state='win';return}
  if(!alive(g)){g.state='lose';return}
  ++g.round;g.stage=g.rushWon;g.zone=C.ZONES[g.stage];
  g.boss=null;g.enemies=[];g.shots=[];g.warnings=[];g.cranes=[];g.drops=[];g.well=null;
  resetTerrain(g);
  g.p.ult=0;g.p.inv=3;g.p.dashCd=0;g.p.dash=0;g.p.energy=100;
  heal(g,Math.ceil(g.p.maxHp*.28));
  g.nextBossAt=g.t+2.5;g.packIn=.78;if(g.rerolls<9)g.rerolls++;
  if(!(g.rushWon%2))draftRelic(g);else support(g);
  if(g.octave)globalThis.Forge.suggest(g);
}
const api={init,initialCards,stats,prepare,population,onCrit,killed,hurt,onUltimate,level,speed,tick,draftCheck,reroll,take,bossStep,volley,resetTerrain,startRush,rushEncounter,nextRush,createFinal,checkBoss,eliteVolley,rotate,nativeStep,nativeVolley};
globalThis.Missions=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
