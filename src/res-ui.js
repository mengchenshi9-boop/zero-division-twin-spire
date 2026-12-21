// Flow selection, discovery and Crown Court. Shared with the main game IIFE.
const R=Resonance;
SKILLS.forEach((src,i)=>css('path'+i,'url("'+src+'")'));
const pathState={guest:-1,tab:0,id:-1,sides:Array(24).fill(0),pair:0,echo:0,tier:0};
const routeLabels=[['star','专属进化'],['chain','技能融合'],['radio','战姬回响'],['trophy','冠冕挑战']];
const rankLabel=['未收录','Ⅰ','Ⅱ','Ⅲ','觉醒'];
const haloNames=['隐藏','流光','星环','永夜'];
const artIcon=(id,gem=false)=>{
  const h=R.paths[id].hero;
  return '<i class="artIcon" style="--sheet:var(--path'+(h>>2)+');--x:'+((gem?3:id%3)*100/3)+'%;--y:'+(h%4*100/3)+'%"></i>';
};
const pairTag=q=>R.words[q.i]+' → '+R.words[q.j];
const pairNames=q=>Sim.items[q.a].name+' → '+Sim.items[q.b].name;
const pairIcon=q=>'<span class="pairIcon" style="--ca:'+R.colors[q.i]+';--cb:'+R.colors[q.j]+'"><i>'+icon(q.a)+'</i>'+icon('shift')+'<i>'+icon(q.b)+'</i></span>';
const pairFor=id=>R.find(heroes[R.paths[id].hero].weapon,R.paths[id].partner);
const linkBonus='二阶后，融合出招蓄 1 格，推荐组合正反向均蓄 2 格。满 6 格且冷却结束，专属技能触发共鸣技。';
const sideName=(id,f)=>R.paths[id]?.forks[f]?.name||'';
const forkTitle=(id,f)=>R.paths[id]?R.paths[id].name+(f>=0?' · '+sideName(id,f):''):'待进化';
const clearsOf=h=>R.guide(h).reduce((n,p)=>n+R.countBits(db.vault.paths[p.id]),0);
const totalForks=v=>v.paths.reduce((n,a)=>n+R.countBits(a),0);
const hasTarget=(s,c)=>s&&[s.a,s.b].includes(c.id);
const timeMs=n=>n?(n/1000).toFixed(2)+' 秒':'尚未通关';
const availableWire=r=>r.bookRank>=4?'∞':r.wire;
const echoNotes=[
 '发射一道宽幅贯穿重炮。','鲸潮冻结敌人并爆炸。','布下一座持续 4 秒的浮游炮。',
 '唤出大范围外刃旋斩。','清除身边子弹，补充 12 点护盾。','留下持续旋斩的刃影。',
 '向四个目标召唤陨石。','在敌人两侧交叉扫射。','牵引目标周围的敌人并引爆。',
 '拔刀突刺并横扫目标周围。','火凤贯穿并回复 9 点生命。','向敌人斩出十字剑痕。',
 '射出三路弹射子弹。','创造一个持续吸引敌人的黑洞。','精确射击可穿透首领连击减免。',
 '释放一群折返的纸鹤。','留下持续伤害的墨池。','向前方扇形发出三道风刃。',
 '发射附带月印的穿透箭。','范围伤害并冻结敌人。','五支月箭落下并减缓时间。',
 '无人机轰炸三个目标。','发出震荡波并清除敌弹。','发射星光束并回复 24 点能量。'
];
function chooseHeroPath(){
  const h=db.hero,v=db.vault,st=pathState;
  st.guest=-1;st.id=3*h+Math.max(0,v.focus[h]);
  for(const p of R.guide(h))if(v.builds[p.id])st.sides[p.id]=v.builds[p.id].side;
  st.pair=(R.pairs[v.targets[h]]||pairFor(st.id)).id;
  st.echo=R.paths[v.echo[h]]?.hero??R.paths.find(p=>p.hero!==h&&v.paths[p.id])?.hero??((h+1)%8);
  st.tier=Math.max(0,R.maxTier(db,st.id));
}
function pathHub(tab=0,keep=false,restore=false){
  const st=pathState,h=db.hero,v=db.vault,prior=modal==='resonance';
  if((!prior&&!restore)||R.paths[st.id]?.hero!==h)chooseHeroPath();
  const pos=prior&&keep?box.scrollTop:0;
  if(tab===3&&prior&&st.tab!==3)st.tier=Math.max(0,R.maxTier(db,st.id));
  st.tab=tab;
  const tabbar=routeLabels.map(([ic,txt],i)=>'<button data-res-tab="'+i+'" class="tab '+(i===tab?'selected':'')+'" aria-pressed="'+(i===tab)+'">'+icon(ic)+txt+'</button>').join('');
  const heads=heroes.map((hero,i)=>'<button data-res-hero="'+i+'" title="'+hero.model+'" aria-label="'+hero.model+'" aria-pressed="'+(h===i)+'">'+photo(i)+'</button>').join('');
  const counters=[['分支通关',totalForks(v),48],['融合图鉴',R.catalogue(v),110],['回响解锁',v.paths.filter(Boolean).length,24],['冠冕星数',v.stars.reduce((a,k)=>a+R.countBits(k),0),216]][tab];
  modal='resonance';overlay.hidden=false;box.className='hangar pathways page'+tab;
  box.innerHTML='<div class="expTop"><div class="heading"><small>RESONANCE　04</small><h2>万象共鸣</h2></div>'+
    '<div class="expTabs">'+tabbar+'</div><div class="rsCount">'+counters[0]+' <b>'+counters[1]+'</b> / '+counters[2]+'</div><button id="close" aria-label="关闭">'+icon('close')+'</button></div>'+
    '<div class="rsPilot"><div class="rsFaces">'+heads+'</div><b>'+heroes[h].model+'</b><span>'+['通关 '+clearsOf(h)+' / 6　·　回响 '+(R.paths[v.echo[h]]?.name||'未装配'), '追踪 '+(R.pairs[v.targets[h]]?.name||'未指定'),'装备 '+(R.paths[v.echo[h]]?.name||'空位'),'冠冕 ★ '+R.stars(v,h)+' / 27'][tab]+'</span></div>'+
    '<div id="rsBody"></div>';
  click('close',dismiss);bind('res-tab',i=>pathHub(+i));
  bind('res-hero',i=>{if(+i!==db.hero){select(+i);chooseHeroPath();pathHub(tab)}});
  [pathCards,pathRecipes,pathEcho,pathCourt][tab]();
  box.scrollTop=pos;
  if(!prior)reanimate(box,[{opacity:0,transform:'translateY(1rem)'},{opacity:1,transform:'none'}],{duration:160});
}
click('pathBtn',()=>pathHub());
function sideButtons(p){
  const v=db.vault;
  return '<div class="rsSides">'+p.forks.map((f,k)=>'<button data-side="'+(p.id*2+k)+'" aria-pressed="'+(k===pathState.sides[p.id])+'"><b><i>'+('AB'[k])+'</i>'+f.name+(v.paths[p.id]&(1<<k)?'<em>已通关</em>':'')+'</b><span>'+f.desc+'</span></button>').join('')+'</div>';
}
function bindSide(){
  bind('side',a=>{pathState.id=Math.floor(+a/2);pathState.sides[pathState.id]=a%2;pathHub(pathState.tab,true)});
}
function pathCards(){
  const h=db.hero,st=pathState,v=db.vault;
  const cards=R.guide(h).map((p,i)=>{
    const q=pairFor(p.id),tracked=v.focus[h]===i;
    return '<article class="rsPath '+(tracked?'tracked':'')+'"><div class="rsSplash">'+artIcon(p.id)+'<div><small>0'+(i+1)+'　/　'+p.role+'</small><h3>'+p.name+'</h3><button data-combo="'+q.id+'">'+icon(q.b)+pairTag(q)+icon('shift')+'</button></div></div>'+
      '<p>'+p.desc+'</p>'+sideButtons(p)+
      '<button class="rsFinal" data-final="'+p.id+'">'+icon('star')+'共鸣技 · '+R.finales[p.id].name+icon('shift')+'</button>'+ 
      '<button class="rsBuild" data-preset="'+p.id+'">'+icon(v.builds[p.id]?'gear':'save')+(v.builds[p.id]?'流派配装 · 已存':'保存流派配装')+rsPathHistory(p.id)+icon('shift')+'</button><div class="rsButtons"><button data-track="'+p.id+'" aria-pressed="'+tracked+'">'+icon(tracked?'check':'pin')+(tracked?'已追踪':'追踪路线')+'</button><button data-demo="'+p.id+'" class="rsGold">'+icon('play')+'试玩 '+('AB'[st.sides[p.id]])+'</button></div></article>';
  }).join('');
  el('rsBody').innerHTML='<div class="rsCaption"><b>Lv.4 选流派　→　Lv.7 可融合　→　Lv.15 选分支</b><span>先点 A 或 B，再满配试玩</span></div><div class="rsGrid">'+cards+'</div>'+
    '<div class="rsFoot"><span>首胜解锁回响，A、B 双通关解锁协同终结。</span><button id="chordBook">'+icon('infinity')+'变奏图鉴 '+v.chords.length+'/120</button><button id="pathGo">'+icon('go')+'开始作战</button></div>';
  bindSide();
  bind('preset',a=>managePreset(+a));bind('final',i=>finalExplain(+i));
  bind('combo',a=>{st.pair=+a;pathHub(1)});
  bind('track',a=>{
    st.id=+a;const i=+a%3;
    if(v.focus[h]===i){v.focus[h]=-1;if(v.targets[h]===pairFor(+a).id)v.targets[h]=-1}
    else{v.focus[h]=i;v.targets[h]=st.pair=pairFor(+a).id;toast('追踪 '+R.paths[+a].name+'　·　'+pairTag(pairFor(+a)))}
    save();pathHub(0,true);
  });
  bind('demo',a=>{st.id=+a;st.pair=pairFor(+a).id;start('demo')});
  click('chordBook',()=>openChords(...(R.chords[v.chordTarget]||[0,1])));click('pathGo',()=>start());
}
function pathRecipes(){
  const st=pathState,v=db.vault,h=db.hero,q=R.pairs[st.pair],pin=v.targets[h]===q.id;
  const main=R.ids.map((id,i)=>'<button data-emitter="'+i+'" aria-pressed="'+(i===q.i)+'" style="--c:'+R.colors[i]+'">'+icon(id)+R.words[i]+'</button>').join('');
  const dest=R.pairs.filter(e=>e.a===q.a).map(e=>'<button data-payload="'+e.id+'" aria-pressed="'+(q.id===e.id)+'" style="--c:'+e.color+'">'+icon(e.b)+'<span>'+e.name+'<small>'+R.words[e.j]+'　·　'+rankLabel[v.book[e.id]]+'</small></span>'+(v.targets[h]===e.id?icon('pin'):'')+'</button>').join('');
  const stars=R.badges.map((k,i)=>'<b class="'+(R.catalogue(v)>=k?'earned':'')+'">'+k+'　'+['重组 2 次','重组 3 次','换场补 2 次','无限重组'][i]+'</b>').join('');
  const reverse=R.find(q.b,q.a);
  const supplied=db.signs.map(i=>Sim.items[C.SIGILS[i].grant]).filter(x=>x?.kind==='weapon').map(x=>x.id);
  const conflict=new Set([heroes[h].weapon,...supplied,q.a,q.b]).size>4;
  el('rsBody').innerHTML='<div class="rsCaption"><b>选择发射方式</b><span>两件武器各升至 2 级，可额外融合一次。每局最多两组。</span></div>'+
    '<div class="rsEmit">'+main+'</div><div class="rsRecipe"><div class="rsDest">'+dest+'</div>'+
    '<div class="rsPick">'+pairIcon(q)+'<h3>'+q.name+'</h3><strong>'+pairNames(q)+'</strong><p>'+q.desc+'</p>'+
      '<button id="reverse">'+icon('swap')+'反向融合　'+reverse.name+'</button>'+
      '<div class="rsButtons"><button id="pinRecipe" aria-pressed="'+pin+'">'+icon(pin?'check':'pin')+(pin?'已追踪':'追踪配方')+'</button><button id="tryRecipe" class="rsGold">'+icon('play')+'满配试玩</button></div></div></div>'+
    '<div class="rsMilestone"><span>收录奖励</span>'+stars+'</div>'+
    '<p class="rsHint">'+(conflict?'<b class="earned">初始词条占用了配方所需的武器位，请卸下火力起跑或影子战姬。</b> ':'')+'两件武器同到 3 级、5 级、觉醒时，融合技跟着升阶。在暂停页可重组。正式作战实际打出一次，结算时收录。</p>';
  bind('emitter',n=>{st.pair=R.find(R.ids[+n],+n===q.j?q.a:q.b).id;pathHub(1,true)});
  bind('payload',n=>{st.pair=+n;pathHub(1,true)});
  click('reverse',()=>{st.pair=reverse.id;pathHub(1,true)});
  click('pinRecipe',()=>{v.targets[h]=pin?-1:q.id;save();pathHub(1,true);toast(pin?'已取消配方追踪':'升级优先推荐 '+pairTag(q))});
  click('tryRecipe',()=>start('demo'));
}


