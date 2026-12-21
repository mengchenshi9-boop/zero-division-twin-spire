/* The 5th slot always resolves against the unordered pilot pair.
 * Names, moves, heraldry and passive upgrades share the same 28 indices. */
(function(){
'use strict';
const T=globalThis.Relay||require('./relay.js');
const list=[
 ['逆潮轮舞','三圈鲸刃','鲸刃从两翼夹击，逆转三次切开潮心，最后一道冰环封场。','#71f6fe','逆鳞','旋刃纵横斩穿落点','护航','冲刺终点冻结 6 米，护盾 +7'],
 ['星海跃迁','陨星追鲸','三颗陨星接力追踪，巨鲸沿最后一次落点撞出冰川。','#92b4ff','彗尾','追星后鲸影直穿星核','星港','远端冻结并吸回掉落，能量 +4'],
 ['两极烬雪','冰火十字','先在强敌脚下结冰，再用十字火刀斩裂冰面，留下熔池。','#ffa272','沸腾','冰环升起两列焰柱','初雪','推散身边敌人，护盾 +12'],
 ['海眼无光','潮汐奇点','水涡牵引，横向潮墙合拢并吞弹，最后贯穿漩涡中心。','#6dd6ff','涡轮','牵引后重炮轰击强敌','深潜','冰封前方并清弹，回复 4 生命'],
 ['归帆叠浪','鹤翼返潮','扇形五羽从远处飞回，交于脚下掀起冰潮，沿途吸回掉落。','#84ffe0','叠羽','三只水鹤扫过左右翼','泊岸','冰盾回潮，护盾 +9、生命 +4'],
 ['广寒三弦','三矢逐月','三支巨箭从月牙上不同位置同时瞄准强敌，最后一箭贯甲。','#8edaff','猎潮','三道月箭夹击强敌','潮眠','月蚀延长，近身冰封并补 8 能量'],
 ['蓝鲸调频','跳跃声呐','海豚在至多四个敌人间跳跃，声呐清弹，最后从脚下震出回声。','#64f8fd','鲸歌','沿最近声源连震两次','气泡','弹幕清空后护盾 +8、能量 +3'],
 ['折星万华','分光陨雨','星核沿三角镜面分光，三次折射穿心，碎星同时溅落。','#dcabff','透镜','在双星间再射三束镜光','星砂','两处落点冻结，生命 +5'],
 ['六刃业莲','灼热绞杀','六把红莲刃逐片合拢，中心持续燃烧，最后一刀震退残敌。','#ff7d83','莲心','刃影点燃敌人脚下','绯纱','留下冻刃，护盾 +6 并吸回掉落'],
 ['百镜弹返','清弹反射','粉碎周身弹幕，从四面镜中反射破甲弹，清弹越多反射越强。','#f6bc79','碎镜','五枚折射弹贯甲追击','棱壁','清空 12 米弹幕，获得 16 护盾'],
 ['千羽风眼','双旋风暴','两道纸旋风从侧翼向内卷，持续绞杀风眼 2 秒。','#8dffcf','羽阵','一圈纸刃落在前线','风障','纸翼向外推开敌人，能量 +5'],
 ['镜月重圆','两重月印','双镜复写月箭。第一击定身，第二击追击当前最强敌人，返还能量。','#a095ff','拂月','两面月印再次交叉照射','镜湖','月蚀 2 秒，护盾 +8'],
 ['绝对音域','护盾反震','奏响三层音墙，补盾清弹。末拍按当前护盾强化区域反震。','#73f5db','强拍','以当前护盾驱动声爆','休止','再补 14 护盾，清弹并冻结敌人'],
 ['天火涅槃','焚星长廊','火凤正反两次飞越陨坑，留下三段焚烧带，回程时恢复生命。','#ff9863','红移','火凤沿途点亮一列焰星','余焰','恢复 9 生命和 6 能量'],
 ['引力双生','恒星对撞','两颗恒星逐步吞噬沿途敌群。在中心碰撞后，震出穿甲十字。','#e297ff','双核','奇点爆破后两次内爆','绕行','牵引中心冻结，吸回掉落并补 6 护盾'],
 ['天书五曜','五芒星阵','纸鹤沿五芒星轨迹切割，五个顶点同时向中央射出星芒。','#ae9cff','落笔','三角星阵压向强敌','天签','冲刺落点清弹，获得 7 能量'],
 ['逆转星漏','月蚀回溯','月蚀延时，两轮流星倒序重放，回溯至出手位置爆出冰环。','#aba1ff','流沙','交叉的两道光弧往返切割','倒影','延长月蚀并回复 6 生命'],
 ['终夜巡演','超新星四拍','四下重拍随你移动，在节拍间向八方射出星光。末拍回复能量。','#ff9bde','高音','追加一颗三重音爆弹','幕间','清弹、护盾 +10、能量 +8'],
 ['烈日决斗','拔刀对枪','两枪交错破甲，火刀随即沿斜线追击。目标生命低于一半时补一刀。','#ff7955','快拔','向最强目标追加三枪','枪幕','清弹并推开身边敌人，生命 +6'],
 ['千折不烬','纸凰重生','纸凰向外洒落六羽，再折返火海中心。恢复生命，低血量时加倍。','#ff9867','焚笺','回旋纸羽点燃前线','重生','生命低于一半时再回复 18，否则 +8 护盾'],
 ['月下居合','时停斩杀','进入月蚀，四刀在一瞬间交错，巨刃追踪补斩残血强敌。','#ec93ff','一闪','突进后月弧破甲','刀鞘','冲刺出口清弹，延长月蚀 1.5 秒'],
 ['燃点唱针','巡回火盘','两张火盘扫过两翼，沿途放出节拍脉冲，交汇处燃起一座舞台。','#ff8b9a','爆音','音场连响，附加火焰刀光','暖场','生成冰环，恢复 10 生命并磁吸'],
 ['千纸葬星','六鹤归墟','引力井吞噬弹幕，六只纸鹤逐一俯冲贯穿星核，最后绽放墨莲。','#ffbc74','墨劫','墨池收拢，三道穿甲鹤羽齐射','归藏','墨池冻结并吞弹，生命 +6、护盾 +6'],
 ['一线穿月','聚焦破甲','箭与子弹沿一条轨道往返穿甲，末发瞄准强敌，精英受到追加伤害。','#ffd98a','追猎','对精英追加高威力狙击','月隐','月蚀护身，能量 +6'],
 ['零频深渊','低音坍缩','三次低频牵引交替震荡，吞掉弹幕，第四拍释放超大范围冲击。','#ffa87e','失真','低音波在敌群中心二次爆破','静默','大范围冻结并回复 5 生命'],
 ['墨月花信','霜花绽放','月光写下墨池，六朵霜花沿圆周逐一冻结爆开，花瓣回到月心。','#ceacff','飞白','月下盛开四朵墨花','凝露','全屏磁吸，能量 +6、护盾 +7'],
 ['锦鲤天河','双鱼洄游','双鱼分左右游过八个浪点，归来时恢复生命与护盾并吸取掉落。','#ffe391','跃门','双鱼左右冲击，末端爆破','丰年','恢复 12 生命并追加 10 护盾'],
 ['月琴终章','七弦齐鸣','七道琴弦从两边拨向中心，弦音清弹，合奏时进入月蚀并回能。','#eb9ffb','拨弦','五弦交错切过强敌','摇篮','近身冻结，获得 12 能量和 8 护盾']
].map(([name,role,desc,color,attack,a,defend,b],key)=>({key,id:4,name,role,desc,color,attack,a,defend,b,pair:T.pairs[key]}));
const {PI,min,max,atan2}=Math,U=2*PI;
const aim=(o,q)=>atan2(q.y-o.y,q.x-o.x);
function gain(g,shield=0,heal=0,energy=0){
  g.shield=min(75,g.shield+shield);const p=g.p;
  if(p.hp>0)p.hp=min(p.maxHp,p.hp+heal);
  p.energy=min(100,p.energy+energy);
}
function marks(g,key,o,q,a,kit,s){
  const {flare,snap,offset:step,slice,ray,snare,area,delay}=kit,col=list[key].color;
  const pulse=(p,r,n,z=0)=>slice(g,p,r,n*s,col,z);
  const cut=(p,d,n,w=1.2,pierce=false,reach=11)=>ray(g,step(p,d,-reach),d,w,n*s,col,reach*2,pierce);
  const show=(p,id,r,d=a)=>flare(g,p,id,r,col,.68,{angle:d,index:key});
  const field=(p,id,r,t,n)=>area(g,p,id,r,t,.33,n*s,{path:-1,fork:-1});
  const track=()=>kit.spots(g,1,g.p,30)[0];
  const focus=()=>snap(track()||q);
  const each=(n,dt,fn,wait=0)=>{for(let i=0;i<n;i++){const t=wait+dt*i;t?delay(g,t,()=>fn(i)):fn(i)}};
  const side=(d,r,p=q)=>step(p,a+d*PI/2,r);
  const shot=(n,from=o,boss=1,low=1)=>{
    const e=track();if(!e)return;
    flare(g,from,'lance',1.25,col,.28,{x2:e.x,y2:e.y});
    show(e,'lock',2.6);g.hit(e,n*s*(e.elite?boss:1)*(e.hp<e.maxHp/2?low:1),col,true,true);
  };
  const stop=t=>g.eclipse=max(t,g.eclipse);
  const pull=()=>g.pull=max(g.pull,2.4);
  return {pulse,cut,show,field,track,focus,each,side,shot,stop,pull,col};
}
function cast(g,v,origin,lock,dir,points,kit,s){
  const key=g.band.key,f=g.band.forge;
  f.odes=(f.odes||0)+1;
  const {delay,snap,offset:step,snare,flare}=kit;
  delay(g,1.03,()=>{
    const o=snap(g.p),q=snap(kit.spots(g,1,o,29)[0]||lock),a=aim(o,q)||dir;
    const {pulse,cut,show,field,focus,each,side,shot,stop,pull,col}=marks(g,key,o,q,a,kit,s);
    const center=[4,6,9,12,17,24,26].includes(key)?o:q;
    const echo=globalThis.Sky.reprise(g);
    g.event('answerHit',center,{color:col,key,end:4,angle:a,ox:o.x,oy:o.y,echo});
    const around=(i,n,r,p=q)=>step(p,a+U*i/n,r);
    const wing=(p,d,n)=>{show(step(p,d,-7),'wings',2.75,d);cut(p,d,n,1.42,true)};
    switch(key){
      case 0:
        each(3,.2,i=>{const d=a+i*PI/3;show(q,i?'blade':'whale',5,d);cut(q,d,79,1.94)});
        delay(g,.58,()=>pulse(q,7,112,1.35));break;
      case 1:
        each(3,.21,i=>{const p=focus();show(p,'star',4.3);pulse(p,4.4,66);
          if(i===2){show(p,'whale',7);pulse(p,8,143,1.35)}});
        break;
      case 2:
        pulse(q,7.7,68,1.6);
        each(2,.23,i=>cut(q,a+i*PI/2,81,2.21),.18);
        delay(g,.56,()=>field(q,'fire',5,1.7,21));break;
      case 3:
        field(q,'gravity',7.4,.92,89);snare(g,q,13,4);
        each(4,.13,i=>{for(const j of [-1,1]){const p=side(j,6-i*2);g.clearBullets(p,4);cut(p,a,32,1.85)}});
        delay(g,.62,()=>cut(q,a+PI/2,158,2.45,true,15));break;
      case 4:
        pull();each(5,.075,i=>wing(o,a+PI+(i-2)*.41,45));
        delay(g,.53,()=>pulse(o,10,141,1.21));break;
      case 5:
        each(3,.12,i=>{const p=focus(),d=a+(i-1)*.53;show(p,'moon',5,d);cut(p,d,109+i*10,1.65,i===2,16)});
        break;
      case 6:{
        const xs=[...new Set(kit.spots(g,4,o,25))].map(snap);
        let from=o;
        each(xs.length,.145,i=>{const p=xs[i];show(p,'whale',3,aim(from,p));g.clearBullets(p,5);
          flare(g,from,'jet',1,col,.32,{x2:p.x,y2:p.y});pulse(p,4.2,98+Math.floor(104/xs.length));from=p});
        delay(g,.17*xs.length,()=>{show(o,'speaker',10);pulse(o,10,108)});break;
      }
      case 7:
        each(3,.16,i=>{const p=around(i,3,6);show(p,'prism',3.65);cut(q,aim(p,q),83,1.5);
          delay(g,.21,()=>pulse(p,5.3,64))});
        delay(g,.54,()=>pulse(q,5,112));break;
      case 8:
        field(q,'fire',3.9,1.9,16);
        each(6,.088,i=>{const d=a+U*i/6;show(around(i,6,4.1),'blade',3.21,d);cut(q,d,44,1.2,false,8)});
        delay(g,.6,()=>snare(g,q,9,-2.85));break;
      case 9:{
        const before=g.shots.length;g.clearBullets(o,16);
        const bonus=min(8,before-g.shots.length)*4;
        each(4,.15,i=>{const p=around(i,4,6,o);show(p,'prism',3);shot(78+bonus,p)});break;
      }
      case 10:
        each(3,.18,i=>{for(const d of [-1,1]){
          const p=side(d,7-3*i);show(p,'wings',4.2,a+i);snare(g,p,7,3);pulse(p,4.5,43)
        }});
        delay(g,.41,()=>field(q,'shade',5.1,2,24));break;
      case 11:
        show(q,'moon',5.6);pulse(q,6.5,139,1.8);cut(q,a,54);
        delay(g,.6,()=>{const p=focus();show(p,'prism',5.6);cut(p,aim(g.p,p),143,2.11,true);gain(g,0,0,12)});break;
      case 12:
        each(3,.235,i=>{const r=5+3*i;show(g.p,'shield',r);gain(g,6);
          g.clearBullets(g.p,r);pulse(g.p,r,i===2?120+g.shield*1.9:49,.52)});break;
      case 13:
        each(2,.44,i=>{const d=a+i*PI;show(step(q,d,-7),'phoenix',6,d);cut(q,d,91,2.53);if(i)gain(g,0,9)});
        each(3,.125,i=>field(step(q,a,5*(i-1)),'fire',3.25,1.66,25));break;
      case 14:
        each(4,.12,i=>{for(const j of [-1,1]){
          const p=step(q,a,j*(9-3*i));show(p,'star',3);snare(g,p,6.8,3);pulse(p,3.71,37)
        }});
        delay(g,.46,()=>{cut(q,a+.78,87,2,true);cut(q,a-.78,87,2,true);pulse(q,7,48)});break;
      case 15:
        each(5,.108,i=>{const p=around(2*i,5,7),d=around(2*i+2,5,7);
          show(p,'wings',2.5);kit.ray(g,p,aim(p,d),1.04,38*s,col,13.8)});
        delay(g,.62,()=>each(5,0,i=>cut(q,a+U*i/5,61,1.15,false,7.5)));break;
      case 16:
        stop(2.7);each(6,.132,i=>{const p=points[i<3?i:5-i];show(p,'star',4.3);pulse(p,4.65,46)});
        delay(g,.87,()=>pulse(origin,11,138,1.75));break;
      case 17:
        each(4,.195,i=>{show(g.p,'speaker',5+i);pulse(g.p,6+i,48);cut(g.p,a+i*PI/4,42,1.7);
          if(i===3)gain(g,0,0,16)});break;
      case 18:
        each(2,.124,i=>shot(89,side(i?1:-1,6)));delay(g,.33,()=>{const p=focus();
          cut(p,a+.75,137,2.6);const e=kit.spots(g,1,g.p,30)[0];if(e&&e.hp<e.maxHp/2)cut(e,a-.75,124,2.4,true)});
        break;
      case 19:
        show(q,'phoenix',5);each(6,.068,i=>wing(q,a+i*U/6,34));
        delay(g,.63,()=>{field(q,'fire',6.5,1.84,22);gain(g,0,g.p.hp<g.p.maxHp*.5?20:10)});break;
      case 20:
        stop(2.05);each(4,.085,i=>cut(q,a+(i-1.5)*.58,49,1.78));
        delay(g,.54,()=>{show(focus(),'blade',6);shot(139,g.p,1,1.87)});break;
      case 21:
        each(5,.117,i=>{for(const j of [-1,1]){
          const p=side(j,8-i*2);show(p,'speaker',3.24);pulse(p,4.15,42)
        }});delay(g,.57,()=>field(q,'fire',6.68,1.89,19));break;
      case 22:
        snare(g,q,13,5);field(q,'gravity',8.5,.88,72);g.clearBullets(q,12);
        each(6,.11,i=>wing(q,a+i*U/6,37),.08);
        delay(g,.84,()=>{show(q,'petal',7);pulse(q,7,89,.85)});break;
      case 23:
        each(3,.193,i=>cut(q,a+PI*(i%2),72,1.65,true,16));delay(g,.69,()=>shot(102,g.p,1.96));break;
      case 24:
        each(4,.202,i=>{const r=9+i*1.8;snare(g,o,r,i===1?-2.1:4.5);g.clearBullets(o,r);
          show(o,'speaker',r);pulse(o,r,i===3?143:48)});break;
      case 25:
        field(q,'ink',6,2.14,18);show(q,'moon',6);
        each(6,.09,i=>{const p=around(i,6,4.1);show(p,'petal',3.61);pulse(p,3.3,56,1.15);cut(q,aim(p,q),34,.81,false,5)});
        break;
      case 26:
        each(4,.189,i=>{for(const d of [-1,1]){
          const p=around(d*i+d*.5,8,3.91,o);show(p,'whale',3.5);pulse(p,4.72,39)
        }if(i===3){gain(g,13,13);pull()}});break;
      case 27:
        each(7,.103,i=>{const p=side(i%2?1:-1,6-Math.floor(i/2)*2);
          g.clearBullets(p,4);cut(p,a,87,1.82,true,14);if(i===6){stop(2.1);gain(g,0,0,14);pulse(q,9,119,.65)}});
        break;
    }
  });
}

// Passive upgrades fire on the original trait's trigger. Tier III adds a
// heavier accent without removing the choice of stance.
function rise(g,kit,o,q,a){
  const c=g.band,f=c.forge;
  if(!f?.vow||g.relay||g.drill||f.nextVow>g.t)return;
  const key=c.key,offense=f.vow===1,deep=f.kin>=3,old=g.source;
  f.nextVow=g.t+(deep?2.35:3.45);f.vows=(f.vows||0)+1;
  g.source='vow';
  const {pulse,cut,show,field,each,side,shot,stop,pull,col}=marks(g,key,o,q,a,kit,(.52+.044*min(40,g.p.level))*(deep?1.3:1));
  const {snare,chill}=kit;
  const ice=(p,r)=>{show(p,'ice',r);chill(g,p,r,1.66)};
  const boost=(shield,life,energy)=>gain(g,shield,life,energy);
  const clear=(p,r)=>{show(p,'shield',r);g.clearBullets(p,r)};
  const dest=g.dashOrigin?kit.offset(g.dashOrigin,g.dashAngle??a,5):o;
  g.event('vow',offense?q:o,{key,attack:offense,color:offense?col:'#8adeff'});
  if(offense)switch(key){
    case 0:cut(q,a,51);cut(q,a+PI/2,51);break;
    case 1:show(q,'whale',4);cut(q,a,98,2.2);break;
    case 2:each(2,.23,i=>field(side(i?1:-1,1.7,o),'fire',4.81,1.46,13));break;
    case 3:snare(g,q,9,4);cut(q,a,98,2.1,true);break;
    case 4:each(3,0,i=>{show(q,'wings',2.5,a+i);cut(q,a+(i-1)*.6,38)});break;
    case 5:each(3,.12,i=>cut(q,a+(i-1)*.38,41,1.5));break;
    case 6:each(2,.3,i=>{show(q,'speaker',5+i);pulse(q,5+i,51)});break;
    case 7:each(3,.11,i=>cut(q,a+i*PI/3,42));break;
    case 8:field(q,'fire',5.56,2,15);break;
    case 9:each(5,.1,i=>shot(37,kit.offset(o,a+i*U/5,4)));break;
    case 10:show(q,'blade',5);field(q,'shade',5.2,1.4,22);break;
    case 11:each(2,.13,i=>cut(q,a+(i?1:-1)*.78,72,1.41));break;
    case 12:show(o,'speaker',9);pulse(o,9,62+g.shield*1.53);break;
    case 13:show(q,'phoenix',4);each(3,.16,i=>pulse(kit.offset(q,a,(i-1)*3),4.1,47));break;
    case 14:each(2,.29,i=>pulse(q,i?4:7,52));break;
    case 15:each(3,0,i=>cut(q,a+i*PI/3,38,.93,false,6.2));break;
    case 16:each(4,.12,i=>cut(q,a+(i%2?.66:-.66),35));break;
    case 17:each(3,.23,i=>{show(q,'speaker',5.1);pulse(q,4+i,48)});break;
    case 18:each(3,.106,()=>shot(44));break;
    case 19:show(q,'wings',4);field(q,'fire',6,1.81,24);break;
    case 20:show(q,'moon',3);cut(q,a,117,1.81,true);break;
    case 21:show(o,'speaker',6);pulse(o,7,93);cut(q,a,81,2);break;
    case 22:snare(g,q,8,3);each(3,0,i=>cut(q,a+(i-1)*.51,43,1.15,true));break;
    case 23:shot(77,o,2.1);break;
    case 24:each(2,.3,i=>{show(q,'speaker',4.8+i);pulse(q,5+i,52)});break;
    case 25:each(4,.09,i=>{const p=kit.offset(q,i*PI/2,2.2);show(p,'petal',3.6);pulse(p,3.6,32)});break;
    case 26:each(2,0,i=>{cut(q,a+(i?1:-1)*.7,49);pulse(side(i?1:-1,2.7),4,39)});break;
    case 27:each(5,.06,i=>cut(q,a+(i-2)*.285,36));break;
  }else switch(key){
    case 0:ice(dest,6);boost(7);break;
    case 1:ice(q,6);pull();boost(0,0,4);break;
    case 2:snare(g,o,8,-4);boost(12);break;
    case 3:ice(q,7);clear(q,9);boost(0,4);break;
    case 4:boost(9,4);break;
    case 5:stop(3.6);ice(o,8);boost(0,0,8);break;
    case 6:boost(8,0,3);break;
    case 7:for(const p of kit.spots(g,2,o,25))ice(p,5);boost(0,5);break;
    case 8:ice(o,5);boost(6);pull();break;
    case 9:clear(o,12);boost(16);break;
    case 10:snare(g,o,8,-4);boost(0,0,5);break;
    case 11:stop(2);boost(8);break;
    case 12:boost(14);clear(o,11);ice(o,8);break;
    case 13:boost(0,9,6);break;
    case 14:ice(q,6);pull();boost(6);break;
    case 15:clear(dest,10);boost(0,0,7);break;
    case 16:stop(3.5);boost(0,6);break;
    case 17:clear(o,12);boost(10,0,8);break;
    case 18:clear(o,8);snare(g,o,8,-3);boost(0,6);break;
    case 19:if(g.p.hp<g.p.maxHp/2)boost(0,18);else boost(8);break;
    case 20:clear(dest,9);stop(g.eclipse+1.5);break;
    case 21:ice(o,9);boost(0,10);pull();break;
    case 22:ice(q,7);clear(q,10);boost(6,6);break;
    case 23:stop(1.4);boost(0,0,6);break;
    case 24:ice(o,10);boost(0,5);break;
    case 25:pull();boost(7,0,6);break;
    case 26:boost(10,12);break;
    case 27:ice(o,8);boost(8,0,12);break;
  }
  if(!offense&&deep)gain(g,4,0,3);
  g.source=old;
}
const api={list,cast,rise,gain};
globalThis.Pledge=api;if(typeof module!=='undefined')module.exports=api;
})();
