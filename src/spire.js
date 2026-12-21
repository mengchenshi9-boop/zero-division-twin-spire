/* The twin spire. The camp is the only save boundary. No Sim instances,
 * callbacks, combat entities or mutable RNG objects are serialised. */
(function(){
'use strict';
const C=globalThis.Campaign||require('./campaign.js'),M=globalThis.Missions||require('./missions.js');
const Duo=globalThis.Concert||require('./concert.js'),T=globalThis.Relay||require('./relay.js');
const Arm=globalThis.Armory||require('./armory.js'),F=globalThis.Forge||require('./forge.js');
const Sky=globalThis.Sky||require('./sky.js'),P=globalThis.Pledge||require('./pledge.js');
const {min,max,round,floor,PI,sin,cos,atan2,hypot}=Math,U=PI*2;
const top=30,gate=12;
const laws=['无额外规则','逐雷 · 三段落雷追踪脚步','倒刺 · 普通换人会在落点生成延时爆破','双生 · 所有守门层都出现双王','伤痕 · 治疗减半，护盾不变','交棒 · 7 秒内不换人，双星锁链引爆'];
const hues=['#ff9869','#84f4fa','#e2a5ff','#a1efae'];
const families=[
  ['追锋','完美换人追加破甲十字斩','首领和精英受到的伤害 +32%'],
  ['守望','进层时回复 8 生命，获得 12 护盾','有盾时伤害 +30%，每 4 秒补 5 护盾'],
  ['星蚀','每次回旋终式聚怪并清弹','回旋终式威力 +65%，合击回 30 槽'],
  ['连奏','换人冷却缩短 22%','完美换人必定充满合击']
].map(([name,small,large],id)=>({name,small,large,id,color:hues[id]}));
const boons=[
 ['裁决之矢',0,'换人向强敌射出 2 枚穿甲箭','moon'],
 ['踏火',0,'冲刺点燃出发点，持续 2 秒','slash'],
 ['争先',0,'每层前 6 秒伤害 +16%','power'],
 ['重击',0,'精英与首领伤害 +18%','fury'],
 ['重逢',0,'合击后换人追加 1 道交叉斩','blade'],
 ['终幕',0,'对生命低于 35% 的敌人伤害 +25%','twin'],
 ['冰甲',1,'进层和开大获得 12 护盾','armor'],
 ['守心',1,'每层首次换人恢复 9 生命','heal'],
 ['静滞',1,'冲刺后冰封周身，范围每级 +2 米','nova'],
 ['分担',1,'受到的伤害降低 10%','armor'],
 ['冰棱',1,'护盾受击时回敬一圈冰刺','blade'],
 ['霜墙',1,'每次进化合击清弹，护盾 +7','rail'],
 ['星坠',2,'合击在强敌脚下降下 1 颗陨星','star'],
 ['双面月',2,'回旋终式伤害 +30%','moon'],
 ['入梦',2,'换人时触发 0.8 秒月蚀','well'],
 ['万有引力',2,'每 6 秒留下一个收束爆炸的黑洞','well'],
 ['延时引信',2,'换人延时引爆锁定的落点','missile'],
 ['极昼',2,'大招期间全伤害 +24%','fury'],
 ['起舞',3,'每秒额外获得 2.5 合击','radio'],
 ['鼓点',3,'合击后获得 15 大招能量','chain'],
 ['轻盈',3,'冲刺冷却缩短 14%','haste'],
 ['前后场',3,'换人后 4 秒内伤害 +19%','swap'],
 ['回旋曲',3,'终式弹出一道清弹音波','bao'],
 ['加速拍',3,'攻速 +10%，移动速度 +5%','speed']
].map(([name,family,desc,icon],id)=>({name,family,desc,icon,id}));
const relics=[
 ['不死鸟之羽',1,'本次攀登获得一次复活，恢复 60% 生命并清空弹幕。'],
 ['黄昏怀表',3,'每次完美换人重置冲刺，并回复 25 大招能量。'],
 ['极地之翼',1,'合击会将当前护盾翻倍，最少补 15，最高 75。'],
 ['幻蝶',2,'每次换人留下两束延时交错的幻影刃。'],
 ['长青圣杯',1,'每击破 30 个敌人恢复 7 生命，并吸回附近掉落。'],
 ['红莲双剑',0,'交替主攻时，回旋终式附加一对追踪斩击。'],
 ['黑日',2,'月蚀期间伤害 +42%，进化合击触发 2 秒月蚀。'],
 ['命运方骰',3,'立即增加 4 次重抽，每重抽一次恢复 8 生命。'],
 ['逆风罗盘',0,'走险路时伤害 +35%，抵达营地时额外获得 100 分。'],
 ['星海手记',2,'除本身的星蚀层数外，四个流派各额外 +1 层。'],
 ['天外来鹤',3,'每次冲刺放出三道破甲羽刃并补 18 合击。'],
 ['共命锁',1,'每层首次致命伤改为保留 1 生命，获得 3 秒无敌。'],
 ['神乐铃',3,'每次金环反击或完美换人额外引发大范围震荡。'],
 ['异色螺旋',0,'装备融合攻击与羁绊进化攻击威力翻倍，换人获得 5 护盾。'],
 ['鸦色镜',2,'回旋终式在 0.8 秒后复刻一道大范围镜月爆破。'],
 ['天顶王冠',0,'每获得一颗挑战星伤害 +2%，上限 +50%。']
].map(([name,family,desc],id)=>({name,family,desc,id}));
const room=[
 ['歼灭潮','击破潮涌敌群','换人至少 2 次'],
 ['悬赏猎场','追猎紫色精英','完成一次回旋终式'],
 ['流星雨','在陨石和弹幕间存活','完成一次完美换人'],
 ['双星回路','两位战姬各放一次合击','完成一次完美换人'],
 ['空岛巡礼','走进 4 个金色光圈','冲刺至少 2 次'],
 ['守门人','击破守门首领','完成一次金环反击'],
 ['镜界双王','击破两位首领','完成一次金环反击'],
 ['天外王座','击破双王的两波镜像','击破四位首领']
].map(([name,hint,star],id)=>({name,hint,star,id}));
const n=(v,cap=1e7)=>Number.isFinite(v)?min(cap,max(0,floor(v))):0;
const arr=(v,len,cap)=>Array.from({length:len},(_,i)=>n(v?.[i],cap));
const bool=v=>v===true||v===1;
function level(t,f=t.won+1){
  const boss=f%5===0||f>top,cell=(f-1)%5,step=floor((f-1)/5);
  const rand=T.random((t.seed+81*step)>>>0),order=[0,1,2,3,4];
  for(let i=4;i>0;i--){const j=floor(rand()*(i+1));[order[j],order[i]]=[order[i],order[j]]}
  const id=f>top?7:boss?t.scale>=3||f>=20&&f%10===0?6:5:f===1?0:f<=5?[0,3,1,2][cell]:order[cell];
  const stage=(floor(rand()*8)+step+(t.risk?2:0))%8;
  const target=[79+floor(f*2.5),4+floor(f/10),14+floor(f/8),2,4,1,2,4][id];
  const cap=[42,45,target,42,45,80,104,148][id];
  return {...room[id],f,boss,stage,cap,target};
}
function count(t){
  const a=Array(4).fill(t.relics[9]?1:0);
  for(const b of boons)a[b.family]+=t.boons[b.id];
  for(const r of relics)if(t.relics[r.id])a[r.family]++;
  return a;
}
function draft(t,kind){
  const choices=kind===1?boons:relics,owned=kind===1?t.boons:t.relics;
  const valid=choices.map(x=>x.id).filter(i=>owned[i]<(kind===1?3:1));
  const rand=T.random((t.seed+913*t.won+73*kind+53*t.roll)>>>0);
  const fresh=valid.filter(i=>!t.offers.includes(i));
  const bag=fresh.length>=3?fresh:valid;
  const ids=[];
  while(ids.length<3&&bag.length)ids.push(bag.splice(floor(rand()*bag.length),1)[0]);
  t.pick=kind;t.offers=ids;
}
function reroll(g){
  const t=g.tower;if(!t||g.state!=='camp'||!t.pick||t.rolls<=0)return false;
  t.rolls--;t.roll++;draft(t,t.pick);if(t.relics[7])P.gain(g,0,t.scale>=4?4:8);return true;
}
function choose(g,i){
  const t=g.tower;if(!t||g.state!=='camp'||!t.pick||!Number.isInteger(i)||!Number.isInteger(t.offers[i]))return false;
  const id=t.offers[i],kind=t.pick;
  if(kind===1)t.boons[id]++;
  else{t.relics[id]=1;if(id===7)t.rolls+=4}
  t.pick=0;t.offers=[];t.family=count(t);
  if(kind===1&&t.won&&!(t.won%5))draft(t,2);
  g.stats();return true;
}
function stats(g){
  const t=g.tower,b=t.boons;
  g.p.dashMax=max(.55,g.p.dashMax*(1-.14*b[20]));
  g.rate+=.1*b[23];g.move*=1+.05*b[23];g.hunt*=1+.18*b[3]+(t.family[0]>=5?.32:0);
}
function factor(g,e){
  const t=g.tower,b=t.boons,v=t.family,r=t.relics;
  let mult=1;
  if(g.t-t.start<=6)mult+=.16*b[2];
  if(e.hp<.35*e.maxHp)mult+=.25*b[5];
  if(g.source==='reply')mult+=.30*b[13]+(v[2]>=5?.65:0);
  if(g.p.ult>0)mult+=.24*b[17];
  if(g.t-g.band.flash<=4)mult+=.19*b[21];
  if(v[1]>=5&&g.shield>0)mult+=.30;
  if(r[6]&&g.eclipse>0)mult+=.42;
  if(r[8]&&t.risk)mult+=.35;
  if(r[13]&&(g.source==='temper'||g.source==='vow'))mult*=2;
  if(r[15])mult+=.02*min(25,t.stars);
  return mult;
}
let kit;
function setup(x){kit=x}
function on(g,event){
  const t=g.tower;
  if(!t||g.state!=='play')return;
  const {slice,snare,flare,area,delay,ray,snap,offset,chill,spots}=kit;
  const c=g.band,b=t.boons,r=t.relics,v=t.family,old=g.source;
  const o=snap(g.p),q=snap(spots(g,1,o,24)[0]||o),a=atan2(q.y-o.y,q.x-o.x);
  const gold='#ffe28e',violet='#dea1ff',blue='#82f2ff',red='#ff8d71';
  const pulse=(p,d,n,hue=gold,z=0)=>slice(g,p,d,n,hue,z);
  const play=(p,id,d,hue=gold)=>flare(g,p,id,d,hue,.56,{angle:a});
  const cut=(p,d,n,hue=red)=>ray(g,offset(p,d,-10),d,1.4,n,hue,20,true);
  const cross=(p,d,n)=>{cut(p,d,n);cut(p,d+PI/2,n)};
  const add=x=>c.link=min(100,c.link+x);
  const field=(p,kind,r,time,n)=>area(g,p,kind,r,time,.35,n,{path:-1,fork:-1});
  g.source='spire';
  switch(event){
    case 'tag':{
      if(b[0])for(const x of [-1,1])cut(q,a+x*.36,145*b[0]);
      if(b[7]&&c.swaps===t.baseSwap+1)P.gain(g,0,9*b[7]);
      if(b[14])g.eclipse=max(g.eclipse,b[14]*.8);
      if(b[16]){play(q,'lock',4.7,violet);delay(g,.65,()=>pulse(q,6,375*b[16],violet))}
      if(v[3]>=2)c.ready=g.t+.78*max(0,c.ready-g.t);
      if(r[3])delay(g,.36,()=>cross(q,a+.61,305));
      if(r[13])P.gain(g,5);
      if(t.scale>=5)t.chainTime=g.t+7;
      if(t.scale>=2&&!c.sharp){g.warn('danger',o.x,o.y,3.64,1.3,27+t.scale*4)}
      if(c.sharp){
        if(v[0]>=2)cross(q,a,234);
        if(v[3]>=5)add(100);
        if(r[1]){g.p.dashCd=0;P.gain(g,0,0,25)}
      }
      if(r[12]&&(c.sharp||g.t===c.breakAt)){play(o,'speaker',12);pulse(o,12,670)}
      if(t.room.id===3){play(o,'seal',5);g.clearBullets(o,7);
        if(t.count===1&&c.byHero[c.active]===t.by[c.active]){add(100);play(o,'wings',4)}
      }
      break;
    }
    case 'coda':if(b[4])cross(q,a+.65,245*b[4]);break;
    case 'ult':if(b[6])P.gain(g,12*b[6]);break;
    case 'evolve':case 'joint':
      if(event==='evolve'){
        if(b[11]){g.clearBullets(o,12);P.gain(g,7*b[11])}
        if(r[6])g.eclipse=max(2,g.eclipse);
      }
      if(b[12]){play(q,'star',6);delay(g,.37,()=>pulse(q,6,510*b[12],violet))}
      if(b[19])P.gain(g,0,0,15*b[19]);
      if(r[2])P.gain(g,max(15,g.shield));
      if(v[2]>=5)add(30);
      break;
    case 'reply':
      if(v[2]>=2){snare(g,q,13,6);g.clearBullets(o,20)}
      if(b[22]){play(o,'speaker',11);g.clearBullets(o,11);pulse(o,11,444*b[22])}
      if(r[5])for(const i of [-1,1])delay(g,1.32+.22*i,()=>cut(spots(g,1,g.p,27)[0]||q,a+i*.6,650));
      if(r[14])delay(g,1.83,()=>{play(q,'moon',9);pulse(q,9,1230,violet,.9)});
      break;
    case 'dash':
      t.dashes++;
      if(b[1])field(g.dashOrigin,'fire',5.3,2,100*b[1]);
      if(b[8]){const radius=4+2*b[8];play(o,'ice',radius,blue);chill(g,o,radius,1.6)}
      if(r[10]){play(q,'wings',4);for(const j of [-1,0,1])cut(q,a+j*.45,200,gold);add(18)}
      break;
    case 'block':if(b[10]){play(o,'ice',7,blue);pulse(o,7,376*b[10],blue,.71)}break;
    case 'gravity':field(q,'gravity',7.5,.96,b[15]*759);break;
  }
  g.source=old;
}
function limitHealing(g){
  const t=g.tower,p=g.p;
  if(t.scale>=4&&p.hp>t.health)p.hp=(p.hp+t.health)*.5;
}
function rescue(g,damage){
  const t=g.tower,r=t.relics,p=g.p;
  if(damage<p.hp)return damage;
  if(r[11]&&!t.lock){
    t.lock=true;p.hp=1;p.inv=3;g.event('mission',p,{text:'共命锁 · 残血无敌 3 秒',color:hues[1]});return 0;
  }
  if(r[0]&&!t.saved){
    t.saved=true;t.health=p.hp=round(p.maxHp*.6);p.inv=3;g.clearBullets(p,99);
    g.event('mission',p,{text:'不死鸟之羽 · 浴火重生',color:hues[0]});return 0;
  }
  return damage;
}
function mark(t,g){
  switch(t.room.id){
    case 0:return g.band.swaps-t.baseSwap>=2;
    case 1:return g.band.forge.answers>t.baseReply;
    case 2:return g.band.perfect>t.baseSharp;
    case 3:return g.band.perfect>t.baseSharp;
    case 4:return t.dashes>=2;
    case 5:case 6:return g.band.guards>t.baseGuard;
    case 7:return t.count>=4;
  }
}
function dropCircle(g){
  const t=g.tower,a=g.rand()*U,p=g.p;
  t.target=kit.offset(p,a,6.7+(t.count%2)*1.7);
  t.marker=0;
}
function spawn(g,kind,a,d){
  const t=g.tower,m=t.room,h=m.f,b=kind==='boss',slow=t.risk?1.17:1;
  const x=g.p.x+d*cos(a),y=g.p.y+.84*d*sin(a),e=g.addEnemy(kind,x,y);
  const base=b?(59500+h*5480)*(m.id===6?.78:m.id===7?.69:1):kind==='elite'?5300+h*375:e.hp*(1.31+h*.108);
  e.hp=e.maxHp=round(base*(1+.25*t.scale)*slow);
  e.damage=round(e.damage*(.82+h*.017)*(t.risk?1.26:1));
  if(!b)e.speed*=1+h*.011;
  return e;
}
function king(g){
  const t=g.tower,m=t.room;
  if(m.id===7&&t.count===2){g.stage=(m.stage+2)%8;g.zone=C.ZONES[g.stage]}
  g.boss=spawn(g,'boss',-1.1,8.7);
  g.boss.zoneId=g.stage;g.boss.cd=1.35;
  if(m.id>=6){
    g.mirror=spawn(g,'boss',2.65,8.5);
    g.mirror.zoneId=(g.boss.zoneId+3)%8;g.mirror.cd=2.17;g.mirror.secondary=true;
  }
  g.band.signal=null;
  if(m.id===7&&t.count)g.event('mission',g.p,{text:'王座开裂 · 第二组镜像降临',color:hues[2]});
}
function enter(g){
  const t=g.tower;if(!t||g.state!=='camp'||t.pick||t.hidden||g.p.hp<=0)return false;
  if(t.won===top&&t.stars<gate)return false;
  const c=g.band,p=g.p,r=t.room=level(t),f=r.f,b=t.boons;
  g.stage=r.stage;g.zone=C.ZONES[g.stage];g.round=min(8,1+floor(f/4));g.rushWon=floor((f-1)/5);
  g.rand=T.random((t.seed+4327*f+(t.risk?167:0))>>>0);
  g.endlessStart=300;g.t=300+round(t.elapsed*60)/60;
  g.phase=g.beat=g.novaEcho=g.chargeSet=g.critSet=g.queuedArc=g.queuedIce=0;
  g.timers={};g.lastMove=PI/2;g.dashAngle=0;g.res.nextEcho=g.t+5;
  g.source='field';g.uid=0;g.dashOrigin={x:0,y:0};g.nextBossAt=1e8;
  Object.assign(p,{x:0,y:0,dash:0,dashCd:0,ult:0,inv:1.34,energy:100,angle:PI/2,xp:0});
  M.resetTerrain(g);
  g.boss=g.mirror=g.well=null;g.eclipse=g.pull=g.ultSeq=g.ultTick=0;
  for(const k of ['enemies','drops','warnings','shots','cranes','drones','pending','choices','assists'])g[k].length=0;
  g.groups.clear();g.cells.length=0;g.special='';
  for(const k in g.cd)g.cd[k]=0;
  c.link=100;c.jointAt=-30;c.forge.impact=c.forge.replyAt=-50;c.lastKill=g.kills;c.nextMix=0;c.forge.last=null;c.forge.nextVow=c.forge.nextAlloy=0;
  const gap=globalThis.Bonds.list[c.key].every;
  c.nextKills=gap?g.kills+gap-g.kills%gap:Infinity;
  for(let i=0;i<2;i++)Object.assign(Duo.pilot(g,i),{next:g.t+.38,charge:0,orbit:null,meter:0,seq:0,walk:0,sync:0,aug:0,lastShot:g.t,burstReady:0,lastFinal:-12});
  for(const item of g.res.links||[])if(typeof item==='object'){item.ready=g.t+.54;item.casts=0}
  Object.assign(t,{count:0,dashes:0,lock:false,exit:null,chainTime:g.t+7,thunder:g.t+3.38,bolts:0,start:g.t,next:0,hazard:g.t+1.25,shieldAt:g.t+4,gravityAt:g.t+.7,
    by:c.byHero.slice(),waveAt:g.t+3.65,waveId:1,baseSwap:c.swaps,baseKill:g.kills,baseElite:g.elites,baseReply:c.forge.answers,baseCombo:c.combo,baseSharp:c.perfect,
    baseGuard:c.guards,target:null,lastCup:g.kills,banked:false,fail:'',family:count(t)});
  const shield=t.family[1]>=2;t.health=g.p.hp;
  P.gain(g,12*b[6]+(shield?12:0),shield?8:0);
  limitHealing(g);g.state='play';g.stats();
  if(r.boss)king(g);
  if(r.id===4)dropCircle(g);
  if(r.id===1)for(let i=0;i<2;i++)spawn(g,'elite',PI*i,9+i*.44);
  encounter(g,0);
  g.event('floor',p,{index:f,name:r.name,risk:t.risk,color:g.zone.color});
  return true;
}
function encounter(g,dt){
  const t=g.tower,r=t.room,b=t.boons,p=g.p,c=g.band;
  c.link=min(100,c.link+dt*(5.8+2.5*b[18]));
  if(g.justDashed)on(g,'dash');
  if(t.family[1]>=5&&g.t>=t.shieldAt){t.shieldAt+=4;P.gain(g,5)}
  if(b[15]&&g.t>=t.gravityAt){t.gravityAt+=6;on(g,'gravity')}
  if(t.relics[4]&&g.kills-t.lastCup>=30){t.lastCup+=30;P.gain(g,0,7);g.pull=1.5}
  if(t.scale>=1&&g.t>=t.thunder){
    t.bolts++;t.thunder=g.t+(t.bolts%3===0?5.03:.36);
    g.warn('danger',p.x,p.y,2.38+t.scale*.14,.92,21+t.scale*4);
  }
  if(t.scale>=5&&g.t>=t.chainTime){
    g.event('mission',p,{text:'锁链爆发 · 换人重置倒计时',color:'#ff987b'});
    g.hurt(62,true);t.chainTime=g.t+7;
    for(let i=0;i<8;i++){
      const a=i*PI/4;g.warn('danger',p.x+cos(a)*4.2,p.y+sin(a)*4.2,2.16,1.06,36);
    }
  }
  if(r.id===4){
    const u=t.target;
    if(u&&hypot(p.x-u.x,p.y-u.y)<2.37){
      kit.flare(g,u,'bloom',4,'#ffe78f',.52);P.gain(g,4,0,9);t.count++;
      if(t.count<r.target)dropCircle(g);else t.target=null;
    }
    if(t.target&&g.t>=t.marker){
      t.marker=g.t+.55;kit.flare(g,t.target,'seal',2.34,'#ffe78f',.82,{index:4});
    }
  }
  if(r.id===1&&t.waveId<3&&g.t>=t.waveAt){
    const size=t.waveId===1?1:r.target-3;t.waveId++;t.waveAt+=3.65;
    for(let i=0;i<size;i++)spawn(g,'elite',g.rand()*U,8.3);
  }
  if(r.id===3&&t.count===1&&g.enemies.length===0&&g.t-c.jointAt>=3)spawn(g,'elite',g.rand()*U,7.8);
  if(g.t>=t.next){
    t.next=g.t+(r.boss?3.15:r.id===0?1.7:2.25);
    const pack=r.id===0?17+floor(r.f/5):r.boss?9:13;
    const size=min(104-g.enemies.length,pack+(t.risk?4:0));
    for(let i=0;i<size;i++){
      const k=i%11===0?'native':i%7===0?'gun':i%6===0?'tank':i%3===0?'bat':'bug';
      spawn(g,k,U*(i+.3*g.rand())/size+g.t,9+g.rand()*4);
    }
  }
  if(g.t>=t.hazard&&(r.id===2||t.risk||r.id===7)){
    t.hazard=g.t+(r.id===2?1.33:2.88);
    const a=g.rand()*PI;
    for(let j=-2;j<=2;j++)g.warn('danger',p.x+cos(a)*j*4,p.y+sin(a)*j*4,2.26,1.16,20+3*t.scale+floor(r.f/3));
  }
}
function advance(g){
  const t=g.tower,r=t.room,c=g.band;
  const dt=g.t-t.start;
  if(r.id===0)t.count=g.kills-t.baseKill;
  if(r.id===1)t.count=g.elites-t.baseElite;
  if(r.id===2)t.count=floor(dt+1e-7);
  if(r.id===3)t.count=c.byHero.filter((v,i)=>v>t.by[i]).length;
  if(r.boss){
    for(const e of [g.boss,g.mirror])if(e&&e.hp<=0&&!e.scored){t.count++;e.scored=true}
    M.checkBoss(g);
    if(r.id===7&&t.count===2&&g.boss?.hp<=0)king(g);
  }
  if(t.count<r.target){
    if(dt>r.cap){g.state='lose';t.fail='挑战超时'}
    return;
  }
  // Score at the instant of completion. Let a queued reply finish, without
  // opening a new attack, hazard or input window after the objective is met.
  const until=c.forge.replyAt+2.08;
  if(until>g.t){
    t.exit={until,dt,star:mark(t,g)};c.signal=null;g.p.inv=3;return;
  }
  finishRoom(g,dt,mark(t,g));
}
function encore(g,dt){
  const t=g.tower,q=t.exit;
  t.health=g.p.hp;
  globalThis.Arts.entities(g,dt);
  if(g.well)g.gravity(dt);
  if(g.cranes.length)g.flyCranes(dt);
  g.projectiles(dt);limitHealing(g);
  if(g.t>=q.until)finishRoom(g,q.dt,q.star);
}
function finishRoom(g,dt,star){
  const t=g.tower,r=t.room,risk=t.risk;
  t.exit=null;t.elapsed=round((g.t-300)*60)/60;g.p.hp=Math.ceil(g.p.hp);
  const points=round((r.boss?500:120)+r.f*9+max(0,34-dt)*4+(star?130:0))*(risk?2:1);
  t.points+=round(points*(1+.22*t.scale))+(risk&&t.relics[8]?100:0);
  if(risk)t.danger++;
  if(r.id===7){t.hidden=true;g.state='win';return}
  t.won++;t.lastStar=star;if(star)t.stars++;
  if(!risk)P.gain(g,0,round(g.p.maxHp*(t.scale>=4?.04:.08)));
  if(t.won%5===0){P.gain(g,0,round(g.p.maxHp*(t.scale>=4?.085:.17)));if(t.danger>=t.paidRisk+3){t.rolls++;t.paidRisk+=3}}
  if(t.won===top&&t.stars<gate){t.banked=true;g.state='win';return}
  g.state='camp';t.pick=0;t.offers=[];
  if(t.won<=top){
    if(t.won%2===0)draft(t,1);
    else if(t.won%5===0)draft(t,2);
  }
}
function retire(g){
  const t=g.tower;
  if(!t||g.state!=='camp'||g.paidFinal)return false;
  g.state=t.won===top?'win':'lose';t.banked=true;return true;
}
// Store the validated, portable subset of character and armory stats. No
// dynamic field names are copied from an imported save.
function normalize(raw,d){
  const s=raw;
  if(!s||s.version!==1||!Number.isInteger(s.won)||s.won<0||s.won>top)return null;
  const report=C.report(s.report),band=report?.band,gear=report?.forge;
  if(!report?.sky?.tower||!s.report?.res||!band||band.style<0||band.forms.some(x=>x<0)||gear?.wear?.length!==2)return null;
  const won=s.won,stars=n(s.stars,won),pick=n(s.pick,2),offers=arr(s.offers,3,23);
  const b=arr(s.boons,24,3),r=arr(s.relics,16,1);
  if(won===top&&stars<gate)return null;
  if(pick&&(!Array.isArray(s.offers)||s.offers.length!==3||new Set(offers).size!==3||
    offers.some(id=>pick===1?b[id]>=3:!relics[id]||r[id])))return null;
  if((pick===1&&won%2)||(pick===2&&(!won||won%5)))return null;
  if(b.reduce((a,x)=>a+x,0)>1+floor(won/2)||r.reduce((a,x)=>a+x,0)>floor(won/5))return null;
  const danger=n(s.danger,won),seed=n(s.seed,4294967295);
  const meta={};
  for(const k of Object.keys(C.STATS))meta[k]=Number.isFinite(s.meta?.[k])?min(500,max(-40,s.meta[k])):0;
  const base=arr(s.base,2,5),proficiency=arr(s.proficiency,110,4),goals=arr(s.goals,2,110),echoes=arr(s.echoes,2,24);
  return {version:1,seed,stars,won,points:n(s.points,1e8),scale:n(s.scale,5),hp:max(1,n(s.hp,9999)),shield:n(s.shield,75),
    danger,paidRisk:n(s.paidRisk,danger),saved:bool(s.saved),risk:bool(s.risk),lastStar:bool(s.lastStar),
    rolls:n(s.rolls,24),roll:n(s.roll,50),pick,offers:pick?offers:[],boons:b,relics:r,
    frames:n(s.frames,60*3600),kills:n(s.kills,65535),elites:n(s.elites,200),chain:n(s.chain,4096),auto:bool(s.auto),
    bookRank:Number.isInteger(s.bookRank)&&s.bookRank>=0?n(s.bookRank,4):-1,wire:Number.isInteger(s.wire)&&s.wire>=0?n(s.wire,3):-1,
    pilotFrames:Array.isArray(s.pilotFrames)?arr(s.pilotFrames,2,60*3600):band.times.map(v=>min(60*3600,v*6)),
    meta,base,goals,echoes,proficiency,sets:arr(s.sets,min(8,Array.isArray(s.sets)?s.sets.length:0),7),revived:bool(s.revived),report};
}
function checkpoint(g){
  const t=g.tower;if(!t||g.state!=='camp'||g.paidFinal)return null;
  return normalize({...t,version:1,frames:round(t.elapsed*60),hp:Math.ceil(g.p.hp),shield:g.shield,kills:g.kills,elites:g.elites,
    bookRank:g.res.bookRank,wire:g.res.wire,pilotFrames:g.band.times.map(x=>round(x*60)),
    goals:[0,1].map(i=>Duo.pilot(g,i).goal+1),echoes:[0,1].map(i=>Duo.pilot(g,i).echo+1),proficiency:arr(g.res.seen,110,4),meta:g.bonus,sets:g.sets,chain:g.band.chain,auto:g.band.auto,revived:g.revived,report:C.summary(g)});
}
function roster(d,cp){
  if(!cp)return {...d,contracts:[],hard:0};
  const {band,forge}=cp.report,k=band.key;
  const copy={...d,vault:{...d.vault,targets:d.vault.targets.slice(),echo:d.vault.echo.slice()},hero:band.team[0],hard:0,contracts:[],signs:cp.report.signs.slice(),band:{...d.band,mate:band.team[1],auto:cp.auto,
    presets:d.band.presets.slice()},forge:Arm.book(d.forge)};
  copy.band.presets[k]=band.style;
  band.team.forEach((h,i)=>{copy.vault.targets[h]=cp.goals[i]-1;copy.vault.echo[h]=cp.echoes[i]-1});
  copy.forge.routes[k]=T.pairs[k].map(h=>cp.base[band.team.indexOf(h)]);
  for(const [j,id] of forge.wear.entries())copy.forge.gear[id]=max(1,forge.levels[j]);
  copy.forge.kits[k]={wear:forge.wear.slice(),signs:forge.signs.slice()};
  return copy;
}
function restore(g,s){
  const t=g.tower,c=g.band,f=c.forge,p=g.p;
  const {band:u,forge:w,sky:y,damage,res}=s.report;
  for(const k of ['won','seed','scale','points','stars','risk','danger','paidRisk','lastStar','rolls','roll','pick','saved'])t[k]=s[k];
  t.boons=s.boons.slice();t.relics=s.relics.slice();t.offers=s.offers.slice();t.elapsed=s.frames/60;t.family=count(t);
  g.t=300+t.elapsed;g.damageLog=JSON.parse(JSON.stringify(damage));
  g.kills=s.kills;g.elites=s.elites;g.casts=s.report.ultimates;g.revived=s.revived;
  p.hp=min(s.hp,p.maxHp);g.shield=s.shield;
  for(const k of ['combo','swaps','guards','perfect','streak','passives','missed','calls','flags'])c[k]=u[k];
  for(const k of ['ults','byHero','codas'])c[k]=u[k].slice();
  c.chain=s.chain;c.times=s.pilotFrames.map(x=>x/60);c.style=u.style;c.auto=s.auto;
  if(s.bookRank>=0)g.res.bookRank=s.bookRank;
  if(s.wire>=0)g.res.wire=s.wire;
  Object.assign(f,{last:w.last?F.recipe(w.last.front,w.last.back,w.last.a,w.last.b):null,end:w.end,chart:w.chart.slice(),answers:w.answers,casts:w.casts,changes:w.changes,hits:w.hits.slice(),
    procs:w.procs.slice(),kin:y.kin,vow:y.vow,odes:y.odes,temps:y.temps,vows:y.vows,crowned:y.crowned,echoes:y.echoes,alloy:y.alloy>=0?Sky.code(f.wear):-1});
  if(u.active)Duo.lead(g,u.active);
  for(let i=0;i<2;i++)Object.assign(Duo.pilot(g,i),{path:c.team[i]*3+(u.forms[i]>>1),fork:u.forms[i]%2,
    casts:u.signatures[i],finals:u.finals[i]});
  g.res.injuries=res.injuries;g.res.duets=res.duets;
  if(res.links.length)g.res.links=res.links.map(id=>({...globalThis.Resonance.pairs[id],ready:g.t+.48,casts:0}));
  if(res?.used)for(const item of res.used){
    g.res.used.push(item);g.res.seen[item]=s.proficiency[item]||1;
  }
}
function start(g,options={}){
  const c=g.band;if(!c||!c.forge?.active||g.tower||g.t||g.endless||g.trial||g.duel||g.relay||g.route||g.state!=='play')return false;
  const cp=options.checkpoint?normalize(options.checkpoint):null;
  if(options.checkpoint&&(!cp||cp.report.band.team.some((h,i)=>h!==c.team[i])))return false;
  const seed=cp?.seed??n(options.seed??floor(Math.random()*4294967296),4294967295);
  g.rand=T.random(seed);
  if(!g.startRush())return false;
  const f=c.forge;
  g.state='camp';g.choices=[];g.special='';g.startSupport=false;g.pending=[];g.assists=[];
  f.end=options.common?0:4;f.canOde=true;f.unlocked=7;f.kin=max(f.kin,2);
  f.vow=options.vow===2?2:options.vow===1?1:f.vow||1;
  f.canBind=true;f.alloy=Sky.code(f.wear);
  const t=g.tower={seed,won:0,scale:n(options.scale,5),points:0,stars:0,danger:0,paidRisk:0,risk:false,
    saved:false,hidden:false,rolls:3,roll:0,pick:0,offers:[],boons:arr(null,24),relics:arr(null,16),elapsed:0,
    base:cp?.base||c.routes.slice(),lastStar:false,start:300};
  if(cp)restore(g,cp);
  else{draft(t,1);t.family=count(t)}
  g.stats();return true;
}
function settle(d,g,quit=false,rng=Math.random){
  const t=g.tower;if(g.paidFinal||g.trial||!t||!g.band)return null;
  g.paidFinal=true;
  const lead=g.band.team[0],k=g.band.key,b=d.sky,won=t.won,win=won>=top;
  const crown=t.hidden&&!b.secret[k];
  const previous=b.best[k],isRecord=t.points>b.record,highest=maxScale(d);
  b.camp=null;b.best[k]=max(previous,won);b.stars[k]=max(b.stars[k],t.stars);
  if(t.hidden)b.secret[k]=1;
  if(win)b.apex[k]=max(b.apex[k],t.scale);
  b.points[k]=max(t.points,b.points[k]);b.record=max(t.points,b.record);b.total+=won;if(won)b.climbs++;
  let seen=0;
  for(const list of ['boons','relics'])t[list].forEach((v,i)=>{
    const shelf=list==='boons'?b.affixes:b.relics;
    if(v&&!shelf[i]&&won){shelf[i]=1;seen++}
  });
  const result={coins:floor((won*13+t.stars*6+t.danger*8+(t.hidden?180:0))*(1+t.scale*.18)),metal:won+t.stars,
    xp:won*8+t.stars*2,gear:[],earned:0,first:false,stars:0,oldRank:C.mastery(d.xp[lead]),
    tower:{won,previous,crown,hidden:t.hidden,seen,isRecord,stars:t.stars,points:t.points,danger:t.danger,unlock:win&&t.scale===highest&&t.scale<5}};
  g.rushWon=floor(won/5);
  const original=g.state;
  if(win)g.state='win';
  result.res=globalThis.Resonance.reward(d,g,result);
  Duo.reward(d,g,result,win,false);Arm.reward(d,g,result,win,false);Sky.reward(d,g,result,win,false);
  g.state=original;
  const sand=floor(won/2)+t.danger+seen+(t.hidden?16:0);
  result.forge.ore+=sand;d.forge.ore=min(1e8,d.forge.ore+sand);
  d.coins+=result.coins;d.metal+=result.metal;d.xp[lead]+=result.xp;
  result.rank=C.mastery(d.xp[lead]);d.kills+=g.kills;d.eliteKills+=g.elites;d.best=max(d.best,g.kills);
  d.runs++;if(win)d.wins++;
  d.record.unshift({h:lead,stage:g.stage,t:floor(g.t-300),k:g.kills,mode:'标准',tower:true,win,quit:!!quit&&!win,round:won,rush:false,route:false,depth:0,summary:C.summary(g)});
  d.record.length=min(12,d.record.length);return result;
}
const maxScale=d=>min(5,max(...d.sky.apex)+(d.sky.best.includes(top)?1:0));
const api={setup,limitHealing,laws,top,gate,room,boons,relics,families,count,level,maxScale,mark,stats,factor,on,rescue,checkpoint,normalize,roster,start,reroll,choose,enter,encounter,advance,encore,retire,settle};
globalThis.Spire=api;if(typeof module!=='undefined')module.exports=api;
})();