function pathEcho(){
  const v=db.vault,st=pathState,h=db.hero,k=st.echo;
  const donors=heroes.map((a,i)=>i===h?'':'<button data-donor="'+i+'" aria-pressed="'+(i===k)+'">'+artIcon(i*3,true)+'<span>'+a.model+'<small>'+R.need(db,i)+' / 3</small></span></button>').join('');
  const cards=R.guide(k).map(p=>{
    const available=v.paths[p.id],current=v.echo[h]===p.id;
    return '<article class="rsEchoCard '+(current?'tracked':'')+'">'+artIcon(p.id)+'<div><h3>'+p.name+'</h3><p>'+echoNotes[p.id]+'</p><span class="rsDuet '+(available===3?'earned':'')+'">'+(available===3?'协同终结 · '+R.together[k]:'双分支通关　'+R.countBits(available)+' / 2')+'</span></div><div class="rsButtons"><button data-try-echo="'+p.id+'">'+icon('play')+'合击试玩</button><button data-equip-echo="'+p.id+'" aria-pressed="'+current+'">'+icon(current?'check':available?'gem':'lock')+(current?'卸下':available?'装备':'前往解锁')+'</button></div></article>';
  }).join('');
  el('rsBody').innerHTML='<div class="rsCaption"><b>选择借用技能的战姬</b><span>只可借用一项。遇敌后每 9 秒自动触发。</span></div><div class="rsDonors">'+donors+'</div>'+
    '<div class="rsCaption echoLabel">'+artIcon(3*k,true)+'<b>'+R.gemstones[k]+'</b><span>'+heroes[k].name+'　/　'+heroes[k].model+'</span></div>'+
    '<div class="rsGrid">'+cards+'</div><div class="rsFoot"><span>任一分支通关可借招，A、B 都通关后，开大召唤原主并肩战斗。</span><button id="echoGo">'+icon('go')+'开始作战</button></div>';
  bind('donor',i=>{st.echo=+i;pathHub(2,true)});
  bind('try-echo',i=>{st.guest=+i;st.pair=(R.pairs[v.targets[h]]||pairFor(st.id)).id;start('duet')});
  bind('equip-echo',i=>{
    const donor=R.paths[i].hero;
    if(donor===h)return;
    if(!v.paths[i]){select(donor);chooseHeroPath();st.id=+i;v.focus[donor]=+i%3;v.targets[donor]=pairFor(+i).id;save();pathHub(0);toast('已切换至 '+heroes[donor].model+'，追踪 '+R.paths[i].name);return}
    v.echo[h]=v.echo[h]===+i?-1:+i;save();pathHub(2,true);audio.sfx('card');
  });
  click('echoGo',()=>start());
}
function pathCourt(){
  const st=pathState,h=db.hero,v=db.vault,i=st.id,p=R.paths[i],tier=st.tier,limit=R.maxTier(db,i),unlocked=tier<=limit,c=Court.profiles[tier],key=3*i+tier;
  const tiers=Court.profiles.map((a,n)=>'<button data-crown="'+n+'" aria-pressed="'+(tier===n)+'" style="--c:'+a.color+'"><span>'+icon(n>limit?'lock':'trophy')+R.crowns[n]+'</span>'+stars(v.stars[i*3+n])+'</button>').join('');
  const paths=R.guide(h).map(a=>'<button data-court-path="'+a.id+'" aria-pressed="'+(a.id===i)+'">'+artIcon(a.id)+a.name+'</button>').join('');
  const costume=haloNames.map((name,k)=>'<button data-halo="'+k+'" aria-pressed="'+(v.halo[h]===k)+'" '+(R.haloMax(v,h)<k?'disabled':'')+'>'+name+(k?'　★'+[0,1,7,18][k]:'')+'</button>').join('');
  const goals=['在 '+c.time+' 秒内击破','限时 '+c.par+' 秒','不复活，受伤 ≤ '+c.limit+' 次'];
  const brief=limit<0?'先通关任一战区或远征，再来挑战。':unlocked?'带入装备、核心和回响。无契约、战区与裂隙效果。':'先用本流派击破「'+R.crowns[tier-1]+'」首领。';
  const pair=R.pairs[v.targets[h]]||pairFor(i);
  el('rsBody').innerHTML='<div class="rsArena"><div class="rsSeed"><div class="rsCourtPaths">'+paths+'</div>'+sideButtons(p)+
    '<button id="courtRecipe">'+pairIcon(pair)+'<span>满配起步　/　'+pair.name+'<small>点此更换追踪配方</small></span>'+icon('shift')+'</button></div>'+
    '<div class="rsEnemy" style="--c:'+c.color+'"><div class="rsTiers">'+tiers+'</div>'+
    '<div class="rsTarget"><div>'+illustration(c.zone)+'</div><h3>'+R.bosses[tier]+'</h3><span>'+c.shields+' 阶段　·　每轮 '+c.nodes+' 印　·　最佳 '+timeMs(v.times[key])+'</span></div>'+
    '<p>'+c.info+' 破盾后能量充满，'+c.open+' 秒内全力输出。</p><div class="rsGoals">'+goals.map((label,n)=>'<span class="'+(v.stars[key]&(1<<n)?'earned':'')+'">★ '+label+'</span>').join('')+'</div></div></div>'+
    '<div class="rsHalos"><b>星冠外观</b>'+costume+'<button id="viewHalo">'+icon('cube')+'查看模型</button></div>'+
    '<div class="rsFoot"><span>'+brief+'</span><button id="viewCoach">'+icon('play')+'三星演示</button><button id="enterCourt" class="rsGold" '+(unlocked?'':'disabled')+'>'+icon(unlocked?'go':'lock')+(unlocked?'挑战'+R.crowns[tier]:'未解锁')+'</button></div>';
  bind('court-path',n=>{st.id=+n;st.tier=Math.max(0,R.maxTier(db,+n));pathHub(3,true)});
  bind('crown',n=>{st.tier=+n;pathHub(3,true)});
  bind('halo',n=>{if(+n<=R.haloMax(v,h)){v.halo[h]=+n;save();pathHub(3,true)}});
  bindSide();
  click('viewCoach',()=>coachGuide(i,tier));
  click('enterCourt',()=>{if(unlocked){st.pair=pair.id;start('court')}});
  click('courtRecipe',()=>{st.pair=pair.id;pathHub(1)});
  click('viewHalo',()=>{hide();openProfile();click('backProfile',()=>{hide();st.id=i;st.tier=tier;pathHub(3,false,true)})});
}
function refreshArtHUD(){
  const r=sim.res,p=R.paths[r?.path];
  const bar=el('artHud');bar.hidden=!p;
  if(!p)return;
  bar.innerHTML=artIcon(p.id)+'<div><b>'+((r.fork<0?p.name:sideName(p.id,r.fork)))+'</b><i><em></em></i></div>'+r.links.map(q=>'<small style="--c:'+q.color+'">'+icon(q.b)+'<em></em></small>').join('')+
    (r.fork>=0&&r.links.length?'<section id="syncMeter"><strong>'+R.finales[p.id].name+'</strong><span>'+('<i></i>'.repeat(6))+'</span></section>':'');
}
function artHUD(){
  const r=sim.res,b=el('artHud');
  if(!r||r.path<0||b.hidden)return;
  b.querySelector('div em').style.transform='scaleX('+fit(r.charge,0,1)+')';
  const meter=el('syncMeter');
  if(meter){
    const cast=sim.t-r.lastFinal<1.27;
    const state=cast?'cast':r.sync>=6?(r.burstReady>sim.t?'wait':'primed'):'';
    if(meter.className!==state)meter.className=state;
    const text=R.finales[r.path].name+(cast?' !':state==='wait'?' '+Math.ceil(r.burstReady-sim.t)+'s':state==='primed'?' ✦':'');
    if(meter.firstChild.textContent!==text)meter.firstChild.textContent=text;
    if(+meter.dataset.fill!==r.sync){
      meter.dataset.fill=r.sync;
      [...meter.lastChild.children].forEach((k,i)=>k.classList.toggle('lit',i<r.sync));
    }
  }
  r.links.forEach((q,i)=>{
    const x=b.children[2+i];
    if(!x)return;
    const ready=fit(1-(q.ready-sim.t)/Arts.period(sim,q),0,1);
    x.querySelector('em').style.transform='scaleY('+(1-ready)+')';
  });
}
function courtHUD(){
  const d=sim.duel,t=Math.ceil(Math.max(0,d.time-sim.t)),until=Math.max(0,d.until-sim.t),lit=d.sigil.filter(a=>a.lit).length;
  el('mission').style.setProperty('--zone',d.color);
  txt('place',R.crowns[d.tier]+'　剩余 '+clock(t));
  txt('goal',d.locked?'踩亮光印　'+lit+' / '+d.nodes:until?'破盾爆发　'+until.toFixed(1)+'s':'首领减伤 34%');
  txt('climate','受伤 '+sim.res.injuries+' / '+d.limit+'　速胜 '+d.par+'s');
  txt('shield',sim.shield?'护盾 +'+sim.shield:'');
  el('autoNote').hidden=true;el('mission').classList.toggle('done',!d.locked);
  el('climate').classList.toggle('alarm',t<=12);
}
function targetCard(c){
  const r=sim.res;if(!r)return '';
  const id=r.path>=0?r.path:r.focus>=0?sim.hero*3+r.focus:-1;
  const q=R.pairs[r.goal]||(id>=0?pairFor(id):null);
  if(!q)return '';
  return hasTarget(q,c)?(c.level<=2?'配方材料':'融合升阶'):[q.a,q.b].some(k=>Sim.items[k].need===c.id)?'觉醒搭配':'';
}
function pathPrompt(){
  const g=sim,k=g.special,f=k==='fusion',a=k==='path',n=g.choices.length;
  const band=g.band&&!f,guy=band?g.band.team[g.band.asking]:g.hero,r=band?Concert.pilot(g,g.band.asking):g.res,p=R.paths[r.path];
  const rec=band?g.band.routes[g.band.asking]:-1,role=band?(g.band.asking?'后援':'首发')+' · ':'';
  const title=a?'选择专属流派':f?'选择融合方向':'选择二阶进化';
  const hint=a&&band?'Lv.'+(15+g.band.asking*2)+' 选择分支。出场时自动发动专属技能。':a?(g.rush?'按所选流派重新配齐四件觉醒武器':'流派立即生效，Lv.15 再选分支'):f?'左侧决定出手方式，右侧决定命中效果。两件原武器都会保留。':p.desc;
  const items=g.choices.map((c,i)=>{
    const id=c.token,q=R.pairs[id],marked=f?id===r.goal:band?(a?i===(rec>>1):p.id%3===(rec>>1)&&i===rec%2):a?i===r.focus:r.focus===p.id%3&&i===r.branch;
    const top=f?((Finale.matches(g,q)?'共鸣 ×2　':'')+(marked?'追踪配方':r.book[id]?'已收录 '+rankLabel[r.book[id]]:'新配方')):a?(marked?(band?'推荐 · ':'追踪路线 · '):'')+c.role:((marked?(band?'推荐 · ':'已存配装 · '):'')+'分支 '+('AB'[i])+(g.res.known[p.id]&(1<<i)?' · 已通关':' · 未通关'));
    const partner=a?(band?Concert.gift(g,c):Arts.partnerOf(g,c)):null;
    const label=a?(g.rush?'搭配 '+Sim.items[c.partner].name:g.lv[partner]>=5?'搭配武器已满阶':(g.lv[partner]?'升级 ':'获得 ')+Sim.items[partner].name):f?pairTag(q)+'　·　'+rankLabel[R.tier(g,q)]:p.tip;
    return '<button class="card chooseArt '+(marked?'chosen':'')+'" data-card="'+i+'" style="--c:'+(f?c.color:heroes[guy].color)+'"><span class="rsKey"><b>'+top+'</b>'+(i<9?'<kbd>'+(i+1)+'</kbd>':'')+'</span>'+
      (f?pairIcon(q):artIcon(a?id:p.id))+'<div><h3>'+c.name+'</h3><p>'+c.desc+'</p>'+(band?forgeChoice(g,c):'')+(a?'<span class="rsNext">'+c.forks.map(x=>x.name).join('　/　')+'</span>':'')+'</div><small>'+label+'</small></button>';
  }).join('');
  const delay=f&&!g.rush&&!g.endless?'<button id="deferLink">下次升级再选</button>':'';
  show('levelup',title,role+heroes[guy].model+'　/　'+(f?'融合槽 '+(r.links.length+1)+' / 2':a?'专属技能':p.name),
    '<div class="rsPrompt"><span>'+hint+'</span>'+delay+'</div><div class="rsChoices">'+items+'</div>'+
    (f?'<div class="rsPrompt"><span>武器不可复用，暂停可重组 '+availableWire(r)+' 次。二阶后推荐组合共鸣蓄能翻倍。</span></div>':a?'':'<div class="rsPrompt"><span>共鸣技 · '+R.finales[p.id].name+'　'+R.finales[p.id].desc+'</span></div>'),false);
  box.classList.add('pathDraft',k,'amount'+n);box.classList.toggle('duoPick',!!band);
  all('[data-card]').forEach(b=>b.onclick=()=>pick(+b.dataset.card));
  click('deferLink',()=>{if(Arts.hold(g))resume()});
}

