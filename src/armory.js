// Persistent duo inventory and run-local triggers. Numerical identifiers only in saves.
(function(){
'use strict';
const T=globalThis.Relay||require('./relay.js');
const {PI,min,max,floor}=Math;
const valid=(n,cap)=>Number.isInteger(n)&&n>=0&&n<cap;
const integer=(x,cap=1e8)=>Number.isFinite(x)?max(0,min(cap,floor(x))):0;
const slots=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const sets=[
 ['掠风','换人追击留下 2 秒旋刃。','#74f6e9'],
 ['焰羽','完美换人的落点燃烧 2 秒。','#ff986b'],
 ['流年','完美换人令敌人缓时 1.2 秒。','#bca0ff'],
 ['凝雪','合击引爆护盾，按护盾值追加冰爆，护盾保留。','#8ed2ff'],
 ['霆光','金环反击追加穿甲雷击并刷新冲刺。','#ffcf68'],
 ['青玉','开大时聚拢强敌附近的小怪，留下减速墨池。','#8effc5'],
 ['心拍','合击回 18 能量并磁吸全场经验。','#ff95db'],
 ['蚀夜','换主攻触发回旋终式时，追加一次星核爆裂。','#c6a2ff']
].map(([name,desc,color],id)=>({id,name,desc,color}));
const items=[
 ['逐风双刃','完美换人打出十字斩，单斩 {n} 威力。',60,15],
 ['丹羽长弓','开大时发射贯穿凤羽，{n} 威力。',158,39],
 ['残月镰','进化合击后补一记月镰，{n} 威力。',190,47],
 ['极光之盾','每次换人获得 {n} 护盾。',9,2],
 ['奔雷双铳','换人射出两道交叉电弧，每道 {n} 威力。',51,12],
 ['青山折扇','追击时放出 6 只折返纸鹤，每只 {n} 威力。',37,9],
 ['霓虹键琴','开大时扩散三圈音浪，每圈 {n} 威力。',68,17],
 ['双环奇点','合击生成引力场，收束时爆发 {n} 威力。',188,47],
 ['疾羽耳坠','完美换人获得 {n} 秒移速加成。',2,.5],
 ['不熄翎','换人追击回复 {n} 生命。',7,2],
 ['逆转沙漏','换人追击窗口延长 {n} 秒。',.8,.2],
 ['霜星链','完美换人冻结周围小怪 {n} 秒。',1.1,.3],
 ['雷芯腕带','完美换人额外回 {n} 能量。',9,3],
 ['同心葫芦','生命低于 60% 时换人回复 {n} 生命。',6,2],
 ['猫耳监听','开大额外充能 {n} 点合击。',8,2],
 ['新月冠','换人追击额外充能 {n} 点合击。',11,3]
].map(([name,text,base,step],id)=>({id,name,text,base,step,suit:id%8,slot:id>>3}));
const power=(id,lv=1)=>+(items[id].base+items[id].step*(max(1,lv)-1)).toFixed(1);
const description=(id,lv)=>items[id].text.replace('{n}',power(id,lv));
const signs=[
 ['抢拍','haste','冲刺或大招的完美换人窗口延长 0.55 秒。'],
 ['折返','swap','完美换人缩短冲刺冷却 1.3 秒。'],
 ['疾奏','chain','换人额外充能 5 点合击。'],
 ['起调','star','开局额外获得 45 点合击。'],
 ['拾光','gem','换人时磁吸全场经验，持续 1.6 秒。'],
 ['谢幕','eclipse','换人追击令敌人缓时 1.4 秒。'],
 ['护航','heal','完美换人获得 7 点护盾。'],
 ['压轴','fury','回旋终式伤害提高 55%。'],
 ['破绽','power','金环反击追加一束穿甲光炮。'],
 ['并刃','blade','换人追击伤害提高 24%。'],
 ['续曲','radio','换人追击刷新冲刺。'],
 ['共振','moon','武器融合每发动一次，额外充能 1.6 点合击。'],
 ['暖场','bao','进化合击回复 5 点生命。'],
 ['拍档','twin','每次换人后 3 秒内，后台本命武器伤害翻倍。'],
 ['连环','well','回旋终式窗口从 16 秒延长到 26 秒。'],
 ['临界','armor','生命不足一半时换人获得 1.5 秒无敌。']
].map(([name,icon,desc],id)=>({id,name,desc,icon}));
const starter=[0,3,8,11];
// Alternatives replace the last impact. A team can unlock the three in any order.
const ends=[
  ['连星','聚怪','三处落点连线，向中心吸附并引爆。','#ffdd86'],
  ['贯星','首领','三枚穿甲光矛先后追击强敌，目标倒下后改锁。','#ff9d6e'],
  ['霜环','救场','跟随自身扩散两轮冰环，清弹冻敌，获得 18 护盾。','#81e9ff'],
  ['花火','清场','锁定至多 6 个不同目标，依次绽开溅射星火。','#f0a5ff']
].map(([name,role,desc,color],id)=>({id,name,role,desc,color}));
const validEnd=(mask,n)=>valid(n,4)&&(!n||mask&(1<<(n-1)))?n:0;
function endTier(w,k){
  const mask=w.unlocks[k],n=(mask&1)+((mask>>1)&1)+(mask>>2);
  const progress=w.pages.slice(k*9,k*9+9).filter(z=>z===3).length;
  return {n,cost:[25,45,75,0][n],need:[1,4,9,9][n],progress};
}
function unlockEnd(w,k,id){
  if(!valid(k,T.pairs.length)||!valid(id,4)||!id||validEnd(w.unlocks[k],id))return false;
  const {cost,progress,need}=endTier(w,k);
  if(!cost||w.ore<cost||progress<need)return false;
  w.ore-=cost;w.unlocks[k]|=1<<(id-1);
  return true;
}
function load(raw,gear){
  const wear=[0,8].map((fallback,i)=>{
    const k=raw?.wear?.[i];
    return valid(k,16)&&items[k].slot===i&&gear[k]?k:fallback;
  });
  const chosen=Array.isArray(raw?.signs)?raw.signs.slice(0,16).filter(i=>valid(i,16)):[];
  return {wear,signs:[...new Set([...chosen,4,9])].slice(0,2)};
}
function book(raw){
  const gear=slots(16,i=>max(starter.includes(i)?1:0,integer(raw?.gear?.[i],3)));
  const unlocks=T.pairs.map((_,i)=>integer(raw?.unlocks?.[i],7));
  return {ore:raw?.ore===undefined?8:integer(raw.ore),gear,unlocks,
    ends:unlocks.map((m,i)=>validEnd(m,raw?.ends?.[i])),
    kits:T.pairs.map((_,i)=>load(raw?.kits?.[i],gear)),
    routes:T.pairs.map((_,i)=>{
      const v=raw?.routes?.[i];return Array.isArray(v)&&v.length===2&&valid(v[0],6)&&valid(v[1],6)?[v[0],v[1]]:null;
    }),
    pages:slots(252,i=>integer(raw?.pages?.[i],3)),
    octave:T.pairs.map((_,i)=>integer(raw?.octave?.[i],8)),
    journeys:T.pairs.map((_,i)=>integer(raw?.journeys?.[i])),
    marathon:T.pairs.map((_,i)=>integer(raw?.marathon?.[i],8))};
}
// Each pair is stored in increasing hero ID order regardless of the opening pilot.
const preferred=(d,h,mate)=>{
  const route=d.forge?.routes?.[T.index(h,mate)];
  return route?route[Number(h>mate)]:d.band.routes[h];
};
const price=lv=>[8,6,12,0][lv];
function craft(book,id){
  if(!valid(id,16))return false;
  const cost=price(book.gear[id]);
  if(!cost||book.ore<cost)return false;
  book.gear[id]++;book.ore-=cost;return true;
}
const count=(b,bits=1)=>b.pages.filter(v=>v>=bits).length;
const crowns=b=>T.pairs.filter((_,i)=>b.pages.slice(i*9,i*9+9).every(n=>n===3)).length;
function config(d,key){
  const w=d.forge||book(),kit=load(w.kits[key],w.gear);
  return {...kit,end:validEnd(w.unlocks[key],w.ends[key]),unlocked:w.unlocks[key],levels:kit.wear.map(id=>w.gear[id]),known:w.pages.slice(9*key,9*key+9),victor:w.octave[key]===8};
}
function start(g,conf){
  const c=g.band;
  const data=conf||{wear:[],levels:[],signs:[]};
  c.forge={end:0,unlocked:0,...data,active:!!conf,suit:conf&&conf.wear[1]===8+conf.wear[0]?conf.wear[0]:-1,
    casts:0,answers:0,procs:[0,0,0],chart:slots(9,()=>0),hits:[0,0],
    last:null,lastAt:-100,changes:0,plan:null,paidOre:0,paidDrops:0};
  if(has(c,3))charge(c,45);
}
const has=(c,id)=>!!c?.forge?.signs.includes(id);
const val=(f,i)=>power(f.wear[i],f.levels[i]);
const windowSec=c=>has(c,0)?1.9:1.35;
const follow=c=>2.4+(c.forge?.wear[1]===10?val(c.forge,1):0);
const duration=c=>has(c,14)?26:16;
const charge=(c,v)=>c.link=min(100,c.link+v);
const energy=(g,v)=>g.p.energy=min(100,g.p.energy+v);
const shield=(g,v)=>g.shield=min(75,g.shield+v);
const heal=(g,v)=>{if(g.p.hp>0)g.p.hp=min(g.p.maxHp,g.p.hp+v)};
function factor(g,reserveGun){
  const c=g.band;
  if(g.source==='coda'&&has(c,9))return 1.24;
  if(g.source==='reply'&&has(c,7))return 1.55;
  if(g.source===reserveGun&&g.t<c.flash+3&&has(c,13))return 2;
  return 1;
}
let kit;
function setup(tools){kit=tools}
// Never spend energy, tag, cast, or recursively process another proc in this hook.
function trigger(g,event){
  const c=g.band,f=c?.forge;
  if(!f?.active||g.drill||g.relay)return;
  const {delay,ray,flare,snare,slice,chill,area,offset,snap}=kit;
  const old=g.source,p=g.p,o=snap(p),e=g.nearest(p,24,-1,true);
  const a=e?Math.atan2(e.y-p.y,e.x-p.x):p.angle,q=e?snap(e):offset(o,a,4);
  const perfect=event==='tag'&&c.sharp,ability=event==='evolve'||event==='joint';
  const ult=event==='ult',follow=event==='coda',sc=.48+.044*min(40,g.p.level);
  const [w,s]=f.wear,main=val(f,0),trinket=val(f,1),color=sets[w].color;
  const on=id=>has(c,id),hit=(x,r,n,tint=color)=>slice(g,x,r,n*sc,tint);
  const shoot=(x,d,n,wd=1,ignore=false)=>ray(g,x,d,wd,sc*n,color,23,ignore);
  const skill=(slot,apply)=>{f.procs[slot]++;apply()};
  g.source='regalia';
  if(event==='tag'){
    if(on(2))charge(c,5);
    if(on(4))g.pull=max(g.pull,1.6);
    if(perfect&&on(1))p.dashCd=max(0,p.dashCd-1.3);
    if(perfect&&on(6))shield(g,7);
    if(on(15)&&p.hp<p.maxHp*.5)p.inv=max(1.5,p.inv);
  }
  if(event==='parry'&&on(8))shoot(o,a,176,1.7,true);
  if(follow&&on(5))g.eclipse=max(g.eclipse,1.4);
  if(follow&&on(10))p.dashCd=0;
  if(event==='evolve'&&on(12))heal(g,5);
  if([perfect,ult,event==='evolve',event==='tag',event==='tag',follow,ult,ability][w])skill(0,()=>{
    switch(w){
      case 0:for(const j of [-1,1]){const d=a+j*PI/4;shoot(offset(q,d,-7),d,main,1.14)}break;
      case 1:flare(g,o,'phoenix',4,color,.76,{angle:a});shoot(o,a,main,2.25);break;
      case 2:delay(g,.66,()=>{flare(g,q,'blade',7,color);hit(q,7,main)});break;
      case 3:shield(g,main);break;
      case 4:for(const j of [-1,1]){const u=offset(o,a+PI/2,2.3*j);shoot(u,Math.atan2(q.y-u.y,q.x-u.x),main,.7)}break;
      case 5:g.fold(o,a,6,main*sc,4,true,true);break;
      case 6:for(let i=0;i<3;i++)delay(g,i*.32,()=>{const r=5+i*3;flare(g,o,'speaker',r,color);hit(o,r,main)});break;
      case 7:area(g,q,'gravity',8,1.28,.15,main*sc);break;
    }
  });
  if([perfect,follow,ability,perfect,perfect,event==='tag'&&p.hp<p.maxHp*.6,ult,follow][s-8])skill(1,()=>{
    switch(s){
      case 8:g.haste=max(g.haste,trinket);break;
      case 9:case 13:heal(g,trinket);break;
      case 10:break; // Applied by follow() when the tag deadline is set.
      case 11:chill(g,o,8,trinket);flare(g,o,'ice',7,sets[3].color);break;
      case 12:energy(g,trinket);break;
      case 14:case 15:charge(c,trinket);break;
    }
  });
  if([follow,perfect,perfect,ability,event==='parry',ult,ability,event==='reply'][f.suit])skill(2,()=>{
    switch(f.suit){
      case 0:area(g,o,'shade',4.7,2,.4,28*sc);break;
      case 1:area(g,o,'fire',5.1,2,.39,29*sc);break;
      case 2:g.eclipse=max(g.eclipse,1.2);break;
      case 3:slice(g,o,8,(60+g.shield*2.5)*sc,color,1.1);break;
      case 4:p.dashCd=0;shoot(o,a,265,1.8,true);break;
      case 5:snare(g,q,10,5);area(g,q,'ink',6,2.4,.45,39*sc);break;
      case 6:energy(g,18);g.pull=max(g.pull,2);break;
      case 7:delay(g,.8,()=>{flare(g,q,'bloom',9,color);hit(q,9,365)});break;
    }
  });
  g.source=old;
  globalThis.Sky.trigger(g,event);
}
// Summaries are detached and bounded. Never retain scene objects or trust imported names.
function detail(s){
  if(!s||!Array.isArray(s.chart)||s.chart.length!==9)return null;
  const duo=Array.isArray(s.wear)&&s.wear.length===2&&s.wear.every((n,i)=>valid(n,16)&&items[n].slot===i);
  const arr=(k,n,cap)=>slots(n,i=>integer(s[k]?.[i],cap));
  const read=v=>v&&valid(v.front,24)&&valid(v.back,24)&&floor(v.front/3)!==floor(v.back/3)?
    {front:v.front,back:v.back,a:valid(v.a,2)?v.a:-1,b:valid(v.b,2)?v.b:-1}:null;
  const octave=Array.isArray(s.octave)?s.octave.slice(0,8).filter(n=>valid(n,9)):null;
  const history=octave?.map((cell,i)=>{
    const v=s.history?.[i],p=read(v);
    if(!p||p.a<0||p.b<0||min(p.front,p.back)%3*3+max(p.front,p.back)%3!==cell)return null;
    return {...p,style:valid(v.style,3)?v.style:0,end:valid(v.end,5)?v.end:valid(s.end,5)?s.end:0};
  })||null;
  return {octave,history,end:valid(s.end,5)?s.end:0,wear:duo?[...s.wear]:[],levels:duo?arr('levels',2,3):[],signs:duo?load(s,slots(16,()=>1)).signs:[],
    chart:arr('chart',9,3),casts:integer(s.casts),answers:integer(s.answers),hits:arr('hits',2),
    procs:arr('procs',3),changes:integer(s.changes),
    last:read(s.last)};
}
const snap=g=>g.band?detail({...g.band.forge,octave:g.octave?.used,history:g.octave?.history}):null;
function reward(d,g,result,win,inf){
  const c=g.band,f=c.forge,w=d.forge,k=c.key;
  if(g.trial||g.relay||!f?.active)return;
  const r=result.forge={ore:0,drops:[],fresh:0,both:0,stamps:0,crown:false};
  const before=w.pages.slice(k*9,k*9+9).every(v=>v===3);
  for(let i=0;i<9;i++){
    const index=k*9+i,v=w.pages[index],v2=v|f.chart[i];
    if(v===v2)continue;
    w.pages[index]=v2;
    if(!v)r.fresh++;
    if(v2===3)r.both++;
    r.stamps+=(!v&&v2===3)?2:1;
  }
  r.crown=!before&&w.pages.slice(k*9,k*9+9).every(v=>v===3);
  const swapped=c.swaps>0;
  if(g.route&&win&&swapped)w.journeys[k]++;
  if(g.rush&&!g.tower&&swapped)w.marathon[k]=max(w.marathon[k],g.rushWon);
  if(g.octave){
    r.octave=g.octave.used.length;r.firstEight=r.octave===8&&w.octave[k]<8;
    w.octave[k]=max(w.octave[k],r.octave);
  }
  const clears=g.rush?floor(g.rushWon/2):g.route?g.route.won:inf?1+floor((g.round-1)/2):win?1:0;
  // Story and endless use the same running receipt. Collecting a new direction
  // is worth something even when the party has to retreat.
  const ore=clears*4+min(3,floor(c.perfect/5))+min(3,f.answers);
  r.ore=max(0,ore-f.paidOre)+r.stamps*2+(r.crown?15:0)+(r.octave||0)+(r.firstEight?16:0);
  f.paidOre=ore;
  for(let i=f.paidDrops;i<clears;i++){
    const missing=items.filter(x=>!w.gear[x.id]);
    if(!missing.length){r.ore+=3;continue}
    const id=missing[(k*7+g.stage+3*i+c.combo)%missing.length].id;
    w.gear[id]=1;r.drops.push(id);
  }
  f.paidDrops=clears;w.ore=min(1e8,w.ore+r.ore);
  return r;
}
const api={sets,items,signs,ends,validEnd,endTier,unlockEnd,description,power,book,load,preferred,count,crowns,price,craft,config,start,setup,has,windowSec,follow,duration,trigger,factor,detail,snap,reward};
globalThis.Armory=api;
if(typeof module!=='undefined')module.exports=api;
})();
