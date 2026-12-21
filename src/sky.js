/* Pair mastery, combined armaments and the compact save section introduced in 7.0. */
(function(){
'use strict';
const Arm=globalThis.Armory||require('./armory.js');
const P=globalThis.Pledge||require('./pledge.js');
const T=globalThis.Relay||require('./relay.js');
const {max,min,floor,PI,atan2}=Math;
const num=(n,cap=1e8)=>Number.isFinite(n)?max(0,min(cap,floor(n))):0;
const arr=(s,n,cap)=>Array.from({length:n},(_,i)=>num(s?.[i],cap));
const pairKeys=f=>T.pairs.map((pair,i)=>f(i));
const steps=[0,6,18,48],tier=x=>x>=48?3:x>=18?2:x>=6?1:0;
const ranks=['初见','同鸣','共誓','知己'];
const finish=(k,n)=>n===4?P.list[k]:Arm.ends[n]||Arm.ends[0];
const ends=k=>[...Arm.ends,P.list[k]];
const validEnd=(f,n,lab=false)=>n===4?(lab||!!f.canOde):Arm.validEnd(lab?7:f.unlocked,n)===n;
const code=wear=>wear[0]*8+wear[1]-8;
const price=8;
const blades=[
  ['风轮','十字风刃切过锁定位置'],['凤箭','三支凤羽向内贯穿'],['夜镰','两面月镰延时夹击'],['冰垣','护盾加成的近身冰爆'],
  ['雷铳','连续追踪三次强敌'],['千羽','五道鹤羽在目标处交错'],['声场','跟随自身扩散三圈音浪'],['坠星','在目标脚下埋下引力炸弹']
];
const cores=[
  ['踏风','获得 2.6 秒加速，清空落点弹幕'],['丹心','点燃落点 1.7 秒，回复 5 生命'],
  ['时隙','触发 1.45 秒月蚀，一次延时回响'],['霜印','冻结 7 米敌人，获得 8 护盾'],
  ['霹雳','闪电穿甲，补充 10 能量'],['青露','恢复 7 生命，额外获得 6 护盾'],
  ['和声','补充 13 合击，冲击波推开身边敌人'],['月晕','周围引力收缩，触发二次月爆']
];
function design(id,levels=[1,1]){
  const a=id>>3,b=id%8,[l,r]=levels;
  return {id,a,b,main:blades[a][1],mod:cores[b][1],name:cores[b][0]+'·'+blades[a][0],
    power:100+12*(max(1,l)-1)+10*(max(1,r)-1),color:Arm.sets[b].color,base:Arm.sets[a].color};
}
function unlock(d,id){
  if(!Number.isInteger(id)||id<0||id>=64||d.sky.plans[id]||d.forge.ore<price||
     !d.forge.gear[id>>3]||!d.forge.gear[8+id%8])return false;
  d.forge.ore-=price;d.sky.plans[id]=1;return true;
}
function book(s,d,legacy=false){
  const xp=legacy?pairKeys(i=>min(48,
    d.band.clears[i]*6+d.band.perfect[i]+min(15,d.band.casts[i])+
    2*d.forge.pages.slice(i*9,i*9+9).filter(n=>n===3).length+d.forge.octave[i]*2)):arr(s?.xp,28);
  const plans=arr(s?.plans,64,1);
  const out={xp,plans,branches:pairKeys(i=>xp[i]>=18?num(s?.branches?.[i],2):0),
    dedicated:pairKeys(i=>xp[i]>=6?num(s?.dedicated?.[i],1):0),
    bound:arr(s?.bound,28,1),seen:arr(s?.seen,28,1),used:arr(s?.used,64,1),
    points:arr(s?.points,28,1e9),best:arr(s?.best,28,30),apex:arr(s?.apex,28,5),stars:arr(s?.stars,28,30),
    relics:arr(s?.relics,16,1),affixes:arr(s?.affixes,24,1),secret:arr(s?.secret,28,1),
    climbs:num(s?.climbs),record:num(s?.record,1e9),total:num(s?.total),camp:null};
  if(s?.camp&&globalThis.Spire)out.camp=globalThis.Spire.normalize(s.camp,d);
  return out;
}
function config(d,key){
  const f=Arm.config(d,key),b=d.sky||book(),kin=tier(b.xp[key]),canOde=kin>=1;
  const id=code(f.wear),canBind=!!b.plans[id];
  return {...f,end:canOde&&b.dedicated[key]?4:f.end,kin,canOde,vow:kin>=2?b.branches[key]:0,
    crowned:!!b.secret[key],echoes:0,canBind,alloy:canBind&&b.bound[key]?id:-1,odes:0,vows:0,temps:0,paidSky:0,nextVow:0};
}
let kit;
function setup(tools){kit=tools}
// Swapping after a joint attack "cocks" the fused weapon. A perfect tag also
// works by itself. Both pieces keep their independent passive and set effects.
function temper(g,event,echo=false){
  const c=g.band,f=c.forge;
  if(!(f.alloy>=0))return false;
  if(echo){
    if(!f.crowned||f.end!==4)return false;
    f.echoes=(f.echoes||0)+1;
  }else{
    if(event!=='tag'||(!c.sharp&&g.t>c.codaEnd)||f.nextAlloy>g.t)return false;
    f.nextAlloy=g.t+2.4;
  }
  f.temps++;
  const {delay,snap,offset,ray,slice,flare,snare,chill,area,spots}=kit;
  const m=design(f.alloy,f.levels),o=snap(g.p),e=spots(g,1,o,24)[0],d=e?atan2(e.y-o.y,e.x-o.x):g.p.angle,
    q=e?snap(e):offset(o,d,3),s=(.55+.043*min(40,g.p.level))*m.power/100;
  const old=g.source;g.source='temper';
  const pulse=(x,r,n,color=m.base,ice=0)=>slice(g,x,r,s*n,color,ice);
  const cut=(x,a,n,w=1.26,color=m.base)=>ray(g,offset(x,a,-9),a,w,n*s,color,18,true);
  const play=(x,id,r)=>flare(g,x,id,r,m.color,.57,{angle:d});
  const after=(x,kind,r,time,n)=>area(g,x,kind,r,time,.33,n*s,{path:-1,fork:-1});
  const p=[3,6].includes(m.a)?o:q;
  g.event('temper',p,{color:m.color,base:m.base,code:m.id,angle:d,echo});
  switch(m.a){
    case 0:cut(q,d,74);cut(q,d+PI/2,74);play(q,'blade',4);break;
    case 1:play(q,'phoenix',4);for(const i of [-1,0,1])cut(q,d+i*.33,52);break;
    case 2:for(const j of [-1,1])delay(g,.26+j*.14,()=>{play(q,'moon',5);pulse(offset(q,d+PI/2,j*2),5,83)});break;
    case 3:play(p,'shield',9);pulse(p,9,106+g.shield*1.42,m.base,1.22);break;
    case 4:for(const i of [0,1,2])delay(g,.05+i*.18,()=>{const x=spots(g,1,g.p,30)[0];if(x){play(x,'lock',2.55);g.hit(x,58*s,m.base,true,true)}});break;
    case 5:play(q,'wings',4.5);for(const i of [-2,-1,0,1,2])cut(q,d+i*.64,32,.83);break;
    case 6:for(const i of [0,1,2])delay(g,.04+i*.24,()=>{play(g.p,'speaker',5+i*2);pulse(g.p,5+i*2,53)});break;
    case 7:after(q,'gravity',7,.86,182);snare(g,q,11,3);break;
  }
  switch(m.b){
    case 0:g.haste=max(g.haste,2.6);g.clearBullets(p,10);play(p,'wings',5);break;
    case 1:after(p,'fire',4.51,1.7,12);P.gain(g,0,5);break;
    case 2:g.eclipse=max(g.eclipse,1.45);delay(g,.77,()=>pulse(p,7,74,m.color));break;
    case 3:chill(g,p,7,1.88);P.gain(g,8);play(p,'ice',7);break;
    case 4:cut(p,d,72,1.86,m.color);P.gain(g,0,0,10);break;
    case 5:P.gain(g,6,7);play(o,'bloom',4.35);break;
    case 6:c.link=min(100,c.link+13);snare(g,o,6,-3);play(o,'speaker',6);break;
    case 7:snare(g,p,9,3);delay(g,.48,()=>{play(p,'moon',6);pulse(p,6,92,m.color)});break;
  }
  g.source=old;return true;
}
const reprise=g=>temper(g,'reprise',true);
function trigger(g,event){
  if(g.tower)globalThis.Spire.on(g,event);
  return temper(g,event);
}
function detail(s){
  if(!s||typeof s!=='object')return null;
  return {vow:num(s.vow,2),kin:num(s.kin,3),alloy:Number.isInteger(s.alloy)&&s.alloy>=0&&s.alloy<64?s.alloy:-1,
    crowned:!!s.crowned,echoes:num(s.echoes),seed:num(s.seed,4294967295),danger:num(s.danger,31),
    odes:num(s.odes),temps:num(s.temps),vows:num(s.vows),won:num(s.won,30),tower:!!s.tower,points:num(s.points,1e9),
    scale:num(s.scale,5),stars:num(s.stars,30),hidden:!!s.hidden,boons:arr(s.boons,24,3),relics:arr(s.relics,16,1)};
}
function snap(g){
  const f=g.band?.forge,t=g.tower;if(!f?.active)return null;
  return detail({...f,...(t?{tower:true,seed:t.seed,danger:t.danger,won:t.won,points:t.points,stars:t.stars,scale:t.scale,hidden:t.hidden,boons:t.boons,relics:t.relics}:{})});
}
function reward(d,g,result,win,inf){
  const c=g.band,k=c.key,f=c.forge,b=d.sky;
  if(!f?.active||g.drill||g.relay||g.trial||g.forgeLab||!b)return;
  const before=tier(b.xp[k]),t=g.tower;
  const battles=t?floor(t.won/2):g.rush?g.rushWon:g.route?g.route.won:inf?g.round:win?1:0;
  const value=c.swaps||t?.won?min(12,c.swaps)+min(8,c.perfect)+min(10,c.combo)+min(10,2*f.answers)+
    battles*3+(win||inf?3:0)+(t?.hidden?8:0):0;
  const xp=max(0,value-f.paidSky);f.paidSky+=xp;
  b.xp[k]=min(1e8,b.xp[k]+xp);
  const first=f.odes>0&&!b.seen[k],alloy=f.temps>0&&!b.used[f.alloy];
  if(first)b.seen[k]=1;
  if(alloy)b.used[f.alloy]=1;
  const sand=(first?6:0)+(alloy?3:0);d.forge.ore=min(1e8,d.forge.ore+sand);
  if(result.forge)result.forge.ore+=sand;
  return result.sky={key:k,xp,total:b.xp[k],before,rank:tier(b.xp[k]),first,alloy,sand};
}
const api={setup,tier,steps,ranks,finish,ends,validEnd,price,design,unlock,code,book,config,trigger,reprise,snap,detail,reward};
globalThis.Sky=api;if(typeof module!=='undefined')module.exports=api;
})();