const wireDialog=newDialog('wireDialog','重组融合');
function pathPause(){
  const r=sim.res,p=R.paths[r.path],echo=R.paths[r.echo],f=p?.forks[r.fork],d=sim.duel;
  const header=d?'<div class="pauseBrief"><b>'+R.crowns[d.tier]+' · '+R.bosses[d.tier]+'　'+d.phase+' / '+d.shields+'</b><p>'+d.info+' 破盾后能量充满，可立刻释放终结技。</p></div>':'';
  const adjust=r.links.length&&!sim.relay?'<button id="wire" '+(r.wire?'':'disabled')+'>'+icon('swap')+'重组融合　·　剩余 '+availableWire(r)+' 次</button>':'';
  return header+'<div class="rsBrief">'+adjust+'<div>'+(p?artIcon(p.id):icon('star'))+'<div><b>'+(p?forkTitle(p.id,r.fork):sim.rush?'击破第一位首领，选择流派':'Lv.4 选择专属进化')+'</b><p>'+(p?p.desc+(f?' '+f.desc:''):sim.rush?'第 2 和 4 位首领掉落融合，第 3 位掉落进化。':'Lv.7 起两件 2 级武器即可融合，Lv.15 选择二阶进化。')+'</p></div></div>'+
    (p?'<div>'+artIcon(p.id,true)+'<div><b>共鸣技 · '+R.finales[p.id].name+'　'+r.sync+' / 6　已触发 '+r.finals+' 次</b><p>'+R.finales[p.id].desc+' '+linkBonus+' 推荐 '+pairTag(pairFor(p.id))+'。</p></div></div>':'')+
    r.links.map(q=>'<div>'+pairIcon(q)+'<div><b>'+q.name+'　'+rankLabel[R.tier(sim,q)]+'　·　'+pairTag(q)+(Finale.matches(sim,q)?'　共鸣 ×2':'')+'</b><p>'+q.desc+'</p></div></div>').join('')+
    (r.contract?'<div>'+icon('trophy')+'<div><b>无尽目标 · '+goalText(sim)+'</b><p>达标后下轮可保留 1 项变奏，已有 '+r.challenges+' 轮达标。双变奏击破首领后收录，试炼不保存。</p></div></div>':'')+
    [r.surge,r.carry].filter(k=>k>=0).map(k=>'<div>'+icon(R.surges[k].icon)+'<div><b>本轮变奏 · '+R.surges[k].name+'</b><p>'+R.surges[k].desc+'</p></div></div>').join('')+
    (echo&&!sim.relay?'<div>'+artIcon(echo.id,true)+'<div><b>回响 · '+echo.name+'</b><p>'+echoNotes[r.echo]+(!sim.band&&r.known[r.echo]===3?' 开大联手释放「'+R.together[echo.hero]+'」。':'')+'</p></div></div>':'')+
    '</div>';
}
function openWire(slot=0,choice=-1){
  const r=sim.res,a=r.links[slot];
  if(!a||!r.wire)return;
  const opts=Arts.rankPairs(sim,Arts.options(sim,-1,true)).filter(q=>!r.links.some(x=>x.id===q.id));
  const sel=opts.find(q=>q.id===choice)||opts.find(q=>q.a===a.b&&q.b===a.a)||opts[0];
  if(!sel)return;
  const left=r.links[1-slot],rest=left?[a.a,a.b,left.a,left.b].filter(k=>k!==sel.a&&k!==sel.b):[];
  const other=left?R.find(...rest):null;
  wireDialog.innerHTML='<div class="panelTitle"><div><small>REWIRE　/　剩余 '+availableWire(r)+' 次</small><h2>重组融合</h2></div><button id="wireX" aria-label="关闭">'+icon('close')+'</button></div>'+
    '<div class="rsTiers">'+r.links.map((q,i)=>'<button data-current="'+i+'" aria-pressed="'+(slot===i)+'" style="--c:'+q.color+'"><span>0'+(i+1)+'　'+q.name+'</span>'+pairTag(q)+'</button>').join('')+'</div>'+
    '<div class="rsDest">'+opts.map(q=>'<button data-rewire="'+q.id+'" aria-pressed="'+(sel.id===q.id)+'" style="--c:'+q.color+'">'+icon(q.b)+'<span>'+q.name+'<small>'+pairTag(q)+(Finale.matches(sim,q)?'　×2':'')+'</small></span></button>').join('')+'</div>'+
    '<div class="rsChange"><b>'+sel.name+'　·　'+rankLabel[R.tier(sim,sel)]+'</b><p>'+sel.desc+'</p>'+(other?'<p>另一组'+(other.id===left.id?'保留':'将变为')+'「'+other.name+'」　'+pairTag(other)+'</p>':'')+'</div>'+
    '<div class="actions">'+action('wireNo','取消')+action('wireYes',r.bookRank>=4?'免费重组':'消耗 1 次重组','swap',true)+'</div>';
  bind('current',i=>openWire(+i));
  bind('rewire',i=>openWire(slot,+i));
  click('wireNo',()=>wireDialog.close());click('wireX',()=>wireDialog.close());
  click('wireYes',()=>{
    if(!Arts.rewire(sim,sel.id,slot))return;
    wireDialog.close();audio.sfx('card');refreshBuild();
    // Keep the pause controls and their hit boxes intact when returning from the dialog.
    const area=box.querySelector('.rsPaused');
    if(area){area.innerHTML=pathPause();click('wire',()=>openWire())}
    toast('融合重组　'+sel.name);
  });
  if(!wireDialog.open){wireDialog.showModal();wireDialog.scrollTop=0}
}
function achievementsOf(r){
  const a=r.res,g=sim;
  if(!a||g.res.path<0)return '';
  const list=[];
  if(a.newFork)list.push('分支首胜');
  if(a.duet)list.push('解锁协同终结「'+R.together[g.hero]+'」');
  if(a.newEcho)list.push('解锁回响「'+R.paths[g.res.path].name+'」');
  if(a.links.length)list.push('新配方 '+a.links.map(i=>R.pairs[i].name).join('、'));
  if(a.chords.length)list.push('收录双变奏 '+a.chords.length+' 对　·　图鉴 '+db.vault.chords.length+' / 120');
  if(a.halo)list.push('获得星冠「'+haloNames[a.halo]+'」');
  const total=R.catalogue(db.vault);
  if(R.badges.some(k=>k<=total&&k>total-a.links.length))list.push('重组能力提升');
  return '<div class="rsReward">'+artIcon(g.res.path)+'<div><b>'+forkTitle(g.res.path,g.res.fork)+'</b><p>'+(list.join('　·　')||'专属技能触发 '+g.res.casts+' 次　/　融合图鉴 '+total+' 种')+'</p></div></div>';
}
function courtEnd(r,quit){
  const d=sim.duel,id=sim.res.path,k=d.tier,g=sim,win=g.state==='win',best=db.vault.times[3*id+k];
  const goals=['击破首领',d.par+' 秒内取胜','无复活且受伤 ≤ '+d.limit+' 次'];
  const line=goals.map((s,n)=>'<span class="'+(r.res.stars&(1<<n)?'earned':'')+'">★ '+s+'</span>').join('');
  show('end',win?'冠冕挑战成功':quit?'已离开王座':d.timeout?'挑战超时':'冠冕挑战结束',R.crowns[k]+'　/　'+R.bosses[k],
    stats([[g.t.toFixed(2)+'s','时间'],[d.taken+'/'+(d.nodes*d.shields),'踩亮光印'],[g.res.injuries,'受伤次数'],[r.res.earned?'+'+r.res.earned:'—','新增星数']])+
    '<div class="rsGoals">'+line+'</div><p>'+ (r.res.personal?'刷新纪录　':'最佳用时　')+timeMs(best)+'　·　'+g.base.model+'　★ '+R.stars(db.vault,g.hero)+' / 27</p>'+
    achievementsOf(r)+'<div class="prizeLine">'+costText(r.coins,r.metal)+'<span>熟练度 +'+r.xp+'</span></div>'+
    '<div class="actions">'+action('home','返回基地','home')+action('backCourt','选择流派','trophy')+action('again','再战一次','roll',!win||k===2)+(win&&k<2?action('nextCourt','挑战'+R.crowns[k+1],'go',true):'')+'</div>',false);
  box.classList.add('courtEnd');
  click('home',home);click('backCourt',()=>{home();pathState.id=id;pathState.tier=k;pathState.sides[id]=g.res.fork;pathHub(3,false,true)});
  click('again',()=>start('court'));click('nextCourt',()=>{pathState.tier=k+1;start('court')});
}

