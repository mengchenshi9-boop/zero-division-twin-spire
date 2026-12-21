// A cast freezes both pilots' choices. Each attacking path traces three impact
// sites in world space. The partner enchants those exact sites, including on
// delayed strikes. All geometry, names and grade previews use the same recipe.
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js');
const T=globalThis.Relay||require('./relay.js');
const Sky=globalThis.Sky||require('./sky.js');
const Pledge=globalThis.Pledge||require('./pledge.js');
const Arm=globalThis.Armory||require('./armory.js');
const {PI,atan2,hypot,min,max,cos,sin,floor}=Math,TAU=2*PI;
const lines=[
 // Main name / partner ending / main technique + branches / infusion + branches
 ['天轨','冰弦','直线轨炮','三轨并射','锁点冰环','贯穿冰束','双侧束','命中冻结'],
 ['鲸浪','潮返','鲸潮推进','终点鲸落','逆流折返','水柱减速','末段扩散','回卷聚怪'],
 ['浮城','舰炮','布置浮游炮','交叉集火','随身齐射','浮炮援射','集中贯穿','快速连射'],
 ['旋刃','环刃','三重环刃','外扩旋切','内圈连斩','旋刃切割','向外弹开','二次切割'],
 ['白镜','镜破','镜盾清弹','大盾护身','碎镜追矛','镜光清弹','附加护盾','裂片飞散'],
 ['幻身','残斩','三道刃影','首尾镜廊','追逐强敌','残影连斩','双影交错','残影追敌'],
 ['天火','星灼','召唤陨星','外环流星雨','同点三连爆','灼烧陨星','卫星溅射','中心重爆'],
 ['虹光','折光','棱镜交射','四方围攻','炸裂回能','折射光束','直角双射','折射回能'],
 ['星轨','引力','双星牵引','第三轨道','向心撕裂','牵引震波','扩大轨道','引力爆炸'],
 ['一闪','燕斩','直线拔刀','收刀逆斩','疾风加速','斜向刀气','反向追斩','冲刺回转'],
 ['火凤','凰焰','凤凰穿云','回血护盾','双翼火海','凤焰灼烧','火焰治愈','双侧火线'],
 ['红莲','剑痕','三段十字斩','半血处决','追斩多敌','十字印记','半血穿甲','连锁剑印'],
 ['跳弹','惊雷','三点跳射','闪电回路','三向散射','弹射链击','雷霆贯穿','扇状散弹'],
 ['奇点','黑洞','黑洞聚怪','吞弹回能','延时坍缩','引力核心','吞噬弹幕','坍缩再爆'],
 ['狩猎','鹰眼','远距狙击','精准穿甲','游击速射','锁定一击','贯穿护甲','额外追击'],
 ['千羽','归鹤','四面鹤群','归巢护身','迁徙增援','折返纸鹤','回收墨浪','增派纸鹤'],
 ['泼墨','墨染','铺设墨池','落款冰爆','疾行长卷','减速墨迹','凝墨冻结','墨迹延展'],
 ['卷风','回锋','风扇横扫','千浪再推','折返牵引','旋风击退','扩张风环','反向吸附'],
 ['追月','弦裂','蓄力月箭','三弦分射','巨箭引爆','月弧穿刺','侧翼双箭','重箭溅射'],
 ['霜时','冰封','冻结碎裂','再冻清弹','冰锥齐射','冰晶冻结','再次冻结','追射冰锥'],
 ['夜雨','坠月','横向箭雨','纵横封锁','缓时夜幕','月箭坠落','交叉光箭','迟滞时间'],
 ['蜂群','俯冲','僚机突袭','增援围攻','激光集火','俯冲爆破','分兵追敌','集中激光'],
 ['重奏','低音','清弹音浪','安可扩散','切拍回能','震荡清弹','再奏一拍','节拍回能'],
 ['星台','返场','聚束舞台','返场星雨','持续轰鸣','聚光爆发','返还能量','留下音场']
].map(([main,tail,x,a,b,y,c,d],i)=>({main,tail,lead:[x,a,b],aid:[y,c,d],path:R.paths[i]}));
const stages=['双星融合','二阶融合','终阶融合'];
const fork=x=>x===0||x===1?x:-1;
function recipe(front,back,a=-1,b=-1){
  const x=lines[front],y=lines[back];
  if(!x||!y||x.path.hero===y.path.hero)return null;
  a=fork(a);b=fork(b);
  const key=T.index(x.path.hero,y.path.hero),dir=front<back?1:2;
  const cell=3*(min(front,back)%3)+max(front,back)%3;
  const rank=Number(a>=0)+Number(b>=0),code=key*9+cell;
  return {front,back,a,b,key,dir,cell,code,rank,name:x.main+'·'+y.tail,
    lead:x.lead[0]+(a<0?'':' / '+x.lead[a+1]),aid:y.aid[0]+(b<0?'':' / '+y.aid[b+1]),
    title:stages[rank],main:x.path.hero,mate:y.path.hero};
}
function plan(g,i=g.band?.active){
  if(!g.band)return null;
  const D=globalThis.Concert,l=D.pilot(g,i),r=D.pilot(g,1-i);
  return recipe(l.path,r.path,l.fork,r.fork);
}
function preview(team,forms,i=0){
  const h=team[i],m=team[1-i],a=forms[i],b=forms[1-i];
  return recipe(h*3+(a>>1),m*3+(b>>1),a%2,b%2);
}
const reverse=s=>s?recipe(s.back,s.front,s.b,s.a):null;
function remaining(g){
  const c=g.band,f=c?.forge;
  return f?.last?max(0,f.lastAt+Arm.duration(c)-g.t):0;
}
function answer(g,v=plan(g)){
  return !!(v&&remaining(g)>0&&v.dir!==g.band.forge.last.dir);
}
function commit(g,v){
  const f=g.band.forge;
  const reply=answer(g,v);
  if(g.octave&&!g.octave.open&&canBreak(g,v)){
    const x=g.octave;x.open=true;x.last=g.hero;x.cell=v.cell;
    x.strike={front:v.front,back:v.back,a:v.a,b:v.b,style:g.band.style,end:f.end};
    g.boss.load=0;g.boss.cd=max(1.65,g.boss.cd);g.clearBullets(g.p,30);
    g.event('wardBreak',g.boss,{name:v.name,color:'#ffdc6f'});
  }
  f.casts++;f.chart[v.cell]|=v.dir;f.hits[g.band.active]++;
  if(reply){f.answers++;f.replyAt=g.t}
  f.last=v;f.lastAt=g.t;
  return reply;
}
// Optional relay gauntlet. One cell is consumed per defeated boss. Each new
// ward accepts only the other pilot and an unused pair of base paths.
function fresh(g,v){
  return !!v&&(!g.octave||!g.octave.used.includes(v.cell));
}
function canBreak(g,v=plan(g)){
  const x=g.octave;
  return !x||x.open||!!(g.boss?.hp>0&&fresh(g,v)&&x.last!==g.hero);
}
function ward(g){
  const x=g.octave;
  if(!x)return;
  x.used.push(x.cell);x.order.push(x.last);x.history.push(x.strike);x.strike=null;x.open=false;x.cell=-1;
}
function suggest(g){
  const x=g.octave;
  if(!x||x.used.length===8)return;
  const c=g.band,old=forms(g);
  const candidates=[];
  for(let i=0;i<9;i++){
    const pair=[floor(i/3)*2+old[0]%2,(i%3)*2+old[1]%2],v=preview(c.team,pair);
    if(!fresh(g,v))continue;
    const score=(c.forge.known?.[v.cell]===3?12:c.forge.known?.[v.cell]?4:0)
      +(pair[0]===old[0]?2:0)+(pair[1]===old[1]?2:0)+(i+g.round+c.key)%9/10;
    candidates.push({pair,score});
  }
  const next=candidates.sort((a,b)=>a.score-b.score)[0];
  if(next)tune(g,next.pair,c.style);
}
// Retuning never grants another weapon or refills a meter. A fresh path starts
// its own cycle while a branch-only edit keeps the path's accumulated progress.
function canTune(g){
  if(!g.band||g.relay||g.duel||g.drill)return false;
  if(g.tower)return g.state==='camp';
  if(g.forgeLab)return g.state==='play';
  const c=g.band;
  const allowed=g.route?g.state==='route':g.rush?g.state==='level'&&!g.boss&&g.t<=g.nextBossAt&&
    ['support','relic'].includes(g.special):g.endless&&g.state==='level'&&g.special==='surge';
  return !!(allowed&&[0,1].every(i=>globalThis.Concert.pilot(g,i).fork>=0)&&c.style>=0);
}
function forms(g){
  return [0,1].map(i=>{const v=globalThis.Concert.pilot(g,i);return 2*(v.path%3)+v.fork});
}
function tune(g,selection,style,end=g.band?.forge?.end){
  if(!canTune(g)||!Array.isArray(selection)||selection.length!==2||
     ![0,1].every(i=>Number.isInteger(selection[i])&&selection[i]>=0&&selection[i]<6)||
     ![0,1,2].includes(style)||!Sky.validEnd(g.band.forge,end,g.forgeLab))return false;
  const c=g.band,was=forms(g);
  if(!fresh(g,preview(c.team,selection)))return false;
  if(selection.some((k,i)=>k!==was[i])||style!==c.style||end!==c.forge.end)c.forge.changes++;
  c.forge.end=end;
  c.team.forEach((h,i)=>{
    const v=globalThis.Concert.pilot(g,i),k=selection[i],path=h*3+(k>>1);
    if(v.path!==path)Object.assign(v,{path,finish:null,stand:0,seq:0,aug:0,meter:0,charge:0,walk:0,limit:0,
      lastShot:g.t,next:g.t+.42,prevX:g.p.x,prevY:g.p.y,orbit:null});
    v.fork=k%2;
  });
  c.style=style;c.otherFlip=g.res.switchFork=false;c.pendingStyle=-1;g.stats();
  return true;
}
const angle=(p,q)=>atan2(q.y-p.y,q.x-p.x);
const step=(p,a,d)=>({x:p.x+cos(a)*d,y:p.y+sin(a)*d});
const copy=p=>({x:p.x,y:p.y});
const pulse=(g,q,color,r,life,form='seal',angle=0)=>g.event('resonance',q,{color,form,r,life,angle});
function trace(g,v,o,q,a,kit){
  const {front:n,a:f}=v,A=f===0,B=f===1;
  const dist=hypot(o.x-q.x,o.y-q.y),side=a+PI/2;
  const across=(p=q,r=3.1)=>[-1,0,1].map(j=>step(p,side,j*r));
  const tri=(p=q,r=4,offset=0)=>[0,1,2].map(j=>step(p,a+offset+j*TAU/3,r));
  const track=(p=q,dir=a,r=3.6)=>[-1,0,1].map(j=>step(p,dir,j*r));
  const seek=()=>{const e=kit.spots(g,3,q,17).map(copy);return e.length?e:[q,q,q]};
  switch(n){
    case 0:return A?across(q,2.2):track(q,a,B?1.4:4.4);
    case 1:return [step(o,a,dist*.5),q,B?o:step(q,a,A?1.3:3.2)];
    case 2:return B?tri(o,2.65):[step(o,side,4),q,step(o,side,-4)];
    case 3:return [q,...[-1,1].map(j=>step(q,side,j*(A?5:B?1.3:3.3)))];
    case 4:return [step(o,side,A?5:3),q,step(o,side,A?-5:-3)];
    case 5:return B?seek():[o,q,A?o:step(q,a,4)];
    case 6:return B?[q,q,q]:A?tri(q,3.6,.55):seek();
    case 7:return [step(q,side,-4.4),q,step(q,side,4.4)];
    case 8:return A?tri(q,4.1):[step(q,a,-3),step(q,a,3),q];
    case 9:return [step(o,a,dist*.32),q,A?o:step(q,a,2.6)];
    case 10:return B?across(q,4.2):track(q,a,2.8);
    case 11:return B?seek():[q,step(q,side,-1.6),q];
    case 12:return seek();
    case 13:return [step(q,side,A?3:2),step(q,side,A?-3:-2),q];
    case 14:return B?seek():track(q,a,A?0:1.5);
    case 15:return A?[...across(q,3.8).filter((_,j)=>j!==1),o]:tri(q,B?3.9:3);
    case 16:return track(q,a,B?4.9:3.5);
    case 17:return across(q,A?5:3.3);
    case 18:return A?across(q,2.7):track(q,a,B?1:3.5);
    case 19:return B?tri(q,2.9):[q,step(q,a,1.7),q];
    case 20:return across(q,3.35);
    case 21:return B?[q,q,q]:seek();
    case 22:return [o,step(o,a,dist*.52),q];
    case 23:return B?tri(q,2.64):across(q,3.5);
  }
}
function execute(g,v,o,q,a,points,kit,k,reply,repeat){
  const {front:n,back:m}=v,A=v.a===0,B=v.a===1,C=v.b===0,D=v.b===1;
  const {area,ray,slice,chill,delay,snare}=kit;
  const l=R.colors[v.main],r=R.colors[v.mate],gold='#ffe997';
  const before=g.source;g.source='forge';
  const scale=k*(.82+v.rank*.085);
  const energy=x=>{if(!repeat)g.p.energy=min(100,g.p.energy+x)};
  const shield=x=>{if(!repeat)g.shield=min(75,g.shield+x)};
  const heal=x=>{if(!repeat&&g.p.hp>0)g.p.hp=min(g.p.maxHp,g.p.hp+x)};
  const play=(p,form,rad,col=l,ang=a)=>pulse(g,p,col,rad,.63,form,ang);
  const field=(p,kind,radius,t,damage,cd=.36)=>area(g,p,kind,radius,t,cd,damage*scale,{path:-1,fork:-1});
  const hit=(p,radius,damage,col=l,freeze=0)=>slice(g,p,radius,damage*scale,col,freeze);
  const beam=(p,ang,w,damage,col=l,reach=19,exact=false)=>ray(g,p,ang,w,damage*scale,col,reach,exact);
  const cut=(p,ang,w,damage,col=l,exact=false)=>beam(step(p,ang,-9.5),ang,w,damage,col,19,exact);
  const mark=(p,kind,rad,time,damage)=>g.warn(kind,p.x,p.y,rad,time,damage*scale,true);
  const both=fn=>{fn(-1);fn(1)};
  
  const closest=p=>g.nearest(p,16,-1,true);
  const aim=p=>{const e=closest(p);return e?angle(p,e):a};
  const pierce=(p,ang,exact,damage,tint)=>cut(p,ang,1.27,damage,tint,exact);
  const atHealth=(p,ang,damage,col)=>{
    const e=closest(p);
    if(e?.elite&&e.hp<=e.maxHp*.5)pierce(e,ang,true,damage,col);
    else hit(p,4,damage*.42,col);
  };
  const seek=(p,damage,col,sz=4)=>{const e=closest(p);if(e)hit(e,sz,damage,col)};
  const side=a+PI/2;
  function main(x,i){
    const d=i-1,final=i===2;
    switch(n){
      case 0:
        cut(x,a,A?1.52:2.05,A?117:104);
        if(B)hit(x,4.2,37,l,1);
        break;
      case 1:
        play(x,'whale',final&&A?6:3.7,l,B&&final?a+PI:a);hit(x,final&&A?8:5.7,final&&A?170:104,l,.73);
        if(B&&final)beam(q,a+PI,2.7,97);
        break;
      case 2:
        play(x,'prism',2.38);
        if(A)beam(x,angle(x,q),.94,66);
        field(x,'turret',1.32,B?2.5:2, B?29:35,B?.42:.59);
        break;
      case 3:{
        const rad=A?4.1+2*i:B?5.5-i:4.7;
        play(x,'blade',rad);hit(x,rad,111);
        if(B)delay(g,.17,()=>hit(x,3,46));
        break;
      }
      case 4:
        g.clearBullets(x,A?11:6.5);play(x,'shield',A?8:5.5);hit(x,7,95);
        if(A)shield(6);
        if(B)both(j=>cut(x,aim(x)+j*.45,.68,32));
        break;
      case 5:
        field(x,'shade',4.55,1.76,26,.35);play(x,'blade',4.28);
        if(A&&final)both(j=>cut(q,a+j*.8,1.7,65));
        if(B)delay(g,.42,()=>seek(x,65,l));
        break;
      case 6:
        mark(x,'star',5.1,.27,B?155:112);
        if(A)mark(step(q,a+i*TAU/3,5.6),'star',4,.41,61);
        break;
      case 7:
        play(x,'prism',3.61);cut(x,side+d*.55,1.34,102);
        if(A&&final)both(j=>cut(q,a+j*.34,1,61));
        if(B){hit(x,3.6,37);energy(3)}
        break;
      case 8:
        snare(g,x,A?10:7,B?4.6:2.4);play(x,'seal',4.9);hit(x,A?6:4.8,113);
        if(B)delay(g,.32,()=>hit(x,4.4,49));
        break;
      case 9:
        cut(x,final&&A?a+PI:a+d*.28,1.93,118);play(x,'blade',4);
        if(A&&final)beam(step(q,a,6),a+PI,2,99);
        if(B)g.haste=max(2.9,g.haste);
        break;
      case 10:
        play(step(x,a,-4),'phoenix',4,l,a);beam(step(x,a,-5),a,2.5,103);
        if(A){heal(3);shield(3)}
        if(B)field(x,'fire',4.66,1.6,19);
        break;
      case 11:
        both(j=>cut(x,a+j*.78,1.34,53));
        if(A)atHealth(x,side,82,l);
        if(B){play(x,'blade',4);hit(x,4.6,46)}
        break;
      case 12:{
        const z=i?points[i-1]:o,dist=hypot(x.x-z.x,x.y-z.y);
        beam(z,angle(z,x),1,87,l,dist+1);hit(x,3.9,41);
        if(A)beam(x,angle(x,points[(i+1)%3]),.81,43,l,17);
        if(B)both(j=>beam(x,a+j*1.17,1.08,33));
        break;
      }
      case 13:
        field(x,'gravity',A?10:7.5,1.02,119);snare(g,x,8,2);
        if(A){g.clearBullets(x,10);energy(4)}
        if(B)for(const wait of [1.18,1.39])delay(g,wait,()=>hit(x,5.34,31));
        break;
      case 14:
        play(x,'lock',3.7);pierce(x,a+d*.13,A,99+min(52,3.1*hypot(x.x-o.x,x.y-o.y)),l);
        if(B){g.haste=max(g.haste,2);delay(g,.15,()=>seek(x,45,l,2.7))}
        break;
      case 15:
        play(x,'wings',3.27);g.fold(x,a+i*.59,B?6:4,31*scale,5,true,true);hit(x,4.2,56);
        if(A&&final){g.pull=max(1.5,g.pull);hit(o,8.9,123)}
        break;
      case 16:
        field(x,'ink',B?6.68:4.6,1.8,25);play(x,'seal',3.4);
        if(A)delay(g,1.71,()=>hit(x,5.1,57,l,1.1));
        if(B)g.haste=max(g.haste,2.8);
        break;
      case 17:
        cut(x,a+d*.56,2.34,105);snare(g,x,6.1,B?2.5:-1.54);
        if(A)delay(g,.23,()=>cut(x,a+d*.75,2.66,53));
        if(B)delay(g,.2,()=>beam(step(x,a,6),a+PI,2,54));
        break;
      case 18:
        cut(x,A?a+d*.24:a,B?2.44:1.5,108);mark(x,'moon',3.4,.28,29);
        if(B&&final)hit(x,5.7,99);
        break;
      case 19:
        hit(x,6,84,l,1.3);delay(g,.48,()=>hit(x,4.5,43,l,A?.9:0));
        if(A)g.clearBullets(x,7.4);
        if(B)both(j=>beam(x,side+j*(1+i)*.77,1,39,l,12));
        break;
      case 20:
        mark(x,'moon',4.75,.23,124);
        if(A)mark(step(q,a,d*4.2),'moon',4.3,.46,54);
        if(B)g.eclipse=max(g.eclipse,1.5);
        break;
      case 21:
        const spawn=step(x,a+PI*.51,6.75);kit.flare(g,spawn,'jet',1.5,l,.46,{x2:x.x,y2:x.y});hit(x,4.4,114);
        if(A)delay(g,.24,()=>seek(x,48,l));
        if(B)beam(step(x,side,d*5),d===1?side+PI:side,1.3,44);
        break;
      case 22:{
        const rad=5+i*2.33;
        g.clearBullets(x,rad);play(x,'speaker',rad);hit(x,rad,114);
        if(A)delay(g,.22,()=>hit(x,rad+2,42));
        if(B)energy(5);
        break;
      }
      case 23:
        play(x,'prism',4.5);cut(x,a+i*PI/3,2,112);
        if(A){mark(x,'star',4.5,.33,51);energy(2)}
        if(B)field(x,'fire',5,1.8,14);
        break;
    }
  }
  function infuse(x,i){
    const d=i-1,dir=i?angle(points[i-1],x):angle(o,x);
    const aoe=(radius,n,sec=0)=>hit(x,radius,n,r,sec);
    const line=(angle,n,w=.93)=>cut(x,angle,w,n,r);
    switch(m){
      case 0:
        line(dir,C?45:69,1.4);
        if(C)both(j=>cut(step(x,dir+PI/2,j*2),dir,1.1,36,r));
        if(D)aoe(4.54,34,.87);
        break;
      case 1:
        aoe(C&&i===2?8:4.3,C&&i===2?139:77,.51);
        if(D){snare(g,x,8,3);play(x,'whale',3.9,r,dir+PI)}
        break;
      case 2:
        if(C)beam(x,aim(x),.92,41,r);
        field(x,'turret',1.28,1.42,D?22:25,D?.32:.54);
        break;
      case 3:
        play(x,'blade',4,r);aoe(C?6.8:4,76);
        if(C)snare(g,x,7,-1.1);
        if(D)delay(g,.21,()=>hit(x,3.74,38,r));
        break;
      case 4:
        g.clearBullets(x,C?8:5);play(x,'shield',4.1,r);aoe(5,72);
        if(C)shield(4);
        if(D)both(j=>line(dir+j*.67,24));
        break;
      case 5:
        field(x,'shade',4.35,1.16,24,.39);
        if(C)both(j=>play(step(x,dir,j*2),'blade',3,r,dir));
        if(C)line(dir+PI/2,36);
        if(D)delay(g,.52,()=>seek(x,41,r));
        break;
      case 6:
        mark(x,'star',D?5.3:4.35,.22,D?101:58);field(x,'fire',3.5,.9,11);
        if(C)mark(step(x,side,(d||1)*3.2),'star',3.9,.39,46);
        break;
      case 7:
        play(x,'prism',3,r);line(dir+.76,75);
        if(C)line(dir-.81,44);
        if(D){energy(4);aoe(3.5,25)}
        break;
      case 8:
        snare(g,x,C?11:7,3.35);aoe(C?7.6:5,73);
        if(D)field(x,'gravity',5.1,.68,52);
        break;
      case 9:
        line(dir-.77,83,1.6);
        if(C)delay(g,.23,()=>line(dir-.77+PI,39,1.6));
        if(D)g.p.dashCd=max(0,g.p.dashCd-.53);
        break;
      case 10:
        field(x,'fire',4.45,1.56,18);
        if(C)heal(3);
        if(D)both(j=>line(dir+j*.48,25,1.37));
        break;
      case 11:
        both(j=>line(dir+j*.78,41,1.12));
        if(C)atHealth(x,dir,74,r);
        if(D)delay(g,.33,()=>seek(x,41,r));
        break;
      case 12:{
        const q=points[(i+1)%3],d=angle(x,q);
        beam(x,d,.9,77,r,hypot(q.x-x.x,q.y-x.y)+2.45);
        if(C)line(d,42);
        if(D)both(j=>beam(x,d+j*.71,1,30,r,8));
        break;
      }
      case 13:
        field(x,'gravity',C?7.9:6,.75,86);
        if(C)g.clearBullets(x,8);
        if(D)delay(g,.96,()=>aoe(5,42));
        break;
      case 14:
        play(x,'lock',3.1,r);pierce(x,dir,C,C?91:81,r);
        if(D)delay(g,.32,()=>seek(x,48,r,2.8));
        break;
      case 15:
        play(x,'wings',2.6,r,dir);g.fold(x,dir,D?5:3,23*scale,4,true,true);
        if(C)delay(g,.78,()=>hit(o,6.4,55,r));
        break;
      case 16:
        field(x,'ink',D?6.2:4.31,D?2.3:1.55,19);
        if(C)delay(g,1.36,()=>hit(x,5,34,r,.9));
        break;
      case 17:
        aoe(C?6.2:4.5,83);snare(g,x,6.5,D?2.9:-1.21);play(x,'blade',4,r);
        if(C)delay(g,.25,()=>aoe(7,34));
        break;
      case 18:
        line(dir,78,1.47);
        if(C)both(j=>line(dir+j*.36,26));
        if(D)mark(x,'moon',5.3,.29,47);
        break;
      case 19:
        aoe(4.9,75,1.3);
        if(C)delay(g,.84,()=>aoe(5.8,34,1));
        if(D)both(j=>line(dir+j*.57,26));
        break;
      case 20:
        mark(x,'moon',4.91,.21,83);
        if(C)line(dir+PI/2,51);
        if(D)g.eclipse=max(g.eclipse,1.25);
        break;
      case 21:
        play(x,'lock',2.33,r);aoe(4,78);
        if(C){const t=kit.spots(g,3,x,12)[i];if(t)hit(t,3.6,57,r)}
        if(D)beam(x,aim(x),1.14,47,r);
        break;
      case 22:
        g.clearBullets(x,6.35);play(x,'speaker',5.67,r);aoe(6.2,76);
        if(C)delay(g,.25,()=>aoe(6.9,38));
        if(D)energy(4);
        break;
      case 23:
        play(x,'bloom',5.46,r);aoe(5,81);
        if(C)energy(4);
        if(D)field(x,'fire',4.1,1.48,11);
        break;
    }
  }
  // Each of the three epicentres carries its own secondary. Their locations are
  // already fixed, so defeating or losing the original lock cannot drop a beat.
  points.forEach((p,i)=>{
    const t=.11+i*.315;
    delay(g,t,()=>main(p,i));
    delay(g,t+.14,()=>infuse(p,i));
  });
  if(reply){
    g.source='reply';
    const end=g.band.forge.end,colour=Sky.finish(g.band.key,end).color;
    const announce=x=>g.event('answerHit',x,{color:colour,end});
    // Keep the same reply gate and damage source. Only one ending resolves.
    if(end===4){
      Pledge.cast(g,v,o,q,a,points,kit,scale);
    }else if(end===1){
      // Each spear gets a fresh lock after the previous impact.
      points.forEach((p,i)=>delay(g,1.03+i*.21,()=>{
        const target=closest(q)||g.nearest(g.p,29,-1,true);
        const focus=target||q,dest=copy(focus),dir=a+TAU*i/3;
        const from=hypot(p.x-dest.x,p.y-dest.y)>3?p:step(dest,dir,7);
        if(!i)announce(dest);
        kit.flare(g,from,'lance',1.2,colour,.46,{x2:dest.x,y2:dest.y});
        play(dest,'lock',3.4,colour,dir);
        if(target)g.hit(target,88*scale,colour,true,true);
      }));
    }else if(end===2){
      for(const i of [0,1])delay(g,1.03+i*.42,()=>{
        // Movement between the two rings changes who gets caught.
        const p=copy(g.p),r=i?10:6.5;
        if(!i){announce(p);shield(18)}
        g.clearBullets(p,r);play(p,'shield',r,colour);
        hit(p,r,i?85:57,colour,1.25);
      });
    }else if(end===3){
      delay(g,1.03,()=>{
        const group=[...new Set(kit.spots(g,6,g.p,24))].map(copy);
        announce(group[0]||q);
        group.forEach((p,i)=>{
          const o=points[i%3];
          kit.flare(g,o,'jet',.82,colour,.31+i*.057,{x2:p.x,y2:p.y});
          delay(g,.09+i*.062,()=>{
            kit.flare(g,p,'petal',3.91,colour,.68,{angle:i*TAU/6});
            // One firework per actual lock, even after a black hole has stacked the victims.
            for(const e of g.enemies)if(e.hp>0&&hypot(p.x-e.x,p.y-e.y)<=3.91+e.r)g.hit(e,94*scale,colour,true);
          });
        });
      });
    }else delay(g,1.03,()=>{
      for(const [i,p] of points.entries()){
        const dest=points[(i+1)%3],dist=hypot(dest.x-p.x,dest.y-p.y);
        if(dist>1)beam(p,angle(p,dest),1.54,49,i%2?l:r,dist+.45);
        play(p,'seal',3.1,gold);
      }
      announce(q);snare(g,q,10,3);play(q,'bloom',8.5,gold);hit(q,8.3,209,gold,.83);
    });
  }
  g.source=before;
}
// The lab uses the same input, trigger, projectile and delayed effect pipelines
// as combat. Only ambient attacks and hostile damage are suppressed for comparison.
function targets(g,mode=0){
  if(!g.forgeLab||![0,1,2].includes(mode))return false;
  const c=g.band,x=g.forgeLab;
  // Repeating the same actions against a fresh formation reproduces the same critical rolls.
  g.rand=T.random(615+mode);g.lastMove=-PI/2;g.ultTick=g.ultSeq=g.pull=0;
  x.demo=null;x.score=null;
  x.mode=mode;g.shots=[];g.cranes=[];g.warnings=[];g.enemies=[];g.drops=[];g.well=null;
  Object.assign(g.p,{x:0,y:1.43,hp:g.p.maxHp,angle:-PI/2,dash:0,dashCd:0,ult:0,energy:100,inv:90});
  g.damageLog={};g.shield=g.haste=g.eclipse=0;
  globalThis.Arts.reset(g);globalThis.Concert.travel(g);
  c.link=100;c.jointAt=-20;c.auto=false;
  c.combo=c.chain=c.swaps=c.perfect=c.streak=c.calls=c.passives=g.casts=0;
  c.byHero=[0,0];c.codas=[0,0];c.ults=[0,0];c.times=[0,0];c.forge.chart.fill(0);c.forge.plan=null;
  g.forgeLab.sampled=false;
  Object.assign(c.forge,{last:null,odes:0,vows:0,temps:0,echoes:0,nextVow:0,nextAlloy:0,answers:0,casts:0,hits:[0,0],procs:[0,0,0]});
  const n=[18,1,30][mode];
  for(let i=0;i<n;i++){
    const t=i*2.39996,d=i===0?0:mode===0?1.53+(i%6)*.76:5.4+i%6;
    const u=g.addEnemy(i?i%4===0?'tank':'bug':mode===1?'boss':'elite',d*cos(t),i?(mode===0?-3:0)+d*sin(t):-3.18);
    u.hp=u.maxHp=5e7;u.cd=999;u.speed=0;u.damage=0;
  }
  x.ready=g.t;x.last=-45;
  return true;
}
function lab(g,mode=0){
  if(!g.band||g.t||g.duel||g.relay||g.route||g.endless||g.state!=='play')return false;
  const c=g.band;
  g.trial=true;g.endlessStart=0;g.depth=0;g.startSupport=false;g.forgeLab={};
  if(!globalThis.Arts.preset(g,c.team[0]*3+(c.routes[0]>>1),c.routes[0]%2,g.res.goal))return false;
  // All trials use the same offensive passives. The four weapons stay silent,
  // so selecting another route cannot change the baseline crit/area rolls.
  const fixed=['power','haste','multi','area','crit'];
  for(const k of g.build)if(k.kind!=='weapon')g.lv[k.id]=0;
  g.build=g.build.filter(k=>k.kind==='weapon');
  for(const key of fixed){
    g.lv[key]=g.constructor.items[key].max;
    g.build.push(g.card(key,g.lv[key]));
  }
  g.p.level=g.build.reduce((s,v)=>s+v.level,0);
  globalThis.Concert.trial(g);
  return targets(g,mode);
}
function practice(g,dt){
  const c=g.band,x=g.forgeLab;
  if(g.t===c.jointAt||c.swapped||g.p.ult===3){
    const pos=step(g.p,g.p.angle+PI/2,2.35);
    g.res.duet={...pos,hero:globalThis.Concert.reserve(g),angle:g.p.angle,until:g.t+2.2,at:g.t,seq:0,side:1};
  }
  if(g.res.duet&&g.res.duet.until<g.t)g.res.duet=null;
  if(g.t===c.jointAt){
    x.ready=g.t+3;x.last=g.t;
  }
  if(g.t>=x.ready)c.link=100;
  else c.link=max(c.link,min(100,(g.t-x.last)*100/3));
  g.p.inv=90;
  if(g.p.ult<=0)g.p.energy=100;
  if(hypot(g.p.x,g.p.y)>10){g.p.x=0;g.p.y=1.43}
  g.haste=max(0,g.haste-dt);
  globalThis.Arts.entities(g,dt);
  if(g.p.ult>0){g.source='ult';g.ultimate(dt)}
  if(g.well)g.gravity(dt);
  if(g.cranes.length)g.flyCranes(dt);
  g.projectiles(dt);
  for(const e of g.enemies){e.freeze=max(0,e.freeze-dt);e.hit=max(0,e.hit-dt);e.slow=max(0,e.slow-dt);e.hp=e.maxHp;e.load=max(0,e.load-2500*dt)}
  if(x.demo?.tick===540){
    x.score=score(g,x.demo);x.demo=null;
  }
}
// Identical targeting, cooldowns, delayed strikes, gear and HP accounting for all nine candidates.
// The disposable copy never runs against the active simulation or the save object.
function routine(g,mode,forms,style,active=0){
  if(!g.forgeLab||g.t||!tune(g,forms,style))return null;
  const c=g.band;
  if(active!==c.active&&!globalThis.Concert.swap(g))return null;
  if(!targets(g,mode))return null;
  g.forgeLab.demo={tick:0,v:plan(g),forms:forms.slice()};
  return true;
}
function direct(g,input){
  const x=g.forgeLab;
  if(input.x||input.y||input.ult||input.dash||input.tag||input.joint){
    x.demo=x.score=null;return input;
  }
  if(!x.demo)return input;
  const j=x.demo.tick++;
  // Preview the selected evolution even for passives requiring kills on immortal dummies.
  if(j===92&&x.showVow&&g.band.forge.vow&&!g.band.forge.vows){
    const b=globalThis.Bonds;
    x.sampled=b.passive(g,b.list[g.band.key].trigger);
  }
  return j===0||j===200?{joint:true}:j===60?{tag:true}:input;
}
function measure(g,mode,forms,style,active=0){
  if(!routine(g,mode,forms,style,active))return null;
  for(let j=0;j<540;j++)g.step(1/60);
  return g.forgeLab.score;
}
function score(g,{v,forms}){
  const c=g.band,val=id=>g.damageLog[id]?.total||0;
  const damage=val('forge')+val('joint')+val('reply');
  return {v,forms,damage,casts:c.forge.casts,replies:c.forge.answers,gear:val('regalia')+val('temper')+val('vow'),reply:val('reply'),follow:val('coda'),total:damage+val('regalia')+val('temper')+val('vow')+val('coda')};
}
const api={fresh,canBreak,suggest,ward,lab,targets,practice,routine,direct,measure,lines,stages,recipe,plan,preview,reverse,answer,remaining,commit,canTune,forms,tune,trace,execute};
globalThis.Forge=api;if(typeof module!=='undefined')module.exports=api;
})();
