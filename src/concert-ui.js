// The team picker is a draft. Closing it leaves the saved team intact.
BONDS.forEach((s,i)=>css('bondSheet'+i,'url("'+s+'")'));
const bondIcon=(id,cls='')=>'<i class="bondArt '+cls+'" style="--tile:var(--bondSheet'+(id>>4)+');--bx:'+(id%4*100/3)+'%;--by:'+((id>>2)%4*100/3)+'%"></i>';
const teamLabel=team=>team.map(i=>heroes[i].model).join(' × ');
const sealRow=n=>'<span class="sealSet" aria-label="'+Bonds.bits(n)+' 枚徽记">'+[1,2,4,8].map(bit=>'<i class="'+(bit&n?'lit':'')+'"></i>').join('')+'</span>';
const roleText=(i,form)=>form<0?'尚未进化':forkTitle(3*i+(form>>1),form%2);
function concertHome(){
  const v=db.band,b=el('teamBtn'),has=v.enabled&&v.mate!==db.hero;
  const h=has?v.mate:-1;
  b.classList.toggle('active',has);
  b.setAttribute('aria-label',has?'双人编队 · 后援 '+heroes[h].model:'双人编队');
  b.innerHTML=(has?'<i class="teamAvatar">'+photo(h)+'</i>':'<i>'+icon('chain')+'</i>')+
    '<b>'+(has?heroes[h].model:'双人编队')+'</b><small>'+(has?Bonds.list[Relay.index(db.hero,h)].name:'合击进化 · 双人装备')+'</small>'+icon('shift');
  el('start').querySelector('strong').textContent=has?'双人出击':db.contracts.length?'契约作战':'开始作战';
  el('trial').innerHTML=icon('infinity')+(has?'双人试炼':'无尽试炼');
  all('.tile').forEach((a,i)=>a.classList.toggle('reserve',i===h));
}
let planTeam=null;
const planArt=(h,k)=>'<div class="relayFace"><img src="'+ART[h]+'" alt="" style="--x:'+faces[h][0]*100+'%;--y:'+faces[h][1]*100+'%"><div><small>'+(k?'02　后援':'01　首发')+'</small><strong>'+heroes[h].model+'</strong></div></div>';
function teamJump(t){
  const skill=Bonds.list[t.key];
  return '<button id="carryTeam">'+bondIcon(t.key)+'<b>'+skill.name+'</b><span>羁绊 · '+skill.bond+'</span><strong>带入双人编队 '+icon('shift')+'</strong></button>';
}
function noteRoutes(m){
  const k=Relay.index(...m.team);
  m.savedRoutes[k]=Relay.pairs[k].map(h=>m.routes[h]);
}
function draftPair(m,team){
  if(m.team)noteRoutes(m);
  const k=Relay.index(...team),saved=m.savedRoutes[k];
  if(saved)Relay.pairs[k].forEach((h,i)=>m.routes[h]=saved[i]);
  if(!m.team||Relay.index(...m.team)!==k){m.testSide=0;m.skyPair=null}
  m.team=team;m.pick=-1;
}
function teamRoom(pair,tab=0,routes,keep=false,origin=null){
  if(!keep){
    const chosen=pair?.slice()||[db.hero,db.band.mate];
    if(!Bonds.double(...chosen))chosen[1]=chosen[0]===5?4:5;
    planTeam={branches:db.sky.branches.slice(),bound:db.sky.bound.slice(),ends:db.forge.ends.map((v,k)=>db.sky.dedicated[k]?4:v),loanEnd:-1,savedRoutes:db.forge.routes.map(x=>x?.slice()||null),routes:db.band.routes.slice(),styles:db.band.presets.slice(),auto:db.band.auto,filter:-1,mode:'all',kits:db.forge.kits.map(x=>Armory.load(x,db.forge.gear)),origin,pick:-1,gearTab:0,signSlot:0};
    draftPair(planTeam,chosen);
    if(routes)chosen.forEach((h,i)=>planTeam.routes[h]=routes[i]);
  }
  const m=planTeam,w=db.band,[a,b]=m.team,k=Relay.index(a,b),q=Bonds.list[k],bits=w.seals[k],z=C.ZONES[db.stage];
  const owner=modal==='team',pos=keep&&owner&&m.tab===tab?box.scrollTop:0;
  const innerPos=keep&&owner&&m.tab===tab?el('rsBody').scrollTop:0;m.tab=tab;
  const tabs=['双人编队','羁绊图鉴','换人教学','合击图谱','装备词条','搭档进化'];
  const forged=teamForm(m),chosenKit=m.kits[k];
  modal='team';overlay.hidden=false;box.className='hangar pathways teamRoom teamTab'+tab;
  box.innerHTML='<div class="expTop"><div class="heading"><small>DUO　/　07</small><h2>双星天塔</h2></div><div class="expTabs">'+[0,5,3,4,1,2].map(i=>'<button class="tab '+(tab===i?'selected':'')+'" data-band-tab="'+i+'">'+icon(['swap','star','help','chain','gear','fury'][i])+tabs[i]+'</button>').join('')+'</div>'+
     '<div class="rsCount">羁绊徽记 <b>'+Bonds.total(w)+'</b> / 112</div><button id="close" aria-label="关闭">'+icon('close')+'</button></div><div id="rsBody"></div>';
  if(!owner)reanimate(box,[{opacity:0,translate:'0 1rem'},{opacity:1,translate:'none'}],{duration:185});
  const redraw=(n=tab)=>teamRoom(null,n,null,true),body=el('rsBody');
  const set=(x,y)=>{draftPair(m,[x,y]);redraw(0)};
  const train='<button id="trainTeam">'+icon('haste')+'实战练习</button>';
  const apply=(enabled=true)=>{
    db.hero=a;w.enabled=enabled;w.mate=b;w.routes=m.routes.slice();w.presets=m.styles.slice();w.auto=m.auto;
    noteRoutes(m);db.forge.routes=m.savedRoutes.map(x=>x?.slice()||null);
    db.sky.dedicated=m.ends.map((v,i)=>+(v===4&&db.sky.xp[i]>=6));
    db.sky.branches=m.branches.map((v,i)=>db.sky.xp[i]>=18?v:0);
    db.sky.bound=m.bound.slice();
    db.forge.ends=m.ends.map((n,i)=>n===4?db.forge.ends[i]:Armory.validEnd(db.forge.unlocks[i],n));
    db.forge.kits=m.kits.map(q=>Armory.load(q,db.forge.gear));
    hide();select(a,false);updated();
  };
  click('close',dismiss);bind('band-tab',n=>redraw(+n));
  if(tab===3){recipeRoom(m,body,redraw,apply)}
  else if(tab===5){skyRoom(m,body,redraw,apply)}
  else if(tab===4){gearRoom(m,body,redraw,apply)}
  else if(tab===1){
    const entries=Bonds.list.filter(j=>(m.filter<0||j.pair.includes(m.filter))&&(m.mode==='all'||m.mode==='open'&&w.seals[j.id]!==15||m.mode==='new'&&!w.casts[j.id]));
    body.innerHTML='<div class="bandFilters"><b>任选一组直接编队</b>'+
      '<select id="bandFilter" aria-label="按角色筛选"><option value="-1">全体战姬</option>'+heroes.map((x,i)=>'<option value="'+i+'" '+(i===m.filter?'selected':'')+'>'+x.model+'</option>').join('')+'</select>'+
      '<select id="bandState" aria-label="按进度筛选">'+[['all','全部搭档'],['open','徽记未满'],['new','未释放合击']].map(([i,s])=>'<option value="'+i+'" '+(i===m.mode?'selected':'')+'>'+s+'</option>').join('')+'</select>'+
      '<span>'+entries.length+' / 28</span></div>'+
      (entries.length?'<div class="bondAlbum">'+entries.map(j=>'<button data-team-pair="'+j.id+'" aria-pressed="'+(k===j.id)+'">'+bondIcon(j.id)+'<span><small>'+teamLabel(j.pair)+'</small><b>'+j.name+'</b><em>'+j.bond+'　'+sealRow(w.seals[j.id])+'</em></span></button>').join('')+'</div>':'<p class="bandEmpty">这些搭档都完成了，试试其他筛选条件。</p>');
    el('bandFilter').onchange=e=>{m.filter=+e.target.value;redraw()};
    el('bandState').onchange=e=>{m.mode=e.target.value;redraw()};
    bind('team-pair',i=>{const [x,y]=Relay.pairs[+i];if(m.filter===y||m.filter===-1&&a===y)set(y,x);else set(x,y)});
  }else if(tab===2){
    body.innerHTML='<div class="bandHint drillIntro"><span>'+teamLabel([a,b])+'　·　分三步练会换人、追击和首领反击</span>'+train+'</div><div class="bandGuide">'+[
      ['swap','双人一起成长','普通战区、裂隙、无尽、三境远征和首领连战都可组队。两人共享生命、能量、等级和所穿装备。四个武器位里，首发和后援各占一格。首发的熟练度影响开局，实际出场的后援也能获得本局熟练度。'],
      ['haste','先冲刺，再换人','冲刺或开大后 1.35 秒内，'+(mobile?'点后援头像':'按 F')+' 完美换人。后援会清弹并获得 15 能量，换人冷却从 5.2 秒缩短为 3.7 秒。连续完美 3 次，充满合击槽并获得 4 秒增伤。90 秒接力赛延续首领金条反击。'],
      ['chain','按节奏合击','换人、开大、融合、击破都能充能。合击槽满且有目标时，'+(mobile?'点合击图标':'按 G')+'。也可以在编队或暂停里开启自动合击。换人、开大、合击都会短暂召来搭档。两人保留各自的回响借招，开大由当前搭档并肩作战。'],
      ['swap','换人追击','除接力赛外，释放合击时，立即重置换人冷却。在 2.4 秒内换人，入场角色追加专属一击。追击保留完美连切次数。先冲刺再换人还能同时拿到两种效果。'],
      ['star','两人的独立分支','4、6 级先后为两人选流派。7 级起共享两组武器融合。10 级选择一种战术，15、17 级分别选二阶进化。战区、远征可以重选。连战与满配试炼直接使用编队选择。'],
      ['infinity','双人悬赏','在无尽首领战后，可以把普通目标换成双人悬赏。完成后下轮同时用两种协奏战术，还能保留一项变奏。想延续双战术，需要继续完成每轮悬赏。'],
      ['eclipse','打断首领蓄力','双人超载、裂隙、远征、连战和无尽的首领会短暂蓄力减伤。等金环亮起再换人，打断攻击、清弹、扣除首领 9% 最大生命并充满合击。错过时机可以冲刺避开弹幕。'],
      ['trophy','收集羁绊','每对搭档有四枚徽记，首发互换共享进度。每枚新徽记送 55 晶核和 5 材料。集齐四枚，解锁这对搭档的金色双星光环。通关后继续无尽不会重复发奖。试炼与 90 秒接力赛不发羁绊徽记。'],
      ['chain','合击共铸','选定两个流派后，G 会进化。前场决定招式，后援给落点附加效果。二阶分支会继续改变攻击。16 秒内换人主攻并再次合击，可接回旋终式。追奏的自动复刻不会计入。'],
      ['gear','双人装备与词条','武装、饰品各一件，同套激活套装技。再配两枚双人词条。每对搭档独立保存。正式双人每通一境、每打过两位连战首领或每两轮无尽可得新装备。'],
      ['map','中途改流派','过境、连战补给、无尽变奏时可重选两人的流派、分支和战术，已拿的武器不变。90 秒接力也能融合，固定配装不带双人装备和词条。'],
      ['fury','专属终式与羁绊','每组搭档在 6 默契解锁第五招，18 默契任选攻守进化，48 默契强化羁绊。换人、完美换人、合击、终式和过关都能积累。'],
      ['gear','融合装备','进搭档进化选择武装和饰品。花 8 星砂永久解锁配方。完美换人或合击后立刻换人发动融合技，冷却 2.4 秒。'],
      ['trophy','双星天塔','主界面进塔，借用搭档专属终式、羁绊和融合技。每 2 层选词条、每 5 层选遗物，收集 12 颗挑战星可在登顶后挑战天外王座。'],
      ['infinity','想快速体验','去合击图谱点「演武场」可反复测试。无尽试炼可以满配开局。冠冕和单人流派试玩保持单人。']
    ].map(([i,n,s])=>'<section><h3>'+icon(i)+n+'</h3><p>'+s+'</p></section>').join('')+'</div>'+
    '<div class="rsFoot"><span>编队、装备和图谱进度保存在本机。</span><button class="rsGold" id="guideTeam">去编队 '+icon('go')+'</button></div>';
    click('guideTeam',()=>redraw(0));
  }else{
    const cards=[a,b].map((h,i)=>{
      const hero=heroes[h],v=m.routes[h],u=R.paths[3*h+(v>>1)];
      const opts=R.guide(h).flatMap(p=>p.forks.map((f,j)=>{const v2=2*(p.id%3)+j;return '<option value="'+v2+'" '+(v2===v?'selected':'')+'>'+p.name+' · '+f.name+'</option>'})).join('');
      return '<article class="relayPilot" style="--c:'+hero.color+'">'+planArt(h,i)+'<div class="bandSelect"><select data-team-member="'+i+'" aria-label="选择'+(i?'后援':'首发')+'">'+heroes.map((x,j)=>'<option value="'+j+'" '+(h===j?'selected':'')+'>'+x.model+'</option>').join('')+'</select>'+
       '<select data-team-form="'+i+'" aria-label="'+hero.model+' 推荐分支">'+opts+'</select></div>'+
       '<div class="bandCover">'+artIcon(u.id)+'<div><b>'+hero.skill+'　·　'+u.role+'</b><p>'+u.forks[v%2].desc+'</p></div></div></article>';
    }).join('');
    const stats='通关 '+w.clears[k]+'　·　合击 '+w.casts[k]+'　·　无尽 '+w.rounds[k]+' 轮　·　连切 '+w.best[k];
    body.innerHTML='<div class="bandHint"><b>战区 · 无尽 · 远征 · 连战 · 天塔</b><span>战区与远征可重选流派</span>'+train+'<button id="randomTeam">'+icon('roll')+'随机搭档</button></div>'+
      '<div class="relayTeam">'+cards+'<button id="flipTeam" title="交换首发" aria-label="交换首发">'+icon('swap')+'</button></div>'+
      '<div class="bandInfo">'+bondIcon(k)+'<div><small>合击 · '+q.name+'</small><h3>'+forged.name+'</h3><p>'+forged.lead+'　×　'+forged.aid+'</p></div>'+
      '<div><small>羁绊 · '+Sky.ranks[Sky.tier(db.sky.xp[k])]+'</small><h3>'+q.bond+'</h3><p>'+q.passive+'</p></div></div>'+
      teamLinks(forged,chosenKit)+
      '<div class="bandPlay"><strong>Lv.10 战术</strong>'+Bonds.styles.map((s,i)=>'<button data-tactic="'+i+'" title="'+s.desc+'" aria-pressed="'+(i===m.styles[k])+'">'+bondIcon(s.icon)+s.name+'</button>').join('')+
      '<button id="jointAuto" aria-pressed="'+m.auto+'">'+icon('star')+'自动合击 · '+(m.auto?'开':'关')+'</button></div>'+
      '<div class="bandTactic">'+Bonds.styles[m.styles[k]].desc+'</div>'+ 
      '<div class="bandRecord"><b>'+(bits===15?'金环已解锁':'羁绊进度')+' '+sealRow(bits)+'</b><span>'+stats+'</span></div><div class="bandMarks">'+Bonds.goals.map((s,i)=>'<span class="'+(bits&(1<<i)?'got':'')+'">'+(bits&(1<<i)?'◆ ':'◇ ')+s+'</span>').join('')+'</div>'+
      '<div class="teamGo"><div><b>'+(m.origin?.name||z.name+ (C.depth(db)?'　裂隙 '+C.depth(db):''))+'</b><span>'+(db.hard?'超载':'标准')+'　'+(m.origin?'双人':clock(z.seconds))+'　·　'+(mobile?'冲刺后点头像':'空格 → F 换人')+'</span></div>'+
      '<button id="toSingle">切回单人</button><button id="keepTeam">'+icon('check')+'保存编队</button><button id="pairTrial">'+icon('infinity')+'无尽试炼</button><button class="rsGold" id="pairStart">'+icon('go')+(m.origin?'确认编队':'双人出击')+'</button></div>';
    click('toChart',()=>redraw(3));click('toGear',()=>redraw(4));
    click('flipTeam',()=>set(b,a));
    click('randomTeam',()=>{
      let pool=Bonds.list.filter(j=>j.id!==k&&w.seals[j.id]!==15);
      if(!pool.length)pool=Bonds.list.filter(j=>j.id!==k);
      set(...pool[Math.floor(Math.random()*pool.length)].pair);
    });
    all('[data-team-member]').forEach(s=>s.onchange=()=>{
      const i=+s.dataset.teamMember,h=+s.value;
      if(m.team[1-i]===h)set(b,a);else if(i)set(a,h);else set(h,b);
    });
    all('[data-team-form]').forEach(s=>s.onchange=()=>{m.routes[m.team[+s.dataset.teamForm]]=+s.value;redraw()});
    bind('tactic',n=>{m.styles[k]=+n;redraw()});
    click('jointAuto',()=>{m.auto=!m.auto;redraw()});
    click('toSingle',()=>{apply(false);m.origin?.back();toast('已切回单人模式')});
    click('keepTeam',()=>{apply();m.origin?.back();toast('双人编队　'+teamLabel(m.team))});
    click('pairStart',()=>{apply();if(m.origin)m.origin.back();else start()});
    click('pairTrial',()=>{apply();start(true)});
  }
  if(el('trainTeam'))click('trainTeam',()=>start('drill'));
  box.scrollTop=pos;body.scrollTop=innerPos;
}
click('teamBtn',()=>teamRoom());

