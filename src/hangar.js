// Inserted into game.js at build time. All mutations persist on the selected profile.
MAPS.forEach((src,i)=>css('map'+i,'url("'+src+'")'));
EQUIPMENT.forEach((src,i)=>css('equipment'+i,'url("'+src+'")'));
const two=n=>String(n).padStart(2,'0');
const updated=()=>{syncMenu();save()};
const zoneName=i=>two(i+1)+'　'+C.ZONES[i].name;
const stars=bits=>'<span class="stars" aria-label="'+C.countBits(bits)+' 星">'+[1,2,4].map(n=>'<i class="'+(bits&n?'lit':'')+'">★</i>').join('')+'</span>';
const illustration=id=>'<i class="mapArt" style="--map:var(--map'+(id>>2)+');--x:'+(id%2*100)+'%;--y:'+((id>>1)%2*100)+'%"></i>';
const lootImage=(id,locked=false)=>{
  const g=db.gear[id],rank=g?.rank||1;
  return '<i class="gearImg'+(locked?' locked':'')+'" style="--rar:'+C.TIER[rank-1][1]+';--sheet:var(--equipment'+(id>>4)+');--x:'+(id%4*100/3)+'%;--y:'+(Math.floor(id/4)%4*100/3)+'%">'+
    (g?.lv?'<b>+'+g.lv+'</b>':'')+(locked?icon('lock'):'')+'</i>';
};
const costText=(coins=0,metal=0)=>'<span class="price">'+(coins?icon('gem')+coins:'')+(metal?icon('steel')+metal:'')+'</span>';
const meter=(pct,col='#69e4ff')=>'<div class="progressLine"><i style="width:'+fit(pct,0,100)+'%;background:'+col+'"></i></div>';
const readyBadges=()=>C.BADGES.filter(b=>!db.badges.includes(b.id)&&b.progress(db)>=b.goal);
const contractRate=()=>db.contracts.reduce((n,k)=>n+C.CONTRACTS[k].bonus,0);
const tabInfo=[
  ['map','map','战区','MISSION SELECT'],['core','gem','核心','CORE UPGRADE'],['gear','gear','装备','ARMORY'],
  ['signs','chip','词条','STARTING TRAITS'],['badges','badge','成就','ACHIEVEMENTS'],['logs','book','记录','COMBAT LOG']
];
const bind=(attr,fn)=>all('[data-'+attr+']').forEach(b=>b.onclick=()=>fn(b.getAttribute('data-'+attr)));
const click=(k,cb)=>{const button=el(k);if(button)button.onclick=cb};
function refreshHangar(){
  const zone=C.ZONES[db.stage];
  el('mapBtn').innerHTML=illustration(zone.id)+'<span><small>ZONE '+two(zone.id+1)+'　'+clock(zone.seconds)+'</small><b>'+zone.name+'</b></span><span>'+stars(db.stars[zone.id])+'<strong>选择战区 '+icon('swap')+'</strong></span>';
  el('mapBtn').style.setProperty('--zone',zone.color);
  el('taskBtn').classList.toggle('available',readyBadges().length>0);
  el('signBtn').classList.toggle('available',db.signs.length<C.maxSigns(db));
  el('mapBtn').setAttribute('aria-label',zone.name+'，选择战区');
  if(C.depth(db))$('#mapBtn small').textContent='裂隙 '+C.depth(db)+'　'+clock(zone.seconds);
  el('start').querySelector('strong').textContent=db.contracts.length?'契约作战':'开始作战';
  el('lab').title='核心强化 · '+db.coins+' 晶核';
  concertHome();
}
function nav(k){
  const choose={map:worldMap,core:coreLab,gear:armory,signs:sigils,badges:badges,logs:records};
  choose[k]();
}
function hangar(k,title,content,extra='',keep=false){
  const previous=modal===k&&keep?[box.scrollTop,$('.subScroll')?.scrollTop||0]:null;
  const tabs=tabInfo.map(([id,sym,label])=>'<button class="tab '+(k===id?'selected':'')+'" data-open="'+id+'">'+icon(sym)+label+(id==='badges'&&readyBadges().length?'<em></em>':'')+'</button>').join('');
  const top='<div class="expTop"><div class="heading"><small>'+tabInfo.find(t=>t[0]===k)[3]+'</small><h2>'+title+'</h2></div>'+
    '<div class="expTabs">'+tabs+'</div><div class="budget">'+costText(db.coins,db.metal)+'<span>'+starsCount()+'</span></div>'+
    '<button id="close" aria-label="关闭">'+icon('close')+'</button></div>';
  modal=k;overlay.hidden=false;box.className='hangar view-'+k+' '+extra;
  box.innerHTML=top+'<div class="expBody">'+content+'</div>';
  click('close',dismiss);bind('open',nav);
  if(previous){box.scrollTop=previous[0];if($('.subScroll'))$('.subScroll').scrollTop=previous[1]}
  else{box.scrollTop=0;reanimate(box,[{opacity:.3,transform:'translateY(1rem)'},{opacity:1,transform:'none'}],{duration:146})}
}
const starsCount=()=>'<i class="goldStar">★</i>'+C.totalStars(db)+' / 24';
function worldMap(keep=false){
  const cards=C.ZONES.map(z=>{
    const seen=db.clears[z.id];
    return '<button data-zone="'+z.id+'" aria-pressed="'+(z.id===db.stage)+'" class="zoneCard '+(z.id===db.stage?'selected':'')+'" style="--zone:'+z.color+'">'+illustration(z.id)+
      '<span class="zTop"><b>0'+(z.id+1)+'</b><span>'+icon('timer')+clock(z.seconds)+'</span></span>'+
      '<span class="zBottom"><span><small>'+z.en+'</small><strong>'+z.name+'</strong></span>'+stars(db.stars[z.id])+'</span>'+
      (seen?'<i class="cleared">'+(db.bestDepth[z.id]?'裂隙 '+db.bestDepth[z.id]:db.hardWins[z.id]?'超载通关':'已通关')+'</i>':'')+'</button>';
  }).join('');
  const z=C.ZONES[db.stage],bits=db.stars[z.id];
  const foot='<div class="zoneBrief"><section class="goals"><h3>'+icon(z.icon)+z.name+'<small>首领于 '+clock(z.seconds)+' 现身</small></h3><p>'+z.rule+'</p>'+
    '<div class="goalStars">'+['击败'+z.boss,z.goal+' '+z.need+(z.id===7?' 秒':' 次'),'未复活且剩余生命 ≥ 50%'].map((v,i)=>'<span class="'+(bits&(1<<i)?'met':'')+'">★ '+v+'</span>').join('')+'</div></section>'+
    '<button class="mapReward" id="setInfo"><small>战区掉落 '+icon('shift')+'</small><b>'+z.set+'套装</b><div>'+C.SLOTS.map((_,i)=>lootImage(z.id*4+i)).join('')+'</div></button>'+
    '<div class="mapActions"><button id="pact" class="act">'+icon('fury')+'挑战契约 '+(db.contracts.length?'+'+contractRate()+'%':'0/3')+'</button>'+
    action('deploy',db.band.enabled?(db.hard?'双人超载':'双人出击'):db.hard?'超载出击':'标准出击','go',true)+'</div></div>';
  hangar('map','战区选择','<div class="zoneGrid">'+cards+'</div>'+foot+
    '<div class="expFoot mapFoot"><span>'+icon('kill')+z.tip+'</span><button id="depthBtn">'+icon('eclipse')+(db.clears[z.id]?'裂隙 '+C.depth(db)+' / 5':'通关解锁裂隙')+'</button><button id="switchHard">'+icon('swap')+'切换为'+(db.hard?'标准':'超载')+'</button></div>','',keep);
  bind('zone',id=>{db.stage=+id;updated();worldMap(true);audio.sfx('select')});
  click('pact',()=>contracts('map'));click('deploy',()=>start());
  click('setInfo',()=>{gearState.id=z.id*4;gearState.filter=-2;armory()});
  click('switchHard',()=>{db.hard=1-db.hard;updated();worldMap(true)});
  click('depthBtn',depthPicker);
}
function depthPicker(){
  const z=C.ZONES[db.stage],best=db.bestDepth[z.id],current=C.depth(db),max=C.maxDepth(db);
  const list=C.DEPTHS.map(([name,desc],i)=>{
    const active=i===current,locked=i>max;
    return '<button class="pactRow '+(active?'on':'')+'" data-depth="'+i+'" '+(locked?'disabled':'')+'>'+
      icon(locked?'lock':active?'check':i&&i<=best?'trophy':'eclipse')+'<span><b>'+(i?'第 '+i+' 层　':'')+name+'</b><small>'+desc+'</small></span>'+
      '<em>'+(i?'晶核 +'+i*32+'%':'基础')+'</em></button>';
  }).join('');
  show('depths',z.name+' · 裂隙','RIFT　/　'+best+' OF 5',
    '<p>'+(max?'每通关一层，解锁下一层。':'先通关此战区，再挑战第一层。')+'高层保留前面所有机制，敌人更强。晶核倍率可与契约和超载叠加。</p>'+
    '<div class="depthList">'+list+'</div><div class="actions">'+action('depthBack','返回战区','back')+'</div>');
  bind('depth',s=>{db.selectedDepth[z.id]=+s;updated();worldMap()});
  click('depthBack',()=>worldMap());click('close',()=>worldMap());
}
function contracts(from='map'){
  const list=C.CONTRACTS.map(c=>'<button data-pact="'+c.id+'" class="pactRow '+(db.contracts.includes(c.id)?'on':'')+'">'+icon(c.icon)+'<span><b>'+c.name+'</b><small>'+c.desc+'</small></span><em>'+c.extra+'</em>'+icon(db.contracts.includes(c.id)?'check':'up')+'</button>').join('');
  show('contracts','挑战契约','RISK CONTRACTS　 /　 '+db.contracts.length+' OF 3',
    '<p>可叠加三项，适用于战区、三境远征与首领连战。'+(db.hard?'超载难度再翻倍。':'')+'当前基础晶核 ×'+((1+contractRate()/100+(from==='map'?C.depth(db)*.32:0))*(db.hard?2:1)).toFixed(2)+'</p>'+
    '<div class="pacts">'+list+'</div><p>首通、星级、成就奖励固定。'+(db.contracts.includes(5)?'「孤注」生效时无法复活。':'选择会保留到下一局。')+'</p>'+
    '<div class="actions">'+action('resetPacts','清空契约','roll')+action('pactBack','确认','check',true)+'</div>');
  const go=()=>from==='rush'?rushLobby():from==='route'?routePicker(nextTrip.nodes):worldMap();
  bind('pact',s=>{
    const id=+s;
    if(db.contracts.includes(id))db.contracts=db.contracts.filter(n=>n!==id);
    else if(db.contracts.length<3)db.contracts.push(id);
    else return toast('最多同时选择 3 项契约');
    updated();contracts(from);box.getAnimations().forEach(a=>a.finish());
  });
  click('resetPacts',()=>{db.contracts=[];updated();contracts(from)});click('pactBack',go);click('close',go);
}
function bonuses(){
  const b=C.loadout(db).bonus;
  return '<div class="statGrid">'+Object.entries(b).filter(([,n])=>n!==0).map(([id,n])=>'<div>'+icon(C.STATS[id][1])+C.STATS[id][0]+'<b class="'+(n<0?'neg':'')+'">'+(n>=0?'+':'')+n+C.STATS[id][2]+'</b></div>').join('')+'</div>';
}
function masteryPanel(){
  const h=db.hero,xp=db.xp[h],r=C.mastery(xp);
  return '<section class="inset masteryBox"><div class="pilotLine" style="--tint:'+heroes[h].color+'">'+portrait(h)+'<div><small>'+heroes[h].model+'　/　'+heroes[h].name+'</small><h3>熟练度 '+r+' <small>/ 10</small></h3></div><b>'+(r===10?'MAX':xp+' / '+C.threshold(r+1))+'</b></div>'+
    meter(r===10?100:100*(xp-C.threshold(r))/(C.threshold(r+1)-C.threshold(r)),heroes[h].color)+
    '<p>每级全伤害 +2%、生命 +3。5 级时开局能量 +15，10 级多一次重抽。</p>'+
    '<h4>当前出击加成</h4>'+bonuses()+'<p class="sourceNote">已合并核心、装备、套装、词条和熟练度。</p></section>';
}
function coreLab(keep=false){
  const list=C.TALENTS.map(t=>{
    const n=db.meta[t.id]||0,price=C.cost(db,t),can=n<t.max&&price<=db.coins;
    return '<button class="talent" data-buy="'+t.id+'" '+(!can?'disabled':'')+'><span>'+icon(C.STATS[t.stat][1])+t.name+'<b>'+n+' / '+t.max+'</b></span>'+
      '<small>每级'+C.label(t.stat,t.value)+'</small>'+meter(100*n/t.max)+
      '<div><em>当前 +'+n*t.value+C.STATS[t.stat][2]+'</em>'+(n===t.max?'MAX':costText(price))+'</div></button>';
  }).join('');
  hangar('core','核心强化','<div class="expSplit coreSplit"><section><div class="labelLine"><h3>全员永久属性</h3><span>点击卡片强化一级</span></div><div class="talents">'+list+'</div></section>'+masteryPanel()+'</div>','',keep);
  bind('buy',id=>{if(!C.buy(db,id))return;updated();coreLab(true);audio.sfx('buy')});
}
const gearState={id:0,filter:-2};
function gearDescription(id){
  const item=C.GEAR[id],set=C.SETS[item.set],g=db.gear[id],wear=db.wear[item.slot]===id;
  const current=db.gear[db.wear[item.slot]];
  const count=C.equipment(db).setCount[item.set];
  const view=g||{lv:0,mod:0,rank:1};
  const tint=C.TIER[view.rank-1][1];
  const price=g&&C.price(g);
  const statList=Object.entries(C.gearStats(item,view,false)).map(([k,v])=>'<span>'+icon(C.STATS[k][1])+C.label(k,v)+'</span>').join('');
  const operation=(name,t,cost,metal,disabled)=>'<button id="'+name+'" '+(disabled?'disabled':'')+'>'+t+costText(cost,metal)+'</button>';
  const detail=g?'<div class="gearStats">'+statList+'</div><p class="modLine">附加词条 · '+C.CARTRIDGES[g.mod][0]+'　'+C.label(C.CARTRIDGES[g.mod][1],C.CARTRIDGES[g.mod][2]+g.rank-1)+'</p>':
    '<div class="gearStats">'+statList+'</div><p class="sourceNote">上方显示精良基础属性。击破'+set.name+'的精英后结算，或通关该区解锁定向制造。制造时随机生成附加词条。</p>';
  return '<section id="gearDetails" class="inset gearDetail" style="--rar:'+tint+'"><div class="gearHead">'+lootImage(id)+'<div><small>'+C.SLOTS[item.slot][0]+'　/　'+(g?C.tierName(g.rank)+'　+'+g.lv:'尚未获得')+'</small>'+
    '<h3>'+item.name+'</h3><button id="dropZone">'+set.name+icon('shift')+'</button></div>'+(g&&!wear?'<button id="compare">'+icon('swap')+'对比</button>':'')+'</div>'+detail+
    '<div class="setDetail"><h4>'+set.set+'<small>'+count+' / 4</small><button id="fitting">'+icon('cube')+'试穿套装</button></h4>'+
    '<p class="'+(count>=2?'active':'')+'"><b>2 件</b>'+C.label(set.stat,set.value)+'</p>'+
    '<p class="'+(count===4?'active':'')+'"><b>4 件</b>'+set.effect+'</p></div>'+
    (g?'<div class="improve">'+operation('enhance',g.lv===8?'强化已满':'强化',g.lv<8?price.coins:0,g.lv<8?price.metal:0,g.lv===8||db.coins<price.coins||db.metal<price.metal)+
      operation('promote',g.rank===3?'传说品质':'升品',g.rank<3?125*g.rank:0,g.rank<3?12*g.rank:0,g.rank===3||db.coins<125*g.rank||db.metal<12*g.rank)+
      operation('reforge','重铸附加词条',0,3,db.metal<3)+'</div>'+
      action('equip',wear?'卸下':current?'替换 '+C.GEAR[db.wear[item.slot]].name:'立即装备',wear?'back':'check',!wear):
      '<button id="craft" class="act primary" '+(!db.clears[item.set]||db.coins<80||db.metal<8?'disabled':'')+'>'+(db.clears[item.set]?'制造 '+costText(80,8):'通关 '+set.name+' 后可制造')+'</button>')+'</section>';
}
function armory(keep=false){
  const {id,filter}=gearState,owned=Object.keys(db.gear).length;
  const wear=C.SLOTS.map(([label,sym],slot)=>{
    const item=C.GEAR[db.wear[slot]];
    return '<button data-current="'+slot+'">'+(item?lootImage(item.id):'<i class="emptySlot">'+icon(sym)+'</i>')+'<div><small>'+label+'</small><b>'+(item?item.name:'未装备')+'</b></div></button>';
  }).join('');
  const filters=['全部','已获得',...C.SLOTS.map(s=>s[0])].map((s,i)=>'<button data-filter="'+(i-2)+'" class="'+(filter===i-2?'active':'')+'">'+s+'</button>').join('');
  const items=C.GEAR.filter(it=>filter===-2||(filter===-1?!!db.gear[it.id]:it.slot===filter));
  const group=items.map(it=>{
    const has=db.gear[it.id];
    return '<button class="lootTile '+(id===it.id?'active':'')+'" data-gear="'+it.id+'" aria-label="'+it.name+'">'+lootImage(it.id,!has)+'<span>'+it.name+'</span>'+
      (db.wear.includes(it.id)?'<em>'+icon('check')+'</em>':'')+'</button>';
  }).join('');
  const sets=C.equipment(db).setCount.map((n,i)=>n>=2?C.SETS[i].set+' '+(n>=4?4:2)+' 件':'').filter(Boolean);
  hangar('gear','战术装备','<div class="expSplit gearSplit"><section><div class="labelLine"><h3>穿戴中</h3><small>'+sets.join('　')+'</small>'+
    '<button id="autoGear">'+icon('chain')+'一键配装</button></div><div class="worn">'+wear+'</div><div class="filters">'+filters+'<small>'+owned+'/32</small></div>'+
    '<div class="subScroll gallery">'+group+'</div><div class="expFoot"><span>同名装备升级品质或转为材料</span><button id="gearPlans">'+icon('save')+'配装方案</button></div></section>'+gearDescription(id)+'</div>','',keep);
  const setId=n=>{gearState.id=n;armory(true);if(matchMedia('(max-aspect-ratio:1/1)').matches)el('gearDetails').scrollIntoView({block:'nearest'})};
  bind('gear',s=>setId(+s));
  bind('current',s=>{gearState.filter=+s;setId(db.wear[+s]===-1?+s:db.wear[+s])});
  bind('filter',s=>{gearState.filter=+s;armory(true);$('.gallery').scrollTop=0});
  click('fitting',()=>openProfile(C.GEAR[id].set));click('compare',()=>compareItem(id));
  click('dropZone',()=>{db.stage=C.GEAR[id].set;updated();worldMap()});
  const done=(text='已更新')=>{updated();armory(true);toast(text);audio.sfx('buy')};
  click('autoGear',()=>{C.autoWear(db);done('已按属性和套装效果配装')});
  click('equip',()=>{const slot=C.GEAR[id].slot;db.wear[slot]=db.wear[slot]===id?-1:id;done(db.wear[slot]===id?'已装备 '+C.GEAR[id].name:'已卸下')});
  click('enhance',()=>{if(C.strengthen(db,id))done(C.GEAR[id].name+' 强化至 +'+db.gear[id].lv)});
  click('promote',()=>{if(C.promote(db,id))done('品质提升至'+C.tierName(db.gear[id].rank))});
  click('craft',()=>{if(C.craft(db,id))done('制造成功 · '+C.GEAR[id].name)});
  click('reforge',()=>{if(C.tune(db,id))done('重铸获得 · '+C.CARTRIDGES[db.gear[id].mod][0])});
  click('gearPlans',()=>plans('gear'));
}
function sigils(keep=false){
  const n=C.totalStars(db),limit=C.maxSigns(db);
  const picked=Array.from({length:3},(_,i)=>{
    const s=C.SIGILS[db.signs[i]];
    return s?'<button class="picked" data-sign="'+s.id+'">'+icon(s.icon)+s.name+icon('close')+'</button>':'<div class="emptyPick">'+(i>=limit?icon('lock')+'9 星解锁':icon('up')+'选择词条')+'</div>';
  }).join('');
  const choices=C.SIGILS.map(s=>{
    const locked=s.need>n,on=db.signs.includes(s.id);
    return '<button data-sign="'+s.id+'" '+(locked?'disabled':'')+' class="signItem '+(on?'active':'')+'"><span>'+icon(s.icon)+'<b>'+s.name+'</b>'+
      (on?icon('check'):locked?'<small>★ '+s.need+'</small>':icon('up'))+'</span><p>'+s.desc+'</p></button>';
  }).join('');
  hangar('signs','初始词条','<div class="pickBar">'+picked+'<button id="signPlans">'+icon('save')+'配装方案</button></div>'+
    '<div class="labelLine"><span>已选 '+db.signs.length+' / '+limit+'　·　再点移除</span><small>'+(n<9?'累计 9 星解锁第三个词条位':n<21?'完成战区目标解锁更多词条':'全部词条已解锁')+'</small><button id="recommended">'+icon('star')+heroes[db.hero].model+' 推荐</button></div>'+
    '<div class="signGrid">'+choices+'</div>','',keep);
  bind('sign',s=>{
    const id=+s;
    if(db.signs.includes(id))db.signs=db.signs.filter(k=>k!==id);
    else if(db.signs.length>=limit)return toast('词条位已满，请先移除一项');
    else if(n>=C.SIGILS[id].need)db.signs.push(id);
    updated();sigils(true);
  });
  click('signPlans',()=>plans('signs'));
  click('recommended',()=>recommend('signs'));
}
function recommend(from){
  const r=C.tactics(db),set=C.SETS[r.set],h=heroes[db.hero];
  const cards=r.signs.map(k=>C.SIGILS[k]).map(s=>'<div class="entry" style="--tint:'+h.color+'">'+icon(s.icon)+'<div><b>'+s.name+'</b><p>'+s.desc+'</p></div></div>').join('');
  const pieces=C.SLOTS.map((s,i)=>lootImage(r.set*4+i,!db.gear[r.set*4+i])).join('');
  show('advice',r.name,h.model+'　/　推荐方案','<div class="adviceLead" style="--tint:'+h.color+'">'+portrait(db.hero)+'<p>'+r.tip+'</p></div><div class="suggestions">'+cards+'</div>'+
    '<div class="adviceSet"><div>'+pieces+'</div><span>'+set.set+'　'+r.pieces.length+' / 4<small>'+set.name+'掉落</small></span></div>'+
    '<p>替换当前初始词条，持有两件及以上推荐装备时会自动穿上。保留已保存方案，不消耗材料。</p>'+
    '<div class="actions">'+action('backAdvice','返回','back')+action('useAdvice','应用推荐','check',true)+'</div>');
  const back=()=>from==='profile'?openProfile():sigils();
  click('backAdvice',back);click('close',back);
  click('useAdvice',()=>{C.tactics(db,true);updated();sigils();audio.sfx('buy');toast('已应用 · '+r.name)});
}
function plans(from){
  const list=Array.from({length:3},(_,i)=>{
    const plan=db.plans[i];
    return '<section class="plan"><div><h3>方案 0'+(i+1)+'</h3><div class="planGear">'+(plan?plan.wear.map(id=>id<0?'<i class="emptySlot"></i>':lootImage(id)).join(''):'')+'</div></div>'+
      '<p>'+(plan?plan.signs.map(k=>C.SIGILS[k].name).join(' · ')||'未携带词条':'空白方案')+'</p><div><button class="act" data-saveplan="'+i+'">'+(plan?'覆盖':'保存当前')+'</button>'+
      '<button class="act primary" data-useplan="'+i+'" '+(plan?'':'disabled')+'>应用</button></div></section>';
  }).join('');
  show('plans','配装方案','SAVED BUILDS','<p>保存四件装备和初始词条。所有角色都可使用，装备强化进度共享。</p>'+list+'<div class="actions">'+action('backPlans','返回','back')+'</div>');
  const go=()=>nav(from);click('close',go);click('backPlans',go);
  bind('saveplan',i=>{db.plans[i]={wear:db.wear.slice(),signs:db.signs.slice()};save();plans(from);toast('已保存方案 0'+(+i+1))});
  bind('useplan',i=>{const s=db.plans[i];if(!s)return;db.wear=s.wear.slice();db.signs=s.signs.slice();updated();go();toast('已应用方案 0'+(+i+1))});
}
function badges(keep=false){
  const ready=readyBadges(),allReady=ready.map(b=>b.id);
  const rows=C.BADGES.slice().sort((a,b)=>+allReady.includes(b.id)-+allReady.includes(a.id)).map(b=>{
    const claimed=db.badges.includes(b.id),n=Math.min(b.goal,b.progress(db)),can=allReady.includes(b.id);
    return '<article class="badgeBox '+(claimed?'claimed':'')+'"><div class="badgeName">'+icon(b.icon)+'<div><h3>'+b.name+'</h3><small>'+b.desc+'</small></div></div>'+
      meter(100*n/b.goal,can?'#ffdc4c':'#6bdfff')+'<div class="badgeFoot"><small>'+n+' / '+b.goal+'</small>'+costText(b.coins,b.metal)+
      '<button data-claim="'+b.id+'" '+(can?'':'disabled')+'>'+(claimed?'已领取':can?'领取':'未完成')+'</button></div></article>';
  }).join('');
  hangar('badges','远征成就','<div class="labelLine"><h3>已领取 '+db.badges.length+' / '+C.BADGES.length+'</h3><button id="claimAll" '+(ready.length?'':'disabled')+'>'+icon('gem')+'一键领取 '+ready.length+'</button></div><div class="badges">'+rows+'</div>','',keep);
  function claim(ids){
    let count=0;for(const k of ids)if(C.claim(db,k))count++;
    if(count){updated();badges(true);audio.sfx('buy');toast('已领取 '+count+' 份奖励')}
  }
  bind('claim',s=>claim([+s]));click('claimAll',()=>claim(allReady));
}
function records(){
  const rows=db.record.map((r,i)=>'<button class="logRow" '+(r.summary?'data-log="'+i+'" title="查看伤害统计"':'disabled')+'><strong>'+heroes[r.h].model+'</strong><span>'+(r.tower?'双星天塔':r.summary?.relay?'双星接力':r.summary?.forge?.octave?'八式破阵':r.summary?.band?'双人 · '+(r.rush?'连战':r.route?'远征':C.ZONES[r.stage].name):r.summary?.res?.duel>=0?'冠冕挑战':r.rush?'首领连战':r.route?'三境远征':C.ZONES[r.stage].name)+'</span><span>'+(r.tower?'天阶 '+(r.summary?.sky?.scale||0):r.summary?.relay?(r.summary.relay.day?'每日':'自由'):r.summary?.res?.duel>=0?R.crowns[r.summary.res.duel]:r.mode)+(r.depth?' F'+r.depth:'')+'</span>'+
    '<b class="'+(r.win?'passed':'')+'">'+(r.tower?(r.summary?.sky?.hidden?'王座':r.round+' 层'):r.summary?.relay&&r.win?r.summary.relay.pts+' 分':r.rush?r.round+' / 8':r.route?r.round+' / 3':r.round?'无尽 '+r.round:r.win?'胜利':r.quit?'撤退':'战败')+'</b><span>'+clock(r.t)+'</span><span>'+r.k+' 击破</span></button>').join('');
  hangar('logs','作战记录',stats([[db.runs,'正式作战'],[db.wins,'胜利'],[db.best,'最高击破'],[db.highRound,'无尽轮次'],[db.marathon+'/8','首领连战']])+
    '<div class="labelLine"><h3>最近 12 场<small>　点击查看伤害</small></h3><span>远征胜利 '+db.journeys+'　击破 '+db.kills+'　精英 '+db.eliteKills+'</span></div><div class="subScroll recordList">'+(rows||'<p>完成第一场作战后，战绩会显示在这里。</p>')+'</div>'+
    '<div class="saveLine"><p>'+(corrupt?'存档格式异常，导入有效备份可恢复自动保存。':savable?'本机自动保存。换浏览器、移动文件或清理缓存前先导出备份。':'当前浏览器未开放本地存储，请导出备份。')+'</p>'+
      action('export','导出存档','save',true)+action('import','导入存档','swap')+'</div>');
  bind('log',i=>{const r=db.record[i];damagePage(r.summary,r.h,r.t)});
  click('export',()=>{
    const a=document.createElement('a'),blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);a.download='零域战姬-双星存档-'+new Date().toISOString().slice(0,10)+'.json';a.href=url;
    a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  });
  click('import',()=>{el('readSave').value='';el('readSave').click()});
}
el('readSave').onchange=async e=>{
  const file=e.target.files?.[0];if(!file||sim)return;
  let d;
  try{
    if(file.size>1048576)throw Error();
    const raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
    const legacy=!raw.schema&&Number.isFinite(raw.runs)&&Number.isFinite(raw.wins)&&raw.meta&&'power' in raw.meta&&'hull' in raw.meta;
    d=C.normalize(raw,legacy);
  }catch{return toast('文件无效或版本不兼容，原存档未更改')}
  if(sim||modal!=='logs')return;
  show('importing','替换当前进度？','RESTORE SAVE',
    '<p>备份中有 '+d.coins+' 晶核、'+Object.keys(d.gear).length+' 件装备和 '+C.totalStars(d)+' 颗星，双人装备 '+d.forge.gear.filter(Boolean).length+' 件，合击图谱 '+Armory.count(d.forge)+' / 252。确认后将替换当前进度，建议先导出原存档。</p>'+
    '<div class="actions">'+action('cancelImport','取消')+action('confirmImport','确认替换','check',true)+'</div>');
  click('cancelImport',records);click('close',records);
  click('confirmImport',()=>{
    db=d;corrupt=false;gearState.id=0;gearState.filter=-2;
    select(db.hero,false);syncSound();updated();records();toast('已载入本地存档');
  });
};
function rushLobby(){
  show('rush','首领连战','BOSS RUSH　 /　 BEST '+db.marathon+' OF 8',
    teamEntry('rush')+'<div class="rushGrid">'+C.ZONES.map(z=>'<div>'+illustration(z.id)+'<b>'+two(z.id+1)+'　'+z.boss+'</b></div>').join('')+'</div>'+
    '<p>八位首领连续登场。开局满配，战斗中保留成长。每战回满能量并恢复 28% 生命，再选一张支援或遗物。每击破两位首领，结算多得一件装备。</p>'+
    (db.band.enabled?octaveLobby():'<p>保留局外属性和特效。额外武器、被动和开局支援由满配方案接管。爆发支援会等首领入场再释放。</p>')+
    '<div class="actions">'+action('risk','契约 +'+contractRate()+'%','fury')+action('bossStart',db.band.enabled?(db.hard?'双人超载':'双人连战'):db.hard?'超载连战':'开始连战','go',true)+'</div>');
  click('octaveStart',()=>start('octave'));
  click('rushTeam',()=>teamRoom(null,0,null,false,{name:'首领连战',back:rushLobby}));
  click('risk',()=>contracts('rush'));click('bossStart',()=>start('rush'));
}
function relicCard(s,i){
  return '<button class="card gold relicCard" style="--tint:'+s.color+'" data-card="'+i+'"><div class="cardtop"><span>遗物</span><kbd>'+(i+1)+'</kbd></div><i>'+icon(s.icon)+'</i><div class="copy"><h3>'+s.name+'</h3><div class="steps">战场补给</div><p>'+s.desc+'</p></div><small>持续至本局结束 · 不占武器位</small></button>';
}
function effectEntries(){
  const row=(sym,name,desc,col)=>'<div class="entry" style="--tint:'+col+'">'+icon(sym)+'<div><b>'+name+'</b><p>'+desc+'</p></div></div>';
  return (sim.route?sim.route.path.map(n=>Journey.BLESSINGS[n.boon]).map(b=>row(b.icon,b.name,b.desc,b.risk?'#ff9777':'#65efc7')).join(''):'')+(!sim.rush&&!sim.duel&&!sim.relay?row('kill',C.NATIVES[sim.stage][0],C.NATIVES[sim.stage][1],sim.zone.color):'')+
    sim.relics.map(k=>C.EVENTS[k]).map(s=>row(s.icon,s.name,s.desc,'#ffd76c')).join('')+
    sim.sets.map(k=>C.SETS[k]).map(s=>row(s.icon,s.set+' 4 件',s.effect,s.color)).join('')+
    sim.signs.filter(k=>!((sim.rush||sim.trial)&&[2,11,14,18].includes(k))).map(k=>C.SIGILS[k]).map(s=>row(s.icon,s.name,s.desc,'#6deaff')).join('')+
    sim.contracts.map(k=>C.CONTRACTS[k]).map(s=>row(s.icon,s.name,s.desc,'#ff877c')).join('');
}
function goalText(g){
  const z=g.zone;
  if(g.rush)return '已击破 '+g.rushWon+' / 8';
  if(g.endless){
    const job=g.res?.contract;
    if(job?.duo&&!job.done){
      const hint=Concert.jobHint(g);
      if(hint)return hint;
    }
    if(job)return job.done?(job.duo?'✓ 下轮双战术':'✓ 下轮可保留 1 项'):job.name+' '+Math.floor(job.value)+' / '+job.need+job.unit;
    return '击破首领选变奏';
  }
  const sec=z.id===7?'s':'',cycle=sec?24:3;
  if(!g.objectDone)return z.goal+' '+Math.floor(g.objectCount)+' / '+z.need+sec;
  return '★ 达标　补给 '+Math.floor((g.objectCount-z.need)%cycle)+' / '+cycle+sec;
}
function pickLabel(){return icon('chain')+'升级 · '+['手动选择','优先觉醒','优先生存'][db.autopick]+icon('swap')}
function burstLabel(){return icon('infinity')+'满员自动爆发 · '+(db.autoBurst?'开':'关')}
function pauseReport(){
  const z=sim.zone;
  const burst=sim.endless&&!sim.rush?'<div class="autoRow burstRow"><button id="autoBurst" aria-pressed="'+db.autoBurst+'">'+burstLabel()+'</button><small>支援满 6 位后，只在三张都是支援时自动选一次性爆发，保留现有队伍。</small></div>':'';
  return '<div class="pauseBrief"><b>'+z.name+(sim.depth?'　裂隙 '+sim.depth:'')+' '+'· '+(sim.endless&&!sim.rush?'第 '+sim.round+' 轮':goalText(sim))+'</b><p>'+(sim.endless||sim.boss?z.tip:z.rule)+'</p></div>'+
    '<div class="autoRow"><button id="autoPick">'+pickLabel()+'</button><small>只自动选择普通强化，进化与融合保留手选。</small></div>'+burst;
}
function tryAuto(){
  // Never replace a player's team or skip mixed drafts, branch and variation choices.
  if(db.autoBurst&&sim.endless&&!sim.rush&&sim.assists.length===6&&sim.choices.length===3&&sim.choices.every(c=>c.kind==='assist')){
    const i=sim.choices.findIndex(c=>c.mode===2);
    if(i<0)return false;
    const c=sim.choices[i];
    if(!sim.choose(i))return false;
    sim.autoUntil=sim.t+1.75;txt('autoNote','自动爆发　'+c.name);audio.sfx('card');refreshBuild();return true;
  }
  if(!db.autopick||sim.special||!sim.choices.length||sim.choices.some(c=>!['weapon','passive'].includes(c.kind)))return false;
  const w=sim.base.weapon;
  const need=Sim.items[w].need;
  const value=c=>{
    if(c.awakened)return 80;
    if(targetCard(c)&&c.level<=2)return 58;
    if(db.autopick===2&&['armor','speed','magnet','nova'].includes(c.id)&&c.level<=2)return 49-c.level;
    if(c.id===w)return 42;
    if(c.id===need&&c.level===1)return 40;
    if(c.kind==='weapon')return c.level>1?29+c.level:22;
    if(sim.build.some(k=>k.kind==='weapon'&&Sim.items[k.id].need===c.id&&k.level===5))return 36;
    if(['power','haste','multi','crit'].includes(c.id))return 27;
    return 17;
  };
  let i=0;
  for(let j=1;j<sim.choices.length;j++)if(value(sim.choices[j])>value(sim.choices[i]))i=j;
  const c=sim.choices[i];
  if(!sim.choose(i))return false;
  sim.autoUntil=sim.t+1.75;
  txt('autoNote','自动强化　'+c.name+(c.awakened?' ★':' Lv.'+c.level));
  audio.sfx('card');refreshBuild();return true;
}
function objectiveHud(){
  const z=sim.zone,goal=sim.objectDone;
  el('mission').style.setProperty('--zone',z.color);
  txt('place',(sim.depth?'F'+sim.depth+'　':'')+(sim.endless?z.name:z.name+'　'+(sim.boss?'首领战':'首领 '+clock(Math.ceil(Math.max(0,z.seconds-(sim.t-(sim.route?.origin||0))-1e-6))))));
  el('autoNote').hidden=!(sim.autoUntil>sim.t);
  txt('goal',goalText(sim));
  const state=sim.endless?surgeNames(sim.res):z.id===3?'寒意 '+Math.round(sim.cold)+'%'+(sim.cold>=100?'　减速':''):z.id===5?'氧气 '+Math.ceil(sim.air)+'%':z.id===1?'风向 '+['→','↘','↓','↙','←','↖','↑','↗'][Math.round(sim.wind/(Math.PI*.25))%8]+(sim.haste>0?'　疾速':''):z.id===6?'冲刺穿过阀门':z.id===7?(sim.inside?'位于光域内':'进入光域'):z.id===0?'站入信标 1.5 秒':z.id===4?'原地挖掘 1.2 秒':'追击金色准星';
  if(sim.octave){
    const x=sim.octave;txt('place','八式破阵　'+x.used.length+' / 8');
    txt('goal',x.open?'已破阵　全力输出':sim.hero===x.last?'换人成为主攻':sim.boss?'合击打破护阵':'等待首领入场');
  }
  txt('climate',sim.octave?Forge.plan(sim).name:state);txt('shield',sim.shield?'护盾 +'+sim.shield:'');
  el('mission').classList.toggle('done',sim.endless?!!sim.res?.contract?.done:goal);
  el('climate').classList.toggle('alarm',!sim.endless&&(sim.cold>=100||sim.air<27||z.id===7&&!sim.inside));
}
function settlement(quit){
  const g=sim,rush=!!g.rush,inf=g.endless&&!rush,win=g.state==='win',z=C.ZONES[g.homeStage];
  const r=C.settle(db,sim,quit);
  if(!r)return;
  save();audio.mode(win||g.tower?.won===30?'win':'lose');
  if(g.tower){towerEnd(r,quit);return}
  if(g.relay){relayEnd(r,quit);return}
  if(g.duel){courtEnd(r,quit);return}
  const reward='<div class="prizeLine">'+costText(r.coins,r.metal)+'<span>'+(r.band?.xp?'双人各获熟练度 +':'熟练度 +')+r.xp+(r.oldRank<r.rank?'　↑ Lv.'+r.rank:'')+'</span></div>'+
    (r.gear.length?'<div class="prizeItems">'+r.gear.map(d=>'<button data-loot="'+d.id+'" aria-label="查看'+C.GEAR[d.id].name+'">'+lootImage(d.id)+
      '<span><b>'+C.GEAR[d.id].name+'</b><small style="color:'+C.TIER[d.rank-1][1]+'">'+C.tierName(d.rank)+' · '+d.change+'</small></span><em></em></button>').join('')+'</div>':'');
  const starsNow=C.totalStars(db),before=starsNow-r.earned;
  const unlocks=C.SIGILS.filter(s=>s.need>before&&s.need<=starsNow).map(s=>s.name);
  if(before<9&&starsNow>=9)unlocks.unshift('第三词条位');
  if(r.first)unlocks.push(z.set+'制造');
  const unlockLine=unlocks.length?'<p class="unlockLine">'+icon('star')+'解锁　'+unlocks.join(' · ')+'</p>':'';
  const clear=win&&!rush&&!g.route,canNext=clear&&g.stage<7;
  const objectives=g.route?routeReport(g):clear?'<div class="resultsStars">'+stars(r.stars)+'<b>'+(r.first?'首次通关　':'')+(r.earned?'新增 '+r.earned+' 星':'累计 '+C.countBits(db.stars[z.id])+' 星')+'</b></div>'+
    '<p>'+((r.stars&2)?'✓ ':'○ ')+z.goal+' '+Math.min(z.need,Math.floor(g.objectCount))+' / '+z.need+(z.id===7?'s':'')+'　'+(r.stars&4?'✓ ':'○ ')+'未复活且剩余生命 ≥ 50%</p>':
    '<p>'+(inf?'本次仅结算通关后新增的奖励。':rush?'本次连战击破 '+g.rushWon+' 位首领，最高记录 '+db.marathon+' / 8。':z.tip)+'</p>';
  const title=g.route?(win?'三境远征胜利':quit?'远征撤离':'远征结束'):rush?(g.octave?win?'八式破阵 · 制霸':'八式破阵 · 结束':win?'八连战制霸':'连战结束'):clear?(g.depth?'裂隙 '+g.depth+' 层通关':'作战胜利'):inf?'无尽挑战 · 第 '+sim.round+' 轮':quit?'已撤离战区':'作战结束';
  show('end',title,(g.band?teamLabel(g.band.team):sim.base.model)+'　/　'+(g.route?'三境远征':rush?'首领连战':z.name)+'　/　'+(g.difficulty?'超载':'标准'),
    stats([[playTime(),'时间'],[g.kills,'击破'],[maxCombo,'最高连击'],['Lv.'+g.p.level,'最终等级']])+objectives+unlockLine+achievementsOf(r)+(g.band?concertResult(r)+forgeRewards(r):'')+reward+
    (clear&&g.depth<5?'<button id="toRift" class="riftLink">'+icon('eclipse')+'挑战裂隙 '+(g.depth+1)+'　·　'+C.DEPTHS[g.depth+1][0]+icon('shift')+'</button>':'')+
    '<div class="actions">'+action('home','返回基地','home')+(clear?action('more','无尽挑战','infinity',!canNext)+(canNext?action('nextZone','下一关','go',true):''):action('again','再战一次','roll',true))+'</div>',false);
  refreshLoot();
  click('home',home);
  click('toRift',()=>{home();db.selectedDepth[z.id]=g.depth+1;updated();depthPicker()});
  click('more',()=>{
    if(!sim.continueEndless())return;
    ended=false;prevEnergy=false;slow=0;combo=0;audio.sfx('start');resume();
  });
  click('nextZone',()=>{db.stage=z.id+1;updated();start()});
  click('again',()=>{if(g.route){home();routePicker()}else start(g.octave?'octave':rush?'rush':false)});
}
click('mapBtn',()=>worldMap());click('lab',()=>coreLab());click('archive',records);
click('gearBtn',()=>armory());click('signBtn',()=>sigils());click('taskBtn',()=>badges());click('rushBtn',rushLobby);

