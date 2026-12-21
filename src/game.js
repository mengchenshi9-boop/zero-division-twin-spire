(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const el=id=>document.getElementById(id);
const menu=el('menu'), battle=el('battle'), field=el('field'), overlay=el('overlay'), box=el('box');
const audio=new Sound(), heroes=Sim.heroes;
const accent=['#0878f6','#008e75','#8750e8','#ec4922','#df5314','#713bdd','#1465c4','#e42d83'];
const roles=['远程贯穿','环绕切割','范围轰炸','近战爆发','弹射聚怪','回旋穿透','蓄力控场','召唤支援'];
const faces=[[.708,.277],[.705,.279],[.668,.27],[.748,.291],[.697,.258],[.73,.305],[.737,.324],[.706,.268]];
const ults=['nova','chain','star','fury','well','crane','eclipse','radio'];
const mottos=['大肥鱼？等这门炮响了，你再叫一次。','你管走位，剩下的交给我。','两颗星许一个愿？当然是再来两颗。','这一刀的名字，等打完再写。','来点刺激的。黑洞也算掩体吧？','奶茶先放着。等纸鹤回来，再喝。','再长的夜，我也能读到最后一页。','听得见吗？三、二、一，全场开麦！'];
const tactics=[
  '贴着怪群外沿跑，让追兵排成一线。轨炮会打穿整条队伍，遇到包围再开炮阵。',
  '让敌人刚好碰到刃环，沿着它们的边缘绕圈。敌人钻进内圈时，冲刺拉开距离。',
  '先绕小圈把敌人引到一起，再让两颗陨星砸进同一片怪群。留着流星雨打精英。',
  '靠近敌阵边缘出刀，等敌人围拢再冲出去。五级后，背后的敌人也躲不过圆斩。',
  '找两群挨得近的敌人，让子弹来回跳。开大把它们拖进黑洞，等引爆后冲进去捡晶体。',
  '纸鹤飞出去后，往怪群另一侧冲刺。它们会折返追你，顺路把敌阵再穿一次。',
  '把追兵引成长队，月印会在箭经过的地方连爆。等首领打出密集弹幕再开大，让子弹慢下来。',
  '把瞄准交给包子，自己绕着怪群捡晶体。敌人开火时再开麦，让声浪扫掉弹幕。'
];
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const fit=(x,min,max)=>Math.min(max,Math.max(min,x));
const clock=t=>[Math.floor((t+1e-7)/60),Math.floor(t+1e-7)%60].map(n=>String(n).padStart(2,'0')).join(':');
const C=Campaign,key='zero-division.sky.v7';
let savable=true,db=C.fresh(),legacyRead=false,corrupt=false;
db.reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
try{
  const raw=localStorage.getItem(key);
  if(raw)db=C.normalize(JSON.parse(raw));
  else for(const prev of ['zero-division.forge.v6','zero-division.concert.v5','zero-division.resonance.v4','zero-division.expedition.v3','zero-division.octet.v1','zero-division.v1']){
    const legacy=localStorage.getItem(prev);
    if(!legacy)continue;
    try{db=C.normalize(JSON.parse(legacy),!['zero-division.forge.v6','zero-division.concert.v5','zero-division.resonance.v4','zero-division.expedition.v3'].includes(prev));legacyRead=prev;break}catch{}
  }
}catch(e){
  if(e instanceof SyntaxError||e.message?.includes('存档')||e.message?.includes('记录'))corrupt=true;
  else savable=false;
}
function save(){if(corrupt)return;try{localStorage.setItem(key,JSON.stringify(db))}catch(e){if(savable)toast('浏览器未允许本地存档，此次记录仅在当前页面保留');savable=false}}
let toastTimer;
function toast(str){
  clearTimeout(toastTimer);el('toast').hidden=false;el('toast').textContent=str;
  toastTimer=setTimeout(()=>el('toast').hidden=true,2100);
}
let modal='',sim=null,renderer,scene,camera,hero,arena,fx,raf=0,elapsed=0,last=0,combo=0,maxCombo=0,prevKill=0,lastShown=0,prevEnergy=false,ended=false;
let ally=null;
let paused=false,camX=0,camZ=0,guardZoom=0,guardX=0,guardZ=0,scale=1,slow=0,noticeTime=0,lowTime=0,aim=0;
const angle=50*Math.PI/180,fy=Math.sin(angle),fz=Math.cos(angle),keys=new Set();
const input={x:0,y:0,dash:false,ult:false,tag:false,joint:false};
let stick=null;
const css=(name,value)=>document.documentElement.style.setProperty('--'+name,value);
function reanimate(node,frames,opts){node.getAnimations().forEach(a=>a.cancel());return node.animate(frames,opts)}
document.addEventListener('pointerdown',()=>audio.unlock(),true);
document.addEventListener('keydown',()=>audio.unlock(),true);
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(b&&!b.disabled&&!b.matches('#dash,#ult,#tag,#joint,.tile,#start,.sound,.card'))audio.sfx('click');
},true);
all('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
function syncSound(){
  audio.enable(!db.mute);
  all('.sound').forEach(b=>{
    b.innerHTML=icon(db.mute?'mute':'sound');b.title=db.mute?'开启声音':'关闭声音';
    b.setAttribute('aria-label',b.title);b.onclick=()=>{db.mute=!db.mute;syncSound();if(!db.mute)audio.unlock();save();audio.sfx('click')};
  });
}
syncSound();
function fullBtn(){
  all('.full').forEach(b=>{b.innerHTML=icon(document.fullscreenElement?'collapse':'full');b.title=document.fullscreenElement?'退出全屏':'全屏';
    b.onclick=async()=>{try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{toast('当前浏览器未开放全屏功能')}}});
}
fullBtn();document.addEventListener('fullscreenchange',fullBtn);
function photo(i){
  const [x,y]=faces[i];
  return '<img alt="" style="--ox:'+x*100+'%;--oy:'+y*100+'%;--left:'+(50-x*490)+'%;--top:'+(44-y*490*.563*.81)+'%" src="'+ART[i]+'">';
}
function syncMenu(){
  towerTag();
  refreshHangar();
  el('tier').textContent=db.hard?'超载':'标准';el('mode').classList.toggle('hard',!!db.hard);
  el('coins').textContent=db.coins.toLocaleString('en-US');
}
function select(i,manual=true){
  if(db.band.mate===i)db.band.mate=i===db.hero?(i===5?4:5):db.hero;
  db.hero=i;const h=heroes[i];
  css('accent',accent[i]);css('glow',h.color);
  all('#splash img').forEach((a,j)=>a.classList.toggle('active',i===j));
  all('.tile').forEach((a,j)=>{a.classList.toggle('active',i===j);a.setAttribute('aria-pressed',String(i===j))});
  const row=(g,t,name,desc)=>'<div class="skillrow"><i>'+icon(g)+'</i><div><h3>'+name+'<label>'+t+'</label></h3><p>'+desc+'</p></div></div>';
  const cn=i===5||i===7, alias=i===5?'Qwen':i===7?'Doubao':'';
  el('bio').innerHTML='<div><div class="tagline"><b>'+h.name+'</b>'+roles[i]+'<button id="profile">'+icon('cube')+'角色档案</button></div><h1 class="'+(cn?'zh':h.model.length>6?'long':'')+'">'+h.model+(alias?'<em>'+alias+'</em>':'')+'<span></span></h1>'+
    '<p class="motto">'+mottos[i]+'</p>'+
    row(h.weapon,'初始技',h.skill,h.skillDesc)+row(ults[i],'终结技',h.ult,h.ultDesc)+'</div>';
  el('profile').onclick=()=>openProfile();
  const rank=document.createElement('small');
  rank.className='mastery';rank.textContent='熟练 '+C.mastery(db.xp[i]);$('.tagline').appendChild(rank);
  concertHome();
  if(manual){audio.sfx('select');save()}
}
heroes.forEach((h,i)=>{
  const img=new Image();img.src=ART[i];img.alt=h.model+' · '+h.name;img.style.setProperty('--face',faces[i][0]*100+'%');el('splash').appendChild(img);
  const b=document.createElement('button');b.className='tile';
  b.innerHTML='<div>'+photo(i)+'<strong>'+h.model+'</strong></div><i>'+icon('check')+'</i>';
  b.setAttribute('aria-label',h.model+' '+h.name);b.onclick=()=>select(i);el('deck').appendChild(b);
});
for(let j=0;j<31;j++){
  const mote=document.createElement('i');
  mote.style.cssText='top:'+Math.random()*132+'%;left:'+Math.random()*98+'%;width:'+(2+Math.random()*6)+'px;aspect-ratio:1;animation-duration:'+(5+Math.random()*10)+'s;animation-delay:-'+Math.random()*15+'s';
  el('motes').appendChild(mote);
}

// UI for the hangar, upgrade draft and results.
const action=(id,label,g='',primary=false)=>'<button class="act '+(primary?'primary':'')+'" id="'+id+'">'+(g?icon(g):'')+label+'</button>';
function show(type,title,sub,content,closable=true){
  modal=type;overlay.hidden=false;box.className=type;box.scrollTop=0;
  box.innerHTML='<div class="panelTitle"><div><small>'+sub+'</small><h2>'+title+'</h2></div>'+(closable?'<button id="close" aria-label="关闭">'+icon('close')+'</button>':'')+'</div>'+content;
  if(closable)el('close').onclick=dismiss;
  if(sim&&(type==='end'||type==='pause'))damageButton();
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  reanimate(box,[{opacity:0,transform:'translateY(1rem) scale(.98)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'});
}
function hide(){if(modal==='profile')closeProfile();modal='';overlay.hidden=true;box.replaceChildren()}
function dismiss(){
  if(modal==='bank'){towerCamp();return}
  if(modal==='team'&&planTeam?.fromArchive&&!sim){hide();records();return}
  if(modal==='team'&&planTeam?.origin&&!sim){hide();planTeam.origin.back();return}
  if(modal==='profile'&&el('locateSuit')){hide();armory();return}
  if(modal==='comparison'){armory();return}
  if(modal==='pause')resume();
  else if(modal==='exchange')showDraft();
  else if(modal==='guide'&&sim)pause();
  else if(modal==='quit')pause();
  else if(!sim)hide();
}
overlay.addEventListener('click',e=>{if(e.target===overlay&&el('close'))dismiss()});
function guide(){
  const rules=[
    ['swap','双人编队','首页选择后援，战区、裂隙、无尽、三境远征、首领连战都能组队。共享生命、能量、装备、经验和四件武器。4、6 级依次选流派，10 级选战术，15、17 级分别进化。'],
    ['chain','完美换人','冲刺或开大后 1.35 秒内按 F 或点后援头像，清弹并快速充能。连续 3 次完美，充满合击槽并增伤 4 秒。90 秒接力赛请等首领的金色读条。'],
    ['radio','专属合击','合击槽满时按 G 或点合击图标。暂停可开启自动合击。每组搭档都拥有不同的羁绊效果，可从双人编队查看。合击后 2.4 秒内换人，能触发接棒者的专属追击。'],
    ['trophy','双星天塔','满配入塔，起步领词条，每 2 层选词条、每 5 层选遗物。同流派叠到 2、5 层激活额外效果。每个营地自动保存。30 层收集 12 星可闯天外王座。'],
    ['fury','搭档进化','双人编队选择搭档进化。6 默契解锁这对搭档的第五招，18 默契选攻守羁绊，48 默契加强。打开装备融合，凑齐武装与饰品后花 8 星砂铸成永久配方。完美换人或合击后追击会触发融合技。'],
    ['pin','远征与星级','选择战区，活到首领现身并击败它。通关、完成目标、从未复活且结算生命至少一半各得 1 星，可分次达成。'],
    ['chain','合击进化','两人都有流派时，主攻决定招式、后援附加效果。16 秒内换另一位主攻再释放合击，触发回旋终式。点合击图谱里的「终式改造」可免费试招。远征过境、连战补给和无尽变奏可以重选流派。'],
    ['gear','双人专属装备','编队页「装备词条」可选一件武装、一件饰品、两枚词条。双人正式挑战解锁配方与装备。演武场可试用未收集的装备。'],
    ['map','三境远征','每境从两个战区里挑一个，带着生命和构筑打完三场。险路掉两件装备，补给路有更稳的加成。途中可以带着战利品返回。'],
    ['speed','移动与攻击','用 WASD、方向键或按住屏幕拖动。武器自动攻击，主动靠近蓝色和金色晶体获取经验。'],
    ['haste','闪避与终结','空格冲刺，可短暂无敌。击杀会充能，满能量按 Q 释放终结技，持续 3 秒无敌。也可直接点右下角技能。'],
    ['star','专属进化','Lv.4 选流派并获得或升级搭配武器，Lv.15 选分支。单人连战在第 1、3 位首领后进化，双人连战满配开局。主界面的流派进化可满配试玩。'],
    ['chain','技能融合','Lv.7 起，任意两件 2 级以上武器可额外融合。左侧决定如何发射，右侧决定攻击效果。每件武器限用一次，可暂停重组。'],
    ['star','共鸣技','二阶进化后，每组融合出招蓄 1 格，流派推荐组合正反向均蓄 2 格。蓄满 6 格后，下一次专属技能触发共鸣技，暂停可看详情。'],
    ['radio','回响与冠冕','正式通关一条流派，其他战姬就能借一招。通关任一战区开启冠冕挑战，踩亮场上光印破盾，攒星解锁角色专属星冠。点「三星演示」可借满配练习，移动或按 F 接手。'],
    ['swap','首领反击','超载、裂隙、远征、连战和无尽里，首领蓄力时等红环变金，换人打断并充满合击。双人编队里的实战练习可以反复试。完成无尽双人悬赏，下轮可同时用两种战术。'],
    ['swap','双星接力','两人共享生命和能量。金色倒计时内按 F 或点后援头像，打断首领并反击。满槽时按 G 合击，终结技剩余时间由接棒者继续。两次强化随首领掉血触发。'],
    ['star','武器觉醒','每局最多装备 4 件武器和 5 项被动。武器升至 5 级并持有联动被动，再选一次即可觉醒。暂停时可以启用自动选择普通强化。'],
    ['eclipse','无尽变奏','击破首领后选变奏，可切换二阶分支。完成本轮目标可多留一项旧变奏。可在流派进化的变奏图鉴中追踪和试玩搭配。用双变奏击破首领，正式结算时收录。'],
    ['infinity','无尽与支援','通关后可继续无尽。支援有 6 个位置，协战定时出招，连携靠击杀或冲刺触发，爆发只用一次。满 6 位后可在暂停页开启自动选爆发。选人页的满配试炼不计战绩和晶核。'],
    ['gem','局外成长','击破精英后结算可获得装备，通关再掉一件。核心强化全员生效，战姬分别累积熟练度。9 星解锁第三个初始词条位。'],
    ['gear','战前配置','装备同套 2 件或 4 件激活加成。多余装备自动转为材料。战区选择页可以签订挑战契约，最多叠加 3 项。']
  ];
  show('guide','作战指南','FIELD MANUAL',rules.map(([g,t,s])=>'<div class="rule">'+icon(g)+'<div><b>'+t+'</b><p>'+s+'</p></div></div>').join('')+
    '<div class="actions">'+action('got',sim?'返回暂停':'明白了','check',true)+'</div>');
  el('got').onclick=dismiss;
}
el('help').onclick=guide;
let modelView=null,profileFrame=0;
function closeProfile(){
  cancelAnimationFrame(profileFrame);
  modelView?.dispose();modelView=null;
  if(field.parentNode!==battle)battle.prepend(field);
}
function openProfile(preview=-1){
  closeProfile();el('toast').hidden=true;
  const fitting=Number.isInteger(preview)&&!!C.SETS[preview];
  const activeSet=fitting?preview:C.loadout(db).sets[0],suit=C.SETS[activeSet];
  const i=db.hero,h=heroes[i],it=Sim.items[h.weapon];
  const previous='<button class="profileArrow" id="leftHero" aria-label="'+(fitting?'上一套':'上一位战姬')+'">'+icon('back')+'</button>';
  const next='<button class="profileArrow" id="rightHero" aria-label="'+(fitting?'下一套':'下一位战姬')+'">'+icon('back')+'</button>';
  const stage='<div id="modelStage" aria-label="拖动旋转角色，轻点演示攻击"><div class="orbit"></div>'+(suit?'<strong id="setLabel" style="color:'+suit.color+'">'+suit.set+'</strong>':'')+'<small>拖动旋转　·　轻点出招</small>'+previous+next+'</div>';
  const bio='<div class="fileCopy"><div class="fileRole">'+icon(h.weapon)+roles[i]+'</div><h3>'+h.model+' <span>/ '+h.name+'</span></h3><p>'+tactics[i]+'</p>'+
     '<div class="evo"><small>觉醒配方</small><div>'+icon(h.weapon)+it.name+' Lv.5 ＋ '+icon(it.need)+it.pair+'</div><b>'+it.awaken+'</b><p>'+it.levels[5]+'</p></div>'+
     '<div class="profileActions">'+action('backProfile','返回','back')+action('pilotPlan','推荐配装','gear')+action('usePilot','开始作战','go',true)+'</div></div>';
  if(fitting)show('profile','套装试穿',h.model+'　/　四件套外观　0'+(preview+1)+' OF 8','<div class="profileBody">'+stage+suitInfo(suit)+'</div>');
  else show('profile','角色档案','PILOT  /  0'+(i+1)+'  ·  08','<div class="profileBody">'+stage+bio+'</div>');
  const turn=step=>{if(fitting)return openProfile((preview+step+8)%8);select((db.hero+step+heroes.length)%heroes.length);openProfile()};
  el('leftHero').onclick=()=>turn(-1);el('rightHero').onclick=()=>turn(1);
  if(fitting){
    const leave=()=>{hide();armory()};
    click('backProfile',leave);click('close',leave);
    click('locateSuit',()=>{db.stage=preview;updated();hide();worldMap()});
    click('equipSuit',()=>{
      const ids=C.GEAR.filter(i=>i.set===preview).map(i=>i.id);
      if(!ids.every(k=>db.gear[k]))return;
      db.wear=ids;gearState.filter=-2;gearState.id=ids[0];updated();
      leave();toast('已激活 '+suit.set+' 四件套');
    });
  }else{
    el('backProfile').onclick=hide;el('usePilot').onclick=()=>{hide();start()};
    el('pilotPlan').onclick=()=>{hide();recommend('profile')};
  }
  const view=el('modelStage');
  try{engine()}catch(e){view.querySelector('small').textContent='请在支持 WebGL 的浏览器查看模型';return}
  const display=new THREE.Scene(),eye=new THREE.OrthographicCamera(-1.8,1.8,1.8,-1.8,.1,50);
  modelView=createHero(i,activeSet,db.vault.halo[i]);display.add(modelView.root);view.prepend(field);
  let yaw=-.27,pitch=.205,grab=null,lastAt=performance.now(),elapsed=0,fire=-1,prevWidth=0,prevHeight=0;
  view.onpointerdown=e=>{
    if(e.target.closest('button')||grab)return;
    grab={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,dist:0};view.setPointerCapture(e.pointerId);
  };
  view.onpointermove=e=>{
    if(!grab||grab.id!==e.pointerId)return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    grab.dist=Math.max(grab.dist,Math.hypot(dx,dy));yaw=grab.yaw+dx*.018;pitch=fit(grab.pitch+dy*.007,-.12,.96);
  };
  view.onpointerup=e=>{
    if(grab?.id===e.pointerId&&grab.dist<5){fire=elapsed;audio.sfx('select')}
    grab=null;
  };
  view.onlostpointercapture=view.onpointercancel=()=>{grab=null};
  function drawModel(now){
    if(!modelView||modal!=='profile')return;
    const dt=fit((now-lastAt)/1000,0,.05);elapsed+=dt;lastAt=now;
    const w=view.clientWidth,h=view.clientHeight;
    if(w&&h&&(prevWidth!==w||prevHeight!==h)){
      prevWidth=w;prevHeight=h;
      const r=Math.max(1.8,1.8*h/w);
      eye.top=r;eye.bottom=-r;eye.left=-w*r/h;eye.right=w*r/h;eye.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio*1.35,2));renderer.setSize(w,h,false);
    }
    eye.position.set(0,1.23+10*Math.sin(pitch),10*Math.cos(pitch));eye.lookAt(0,1.23,0);
    modelView.root.rotation.y=yaw+(db.reduce||grab?0:.094*Math.sin(elapsed*1.13));
    const pose=fit((elapsed-fire)/.56,0,1);
    modelView.update(db.reduce?0:elapsed,dt,0,Math.sin(pose*Math.PI),0,.38*Math.sin(pose*Math.PI));
    renderer.render(display,eye);profileFrame=requestAnimationFrame(drawModel);
  }
  drawModel(lastAt);
}
const stats=rows=>'<div class="summary">'+rows.map(([v,t])=>'<div><strong>'+v+'</strong><small>'+t+'</small></div>').join('')+'</div>';
/* HANGAR */
syncMenu();select(db.hero,false);
el('mode').onclick=()=>{db.hard=1-db.hard;syncMenu();save();toast(db.hard?'超载难度 · 敌人更强，基础晶核翻倍':'标准难度 · '+C.ZONES[db.stage].name+'，击败首领即可过关')};
if(!savable)toast('本地存档不可用，记录仅在当前页面保留');
if(corrupt)toast('存档读取异常，自动保存已暂停。可在作战记录中导入备份。');
if(legacyRead){save();toast(legacyRead==='zero-division.forge.v6'?'已继承双星共铸进度 · 7.0 独立保存':legacyRead==='zero-division.concert.v5'?'已继承双星协奏进度 · 新版独立保存':legacyRead==='zero-division.resonance.v4'?'已继承万象共鸣进度 · 新版独立保存':legacyRead==='zero-division.expedition.v3'?'已继承界域远征进度 · 新版独立保存':'已继承旧版晶核、核心强化与战绩')}
function slots(list){
  const weapons=list.filter(s=>s.kind==='weapon'),rest=list.filter(s=>s.kind==='passive');
  const slot=s=>'<div title="'+s.name+' '+s.level+' 级" class="slot '+s.kind+(s.awakened?' awake':'')+'" style="--tint:'+s.color+'">'+icon(s.id)+'<small>'+(s.awakened?'★':s.level)+'</small></div>';
  return '<div class="slots">'+weapons.map(slot).join('')+'<div class="slot empty"></div>'.repeat(4-weapons.length)+rest.map(slot).join('')+'</div>';
}
let shownBuild=null,swapChoice=-1;
const portrait=i=>'<span class="aidFace">'+photo(i)+'</span>';
const assistBar=()=>sim.aidCount?'<div class="aidBar">'+sim.assists.map(c=>'<i title="'+heroes[c.hero].model+' · '+c.name+'" style="--tint:'+c.color+'">'+portrait(c.hero)+'</i>').join('')+'<b>支援 '+sim.assists.length+'/6</b></div>':'';
function refreshBuild(){shownBuild=sim.build;el('inventory').innerHTML=slots(shownBuild)+assistBar();refreshArtHUD()}
function assistCard(s,i){
  const slot=s.mode!==2&&sim.assists.length===6?'选择替换 · 6 位已满':s.mode===2&&sim.rush&&!sim.boss?'首领入场时释放 · 不占支援位':s.hint;
  return '<button class="card aidCard" style="--tint:'+s.color+'" data-card="'+i+'"><div class="cardtop"><span>'+s.tag+'</span><kbd>'+(i+1)+'</kbd></div>'+
    '<i>'+portrait(s.hero)+'</i><div class="copy"><h3>'+s.name+'</h3><div class="steps">'+heroes[s.hero].model+' · '+heroes[s.hero].name+'</div><p>'+s.desc+'</p></div><small>'+slot+'</small></button>';
}
function showDraft(){
  paused=true;release();input.joint=input.tag=input.dash=input.ult=false;audio.mode('level');
  if(sim.special==='relay')return relayPrompt();
  if(sim.special==='tactic')return tacticPrompt();
  if(sim.special==='surge')return surgePrompt();
  if(['path','fork','fusion'].includes(sim.special))return pathPrompt();
  const cards=sim.choices.map((s,i)=>{
    if(s.kind==='assist')return assistCard(s,i);
    if(s.kind==='relic')return relicCard(s,i);
    const tag=s.tag==='强化'?(s.kind==='passive'?'被动强化':'武器强化'):s.tag;
    return '<button class="card '+(s.awakened?'gold':'')+'" style="--tint:'+s.color+'" data-card="'+i+'"><div class="cardtop"><span>'+(targetCard(s)||tag)+'</span><kbd>'+(i+1)+'</kbd></div>'+
    '<i>'+icon(s.id==='charge'?'chain':s.id)+'</i><div class="copy"><h3>'+s.name+'</h3><div class="steps">'+(s.kind==='supply'?'立即生效':s.awakened?'★ 已达终阶':'Lv.'+s.level+' <b>'+Array.from({length:s.kind==='weapon'?5:s.max},(_,k)=>'<em class="'+(k<s.level?'filled':'')+'"></em>').join('')+'</b>')+'</div><p>'+s.desc+'</p></div><small>'+(s.hint||'本局作战生效')+'</small></button>';
  }).join('');
  const team=sim.choices.every(s=>s.kind==='assist');
  const info=sim.choices.some(s=>s.kind==='assist')?'<div class="aidInfo"><span>支援位 '+sim.assists.length+'/6</span>每选一张支援，本局伤害 +5%</div>':'';
  const relic=sim.special==='relic';
  const sub=sim.trial?'无尽试炼 · 不计战绩和晶核':sim.rush?(sim.octave?'破阵 ':'连战 ')+sim.round+' / 8　'+sim.zone.boss:sim.route?routeName(sim)+'　/　Lv.'+sim.p.level:relic?sim.zone.name+'　/　补给 '+sim.eventNo+' OF 2':(team?'AI SUPPORT':'LEVEL UP')+'  /  LV.'+sim.p.level;
  show('levelup',relic?'选择战场遗物':team?'选择战姬支援':'选择强化',sub,(sim.rush?tuneBar():'')+info+'<div class="cards">'+cards+'</div><div class="actions">'+slots(sim.build)+action('reroll','重抽 · '+sim.rerolls,'roll')+'</div>',false);
  all('[data-card]').forEach(b=>b.onclick=()=>pick(+b.dataset.card));
  click('tunePair',()=>openTune(showDraft));
  el('reroll').disabled=!sim.rerolls;
  if(sim.endless)el('reroll').title='每次击破首领可恢复 1 次重抽';
  el('reroll').onclick=()=>{if(sim.reroll())showDraft();else toast('当前没有其他可选强化')};
}
function pick(i,replace){
  if(modal!=='levelup'&&modal!=='exchange')return;
  const c=sim.choices[i];if(!c)return;
  if(c.kind==='assist'&&c.mode!==2&&sim.assists.length===6&&replace==null){
    swapChoice=i;
    const list=sim.assists.map((s,j)=>'<button data-swap="'+j+'" class="entry" style="--tint:'+s.color+'">'+portrait(s.hero)+'<div><b>'+(j+1)+' · '+s.name+'</b><p>'+s.desc+'</p></div></button>').join('');
    show('exchange','替换哪一项支援？',heroes[c.hero].model+' / '+c.name,'<div class="loadout">'+list+'</div><div class="actions">'+action('cancelSwap','返回三选一','back')+'</div>');
    all('[data-swap]').forEach(b=>b.onclick=()=>pick(i,+b.dataset.swap));
    el('cancelSwap').onclick=showDraft;
    return;
  }
  if(!sim.choose(i,replace))return;
  audio.sfx('card');refreshBuild();resume();
}
function pause(){
  if(!sim||sim.state!=='play'||ended)return;
  paused=true;cancelAnimationFrame(raf);resetKeys();audio.mode('pause');
  if(sim.forgeLab){labPause();return}
  if(sim.drill){drillPause();return}
  const aids=sim.assists.map(s=>'<div class="entry" style="--tint:'+s.color+'">'+portrait(s.hero)+'<div><b>'+heroes[s.hero].model+' · '+s.name+'</b><p>'+s.desc+'</p></div></div>').join('');
  const rows=sim.build.map(s=>'<div class="entry" style="--tint:'+s.color+'">'+icon(s.id)+'<div><b>'+s.name+' · '+(s.awakened?'觉醒':'Lv.'+s.level)+'</b><p>'+(s.kind==='weapon'&&!s.awakened?s.hint:s.desc)+'</p></div></div>').join('');
  show('pause','作战暂停',sim.base.model+'  /  '+(sim.relay?'双星接力':sim.coach?(sim.coach.auto?'三星演示':'冠冕练习'):sim.trial?'无尽试炼':sim.duel?'冠冕挑战':sim.tower?'双星天塔':sim.rush?'首领连战':sim.route?'三境远征':db.hard?'超载':'标准')+'  /  '+playTime(),(sim.tower?towerPause():sim.relay?relayPause():sim.duel?'':pauseReport())+(sim.band?concertBrief():'')+(sim.aidCount?'<p class="aidTotal">支援 '+sim.assists.length+'/6 · 累计伤害加成 +'+sim.aidCount*5+'%</p>':'')+'<div class="loadout"><div class="rsPaused">'+pathPause()+'</div>'+effectEntries()+aids+rows+'</div><div class="tools"><button class="sound"></button><button class="full"></button><button id="reduce"></button><button id="manual">'+icon('help')+' 操作</button></div><div class="actions">'+action('return',sim.trial?'结束试炼':'结束本局','home')+action('resume','继续作战','play',true)+'</div>');
  const reduced=()=>txt('reduce',db.reduce?'特效 · 精简':'特效 · 完整');reduced();
  click('wire',()=>openWire());if(sim.band)bindConcertPause();
  click('autoPick',()=>{db.autopick=(db.autopick+1)%3;save();el('autoPick').innerHTML=pickLabel()});
  click('autoBurst',()=>{db.autoBurst=!db.autoBurst;save();el('autoBurst').innerHTML=burstLabel();el('autoBurst').setAttribute('aria-pressed',String(db.autoBurst))});
  el('reduce').onclick=()=>{db.reduce=!db.reduce;fx.reduce=db.reduce;fx.quality=db.reduce?.38:scale<1?.62:1;reduced();save()};
  if(sim.tower)bindTowerPause();
  syncSound();fullBtn();el('resume').onclick=resume;el('manual').onclick=guide;
  el('return').onclick=()=>{
    show('quit','结束本局？','RETREAT','<p>'+(sim.tower?'撤退会结算所获奖励并清除本次天塔营地。想保留进度，可返回暂停页选择暂存回城。':sim.relay?'撤退会记录本场战报，只有胜利才会获得接力星数和奖励。':sim.trial?'结束本次体验，不写入战绩。':'本局将提前结算，保留已获得的战利品。')+'</p><div class="actions">'+action('stay','返回')+action('leave','确认撤退','home',true)+'</div>');
    el('stay').onclick=pause;el('leave').onclick=()=>finish(true);
  };
}
function resume(){
  if(!sim||ended||sim.state!=='play')return;
  hide();paused=false;last=performance.now();elapsed=0;audio.mode('play');cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
}
function finish(quit=false){
  if(ended)return;
  paused=ended=true;cancelAnimationFrame(raf);resetKeys();
  if(sim.trial){
    audio.mode('menu');
    if(sim.drill){drillEnd();return}
    if(sim.coach){practiceEnd(quit);return}
    show('end','试炼结束',sim.base.model+'  /  无尽试炼',stats([[playTime(),'作战时间'],[sim.kills,'击破'],[sim.round,'轮次'],[sim.aidCount,'支援次数']])+slots(sim.build)+(sim.band?concertResult():'')+'<p>满配试炼仅供体验，不计入战绩和晶核。</p><div class="actions">'+action('home','返回基地','home')+action('testMore',sim.band?'更换搭档':sim.res.demo?.mode==='chord'?'换个组合':'换个流派','star')+action('again','再试一次','roll',true)+'</div>',false);
    el('home').onclick=home;el('again').onclick=()=>start(sim.res.demo?.mode||true);click('testMore',()=>{if(sim.band){home();teamRoom();return}const duo=sim.res.demo?.mode==='chord'&&R.chords[pathState.chord];home();pathHub();if(duo)openChords(...duo)});
    return;
  }
  settlement(quit);
}
function home(){
  cancelAnimationFrame(raf);hide();resetKeys();sim=null;hero?.dispose();hero=null;ally?.dispose();ally=null;fx=null;
  menu.hidden=false;battle.hidden=true;syncMenu();select(db.hero,false);audio.mode('menu');
}