function surgePrompt(refresh=false){
  const y=refresh?box.scrollTop:0,g=sim,r=g.res,p=R.paths[r.path];
  const controls='<div class="rsSwitch"><span>'+(g.band?'出战 · '+g.base.model:'本轮分支')+'</span>'+p.forks.map((f,i)=>'<button data-branch="'+i+'" aria-pressed="'+(i===(r.switchFork?1-r.fork:r.fork))+'">'+(i===r.fork?'保留 ':'切换 ')+f.name+'</button>').join('')+'</div>';
  const passed=r.contract?.done;
  const retain=passed?'<div class="rsSwitch rsCarry"><span>达标 · 保留一项</span>'+[r.surge,r.carry].filter(j=>j>=0).map(j=>'<button data-keep="'+j+'" aria-pressed="'+(j===r.keep)+'" title="'+R.surges[j].desc+'">'+R.surges[j].name+'</button>').join('')+'</div><div class="rsBranchNote">'+R.surges[r.keep].desc+'</div>':'<div class="rsCarryHint">'+(r.contract?'上轮未达标，':'')+'完成本轮目标，下轮可保留一项变奏。</div>';
  const tag=token=>{
    const target=R.chords[r.chordTarget];
    if(target?.includes(token)&&!r.chords.includes(r.chordTarget)){
      if(!passed)return '追踪 · 先拿这项';
      if(R.chordId(r.keep,token)===r.chordTarget)return '追踪 · 目标组合';
      return '追踪变奏';
    }
    if(!passed)return '本轮生效';
    const id=R.chordId(r.keep,token);
    return db.vault.chords.includes(id)||r.chords.includes(id)?'已收录组合':g.trial?'双变奏试玩':'全新组合';
  };
  const items=g.choices.map((c,i)=>'<button class="card chooseArt" data-card="'+i+'" style="--c:'+R.colors[(c.token+3)%11]+'"><span class="rsKey"><b>'+tag(c.token)+'</b><kbd>'+(i+1)+'</kbd></span><i class="rsSymbol">'+icon(c.icon)+'</i><div><h3>'+c.name+'</h3><p>'+c.desc+'</p></div><small>持续到下次变奏</small></button>').join('');
  show('levelup','无尽变奏',g.base.model+'　/　第 '+g.round+' 轮',(g.band?tuneBar():'')+controls+'<div class="rsBranchNote">'+p.forks[r.switchFork?1-r.fork:r.fork].desc+'</div>'+(g.band?otherControls():'')+retain+'<div class="rsChoices">'+items+'</div>',false);
  box.classList.add('pathDraft','surge');box.scrollTop=y;
  if(g.band){hookOtherControls();click('tunePair',()=>openTune(()=>surgePrompt(true)))}
  bind('keep',x=>{if(passed&&[r.surge,r.carry].includes(+x)){r.keep=+x;surgePrompt(true);box.getAnimations().forEach(a=>a.finish())}});
  bind('branch',x=>{r.switchFork=+x!==r.fork;surgePrompt(true);box.getAnimations().forEach(a=>a.finish())});
  all('[data-card]').forEach(b=>b.onclick=()=>pick(+b.dataset.card));
}
function rsPathHistory(id){
  const v=db.vault;
  return v.best[id]?'<span class="rsBest">击破 '+v.best[id]+(v.deep[id]?' / 无尽 '+v.deep[id]+' 轮':'')+'</span>':'';
}

