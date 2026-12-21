/* 零域战姬 - combat, encounters and draft. Seconds, flat world X/Z using x/y.
   Rendering and effect lifetimes live outside of the simulation. */
(function () {
'use strict';

const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, atan = Math.atan2;
const dist2 = (a, b) => (a.x-b.x)**2 + (a.y-b.y)**2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const HEROES = [
  ['沧澜','DeepSeek','#29baff','rail','深海轨炮','锁定最近目标，贯穿整条路径上的敌人。','鲸落天幕','展开环形炮阵，连续扫射全场。'],
  ['伊芙','ChatGPT','#0ff0b0','blade','矩阵飞刃','飞刃环绕自身旋转，持续切割近身敌人。','无限回环','生成多重刃环，释放扩散冲击波。'],
  ['星璃','Gemini','#cb89ff','star','双星坠落','同时召唤两颗陨星，轰击敌群。','群星终曲','掀起流星雨，连续引爆大范围星陨。'],
  ['赤羽','Claude','#ff753f','slash','灼焰拔刀','朝最近敌人挥出大范围扇形斩击。','千刃焚天','在敌阵中连续发动环形焰斩。'],
  ['烬星','Grok','#ffb32f','twin','反叛双枪','双枪交火，子弹在敌人之间弹射。','奇点狂欢','黑洞牵引敌群，双枪交叉扫射。'],
  ['云笺','千问','#a991ff','fan','折纸成鹤','折扇放出纸鹤，往返穿透敌群。','千鹤归宗','纸鹤盘旋齐飞，归巢时荡开墨浪。'],
  ['月弦','Kimi','#72e3ff','moon','弦月长弓','蓄力贯穿，沿途留下延时爆裂的月印。','月之暗面','迟滞敌人与弹幕，降下月光箭雨。'],
  ['小满','豆包','#ff78ba','bao','包子小队','包子无人机环绕飞行，各自锁敌开火。','全场开麦','召集包子合唱，声浪震碎敌方弹幕。']
].map(([name,model,color,weapon,skill,skillDesc,ult,ultDesc])=>
  ({name,model,color,weapon,skill,skillDesc,ult,ultDesc}));

const ITEMS = Object.create(null);
function item(id,name,color,kind,desc,max=1) {
  return ITEMS[id]={id,icon:id,name,color,kind,desc,max,pair:''};
}
item('power','功率增幅','#ff9662','passive','所有武器和终结技伤害 +20%。',4);
item('haste','超频核心','#56dfff','passive','攻击频率和飞刃转速 +16%。',4);
item('area','空间扩展','#ad9aff','passive','扩大攻击范围和爆炸半径 15%。',3);
item('multi','并行运算','#ffcf5a','passive','额外发射 1 枚弹体或增加 1 个僚机。焰斩、冰环除外。',2);
item('crit','致命演算','#ff6b93','passive','暴击率 +12%，暴击造成双倍伤害。',4);
item('speed','流光引擎','#86f7d9','passive','移速 +12%，冲刺冷却缩短 0.35 秒。',3);
item('armor','再生装甲','#80f69b','passive','承伤降低 10%，每秒回复 0.35 生命。',3);
item('magnet','引力场','#80bcff','passive','拾取范围 +40%，获得经验 +15%。',3);
item('heal','应急修复','#6af1b2','supply','立即回复 40 生命。');
item('fury','极限过载','#fb884d','supply','本局所有伤害额外 +10%。');
item('charge','能量灌注','#6fd7ff','supply','立即获得 60 点终结技能量。');

function weapon(id,name,color,need,awaken,levels) {
  Object.assign(item(id,name,color,'weapon',levels[0],6),
    {need,pair:ITEMS[need].name,awaken,levels});
}
weapon('rail','深海轨炮','#29baff','power','鲸潮歼星炮',[
  HEROES[0].skillDesc, '追加一束穿透光炮，扩大扇面覆盖。','光束加宽，伤害大幅提升。','再追加一束光炮，缩短发射间隔。','发射重型光炮，提升穿透伤害。','同步发射平行光束，引爆命中点。']);
weapon('blade','矩阵飞刃','#0ff0b0','haste','无穷刃阵',[
  HEROES[1].skillDesc,'增加一把飞刃，提升伤害。','扩大切割范围，提升旋转速度。','飞刃再增加一把，提升伤害。','增加一把飞刃，加速连续切割。','唤醒第二层反向旋转的飞刃。']);
weapon('star','双星坠落','#cb89ff','area','星河坍缩',[
  HEROES[2].skillDesc,'额外召唤一颗陨星。','扩大爆炸半径，提升伤害。','额外召唤一颗陨星，缩短间隔。','陨星变大，爆炸伤害大幅提高。','星陨爆炸后再次引发坍缩。']);
weapon('slash','灼焰拔刀','#ff753f','crit','红莲一闪',[
  HEROES[3].skillDesc,'增加斩击距离和扇面角度。','大幅提升斩击伤害和攻速。','刀光覆盖背后，挥斩范围进一步扩大。','发动全方位圆斩，提升伤害。','每次拔刀后追加远程焰斩。']);
weapon('chain','雷电链','#ffdc5b','multi','雷暴网络',[
  '电击近敌，闪电在 4 个目标间跳跃。','多传导 2 次，提升伤害。','传导距离增加，缩短放电间隔。','再传导 2 次，提升伤害。','雷击最多跳跃 10 次，大幅提升伤害。','闪电分裂，并轰击传导路径上的重型目标。']);
weapon('missile','蜂群导弹','#ff768e','speed','极光蜂群',[
  '发射 2 枚寻敌导弹，命中后爆炸。','增加一枚导弹，提升伤害。','扩张爆炸范围，缩短发射间隔。','增加两枚导弹，提升伤害。','再发射一枚导弹，爆炸威力提升。','打出两轮弹幕，优先轰炸精英。']);
weapon('nova','冰霜脉冲','#77ecff','armor','永冻领域',[
  '向四周释放冰环，造成伤害并减速。','扩大冰环半径，提升伤害。','延长减速时间，加快脉冲频率。','大幅扩大范围，提升伤害。','冰环可短暂冻结普通敌人。','连续释放双重冰环，冻结并击碎敌群。']);

weapon('twin','反叛双枪','#ffb32f','crit','零距超新星',[
  HEROES[4].skillDesc,'每发子弹额外弹射一次。','加快连射，提升单发伤害。','弹射距离增加，追加一次弹射。','弹射次数增至 4，大幅提升伤害。','命中精英或最后一次弹射时引爆微型奇点。']);
weapon('fan','折纸成鹤','#a991ff','multi','万卷山河',[
  HEROES[5].skillDesc,'多放出 2 只纸鹤。','纸鹤飞得更远，扩大穿透范围。','每轮再增加 2 只，加快出扇。','归巢造成双倍伤害，扩大命中范围。','纸鹤折返时绽开墨花，爆炸并减速。']);
weapon('moon','弦月长弓','#72e3ff','haste','永夜溯光',[
  HEROES[6].skillDesc,'月印爆裂范围增大，提升箭伤。','加快蓄力，增加一支月箭。','箭身加宽，提升月印伤害。','三箭齐射，扩大月印爆裂范围。','追加横向月箭，月印爆裂时短暂冻结小怪。']);
weapon('bao','包子小队','#ff78ba','magnet','超频直播间',[
  HEROES[7].skillDesc,'再召唤 1 台包子无人机。','子弹产生小范围声波溅射。','增加 1 台无人机，加快节拍。','再增加 1 台，强化声波伤害。','全队同步重低音，每三拍在机群中引发共振。']);

const WEAPONS=Object.keys(ITEMS).filter(k=>ITEMS[k].kind==='weapon');
// A separate set of cards keeps a full loadout playable without displacing weapons.
// Each row follows HEROES. Cadence is measured in seconds, kills or dashes.
const ASSISTS=[
  [
    ['鲸群巡航','每 5 秒向精英方向齐射 5 束鲸炮。',5],
    ['回环防线','每 6 秒斩击身边敌人，消除近处弹幕。',6],
    ['双子星雨','每 5 秒召唤 4 颗陨星，各爆炸两次。',5],
    ['赤羽追猎','每 4 秒向精英或最近目标释放大圆斩。',4],
    ['跳弹风暴','每 4 秒齐射 4 枪，每枪弹射 5 次。',4],
    ['流云鹤阵','每 5 秒召唤一圈盘旋后归巢的纸鹤。',5],
    ['满月狙击','每 4 秒射出十字月箭，留下冰冻月印。',4],
    ['低音炮台','每 6 秒震碎周围弹幕，回复 4 点生命。',6]
  ],[
    ['乘风破浪','冲刺时向前发射 3 道并列重炮。',-1],
    ['矩阵闪避','冲刺时展开刃环，额外无敌 0.6 秒。',-1],
    ['星火接力','每击破 45 敌，朝精英或近敌降下双星。',45],
    ['焰影突袭','冲刺起点和终点各爆发一次红莲圆斩。',-1],
    ['引力陷阱','每击破 80 敌，开启 2 秒微型黑洞。',80],
    ['踏风寄鹤','冲刺时向身后放出 9 只双倍回程纸鹤。',-1],
    ['月蚀时刻','每击破 65 敌，敌人与子弹迟滞 1.6 秒。',65],
    ['加餐时间','每击破 70 敌，吸附全场晶体并充能 10 点。',70]
  ],[
    ['深海齐射','立即放射 16 束贯穿鲸炮，并吸取全场晶体。'],
    ['重启矩阵','立即冲散弹幕，获得 4 秒无敌和 25 点能量。'],
    ['星群坍缩','立即召唤 12 颗连爆陨星，优先攻击精英。'],
    ['烈焰清算','发动全屏焰斩，对精英追加两次斩击。'],
    ['奇点引爆','开启 3 秒黑洞，终结时引爆周围敌人。'],
    ['云间茶歇','回复 40 点生命，放出 24 只盘旋纸鹤。'],
    ['长夜停摆','迟滞敌人与弹幕 6 秒，朝四周射出月箭。'],
    ['高音返场','扫清弹幕，立刻充满终结技能量。']
  ]
].flatMap((rows,mode)=>rows.map(([name,desc,every],hero)=>{
  const h=HEROES[hero];
  return {id:'help-'+hero+'-'+mode,kind:'assist',hero,mode,name,desc,icon:h.weapon,
    color:h.color,every,tag:['协战','连携','爆发'][mode],hint:mode===2?'立即释放 · 不占支援位':'持续生效 · 占 1 个支援位'};
}));
const WAVES=['信号入侵','装甲集群','弹幕封锁','超载蜂群','临界崩塌','终焉主脑'];
const ELITE_TIMES=[32,78,125,170,212,250,277];
const RUSH_TIMES=[51,109,169,225,259,290];
const ENEMY = { // radius, hp multiplier, speed, contact damage
  bug:[.41,1,1.76,9],bat:[.33,.72,3.15,8],tank:[.68,3,1.35,15],
  gun:[.48,1.5,2.1,10],native:[.76,5.6,2.75,14],elite:[1.1,1,2.45,18],boss:[1.8,1,2.95,23]
};
const EMPTY = {};
const M=globalThis.Missions||require('./missions.js');
const Spire=globalThis.Spire||require('./spire.js');
const J=globalThis.Journey||require('./journey.js');
const A=globalThis.Arts||require('./arts.js');
const Court=globalThis.Court||require('./corona.js');
const T=globalThis.Relay||require('./relay.js');
const Duo=globalThis.Concert||require('./concert.js');
class Sim {
  constructor(heroIndex=0,difficulty=0,emit=()=>{},meta={}) {
    this.hero=+heroIndex; this.difficulty=+!!difficulty;
    this.base=HEROES[this.hero];
    this.emit=emit;
    this.rand=meta.random||Math.random;
    this.baseDamage=1+.05*clamp(meta.power||0,0,5);
    this.rerolls=2+clamp(meta.luck||0,0,5);
    this.state='play';
    this.source='field';this.damageLog=Object.create(null);this.gearIds=meta.gearIds||[];this.casts=0;
    this.t=this.kills=this.elites=this.wave=this.uid=0;
    this.endless=false; this.endlessStart=this.round=this.nextBossAt=0;
    const maxHp=100+10*clamp(meta.hull||0,0,5);
    this.p={x:0,y:0,hp:maxHp,maxHp,energy:20,level:1,xp:0,next:6,dashCd:0,dashMax:3,dash:0,inv:0,angle:Math.PI/2,ult:0};
    this.enemies=[]; this.boss=null; this.drops=[]; this.shots=[]; this.warnings=[];
    this.cranes=[]; this.drones=[]; this.beat=0; this.well=null;
    this.assists=[];this.recent=[];this.pending=[];this.aidCount=0;this.eclipse=0;
    this.choices=[]; this.build=[]; this.lv=Object.create(null); this.cd=Object.create(null);
    for(const id in ITEMS) this.lv[id]=this.cd[id]=0;
    this.nextElite=this.spawn=this.phase=this.ultTick=this.ultSeq=this.pull=this.hazard=0;
    this.packIn=12; this.packCount=0; this.nextRush=0; this.lastMove=Math.PI/2;
    this.ownedWeapons=1; this.passives=0;
    M.init(this,meta);A.init(this,meta.resonance);
    this.lv[this.base.weapon]=1;
    this.build.push(this.card(this.base.weapon,1));
    this.stats();
    if(this.expedition)M.initialCards(this);
    this.groups=new Map();
    this.cells=[];
  }
  event(type,a=this.p,extra) { this.emit({type,x:a.x,y:a.y,...extra}); }
  stats(){
    const v=this.lv;
    this.dmg=this.baseDamage+.2*v.power+.1*v.fury+.05*this.aidCount;
    this.crit=.06+.12*v.crit;
    this.rate=1+.16*v.haste;
    this.area=1+.15*v.area;
    this.move=6+.72*v.speed;
    this.p.dashMax=3-.35*v.speed;
    this.reach=4.25*(1+.4*v.magnet);
    M.stats(this);A.stats(this);if(this.band)Duo.stats(this);if(this.tower)Spire.stats(this);
  }
  card(id,level) {
    const it=ITEMS[id], {name,kind,icon,color,max,pair}=it;
    const awakened=kind==='weapon' && level===6;
    let hint='';
    if(kind==='weapon'&&!awakened) {
      hint=!this.lv[it.need]&&this.passives>=5?'被动已满 · 本局最高 5 级':
        (this.lv[it.need]?'已联动 ':'联动 ')+pair+' · 5 级后可觉醒';
    } else if(kind==='passive'){
      const candidates=WEAPONS.filter(k=>ITEMS[k].need===id&&this.lv[k]<6);
      const owned=candidates.filter(k=>this.lv[k]);
      const mates=owned.length?owned:this.ownedWeapons<4?candidates:[];
      if(mates.length) hint='可觉醒 '+mates.map(k=>ITEMS[k].name).join(' / ');
    } else if(awakened) hint=name+' × '+pair;
    const tag=kind==='supply'?'补给':awakened?'觉醒':level>1?'强化':kind==='weapon'?'新武器':'新被动';
    return {id,name:awakened?it.awaken:name,kind,icon,color,level,max,pair,awakened,
      desc:it.levels?it.levels[level-1]:it.desc,tag,hint};
  }
  draft(ban=[]) {
    const bag=[],reserve=[];
    for(const id in ITEMS) {
      const it=ITEMS[id], w=it.kind==='weapon', lev=this.lv[id];
      if(lev>=it.max||it.kind==='supply'||(!lev&&(w?this.ownedWeapons>=4:this.passives>=5))) continue;
      if(w&&lev===5&&!this.lv[it.need]) continue;
      const linkage=WEAPONS.find(k=>ITEMS[k].need===id&&this.lv[k]&&this.lv[k]<6);
      const weight=w?(lev===5?1e6:lev?4.5:1.8):linkage&&!lev?2+this.lv[linkage]*1.5:lev?1.35:1;
      const entry={id,score:-Math.log(Math.max(1e-9,this.rand()))/weight};
      (ban.includes(id)?reserve:bag).push(entry);
    }
    A.focus(this,bag,ban);
    const compare=(a,b)=>a.score-b.score;
    const ranked=bag.sort(compare).concat(reserve.sort(compare));
    // Guarantee a damage option at the start. Prioritize a roll for a completed pair.
    if(this.p.level<=4 && !ranked.slice(0,3).some(c=>ITEMS[c.id].kind==='weapon')){
      const alt=ranked.findIndex(c=>ITEMS[c.id].kind==='weapon');
      if(alt>=0) ranked.unshift(...ranked.splice(alt,1));
    }
    const useSupport=this.endless||ranked.length<3||this.recent.length;
    const oldCards=this.recent.flat();
    const ordinary=useSupport?bag.filter(c=>!oldCards.includes(c.id)):ranked;
    const slots=this.endless?2:3;
    this.choices=ordinary.slice(0,Math.min(slots,3)).map(c=>this.card(c.id,this.lv[c.id]+1));
    if(this.choices.length<3)this.draftSupport(ban);
  }
  draftSupport(ban){
    const locked=new Set([...this.recent.flat(),...ban,...this.assists.map(c=>c.id)]);
    const deck=ASSISTS.filter(c=>!locked.has(c.id)).map(c=>{
      const clutch=this.p.hp<this.p.maxHp*.55&&(c.hero===5&&c.mode===2||c.hero===7&&c.mode===0);
      return {card:c,score:this.rand()*(clutch?.35:1)};
    }).sort((a,b)=>a.score-b.score);
    const chosen=[],seen=new Set();
    while(this.choices.length<3){
      const valid=deck.filter(e=>!seen.has(e.card.hero));
      const next=valid.find(e=>!chosen.some(s=>s.mode===e.card.mode))||valid[0];
      const card=next.card;
      this.choices.push(card);chosen.push(card);seen.add(card.hero);
    }
    this.recent=[...this.recent.slice(-1),this.choices.map(c=>c.id)];
  }
  reroll(){
    if(this.state!=='level'||!this.rerolls) return false;
    if(['path','fork','fusion','surge','relay','tactic'].includes(this.special))return false;
    if(this.special&&M.reroll(this))return true;
    const old=this.choices, prev=old.map(c=>c.id);
    this.draft(prev);
    if(this.choices.every(c=>prev.includes(c.id))) {
      this.choices=old;
      return false;
    }
    --this.rerolls;
    return true;
  }
  choose(index,replace=0) {
    if(this.state!=='level'||!Number.isInteger(+index)||!this.choices[index]) return false;
    const c=this.choices[index], id=c.id, p=this.p;
    if(c.kind==='relay')return T.choose(this,c);
    if(this.band&&!this.relay&&['path','fork','tactic'].includes(c.kind))return Duo.choose(this,c);
    if(['path','fork','fusion','surge'].includes(c.kind))return A.choose(this,c);
    if(c.kind==='relic')return M.take(this,c);
    if(c.kind==='assist'){
      if(c.mode!==2&&this.assists.length===6&&(!Number.isInteger(replace)||!this.assists[replace]))return false;
      if(c.mode===2)this.pending.push(c);
      else{
        if(this.assists.length===6)this.assists.splice(replace,1);
        this.assists.push({...c,until:this.t+.1,threshold:this.kills+c.every});
      }
      ++this.aidCount;
      this.event('support',p,{name:c.name,color:c.color,hero:c.hero});
    }else ++this.lv[id];
    if(c.kind==='supply'){
      if(id==='heal') p.hp=Math.min(p.maxHp,p.hp+40);
      if(id==='charge') p.energy=Math.min(100,p.energy+60);
    }else if(c.kind!=='assist'){
      if(c.level===1) {
        if(c.kind==='weapon') this.ownedWeapons++; else this.passives++;
        this.build.push(c);
      }
      this.build=this.build.map(old=>this.card(old.id,this.lv[old.id]));
    }
    this.stats();
    if(c.awakened) this.event('evolve',p,{id,name:c.name,color:c.color});
    this.choices=[]; this.state='play';this.special='';
    return true;
  }

  continueEndless(){
    if(this.state!=='win'||this.endless||this.route||this.duel||this.relay) return false;
    return this.openEndless();
  }
  startRush(octave=false){return M.startRush(this,octave)}
  startTrial(){
    if(this.t||this.trial||this.route||this.endless||this.duel||this.relay||this.state!=='play')return false;
    this.depth=0;
    this.trial=true;this.t=300;this.wave=6;
    if(this.res){this.res.nextEcho=this.t+6;this.res.prevX=this.p.x;this.res.prevY=this.p.y}
    for(const id in ITEMS)this.lv[id]=0;
    this.startSupport=false;
    const weapons=[this.base.weapon,...[
      ['chain','missile','nova'],['rail','star','chain'],['blade','chain','missile'],['blade','rail','chain'],
      ['nova','blade','missile'],['star','rail','nova'],['chain','star','nova'],['blade','chain','star']
    ][this.hero]];
    const passive=[...new Set([...weapons.map(k=>ITEMS[k].need),'power','haste','multi','area','armor'])].slice(0,5);
    const ids=[...weapons,...passive];
    for(const id of ids)this.lv[id]=ITEMS[id].max;
    this.ownedWeapons=4;this.passives=5;
    this.build=ids.map(id=>this.card(id,this.lv[id]));
    this.p.level=ids.reduce((n,id)=>n+this.lv[id],0);
    this.p.next=Math.round(6+1.8*(this.p.level-1)+.285*(this.p.level-1)**2);
    this.p.energy=100;this.stats();
    this.openEndless();
    // Give an instant support card targets on the very first frame.
    for(let j=0;j<(this.rush?0:54);j++){
      const alpha=j*2.39996,dist=5.9+(j%7)*1.17;
      this.addEnemy(j%12===0?'tank':j%5===0?'bat':'bug',cos(alpha)*dist,sin(alpha)*dist*.84);
    }
    if((!this.rush||this.band)&&this.res){const r=this.res;
      const id=r.demo?.id??(this.hero*3+(this.band?this.band.routes[0]>>1:r.focus>=0?r.focus:0));
      A.preset(this,id,r.demo?.fork??(this.band?this.band.routes[0]%2:0),r.demo?.pair??r.goal);r.showcase=true;
      if(this.band)Duo.trial(this);
      if(r.demo)return true;
    }
    this.draft();this.state='level';
    return true;
  }
  openEndless(){
    M.resetTerrain(this);
    this.endless=true; this.endlessStart=this.t; this.round=1;
    if(this.band){this.band.enteredAt=this.band.combo;this.band.signal=null;this.band.codaEnd=-1;this.band.repeatAt=0;this.band.window=-1}
    this.nextBossAt=this.t+50; this.nextEliteAt=this.t+12;
    this.boss=null;
    this.enemies.length=this.shots.length=this.warnings.length=this.cranes.length=0;
    this.well=null;
    this.packIn=.15; this.packCount=0; this.spawn=0; this.hazard=7; this.pull=2;
    this.p.hp=this.p.maxHp; this.p.inv=3; this.p.dash=this.p.dashCd=0;
    this.state='play';
    this.event('wave',this.p,{wave:6,round:1,boss:false,name:this.rush?'首领连战':'无尽挑战'});
    return true;
  }
  nextRound(){
    A.clearRound(this);if(this.band)Duo.round(this);
    ++this.round; this.boss=null;
    if(this.expedition)M.rotate(this);
    if(this.rerolls<7)this.rerolls++;
    this.nextBossAt=Math.max(this.nextBossAt,this.t+8);
    this.pull=2; this.p.inv=Math.max(1.25,this.p.inv);
    this.drop(this.p,'heal');
    this.shots=this.shots.filter(s=>s.type!=='bullet');
    this.warnings=this.warnings.filter(w=>w.type!=='danger');
    this.event('wave',this.p,{wave:6,round:this.round,boss:false,name:this.expedition?this.zone.name:'首领击破'});
  }

  step(dt,input=EMPTY){
    if(this.state!=='play'||!(dt>0)) return;
    if(this.coach?.auto)input=globalThis.Coach.drive(this);
    this.t+=dt;
    if(this.tower?.exit)return Spire.encore(this,dt);
    if(this.drill)input=Duo.drillInput(this,input);
    if(this.forgeLab)input=globalThis.Forge.direct(this,input);
    const p=this.p;
    this.eclipse=Math.max(0,this.eclipse-dt);
    this.justDashed=false;
    if(this.tower?.scale>=4)this.tower.health=p.hp;
    if(this.band)Duo.input(this,input);
    p.dashCd=Math.max(0,p.dashCd-dt);
    p.inv=Math.max(0,p.inv-dt);
    p.ult=Math.max(0,p.ult-dt);
    p.energy=Math.min(100,p.energy+dt*1.6*this.recharge);
    p.hp=Math.min(p.maxHp,p.hp+(this.lv.armor*.35+this.bonus.regen)*dt);
    const ix=input.x||0, iy=input.y||0, n=Math.hypot(ix,iy);
    this.still=n<.06&&!p.dash&&!input.dash;
    if(n>0) this.lastMove=atan(iy,ix);
    if(input.dash&&!p.dashCd) {
      p.dash=.18; p.inv=Math.max(p.inv,.38); p.dashCd=p.dashMax;
      this.dashAngle=this.lastMove;
      this.justDashed=true;this.dashOrigin={x:p.x,y:p.y};
      this.event('dash',p,{angle:this.dashAngle,color:this.base.color});
    }
    if(p.dash>0) {
      const d=Math.min(p.dash,dt)*28;
      p.x+=cos(this.dashAngle)*d; p.y+=sin(this.dashAngle)*d;
      p.dash=Math.max(0,p.dash-dt);
    } else if(n){
      const d=dt*this.move*M.speed(this)/Math.max(1,n);
      p.x+=ix*d; p.y+=iy*d;
    }
    this.source='extra';
    const cast=!!(input.ult && p.energy>=100 && !p.ult);
    if(cast){
      this.casts++;p.energy=0; p.ult=3; p.inv=Math.max(p.inv,3.18); this.ultTick=this.ultSeq=0;
      this.event('ult',p,{hero:this.hero,color:this.base.color});
      if(this.expedition)M.onUltimate(this);
    }
    this.encounter(dt,ix,iy);
    if(this.state!=='play')return;
    if(this.expedition&&!this.drill&&!this.forgeLab)M.tick(this,dt);
    if(p.hp<=0){this.state='lose';return}
    if(this.band)Duo.tick(this,dt,cast,input);
    if(this.forgeLab)return globalThis.Forge.practice(this,dt);
    A.tick(this,dt,cast);
    this.source='support';
    if(this.assists.length||this.pending.length)this.tickSupport();
    this.weapons(dt);
    this.source='ult';
    if(p.ult>0) this.ultimate(dt);
    if(this.well) this.gravity(dt);
    if(this.cranes.length) this.flyCranes(dt);
    this.projectiles(dt);
    this.moveEnemies(dt);
    if(this.drill){Duo.advanceDrill(this);return}
    if(p.hp<=0){this.state='lose';return}
    this.source='field';this.collect(dt);
    if(this.tower){Spire.limitHealing(this);return Spire.advance(this)}
    if(this.relay)return T.advance(this);
    if(this.duel){if(!this.boss.hp)this.state='win';return}
    if(this.mirror)M.checkBoss(this);
    if(this.route&&this.boss&&this.boss.hp<=0)return J.complete(this);
    if(this.rush&&this.boss&&this.boss.hp<=0)return M.nextRush(this);
    if(this.endless&&this.boss&&this.boss.hp<=0) this.nextRound();
    if(this.boss&&this.boss.hp<=0) this.state='win';
    else if((this.startSupport||this.route?.startGift)&&this.expedition)M.draftCheck(this);
    else if(A.check(this))return;
    else if(p.xp>=p.next){
      p.xp-=p.next; p.level++;
      const lv=p.level;
      p.next=Math.round(6+1.8*(lv-1)+.285*(lv-1)**2);
      this.draft(); this.state='level';
      this.event('level',p,{level:lv});
      if(this.expedition){this.source='extra';M.level(this)}
    }else if(this.expedition)M.draftCheck(this);
  }
  addEnemy(type,x,y){
    const [r,m,s,d]=ENEMY[type];
    const t=this.route?J.progress(this):Math.min(300,this.t*(this.endless?1:this.scenarioScale));
    const hpScale=this.difficulty?1.20+.0026*t:1;
    const hp=Math.round(hpScale*(type==='boss'?28500:type==='elite'?258+t*2.55+t*t*.071:
                 (12+.09*t+.00074*t*t)*m));
    const e={id:++this.uid,x,y,r,type,hp,maxHp:hp,elite:type==='elite'||type==='boss',
      speed:s*(1+t*.0019)*(1+.08*this.difficulty)*(.94+this.rand()*.12),
      damage:Math.round(d*(1+.3*this.difficulty)),angle:atan(this.p.y-y,this.p.x-x),
      hit:0,slow:0,freeze:0,cd:1+1.5*this.rand(),cycle:0,bladeAt:0,mark:0,load:0};
    if(this.endless&&!this.rush){
      const rank=Math.min(14,this.round);
      e.hp=e.maxHp=Math.round(hp*(type==='boss'?1.12+.12*rank:1+.14*rank));
      e.damage=Math.round(e.damage*(1+.075*rank));
      e.speed*=1+.018*rank;
    }
    if(this.expedition)M.prepare(this,e);
    if(this.route)J.prepare(this,e);
    this.enemies.push(e);
    return e;
  }
  endlessEncounter(dt,ix,iy) {
    const p=this.p, now=this.t+1e-8, rank=Math.min(14,this.round);
    // Only one boss can be active. Reserve three seats for a boss and two elites.
    if(!this.boss&&now>=this.nextBossAt){
      const a=this.rand()*TAU;
      this.boss=this.addEnemy('boss',p.x+cos(a)*10,p.y+sin(a)*8.5);
      this.boss.cd=1.1; this.nextBossAt=this.t+50;
      this.event('wave',p,{wave:6,round:this.round,boss:true,name:this.zone.boss+'·改'});
    }
    if(now>=this.nextEliteAt){
      this.nextEliteAt=this.t+19;
      if(this.enemies.filter(e=>e.type==='elite').length<2){
        const a=this.rand()*TAU;
        const e=this.addEnemy('elite',p.x+cos(a)*11,p.y+sin(a)*9);
        this.event('elite',e,{name:'过载执行者'});
      }
    }
    if((this.packIn-=dt)<=0){
      const pattern=this.packCount++%3, a=this.rand()*TAU;
      const n=Math.min(257-this.enemies.length,(this.boss?36:74)+2*rank);
      for(let i=0;i<n;i++){
        // Circular rush, twin flanking columns, then a wall of armored units.
        const b=pattern===0?a+TAU*i/n:pattern===1?a+Math.PI*(i%2)+.068*(i%16):a+2.7*(i%32)/32;
        const radius=pattern===0?18:18+.8*Math.floor(i/(pattern===1?16:32));
        const x=cos(b)*radius, y=sin(b)*radius*.8;
        const e=this.addEnemy(pattern===2&&i%4===0?'tank':i%3===0?'bat':'bug',p.x+x,p.y+y);
        e.speed=Math.min(8.5,Math.hypot(x,y)/(pattern===0?3.3:4.2)*(1+.018*rank));
        if(pattern===0) e.hp=e.maxHp=Math.round(e.hp*.72);
      }
      this.packIn=9.4-.18*rank;
    }
    this.spawn+=dt*(this.boss?18+.6*rank:29+rank)*(1+.1*this.difficulty)*this.density;
    while(this.spawn>=1){
      --this.spawn;
      if(this.enemies.length>=257) continue;
      const a=ix||iy?atan(iy,ix)+(this.rand()-.5)*(this.rand()<.5?2.4:TAU):this.rand()*TAU;
      const roll=this.rand();
      const type=roll<.12?'tank':roll>.74?'bat':
        roll<.19&&this.enemies.filter(e=>e.type==='gun').length<8?'gun':'bug';
      this.addEnemy(type,p.x+cos(a)*18,p.y+sin(a)*14);
    }
    if(!this.boss&&(this.hazard-=dt)<=0){
      this.hazard=7.8-1.6*this.difficulty-.16*rank;
      const a=this.rand()*TAU;
      for(let i=-3;i<=3;i++){
        this.warn('danger',p.x+3.5*i*cos(a),p.y+3.5*i*sin(a),1.94,1.16,17+rank);
        if(i&&this.round%2===0)
          this.warn('danger',p.x-3.5*i*sin(a),p.y+3.5*i*cos(a),1.94,1.49,17+rank);
      }
    }
  }
  encounter(dt,ix,iy){
    if(this.tower)return Spire.encounter(this,dt);
    if(this.drill||this.forgeLab)return;
    if(this.relay)return T.signal(this,dt);
    if(this.duel)return Court.signal(this,dt);
    if(this.route)return J.encounter(this,dt,ix,iy);
    if(this.rush)return M.rushEncounter(this,dt);
    if(this.endless) return this.endlessEncounter(dt,ix,iy);
    const p=this.p,t=this.t*this.scenarioScale;
    if(t+1e-8>=60*this.wave&&this.wave<6){
      ++this.wave;
      if(this.wave===1) {
        // A few targets already inside pickup range make every opener immediately active.
        for(let i=0;i<12;i++) {
          const a=TAU*i*.382, r=3.6+.7*i;
          this.addEnemy('bug',p.x+cos(a)*r,p.y+sin(a)*r);
        }
      } else if(this.wave===6){
        if(this.expedition)M.createFinal(this);
        else {this.boss=this.addEnemy('boss',p.x,p.y-9);this.boss.cd=1.5}
        this.pull=2;
      }
      this.event('wave',p,{wave:this.wave,name:this.wave===6?this.zone.boss:WAVES[this.wave-1]});
    }
    if(t>=ELITE_TIMES[this.nextElite]){
      const a=this.rand()*TAU, e=this.addEnemy('elite',p.x+cos(a)*10,p.y+sin(a)*8);
      this.event('elite',e,{name:e.variant?e.variant[0]+'执行者':'侵蚀执行者'});
      ++this.nextElite;
    }
    const heat=Math.min(1,t/300);
    // Six crescendos: a wider synchronized wall of low-HP enemies. Four approach
    // vectors keep a single beam from wiping them all before they enter view.
    if(t>=RUSH_TIMES[this.nextRush]){
      const width=7+4*this.nextRush++, dir=.1+this.rand()*.6;
      for(let i=0;i<width*4&&this.enemies.length<260;i++){
        const a=dir+Math.floor(i/width)*TAU/4+1.28*(i%width)/width;
        const x=cos(a)*18, y=sin(a)*14;
        const unit=this.addEnemy(i%3?'bug':'bat',p.x+x,p.y+y);
        unit.speed=Math.hypot(x,y)/(4.8-1.8*heat);
        unit.hp=unit.maxHp=Math.round(unit.hp*.7);
      }
    }
    // Alternate flanking swarms with converging rings. Tight packs reward piercing
    // attacks; widely spaced rings favor omnidirectional defenses.
    if((this.packIn-=dt*Math.sqrt(this.scenarioScale))<=0&&!this.boss){
      const n=Math.min(260-this.enemies.length,Math.floor(8+42*heat));
      const dir=this.rand()*TAU,ring=this.packCount++%3===2;
      for(let i=0;i<n;i++){
        const a=dir+(ring?TAU*i/n:(i%2)*Math.PI+(i%10)*.09);
        const radius=ring?18:18+Math.floor(i/10)*.82;
        const unit=this.addEnemy(t>58&&i%6===0?'bat':'bug',p.x+cos(a)*radius,p.y+sin(a)*radius*.8);
        unit.speed*=1.35;
      }
      this.packIn=15-6*heat;
    }
    const rate=(this.boss?12:1.42+8*heat+15*heat*heat)*(1+this.difficulty*.13);
    this.spawn+=dt*rate*this.density*this.scenarioScale**.28;
    if(this.spawn>=1){
      const base=ix||iy?atan(iy,ix):TAU*this.rand();
      while(this.spawn>=1){
        this.spawn--;
        if(this.enemies.length>=260) continue;
        const a=base+(this.rand()<.45?(this.rand()-.5)*2.8:this.rand()*TAU);
        let type='bug';
        const roll=this.rand();
        if(t>58&&roll<.105) type='tank';
        else if(t>19&&roll>.76) type='bat';
        else if(t>95&&roll>.11&&roll<.17&&this.enemies.filter(e=>e.type==='gun').length<7) type='gun';
        if(this.stage)type=M.population(this,type,roll,t);
        this.addEnemy(type,p.x+cos(a)*18,p.y+sin(a)*14);
      }
    }
    if(t>(this.difficulty?72:135) && !this.boss && ![2,6,7].includes(this.stage) && (this.hazard-=dt)<=0){
      this.hazard=8-this.difficulty*3;
      const a=this.rand()*TAU;
      for(let i=-2;i<=2;i++) this.warn('danger',p.x+i*cos(a)*3.5,p.y+i*sin(a)*3.5,1.85,1.35-.32*this.difficulty,16+4*this.difficulty);
      if(this.difficulty&&this.wave>=4){
        for(let i=-2;i<=2;i++)if(i) this.warn('danger',p.x-i*sin(a)*3.5,p.y+i*cos(a)*3.5,1.85,1.33,18);
      }
    }
  }
  moveEnemies(dt) {
    const p=this.p, list=this.enemies;
    const groups=this.groups, cells=this.cells; groups.clear();
    let count=0,used=0;
    for(const e of list) {
      if(e.hp<=0) continue;
      if(e.type==='boss') e.load*=Math.exp(-dt*4);
      e.hit=Math.max(0,e.hit-dt); e.slow=Math.max(0,e.slow-dt); e.freeze=Math.max(0,e.freeze-dt);
      let dx=p.x-e.x,dy=p.y-e.y,d=Math.sqrt(dx*dx+dy*dy);
      if(d>26 && !e.elite){
        const a=this.rand()*TAU;
        e.x=p.x+cos(a)*18;e.y=p.y+sin(a)*14;
        e.angle=a+Math.PI;
        list[count++]=e; continue;
      }
      if(d>1e-4){dx/=d;dy/=d;e.angle=atan(dy,dx);}else{dx=1;dy=0;}
      let v=e.speed*dt;
      if(this.hero===6&&p.ult>0||this.eclipse>0) v*=.15;
      if(e.elite && d>10) v+=Math.min(8,(d-10)*1.65)*dt;
      if(e.slow>0) v*=e.elite?.78:.42;
      if(e.freeze>0) v=0;
      if(e.type==='gun') v*=clamp((d-6)*1.25,-.25,1);
      else if(d<e.r+.19) v=0;
      if(!e.charging&&!(e.type==='native'&&M.nativeStep(this,e,v,dx,dy,d))&&!(e.type==='boss'&&this.expedition&&(this.duel?Court.steer(this,e,dt,d,dx,dy,v):M.bossStep(this,e,dt,d,dx,dy,v)))){e.x+=dx*v;e.y+=dy*v}

      // A sparse grid allows dense crowds without the cost of all-pairs repulsion.
      const cx=Math.floor(e.x*.625),cy=Math.floor(e.y*.625), key=cx+cy*1048576;
      for(let a=key-1048576;a<=key+1048576;a+=1048576)
        for(let b=a-1;b<=a+1;b++){
          const cell=groups.get(b); if(!cell)continue;
          for(const f of cell){
            const x=e.x-f.x,y=e.y-f.y,rr=(e.r+f.r)*.9,dd=x*x+y*y;
            if(dd>=rr*rr||dd<1e-8)continue;
            const ds=Math.sqrt(dd), k=Math.min(.22,(rr-ds)*.37)/ds;
            const frac=e.elite?.06:f.elite?.94:.5;
            e.x+=x*k*frac; e.y+=y*k*frac;
            f.x-=x*k*(1-frac); f.y-=y*k*(1-frac);
          }
        }
      let cell=groups.get(key);
      if(!cell){
        if(!cells[used])cells[used]=[];
        cell=cells[used++];cell.length=0;groups.set(key,cell);
      }
      cell.push(e);
      if(d<e.r+.43 && !e.freeze) this.hurt(e.damage);
      if((e.elite||e.type==='gun'||e.type==='native')&&!e.freeze&&!e.charging&&d<14&&(e.cd-=dt)<=0){
        this.volley(e,d);
        if(this.contracts.includes(4))e.cd*=.7;
      }
      list[count++]=e;
    }
    list.length=count;
  }
  bullet(e,a,speed,r,damage){
    this.shots.push({type:'bullet',x:e.x,y:e.y,angle:a,r,speed,damage,t:4.6});
  }
  warn(type,x,y,r,duration,damage,big=false,echo=false) {
    this.warnings.push({type,x,y,r,t:duration,max:duration,damage,big,echo,source:this.source});
  }
  volley(e,d){
    const p=this.p, a=e.angle, h=this.difficulty;
    if(e.type==='native')return M.nativeVolley(this,e,d);
    if(e.variant)return M.eliteVolley(this,e,d);
    if(this.expedition&&e.type==='boss')return this.duel?Court.volley(this,e):M.volley(this,e,d);
    if(e.type==='gun'){
      e.cd=3.2+this.rand();
      this.bullet(e,a,5.5+.55*h,.18,11+4*h);
      return;
    }
    const boss=e===this.boss, fury=boss&&e.hp<e.maxHp*.45;
    e.cd=(boss?(fury?1.3:1.95):3.3)-.22*h;
    const phase=e.cycle++%3, n=boss?16+h*4:9, dmg=(boss?16:13)+h*4;
    if(this.endless&&boss){
      const rank=Math.min(14,this.round);
      e.cd=Math.max(1,e.cd-.015*rank);
      if((phase+this.round)%3===0){
        // A second, slower spiral intersects the regular aimed waves.
        for(let i=0;i<12;i++) this.bullet(e,a+e.cycle*.24+i*TAU/12,3.15+.05*rank,.19,dmg+rank);
      }
      if(this.round>=3&&phase===2){
        for(let i=0;i<4;i++){
          const b=a+i*TAU/4;
          this.warn('danger',p.x+cos(b)*3.6,p.y+sin(b)*3.6,1.7,1.17,dmg+rank);
        }
      }
    }
    if(phase===0||fury){
      this.warn('danger',p.x,p.y,boss?2.65:2.1,1.25,dmg+5);
      if(boss){
        for(let i=0;i<6;i++){
          const b=a+i*TAU/6;
          this.warn('danger',p.x+cos(b)*5,p.y+sin(b)*5,1.95,1.5,dmg+5);
        }
      }
    }
    if(phase===1||phase===0&&boss){
      const angle=a+this.rand()*.4;
      for(let i=0;i<n;i++) this.bullet(e,angle+i*TAU/n,4.2+.6*h,.23,dmg);
    } else if(phase===2){
      const spread=(boss?4:2)+h;
      for(let i=-spread;i<=spread;i++) this.bullet(e,a+i*.19,5.6+.7*h,.21,dmg);
      if(boss&&d>4) for(let i=-3;i<=3;i++) this.bullet(e,a+(i+.5)*.19,3.7,.19,dmg);
    }
  }
  hurt(amount,fixed=false){
    const p=this.p;
    if(p.inv>0||p.hp<=0) return;
    if(this.tower&&!fixed)amount*=1+.105*this.tower.scale;
    let damage=Math.max(1,Math.round(amount*this.hitFactor*(1-this.lv.armor*.1)*Math.max(.35,1-this.bonus.armor/100)));
    if(this.tower)damage=Math.max(1,Math.round(damage*(1-.10*this.tower.boons[9])));
    const had=this.shield;
    if(this.expedition)damage=M.hurt(this,damage);
    if(this.tower){
      if(had>this.shield&&this.tower.boons[10])Spire.on(this,'block');
      damage=Spire.rescue(this,damage);
    }
    p.hp=Math.max(0,p.hp-damage); p.inv=Math.max(.75,p.inv);
    p.energy=Math.min(100,p.energy+5);
    if(damage){if(this.relay)this.relay.hits++;A.hurt(this);this.event('hurt',p,{damage})}
  }

  hit(e,base,color,big=false,armorPierce=false) {
    if(e.hp<=0||this.duel&&e===this.boss&&this.duel.locked) return;
    const exact=!!this.band&&this.source==='counter'&&armorPierce;
    const crit=!exact&&this.rand()<this.crit;
    // Concentrated fire charges the final boss's armor momentarily. The first
    // impact stays full strength, repeated hits taper off within the same volley.
    if(crit&&this.expedition)M.onCrit(this);
    A.hit(this,e,crit);
    const rage=this.signs.includes(16)&&this.p.hp<this.p.maxHp*.5?1.55:1;
    let damage=Math.round(base*this.dmg*(crit?2+this.bonus.burst/100:1)*(e.elite?this.hunt:1)*rage);
    if(this.band&&!exact)damage=Math.max(1,Math.round(damage*Duo.factor(this,crit)));
    if(this.tower&&!exact)damage=Math.max(1,Math.round(damage*Spire.factor(this,e)));
    if(exact)damage=base;
    else if(this.relay)damage=Math.round(damage*T.factor(this));
    else if(this.band&&e===this.boss&&Duo.charging(this))damage=Math.max(1,Math.round(damage*.16));
    if(e.type==='boss'){
      if(this.duel)damage*=Court.vulnerable(this);
      damage=Math.max(1,Math.round(damage/(armorPierce?1:1+e.load/1600)));
      if(this.duel)damage=Math.min(damage,Court.cap(this,e));
      if(this.octave&&!this.octave.open&&e===this.boss){
        damage=Math.min(Math.round(damage*.18),e.hp-Math.ceil(e.maxHp*.5));
        if(damage<=0)return;
      }
      if(!exact)e.load+=damage;
    }
    // Attribute only HP actually removed. Deferred effects carry their original
    // source when the projectile, mark, crane or singularity is created.
    const actual=Math.min(e.hp,damage);
    const line=this.damageLog[this.source]??(this.damageLog[this.source]={total:0,boss:0,kills:0,hits:0,crits:0});
    line.total+=actual;line.hits++;
    if(crit)line.crits++;
    if(e.type==='boss')line.boss+=actual;
    if(actual===e.hp)line.kills++;
    e.hit=.10; e.hp=Math.max(0,e.hp-damage);
    if(this.duel&&e===this.boss)Court.check(this);
    this.event('hit',e,{damage,crit,color,big});
    if(e.hp>0) return;
    this.event('kill',e,{r:e.r,elite:e.elite,color});
    ++this.kills;
    const p=this.p;
    if(this.expedition){const from=this.source;this.source='field';M.killed(this,e);this.source=from}
    if(!p.ult) p.energy=Math.min(100,p.energy+(e.elite?13:.23)*this.recharge);
    if(e.type==='boss') return;
    if(e.elite){
      ++this.elites;
      for(let i=0;i<4;i++) this.drop(e,'gem',cos(i*TAU/4),sin(i*TAU/4));
      this.drop(e,'heal',.5); this.drop(e,'magnet',-.5);
      return;
    }
    this.drop(e,(e.type==='tank'||e.type==='native'||this.rand()<.04)?'gem':'xp');
    const roll=this.rand();
    if(roll<(this.difficulty?.0018:.0035)) this.drop(e,'heal',.6);
    else if(roll>.004&&roll<.007) this.drop(e,'magnet',.6);
    else if(roll>=.007&&roll<.009) this.drop(e,'bomb',.6);
  }
  drop(e,type,dx=0,dy=0){
    this.drops.push({id:++this.uid,x:e.x+dx,y:e.y+dy,type,pulling:false,speed:0});
  }
  collect(dt){
    const p=this.p, drops=this.drops;
    let n=0;
    this.pull=Math.max(0,this.pull-dt);
    const len=drops.length;
    for(let i=0;i<len;i++){
      const d=drops[i], xp=d.type==='xp'||d.type==='gem';
      const x=p.x-d.x,y=p.y-d.y,dd=x*x+y*y;
      if(!d.pulling){
        if(dd<this.reach**2||xp&&(this.pull>0||p.level===1)) d.pulling=true;
        else if(dd>48**2||i<len-420)continue;
        else{drops[n++]=d;continue;}
      }
      const distance=Math.sqrt(dd), speed=Math.min(34,12+(d.speed+=45*dt));
      if(distance>speed*dt+.55){
        d.x+=x*speed*dt/distance; d.y+=y*speed*dt/distance;
        drops[n++]=d; continue;
      }
      if(xp&&!this.duel&&!this.relay) p.xp+=(d.type==='gem'?3:1)*(1+.15*this.lv.magnet)*this.experience*(this.endless?1:this.route?1.22:this.scenarioScale**.72);
      else if(d.type==='heal') p.hp=Math.min(p.maxHp,p.hp+26);
      else if(d.type==='magnet') this.pull=2.4;
      else if(d.type==='bomb') this.burst('bomb',p,17,175+(this.endless?Math.min(600,this.t):this.t),false,'#ffd85c',true);
      this.event('pickup',p,{id:d.type});
    }
    // Kills triggered by a pickup can append new drops while this loop is running.
    for(let i=len;i<drops.length;i++) drops[n++]=drops[i];
    drops.length=n;
  }
  nearest(a,range,mark=-1,priority=false) {
    let best=null,d=Infinity;
    for(const e of this.enemies){
      if(e.hp<=0||e.mark===mark) continue;
      const dd=dist2(a,e);
      if(dd>(range+e.r)**2) continue;
      const score=priority&&e.elite?dd-9999:dd;
      if(score<d){best=e;d=score;}
    }
    return best;
  }
  burst(id,a,r,damage,slow=false,color=ITEMS[id].color,big=false) {
    this.event('burst',a,{r,color,big,id});
    for(const e of this.enemies){
      if(e.hp<=0||dist2(a,e)>(r+e.r)**2) continue;
      if(slow){
        e.slow=this.lv.nova>=3?2.4:1.5;
        if(this.lv.nova>=5&&!e.elite) e.freeze=1.1;
      }
      this.hit(e,damage,color,big);
    }
  }
  beam(a,angle,r,damage,big=false,echo=false) {
    const x=cos(angle),y=sin(angle),color=ITEMS.rail.color;
    this.event('rail',a,{x2:a.x+x*22,y2:a.y+y*22,r,color,big});
    let blast=null;
    for(const e of this.enemies) {
      const dx=e.x-a.x,dy=e.y-a.y,projection=dx*x+dy*y;
      if(e.hp<=0||projection < -e.r||projection>22+e.r || Math.abs(dx*y-dy*x)>e.r+r) continue;
      if(!blast||e.elite) blast=e;
      this.hit(e,damage,color,big);
    }
    if(echo&&blast) this.burst('rail',blast,1.65*this.area,damage*.48,false,color,true);
  }
  slash(a,angle,arc,r,damage,big=false){
    const x=cos(angle),y=sin(angle),threshold=cos(arc*.5),color=ITEMS.slash.color;
    this.event('slash',a,{angle,arc,r,color,big});
    for(const e of this.enemies){
      if(e.hp<=0) continue;
      const dx=e.x-a.x,dy=e.y-a.y,dd=dx*dx+dy*dy;
      if(dd>(e.r+r)**2)continue;
      if(arc<TAU&&dx*x+dy*y+e.r<threshold*Math.sqrt(dd)) continue;
      this.hit(e,damage,color,big);
    }
  }
  zap(start,lev,n,damage,big){
    const color=ITEMS.chain.color, mark=++this.uid;
    let a=this.p,e=start;
    for(let i=0;i<n&&e;i++){
      e.mark=mark;
      this.event('chain',a,{x2:e.x,y2:e.y,color,big});
      this.hit(e,damage*(big&&(e.elite||e.type==='tank')?2:1),color,big);
      a=e; e=this.nearest(a,(lev>=3?5.5:3.8)*this.area,mark);
    }
  }
  blades(dt,lev) {
    const p=this.p,eff=this.area,big=lev>=6||this.hero===1&&p.ult>0;
    const count=[0,3,4,4,5,6,6][lev]+this.lv.multi;
    const rings=1+(lev===6?1:0)+(this.hero===1&&p.ult>0?2:0);
    const lastCycle=Math.floor(this.phase/TAU);
    this.phase+=dt*(lev>=3?4.9:4.1)*this.rate;
    if(Math.floor(this.phase/TAU)!==lastCycle)A.fired(this,'spin');
    const cd=(lev>=5?.235:.31)/this.rate;
    for(let j=0;j<rings;j++){
      this.source=j>=(lev===6?2:1)?'ult':'blade';
      const radius=(2.15+1.95*j)*(1+.24*(eff-1));
      const bladeSize=(lev>=3?.86:.68)*eff;
      for(let i=0;i<count;i++) {
        const angle=(j%2?-1:1)*this.phase+i*TAU/count+j*.8;
        const s={type:'blade',x:p.x+cos(angle)*radius,y:p.y+sin(angle)*radius,r:bladeSize,
          angle:angle+(j%2?-1:1)*Math.PI/2,t:this.t,big};
        this.shots.push(s);
        for(const e of this.enemies) {
          if(e.hp<=0||this.t<e.bladeAt||dist2(e,s)>(bladeSize+e.r)**2) continue;
          e.bladeAt=this.t+cd;
          this.hit(e,[0,16,22,29,38,52,74][lev],ITEMS.blade.color,big);
        }
      }
    }
  }
  weapons(dt) {
    const p=this.p,V=this.lv;
    const aim=this.nearest(p,17);
    if(aim) p.angle=atan(aim.y-p.y,aim.x-p.x);
    if(V.blade)this.blades(dt,V.blade);
    if(V.bao)this.squad(V.bao);
    for(const id of WEAPONS) {
      const l=V[id];
      if(!l||(this.cd[id]-=dt*this.rate)>0) continue;
      this.source=id;
      if(id==='blade'){
        this.cd[id]=.65;
        if(this.hero===1) this.event('attack',p,{id});
        continue;
      }
      const eff=this.area,ev=l===6;
      let range=9.15;
      if(id==='slash')range=[0,3.8,4.55,4.55,5.25,5.5,6][l]*eff;
      if(id==='nova')range=[0,4,5,5,6.2,6.6,7.8][l]*eff;
      if(id==='chain')range=Math.min(9.25,7.8*eff);
      if(id==='moon')range=11;
      if(id==='bao')range=12;
      const e=this.nearest(p,range);
      if(!e)continue;
      const angle=atan(e.y-p.y,e.x-p.x);
      if(this.base.weapon===id){
        p.angle=angle; this.event('attack',p,{id});
      }
      if(id==='rail'){
        this.cd[id]=l>=4?.50:.64;
        const n=(l>=4?3:l>=2?2:1)+V.multi;
        const r=(l<3?.33:ev?.72:.53)*eff;
        for(let j=0;j<n;j++){
          const a=angle+Math.ceil(j/2)*(j%2?1:-1)*.23;
          const dmg=[0,21,23,35,41,61,79][l];
          this.beam(p,a,r,dmg,ev,ev);
          if(ev) this.beam({x:p.x-sin(a)*1.55,y:p.y+cos(a)*1.55},a,r,dmg*.75,true);
        }
      } else if(id==='slash'){
        this.cd[id]=l>=3?.46:.61;
        const arc=[0,2.95,3.52,3.52,4.96,TAU,TAU][l],dmg=[0,23,28,39,47,65,89][l];
        this.slash(p,angle,arc,range,dmg,ev);
        if(ev) {
          const other=this.nearest(p,12,-1,true)||e;
          this.slash(other,angle+Math.PI,TAU,3.3*eff,dmg,true);
        }
      } else if(id==='star'||id==='missile'){
        const star=id==='star',mark=++this.uid;
        this.cd[id]=star?(l>=4?.83:1.02):(l>=3?1.08:1.37);
        const n=(star?[0,2,3,3,4,4,5]:[0,2,3,3,5,6,6])[l]+V.multi;
        const damage=(star?[0,25,28,40,49,72,95]:[0,23,29,37,46,58,76])[l];
        const r=(star?(l>=5?2.65:l>=3?2.18:1.75):(l>=3?1.93:1.5))*eff;
        for(let j=0;j<n;j++) {
          const target=this.nearest(p,9.65,mark,ev&&!star)||e;
          target.mark=mark;
          if(star){
            const dd=Math.sqrt(dist2(target,p));
            const f=target.type==='gun'?0:Math.min(.26*target.speed,Math.max(0,dd-.8));
            this.warn('star',target.x+cos(target.angle)*f,target.y+sin(target.angle)*f,r,.28+.045*(j%3),damage,ev,ev);
          } else {
            for(let k=0;k<(ev?2:1);k++){
              this.shots.push({type:'missile',x:p.x,y:p.y,r:.22,angle:angle+j*TAU/n+k*.4,
                speed:15+2*k,t:2.5,life:0,target,damage,blast:r,big:ev,delay:k*.21});
            }
          }
        }
      } else if(id==='chain'){
        this.cd[id]=l>=3?.87:1.12;
        const damage=[0,19,25,34,44,62,78][l],n=[0,4,6,6,8,10,12][l];
        this.zap(e,l,n,damage,ev);
        for(let i=0;i<V.multi+(ev?1:0);i++){
          const other=this.nearest(p,range,-1,ev);
          if(other) this.zap(other,l,n,damage,ev);
        }
      } else if(id==='twin'){
        this.cd[id]=l>=3?.405:l===2?.585:.72;
        this.crossfire(p,angle,2+V.multi,[0,1,2,2,3,4,5][l],[0,14,19,26,31,44,55][l],l>=4?5:3.65,ev);
      } else if(id==='fan'){
        this.cd[id]=l>=4?.93:1.18;
        const count=[0,3,5,5,7,7,9][l]+V.multi;
        this.fold(p,angle,count,[0,17,22,29,34,48,65][l],l,ev,false);
      } else if(id==='moon'){
        this.cd[id]=l>=3?.91:1.14;
        const count=(l>=5?3:l>=3?2:1)+V.multi, mark=++this.uid;
        for(let j=0;j<count;j++){
          const target=this.nearest(p,12,mark,j===1||ev&&j===0);
          if(target) target.mark=mark;
          const a=target?atan(target.y-p.y,target.x-p.x):angle+Math.ceil(j/2)*(j%2?1:-1)*.33;
          this.arrow(p,a,l,1,ev);
        }
        if(ev) this.arrow({x:e.x+sin(angle)*10,y:e.y-cos(angle)*10},angle+Math.PI/2,l,1,true);
      } else if(id==='bao'){
        this.cd[id]=l>=4?.485:l===1?.84:.66;
        this.sing(l,ev);A.fired(this,'beat');
      } else if(id==='nova'){
        this.cd[id]=l>=3?2.42:3.1;
        const damage=[0,20,31,34,48,61,88][l];
        this.burst('nova',p,range,damage,true,ITEMS.nova.color,ev);
        if(ev) this.novaEcho=.58;
      }
    }
    this.source='nova';
    if(this.novaEcho>0&&(this.novaEcho-=dt)<=0)
      this.burst('nova',p,8.4*this.area,100,true,ITEMS.nova.color,true);
  }

  tickSupport(){
    // Bank one-shot support during the short transition between rush bosses.
    if((!this.rush||this.boss)&&(!this.route||this.enemies.length)){
      for(const c of this.pending)this.callAssist(c);
      this.pending.length=0;
    }
    for(const c of this.assists){
      if(c.mode===0){
        if(this.t<c.until) continue;
        c.until=this.t+c.every;
      }else if(c.every===-1){
        if(!this.justDashed) continue;
      }else{
        if(this.kills<c.threshold)continue;
        c.threshold=this.kills+c.every;
      }
      this.callAssist(c);
    }
  }
  callAssist(c){
    const p=this.p,a=this.area,source=this.dashOrigin||p;
    const priority=this.nearest(p,16,-1,true);
    const aim=priority?atan(priority.y-p.y,priority.x-p.x):p.angle;
    const energy=x=>p.energy=Math.min(100,p.energy+x);
    const heal=x=>p.hp=Math.min(p.maxHp,p.hp+x);
    const ring=(r,damage)=>this.burst(HEROES[c.hero].weapon,p,r*a,damage,false,c.color,true);
    const stars=(n,r,damage)=>{
      const mark=++this.uid;
      for(let j=0;j<n;j++){
        const target=this.nearest(p,16,mark,true),alpha=j*2.399+this.t;
        if(target)target.mark=mark;
        const pos=target||{x:p.x+cos(alpha)*8,y:p.y+sin(alpha)*8};
        this.warn('star',pos.x,pos.y,r*a,.28+.041*j,damage,true,true);
      }
    };
    const well=duration=>{
      if(this.well){
        this.burst('twin',this.well,6*a,120*duration,false,ITEMS.twin.color,true);
        this.well.t=Math.max(this.well.t,duration);this.well.scale=Math.min(4.5,this.well.scale+.4);
      }else{
        const q=priority||{x:p.x+3*cos(aim),y:p.y+3*sin(aim)};
        this.well={x:q.x,y:q.y,t:duration,scale:duration===3?4:2,source:'support'};
      }
    };
    if(c.mode===0){
      switch(c.hero){
        case 0:for(let i=-2;i<=2;i++)this.beam(p,aim+.26*i,.72*a,123,true);break;
        case 1:this.clearBullets(p,8*a);ring(8,146);break;
        case 2:stars(4,3.55,89);break;
        case 3:this.slash(priority||p,aim,TAU,5.65*a,225,true);break;
        case 4:this.crossfire(p,aim,4,5,86,6,true,true);break;
        case 5:this.fold(p,this.t,13,99,4,true,true);break;
        case 6:for(let i=0;i<4;i++)this.arrow(p,aim+i*TAU/4,6,1.16,true);break;
        case 7:this.clearBullets(p,10*a);ring(7.25,84);heal(4);break;
      }
    }else if(c.mode===1){
      const b=this.dashAngle;
      switch(c.hero){
        case 0:for(let i=-1;i<=1;i++)this.beam({x:source.x-sin(b)*1.87*i,y:source.y+cos(b)*1.87*i},b,.87*a,186,true);break;
        case 1:p.inv=Math.max(p.inv,.98);ring(5.1,110);break;
        case 2:stars(2,3.6,98);break;
        case 3:
          this.slash(source,b,TAU,3.87*a,158,true);
          this.warn('flame',source.x+cos(b)*5.04,source.y+sin(b)*5.04,4.37*a,.18,158,true);break;
        case 4:well(2);break;
        case 5:this.fold(source,b+Math.PI,9,62,5,true,false);break;
        case 6:this.eclipse=Math.max(this.eclipse,1.6);break;
        case 7:this.pull=1.3;energy(10);break;
      }
    }else{
      switch(c.hero){
        case 0:for(let i=0;i<16;i++)this.beam(p,aim+i*TAU/16,.91*a,291,true,true);this.pull=2.8;break;
        case 1:this.clearBullets(p,48);p.inv=Math.max(p.inv,4);ring(12,145);energy(25);break;
        case 2:stars(12,4.33,244);break;
        case 3:
          this.slash(p,aim,TAU,25,411,true);
          for(const e of this.enemies)if(e.hp>0&&e.elite){
            this.slash(e,aim,TAU,4*a,445,true);this.warn('flame',e.x,e.y,4*a,.27,445,true);
          }
          break;
        case 4:well(3);break;
        case 5:heal(40);this.fold(p,aim,24,155,5,true,true);break;
        case 6:this.eclipse=6;for(let i=0;i<8;i++)this.arrow(p,aim+i*TAU/8,6,2.12,true);break;
        case 7:this.clearBullets(p,48);energy(100);ring(15,201);break;
      }
    }
    this.event('assist',p,{hero:c.hero,id:c.id,color:c.color});
  }
  crossfire(origin,angle,count,bounces,damage,reach,big,storm=false){
    const color=ITEMS.twin.color;
    let previous=null;
    for(let j=0;j<count;j++){
      const side=(j%2?-1:1)*(.44+.17*Math.floor(j/2)), mark=++this.uid;
      let start={x:origin.x-sin(angle)*side,y:origin.y+cos(angle)*side};
      let target=this.nearest(start,storm?17:11,-1,big&&j===0);
      // Split the first two rounds across separate enemies if possible.
      if(target&&target===previous){
        target.mark=mark;
        const other=this.nearest(start,storm?17:11,mark);
        target.mark=0;
        if(other)target=other;
      }
      previous=target;
      for(let i=0;i<=bounces&&target;i++){
        target.mark=mark;
        this.event('shot',start,{x2:target.x,y2:target.y,color,big,hop:i,storm});
        this.hit(target,i>0&&!big?damage*(bounces===1?.72:.9):damage,color,big);
        const next=i<bounces?this.nearest(target,reach*this.area,mark):null;
        if(big&&!storm&&(!next||target.elite))this.burst('twin',target,1.6*this.area,damage*.72,false,color,true);
        start=target; target=next;
      }
    }
  }
  gravity(dt){
    const anchor=this.well;
    if((anchor.t-=dt)<=0){
      this.source=anchor.source||'extra';
      this.burst('twin',anchor,8*this.area,110*anchor.scale,false,ITEMS.twin.color,true);
      this.well=null; return;
    }
    for(const e of this.enemies){
      if(e.hp<=0||e.elite) continue;
      const x=anchor.x-e.x,y=anchor.y-e.y,r=Math.hypot(x,y);
      if(r<.45||r>12*this.area) continue;
      const f=Math.min(1,dt*10/r);
      e.x+=(x+.28*y)*f; e.y+=(y-.28*x)*f;
    }
  }
  fold(origin,angle,count,damage,lev,big,spiral) {
    for(let j=0;j<count;j++){
      const offset=spiral?j*TAU/count:j%2?Math.ceil(j/2)*.304:-Math.ceil(j/2)*.304;
      const a=angle+offset;
      this.cranes.push({x:origin.x,y:origin.y,source:this.source,angle:a,life:0,back:false,big,spiral,lev,
        r:(lev>=5?.64:lev>=3?.49:.38)*this.area,damage,seen:new Set()});
    }
  }
  flyCranes(dt){
    const p=this.p,color=ITEMS.fan.color;
    let n=0;
    for(const s of this.cranes){
      this.source=s.source;
      s.life+=dt;
      const limit=s.spiral?.64:s.lev>=3?.58:.49;
      if(!s.back&&s.life>limit){
        s.back=true; s.seen.clear();
        if(s.big&&!s.spiral){
          this.burst('fan',s,2.15*this.area,s.damage*.85,false,color,true);
          for(const e of this.enemies) if(dist2(s,e)<(2.15*this.area+e.r)**2)e.slow=Math.max(e.slow,1.3);
        }
      }
      const step=dt*(s.back?28:20);
      if(s.back){
        if(dist2(p,s)<(step+.3)**2||s.life>2.4){if(s.source==='fan'&&s.life<=2.4)A.fired(this,'return');continue}
        s.angle=atan(p.y-s.y,p.x-s.x);
      }else if(s.spiral) s.angle+=dt*3.6;
      s.x+=cos(s.angle)*step; s.y+=sin(s.angle)*step;
      for(const e of this.enemies){
        if(e.hp<=0||dist2(s,e)>(e.r+s.r)**2||s.seen.has(e.id))continue;
        s.seen.add(e.id);
        this.hit(e,s.damage*(s.back&&s.lev>=5?2:1),color,s.big);
      }
      this.cranes[n++]=s;
    }
    this.cranes.length=n;
  }
  arrow(origin,angle,lev,scale,big){
    const color=ITEMS.moon.color,x=cos(angle),y=sin(angle),r=(lev>=4?.69:.43)*this.area;
    const damage=[0,25,37,41,59,73,92][lev]*scale;
    this.event('arrow',origin,{x2:origin.x+x*22,y2:origin.y+y*22,color,r,big});
    for(const e of this.enemies) {
      const dx=e.x-origin.x,dy=e.y-origin.y,d=dx*x+dy*y;
      if(e.hp<=0||d < -e.r||d>22+e.r||Math.abs(dx*y-dy*x)>e.r+r)continue;
      this.hit(e,damage,color,big);
      const radius=(lev>=5?2.35:lev>=2?1.9:1.38)*this.area;
      this.warn('moon',e.x,e.y,radius,.38,damage*(lev>=4?.86:.64),big);
    }
  }
  squad(lev) {
    const p=this.p,choir=this.hero===7&&p.ult>0;
    const count=[0,2,3,3,4,5,5][lev]+this.lv.multi+(choir?4:0);
    this.drones.length=count;
    for(let i=0;i<count;i++){
      const d=this.drones[i]||(this.drones[i]={});
      const a=this.t*(choir?2.3:1.42)+TAU*i/count,r=(choir?3.85:2.18)+.2*sin(this.t*4+i);
      d.x=p.x+cos(a)*r; d.y=p.y+sin(a)*r;
      d.lift=1.07+.16*sin(this.t*6+i);d.big=lev===6||choir;
    }
  }
  sing(lev,big) {
    const color=ITEMS.bao.color,mark=++this.uid;
    const damage=[0,14,22,29,35,47,62][lev];
    for(const d of this.drones){
      const e=this.nearest(d,12,mark)||this.nearest(d,14);
      if(!e) continue;
      e.mark=mark;
      this.event('note',d,{x2:e.x,y2:e.y,lift:d.lift,color,big});
      this.hit(e,damage,color,big);
      if(lev>=3)this.burst('bao',e,(big?1.8:1.32)*this.area,damage*(lev>=5?.64:.44),false,color,big);
    }
    if(big&&++this.beat%3===0)this.burst('bao',this.p,6.5*this.area,90,false,color,true);
  }
  clearBullets(origin,r){
    this.shots=this.shots.filter(s=>s.type!=='bullet'||dist2(origin,s)>r*r);
  }
  ultimate(dt) {
    if((this.ultTick-=dt)>0) return;
    const p=this.p,seq=this.ultSeq++,k=1+.12*this.lv[this.base.weapon],a=this.area;
    switch(this.hero){
      case 0:
        this.ultTick=.25;
        for(let i=0;i<7;i++) this.beam(p,seq*.31+i*TAU/7,.56*a,30*k,true);
        this.beam(p,p.angle,.94*a,41*k,true);
        break;
      case 1:
        this.ultTick=.46;
        this.burst('blade',p,(7.4+seq*.78)*a,69*k,false,this.base.color,true);
        break;
      case 2:
        this.ultTick=.24;
        for(let j=0;j<3;j++){
          const e=j===0?this.nearest(p,16,-1,true):null;
          const b=seq*1.8+j*TAU/3;
          const r=4+this.rand()*7;
          this.warn('star',e?e.x:p.x+cos(b)*r,e?e.y:p.y+sin(b)*r,3.65*a,.34,51*k,true);
        }
        break;
      case 3:{
        this.ultTick=.19;
        const b=seq*2.398;
        const target=this.nearest(p,13,-1,seq%2===0)||{x:p.x+cos(b)*6,y:p.y+sin(b)*6};
        this.slash(target,b,TAU,4.6*a,39*k,true);
        if(seq%3===0) this.burst('slash',p,8.4*a,39*k,false,this.base.color,true);
        break;
      }
      case 4:{
        this.ultTick=.19;
        if(seq===0&&this.well){
          this.well.source='ult';this.well.t=p.ult;this.well.scale=Math.max(k,this.well.scale);
        }
        if(!this.well){
          const e=this.nearest(p,8,-1,true)||{x:p.x+cos(p.angle)*3.2,y:p.y+sin(p.angle)*3.2};
          this.well={x:e.x,y:e.y,t:p.ult,scale:k,source:'ult'};
        }
        const w=this.well,b=seq*.85;
        this.burst('twin',w,4.8*a,24*k,false,this.base.color,true);
        this.crossfire({x:w.x+cos(b)*9,y:w.y+sin(b)*9},b+Math.PI,3,4,26*k,6,true,true);
        break;
      }
      case 5:{
        this.ultTick=.4;
        this.fold(p,seq*.42,11,23*k,4,true,true);
        if(seq>=3)this.burst('fan',p,8.2*a,34*k,false,this.base.color,true);
        break;
      }
      case 6:{
        this.ultTick=.25;
        const mark=++this.uid;
        for(let j=0;j<4;j++){
          const target=this.nearest(p,15,mark,j===0);
          if(target)target.mark=mark;
          const b=seq*.72+j*TAU/4;
          this.warn('moon',target?target.x:p.x+cos(b)*8,target?target.y:p.y+sin(b)*8,3.1*a,.22,42*k,true);
        }
        break;
      }
      case 7:{
        this.ultTick=.395;
        this.clearBullets(p,14*a);
        this.burst('bao',p,(8.4+seq*.5)*a,55*k,false,this.base.color,true);
        break;
      }
    }
  }
  projectiles(dt){
    const p=this.p;
    let n=0;
    for(const w of this.warnings){
      w.t-=dt;
      if(w.t>0){this.warnings[n++]=w;continue;}
      this.source=w.source;
      if(w.type==='danger') {
        this.event('burst',w,{id:'danger',color:'#ff3659',r:w.r,big:false});
        if(dist2(w,p)<(w.r+.18)**2) this.hurt(w.damage);
      }else if(w.type==='flame'){
        this.slash(w,0,TAU,w.r,w.damage,true);
      }else if(w.type==='moon'){
        this.burst('moon',w,w.r,w.damage,false,ITEMS.moon.color,w.big);
        if(w.big)for(const e of this.enemies)
          if(!e.elite&&dist2(e,w)<(w.r+e.r)**2)e.freeze=Math.max(.48,e.freeze);
      }else{
        if(w.source==='star'&&!w.landed){w.landed=true;A.fired(this,'fall')}
        this.burst('star',w,w.r,w.damage,false,ITEMS.star.color,w.big);
        if(w.echo) {
          w.echo=false; w.max=w.t=.39; w.r*=1.2;
          this.warnings[n++]=w;
        }
      }
    }
    this.warnings.length=n;
    n=0;
    for(const s of this.shots){
      if(s.type==='blade'){
        if(s.t===this.t) this.shots[n++]=s;
        continue;
      }
      if(s.type==='bullet'){
        if((s.t-=dt)<=0||dist2(s,p)>28*28)continue;
        const stride=s.speed*dt*((this.hero===6&&p.ult>0||this.eclipse>0)?.12:1);
        s.x+=cos(s.angle)*stride;s.y+=sin(s.angle)*stride;
        if(dist2(s,p)<(s.r+.39)**2){this.hurt(s.damage);continue;}
      } else {
        if((s.delay-=dt)>0){s.x=p.x;s.y=p.y;this.shots[n++]=s;continue;}
        s.life+=dt;
        if(!s.target||s.target.hp<=0) s.target=this.nearest(s,18,-1,s.big);
        if(s.target&&s.life>.085) s.angle=atan(s.target.y-s.y,s.target.x-s.x);
        s.x+=cos(s.angle)*s.speed*dt; s.y+=sin(s.angle)*s.speed*dt;
        if((s.t-=dt)<=0||s.target&&dist2(s,s.target)<(s.r+s.target.r)**2){
          this.source='missile';
          this.burst('missile',s,s.blast,s.damage,false,ITEMS.missile.color,s.big);
          continue;
        }
      }
      this.shots[n++]=s;
    }
    this.shots.length=n;
  }
}
Sim.heroes=HEROES; Sim.items=ITEMS; Sim.assists=ASSISTS;
globalThis.Sim=Sim;
if(typeof module!=='undefined'&&typeof module.exports!=='undefined')module.exports=Sim;
})();

