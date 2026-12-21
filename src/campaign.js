// Persistent expedition rules. Shared by the browser and the headless regression suite.
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js');
const T=globalThis.Relay||require('./relay.js');
const B=globalThis.Bonds||require('./bonds.js'),Duo=globalThis.Concert||require('./concert.js');
const Arm=globalThis.Armory||require('./armory.js');
const Sky=globalThis.Sky||require('./sky.js');
const ZONES=[
 ['云端枢纽','SKY TERMINAL','终焉主脑',300,'#4fceff','pin','校准信标','在蓝色信标内停留 1.5 秒，释放全屏电磁脉冲。',7,'终焉主脑会展开六角雷区，向缺口冲刺。','轨道先驱'],
 ['樱岚神社','SAKURA PASS','千面天狐',155,'#ff99c8','fan','收集祈愿铃','风向周期变化。顺风追上金铃，获得短暂无敌与加速。',10,'天狐会在你两侧轮流突进，留下交叉花火。','绯樱剑舞'],
 ['霓虹港湾','NEON HARBOR','雷翼巡猎者',175,'#e690ff','chain','击破巡逻机','避开穿过码头的红色封锁线。追击带准星的巡逻机。',11,'巡猎者在远处侧移，交替释放扇形弹幕和三道平行电网。','雷鸣脉冲'],
 ['极光冰原','AURORA REACH','极昼冰冠',190,'#79f8dd','nova','点燃暖炉','靠近暖炉解除寒意并冻结周围敌人。远离热源太久会减速。',12,'冰冠会冻结脚下冰面，转移到下一座暖炉。','霜晶壁垒'],
 ['流金沙海','SOLAR RUINS','日轮守卫',205,'#ffd36b','gem','挖掘遗宝','在金色沙漏中停留 1.2 秒，获得晶核。绕开移动的流沙漩涡。',8,'守卫蓄力后冲向你所在的位置，停在轨迹两侧。','流金秘藏'],
 ['深蓝穹顶','ABYSSAL DOME','潮汐之眼',220,'#39e0ff','moon','回收氧气泡','逆流追逐蓝色气泡。氧气耗尽会持续受伤，气泡可以补氧回血。',13,'潮汐之眼掀起扩散水环，冲刺越过水环。','深海回声'],
 ['熔火铸城','EMBER FORGE','焚天巨铠',235,'#ff9558','fury','关闭熔炉阀门','冲刺穿过金色阀门，冷却全部熔池。远离冒火的地面。',10,'巨铠会连续砸出熔池，引它到场地一侧再转向。','赤炉超载'],
 ['虚数王座','ECLIPSE THRONE','零域君王',250,'#bca0ff','eclipse','守住移动光域','跟随漂移的紫色光域。圈外持续受伤，圈内累计守卫时间。',140,'君王切换前七位首领的招式，半血后额外召唤裂隙。','终焉星环']
].map(([name,en,boss,seconds,color,icon,goal,rule,need,tip,set],id)=>({name,en,boss,seconds,color,icon,goal,rule,need,tip,set,id}));
const STATS={
 damage:['全伤害','power','%'],life:['生命上限','heal',''],rate:['攻击频率','haste','%'],crit:['暴击率','crit','%'],
 area:['攻击范围','area','%'],xp:['经验获取','gem','%'],speed:['移动速度','speed','%'],armor:['伤害减免','armor','%'],
 range:['拾取范围','magnet','%'],energy:['充能效率','chain','%'],boss:['精英伤害','kill','%'],roll:['额外重抽','roll','次'],
 regen:['每秒回血','heal',''],dash:['冲刺冷却缩减','haste','%'],burst:['暴击额外伤害','crit','%'],start:['初始能量','radio','点']
};
const TALENTS=[
 ['power','功率增幅','damage',5,10],['hull','耐久装甲','life',10,10],['luck','战术推演','roll',1,5],
 ['clock','超频单元','rate',3,8],['focus','精准瞄准','crit',2,7],['learn','高速学习','xp',4,8],
 ['stride','流光步伐','speed',3,6],['coil','聚能电容','energy',5,6],['aegis','偏转护盾','armor',2,6],
 ['scope','空间透镜','area',3,6],['radar','引力天线','range',7,6],['hunt','巨兽猎手','boss',5,8]
].map(([id,name,stat,value,max])=>({id,name,stat,value,max}));
const SLOTS=[['武装','rail','damage',6],['护甲','armor','life',14],['推进器','speed','speed',5],['芯片','chip','rate',5]];
// In each template the third pick is only applied after earning nine stars.
const TACTICS=[
 ['远程续航',3,[9,11,5],'导弹负责清侧翼，轨炮打穿正面。先拿功率增幅。'],
 ['贴身冰刃',3,[6,7,14],'冲进怪群清弹，沿刃环边缘走位，优先拿超频核心。'],
 ['连爆星雨',4,[2,3,15],'并行运算增加陨星，先抢空间扩展，让爆炸叠在一起。'],
 ['樱火拔刀',1,[4,8,16],'冲刺切过敌群，转身斩击。致命演算可解锁红莲一闪。'],
 ['弹射风暴',2,[2,8,13],'多一发子弹就多一条弹射路径，搭配雷电链优先清密集怪。'],
 ['飞鹤归巢',0,[2,3,15],'纸鹤出手后向侧面跑，让折返路线穿过精英。'],
 ['满月速射',5,[1,10,13],'更快搭出超频核心和月箭，遇到密集弹幕开大减速。'],
 ['共振军团',6,[2,9,5],'并行运算增加无人机，贴近敌群攒经验，尽早觉醒引力场组合。']
];
const TIER=[['精良','#5edcff'],['史诗','#c198ff'],['传说','#ffd362']];
const SETS=[
 ['range',35,'每 12 秒全场磁吸，同时齐射 4 道轨炮。',['先驱光矛','穹顶装甲','云端飞翼','引航芯片']],
 ['crit',10,'冲刺起点和终点各爆发一次环形斩。',['樱切','花雨羽织','踏雪木屐','狐火铃']],
 ['rate',13,'每 18 次暴击向近敌放出一条连锁闪电。',['电弧枪','霓虹外套','雷翼','脉冲回路']],
 ['armor',9,'每 10 秒获得 15 点护盾，释放一圈冰霜。',['冰棱杖','永冻战甲','霜行靴','极光棱镜']],
 ['xp',23,'每次升级获得 4 晶核并回复 8 点生命。',['日轮刃','金沙长袍','沙海飞梭','太阳石']],
 ['energy',25,'每次释放终结技时返还 28 点能量并清除敌弹。',['潮声弓','深水服','溯流尾翼','水母灯']],
 ['boss',28,'击破精英或每击破 100 敌引发一次全屏爆破。',['熔核炮','玄铁甲','燃烧喷口','地火晶格']],
 ['damage',18,'每 14 秒开启一枚黑洞，牵引后引爆。',['虚数剑','星渊斗篷','轨道天翼','王座碎片']]
].map(([stat,value,effect,names],id)=>({stat,value,effect,names,id,...ZONES[id]}));
const GEAR=SETS.flatMap(set=>SLOTS.map(([slot,icon,stat,value],i)=>({id:set.id*4+i,set:set.id,slot:i,icon,stat,value,name:set.names[i],secondary:set.stat,sub:[9,3,3,2,6,6,7,4][set.id]})));
const SIGILS=[
 ['先发制人','power','全伤害 +14%，生命上限 -18。',{damage:14,life:-18}],
 ['满电出击','chain','开局能量充满，充能效率 +10%。',{start:80,energy:10}],
 ['双重演算','multi','开局获得 1 级并行运算，占用一个被动位。',{},0,'multi'],
 ['拾荒专家','magnet','拾取范围 +45%，经验获取 +12%。',{range:45,xp:12}],
 ['轻装滑步','speed','移速 +12%，冲刺冷却缩短 15%。',{speed:12,dash:15}],
 ['破甲弹头','kill','对精英和首领伤害 +30%。',{boss:30}],
 ['紧急护盾','armor','开局获得 30 护盾，减伤 +4%。',{armor:4}],
 ['弹幕反制','nova','每次冲刺清除附近的敌弹。',{}],
 ['精密打击','crit','暴击率 +8%，暴击额外伤害 +25%。',{crit:8,burst:25}],
 ['医疗纳米群','heal','每秒回复 0.6 点生命，生命上限 +15。',{regen:.6,life:15}],
 ['起步超频','haste','攻击频率 +12%，范围 -6%。',{rate:12,area:-6}],
 ['火力起跑','missile','开局自带 1 级蜂群导弹，占一个武器位。',{},0,'missile'],
 ['险境重生','fury','本局首次致命伤时复活，回复一半生命。',{},2],
 ['广域编译','area','范围 +20%，重抽次数 +1。',{area:20,roll:1},4],
 ['影子战姬','blade','开局自带矩阵飞刃。伊芙直接强化到 2 级。',{},6,'blade'],
 ['追星计划','star','每次升级掉落 3 颗连爆陨星。',{},9],
 ['暴走协议','twin','低于一半生命时，伤害额外 +55%。',{},12],
 ['时间折叠','eclipse','击破精英后，迟滞敌人和弹幕 5 秒。',{},15],
 ['首席指挥','cube','开局额外选一次战姬支援。',{},18],
 ['零域回响','well','每次开大向四周发射 8 束贯穿光炮。',{},21]
].map(([name,icon,desc,stats,need=0,grant],id)=>({name,icon,desc,stats,need,grant,id}));
const CONTRACTS=[
 ['蜂群','multi','普通增援 +32%','晶核 +20%',20],
 ['钢铁','armor','所有敌人生命 +35%','晶核 +25%',25],
 ['急行','speed','敌人移速 +22%','晶核 +25%',25],
 ['险命','fury','出击时生命上限 -35%','晶核 +30%',30],
 ['弹雨','chain','远程敌人射击间隔缩短 30%','晶核 +25%',25],
 ['孤注','crit','敌人伤害 +45%，停用复活','晶核 +35%',35]
].map(([name,icon,desc,extra,bonus],id)=>({name,icon,desc,extra,bonus,id}));
const DEPTHS=[
 ['常规作战','按当前战区与难度出击。'],
 ['精英异变','每位精英携带一种异变招式。结算多掉 1 件装备。'],
 ['疾影猎群','传送门召来高速猎群，会向你先前的位置冲锋。'],
 ['星火骤雨','每隔一段时间，从四面落下交错的陨星。'],
 ['临终回响','每击破 35 名小怪，留下一处延时爆炸的裂纹。'],
 ['镜像王座','两尊首领同时降临。全部击破才算通关，额外掉落确保传说品质。']
];
const ELITE_FORMS=[
 ['破阵','haste','#ffad65','短暂蓄力后沿直线突进。'],
 ['织网','chain','#ff80cb','在目标两侧架设交错光墙。'],
 ['潮音','air','#72e6ff','周期性释放扩散水环。'],
 ['召集','multi','#d4a3ff','召唤一圈高速随从。']
];
const NATIVES=[
 ['巡轨卫星','沿轨道侧移，向前方点射两枚弹丸。'],
 ['绯花灵狐','侧身绕至近处，沿花瓣轨迹突进。'],
 ['电网无人机','悬停后在脚下拉出一条预警电网。'],
 ['棱晶卫士','朝附近地面投射延迟爆裂的冰晶。'],
 ['沙海金蝎','在你附近掀起一小片流沙。'],
 ['电光水母','漂浮后释放扩散波，冲刺穿过。'],
 ['炉心自爆机','冲向近处，破坏时发生延迟爆炸。'],
 ['裂隙魔眼','旋转泼洒星弹，追踪你的走位。']
];
const EVENTS=[
 ['旋刃扫荡','blade','每次冲刺向周围打出一记圆斩。'],
 ['拾光磁场','magnet','每 8 秒吸引全场经验晶体。'],
 ['致命连锁','chain','每 24 次暴击释放一次闪电链。'],
 ['星坠仪式','star','每 6 秒召唤三颗陨星。'],
 ['应急屏障','armor','立即获得 30 护盾，每 15 秒恢复 12 点。'],
 ['风暴引擎','haste','攻击频率提升 20%，移速提升 10%。'],
 ['追魂猎手','kill','精英与首领伤害提升 40%。'],
 ['破釜沉舟','fury','立即消耗当前生命的 35%，全伤害提升 30%。'],
 ['深海共振','moon','开大时冻结附近敌人，返还 20 点能量。'],
 ['火力支票','gem','带回 45 晶核，并立即获得一次重抽。'],
 ['以战养战','heal','每击破 50 敌回复 6 生命。'],
 ['冰棱绽放','nova','受伤时自动释放冰环，短暂冻结附近小怪。']
].map(([name,icon,desc],id)=>({name,icon,desc,id}));
const CARTRIDGES=[
 ['余烬','damage',4],['不屈','life',9],['风驰','speed',4],['灵视','crit',3],['脉冲','rate',4],['洞察','xp',6],
 ['扩散','area',4],['杀意','boss',7],['闪避','dash',4],['回响','energy',6],['精校','burst',10],['磁力','range',10]
];
const int=(v,m=1e9)=>Number.isFinite(v)?Math.max(0,Math.min(m,Math.trunc(v))):0;
const list=(xs,last)=>[...new Set((Array.isArray(xs)?xs:[]).filter(k=>Number.isInteger(k)&&k>=0&&k<last))];
const fresh=()=>({schema:7,sky:Sky.book(),forge:Arm.book(),band:B.book(),vault:R.vault(),hero:4,hard:0,mute:false,reduce:false,coins:120,metal:8,stage:0,meta:{},runs:0,wins:0,best:0,record:[],
 stars:Array(8).fill(0),hardWins:Array(8).fill(0),clears:Array(8).fill(0),xp:Array(8).fill(0),trials:0,marathon:0,contracts:[],
 gear:{0:{rank:1,mod:0,lv:0},1:{rank:1,mod:1,lv:0}},wear:[0,1,-1,-1],signs:[1,3],plans:[],badges:[],kills:0,eliteKills:0,highRound:0,upgrades:0,
 bestDepth:Array(8).fill(0),selectedDepth:Array(8).fill(0),autopick:0,autoBurst:false,journeys:0,bestRoute:0});