const buildDialog=newDialog('buildDialog','保存流派配装');
function managePreset(id){
  const v=db.vault,p=R.paths[id],h=db.hero,st=pathState,stored=v.builds[id];
  if(p.hero!==h)return;
  const now={wear:db.wear.slice(),signs:db.signs.slice(),side:st.sides[id],target:(v.focus[h]===id%3||v.focus[h]<0||pairFor(h*3+v.focus[h]).id!==v.targets[h])&&v.targets[h]>=0?v.targets[h]:pairFor(id).id,echo:v.echo[h]};
  const describe=(l,k)=>'<div class="presetInfo"><div><strong>'+l+'　/　'+sideName(id,k.side)+'</strong><div class="planGear">'+k.wear.map(j=>j<0?'<i class="emptySlot"></i>':lootImage(j)).join('')+'</div></div>'+
    '<p>装备　'+(k.wear.filter(j=>j>=0).map(j=>C.GEAR[j].name).join(' · ')||'未装备')+'</p>'+
    '<p>词条　'+(k.signs.map(j=>C.SIGILS[j].name).join(' · ')||'未携带')+'</p><p>追踪　'+(R.pairs[k.target]?.name||'默认')+'　/　回响　'+(R.paths[k.echo]?.name||'未装配')+'</p></div>';
  buildDialog.innerHTML='<div class="panelTitle"><div><small>'+heroes[h].model+'　/　'+p.role+'</small><h2>'+p.name+' · 配装</h2></div><button id="buildX" aria-label="关闭">'+icon('close')+'</button></div>'+
    '<p>'+p.tip+'</p>'+describe('当前',now)+(stored?describe('已存',stored):'')+
    '<p>每条流派可单独保存一套。应用时同步追踪配方，并选好试玩分支。正式作战仍需手选进化。</p>'+
    '<div class="actions">'+action('saveBuild',stored?'覆盖已存方案':'保存当前配装','save',!stored)+(stored?action('applyBuild','应用已存方案','check',true):'')+'</div>';
  click('buildX',()=>buildDialog.close());
  click('saveBuild',()=>{
    v.builds[id]=now;save();buildDialog.close();pathHub(0,true);toast('已保存 '+p.name+' 配装');
  });
  click('applyBuild',()=>{
    db.wear=stored.wear.slice();db.signs=stored.signs.slice();
    v.focus[h]=id%3;v.targets[h]=stored.target;v.echo[h]=stored.echo;
    st.sides[id]=stored.side;st.id=id;st.pair=stored.target;
    updated();buildDialog.close();pathHub(0,true);toast('已应用 '+p.name+' 配装');
  });
  buildDialog.showModal();buildDialog.scrollTop=0;
}

