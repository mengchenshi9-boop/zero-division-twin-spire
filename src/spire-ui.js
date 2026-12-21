let skyTicket={},towerLevel=0,towerSeed='',towerDaily=false;
const towerIndex=newDialog('towerIndex','天塔藏品与流派');
const towerGlyph=()=>'<svg class="towerGlyph" viewBox="0 0 56 62" aria-hidden="true"><path d="m28 1 5 10-5 9-5-9zm-9 12-6 15 11-7v19l-8-7-7 4 12 12-13 5 20 6 20-6-13-5 12-12-7-4-8 7V21l11 7-6-15-9 11z" fill="currentColor"/><path d="m1 27 8 1 8 7-7-2zm54 0-8 1-8 7 7-2z" fill="currentColor"/></svg>';
const skyNumber=n=>n.toLocaleString('en-US');
const towerTag=()=>{const s=db.sky.camp;el('towerBtn').innerHTML=towerGlyph()+'<b>'+(s?'续爬 '+(s.won===30?'王座':s.won+1+'F'):'双星天塔')+'</b>'};
function skyConfig(config,s){
  config.depth=0;config.contracts=[];
  if(s){
    config.bonus={...s.meta};config.sets=s.sets.slice();config.signs=s.report.signs.slice();
    config.gearIds=s.report.gear.slice();
  }
}
const floorLabel=t=>t.won===30?'天外王座':two(t.won+1)+' F';
const famTag=(id,text='')=>'<span class="familyTag" style="--f:'+Spire.families[id].color+'">'+Spire.families[id].name+text+'</span>';
const towerLaw=i=>Spire.laws.slice(1,i+1).map(t=>t.split(' · ')[0]).join(' / ')+'　·　敌人生命 +'+25*i+'%，伤害 +'+(10.5*i)+'%　·　图鉴内查看规则';
function towerLobby(){
  const b=db.sky,s=b.camp,c=s?.report.band,pair=c?.team||[db.hero,db.band.mate],key=Relay.index(...pair);
  const ode=Pledge.list[key],max=Spire.maxScale(db),scale=s?s.scale:Math.min(max,towerLevel),v=s?.report.sky.vow||b.branches[key]||1;
  const emblem=s?Sky.finish(key,s.report.forge.end):ode;
  const best=b.best[key],n=b.relics.filter(Boolean).length,extra=b.secret[key];
  const seed=towerDaily?Relay.clockDay():towerSeed;
  const head='<div class="towerHero"><div class="towerHeader">'+towerGlyph()+' <span>ZERO DIVISION　 /　 TWIN SPIRE</span></div>'+
    '<h2>双星天塔</h2><p>交替主攻，穿越三十层浮空遗迹。<br>攒够 <b>12 颗挑战星</b>，登顶再战天外王座。</p>'+
    '<div class="towerRecords"><div><small>最高层</small><strong>'+Math.max(...b.best)+'<em> / 30</em></strong></div><button id="towerBoard"><small>搭档榜 · 最高分</small><strong>'+skyNumber(b.record)+' '+icon('shift')+'</strong></button><button id="towerShelf"><small>遗物图鉴</small><strong>'+n+'<em> / 16</em> '+icon('shift')+'</strong></button></div></div>';
  const party='<div class="towerCrew">'+odeIcon(key)+'<div><small>'+(s?'已暂存　·　天阶 '+s.scale:'当前搭档　·　最高 '+best+' 层'+(extra?'　王座已破':''))+'</small><strong>'+teamLabel(pair)+'</strong><span>'+emblem.name+'　·　'+vowName(key,v)+'</span></div>'+
    (s?'<b>★ '+s.stars+'</b>':'<button id="towerGroup">换搭档 '+icon('swap')+'</button>')+'</div>';
  const choices=s?'<div class="towerMemo"><b>继续前往　'+floorLabel(s)+'</b><span>生命 '+s.hp+'　·　'+skyNumber(s.points)+' 分　·　路线 '+s.seed+'</span>'+
    '<small>可在营地切换流派和终式。撤离结算后可更换搭档重新登塔。</small></div>':
    '<div class="towerOpts"><label>挑战难度<select id="towerScale" aria-label="选择天阶">'+Array.from({length:6},(_,i)=>'<option value="'+i+'" '+(i===scale?'selected':'')+(i>max?' disabled':'')+'>天阶 '+i+'　'+(!i?'标准':i>max?'通关上阶解锁':'敌方生命 +'+25*i+'%')+'</option>').join('')+'</select></label>'+
    '<label>路线编号<input id="towerCode" type="text" inputmode="numeric" maxlength="10" placeholder="留空随机" value="'+seed+'" '+(towerDaily?'readonly':'')+'></label><button id="dailyTower" aria-pressed="'+towerDaily+'">'+(towerDaily?'今日 ✓':'今日路线')+'</button></div>';
  const intro=s?'进入上一次保存的营地，出征从本层开头继续。':'满配入塔，借用专属终式、羁绊进化和当前装备的融合技。每 2 层选词条，每 5 层选遗物，营地自动保存。';
  modal='tower';overlay.hidden=false;box.className='spireLobby';box.scrollTop=0;
  box.innerHTML='<button id="close" aria-label="关闭">'+icon('close')+'</button>'+head+'<div class="towerPanel">'+party+choices+'<div id="towerLaws" '+(scale?'':'hidden')+'>'+towerLaw(scale)+'</div>'+ 
    '<div class="towerActions"><span>'+intro+'</span><button class="towerGo" id="towerGo">'+(s?'继续登塔':'开始登塔')+icon('go')+'</button></div></div>';
  click('close',hide);click('towerShelf',()=>towerArchive());click('towerBoard',()=>towerArchive(null,3));
  click('towerGroup',()=>teamRoom(pair,0,null,false,{name:'双星天塔',back:towerLobby}));
  if(!s){
    el('towerScale').onchange=e=>{towerLevel=+e.target.value;el('towerLaws').hidden=!towerLevel;el('towerLaws').textContent=towerLaw(towerLevel)};
    el('towerCode').oninput=e=>{const a=e.target.value.replace(/\D/g,'');towerSeed=e.target.value=a?String(Math.min(4294967295,+a)):''};
    click('dailyTower',()=>{towerDaily=!towerDaily;towerLobby()});
  }
  click('towerGo',()=>{
    skyTicket=s?{checkpoint:s}:{scale:Math.min(max,towerLevel),seed:towerDaily?Relay.clockDay():towerSeed?+towerSeed:undefined};
    start('tower');
  });
}
function towerArchive(active=null,page=0){
  const f=active?Spire.count(active):[],b=db.sky;
  const heading='<div class="panelTitle"><div><small>TWIN SPIRE　/　'+(active?'本局路线 '+active.seed:'收藏与攻略')+'</small><h2>'+(active?'登塔行囊':'天塔图鉴')+'</h2></div><button id="shelfClose" aria-label="关闭">'+icon('close')+'</button></div>';
  const tabs='<div class="shelfTabs">'+['遗物 '+b.relics.filter(Boolean).length+'/16','词条 '+b.affixes.filter(Boolean).length+'/24','流派与规则','搭档战绩'].map((s,i)=>'<button data-shelf-tab="'+i+'" aria-pressed="'+(i===page)+'">'+s+'</button>').join('')+'</div>';
  const stuff=page===0?Spire.relics:Spire.boons,seen=page===0?b.relics:b.affixes,own=active&&(page===0?active.relics:active.boons);
  const parts=stuff.slice().sort((a,b)=>own?(own[b.id]||0)-(own[a.id]||0):0).map(e=>{
    const id=e.id,has=own?.[id],color=Spire.families[e.family].color;
    return '<div class="towerItem '+(has?'carried':'')+'" style="--f:'+color+'">'+(page===0?dropIcon(id):'<i>'+icon(e.icon)+'</i>')+
      '<div><b>'+e.name+'</b> '+famTag(e.family)+'<em>'+(has?'携带 ×'+has:seen[id]?'已收集':'未收集')+'</em><p>'+e.desc+'</p></div></div>';
  }).join('');
  const rules='<div class="towerRules">'+Spire.families.map((q,i)=>'<article>'+famTag(i,active?' · '+f[i]:'')+
    '<p><b>2 层</b>　'+q.small+'</p><p><b>5 层</b>　'+q.large+'</p></article>').join('')+'</div>'+
    '<p>每次选择同类词条或遗物，流派层数 +1。词条最多升到 3 级，数值叠加。遗物每件只出现一次。每局从新牌组开始，收集记录在结算时存入图鉴。</p>'+
    '<p>每层开局充满大招和合击。先合击，冲刺再换人，等合击槽充满后让另一位出招。金环亮起时换人能打断首领蓄力。营地可以调整流派、终式、攻守进化及自动合击。</p>'+
    '<p>每层完成额外要求获得 1 颗星。每过两层获得词条，每过五层获得遗物。登顶后满 12 星可以加赛两波双王。首次击破王座的搭档获得永久「王座回响」，专属终式会额外触发一次装备融合技。险路有额外陨石和敌人，分数翻倍，额外获得 1 星砂。每个守门营地结算累计的 3 次险路，补 1 次重抽。</p>'+
    '<p>奖励按已过层数、星数和险路结算。每过 2 层得 1 星砂，每击破两组守门人优先掉落未拥有的双人装备。天塔战绩独立，天阶逐次解锁，上限 5。今日路线按本地日期轮换，输入同一编号可重走路线。</p><div class="lawList">'+Spire.laws.slice(1).map((q,i)=>'<p><b>天阶 '+(i+1)+'</b>　'+q+'</p>').join('')+'</div><p>高天阶保留低天阶规则。每阶敌人生命 +25%，伤害 +10.5%，得分 +22%。可自由返回已解锁的任一天阶。</p>';
  towerIndex.innerHTML=heading+tabs+'<div class="shelfScroll">'+(page===3?spireBoard(active):page===2?rules:'<div class="shelfGrid">'+parts+'</div>')+'</div>';
  click('shelfClose',()=>towerIndex.close());bind('shelf-tab',i=>towerArchive(active,+i));
  if(page===3)wireSpireBoard(active);
  if(!towerIndex.open)towerIndex.showModal();towerIndex.scrollTop=0;
}
function packSummary(t){
  const score=Spire.count(t);
  return '<button class="packSummary" id="inspectPack">'+Spire.families.map((q,i)=>'<span class="'+(score[i]>=2?'lit':'')+'" style="--f:'+q.color+'">'+q.name+' <b>'+score[i]+'</b></span>').join('')+
    '<b>行囊 '+icon('shift')+'</b></button>';
}
function offerView(t){
  const card=t.pick===1,kind=card?'词条':'遗物',scores=t.family;
  const cards=t.offers.map((id,i)=>{
    const v=(card?Spire.boons:Spire.relics)[id],f=Spire.families[v.family],n=scores[v.family],l=card?t.boons[id]:0;
    const part=card?'<div class="spireSigil">'+icon(v.icon)+'</div>':dropIcon(id);
    const goal=n<2?2:5,tip=(n===1?'激活 · '+f.small:n===4?'激活 · '+f.large:n>=5?'流派已圆满':n+1+' / '+goal+'　'+(goal===2?f.small:f.large));
    return '<button class="spireOffer" data-spire-pick="'+i+'" style="--f:'+f.color+'"><em>0'+(i+1)+'</em>'+part+
      '<div><small>'+f.name+'　/　'+(l?'等级 '+l+' → '+(l+1):card?'新词条':'稀有遗物')+'</small><h3>'+v.name+'</h3><p>'+v.desc+'</p></div><span>'+tip+'</span></button>';
  }).join('');
  return '<div class="campHeadline"><b>'+(t.won?'选择天塔':'选择起始')+kind+'</b><span>三选一　·　仅本次攀登生效</span><button id="spireRoll" '+(t.rolls?'':'disabled')+'>'+icon('roll')+'重抽 '+t.rolls+'</button></div><div class="spireOffers">'+cards+'</div>';
}
function roadView(t){
  const m=Spire.level(t),z=C.ZONES[m.stage],c=sim.band,k=c.key,f=c.forge;
  const advice=['保持移动，让群攻覆盖敌群。','精英分三批出现，留好合击。','避开红色落点，在最后一刻冲刺。','先让一人合击，换人补满槽。等 3 秒，再让另一人合击。','跟随金色引导，走进光圈。','首领金环亮起时换人打断。','双王同时登场，留好换人和大招。','两波双王接连登场，挑战失败仍保留登顶成绩。'][m.id];
  const path='<div class="campRoads">'+['稳行','险路'].map((name,j)=>'<button data-risk="'+j+'" aria-pressed="'+(t.risk===!!j)+'">'+icon(j?'fury':'heal')+
    '<div><b>'+name+'</b><small>'+(j?'额外陨石、敌人更强　·　双倍分数、星砂 +1':'过层恢复 '+(t.scale>=4?4:8)+'% 生命')+'</small></div></button>').join('')+'</div>';
  const att=sim.band.forge.vow,info=Pledge.list[k];
  return '<div class="campMission" style="--stage:var(--map'+(m.stage>>2)+');--zx:'+(m.stage%2*100)+'%;--zy:'+((m.stage>>1)%2*100)+'%"><div><small>'+z.name+'　·　'+(m.id===2?'存活 '+m.cap+' 秒':'限时 '+m.cap+' 秒')+'</small><h3>'+m.name+'</h3><b>'+m.hint+(m.boss||m.id===3||m.id===4?'':'　'+m.target+(m.id===2?' 秒':' 体'))+'</b><p>'+advice+'</p></div>'+
    '<span>★　'+m.star+'</span></div>'+path+
    '<div class="campVow"><button id="changeVow" title="切换攻守羁绊">'+odeIcon(att===1?28:29)+'<div><b>'+(att===1?'攻':'守')+' · '+vowName(k,att)+'　⇄</b><small>'+(att===1?info.a:info.b)+'</small></div></button>'+
    '<button id="campAuto" aria-pressed="'+c.auto+'">自动合击　'+(c.auto?'开':'关')+'</button></div>'+tuneBar();
}
function towerCamp(){
  if(!sim?.tower||sim.state!=='camp')return;
  const g=sim,t=g.tower,c=g.band,m=Spire.level(t),last=t.won===Spire.top;
  paused=true;cancelAnimationFrame(raf);resetKeys();audio.mode('level');towerSave();
  modal='camp';overlay.hidden=false;box.className='spireCamp';box.scrollTop=0;
  const stats='<div class="campHead">'+towerGlyph()+'<div><small>天阶 '+t.scale+'　 /　'+(last?'加赛':t.won?'已过 '+t.won+' 层':'双星天塔')+'</small><h2>'+floorLabel(t)+'　'+(t.pick?'星间补给':m.boss?'首领挑战':'登塔营地')+'</h2></div>'+
    '<div class="campVitals"><b>★ '+t.stars+' <em>/ 12</em></b><span>生命 '+Math.ceil(g.p.hp)+' / '+g.p.maxHp+'</span><span>'+skyNumber(t.points)+' 分</span></div></div>';
  const trail='<div class="towerLine">'+Array.from({length:30},(_,i)=>'<i class="'+(i<t.won?'lit':i===t.won?'now':'')+((i+1)%5===0?' peak':'')+'"></i>').join('')+'</div>';
  const note=last?'已登顶，撤离可直接结算。':!savable||corrupt?'暂存仅在本页有效':!t.won?'路线 '+t.seed+'　·　营地已保存':(t.lastStar?'上一层挑战 ★ 达成':'上一层过关')+'　·　已保存';
  const actions='<div class="campFoot"><small>'+note+'</small><button id="campHome">'+icon('home')+'暂存回城</button><button id="campRetire">'+(last?'登顶结算':'撤离结算')+'</button>'+
    (!t.pick?'<button class="towerGo" id="campEnter">'+(last?'挑战王座':'出发')+icon('go')+'</button>':'')+'</div>';
  box.innerHTML=stats+trail+packSummary(t)+(t.pick?offerView(t):roadView(t))+actions;
  click('campHome',()=>{towerSave();home();toast(savable&&!corrupt?'已暂存至当前营地，点击天塔继续':'本页内可继续，关闭前请先导出存档')});
  click('campRetire',()=>{
    if(last){if(Spire.retire(g))finish();return}
    show('bank','结束本次攀登？','TWIN SPIRE　/　'+t.won+' F','<p>撤离将清除当前营地，结算已过楼层和战利品。</p><div class="actions">'+action('backCamp','返回营地','back')+action('confirmBank','撤离结算','home',true)+'</div>',false);
    click('backCamp',towerCamp);click('confirmBank',()=>{if(Spire.retire(g))finish(true)});
  });
  click('inspectPack',()=>towerArchive(t,2));
  click('spireRoll',()=>{if(Spire.reroll(g)){audio.sfx('card');towerCamp()}});
  bind('spire-pick',s=>{if(Spire.choose(g,+s)){audio.sfx('card');towerCamp()}});
  bind('risk',s=>{t.risk=!!+s;towerCamp()});
  click('tunePair',()=>openTune(towerCamp));
  click('campAuto',()=>{c.auto=!c.auto;jointLabel();towerCamp()});
  click('changeVow',()=>{c.forge.vow=c.forge.vow===1?2:1;towerCamp()});
  click('campEnter',()=>{
    towerSave();
    if(!Spire.enter(g))return;
    camX=camZ=guardZoom=guardX=guardZ=0;el('odeBadge').hidden=el('jointCall').hidden=true;el('teamCue').hidden=true;
    fx=new CombatFX(el('fx'));fx.reduce=db.reduce;fx.quality=db.reduce?.38:scale<1?.62:1;
    size();refreshBuild();resume();
  });
}
function campKey(k,e){
  if(!sim?.tower||e.target.closest('select,input'))return false;
  if(/^Digit[123]$/.test(k))$('[data-spire-pick="'+(+k.slice(-1)-1)+'"]')?.click();
  else if(k==='KeyR')el('spireRoll')?.click();
  else if(k==='Enter'&&!e.target.closest('button'))el('campEnter')?.click();
  else return false;
  e.preventDefault();return true;
}
function towerSave(){
  const cp=Spire.checkpoint(sim);
  if(cp){db.sky.camp=cp;save();towerTag()}
}
function towerHUD(){
  const t=sim.tower,m=t.room;
  if(!m)return;
  const done=t.exit?.star??Spire.mark(t,sim),count=Math.min(m.target,t.count);
  txt('wave',(t.risk?'险路 ':'天塔 ')+(m.f>30?'王座':m.f+' / 30'));
  txt('clock',clock(Math.max(0,Math.ceil(m.cap-(t.exit?.dt??sim.t-t.start)-1e-6))));
  txt('level',m.f>30?'王座':m.f+' F');
  el('xp').style.width=100*count/m.target+'%';
  txt('place',m.name+'　'+count+' / '+m.target);
  txt('goal',t.exit?'目标达成 · 终式收尾':m.id===3&&count===1?(t.by[sim.band.active]===sim.band.byHero[sim.band.active]?'当前战姬再合击':'换给另一人再合击'):m.hint);
  txt('climate',(done?'★ ':'☆ ')+m.star);
  el('mission').classList.toggle('done',done);
  el('hint').hidden=true;
  if(!t.exit&&t.scale>=5&&t.chainTime-sim.t<=3){el('hint').hidden=false;txt('hint','换人解锁链　'+Math.max(0,t.chainTime-sim.t).toFixed(1)+'s')}
  if(m.id===3&&t.count<2){
    el('hint').hidden=false;
    const other=sim.band.byHero[sim.band.active]!==t.by[sim.band.active];
    const wait=Math.max(0,sim.band.jointAt+3-sim.t);
    txt('hint',other?(mobile?'点头像换人，合击立即充满':'按 F 换人，合击立即充满'):wait>0?'合击冷却 '+wait.toFixed(1)+' s':mobile?'点合击，点亮星印':'按 G 合击，点亮星印');
  }
}
function towerPause(){
  const t=sim.tower;
  return '<div class="towerPause">'+(t.scale?'<p>'+towerLaw(t.scale)+'</p>':'')+'<p>第 '+t.room.f+' 层　·　'+t.room.hint+'　·　★ '+t.room.star+'</p>'+
    packSummary(t)+'<button class="skyBtn" id="pauseBank">暂存回城 · 下次从本层开头继续</button></div>';
}
function bindTowerPause(){
  click('inspectPack',()=>towerArchive(sim.tower));
  click('pauseBank',()=>{home();toast('已保留进层前的营地')});
}
function towerEnd(r,quit){
  const t=sim.tower,v=r.tower,win=t.won>=30;
  const title=t.hidden?'天外王座 · 征服':win?'双星登顶':quit?'天塔撤离':'攀登结束';
  const summary=stats([[t.won+' / 30','通过楼层'],[t.stars,'挑战星'],[skyNumber(t.points),v.isRecord?'新纪录':'本次得分'],[t.danger,'险路']]);
  const text=win?(t.hidden?'王座奖励 +16 星砂。'+(v.crown?'这对搭档解锁王座回响，今后专属终式额外触发一次融合技。':''):t.stars<12?'本次已登顶。收集 12 颗挑战星，下次再闯天外王座。':'已保留登顶奖励。')+(v.unlock?' 解锁天阶 '+(t.scale+1)+'。':''):
    (t.fail||'已通过 '+t.won+' 层')+'　·　新增藏品 '+v.seen+' 件';
  show('end',title,'TWIN SPIRE　/　天阶 '+t.scale+'　/　'+playTime(),summary+
    '<p>'+text+'</p><div class="prizeLine">'+costText(r.coins,r.metal)+'<span>熟练度 +'+r.xp+'</span></div>'+
    forgeRewards(r)+concertResult(r)+packSummary(t)+
    '<div class="actions">'+action('home','返回基地','home')+action('pairTree','搭档进化','star')+action('again','重返天塔','go',true)+'</div>',false);
  click('inspectPack',()=>towerArchive(t));click('home',home);
  click('pairTree',()=>{const pair=sim.band.team.slice();home();teamRoom(pair,5)});
  click('again',()=>{towerLevel=t.scale;home();towerLobby()});towerTag();
}
click('towerBtn',towerLobby);towerTag();