function tacticPrompt(){
  const c=sim.band;
  const cards=sim.choices.map((f,i)=>'<button class="card chooseArt '+(i===c.preferred?'chosen':'')+'" data-card="'+i+'" style="--c:'+['#ffd971','#9cdbff','#91ffd1'][i]+'"><span class="rsKey"><b>'+(i===c.preferred?'编队推荐':'双人共享')+'</b><kbd>'+(i+1)+'</kbd></span>'+bondIcon(f.icon)+'<div><h3>'+f.name+'</h3><p>'+f.desc+'</p></div><small>'+f.short+'</small></button>').join('');
  show('levelup','选择协奏战术',teamLabel(c.team)+'  /  Lv.10','<div class="rsPrompt"><span>两人共享，进入无尽后可以在每轮首领战后更换。</span></div><div class="rsChoices">'+cards+'</div>',false);
  box.classList.add('pathDraft','tactic');bind('card',i=>pick(+i));
}
function otherControls(){
  const c=sim.band,r=Concert.pilot(sim,1-c.active),p=R.paths[r.path];
  const n=c.pendingStyle<0?c.style:c.pendingStyle,j=c.job,extra=Concert.extra(c);
  const add=extra<0?'':'<div class="rsSwitch doubleStyle"><span>悬赏达成 · 追加战术</span>'+Bonds.styles.map((v,i)=>i===n?'':'<button data-bonus="'+i+'" aria-pressed="'+(i===extra)+'">'+v.name+'</button>').join('')+'</div>';
  const label=j.need===2&&j.unit==='人'?j.name:j.name+' '+j.need+' '+j.unit;
  const job='<div class="rsSwitch chooseJob"><button data-bounty="0" aria-pressed="'+!c.bounty+'">普通目标</button><button data-bounty="1" aria-pressed="'+c.bounty+'">双人悬赏 · '+label+'</button><span>完成悬赏，下轮用双战术</span></div>';
  return '<div class="extraMix"><div class="rsSwitch"><span>后援 · '+heroes[Concert.reserve(sim)].model+'</span>'+p.forks.map((v,i)=>'<button data-mate-branch="'+i+'" aria-pressed="'+(i===(c.otherFlip?1-r.fork:r.fork))+'">'+v.name+'</button>').join('')+'</div>'+
  '<div class="rsSwitch"><span>协奏战术</span>'+Bonds.styles.map((v,i)=>'<button data-tune="'+i+'" aria-pressed="'+(n===i)+'">'+v.name+'</button>').join('')+'</div></div>'+
  '<div class="rsBranchNote">'+p.forks[c.otherFlip?1-r.fork:r.fork].desc+'　'+Bonds.styles[n].desc+'</div>'+add+job;
}
function hookOtherControls(){
  const c=sim.band,r=Concert.pilot(sim,1-c.active);
  const refresh=()=>{surgePrompt(true);box.getAnimations().forEach(a=>a.finish())};
  bind('mate-branch',n=>{c.otherFlip=+n!==r.fork;refresh()});
  bind('tune',n=>{c.pendingStyle=+n;refresh()});
  bind('bonus',n=>{c.bonusPick=+n;refresh()});
  bind('bounty',n=>{c.bounty=!!+n;refresh()});
}
function concertBrief(){
  const c=sim.band,q=Bonds.list[c.key],m=Concert.pilot(sim,1-c.active),mate=heroes[Concert.reserve(sim)].model;
  const n=R.paths[m.path],use=Bonds.styles[c.style],extra=Bonds.finales[Concert.reserve(sim)];
  return '<section class="bandBrief">'+bondIcon(q.id)+'<div><b>'+q.name+'　'+Math.floor(c.link)+'%　·　已放 '+c.combo+' 次</b><p>'+q.desc+'</p><p>羁绊 · '+q.bond+'　'+q.passive+'</p></div>'+
    '<button id="swapAuto" aria-pressed="'+c.auto+'">自动合击 · '+(c.auto?'开':'关')+'</button>'+
    '<p>后援 '+mate+'　'+(n?forkTitle(m.path,m.fork):'等待流派进化')+'　·　完美 '+c.perfect+' / '+c.swaps+'　·　最高连切 '+c.streak+(use?'　·　'+use.name+'　'+use.desc:'')+'</p>'+(sim.res.contract?.duo?'<p>双人悬赏 · '+sim.res.contract.name+'　'+(sim.res.contract.done?'已完成，下一轮追加战术':sim.res.contract.value+' / '+sim.res.contract.need+sim.res.contract.unit+'　'+Concert.jobHint(sim))+'</p>':'')+
    (c.bonus>=0?'<p>悬赏奖励 · '+Bonds.styles[c.bonus].name+'　'+Bonds.styles[c.bonus].desc+'</p>':'')+
    (c.race?'':'<p>合击后 '+Armory.follow(c).toFixed(1)+' 秒内换人可追击 · '+extra.name+'　'+extra.desc+'</p>')+forgeBrief()+'</section>';
}
function bindConcertPause(){
  const c=sim.band;
  click('swapAuto',()=>{
    c.auto=db.band.auto=!c.auto;save();
    el('swapAuto').setAttribute('aria-pressed',String(c.auto));txt('swapAuto','自动合击 · '+(c.auto?'开':'关'));jointLabel();
  });
}
function concertResult(r){
  const c=sim.band,q=Bonds.list[c.key],b=r?.band;
  const stars=b?sealRow(db.band.seals[c.key])+(b.earned?'　新徽记 +'+b.earned:''):'';
  return '<div class="bandResult">'+bondIcon(q.id)+'<div><b>'+teamLabel(c.team)+'　·　'+q.name+' × '+c.combo+'</b><p>羁绊「'+q.bond+'」触发 '+c.passives+' 次　·　完美 '+c.perfect+'　·　最高连切 '+c.streak+'</p>'+
   forgeHistory(c.forge)+((c.codas[0]+c.codas[1])?'<p>换人追击　'+c.team.map((h,i)=>Bonds.finales[h].name+' × '+c.codas[i]).join('　·　')+'</p>':'')+
   (b?.earned&&b.total===4?'<p>四枚集齐　·　解锁金色双星光环</p>':'')+
   (c.guards||c.missed?'<p>首领反击　打断 '+c.guards+' 次　·　漏防 '+c.missed+' 次</p>':'')+
   (c.bounties?'<p>双人悬赏　完成 '+c.bounties+' 轮</p>':'')+
   (b?.other>=0?'<p>分支首胜 · '+heroes[R.paths[b.other].hero].model+' '+R.paths[b.other].name+(b.duet?'　解锁协同终结':b.newEcho?'　解锁回响':'')+'</p>':'')+'</div><strong>'+stars+'</strong></div>';
}
function jointLabel(){
  $('#joint>span').innerHTML=sim.band.auto?'自动合击':'合击<kbd>G</kbd>';
}
function setConcertControls(){
  const c=sim.band,k=c.key,btn=el('joint'),f=Bonds.list[k];
  delete btn.dataset.form;delete btn.dataset.odeStatus;btn.classList.remove('respond','sealed');btn.removeAttribute('aria-disabled');btn.setAttribute('aria-label','合击 · '+f.name);btn.title=f.name+'　'+f.desc;
  btn.querySelector('div').innerHTML=bondIcon(k);jointLabel();
  el('odeBadge').hidden=el('teamCue').hidden=true;
  el('jointCall').replaceChildren();delete btn.dataset.power;btn.classList.remove('ready');
}
function concertHUD(){
  const c=sim.band,t=sim.t,j=el('joint'),v=Math.floor(c.link);
  const locked=sim.octave&&!sim.octave.open?sim.hero===sim.octave.last?'先换人':!sim.boss?'等首领':'':'';
  const delay=Math.max(0,c.jointAt+3-t),ready=!locked&&v===100&&delay<=0;
  const state=forgePower(j),key=locked||(ready?'ok':v===100?delay.toFixed(1):v+'%');
  if(j.dataset.power!==key){
    j.style.setProperty('--a',v*3.6+'deg');j.querySelector('b').textContent=ready?'':key;j.dataset.power=key;
    j.classList.toggle('ready',ready);j.classList.toggle('sealed',!!locked);
    j.setAttribute('aria-disabled',String(!!locked));
  }
  if(!c.race){
    const b=el('tag'),cd=Math.max(0,c.ready-t),sharp=Concert.perfect(sim);
    b.classList.toggle('ready',!cd);b.classList.toggle('sharp',sharp&&(!Concert.charging(sim)||Concert.counter(sim)));
    b.querySelector('b').textContent=cd?cd.toFixed(1):'';
    b.style.setProperty('--a',(1-fit(cd/Concert.gap(c),0,1))*360+'deg');
    const cue=el('teamCue'),flash=t-c.flash<1.18,amp=c.until>t;
    const extra=c.codaEnd>=t;
    b.classList.toggle('pursuit',extra);
    const alarm=Concert.charging(sim),active=Concert.counter(sim);
    const parry=active?(mobile?'点头像':'F')+'　打断首领　'+Math.max(0,c.signal.end-t).toFixed(1)+'s':
      alarm?'首领蓄力　等金环换人':t-c.breakAt<1.42?(c.jointAt>=c.breakAt?'破防反击　已合击':'破防反击　合击充满'):t-c.missAt<1.07?'漏防 · 冲刺躲避':'';
    const message=parry|| (extra?(mobile?'点头像':'F')+'　'+(sharp?'完美追击':Bonds.finales[Concert.reserve(sim)].name)+'　'+(c.codaEnd-t).toFixed(1)+'s':sharp?(mobile?'点头像':'F')+'　完美换人':amp?'连切爆发　'+(c.until-t).toFixed(1)+'s':
      flash?(c.sharp?'完美换人　× '+c.chain:'换人　'+sim.base.model):state|| (ready&&!c.auto&&!c.forge.plan?(mobile?'点合击':'G　合击')+' · '+Bonds.list[c.key].name:
      t-c.lastPassive<1.1?'羁绊 · '+Bonds.list[c.key].bond:''));
    cue.hidden=!message;
    if(message){txt('teamCue',message);cue.className=parry?(active||t-c.breakAt<1.42?'gold':'windup'):sharp||amp||flash&&c.sharp||j.classList.contains('respond')?'gold':extra||ready?'pairReady':''}
  }
  const badge=el('odeBadge'),show=t-(c.forge.impact??-20)<1.07;
  if(show===badge.hidden)badge.hidden=!show;
  if(sim.tower?.exit)el('teamCue').hidden=true;
  if(t>c.jointAt+1.24)el('jointCall').hidden=true;
}
function odeImpact(e){
  const q=Pledge.list[e.key],badge=el('odeBadge');
  if(!q)return;
  sim.band.forge.impact=sim.t;
  badge.style.setProperty('--tone',q.color);
  badge.innerHTML=odeIcon(e.key)+'<div><small>'+(e.echo?'王座回响':'专属终式')+'　/　'+q.role+'</small><b>'+q.name+'</b></div>';
  badge.hidden=false;
  if(!db.reduce)reanimate(badge,[{opacity:0,translate:'-1.3rem 0'},{opacity:1,translate:'0 0'}],{duration:180});
}
function concertCut(e){
  const c=sim.band,q=Bonds.list[c.key];
  const endName=e.end?'回旋终式 · '+Sky.finish(c.key,e.end).name:'回旋终式';
  if(db.reduce){notice(e.reply?endName:e.form?.title||'专属合击',e.form?.name||q.name,1.05);return}
  const panel=el('jointCall'),a=e.hero,b=e.partner;
  const face=(h,side)=>'<i class="jointFace '+side+'" style="--tone:'+heroes[h].color+'"><span style="--image:var(--pilotArt'+h+');--anchor:'+(50-faces[h][0]*275)+'%;--focus:'+faces[h][1]*100+'%"></span></i>';
  panel.classList.toggle('answer',!!e.reply);panel.classList.toggle('forged',!!e.form);
  const line=e.form?(e.end?endName:(e.reply?'回旋终式':e.form.title)+'　/　'+q.name):heroes[a].model+'　×　'+heroes[b].model;
  panel.innerHTML=face(a,'left')+'<div><small>'+line+'</small><b>'+(e.form?.name||q.name)+'</b></div>'+face(b,'right');
  panel.hidden=false;panel.classList.remove('on');void panel.offsetWidth;panel.classList.add('on');
  if(!sim.p.ult)slow=Math.max(.112,slow);
}