// Action feedback and battle loop.
function notice(label,title,len=2){
  el('notice').innerHTML='<small>'+label+'</small>'+title;noticeTime=sim.t+len;
  reanimate(el('notice'),[{opacity:0,translate:'0 -1.1rem'},{opacity:1,translate:'none'}],{duration:175});
}
function event(e){
  fx.event(e,sim.t);audio.event(e);
  switch(e.type){
    case 'floor':notice((e.risk?'险路':'天塔')+'　/　'+e.index+' F',e.name,1.43);break;
    case 'tag':relayTransfer(e);break;
    case 'joint':concertCut(e);break;
    case 'answerHit':if(e.end===4)odeImpact(e);break;
    case 'wardBreak':notice('八式破阵　'+sim.round+' / 8',e.name+' · 破阵',1.42);break;
    case 'parry':notice('换人反击',sim.octave&&!sim.octave.open?'蓄力打断 · 合击破阵':'破防 · 扣除 9% 最大生命',1.15);break;
    case 'coda':notice(sim.base.model+' · 追击',Bonds.finales[e.hero].name,1.16);break;
    case 'crescendo':notice('连续完美 × '+sim.band.chain,'合击充满 · 增伤 26%',1.5);break;
    case 'duet':if(db.reduce&&!sim.band)notice(heroes[e.hero].model+' · 协同终结',e.name,1.2);break;
    case 'transform':notice(e.typeName,e.name,1.6);break;
    case 'court':notice('冠冕挑战',e.name,1.27);break;
    case 'mission':notice('FIELD',e.text,1.85);break;
    case 'native':notice('战区来袭',e.name,1.95);break;
    case 'wave':notice(sim.route?(e.boss?'BOSS':'第 '+(sim.route.leg+1)+' 境'):sim.rush?(sim.octave?'破阵 ':'连战 ')+sim.round+'/8':e.round&&!e.boss?'无尽 '+e.round:e.wave===6?'BOSS':'WAVE 0'+e.wave,e.name,1.82);break;
    case 'hurt':combo=0;break;
    case 'elite':notice('精英入侵',e.name);break;
    case 'kill':
      combo=sim.t-prevKill<2.4?combo+1:1;maxCombo=Math.max(combo,maxCombo);prevKill=sim.t;
      if(e.elite)notice('击破','精英歼灭',1.22);break;
    case 'ult':
      if(db.reduce){notice('终结技',sim.base.ult,1);break}
      el('cut').classList.remove('on');void el('cut').offsetWidth;el('cut').classList.add('on');slow=.36;break;
    case 'evolve':notice('武器觉醒',e.name,2.4);break;
    case 'support':notice(heroes[e.hero].model+' 支援',e.name,1.31);break;
    case 'pickup':if(['heal','bomb','magnet'].includes(e.id)&&sim.t>noticeTime)notice('拾取',{heal:'生命回复',bomb:'全境爆破',magnet:'全屏吸附'}[e.id],1);break;
  }
}
function txt(id,v){const a=el(id);if(a.textContent!==String(v))a.textContent=v}
const playTime=()=>clock(sim.t-(sim.trial||sim.rush?sim.endlessStart:0));
function syncHUD(){
  if(sim.relay)relayHUD();else if(sim.duel)courtHUD();else objectiveHud();artHUD();if(sim.band)concertHUD();
  const p=sim.p;
  if(sim.build!==shownBuild)refreshBuild();
  txt('level','Lv.'+p.level);txt('health',Math.ceil(p.hp)+' / '+p.maxHp);txt('clock',playTime());txt('kills',sim.kills);
  txt('wave',sim.relay?'接力　'+sim.relay.phase+' / 3':sim.duel?'阶段 '+sim.duel.phase+' / '+sim.duel.shields:sim.route?'第 '+(sim.route.leg+1)+' / 3 境':sim.rush?(sim.octave?'破阵 ':'连战 ')+sim.round+' / 8':sim.endless?(sim.trial?'试炼 ':'无尽 ')+sim.round+(sim.boss?' · 首领':' · '+Math.max(0,Math.ceil(sim.nextBossAt-sim.t))+'s'):sim.wave===6?'终局决战':'第 '+(sim.wave||1)+' / 5 波');
  el('life').style.width=p.hp/p.maxHp*100+'%';el('xp').style.width=min100(p.xp/p.next*100)+'%';
  el('life').style.background=p.hp/p.maxHp<.3?'#ff465c':'';
  if(sim.t>noticeTime)txt('notice','');
  if(sim.t-prevKill>2.4)combo=0;
  if(combo!==lastShown){
    el('combo').innerHTML=combo<8?'':combo+'<small>连 击</small>';lastShown=combo;
  }
  function cd(id,percent,info){
    const a=el(id);a.style.setProperty('--a',percent*3.6+'deg');a.classList.toggle('ready',percent>=100);a.querySelector('b').textContent=info;
  }
  cd('dash',100*(1-p.dashCd/p.dashMax),p.dashCd>0?p.dashCd.toFixed(1):'');
  cd('ult',p.energy,p.energy<100?Math.floor(p.energy)+'%':'');
  if(!prevEnergy&&p.energy>=100){audio.sfx('ready');if(!sim.relay&&!sim.coach?.auto&&sim.t>noticeTime)notice('已充能',sim.base.ult+'  '+(mobile?'可释放':'[ Q ]'),1.5)}
  prevEnergy=p.energy>=100;
  el('hint').hidden=!!sim.coach||(sim.band?sim.t-(sim.trial||sim.rush?sim.endlessStart:0):sim.t)>8;
  if(sim.coach)practiceHUD();
  if(sim.drill)drillHUD();
  if(sim.forgeLab)labHud();
  if(sim.tower)towerHUD();
  el('boss').hidden=!sim.boss;
  if(sim.boss){
    const k=sim.boss.hp/sim.boss.maxHp;
    const sealed=!!(sim.octave&&!sim.octave.open);
    el('boss').classList.toggle('sealed',sealed);
    const name=sim.duel?R.bosses[sim.duel.tier]:C.ZONES[sim.boss.zoneId??sim.stage].boss;
    $('#boss em').style.width=100*k+'%';$('#boss span').textContent=(sealed?'护阵 · ':sim.duel?(sim.duel.locked?'护盾 · ':''):k<=.5?'狂暴 · ':'')+name+(sim.endless&&!sim.rush?'·改  ':'  ')+Math.ceil(100*k)+'%';
    el('twinBoss').hidden=!sim.mirror;
    if(sim.mirror){
      const k=sim.mirror.hp/sim.mirror.maxHp;
      $('#twinBoss span').textContent=C.ZONES[sim.mirror.zoneId].boss+'　'+Math.ceil(100*k)+'%';
      $('#twinBoss em').style.width=100*k+'%';
    }
  }
}
const min100=x=>Math.min(100,x);
function engine(){
  if(renderer)return;
  renderer=new THREE.WebGLRenderer({canvas:field,alpha:true,antialias:true,powerPreference:'high-performance'});
  scene=new THREE.Scene();scene.background=new THREE.Color(0x171d3d);
  camera=new THREE.OrthographicCamera(-16,16,10,-10,.1,200);
  const keyLight=new THREE.DirectionalLight(0xfff9f1,2);
  keyLight.position.set(-5,9,5);scene.add(keyLight,new THREE.HemisphereLight(0xffffff,0x9eafff,1.8));
}
function size(){
  if(!fx||!renderer||battle.hidden)return;
  const w=battle.clientWidth,h=battle.clientHeight;
  const d=Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(2800000/(w*h)))*scale;
  renderer.setPixelRatio(d);renderer.setSize(w,h,false);
  fx.resize(w,h,Math.min(1.65,Math.max(scale,d)));
  if(paused&&sim)render(0);
}
// Parse the large, embedded WebPs only once, even during a long relay.
ART.forEach((src,h)=>css('pilotArt'+h,'url("'+src+'")'));
function refreshPilot(duet,donor){
  css('glow',sim.base.color);
  el('hpface').style.backgroundImage=$('#cut>div').style.backgroundImage='var(--pilotArt'+sim.hero+')';
  const [x,y]=faces[sim.hero];
  el('hpface').style.backgroundSize='470%';el('hpface').style.backgroundPosition=((x*4.7-.5)/3.7*100)+'% '+((y*2.646-.5)/1.646*100)+'%';
  $('#cut>div').style.backgroundPositionY=((y-.125)/.75*100)+'%';
  el('hpface').dataset.model=sim.base.model;
  el('cut').querySelector('aside')?.remove();$('#cut strong').innerHTML='<small>'+sim.base.model+'  /  '+sim.base.name+'</small>'+sim.base.ult;el('cut').className='';
  el('cut').classList.toggle('duetCut',duet);
  if(duet){
    const partner=document.createElement('aside');partner.innerHTML='<span>'+(sim.band?'搭档支援':'协同终结')+'　/　'+heroes[donor].model+'</span><b>'+(R.together[donor])+'</b>';
    partner.style.backgroundImage='linear-gradient(100deg,transparent 34%,#0c193a18 61%,#101f3ecf),var(--pilotArt'+donor+')';
    partner.style.setProperty('--face',faces[donor][0]*100+'%');
    partner.style.setProperty('--facey',faces[donor][1]*100+'%');
    partner.style.setProperty('--c',heroes[donor].color);
    el('cut').append(partner);
  }
  $('#ult>div').innerHTML=icon(ults[sim.hero]);
}
function start(trial=false){
  cancelAnimationFrame(raf);resetKeys();hide();clearTimeout(toastTimer);el('toast').hidden=true;
  try{engine()}catch(e){
    console.error(e);home();show('failure','无法创建 3D 画面','WEBGL','<p>请使用支持 WebGL 的 Chrome 或 Edge 浏览器，开启图形加速后重新打开游戏。</p>');return;
  }
  menu.hidden=true;battle.hidden=false;paused=false;ended=false;
  const practice=trial==='watch'||trial==='practice',court=trial==='court',st=pathState,twin=trial==='relay';
  const preview=practice?Coach.plan(st.id,st.tier):null;
  const tower=trial==='tower',lab=trial==='lab',guide=trial==='drill',roster=tower?Spire.roster(db,skyTicket.checkpoint):lab?labRoster():guide?drillRoster():db;
  const config=twin?Relay.config(relayTicket):practice?Coach.config(preview):C.loadout(roster);
  if(tower)skyConfig(config,skyTicket.checkpoint);
  const team=tower||lab||guide||db.band.enabled&&[false,true,'trip','rush','octave'].includes(trial);
  battle.classList.toggle('testing',lab);el('forgeLab').hidden=!lab;
  battle.classList.toggle('drill',guide);el('drillCard').hidden=!guide;
  for(const f of all('#controls .learn'))f.classList.remove('learn');
  el('odeBadge').hidden=el('teamCue').hidden=el('jointCall').hidden=true;
  el('joint').hidden=!twin&&!team;
  battle.classList.toggle('inTeam',team||twin);
  el('coaching').hidden=!practice;
  el('takeOver').hidden=trial!=='watch';battle.classList.toggle('practice',practice);
  el('tag').classList.remove('pursuit');el('tag').hidden=!(twin||team);el('relayBar').hidden=!twin;
  battle.classList.toggle('isRelay',twin);
  if(court){
    config.contracts=[];config.depth=0;
    config.signs=config.signs.filter(i=>![2,11,14,18].includes(i));
  }
  fx=new CombatFX(el('fx'));sim=new Sim(twin?Relay.hero(relayTicket.team[0]):roster.hero,court||twin||practice||guide||lab||tower?0:db.hard,event,config);
  if(practice&&!Coach.start(sim,preview,trial==='practice')){home();return}
  if(practice)practiceHUD();
  if(team&&!Concert.start(sim,Concert.config(roster))){home();toast('请检查当前编队和武器位');return}
  if(tower&&!Spire.start(sim,skyTicket)){home();toast('无法启动天塔，请检查编队');return}
  if(lab&&!Forge.lab(sim,planTeam.labMode||0)){home();return}
  if(lab)sim.forgeLab.showVow=!!planTeam.loanVow;
  if(lab&&planTeam.loanEnd>=0)Forge.routine(sim,sim.forgeLab.mode,Forge.forms(sim),sim.band.style);
  if(guide&&!Concert.drill(sim)){home();return}
  if(twin&&!Relay.start(sim,relayTicket,db.band.auto)){home();toast('重新选择两位战姬再来挑战');return}
  if(trial==='trip')Journey.start(sim,nextTrip.nodes,nextTrip.side);
  ally?.dispose();ally=null;
  if(trial==='duet'&&R.paths[st.guest]?.hero!==db.hero&&R.paths[st.guest]){
    sim.res.echo=st.guest;sim.res.known[st.guest]=3;
  }
  const echo=sim.res.echo,duet=!!sim.band||echo>=0&&sim.res.known[echo]===3,donor=sim.band?Concert.reserve(sim):R.paths[echo]?.hero;
  if(duet){
    ally=createHero(donor,team?sim.sets[0]:-1,twin||practice?0:db.vault.halo[donor]);ally.root.visible=false;scene.add(ally.root);
    ally.root.scale.setScalar(.94);
  }
  hero?.dispose();hero=createHero(sim.hero,sim.sets[0],sim.res.halo);scene.add(hero.root);hero.root.rotation.y=0;
  combo=maxCombo=prevKill=lastShown=noticeTime=lowTime=elapsed=slow=aim=0;scale=1;camX=camZ=guardZoom=guardX=guardZ=0;prevEnergy=false;
  fx.reduce=db.reduce;fx.quality=db.reduce?.38:1;
  refreshPilot(duet,donor);
  el('hint').innerHTML=mobile?'拖动移动 · 自动攻击 · 收集晶体升级':'<kbd>WASD</kbd> 移动  <kbd>空格</kbd> 冲刺  <kbd>Q</kbd> 终结技  <kbd>Esc</kbd> 暂停';
  txt('notice','');txt('combo','');
  if(sim.band){
    relayStandby();setConcertControls();
    el('hint').textContent=mobile?'冲刺后点头像换人　满槽点合击':'空格冲刺 → F 完美换人　·　G 合击';
  }
  if(twin){
    el('hint').textContent=mobile?'金条亮起时点后援头像反击':'金条亮起时按 F 换人反击';
  }
  if(court){
    if(st.tier>R.maxTier(db,st.id)||!Court.start(sim,st.id,st.sides[st.id],st.tier,st.pair)){home();toast('请先解锁该难度');return}
    el('hint').textContent='踩亮光印破盾　·　破盾后能量充满';
  }
  if(trial==='demo'||trial==='duet'||trial==='chord'){
    sim.res.demo={mode:trial,id:st.id,fork:st.sides[st.id],pair:st.pair};
    sim.startTrial();notice((trial==='duet'?'合击试玩':'满配试玩')+'　/　不计战绩',trial==='duet'?(mobile?'点终结技':'按 Q')+'召唤 '+heroes[donor].model:forkTitle(st.id,st.sides[st.id]),2.4);
  }
  if(trial==='chord'&&Arts.tryChord(sim,st.chord))notice('双变奏试玩　/　不计战绩',surgeNames(sim.res),2.4);
  refreshBuild();size();
  if(tower){refreshBuild();render(0);audio.sfx('start');towerCamp();return}
  if(trial==='rush'||trial==='octave'){
    if(!sim.startRush(trial==='octave')){home();toast('破阵需要双人编队');return}refreshBuild();render(0);audio.sfx('start');showDraft();return;
  }
  if(trial===true){
    sim.startTrial();refreshBuild();render(0);audio.sfx('start');showDraft();return;
  }
  audio.sfx('start');audio.mode('play');last=performance.now();raf=requestAnimationFrame(frame);
}
function render(dt){
  const tier=sim.duel?.tier??-1;
  const room=sim.tower?.room,spire=room?.boss?(room.id===7?3:room.f>=20?2:1):0;
  if(!arena||arena.zone!==sim.stage||arena.court!==tier||arena.spire!==spire){
    arena?.dispose();arena=createArena(scene,sim.stage,tier,spire);arena.spire=spire;arena.zone=sim.stage;arena.court=tier;
  }
  const w=fx.w,h=fx.h,p=sim.p,t=sim.t;
  const factor=1-Math.exp(-dt*13);
  camX+=(p.x-camX)*factor;camZ+=(p.y-camZ)*factor;
  const shake=db.reduce?0:fx.shake*scale;
  // Ease the counter warning into view. Retain the last offset as the boss falls.
  const court=sim.duel||sim.relay;
  const focus=(court||sim.band&&!db.reduce&&Concert.charging(sim))&&sim.boss;
  const pull=court?1:1-Math.exp(-dt*(focus?6.5:4.6));
  guardZoom+=((focus?1:0)-guardZoom)*pull;
  guardX+=((focus?fit((focus.x-camX)*.25,-2.4,2.4):0)-guardX)*pull;
  guardZ+=((focus?fit((focus.y-camZ)*.2,-1.45,1.45):0)-guardZ)*pull;
  const x=camX+shake*Math.sin(t*118)+guardX;
  const z=camZ-.52-.9*guardZoom+shake*Math.cos(t*145)+guardZ;
  const target=1+.107*Math.min(1,t/220)-(db.reduce?0:.18*Math.exp(-t*2)+.073*Math.exp(-(t-fx.cast)*3.4));
  const u=(1-guardZoom)*Math.min(h/16.6,w/19.7)/target+guardZoom*Math.min(h/19.15,w/22.4)/Math.max(.97,target);
  camera.left=-w/2/u;camera.right=-camera.left;camera.top=h/2/u;camera.bottom=-camera.top;
  camera.position.set(x,48*fy,z+48*fz);camera.lookAt(x,0,z);camera.updateProjectionMatrix();
  arena.update(sim,dt,db.reduce);
  const motion=sim.coach?.auto&&sim.coach.move||input;
  const moving=Math.min(1,Math.hypot(motion.x,motion.y));
  const want=p.dash>0?sim.dashAngle:(moving&&(t-fx.attack>.245||sim.hero===1)?Math.atan2(motion.y,motion.x):p.angle);
  const diff=Math.PI/2-want-aim;
  aim+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*26));
  hero.root.rotation.y=aim;hero.root.position.set(p.x,0,p.y);
  hero.update(t,dt,moving,fit(1-(t-fx.attack)/.34,0,1),p.dash/.18,Math.min(1,p.ult*3));
  if(ally){
    const q=sim.res.duet;
    ally.root.visible=!!q;
    if(q){
      const power=Math.min(1,Math.max(0,(q.until-t)*5),Math.max(0,(2.2+t-q.until)*6));
      ally.root.scale.setScalar(.88*(.09+.91*power));
      ally.root.position.set(q.x,.18+.1*Math.sin(t*5.41),q.y);
      ally.root.rotation.y=Math.PI/2-q.angle;
      ally.update(t+1.18,dt,moving,1-fit((t-q.at+.44)/.44,0,1),0,power);
    }
  }
  renderer.render(scene,camera);fx.draw(sim,x,z,u,fy,fz,dt);syncHUD();
}
function frame(now){
  if(!sim||paused)return;
  const wall=fit((now-last)*.001,0,.16);last=now;
  slow=Math.max(0,slow-wall);elapsed+=wall*(slow>0?.38:1)*(sim.coach?.rate||1);
  if(sim.t>1&&scale>.72){
    lowTime=fit(lowTime+(wall>1/32?wall:-wall*.45),0,2);
    if(lowTime>=1.4){scale=.72;fx.quality=db.reduce?.38:.62;size()}
  }
  const down=(...list)=>+list.some(k=>keys.has(k));
  input.x=stick?stick.dx:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
  input.y=stick?stick.dy:down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  let steps=0;
  while(elapsed>=1/60&&sim.state==='play'){
    sim.step(1/60,input);elapsed-=1/60;steps++;input.joint=input.tag=input.ult=input.dash=false;
  }
  if(steps||sim.t===0){render(steps/60);audio.update(sim.t,sim.stage,sim.endless||sim.boss?300:sim.route?Journey.progress(sim):sim.t*sim.scenarioScale)}
  if(sim.state==='camp'){towerCamp();return}
  if(sim.state==='route'){routeStop();return}
  if(sim.state==='level'&&!tryAuto()){showDraft();return}
  if(sim.state!=='play'){finish();return}
  raf=requestAnimationFrame(frame);
}
el('start').onclick=()=>start();el('trial').onclick=()=>start(true);el('pause').onclick=pause;
function release(){stick=null;el('pad').style.display='none'}
function resetKeys(){keys.clear();release();input.joint=input.tag=input.dash=input.ult=false;input.x=input.y=0}
function battleInput(id){
  if(paused||!sim||id==='joint'&&sim.octave&&!Forge.canBreak(sim))return;
  takePractice();input[id]=true;
}
for(const id of ['dash','ult','tag','joint']){
  el(id).addEventListener('pointerdown',e=>{e.preventDefault();battleInput(id)});
  el(id).onclick=e=>{if(!e.detail)battleInput(id)};
}
battle.addEventListener('pointerdown',e=>{
  if(paused||e.target.closest('button'))return;
  if(e.button===2){takePractice();input.dash=true;return}
  if(stick||e.button!==0)return;
  takePractice();battle.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
  Object.assign(el('pad').style,{display:'block',left:stick.x+'px',top:stick.y+'px'});$('#pad span').style.transform='none';
});
battle.addEventListener('pointermove',e=>{
  if(!stick||e.pointerId!==stick.id)return;
  const x=e.clientX-stick.x,y=e.clientY-stick.y,n=Math.max(30,Math.hypot(x,y));
  stick.dx=x/n;stick.dy=y/n;$('#pad span').style.transform='translate('+37*stick.dx+'px,'+37*stick.dy+'px)';
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])battle.addEventListener(type,e=>{if(e.pointerId===stick?.id)release()});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.code;
  if(k==='Escape'||k==='KeyP'){
    if(!e.repeat){if(modal)dismiss();else if(sim)pause()}return;
  }
  if(modal==='camp'&&!e.repeat&&campKey(k,e))return;
  if(modal==='roads'&&!e.repeat&&/^Digit[12]$/.test(k)){
    $('[data-road="'+(+k.slice(-1)-1)+'"]')?.click();return;
  }
  if(modal==='exchange'&&!e.repeat){
    if(/^Digit[1-6]$/.test(k))pick(swapChoice,+k.slice(-1)-1);
    return;
  }
  if(modal==='profile'&&!e.repeat){
    if(k==='ArrowLeft'||k==='ArrowRight')el(k==='ArrowLeft'?'leftHero':'rightHero').click();
    return;
  }
  if(modal==='levelup'&&!e.repeat){
    if(/^Digit[1-9]$/.test(k))pick(+k.slice(-1)-1);
    if(k==='KeyR')el('reroll')?.click();
    return;
  }
  if(modal)return;
  if(!sim){
    if(e.repeat)return;
    if(k==='ArrowLeft'||k==='ArrowRight')select((db.hero+(k==='ArrowLeft'?-1:1)+heroes.length)%heroes.length);
    if(k==='Enter'&&!document.activeElement.closest('button'))start();
    return;
  }
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  if(sim.coach?.auto&&['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','Space','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyF'].includes(k))takePractice();
  keys.add(k);if(k==='Space'||k==='ShiftLeft')input.dash=true;
  if(k==='KeyQ'||k==='KeyE')input.ult=true;
  if(k==='KeyF'&&sim.band)input.tag=true;
  if(k==='KeyG'&&sim.band)battleInput('joint');
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('resize',size);
function lost(){resetKeys();if(sim&&!paused)pause()}
window.addEventListener('blur',lost);document.addEventListener('visibilitychange',()=>{if(document.hidden)lost()});
field.addEventListener('webglcontextlost',e=>{e.preventDefault();lost();toast('图形设备连接中断，已暂停作战')});
field.addEventListener('webglcontextrestored',()=>{size();toast('画面已恢复，可继续作战')});
})();