function spireBoard(active){
  const b=db.sky,locked=!!(b.camp||active);
  const cards=db.record.map((r,i)=>[r,i]).filter(([r])=>r.tower&&r.summary?.sky?.tower&&r.summary.band).slice(0,3);
  const recent=cards.length&&!locked?'<div class="spireRecent"><small>再走一次</small>'+cards.map(([r,i])=>{
    const u=r.summary.sky;
    return '<button data-rewalk="'+i+'" title="'+teamLabel(r.summary.band.team)+' · 天阶 '+u.scale+'">路线 '+u.seed+icon('shift')+'</button>';
  }).join('')+'</div>':'';
  return '<div class="spireRank"><div class="rankHeader"><div><b>王座回响　'+b.secret.filter(Boolean).length+' / 28</b><small>已登顶 '+b.best.filter(f=>f===30).length+' 队　·　累计 '+b.total+' 层</small></div>'+
    '<select id="rankOrder" aria-label="战绩筛选"><option value="points">最高得分</option><option value="clear">登顶天阶</option><option value="open">未破王座</option></select></div>'+recent+
    '<p>'+(locked?'战绩保存在本机。当前攀登结算后可从这里切换搭档。':'点一队进入编队。选择最近路线，可带这支队伍回到原路线的起点。')+'</p><div class="duoBoard"></div></div>';
}
function wireSpireBoard(active){
  const b=db.sky,locked=!!(b.camp||active);
  const lineup=team=>{
    if(locked)return;
    towerIndex.close();
    teamRoom(team.slice(),0,null,false,{name:'双星天塔',back:towerLobby});
  };
  const order=el('rankOrder'),grid=towerIndex.querySelector('.duoBoard');
  const paint=()=>{
    const entries=Pledge.list.filter(q=>order.value!=='open'||!b.secret[q.key]).sort((a,b1)=>{
      const i=a.key,j=b1.key;
      return (order.value==='clear'?(b.apex[j]-b.apex[i]||b.best[j]-b.best[i]):0)||b.points[j]-b.points[i]||b.stars[j]-b.stars[i]||i-j;
    });
    grid.innerHTML=entries.map(({key:k,pair,name},i)=>'<button data-rank-pair="'+k+'" class="'+(b.secret[k]?'reigned':'')+'" '+(locked?'disabled':'')+'>'+
      '<em>'+two(i+1)+'</em>'+odeIcon(k)+'<div><b>'+teamLabel(pair)+'</b><small>'+name+'　·　'+(b.secret[k]?'王座回响':b.best[k]===30?'已登顶':'第 '+b.best[k]+' 层')+'</small></div><div><b>'+skyNumber(b.points[k])+'</b><small>'+(b.best[k]===30?'天阶 '+b.apex[k]+'　':'')+'★ '+b.stars[k]+'</small></div></button>').join('')||'<p>28 对搭档全部解锁了王座回响。</p>';
    for(const row of grid.querySelectorAll('[data-rank-pair]'))row.onclick=()=>lineup(Relay.pairs[+row.dataset.rankPair]);
  };
  order.onchange=paint;paint();
  for(const btn of towerIndex.querySelectorAll('[data-rewalk]'))btn.onclick=()=>{
    const item=db.record[+btn.dataset.rewalk].summary;
    towerDaily=false;towerSeed=String(item.sky.seed);towerLevel=Math.min(Spire.maxScale(db),item.sky.scale);
    lineup(item.band.team);
  };
}