// Practice always uses a fresh local profile. planTeam remains a draft, so
// returning or pressing Escape never changes the player's roster or Auto flag.
function drillRoster(){
  const d=C.fresh();
  d.stage=db.stage;d.hero=planTeam.team[0];d.band.mate=planTeam.team[1];
  d.band.enabled=true;d.band.routes=planTeam.routes.slice();
  return d;
}
function drillMenu(){home();teamRoom(null,0,null,true)}
function drillPause(){
  const step=sim.drill.step;
  show('pause','练习暂停',teamLabel(sim.band.team)+'　/　完成 '+step+' 项',
    '<p class="drillPause">跟着金色按键完成三步连招。练习中不会受伤，随时可以重来。</p><div class="actions">'+
    action('home','回编队','home')+action('again','重练','roll')+action('resume','继续练习','play',true)+'</div>');
  el('home').onclick=drillMenu;el('again').onclick=()=>start('drill');el('resume').onclick=resume;
}
function drillEnd(){
  const d=sim.drill,c=sim.band,j=Bonds.list[c.key];
  const tips=[heroes[c.team[1]].model+' 接棒',j.name+' → '+Bonds.finales[c.team[0]].name,'反击打断 · 合击充满'];
  const steps=['完美换人','合击追击','金环反击'].map((label,i)=>
    '<div><b>✓　'+label+'</b><span>'+tips[i]+'</span></div>').join('');
  show('end','连招练习完成',teamLabel(c.team)+'　/　3 项全部完成',
    '<div class="drillReceipt">'+steps+'</div><p>用时 '+d.split[2].toFixed(1)+' 秒　·　'+(d.tries?'重试 '+d.tries+' 次':'一次通过')+'　·　不计战绩</p>'+
    '<div class="actions">'+action('home','回编队','home')+action('again','再练一次','roll')+action('trainGo','双人出击','go',true)+'</div>',false);
  el('home').onclick=drillMenu;el('again').onclick=()=>start('drill');
  el('trainGo').onclick=()=>{drillMenu();el('pairStart').click()};
  audio.sfx('card');
}
function drillHUD(){
  const d=sim.drill,c=sim.band,t=sim.t,step=d.step;
  const intro=t<d.next,pressed=d.used,active=Concert.counter(sim);
  const dash=mobile?'点冲刺':'按空格冲刺',tag=mobile?'点后援头像':'按 F 换人',joint=mobile?'点合击':'按 G 合击';
  const partner=heroes[Concert.reserve(sim)].model;
  const seconds=end=>'　'+Math.max(0,end-t).toFixed(1)+'s';
  const err=t<d.noteEnd?d.note:'';
  let target='',sign='',explain='';
  if(step===0){
    target=pressed?'tag':'dash';
    sign=pressed?tag+seconds(c.window):dash;
    explain=pressed?'切到 '+partner+'，触发完美换人':err||'冲刺后 1.35 秒内换人，清弹并补能量';
  }else if(step===1){
    target=intro?'':pressed?'tag':'joint';
    sign=intro?(err||'完美换人成功'):pressed?tag+seconds(c.codaEnd):joint;
    explain=pressed?partner+' 追击 · '+Bonds.finales[Concert.reserve(sim)].name:err&&!intro?err:Bonds.list[c.key].name+'　合击后 2.4 秒内换人';
  }else if(step===2){
    const waiting=!Concert.charging(sim);
    target=active?'tag':'';
    sign=intro?'追击成功':active?tag+seconds(c.signal.end):waiting?'准备下一次反击':'等待红环变金';
    explain=intro?'接下来练习打断首领':active?'现在打断，合击槽立刻充满':err||'金环亮起后，1.35 秒内换人反击';
  }else{sign='反击成功';explain='已打断首领，合击槽充满'}
  const panel=el('drillCard');
  if(panel.dataset.action!==target){
    for(const id of ['tag','dash','joint'])el(id).classList.toggle('learn',id===target);
    panel.dataset.action=target;
  }
  const i=Math.min(2,step);
  if(panel.dataset.index!==String(step)){
    panel.dataset.index=step;
    el('drillDots').innerHTML=['完美换人','合击追击','金环反击'].map((text,n)=>
      '<b class="'+(n<step?'done':n===i?'now':'')+'">'+(n<step?'✓':'0'+(n+1))+' '+text+'</b>').join('');
  }
  txt('drillStep',sign);txt('drillHelp',explain);
}
