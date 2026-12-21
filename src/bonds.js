/* Joint techniques and passive synergies for all 28 unordered pairs.
   Pair order follows Relay.pairs, shared with the match book and icon atlas. */
(function(){
'use strict';
const F=globalThis.Forge||require('./forge.js');
const T=globalThis.Relay||require('./relay.js');
const {min,max,hypot,atan2,sin,cos,PI}=Math,TAU=PI*2;
const list=[
 ['潮汐刃轮','刃环从海面升起，沿螺旋收束，再向外决堤。','逐浪','冲刺后在起点和终点卷起两道冰刃。','dash'],
 ['鲸落星湾','星雨标记三片海域，巨鲸破星冲出，掀起冰潮。','潮汐引力','每次融合让陨星追击强敌，命中后冻结周围。','mix'],
 ['沸海一闪','冰潮和焰刃对斩，最后一记蒸汽爆炸贯穿战线。','冷热交替','换人先冻结周围，1 秒后在原地引燃火环。','tag'],
 ['奇点贯星','黑洞吸住敌群，三道平行重炮先后贯穿中心。','弹道校准','冲刺后沿移动方向补一发贯穿重炮。','dash'],
 ['沧海千羽','三股潮水沿折线扫过战场，纸鹤从浪尖飞回。','回流','每次换人磁吸战利品，同时放出一扇纸鹤。','tag'],
 ['弦月海啸','弦月拉满，冰箭从五个方向合围，潮水在月下爆开。','静水凝弦','开大时进入月蚀 2 秒，射出三枚贯穿箭。','ult'],
 ['声呐派对','四层声波依次扩大，清除弹幕，鲸群从两翼穿场。','声波导航','每次融合放出一圈近身音波，清弹并补 3 能量。','mix'],
 ['棱镜星瀑','三颗星体落入棱镜，沿六条折射线爆发。','镜像星轨','每次换人同时在最近两名敌人脚下落星。','tag'],
 ['千刃红莲','绯红巨剑落下，四枚飞刃围绕剑身连续绞杀。','旋锋','每次冲刺在身后留下持续 2 秒的刃影。','dash'],
 ['镜门弹幕','双枪穿过两道镜门，在目标两侧反复折射。','反射装甲','完美换人额外获得 10 护盾，向附近强敌反射枪弹。','perfect'],
 ['纸刃风暴','纸鹤围成刃阵，沿内外双环回旋，再向中心切割。','折光翼','每次融合向四方发射回旋纸鹤。','mix'],
 ['镜中弦月','月箭先后击碎四面镜子，碎片在中心时停开花。','月镜','换人时清弹，最近强敌周围浮现两个月印。','tag'],
 ['脉冲壁垒','三层音盾向外推开敌群，接着从边缘向内反震。','调音护盾','开大获得 18 护盾，护盾已有 30 时再补 16 能量。','ult'],
 ['凤陨天火','火凤拖着陨石掠过，沿飞行路线留下燃烧带。','星火再燃','每击破 45 敌，强敌脚下点燃一片火海。','kills',45],
 ['双星坍缩','两颗星体从相反方向接近，在奇点中心引发连爆。','轨道偏移','每次融合牵引敌群，追加一次奇点爆破。','mix'],
 ['星图折纸','纸鹤连起五个星点，星轨交错后五芒星同时炸裂。','星签','每次冲刺掷出三枚延迟陨石，沿冲刺路线爆开。','dash'],
 ['月蚀沙漏','双月交叠，时间减慢，交叉星轨在原地往返两次。','缓时','每次换人触发 1.6 秒月蚀，回收 8 能量。','tag'],
 ['超新星演唱会','八束星光照亮舞台，每一拍都引发音爆和星雨。','返场节拍','每击破 50 敌补充 9 能量并放出震荡波。','kills',50],
 ['焰刃交火','十字刀光切开战场，沿切口追射六轮爆裂子弹。','炽热装填','换人后立刻交叉射击，接下来 3 秒暴击伤害额外提高 40%。','tag'],
 ['不死纸凰','纸凤凰折返两次，留下火海和回旋飞羽。','浴火折翼','每次开大恢复 12 生命并发动一轮火羽。','ult'],
 ['绯月断空','月蚀时停，五记斜斩从两翼合拢，最后斩穿月心。','夜行','冲刺时引发短暂月蚀，终点追斩一次。','dash'],
 ['焰舞唱片','旋转的火焰唱片沿舞台横扫，沿途留下燃烧音浪。','热场','完美换人在脚下铺开火场并恢复 8 生命。','perfect'],
 ['万鹤归墟','黑洞聚怪，纸鹤从四周穿过爆心，折返后再次坍缩。','引墨','换人向强敌投下引力墨池，持续牵引并造成伤害。','tag'],
 ['逐月狙击','月弓标记首领，六发穿甲弹沿月光轨迹接力追击。','猎手直觉','每次融合追加一发优先瞄准精英的穿甲弹。','mix'],
 ['黑洞低音炮','四拍低音交替吸入和推开敌人，末拍在奇点清弹。','重拍','每次冲刺吸引附近敌人，再以低音波清弹。','dash'],
 ['墨染月华','毛笔画出一轮圆月，沿笔迹留下墨池和接连破裂的月印。','夜墨','换人后原地留下墨池，冻结进入的敌群。','tag'],
 ['锦鲤巡演','双鱼沿相反方向游弋，洒下纸鹤，交会时奏出终曲。','锦鲤福音','每击破 60 敌，磁吸全场掉落，恢复 6 生命和 6 护盾。','kills',60],
 ['月弦安可','月弓化作竖琴，七道弦光依次横扫并奏出时停终曲。','和弦','完美换人射出三支月箭，额外获得 14 能量。','perfect']
].map(([name,desc,bond,passive,trigger,every],id)=>({id,name,desc,bond,passive,trigger,every,pair:T.pairs[id]}));
// The pilot who tags IN gets the final note. The cooldown refund only belongs
// to the original joint cast and may be consumed once, never by its repeat.
const finales=[
 ['破冰潮头','鲸潮冻结前方，贯穿一条直线。'],
 ['镜盾回旋','护盾增加 12，回旋刃扫清身边敌群。'],
 ['星落三连','三颗陨石依次追击强敌。'],
 ['绯焰十字','十字焰斩引燃两秒火场。'],
 ['零点穿甲','狙击强敌，贯穿首领的连击护甲。'],
 ['千羽回书','七只纸鹤飞出折返，磁吸全场掉落。'],
 ['停弦月食','月蚀持续 1.6 秒，月印在敌人脚下爆发。'],
 ['心跳返场','清除 10 米弹幕，恢复 8 生命并震退敌人。']
].map(([name,desc])=>({name,desc}));
const styles=[
 {name:'追奏',icon:28,desc:'合击后 2 秒追击附近目标，第二次威力为 52%。',short:'再放一次'},
 {name:'守奏',icon:29,desc:'合击获得 22 护盾和 2 秒无敌，完美换人恢复 6 生命。',short:'护盾与无敌'},
 {name:'轮舞',icon:30,desc:'换人、冲刺冷却各缩短 32%、11%，每次换人额外充 12 点合击。',short:'频繁换人'}
];
const jobs=[
 ['完美换人',5,'次'],['两人各开大',2,'人'],['换人追击',3,'次'],
 ['两人各合击',2,'人'],['双方各出战 12 秒',2,'人'],['双向追击',2,'人']
].map(([name,need,unit],i)=>({id:i+6,name,need,unit,duo:true}));
const goals=['双人通关战区','一局完美换人 5 次','两人都开大且合击 3 次','合击后击破第 3 轮无尽首领'];
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const uid=(x,n=1e9)=>Number.isFinite(x)?min(n,max(0,Math.floor(x))):0;
const bits=flags=>[1,2,4,8].filter(k=>k&flags).length;
const total=b=>b.seals.reduce((sum,k)=>sum+bits(k),0);
function book(raw){
  const arr=(k,cap)=>T.pairs.map((_,i)=>uid(raw?.[k]?.[i],cap));
  return {enabled:raw?.enabled===true,mate:valid(raw?.mate,8)?raw.mate:5,auto:raw?.auto===true,
    seals:arr('seals',15),clears:arr('clears'),rounds:arr('rounds'),perfect:arr('perfect'),casts:arr('casts'),best:arr('best'),
    presets:arr('presets',2),routes:Array.from({length:8},(_,i)=>valid(raw?.routes?.[i],6)?raw.routes[i]:[3,2,4,0,2,3,3,4][i])};
}
const double=(a,b)=>valid(a,8)&&valid(b,8)&&a!==b;
function normalize(raw){
  if(!Array.isArray(raw?.team)||raw.team.length!==2||!double(...raw.team))return null;
  const team=[...raw.team],key=T.index(...team);
  const pairs=(field,hi)=>team.map((_,i)=>uid(raw[field]?.[i],hi));
  return {team,key,active:uid(raw.active,1),swaps:uid(raw.swaps),perfect:uid(raw.perfect),combo:uid(raw.combo),
    streak:uid(raw.streak),passives:uid(raw.passives),style:valid(raw.style,3)?raw.style:-1,
    forms:team.map((h,i)=>{const v=raw.forms?.[i];return valid(v,6)?v:-1}),times:pairs('times',1e7),
    ults:pairs('ults',1e6),guards:uid(raw.guards),missed:uid(raw.missed),bounties:uid(raw.bounties),bonus:valid(raw.bonus,3)?raw.bonus:-1,byHero:pairs('byHero',1e6),codas:pairs('codas',1e6),signatures:pairs('signatures',1e7),finals:pairs('finals',1e6),calls:uid(raw.calls),flags:uid(raw.flags,15)};
}
let tools;
function setup(x){tools=x}
const snap=o=>({x:o.x,y:o.y});
const angle=(p,q)=>atan2(q.y-p.y,q.x-p.x);
const shift=(p,a,r)=>({x:p.x+r*cos(a),y:p.y+r*sin(a)});
const nearest=(g,p)=>g.nearest(p,24,-1,true);
const fill=(g,v)=>g.p.energy=min(100,g.p.energy+v);
const shield=(g,v)=>g.shield=min(75,g.shield+v);
const heal=(g,v)=>{if(g.p.hp>0)g.p.hp=min(g.p.maxHp,g.p.hp+v)};
function passive(g,kind){
  const c=g.band,def=list[c.key];
  if(def.trigger!==kind)return false;
  if(kind==='mix'&&c.nextMix>g.t)return false;
  if(kind==='mix')c.nextMix=g.t+.04;
  const {area,ray,delay,slice,snare,flare,chill}=tools;
  const before=g.source,old=g.p,o=snap(old),e=nearest(g,o),a=e?angle(o,e):old.angle;
  const q=e?snap(e):shift(o,a,4),d=g.dashAngle??a;
  const k=.58+.046*min(g.p.level,40),tone='#8de8ff',violet='#d5a6ff';
  const ring=(p,r,n,tint,slow)=>slice(g,p,r,n*k,tint,slow);
  g.source='bond';c.passives++;c.lastPassive=g.t;
  const start=g.dashOrigin?snap(g.dashOrigin):o,end=shift(start,d,5);
  switch(c.key){
    case 0:for(const p of [start,end]){flare(g,p,'blade',3.9,tone);ring(p,3.9,40,tone,.55)}break;
    case 1:g.warn('star',q.x,q.y,4,.32,57*k,true);delay(g,.33,()=>chill(g,q,4,.86));break;
    case 2:ring(o,6.5,36,tone,1.05);delay(g,1,()=>ring(o,7.9,85,'#ff8056'));break;
    case 3:ray(g,start,d,1.16,83*k,'#78e2ff');break;
    case 4:g.pull=max(1.1,g.pull);g.fold(o,a,5,24*k,4,true,false);break;
    case 5:g.eclipse=max(g.eclipse,2);for(const j of [-1,0,1])g.arrow(o,a+j*.33,4,.83*k,true);break;
    case 6:g.clearBullets(o,5.4);ring(o,6.8,36,'#ff91ec');fill(g,3);break;
    case 7:{
      const two=tools.spots(g,2);
      for(const t of two.length?two:[q,q])g.warn('star',t.x,t.y,3.35,.35,89*k,true);
      break;
    }
    case 8:area(g,start,'shade',4.5,2,.46,40*k);break;
    case 9:shield(g,10);g.crossfire(o,a,5,4,41*k,5,true,true);break;
    case 10:g.fold(o,a,4,19*k,4,true,true);break;
    case 11:g.clearBullets(o,8);for(const j of [-1,1])g.warn('moon',q.x+1.1*j,q.y,3.12,.31,86*k,true);break;
    case 12:if(g.shield>=30)fill(g,16);shield(g,18);flare(g,o,'shield',5,tone);break;
    case 13:area(g,q,'fire',4.5,2,.48,39*k);break;
    case 14:snare(g,q,7,2.8);ring(q,4.5,68,violet);break;
    case 15:for(let j=1;j<=3;j++){const t=shift(start,d,j*2.3);g.warn('star',t.x,t.y,2.8,.23+j*.12,36*k,true)}break;
    case 16:g.eclipse=max(g.eclipse,1.6);fill(g,8);break;
    case 17:fill(g,9);ring(o,7,57,'#ffbaff');break;
    case 18:c.critUntil=g.t+3;g.crossfire(o,a,5,4,25*k,5,true,true);break;
    case 19:heal(g,12);flare(g,o,'phoenix',3.1,'#ff785d',.7,{angle:a});g.fold(o,a,7,30*k,4,true,false);break;
    case 20:g.eclipse=max(g.eclipse,.8);delay(g,.18,()=>ring(end,5,75,violet));break;
    case 21:area(g,o,'fire',5.5,3.1,.52,38*k);heal(g,8);break;
    case 22:area(g,q,'gravity',6,2.65,.31,95*k,{bond:true});area(g,q,'ink',4.55,2.65,.51,22*k);break;
    case 23:ray(g,o,a,1.04,59*k,'#ffd582',22,true);break;
    case 24:snare(g,start,8,3.5);g.clearBullets(start,7);flare(g,start,'speaker',7,'#ffafe6');ring(start,7,57,'#ffd5e7');break;
    case 25:area(g,o,'ink',5.44,3.42,.44,25*k,{freeze:true});chill(g,o,5.44,1.15);break;
    case 26:g.pull=max(g.pull,1.4);heal(g,6);shield(g,6);break;
    case 27:for(const j of [-1,0,1])g.arrow(o,a+j*.22,5,.8*k,true);fill(g,14);break;
  }
  globalThis.Pledge.rise(g,tools,o,q,a);
  g.event('bond',old,{key:c.key,trigger:kind});g.source=before;return true;
}

function coda(g){
  const {area,flare,ray,slice,delay,snare,spots}=tools;
  const c=g.band,old=g.source,p=snap(g.p),h=g.hero,col=g.base.color;
  const lock=nearest(g,p),a=lock?angle(p,lock):g.p.angle,q=lock?snap(lock):shift(p,a,4.2);
  const k=.59+.051*min(g.p.level,40);
  c.codas[c.active]++;c.codaEnd=-1;g.source='coda';
  g.event('coda',p,{hero:h,color:col});
  switch(h){
    case 0:
      flare(g,p,'whale',4.2,col,.63,{angle:a});slice(g,q,5.8,60*k,col,1.5);ray(g,p,a,2.22,123*k,col,23);break;
    case 1:
      shield(g,12);flare(g,p,'shield',5.2,col,.71);
      for(let j=0;j<3;j++)delay(g,j*.16,()=>g.slash(p,a+j,TAU,5+j,68*k,true));break;
    case 2:{
      const group=spots(g,3,p,20);
      for(let j=0;j<3;j++){
        const z=group[j]||shift(q,a+(j-1)*PI/2,j===1?0:1.64);
        g.warn('star',z.x,z.y,4.48,.18+j*.17,78*k,true);
      }break;
    }
    case 3:
      for(let j of [-1,1]){
        const dir=a+j*PI/4;ray(g,shift(q,dir,-8),dir,1.73,82*k,col,16);
      }
      area(g,q,'fire',4.6,2,.44,18*k);break;
    case 4:
      flare(g,q,'lock',3.81,col,.53);ray(g,p,a,1.43,204*k,col,26,true);break;
    case 5:
      g.pull=max(1.52,g.pull);g.fold(p,a,7,39*k,5,true,true);break;
    case 6:
      g.eclipse=max(g.eclipse,1.6);g.warn('moon',q.x,q.y,6.1,.34,190*k,true);break;
    case 7:
      heal(g,8);g.clearBullets(p,10);flare(g,p,'speaker',9.6,col,.63);
      slice(g,p,9.6,133*k,col);snare(g,p,10,-3);break;
  }
  g.source=old;
}

// Joint attacks use world-space hit tests. Snapshot the casting position, facing,
// colour pair and target. A swap while a sequence is live cannot retarget a salvo.
function joint(g,repeat=false){
  const c=g.band,p=g.p,old=g.source,e=nearest(g,p);
  if(!c||!e||p.hp<=0||g.state!=='play')return false;
  const {ray,slice,area,delay,snare,flare,chill}=tools;
  const q=snap(e),o=snap(p),a=angle(p,e),key=c.key;
  const [l,r]=list[key].pair.map(i=>g.constructor.heroes[i].color);
  const form=repeat?c.castForm:F.plan(g);
  const sites=form?F.trace(g,form,o,q,a,tools):null;
  const power=(g.relay?2.2:.54+.067*min(39,p.level))*(repeat?.52:1);
  const k=form?power*.38:power;
  const hit=(at,radius,damage,col,freeze=0)=>slice(g,at,radius,damage*k,col,freeze);
  const beam=(at,dir,width,n,col,d=23,pierce=false)=>ray(g,at,dir,width,n*k,col,d,pierce);
  const cut=(at,dir,n,col,width=1.28,pierce=false)=>beam(shift(at,dir,-11),dir,width,n,col,22,pierce);
  const pulse=(at,fx,size,col,dir=0,life=.68)=>flare(g,at,fx,size,col,life,{angle:dir,index:key});
  const moon=(at,size,sec,n)=>g.warn('moon',at.x,at.y,size,sec,n*k,true);
  const star=(at,size,sec,n)=>g.warn('star',at.x,at.y,size,sec,n*k,true);
  const ring=(n,fn)=>{for(let j=0;j<n;j++)fn(a+j*TAU/n,j)};
  const beats=(n,step,fn)=>{for(let j=0;j<n;j++)delay(g,step*j,()=>fn(j))};
  const current=()=>nearest(g,p)||q;
  g.source='joint';
  const reply=!repeat&&!!form&&F.commit(g,form);
  if(!repeat){
    c.castForm=form;c.answer=reply;
    g.event('joint',p,{key,hero:g.hero,partner:c.team[1-c.active],color:l,other:r,tx:q.x,ty:q.y,angle:a,form,sites,reply,end:reply?c.forge.end:0});
    g.clearBullets(o,7.5);
  }
  // A small first hit protects the visible lock from empty casts if the
  // targeted enemy drops before the first moving wave arrives.
  if(form)F.execute(g,form,o,q,a,sites,tools,power,reply,repeat);
  pulse(q,'seal',3.3,l,a,.43);hit(q,3.2,43,l);
  switch(key){
    case 0:
      beats(8,.15,j=>{
        const t=shift(q,a+j*1.46,6.5-j*.9);
        pulse(t,'blade',3.1,r,j);hit(t,3.7,98,r,.46);snare(g,q,11,1.2);
      });delay(g,1.27,()=>{pulse(q,'whale',5,l,a);hit(q,10,340,l,1.45)});break;
    case 1:
      ring(3,(t,j)=>{const v=shift(q,t,j?4.34:0);star(v,4.63,.27+j*.29,154);delay(g,.3+j*.29,()=>pulse(v,'prism',3.8,r,t))});
      delay(g,.94,()=>{pulse(q,'whale',6,l,a,1);hit(q,10,312,l,2.45)});break;
    case 2:
      pulse(o,'whale',4.3,l,a);beam(o,a,3.2,128,l);
      delay(g,.27,()=>{chill(g,q,10,1.6);cut(q,a-1.04,209,r,2.38)});
      delay(g,.6,()=>{cut(q,a+1.04,185,r,2.38);pulse(q,'bloom',6,r,a);hit(q,9,310,l)});break;
    case 3:
      area(g,q,'gravity',10,1.51,.15,268*k);
      beats(3,.36,j=>{const s=shift(o,a+PI/2,(j-1)*1.45);snare(g,q,11,1.45);beam(s,a,1.88,177,j===1?r:l,27,true)});break;
    case 4:
      beats(3,.32,j=>{const d=a+(j-1)*.4,at=shift(q,d,-6.3);
        pulse(at,'whale',3.9,l,d);cut(q,d,82,l,1.8);g.fold(at,d,5,34*k,5,true,false);
      });break;
    case 5:
      chill(g,q,9.4,2);pulse(q,'ice',7,l);
      ring(5,(u,j)=>{const t=shift(q,u,10);delay(g,.16*j,()=>{beam(t,u+PI,1,94,r,21);moon(q,5,.31,48)})});
      delay(g,1.15,()=>hit(q,9.8,147,l,1));break;
    case 6:
      beats(4,.29,j=>{const s=4+3*j;pulse(o,'speaker',s,r);g.clearBullets(o,s);hit(o,s,112,r,.62)});
      for(const v of [-1,1]){const t=shift(q,a+PI/2,8*v);pulse(t,'whale',4,l,a-PI/2*v);cut(q,a+PI/2,139,l,2.86)}break;
    case 7:
      ring(3,(u,j)=>star(shift(q,u,3.2),4.2,.21+j*.19,93));
      delay(g,.74,()=>{pulse(q,'prism',5,l);ring(6,(u,j)=>beam(q,u,1.4,92,j%2?r:l,16))});break;
    case 8:
      pulse(q,'blade',7.8,r,a);cut(q,a,188,r,2.75);area(g,q,'shade',6.2,1.9,.27,53*k);
      beats(4,.32,j=>{const u=a+j*PI/2;pulse(shift(q,u,4),'blade',3.45,l,u);cut(q,u,76,l)});break;
    case 9:
      beats(8,.165,j=>{const d=a+(j%2?PI/2:-PI/2)+.23*sin(j),t=shift(q,d,8);
        pulse(t,'prism',2.4,l,d);beam(t,d+PI,1.12,64,r,18);g.crossfire(t,d+PI,2,2,21*k,6,true,true);
      });break;
    case 10:
      area(g,q,'shade',7,2.24,.38,82*k);
      for(const v of [-1,1]){const t=shift(q,a+PI*v/2,6);g.fold(t,angle(t,q),8,29*k,5,true,true)}
      delay(g,1.16,()=>{snare(g,q,10,5.5);ring(4,u=>cut(q,u,62,l))});break;
    case 11:
      ring(4,(u,j)=>{const t=shift(q,u,7);pulse(t,'prism',3,l,u);
        delay(g,.18*j,()=>{beam(t,u+PI,1.6,112,r,15);moon(t,5,.26,90)})});
      delay(g,.84,()=>{g.eclipse=max(g.eclipse,1.5);hit(q,8,303,l,1.1)});break;
    case 12:
      beats(3,.26,j=>{const v=5+j*3;pulse(o,'shield',v,l);snare(g,o,v,-1.7);hit(o,v,111,r)});
      delay(g,.9,()=>{g.clearBullets(o,17);hit(o,17,390,l);pulse(o,'speaker',13,r)});break;
    case 13:
      pulse(o,'phoenix',6.4,r,a,.95);beam(o,a,2.72,158,r,24);
      beats(5,.17,j=>{const v=shift(q,a,(j-2)*3.23);star(v,4,.33,125);area(g,v,'fire',3.6,2.1,.46,25*k)});break;
    case 14:
      snare(g,q,11,3.5);area(g,q,'gravity',9.5,1.54,.17,299*k);
      for(const v of [-1,1])beats(4,.22,j=>{const t=shift(q,a+PI/2*v,(3-j)*2.24);star(t,4,.21,97);pulse(t,'prism',2.14,v>0?l:r)});break;
    case 15:{
      const points=Array.from({length:5},(_,i)=>shift(q,a+i*TAU*2/5,6.6));
      beats(5,.17,j=>{const u=points[j],v=points[(j+1)%5],d=angle(u,v);beam(u,d,1.9,72,l,13);g.fold(u,d,2,27*k,5,true,false)});
      delay(g,.94,()=>{for(const t of points)star(t,4.6,.23,146);hit(q,7.7,313,r)});break;
    }
    case 16:
      g.eclipse=max(g.eclipse,2.6);for(const z of [-1,1])moon(shift(q,a,z*3.5),5.5,.45,152);
      beats(4,.44,j=>{for(const z of [-1,1])cut(q,a+z*(.53+j*.41),65,j%2?r:l,1.62)});break;
    case 17:
      ring(8,(d,j)=>beam(q,d,1.45,42,j%2?r:l,17));
      beats(4,.39,j=>{const t=shift(q,a+j*1.57,3.9);pulse(q,'speaker',6.4+j,r);hit(q,6.4+j,76,l);star(t,4,.21,59)});break;
    case 18:
      for(const z of [-1,1])cut(q,a+z*PI/4,135,l,1.97);
      beats(6,.18,j=>{const d=a+(j%2?1:-1)*PI/4+j*PI,t=shift(q,d,-8);pulse(t,'blade',3.35,l,d);
        beam(t,d,1.46,66,r,17);g.crossfire(t,d,2,2,29*k,6,true,true)});break;
    case 19:
      for(const side of [-1,1])delay(g,side===1?0:.68,()=>{
        const t=shift(q,a,side*6.9),d=angle(t,q);pulse(t,'phoenix',5.4,l,d);cut(q,d,134,l,2.6);
        g.fold(t,d,7,37*k,5,true,false);area(g,q,'fire',6,1.69,.45,39*k);
      });break;
    case 20:
      g.eclipse=max(g.eclipse,2.05);moon(q,7,1.18,216);
      beats(5,.17,j=>{const d=a+PI/2+.16*j;cut(shift(q,a,(j%2?-1:1)*(4-j)*1.41),d,125,l,1.86)});
      delay(g,1.07,()=>{cut(q,a,304,r,2.6,true);pulse(q,'bloom',6,l)});break;
    case 21:
      beats(7,.19,j=>{const t=shift(q,a+PI/2,(j-3)*2.8);
        pulse(t,'speaker',6.12,r);hit(t,5.86,118,r);area(g,t,'fire',3,1.67,.41,26*k)});break;
    case 22:
      area(g,q,'gravity',10.68,2.22,.15,294*k);snare(g,q,12,3.61);
      ring(4,(d,j)=>delay(g,.22*j,()=>{
        const t=shift(q,d,8.22);pulse(t,'wings',2.77,r,d);g.fold(t,d+PI,5,38*k,5,true,false);
      }));
      delay(g,1.62,()=>{pulse(q,'bloom',7.1,l);hit(q,7.1,163,r)});break;
    case 23:
      pulse(q,'lock',5.8,r,a,1.6);moon(q,4.6,.55,111);
      beats(6,.22,j=>{const t=current(),d=a+(j-3)*.12;
        cut(t,d,97,j%2?r:l,1.12,true);if(j===5)hit(t,5,98,l)});break;
    case 24:
      beats(4,.36,j=>{pulse(q,'speaker',10,r);snare(g,q,11,j%2?-1.5:4.7);hit(q,8.54,130,r);if(j===3)g.clearBullets(q,17)});
      area(g,q,'gravity',9,1.45,.1,279*k);break;
    case 25:
      beats(8,.135,j=>{
        const d=a+j*PI/4,t=shift(q,d,5.84);area(g,t,'ink',3.47,2.3,.45,24*k);moon(t,3.9,.34,96);cut(q,d,52,r,.62);
      });
      delay(g,1.4,()=>{hit(q,7.4,265,l,1.9);pulse(q,'ice',7,r)});break;
    case 26:
      for(const z of [-1,1])beats(5,.23,j=>{
        const d=a+j*.76*z+(z>0?PI:0),t=shift(q,d,5.2-j*.97);
        pulse(t,'wings',2.15,l,d);g.fold(t,d+PI,2,23*k,4,true,false);
      });
      delay(g,1.17,()=>{pulse(q,'speaker',10,r);hit(q,10,374,r)});break;
    case 27:
      beats(7,.136,j=>{const t=shift(q,a+PI/2,(j-3)*1.86);
        cut(t,a,147,j%2?r:l,1.49);moon(t,3.42,.31,41)});
      delay(g,1.14,()=>{g.eclipse=max(g.eclipse,1.85);pulse(q,'speaker',9,r);hit(q,10,260,r)});break;
  }
  g.source=old;return true;
}
const api={list,styles,finales,coda,goals,jobs,bits,total,book,normalize,double,passive,joint,setup};
globalThis.Bonds=api;
if(typeof module!=='undefined')module.exports=api;
})();