const maxDepth=(d,z=d.stage)=>d.clears[z]?Math.min(5,d.bestDepth[z]+1):0;
const depth=(d,z=d.stage)=>Math.min(d.selectedDepth[z],maxDepth(d,z));
const totalStars=d=>d.stars.reduce((n,b)=>n+(b&1)+((b>>1)&1)+((b>>2)&1),0);
const countBits=n=>(n&1)+((n>>1)&1)+((n>>2)&1);
const maxSigns=d=>totalStars(d)>=9?3:2;
const mastery=x=>Math.min(10,Math.floor(Math.sqrt(x/45)));
const threshold=rank=>45*rank*rank;
const tierName=x=>TIER[x-1][0];
const label=(id,n)=>STATS[id][0]+' '+(n>=0?'+':'')+Number(n.toFixed(2))+STATS[id][2];
// Keep only bounded, numeric combat information. Descriptions are always
// resolved from local definitions, including for imported save files.
const SOURCES=['rail','blade','star','slash','chain','missile','nova','twin','fan','moon','bao','ult','support','extra','field','path','echo','surge','duet','counter','finale','joint','bond','coda','forge','reply','regalia','temper','vow','spire',...R.pairs.map(q=>'mix'+q.id)];
function report(raw){
  if(!raw||typeof raw!=='object')return null;
  const damage={};
  for(const key of SOURCES){
    const target=raw.damage?.[key];
    if(!target||!int(target.total))continue;
    damage[key]={total:int(target.total,1e13),boss:int(target.boss,1e13),kills:int(target.kills),hits:int(target.hits),crits:int(target.crits)};
  }
  return {damage,sky:Sky.detail(raw.sky),forge:Arm.detail(raw.forge),band:B.normalize(raw.band),relay:T.detail(raw.relay),res:R.detail(raw.res),signs:list(raw.signs,SIGILS.length).slice(0,3),gear:list(raw.gear,GEAR.length).slice(0,4),
    relics:list(raw.relics,EVENTS.length),contracts:list(raw.contracts,CONTRACTS.length).slice(0,3),ultimates:int(raw.ultimates),level:int(raw.level)};
}
function summary(g){
  return report({sky:Sky.snap(g),forge:Arm.snap(g),band:Duo.snap(g),relay:T.snap(g),res:R.snap(g),damage:g.damageLog,signs:g.signs,gear:g.gearIds,relics:g.relics,contracts:g.contracts,ultimates:g.casts,level:g.p.level});
}
function normalize(input,legacy=false){
  const d=fresh(),s=input||{};
  if(!legacy&&![3,4,5,6,7].includes(s.schema))throw new Error('需要本作的远征、共鸣或双星存档');
  if(s.schema>=4&&!legacy)d.vault=R.vault(s.vault);
  if(s.schema>=5&&!legacy)d.band=B.book(s.band);
  if(s.schema>=6&&!legacy)d.forge=Arm.book(s.forge);
  if(!legacy)d.sky=Sky.book(s.schema===7?s.sky:null,d,s.schema<7);
  if(typeof s.meta!=='object'||s.meta===null||!Number.isFinite(s.coins)||!Array.isArray(s.record))throw new Error('存档字段不完整');
  if(!legacy&&(!Array.isArray(s.stars)||s.stars.length!==8||!Array.isArray(s.wear)||!s.gear||!Array.isArray(s.xp)))throw new Error('远征记录不全');
  for(const k of ['coins','runs','wins','best','kills','eliteKills','highRound','upgrades','marathon'])d[k]=int(s[k]);
  if(legacy)d.coins=Math.min(1e9,d.coins+120);
  d.hero=int(s.hero,7);
  if(d.band.mate===d.hero)d.band.mate=d.hero===5?4:5;
  d.hard=int(s.hard,1);d.mute=s.mute===true;d.reduce=s.reduce===true;
  d.record=s.record.slice(0,12).filter(r=>r&&typeof r==='object').map(r=>({h:int(r.h,7),stage:int(r.stage,7),mode:r.mode==='超载'?'超载':'标准',t:int(r.t),k:int(r.k),win:!!r.win,quit:!!r.quit,round:int(r.round),rush:!!r.rush,...(r.tower?{tower:true}:{}),route:!!r.route,depth:int(r.depth,5),summary:report(r.summary)}));
  for(const t of TALENTS)d.meta[t.id]=int(s.meta[t.id],t.max);
  if(legacy){d.imported=true;return d}
  d.imported=!!s.imported;d.metal=int(s.metal);d.stage=int(s.stage,7);
  for(const key of ['stars','clears','xp','hardWins'])d[key]=ZONES.map(z=>int(s[key]?.[z.id],key==='stars'?7:1e9));
  d.autopick=int(s.autopick,2);d.autoBurst=s.autoBurst===true;d.journeys=int(s.journeys);d.bestRoute=int(s.bestRoute,3);
  d.bestDepth=ZONES.map(z=>int(s.bestDepth?.[z.id],5));
  d.selectedDepth=ZONES.map(z=>int(s.selectedDepth?.[z.id],maxDepth(d,z.id)));
  d.gear={};
  for(const it of GEAR){
    const g=s.gear?.[it.id];if(!g||!int(g.rank,3))continue;
    d.gear[it.id]={rank:int(g.rank,3),mod:int(g.mod,CARTRIDGES.length-1),lv:int(g.lv,8)};
  }
  const wear=xs=>SLOTS.map((_,i)=>{
    const k=xs?.[i];
    return Number.isInteger(k)&&GEAR[k]?.slot===i&&d.gear[k]?k:-1;
  });
  const signs=xs=>list(xs,SIGILS.length).filter(id=>SIGILS[id].need<=totalStars(d)).slice(0,maxSigns(d));
  d.wear=wear(s.wear);d.signs=signs(s.signs);d.contracts=list(s.contracts,CONTRACTS.length).slice(0,3);
  d.plans=Array.from({length:3},(_,i)=>s.plans?.[i]?{wear:wear(s.plans[i].wear),signs:signs(s.plans[i].signs)}:null);
  d.vault.builds=R.paths.map((p,i)=>{
    const a=s.schema>=4?s.vault?.builds?.[i]:null;
    if(!a||!Array.isArray(a.wear)||!Array.isArray(a.signs))return null;
    const echo=R.paths[a.echo],target=R.pairs[a.target];
    return {wear:wear(a.wear),signs:signs(a.signs),side:a.side===1?1:0,
      target:Number.isInteger(a.target)&&target?target.id:-1,echo:Number.isInteger(a.echo)&&echo&&echo.hero!==p.hero&&d.vault.paths[echo.id]?echo.id:-1};
  });
  d.badges=list(s.badges,BADGES.length);
  return d;
}
function gearStats(it,g,withMod=true){
  const mod=CARTRIDGES[g.mod],values={};
  const add=(key,n)=>values[key]=(values[key]||0)+n;
  add(it.stat,Math.round(it.value*(1+.38*(g.rank-1)+.15*g.lv)));
  add(it.secondary,it.sub+g.rank-1);
  if(withMod)add(mod[1],mod[2]+g.rank-1);
  return values;
}
function tactics(d,apply=false){
  const [name,set,choices,tip]=TACTICS[d.hero],stars=totalStars(d);
  const signs=choices.filter(i=>SIGILS[i].need<=stars).slice(0,maxSigns(d));
  const pieces=SLOTS.map((_,i)=>set*4+i).filter(id=>d.gear[id]);
  if(apply){
    d.signs=signs.slice();
    if(pieces.length>=2)for(const id of pieces)d.wear[GEAR[id].slot]=id;
    for(let i=0;i<4;i++){
      if(d.wear[i]>=0)continue;
      const owned=GEAR.filter(s=>s.slot===i&&d.gear[s.id]).sort((a,b)=>(d.gear[b.id].rank*10+d.gear[b.id].lv)-(d.gear[a.id].rank*10+d.gear[a.id].lv));
      if(owned.length)d.wear[i]=owned[0].id;
    }
  }
  return {name,set,signs,tip,pieces};
}
function equipment(d,wear=d.wear){
  const setCount=ZONES.map(()=>0),all={};
  const add=(key,n)=>all[key]=(all[key]||0)+n;
  for(const id of wear){
    const it=GEAR[id],g=d.gear[id];if(!it||!g)continue;
    for(const [k,n] of Object.entries(gearStats(it,g)))add(k,n);
    setCount[it.set]++;
  }
  setCount.forEach((n,i)=>{if(n>=2)add(SETS[i].stat,SETS[i].value)});
  return {setCount,all};
}
function loadout(d){
  const {all,setCount}=equipment(d);
  const add=(key,n)=>all[key]=(all[key]||0)+n;
  for(const t of TALENTS)add(t.stat,t.value*(d.meta[t.id]||0));
  for(const id of d.signs)for(const [k,n] of Object.entries(SIGILS[id].stats))add(k,n);
  const rank=mastery(d.xp[d.hero]);
  add('damage',rank*2);add('life',rank*3);
  add('start',rank>=5?15:0);add('roll',rank>=10?1:0);
  const bonus={};for(const key in STATS)bonus[key]=all[key]||0;
  return {stage:d.stage,depth:depth(d),bonus,resonance:R.profile(d),gearIds:d.wear.filter(k=>k>=0),signs:d.signs.slice(),contracts:d.contracts.slice(),sets:setCount.map((n,i)=>n>=4?i:-1).filter(i=>i>=0),rank};
}
const cost=(d,t)=>35+(d.meta[t.id]||0)*30;
function buy(d,id){
  const t=TALENTS.find(t=>t.id===id);
  if(!t||(d.meta[id]||0)>=t.max||d.coins<cost(d,t))return false;
  d.coins-=cost(d,t);d.meta[id]=(d.meta[id]||0)+1;d.upgrades++;return true;
}
const price=g=>({coins:35+g.lv*20,metal:2+g.lv});
function strengthen(d,id){
  const g=d.gear[id];if(!g||g.lv>=8)return false;
  const p=price(g);if(d.coins<p.coins||d.metal<p.metal)return false;
  d.coins-=p.coins;d.metal-=p.metal;g.lv++;d.upgrades++;return true;
}
function craft(d,id,rng=Math.random){
  const it=GEAR[id];if(!it||d.gear[id]||!d.clears[it.set]||d.coins<80||d.metal<8)return false;
  d.coins-=80;d.metal-=8;d.gear[id]={lv:0,rank:1,mod:Math.floor(rng()*CARTRIDGES.length)};return true;
}
function tune(d,id,rng=Math.random){
  const g=d.gear[id];if(!g||d.metal<3)return false;
  d.metal-=3;g.mod=(g.mod+1+Math.floor(rng()*(CARTRIDGES.length-1)))%CARTRIDGES.length;return true;
}
function promote(d,id){
  const g=d.gear[id];if(!g||g.rank===3||d.coins<125*g.rank||d.metal<12*g.rank)return false;
  d.coins-=125*g.rank;d.metal-=12*g.rank;g.rank++;d.upgrades++;return true;
}
function autoWear(d){
  const weight={damage:1,rate:1,life:.43,crit:1.2,area:.86,xp:.63,range:.18,armor:1.4,energy:.63,speed:.85,boss:.52,burst:.32,dash:.72};
  const perSlot=SLOTS.map((_,i)=>Object.keys(d.gear).map(Number).filter(k=>GEAR[k].slot===i));
  let best=-1,chosen=[];
  function next(group){
    if(group.length===4){
      const {all,setCount}=equipment(d,group);
      const value=Object.entries(all).reduce((n,[k,v])=>n+v*(weight[k]||.5),0)+(setCount.includes(4)?23:0);
      if(value>best){best=value;chosen=group}
      return;
    }
    const available=perSlot[group.length];
    for(const id of available.length?available:[-1])next([...group,id]);
  }
  next([]);d.wear=chosen;
}
function findGear(d,zone,guaranteed,rare,rng,legendary=false){
  const unseen=GEAR.filter(g=>g.set===zone&&!d.gear[g.id]);
  const id=guaranteed&&unseen.length?unseen[Math.floor(rng()*unseen.length)].id:zone*4+Math.floor(rng()*4);
  const roll=rng(),rank=legendary||roll<(rare?.23:.04)?3:roll<(rare?.78:.32)?2:1;
  const old=d.gear[id];let change='新装备',metal=0;
  if(!old)d.gear[id]={rank,lv:0,mod:Math.floor(rng()*CARTRIDGES.length)};
  else if(old.rank<rank){old.rank=rank;change='品质提升'}
  else {metal=3*rank;d.metal+=metal;change='材料 +'+metal}
  return {id,rank,change,metal};
}
const BADGES=[
 ['初次出击','play',d=>d.kills,100,65,4,'累计击破 100 敌人'],
 ['摧枯拉朽','kill',d=>d.kills,2500,85,6,'累计击破 2500 敌人'],
 ['完美行动','star',d=>d.stars.filter(s=>s===7).length,1,115,9,'同一战区拿到 3 星'],
 ['跨界旅者','pin',d=>d.clears.filter(Boolean).length,4,160,12,'通关 4 个战区'],
 ['装备收藏家','cube',d=>Object.keys(d.gear).length,12,170,15,'收集 12 件不同装备'],
 ['老练指挥','trophy',d=>d.xp.filter(x=>x>=45).length,4,140,12,'4 名战姬达到熟练度 1'],
 ['全域制霸','eclipse',d=>d.clears.filter(Boolean).length,8,330,30,'通关全部 8 个战区'],
 ['无尽火力','infinity',d=>d.highRound,4,220,15,'正式无尽进入第 4 轮'],
 ['连战连捷','fury',d=>d.marathon,8,260,25,'一次首领连战击破 8 位首领'],
 ['强敌环伺','well',d=>d.hardWins.filter(Boolean).length,3,220,16,'通关 3 个超载战区'],
 ['猎杀大师','crit',d=>d.eliteKills,80,195,11,'累计击破 80 名精英'],
 ['登峰造极','gem',totalStars,24,600,45,'集齐全部 24 颗星'],
 ['初次共鸣','chain',d=>R.catalogue(d.vault),1,90,6,'正式作战收录首个融合技'],
 ['两面开花','star',d=>d.vault.paths.filter(k=>k===3).length,1,150,12,'同一流派的双分支都通关'],
 ['八方来援','radio',d=>ZONES.filter(z=>R.need(d,z.id)).length,8,360,24,'每位战姬都解锁一个回响'],
 ['集星者','trophy',d=>d.vault.stars.filter(k=>k===7).length,1,260,21,'一场冠冕挑战集满 3 星'],
 ['破晓之誓','eclipse',d=>d.vault.stars.filter((k,n)=>n%3===2&&(k&1)).length,8,450,42,'用 8 个流派击破永夜天使'],
 ['千变万化','cube',d=>R.catalogue(d.vault),110,650,62,'收录所有定向融合技'],
 ['万象归一','badge',d=>d.vault.paths.filter(k=>k===3).length,24,750,72,'通关全部 48 个进化分支'],
 ['流派宗师','infinity',d=>d.vault.deep.filter(n=>n>=10).length,3,390,35,'3 个流派进入无尽第 10 轮'],
 ['星冠加冕','gem',d=>d.vault.stars.reduce((n,k)=>n+R.countBits(k),0),216,1200,108,'集齐全部 216 颗冠冕星'],
 ['换位高手','swap',d=>d.vault.relay.wins,1,120,10,'双星接力首次击破首领'],
 ['黄金搭档','star',d=>d.vault.relay.stars.filter(k=>k===7).length,8,350,30,'8 对搭档获得全部接力星'],
 ['星海相逢','radio',d=>d.vault.relay.stars.filter(k=>k&1).length,28,800,80,'通关全部 28 对搭档'],
 ['变奏指挥','infinity',d=>d.vault.challenges,5,200,12,'完成 5 个正式无尽轮目标'],
 ['双重奏','chain',d=>d.vault.chords.length,12,300,27,'用 12 对不同组合击破无尽首领'],
 ['全曲终章','badge',d=>d.vault.chords.length,120,1200,120,'收齐全部 120 对无尽变奏'],
 ['并肩出发','swap',d=>d.band.clears.filter(Boolean).length,1,110,10,'双人通关一个普通战区或裂隙'],
 ['绝妙拍档','chain',d=>Math.max(...d.band.best),6,180,16,'单局连续完美换人 6 次'],
 ['双星图谱','radio',d=>d.band.casts.filter(Boolean).length,28,660,62,'在正式双人作战中用过 28 种专属合击'],
 ['无尽同盟','infinity',d=>d.band.rounds.filter(n=>n>=5).length,5,460,40,'5 对搭档各击破第 5 轮无尽首领'],
 ['缔结星约','trophy',d=>B.total(d.band),112,1680,144,'收齐 28 对搭档的 112 枚羁绊徽记'],
 ['双向奔赴','swap',d=>Arm.count(d.forge,3),1,125,12,'同一配方由两人各主攻一次'],
 ['四方铸兵','star',d=>d.forge.gear.filter(Boolean).length,16,380,35,'集齐 16 件双人专属装备'],
 ['三境同行','map',d=>d.forge.journeys.filter(Boolean).length,3,275,25,'用三对搭档换人通关三境远征'],
 ['八方共鸣','fury',d=>d.forge.marathon.filter(v=>v===8).length,3,360,32,'用三对搭档换人打穿八连战'],
 ['九式俱全','chain',d=>Arm.crowns(d.forge),1,350,28,'同一对搭档点亮全部九式的双向记录'],
 ['终极共铸','trophy',d=>Arm.count(d.forge,3),252,3600,288,'让 252 张合击配方全部双向点亮'],
 ['八式破阵','fury',d=>Math.max(...d.forge.octave),8,480,38,'交替主攻，用八种合击打通破阵连战'],
 ['破阵大师','gem',d=>d.forge.octave.filter(n=>n===8).length,28,2100,188,'28 对搭档全部通关八式破阵'],
 ['初试锋芒','chain',d=>d.sky.seen.filter(Boolean).length,1,125,10,'在实战中释放一次搭档专属终式'],
 ['万象终章','star',d=>d.sky.seen.filter(Boolean).length,28,1800,180,'打出 28 对搭档的专属终式'],
 ['默契无间','radio',d=>d.sky.xp.filter(x=>x>=48).length,6,600,55,'与六对搭档成为知己'],
 ['熔炉之心','gear',d=>d.sky.used.filter(Boolean).length,8,375,28,'实战使用 8 种融合武装'],
 ['万器归一','trophy',d=>d.sky.plans.filter(Boolean).length,64,1800,180,'熔铸全部 64 种武装配方'],
 ['穿云而上','map',d=>Math.max(...d.sky.best),10,240,25,'在天塔击破第 10 层守门人'],
 ['比翼登顶','star',d=>Math.max(...d.sky.best),30,550,50,'登上双星天塔第 30 层'],
 ['天外来客','fury',d=>d.sky.secret.filter(Boolean).length,1,680,80,'挑战天外王座，击破四位首领'],
 ['寻宝大师','gem',d=>d.sky.relics.filter(Boolean).length,16,1100,88,'收集 16 件天塔遗物'],
 ['凌驾天穹','trophy',d=>Math.max(...d.sky.apex),5,2100,188,'在天阶 5 难度通关 30 层']
].map(([name,icon,progress,goal,coins,metal,desc],id)=>({name,icon,progress,goal,coins,metal,desc,id}));
function claim(d,id){
  const b=BADGES[id];if(!b||d.badges.includes(id)||b.progress(d)<b.goal)return false;
  d.badges.push(id);d.coins+=b.coins;d.metal+=b.metal;return true;
}
function settle(d,g,quit=false,rng=Math.random){
  if(g.relay)return T.settle(d,g,quit);
  if(g.tower)return globalThis.Spire.settle(d,g,quit,rng);
  const win=g.state==='win',rush=!!g.rush,inf=g.endless&&!rush,z=g.homeStage??g.stage??0;
  const route=g.route,duel=g.duel,abyss=rush||route||duel?0:g.depth||0;
  if(g.trial||g.paidFinal||g.paidStory&&!inf)return null;
  const past=g.receipt||{coins:0,metal:0,xp:0,kills:0,elites:0,gear:0};
  const lead=g.band?.team[0]??g.hero;
  const result={coins:0,metal:0,xp:0,gear:[],earned:0,first:false,stars:0,oldRank:mastery(d.xp[lead])};
  const factor=(g.difficulty?2:1)*(1+.32*abyss+(g.contracts||[]).reduce((a,id)=>a+CONTRACTS[id].bonus/100,0));
  const seconds=Math.max(0,Math.floor(g.t-(rush?300:0)+1e-7));
  const rounds=rush?g.rushWon:inf?g.round-1:0;
  const clear=!rush&&!route&&!duel&&(win||inf);
  const total={coins:Math.floor((Math.floor(g.kills/34)+g.elites*3+Math.floor(seconds/9)+(clear?65+z*6:0)+rounds*(rush?21:34)+(g.bounty||0))*factor),
    metal:Math.floor(g.elites*.66)+(clear?6+abyss*3:0)+rounds*2,
    xp:Math.floor(g.kills/42)+g.elites*4+(clear?60:0)+rounds*14,
    kills:g.kills,elites:g.elites,gear:rush?Math.floor(rounds/2):(g.elites>=1?1:0)+(clear?(abyss?2:1):0)+Math.floor(rounds/2)};
  if(duel){
    total.gear=0;total.coins+=win?75+35*duel.tier:0;total.xp+=win?58:0;total.metal+=win?12:0;
  }
  if(route){
    total.coins+=Math.floor(factor*(route.won*44+route.goals*35+(win?65:0)));
    total.metal+=route.won*5+route.goals*2;
    total.xp+=route.won*28;
    result.risk=route.path.slice(0,route.won).filter(n=>n.boon>=3).length;
    d.bestRoute=Math.max(d.bestRoute,route.won);
    if(win)d.journeys++;
    for(let i=0;i<route.won;i++){
      const n=route.path[i];
      result.gear.push(findGear(d,n.z,true,true,rng,win&&i===2));
      if(n.boon>=3)result.gear.push(findGear(d,n.z,false,true,rng));
    }
    total.gear=0;
  }
  for(const k of ['coins','metal','xp'])result[k]=Math.max(0,total[k]-past[k]);
  if(win&&!rush&&!route&&!duel){
    const bits=1+(g.objectDone?2:0)+(g.p.hp>=g.p.maxHp*.5&&!g.revived?4:0);
    const old=d.stars[z];result.stars=bits;result.first=!d.clears[z];d.stars[z]|=bits;
    result.earned=countBits(d.stars[z])-countBits(old);
    result.coins+=40*result.earned+(result.first?60:0);result.metal+=result.earned*3;
    d.clears[z]++;if(g.difficulty)d.hardWins[z]++;
    if(abyss>d.bestDepth[z]){
      d.bestDepth[z]=abyss;result.newDepth=abyss;
      result.coins+=65*abyss;result.metal+=4*abyss;
    }
  }
  for(let i=past.gear;i<total.gear;i++){
    const zone=rush?Math.min(i*2+1,7):inf?(z+1+2*(i-past.gear))%8:z;
    result.gear.push(findGear(d,zone,i===1||rush,!!(g.difficulty||i>=1||g.contracts?.length>=2),rng,win&&abyss===5&&i===total.gear-1));
  }
  result.res=R.reward(d,g,result);
  if(g.band){Duo.reward(d,g,result,win,inf);Arm.reward(d,g,result,win,inf);Sky.reward(d,g,result,win,inf)}
  if(!inf){d.runs++;if(win)d.wins++;d.record.unshift({});d.record.length=Math.min(d.record.length,12)}
  d.coins+=result.coins;d.metal+=result.metal;d.xp[lead]+=result.xp;result.rank=mastery(d.xp[lead]);
  d.best=Math.max(d.best,g.kills);d.kills+=g.kills-past.kills;d.eliteKills+=g.elites-past.elites;
  if(rush)d.marathon=Math.max(d.marathon,rounds);
  if(inf)d.highRound=Math.max(d.highRound,g.round);
  d.record[0]={h:lead,stage:z,t:seconds,k:g.kills,mode:g.difficulty?'超载':'标准',win:win||inf,quit,round:inf?g.round:rush?rounds:route?route.won:0,rush,route:!!route,depth:abyss,summary:summary(g)};
  g.receipt=total;
  if(win&&!rush&&!route)g.paidStory=true;else g.paidFinal=true;
  return result;
}
const api={ZONES,TALENTS,CONTRACTS,SIGILS,SLOTS,GEAR,TIER,SETS,STATS,EVENTS,CARTRIDGES,BADGES,DEPTHS,ELITE_FORMS,NATIVES,maxDepth,depth,
 fresh,normalize,totalStars,countBits,maxSigns,mastery,threshold,tierName,label,gearStats,tactics,equipment,loadout,cost,buy,price,strengthen,craft,tune,promote,autoWear,claim,settle,summary,report};
globalThis.Campaign=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