const finDialog=newDialog('finDialog','流派共鸣技');
function finalExplain(i){
  const f=R.finales[i],p=R.paths[i],q=pairFor(i);
  finDialog.innerHTML='<div class="panelTitle"><div><small>'+heroes[p.hero].model+'　/　'+p.name+'</small><h2>共鸣技 · '+f.name+'</h2></div><button id="finX" aria-label="关闭">'+icon('close')+'</button></div>'+
    '<div class="rsSplash">'+artIcon(i,true)+'<div><strong>'+f.desc+'</strong><p>'+p.tip+'</p></div></div>'+
    '<p>'+linkBonus+'</p><div class="rsSplash">'+pairIcon(q)+'<div><strong>'+pairNames(q)+'</strong><p>'+q.name+'　/　'+R.find(q.b,q.a).name+'</p></div></div>'+
    '<div class="actions">'+action('viewPair','查看配方','chain')+action('finDemo','满配试玩','play',true)+'</div>';
  click('finX',()=>finDialog.close());
  click('viewPair',()=>{finDialog.close();pathState.id=i;pathState.pair=q.id;pathHub(1)});
  click('finDemo',()=>{finDialog.close();pathState.id=i;pathState.pair=q.id;start('demo')});
  finDialog.showModal();finDialog.scrollTop=0;
}