function suitInfo(s){
  const ids=C.GEAR.filter(it=>it.set===s.id).map(it=>it.id);
  const count=ids.filter(i=>db.gear[i]).length;
  const icons=ids.map(i=>lootImage(i,!db.gear[i])).join('');
  const applied=C.equipment(db).setCount[s.id]===4;
  return '<div class="setCopy"><small>收藏 '+count+' / 4　·　'+s.name+'掉落</small><h3 style="color:'+s.color+'">'+s.set+'</h3>'+
    '<div class="setIcons">'+icons+'</div><div class="setDetail"><p><b>2 件</b>'+C.label(s.stat,s.value)+'</p><p><b>4 件</b>'+s.effect+'</p></div>'+
    '<p>集齐并穿戴四件即可激活战斗外观。左右箭头预览其他套装。</p>'+
    '<div class="profileActions">'+action('backProfile','返回','back')+action('locateSuit','前往战区','map')+
    (count===4&&!applied?action('equipSuit','装备全套','gear',true):'<button class="act" disabled>'+(applied?'已激活':'未集齐')+'</button>')+'</div></div>';
}
function gearDiff(id){
  const item=C.GEAR[id],prev=db.wear[item.slot],old=C.equipment(db);
  const next=db.wear.slice();next[item.slot]=id;const after=C.equipment(db,next);
  const name=k=>C.GEAR[k]?C.GEAR[k].name+' +'+db.gear[k].lv:'未装备';
  const changes=Object.keys(C.STATS).map(key=>{
    const was=old.all[key]||0,will=after.all[key]||0,delta=will-was;
    if(!delta)return '';
    const [label,sym,unit]=C.STATS[key];
    return '<div>'+icon(sym)+'<b>'+label+'</b><span>'+was+unit+' → '+will+unit+'</span><strong class="'+(delta>0?'up':'down')+'">'+(delta>0?'+':'')+delta+unit+'</strong></div>';
  }).join('');
  const sets=C.SETS.map(s=>[2,4].map(n=>{
    const was=old.setCount[s.id]>=n,will=after.setCount[s.id]>=n;
    return was===will?'':'<p class="'+(will?'up':'down')+'">'+(will?'激活':'失去')+' '+s.set+' '+n+' 件　'+(n===4?s.effect:C.label(s.stat,s.value))+'</p>';
  }).join('')).join('');
  return {next,html:'<div class="swapHead">'+(prev>=0?lootImage(prev):'')+name(prev)+icon('shift')+lootImage(id)+name(id)+'</div>'+
    '<div class="changeList">'+(changes||'<p>装备属性不变</p>')+'</div>'+
    '<div class="setChanges">'+(sets||'<p>套装效果不变</p>')+'</div>'};
}
function compareItem(id){
  const item=C.GEAR[id];
  if(db.wear[item.slot]===id||!db.gear[id])return;
  const {next,html}=gearDiff(id);
  show('comparison','换装对比',heroes[db.hero].model+'　/　'+C.SLOTS[item.slot][0],
    html+'<p>只列出装备提供的属性，已计入附加词条和套装加成。</p>'+
    '<div class="actions">'+action('compareBack','返回装备库','back')+action('compareEquip','确认穿戴','check',true)+'</div>');
  click('compareBack',()=>armory());click('compareEquip',()=>{db.wear=next;updated();armory();toast('已装备 '+item.name)});
}
function refreshLoot(){
  all('[data-loot]').forEach(b=>{
    const id=+b.dataset.loot,active=db.wear.includes(id);
    b.classList.toggle('wornNow',active);
    b.querySelector('em').innerHTML=active?icon('check')+'已穿戴':'对比'+icon('shift');
    b.onclick=()=>lootView(id);
  });
}
function lootView(id){
  const it=C.GEAR[id],g=db.gear[id],set=C.SETS[it.set],equipped=db.wear[it.slot]===id;
  const stats=Object.entries(C.gearStats(it,g)).map(([k,v])=>C.label(k,v)).join('　');
  const {next,html}=gearDiff(id);
  const n=C.equipment(db,next).setCount[it.set];
  lootDialog.innerHTML='<div class="panelTitle"><div><small>'+C.SLOTS[it.slot][0]+'　/　'+C.tierName(g.rank)+'　/　+'+g.lv+'</small><h2>'+it.name+'</h2></div>'+
    '<button id="exitLoot" aria-label="关闭对比">'+icon('close')+'</button></div>'+
    '<div class="lootInfo">'+lootImage(id)+'<div><b style="color:'+set.color+'">'+set.set+'　'+(equipped?'已装备':'换装后')+' '+n+'/4</b><p>'+stats+'</p></div></div>'+
    (equipped?'<div class="setDetail"><p><b>2 件</b>'+C.label(set.stat,set.value)+'</p><p><b>4 件</b>'+set.effect+'</p></div>':html)+
    '<p class="nextNote">穿戴将在下次出击生效。继续无尽会沿用本局装备。</p>'+
    '<div class="actions">'+action('lootBack','返回结算','back')+(equipped?'':action('lootEquip','确认穿戴','check',true))+'</div>';
  el('exitLoot').onclick=el('lootBack').onclick=()=>lootDialog.close();
  click('lootEquip',()=>{
    db.wear=next;updated();refreshLoot();lootDialog.close();
    toast('已穿戴 '+it.name+' · 下次出击生效');
  });
  lootDialog.showModal();lootDialog.scrollTop=0;
}

