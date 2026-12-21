/* Character paths, directed weapon fusions and persistent collections.
   Pure data + rules. Independent of UI, game frame frequency and map geometry. */
(function(){
'use strict';
const ids=['rail','blade','star','slash','twin','fan','moon','bao','chain','missile','nova'];
const words=['轨炮','飞刃','陨星','拔刀','双枪','纸鹤','月弓','小队','闪电','导弹','冰环'];
const colors=['#53ccff','#65ffe0','#e5a3ff','#ff946a','#ffcf79','#c7a2ff','#74e6ff','#ff93c8','#fbd56a','#ff9766','#8cefff'];
const gemstones=['深海之心','永续之环','双星棱镜','不灭日轮','叛逆火种','蝶梦金笺','时之沙漏','心动节拍'];
// Each selection changes a combat rule at level 4 and either of two exclusive
// transformations at level 15. The partner is offered without consuming a roll.
const paths=[
 ['静海重炮','蓄力狙击','moon','静止 1.2 秒蓄满，向精英发射超宽轨炮。','远洋贯穿','重炮变为三道并行贯穿炮。','潮汐锁定','蓄力只需 0.8 秒，命中处引爆冰环。','短暂停步蓄力，开火后马上转移。'],
 ['踏浪鲸歌','冲刺清场','nova','冲刺唤出鲸潮冻结敌人，喷出追击水柱。','鲸落','终点再降下巨鲸，震碎大范围敌群。','逆流','鲸潮折返，冲刺冷却缩短 32%。','对准密集敌群冲刺，沿同一条路线收割。'],
 ['蓝鲸舰队','阵地炮台','bao','每 4 秒在脚下部署浮游炮，最多同时三座。','交叉火网','炮台向同一名精英集中贯穿射击。','移动要塞','炮台跟随移动，射击间隔缩短 35%。','绕着首领走三角，留下三座炮台集火。'],
 ['螺旋矩阵','贴身绞杀','slash','每攒 7 点发动外刃。命中 +1，每转一圈 +3。','离心切割','外刃连续扩散至远处敌人。','内环过载','只需 4 点，再向内斩一圈。','沿怪群边缘移动，让飞刃持续命中。'],
 ['镜面协议','格挡反弹','nova','每 3 秒反射敌弹，护盾冲击折射至强敌。','白镜','同时获得护盾，反射范围扩大。','碎镜','反射时向最近目标额外发出五枚镜矛。','迎向弹幕，用反射替自己清出安全区。'],
 ['多重残像','幻影游走','rail','每次冲刺留下刃影，持续旋斩 3 秒。','镜廊','终点再留一个刃影，与起点交错切割。','追光','刃影会追击精英，冲刺冷却缩短 28%。','让残像替你守住战线，再反向拉扯。'],
 ['天火星葬','连续轰炸','missile','每落下 7 颗双星陨石，召来一轮追踪火雨。','流星群','火雨散成七颗陨星，覆盖四周。','赤巨星','陨星合成一颗巨星，在同一处连爆三次。','搭配并行运算和超频核心加快落星。'],
 ['折光双子','棱镜反射','rail','每 2.8 秒在目标两侧展开棱镜，交叉扫射。','万花筒','增加垂直一对棱镜，封住四个方向。','回光','两束折光在目标处再炸开，并返还能量。','绕到敌人侧面，让交叉光束扫过整列。'],
 ['引力天体','星轨牵引','blade','两颗卫星牵引敌群，定期向外喷射星焰。','三星共舞','增加第三颗卫星，轨道向外扩张。','潮汐撕裂','卫星每 3 秒爆炸，强力拉回周围小怪。','在卫星轨道上引怪，让敌人随行星转动。'],
 ['一闪流','冲刺拔刀','blade','冲刺拔刀沿途斩击，收刀时追斩强敌。','燕返','终点向来路逆斩，再次扫过敌人。','疾风','冲刺冷却缩短 42%，击中后短暂加速。','冲刺穿过精英，主动调整下次拔刀朝向。'],
 ['不死火','浴火反击','star','每 5 秒或受伤时召唤火凤，灼烧前方并回血。','涅槃','火凤回复量翻倍，恢复少量护盾。','焚城','分出两翼火浪，向两侧再烧两条路径。','利用火凤回复近身作战，承伤也会触发。'],
 ['红莲决斗','精英斩杀','twin','拔刀叠剑痕，三痕或共鸣就绪触发十字斩。','断罪','低于半血的首领和精英受到更强斩击。','花葬','剑痕引发连锁斩，波及另外两名敌人。','贴紧首领，让每次拔刀都能叠剑痕。'],
 ['弹射狂徒','暴击跳弹','chain','每 8 次双枪暴击，再发一轮可弹射 8 次的子弹。','霹雳','跳弹额外串起闪电链。','散射','改为三路弹射，触发只需 5 次暴击。','拿致命演算加速触发，优先扑向密集敌群。'],
 ['事件视界','黑洞引爆','star','每 4 秒在精英附近生成能聚怪的奇点。','吞星','黑洞范围增加，吞掉子弹并返还能量。','坍缩','引爆时向心坍缩，随后再爆两次。','围着黑洞开火，把敌人引入爆心。'],
 ['赏金猎手','远距狙杀','moon','每 2.6 秒锁定强敌狙击，距离越远威力越大。','穿甲弹','追加一记无视首领连击减免的精确射击。','游击手','冲刺刷新狙击，开枪后短暂加速。','把敌人留在画面边缘，冲刺拉开距离。'],
 ['百鸟朝凤','纸鹤回旋','blade','每收回 6 只纸鹤，向四面放出一阵鹤群。','归巢','鹤群回收时爆发一次护身墨浪。','迁徙','每次释放更多纸鹤，四只即可再次出发。','主动侧移，让折返的纸鹤贯穿更多目标。'],
 ['墨海山河','留地控场','nova','移动每满 7 米留下墨池，减速并持续伤害。','落款','墨池消失时爆开，冻结附近敌人。','行书','每 4 米便可落墨，移动速度提升。','用走位画出环形墨阵，把敌人困在路上。'],
 ['万卷风','扇面风暴','slash','每 2.5 秒扇出三道风刃，击退被命中的小怪。','千重浪','风刃向前再推一波，扩大扇面。','折扇回锋','风刃折返穿透，吸回沿途的敌人。','正面引怪，腾出空间后转身再出扇。'],
 ['逐月穿心','蓄力连射','rail','移动蓄弓，每走 9 米释放贯穿月箭。','双弦','额外射出两道侧箭，留下月印。','天狼','只射一支巨箭，优先锁定精英并引爆。','持续横向跑动蓄弓，打向远处的精英。'],
 ['冰时领域','冻结破碎','nova','每 3 秒冻结一片敌群，随后引爆冰晶。','永昼','冰晶碎裂后再冻结一次，清除敌弹。','霜咬','额外发射六束冰锥，贯穿冻结区域。','待冰晶碎裂再冲进怪群收取经验。'],
 ['月食之雨','弹幕压制','missile','每 4 秒在敌群上方降下横向月箭雨。','弦月潮','追加一轮垂直箭雨，封住交叉区域。','缓时夜','箭雨命中时迟滞时间，持续 1.6 秒。','箭雨落下时穿过封锁线，抓时机开大。'],
 ['蜂巢编队','无人机群','missile','每 2.4 秒派飞行小队锁定三名目标俯冲。','增援','增派两架僚机，齐射更多目标。','集火口令','小队集中攻击精英，额外发射贯穿激光。','把首领留在射程内，交给小队集中火力。'],
 ['重低音','节拍爆破','chain','每 4 拍从机群发出震荡波，清除敌弹。','安可','震荡波扩散到远处，再响一次。','切分拍','每 3 拍触发，命中回复终结技能量。','优先叠攻速，用节奏稳定清弹。'],
 ['全明星','大招接力','star','每 5 秒放出星光聚束，开大立刻再奏一次。','返场','聚束返还能量，开大时再召来一轮星雨。','盛典','每次聚束都留下持续轰鸣的舞台。','攒满能量后立刻开大，带动下一轮星光。']
].map(([name,role,partner,desc,a,da,b,db,tip],id)=>({id,name,role,partner,desc,tip,hero:Math.floor(id/3),forks:[{name:a,desc:da},{name:b,desc:db}]}));
const finales=[
 ['海天一线','在瞄准线两侧筑起冰墙，向中心发射贯穿炮。'],
 ['双鲸破浪','两头巨鲸沿冲刺路线夹击，再向强敌开炮。'],
 ['深蓝齐射','三座临时炮台从目标四周开火。'],
 ['星环风暴','两轮切割以自身为中心扩散，再甩出六道刃光。'],
 ['镜中世界','清弹并用三面棱镜集中反射。'],
 ['镜像军团','在强敌身边布下两道持续旋斩的残像。'],
 ['彗星冲击','在目标及周围落下五颗连爆陨石。'],
 ['万华镜界','六座棱镜围成星阵，交错扫过中心。'],
 ['星体连珠','把敌群拉向中心，卫星同时射出引力束。'],
 ['凌空居合','锁敌一闪，沿冲刺方向连斩后回斩。'],
 ['凤凰燎原','两翼火凤夹击目标，留下燃烧地带。'],
 ['红莲处刑','在目标身上展开六道花瓣形剑痕。'],
 ['弹幕轮盘','八个方向向心开火，子弹向附近敌人弹射。'],
 ['星河倒灌','把小怪卷向强敌，在黑洞中心连爆三次。'],
 ['致命准星','锁定目标，依次打出三发穿甲狙击。'],
 ['千羽流光','由两翼放出追随自己的折返鹤群。'],
 ['墨龙过江','沿前进方向留下三道墨痕，冻结强敌周围。'],
 ['龙卷回廊','从背后扇出五道风刃，收拢沿途敌人。'],
 ['贯月长虹','五支月箭排成一线，扫过正前方。'],
 ['冰晶王座','六座冰晶先冻结再破碎，同时清除附近敌弹。'],
 ['月海潮生','三排月箭依次落下，形成宽幅轰炸带。'],
 ['蜂群突袭','六架无人机从四周俯冲，围攻首领。'],
 ['超低音炮','清除周围弹幕，三拍音浪扩张后轰向强敌。'],
 ['星光巡演','八道舞台光束向心汇合，返还 12 点能量。']
].map(([name,desc],id)=>({name,desc,id}));
const surges=[
  ['双面回路','chain','每次融合后，两件武器反向再融合一次。'],
  ['零时超频','haste','融合冷却缩短一半，本轮内持续生效。'],
  ['闪现炮击','rail','冲刺追加十字光炮，命中时穿透整个战场。'],
  ['鸣雷之心','power','每击破 35 个敌人，对周围 6 个目标落雷。'],
  ['超新星','star','终结技结束后，向外扩散两轮星爆。'],
  ['无相护盾','armor','每次融合清除身边敌弹，补充 6 点护盾。'],
  ['幻影步','speed','冲刺冷却减半，起点与终点出现刃影。'],
  ['安可协议','radio','每 7 秒随机借用其他战姬的一项回响。'],
  ['绝对零度','nova','每 4 秒在强敌脚下冻结敌群，接着炸裂。'],
  ['逆转星河','moon','每 5 秒牵引周围晶体，并引爆六枚月印。'],
  ['万刃归一','slash','每 4 秒围绕强敌布下六道刃光，向心合斩。'],
  ['星门迁跃','eclipse','冲刺留下双向星门，两端持续吸怪 2 秒再引爆。'],
  ['巡游舰队','bao','每 6 秒两座浮游炮护航，优先攻击附近敌人。'],
  ['冰火交替','fury','每 3 秒交替触发冰封与火海，冰火重叠时引爆。'],
  ['共鸣狂想','star','融合额外蓄 2 格，共鸣技发动后在敌群中连爆。'],
  ['应急播报','radio','每次开大回复 24 生命、补充 12 护盾并震碎弹幕。']
].map(([name,icon,desc],id)=>({id,name,icon,desc}));
const goals=[
  ['冲刺',7,'次'],['释放终结技',2,'次'],['移动',200,'米'],['击破',900,'敌'],['发动融合',12,'次'],['连续无伤',16,'秒']
].map(([name,need,unit],id)=>({name,need,unit,id}));
const chords=[];
for(let i=0;i<surges.length;i++)for(let j=i+1;j<surges.length;j++)chords.push([i,j]);
const chordId=(a,b)=>chords.findIndex(([i,j])=>i===Math.min(a,b)&&j===Math.max(a,b));
const emitters=['沿瞄准方向铺开三段','从三枚环绕刃向外','从三名敌人头顶落下','贴身扇面劈出三段','从目标两侧交叉','沿纸鹤来回路线','在目标身上交叉留印','由两架僚机从两翼齐射','沿三名敌人跳跃','追踪目标连续三次','从周围四个方位'];
const payloads=['发射贯穿光束','旋转切割周围敌人','召唤延迟爆炸的陨星','挥出大范围刃斩','发射连续弹射子弹','放出折返纸鹤','留下破裂的月印','发出清除敌弹的音浪','释放连锁闪电','引爆高爆弹头','扩散减速冰环'];
const stems=['轨道','旋刃','星陨','红莲','双生','流羽','月痕','蜂巢','电弧','追猎','霜环'];
const ends=['光矛','风轮','天火','拔刀','跳弹','鹤阵','月蚀','声爆','雷网','轰炸','冰封'];
const pairs=[];
for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)if(i!==j){
  const a=ids[i],b=ids[j];
  pairs.push({id:pairs.length,a,b,i,j,name:stems[i]+ends[j],desc:emitters[i]+'，'+payloads[j]+'。',color:colors[j]});
}
const find=(a,b)=>pairs.find(f=>f.a===a&&f.b===b);
const tier=(g,r)=>{const lv=Math.min(g.lv[r.a],g.lv[r.b]);return lv===6?4:lv>=5?3:lv>=3?2:1};
const guide=h=>paths.slice(3*h,3*h+3);
const together=['鲸落天幕','无穷刃界','轨道星雨','绯焰连斩','坍缩枪阵','万鹤归巢','极夜时停','全场开麦'];
const crowns=['初冕','辉冕','极冕'],bosses=['断序天使','黑曜天使','永夜天使'];
const need=(d,h)=>d.vault.paths.filter((s,i)=>s&&paths[i].hero===h).length;
const clamp=(n,max=1e9)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
const ix=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit?n:-1;
const list=(v,n)=>[...new Set((Array.isArray(v)?v:[]).filter(i=>ix(i,n)>=0))];
const pad=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const countBits=n=>(n&1)+((n>>1)&1)+((n>>2)&1);
function vault(raw){
  const s=raw||{},arr=(k,n,hi)=>pad(n,i=>clamp(s[k]?.[i],hi));
  const record={relay:(globalThis.Relay||require('./relay.js')).book(s.relay),builds:pad(24,()=>null),paths:arr('paths',24,3),book:arr('book',110,4),stars:arr('stars',72,7),times:arr('times',72,1e7),
    focus:pad(8,h=>ix(s.focus?.[h],3)),echo:pad(8,h=>ix(s.echo?.[h],24)),halo:arr('halo',8,3),targets:pad(8,h=>ix(s.targets?.[h],110)),
    chordTarget:ix(s.chordTarget,chords.length),chords:list(s.chords,chords.length),challenges:clamp(s.challenges),deep:arr('deep',24,1e6),best:arr('best',24,1e9),ranked:clamp(s.ranked),show:!!s.show};
  record.echo.forEach((k,h)=>{if(!record.paths[k]||paths[k].hero===h)record.echo[h]=-1});
  record.halo.forEach((k,h)=>{if(k&&haloMax(record,h)<k)record.halo[h]=0});
  return record;
}
const stars=(v,h)=>v.stars.slice(h*9,h*9+9).reduce((n,k)=>n+countBits(k),0);
const haloMax=(v,h)=>{const n=stars(v,h);return n>=18?3:n>=7?2:n>=1?1:0};
const fusions=g=>(g.res?.links||[]).map(q=>q.id);
const unlock=(d,i)=>d.vault.paths[i]||d.clears.some(Boolean)||d.journeys||d.marathon>=8?1:0;
const maxTier=(d,i)=>!unlock(d,i)?-1:d.vault.stars[i*3+1]&1?2:d.vault.stars[i*3]&1?1:0;
const catalogue=v=>v.book.filter(Boolean).length;
const badges=[12,36,72,110];
const bookRank=v=>badges.filter(n=>catalogue(v)>=n).length;
function profile(d){
  const v=d.vault,h=d.hero;
  return {chordTarget:v.chordTarget,branch:v.focus[h]>=0?(v.builds[h*3+v.focus[h]]?.side??-1):-1,rank:bookRank(v),target:v.targets[h],focus:v.focus[h],echo:v.echo[h],halo:v.halo[h],known:v.paths.slice(),book:v.book.slice()};
}
function detail(s){
  return {surges:list(s?.surges,surges.length).slice(0,2),challenges:clamp(s?.challenges),chords:list(s?.chords,chords.length),finals:clamp(s?.finals),duets:clamp(s?.duets),path:ix(s?.path,24),fork:ix(s?.fork,2),echo:ix(s?.echo,24),links:list(s?.links,110).slice(0,2),duel:ix(s?.duel,3),tokens:clamp(s?.tokens),injuries:clamp(s?.injuries),used:list(s?.used,110),sig:clamp(s?.sig)};
}
function snap(g){
  const r=g.res;
  return detail({surges:g.endless&&!g.rush?[r?.surge,r?.carry]:[],challenges:r?.challenges,chords:r?.chords,finals:r?.finals,duets:r?.duets,path:r?.path,fork:r?.fork,links:fusions(g),echo:r?.echo,duel:g.duel?.tier,tokens:g.duel?.taken,injuries:r?.injuries,used:r?.used,sig:r?.casts});
}
function reward(d,g,receipt){
  const v=d.vault,r=g.res;
  const gains={chords:[],links:[],newEcho:false,newFork:false,duet:false,halo:0,stars:0,earned:0,personal:false};
  if(!r||g.trial)return gains;
  if(g.endless&&!g.rush){
    v.challenges+=r.challenges;
    if(r.chords.includes(v.chordTarget))v.chordTarget=-1;
    for(const code of r.chords)if(!v.chords.includes(code)){
      v.chords.push(code);gains.chords.push(code);receipt.coins+=40;receipt.metal+=4;
    }
  }
  for(const id of r.used){
    const level=r.seen[id]||1;
    if(!v.book[id]){gains.links.push(id);receipt.coins+=30;receipt.metal+=3}
    v.book[id]=Math.max(level,v.book[id]);
  }
  const idx=r.path,win=g.state==='win';
  if(idx>=0){
    if(g.endless&&!g.rush)v.deep[idx]=Math.max(v.deep[idx],g.round);
    v.best[idx]=Math.max(v.best[idx],g.kills);
    if(win&&r.fork>=0){
      const bit=1<<r.fork;
      if(!v.paths[idx])gains.newEcho=true;
      if(!(v.paths[idx]&bit)){gains.newFork=true;receipt.coins+=80;receipt.metal+=8}
      v.paths[idx]|=bit;
      gains.duet=gains.newFork&&v.paths[idx]===3;
    }
  }
  if(!g.duel)return gains;
  const t=g.duel.tier,k=3*idx+t;
  v.ranked++;
  if(!win)return gains;
  const old=haloMax(v,g.hero);
  const flags=1+(g.t<=g.duel.par?2:0)+(r.injuries<=g.duel.limit&&!g.revived?4:0);
  gains.stars=flags;
  gains.earned=countBits(flags&~v.stars[k]);
  v.stars[k]|=flags;
  receipt.coins+=gains.earned*(100+40*t);receipt.metal+=gains.earned*(8+4*t);
  const ms=Math.ceil(g.t*1000-1e-6);
  if(!v.times[k]||ms<v.times[k]){v.times[k]=ms;gains.personal=true}
  const newHalo=haloMax(v,g.hero);
  if(old<newHalo){gains.halo=newHalo;v.halo[g.hero]=newHalo}
  return gains;
}
const api={goals,chords,chordId,paths,finales,together,surges,ids,words,colors,gemstones,emitters,payloads,pairs,find,tier,guide,crowns,bosses,vault,stars,haloMax,maxTier,profile,catalogue,badges,bookRank,detail,snap,reward,need,fusions,countBits};
globalThis.Resonance=api;
if(typeof module!=='undefined')module.exports=api;
})();