const surgeNames=r=>r&&[r.surge,r.carry].filter(n=>n>=0).map(n=>R.surges[n].name).join(' × ')||'';
const chordDialog=newDialog('chordDialog','变奏图鉴');
function openChords(a=0,b=1){
  const active=R.surges[a],target=R.surges[b],v=db.vault,code=R.chordId(a,b);
  const pinned=v.chordTarget===code;
  const links=i=>v.chords.filter(k=>R.chords[k].includes(i)).length;
  const buttons=(left)=>R.surges.map(s=>{
    const entry=left?links(s.id)+' / 15':s.id===a?'已选':v.chords.includes(R.chordId(a,s.id))?'已收录':'待发现';
    return '<button data-chord-'+(left?'l':'r')+'="'+s.id+'" aria-pressed="'+(s.id===(left?a:b))+'" '+(!left&&a===s.id?'disabled':'')+'>'+icon(s.icon)+'<span>'+s.name+'<small class="'+((left&&links(s.id))||entry==='已收录'?'earned':'')+'">'+entry+'</small></span></button>';
  }).join('');
  chordDialog.innerHTML='<div class="panelTitle"><div><small>双变奏　'+v.chords.length+' / 120　·　累计达标 '+v.challenges+' 轮</small><h2>变奏图鉴</h2></div><button id="chordX" aria-label="关闭">'+icon('close')+'</button></div>'+
    '<div class="chordPick"><div><strong>'+icon(active.icon)+active.name+'</strong><p>'+active.desc+'</p></div><em>×</em><div><strong>'+icon(target.icon)+target.name+'</strong><p>'+target.desc+'</p></div></div>'+
    '<p class="chordHint">'+(v.chords.includes(code)?'★ 已收录':'待发现')+'　正式无尽完成目标后保留一项，再选一项。用组合击破首领，结算时收录。顺序不限。</p>'+
    '<div class="pickTools"><button id="pinChord" aria-pressed="'+pinned+'">'+icon(pinned?'check':'pin')+(pinned?'取消追踪':'追踪组合')+'</button><button id="tryChord">'+icon('play')+'满配试玩</button></div>'+
    '<p class="pinAdvice">'+(pinned?'已追踪。先拿一项并达标，下一轮保留它，另一项会优先出现。':'追踪后，两项将分轮优先出现。满配试玩不计入收集。')+'</p>'+
    '<div class="rsDest chordOptions">'+buttons(true)+'</div><h3>搭配另一项</h3><div class="rsDest chordOptions">'+buttons(false)+'</div>';
  click('chordX',()=>chordDialog.close());
  click('pinChord',()=>{v.chordTarget=pinned?-1:code;save();openChords(a,b)});
  click('tryChord',()=>{
    const st=pathState;st.chord=code;st.pair=(R.pairs[v.targets[db.hero]]||pairFor(st.id)).id;
    chordDialog.close();start('chord');
  });
  bind('chord-l',k=>openChords(+k,+k===b?a:b));
  bind('chord-r',k=>openChords(a,+k));
  if(!chordDialog.open){chordDialog.showModal();chordDialog.scrollTop=0}
}
