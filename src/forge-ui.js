// Shared hangar and combat UI. The party designer owns a draft until save.
css('regalia','url("'+REGALIA+'")');
const duoGear=id=>'<i class="armIcon" style="--gx:'+(id%4*100/3)+'%;--gy:'+((id>>2)*100/3)+'%;--tone:'+Armory.sets[id%8].color+'"></i>';
const duoPiece=id=>Armory.items[id].name;
const teamForm=m=>Forge.preview(m.team,m.team.map(h=>m.routes[h]));
const chartCount=k=>db.forge.pages.slice(9*k,9*k+9).filter(n=>n===3).length;
const kitName=kit=>kit.wear[1]-8===kit.wear[0]?Armory.sets[kit.wear[0]].name+'套装':'自由混搭';
const armLabel=id=>Armory.signs[id].name;
function teamLinks(v,kit){
  return '<div class="duoLinks"><button id="toChart">'+artIcon(v.front)+artIcon(v.back)+'<span><b>换人后　'+Forge.reverse(v).name+'</b><small>合击图谱　双向 '+chartCount(v.key)+' / 9</small></span>'+icon('shift')+'</button>'+
    '<button id="toGear">'+kit.wear.map(duoGear).join('')+'<span><b>'+kitName(kit)+'</b><small>'+kit.signs.map(armLabel).join('　·　')+'</small></span>'+icon('shift')+'</button></div>';
}
function octaveLobby(){
  const best=db.forge.octave[Relay.index(db.hero,db.band.mate)];
  return '<button id="octaveStart">'+icon('fury')+'<span><b>八式破阵　·　挑战 '+best+' / 8</b><small>首领生命 +78%。护阵未破时仅受 18% 伤害，生命最低 50%。主攻交替合击，每战自动推荐新配方。每胜得 1 星砂，搭档首通再得 16 和八芒光环。</small></span><strong>开始破阵 '+icon('go')+'</strong></button>';
}
function teamEntry(mode){
  const rush=mode==='rush',a=db.hero,b=db.band.mate,k=Relay.index(a,b),w=db.band.enabled,kit=db.forge.kits[k];
  const name=w?teamLabel([a,b]):heroes[a].model+' · 单人';
  const txt=w?kitName(kit)+'　·　'+(rush?'满配出战，每场补给可改流派':'逐级进化，过境可改流派'):'可选择后援，共享生命与武器';
  return '<button class="teamEntry" id="'+(rush?'rushTeam':'routeTeam')+'">'+(w?bondIcon(k):icon('swap'))+'<span><b>'+name+'</b><small>'+txt+'</small></span><strong>'+(w?'调整编队':'双人编队')+icon('shift')+'</strong></button>';
}
function giveTeam(m,apply){
  apply();m.origin?.back();toast('已保存编队　'+teamLabel(m.team));
}
function craftFooter(m,label,saveLabel='保存编队'){
  return '<div class="forgeFoot"><div>'+label+'</div><button id="forgeDone">'+icon('back')+'回编队</button><button id="forgeLabGo">'+icon('play')+'演武场</button><button class="rsGold" id="forgeSave">'+icon('check')+saveLabel+'</button></div>';
}
function footerEvents(m,redraw,apply){
  click('forgeDone',()=>redraw(0));click('forgeSave',()=>giveTeam(m,apply));
  click('forgeLabGo',()=>{m.labMode=0;m.returnTab=m.tab;start('lab')});
}
function formOptions(h,k){
  return R.guide(h).map(p=>p.forks.map((f,j)=>{
    const r=2*(p.id%3)+j;
    return '<option value="'+r+'" '+(k===r?'selected':'')+'>'+p.name+' · '+f.name+'</option>';
  }).join('')).join('');
}
function pairSelect(team,forms,scope){
  return '<div class="comboForms">'+team.map((h,i)=>'<label style="--tone:'+heroes[h].color+'">'+artIcon(h*3+(forms[i]>>1))+'<span>'+heroes[h].model+
    '<select aria-label="'+heroes[h].model+' 流派分支" data-'+scope+'="'+i+'">'+formOptions(h,forms[i])+'</select></span></label>').join('')+'</div>';
}
function technique(v,focus=false,stamp=0){
  const lit=stamp&v.dir;
  return '<section class="forgeLine'+(focus?' focus':'')+'" style="--tone:'+heroes[v.main].color+'"><div>'+artIcon(v.front)+artIcon(v.back)+'</div><div><small>'+heroes[v.main].model+' 主攻'+
    (stamp>=0?'　'+(lit?'◆ 已点亮':'◇ 待点亮'):'')+'</small><h3>'+v.name+'</h3><p>'+v.lead+'<br>附加　'+v.aid+'</p></div></section>';
}
function recipeRoom(m,body,redraw,apply){
  const v=teamForm(m),[a,b]=m.team,w=db.forge,forms=m.team.map(h=>m.routes[h]),q=Bonds.list[v.key];
  const pages=Array.from({length:9},(_,j)=>Forge.preview([a,b],[Math.floor(j/3)*2+forms[0]%2,(j%3)*2+forms[1]%2]));
  const block=(z,j)=>{
    const stamp=w.pages[z.code],sub=stamp===3?'双向点亮':stamp===z.dir?'待换人':stamp?'待主攻':'未收录';
    return '<button data-page="'+j+'" class="'+(stamp===3?'gold':stamp?'half':'')+'" aria-pressed="'+(z.code===v.code)+'"><span>'+artIcon(z.front)+artIcon(z.back)+'</span><b>'+z.name+'</b><small>'+
      (stamp&z.dir?'◆':'◇')+' '+(stamp&(3-z.dir)?'◆':'◇')+'　'+sub+'</small></button>';
  };
  const current=w.pages[v.code],total=Armory.count(w),dual=Armory.count(w,3),n=chartCount(v.key);
  body.innerHTML='<div class="forgeTop">'+bondIcon(v.key)+'<div><b>'+teamLabel(m.team)+'　·　'+q.name+'</b><small>基础合击　'+q.desc+'</small></div>'+
    '<button class="forgeBtn" id="nextRecipe">'+icon('roll')+'下一张未满</button></div>'+
    '<div class="chartLayout"><div><div class="chartTitle"><b>九式图谱</b><span>'+heroes[a].model+' 定行　/　'+heroes[b].model+' 定列</span><strong>'+n+' / 9 双向</strong></div>'+
    '<div class="recipeGrid">'+pages.map(block).join('')+'</div></div>'+
    '<div class="formulaDetail">'+pairSelect(m.team,forms,'page-form')+
    technique(v,true,current)+technique(Forge.reverse(v),false,current)+
    '<button id="endPicker" class="pageGuide">'+endMark(m.ends[v.key])+'<span><b>回旋终式 · '+Sky.finish(v.key,m.ends[v.key]).name+'</b><small>'+(m.kits[v.key].signs.includes(14)?26:16)+' 秒内换人再合击　·　'+Sky.finish(v.key,m.ends[v.key]).role+'</small></span><strong>终式改造 '+icon('shift')+'</strong></button></div></div>'+
    craftFooter(m,'已发现 <b>'+total+' / 252</b>　双向 <b>'+dual+'</b>　全满 <b>'+Armory.crowns(w)+' / 28</b>');
  const select=(z,flip=false)=>{
    m.routes[a]=2*(z.front%3)+forms[0]%2;m.routes[b]=2*(z.back%3)+forms[1]%2;
    if(flip)m.team=[b,a];redraw();
  };
  click('endPicker',()=>endingWorkshop(m,redraw));
  bind('page',n=>select(pages[+n]));
  all('[data-page-form]').forEach(x=>x.onchange=()=>{m.routes[m.team[+x.dataset.pageForm]]=+x.value;redraw()});
  click('nextRecipe',()=>{
    const idx=pages.findIndex(p=>p.code===v.code);
    const missing=pages.slice(idx+1).concat(pages.slice(0,idx+1)).find(p=>w.pages[p.code]!==3);
    if(missing){select(missing,w.pages[missing.code]===missing.dir);return}
    const code=w.pages.findIndex((bits,i)=>bits!==3&&Math.floor(i/9)!==v.key);
    if(code<0){toast('全部合击图谱已双向点亮');return}
    const [l,r]=Relay.pairs[Math.floor(code/9)];draftPair(m,w.pages[code]===1?[r,l]:[l,r]);
    m.routes[l]=Math.floor((code%9)/3)*2+m.routes[l]%2;m.routes[r]=code%3*2+m.routes[r]%2;
    m.pick=-1;redraw();
  });
  footerEvents(m,redraw,apply);
}
function gearRoom(m,body,redraw,apply){
  const v=teamForm(m),kit=m.kits[v.key],w=db.forge,gear=w.gear,tab=m.gearTab;
  const suit=kit.wear[0],linked=suit===kit.wear[1]-8,focus=Armory.items[m.pick]||Armory.items[kit.wear[0]];
  const id=focus.id,lv=gear[id],next=Armory.price(lv),equipped=kit.wear.includes(id),color=Armory.sets[id%8].color;
  const tag=n=>gear[n]?'Ⅰ Ⅱ Ⅲ'.split(' ')[gear[n]-1]:'未铸造';
  const panel=(s,n)=>'<button class="slotPick" data-arm-focus="'+n+'" aria-pressed="'+(id===n&&!tab)+'">'+duoGear(n)+'<span><small>'+s+'　'+tag(n)+'</small><b>'+duoPiece(n)+'</b></span></button>';
  const heading='<div class="forgeTop">'+bondIcon(v.key)+'<div><b>'+teamLabel(m.team)+'　·　专属配装</b><small>每对搭档各自保存流派和配装。铸造、升阶立即保存。</small></div>'+
   '<span class="oreValue">'+icon('gem')+'星砂 <b>'+w.ore+'</b></span></div>';
  const row='<div class="slotBar">'+panel('武装',suit)+panel('饰品',kit.wear[1])+kit.signs.map((k,i)=>'<button class="slotPick" data-socket="'+i+'" aria-pressed="'+(!!tab&&i===m.signSlot)+'"><i>'+icon(Armory.signs[k].icon)+'</i><span><small>词条 '+(i+1)+'</small><b>'+armLabel(k)+'</b></span></button>').join('')+'</div>';
  const suitLine='<div class="setNote"><b>'+kitName(kit)+'</b>　'+(linked?Armory.sets[suit].desc:'穿上同一套的武装和饰品可触发套装技。')+'</div>';
  const tabs='<div class="workTabs"><button data-work="0" aria-pressed="'+!tab+'">武装与饰品　'+gear.filter(Boolean).length+'/16</button><button data-work="1" aria-pressed="'+!!tab+'">双人词条　2/2</button><button id="gearMerge">装备融合</button><span>'+(tab?'先点词条位，再选下方词条':'最高 Ⅲ 阶，可免费试穿单件或整套')+'</span></div>';
  const n=Armory.sets[focus.suit];
  const detail='<div class="armCard" style="--tone:'+color+'"><div>'+duoGear(id)+'<div><small>'+n.name+'　/　'+(focus.slot?'饰品':'武装')+'　'+tag(id)+'</small><h3>'+focus.name+'</h3></div></div>'+
    '<p>'+Armory.description(id,lv)+'</p>'+(lv&&lv<3?'<p class="armNext">升阶　'+Armory.description(id,lv+1)+'</p>':'')+
    '<p><b>两件套</b>　'+n.desc+'</p><div class="armActs"><button id="testSet" title="在演武场试用整套装备">试穿整套</button><button id="wearDuo" '+(lv&&equipped?'disabled':'')+'>'+(lv?equipped?'已装备':'装备':'试穿演武')+'</button>'+
    '<button id="buyDuo" '+(!next||w.ore<next?'disabled':'')+'>'+(next?(lv?'升阶':'铸造')+' · '+next+' 星砂':'已满阶')+'</button></div></div>';
  const items='<div class="armLayout"><div class="armGrid">'+Armory.items.map(({id:i,name})=>'<button data-equip="'+i+'" class="'+(gear[i]?'':'absent')+'" aria-pressed="'+(i===id)+'">'+duoGear(i)+'<small>'+name+'</small><em>'+(kit.wear.includes(i)?'已穿':gear[i]?tag(i):icon('lock'))+'</em></button>').join('')+'</div>'+detail+'</div>';
  const chips='<div class="duoChips">'+Armory.signs.map(({id:i,name,icon:x,desc})=>'<button data-imprint="'+i+'" aria-pressed="'+kit.signs.includes(i)+'"><b>'+icon(x)+name+'<small>'+(kit.signs.includes(i)?'已装 '+(kit.signs.indexOf(i)+1):'')+'</small></b><span>'+desc+'</span></button>').join('')+'</div>';
  body.innerHTML=heading+row+suitLine+tabs+(tab?chips:items)+craftFooter(m,tab?'词条可自由替换 · 每对搭档独立保存':'通关战区、每过一境、连战或无尽每两位首领优先掉落新装备。','保存配装');
  click('gearMerge',()=>{m.skyTab=1;redraw(5)});
  bind('arm-focus',n=>{m.pick=+n;m.gearTab=0;redraw()});
  bind('work',n=>{m.gearTab=+n;redraw()});
  bind('socket',n=>{m.signSlot=+n;m.gearTab=1;redraw()});
  bind('equip',n=>{m.pick=+n;redraw()});
  bind('imprint',n=>{
    if(kit.signs.includes(+n))m.signSlot=kit.signs.indexOf(+n);
    else {kit.signs[m.signSlot]=+n;m.signSlot=1-m.signSlot}
    redraw();
  });
  click('buyDuo',()=>{
    if(!Armory.craft(w,id))return;
    save();audio.sfx('buy');redraw();toast(focus.name+'　'+(lv?'升阶完成':'已获得，可点击装备'));
  });
  click('testSet',()=>{m.loanSet=focus.suit;m.labMode=0;m.returnTab=4;start('lab')});
  click('wearDuo',()=>{
    if(!lv){m.loan=id;m.labMode=0;m.returnTab=4;start('lab');return}
    kit.wear[focus.slot]=id;redraw();audio.sfx('card');
  });
  footerEvents(m,redraw,apply);
}
function forgeChoice(g,card){
  const c=g.band,i=c.asking,x=Concert.pilot(g,i),y=Concert.pilot(g,1-i);
  const path=card.kind==='path'?card.token:x.path,other=y.path<0?c.team[1-i]*3+(c.routes[1-i]>>1):y.path;
  const form=Forge.recipe(path,other,card.kind==='fork'?card.token:-1,y.fork);
  const rev=Forge.reverse(form);
  const prefix=y.path<0?'按预设搭档':'合击进化';
  return '<div class="forgeChoice"><b>'+prefix+'　'+form.name+'</b><span>主攻　'+form.lead+'</span><span>后援　'+rev.aid+'</span></div>';
}
function forgeHistory(f){
  const p=f?.last;
  return p?'<p>进化合击 '+f.casts+'　·　回旋终式 '+f.answers+'　·　最后一式 '+p.name+'</p>':'';
}
function forgeBrief(){
  const c=sim.band,f=c.forge,v=Forge.plan(sim);
  const desc=v?'<p><strong>'+v.title+'　'+v.name+'</strong>　'+v.lead+'　×　'+v.aid+'</p><p>换人后　'+Forge.reverse(v).name+'　·　'+Armory.duration(c)+' 秒内换另一位主攻再合击，触发回旋终式 · '+Sky.finish(c.key,f.end).name+'。</p>':'<p>两人选定流派后合击进化，15、17 级强化分支。</p>';
  const items=f.active?'<p>双人配装　'+f.wear.map((n,i)=>duoPiece(n)+' '+' ⅠⅡⅢ'[f.levels[i]]).join('　')+'　·　'+f.signs.map(armLabel).join(' / ')+'　·　'+kitName(f)+'</p>':'';
  return desc+items+skyBrief(c)+(f.casts?'<p>进化合击 '+f.casts+' 次　·　回旋终式 '+f.answers+' 次　·　调整 '+f.changes+' 次</p>':'');
}
function forgeRewards(r){
  const n=r.forge;if(!n)return '';
  const text=['星砂 +'+n.ore,n.octave?'破阵 '+n.octave+'/8'+(n.firstEight?' · 解锁八芒光环':''):'',n.fresh?'新配方 +'+n.fresh:'',n.both?'双向点亮 +'+n.both:'',n.crown?'九式圆满':''].filter(Boolean);
  return skyRewards(r)+'<div class="forgeLoot"><b>'+icon('gem')+text.join('　·　')+'</b>'+n.drops.map(i=>'<span>'+duoGear(i)+duoPiece(i)+'</span>').join('')+'</div>';
}
function projected(){
  const c=sim.band,forms=Forge.forms(sim);
  if(sim.special==='surge'){
    if(sim.res.switchFork)forms[c.active]^=1;
    if(c.otherFlip)forms[1-c.active]^=1;
  }
  const idx=sim.octave?.last===sim.hero?1-c.active:c.active;
  return {forms,idx,style:c.pendingStyle>=0?c.pendingStyle:c.style,v:Forge.preview(c.team,forms,idx)};
}
function tuneBar(){
  if(!Forge.canTune(sim))return sim.band&&sim.route?'<div class="tuneWait">两人均完成二阶进化后，可在过境时重选流派。</div>':'';
  const {v,style}=projected();
  const x=sim.octave,h=x&&x.last===sim.hero?Concert.reserve(sim):sim.hero;
  return (x?'<div class="wardNext">'+icon('fury')+'　破阵 '+x.used.length+' / 8　·　'+heroes[h].model+' 主攻　·　'+(x.last===sim.hero?'换人后合击':'首领入场后合击')+'</div>':'')+'<div class="tuneBar">'+artIcon(v.front)+artIcon(v.back)+'<div><b>'+v.name+'</b><small>'+(x?'反向':'换人')+'　'+Forge.reverse(v).name+'　·　'+Bonds.styles[style].name+(sim.band.forge.end?' · '+Sky.finish(sim.band.key,sim.band.forge.end).name:'')+'</small></div>'+
    '<button class="forgeBtn" id="tunePair">'+icon('swap')+'改流派</button></div>';
}
const tuneDialog=newDialog('tuneDialog','调整双人流派');
function octaveOptions(forms){
  const c=sim.band,idx=c.team[c.active]===sim.octave.last?1-c.active:c.active;
  const cells=Array.from({length:9},(_,i)=>Forge.preview(c.team,[2*Math.floor(i/3),2*(i%3)],idx));
  const chosen=Forge.preview(c.team,forms,idx);
  return '<p class="octaveHint">'+heroes[c.team[idx]].model+' 主攻　·　'+(Forge.fresh(sim,chosen)?'划线配方已用过':'这招已破阵，换一张配方')+'</p><div class="octaveCells">'+cells.map((v,i)=>'<button data-new-cell="'+i+'" aria-pressed="'+(v.cell===chosen.cell)+'" '+(Forge.fresh(sim,v)?'':'disabled')+'>'+v.name+'</button>').join('')+'</div>';
}
function openTune(after){
  if(!Forge.canTune(sim)||tuneDialog.open)return;
  const c=sim.band,draft=projected(),forms=draft.forms;
  draft.end=c.forge.end;
  const unlocked=sim.forgeLab?7:c.forge.unlocked;
  const endControls=()=>unlocked||c.forge.canOde?'<div class="tuneEnds"><strong>'+(sim.forgeLab?'试用终式':'回旋终式')+'</strong>'+Sky.ends(c.key).map(e=>'<button data-tune-end="'+e.id+'" aria-pressed="'+(draft.end===e.id)+'" title="'+e.desc+'" style="--end:'+e.color+'" '+(Sky.validEnd(c.forge,e.id,sim.forgeLab)?'':'disabled')+'>'+endMark(e.id,c.key)+e.name+'</button>').join('')+'</div><p class="endDesc">'+Sky.finish(c.key,draft.end).desc+'</p>':'';
  const render=()=>{
    const v=Forge.preview(c.team,forms,draft.idx),progress=sim.forgeLab?db.forge.pages[v.code]:db.forge.pages[v.code]|c.forge.chart[v.cell];
    tuneDialog.innerHTML='<div class="panelTitle"><div><small>DUO　/　'+teamLabel(c.team)+'</small><h2>调整双人流派</h2></div><button id="cancelTune" aria-label="关闭">'+icon('close')+'</button></div>'+
      pairSelect(c.team,forms,'adjust')+'<div class="tuneLines">'+technique(v,true,progress)+technique(Forge.reverse(v),false,progress)+'</div>'+
      '<div class="tuneStyles">'+Bonds.styles.map(({name,icon:i},id)=>'<button data-style-id="'+id+'" aria-pressed="'+(draft.style===id)+'">'+bondIcon(i)+name+'</button>').join('')+'</div>'+
      '<p>'+Bonds.styles[draft.style].desc+'</p>'+endControls()+'<p>'+(sim.forgeLab?'保留试穿的装备，重新布置靶阵。':'本局生效，保留武器、武器融合和遗物。更换流派后重新积攒该流派的技能进度。')+'</p>'+
      (sim.octave?octaveOptions(forms):'')+'<div class="actions">'+action('randomTune','随机搭配','roll')+action('applyTune','确认调整','check',true)+'</div>';
    all('[data-adjust]').forEach(x=>x.onchange=()=>{forms[+x.dataset.adjust]=+x.value;render()});
    bind('style-id',n=>{draft.style=+n;render()});
    bind('tune-end',n=>{draft.end=+n;render()});
    if(sim.octave){
      el('applyTune').disabled=!Forge.fresh(sim,v);
      bind('new-cell',j=>{forms[0]=2*Math.floor(j/3)+forms[0]%2;forms[1]=2*(j%3)+forms[1]%2;render()});
    }
    click('cancelTune',()=>tuneDialog.close());
    click('randomTune',()=>{
      const free=Array.from({length:36},(_,n)=>[Math.floor(n/6),n%6]).filter(pair=>Forge.fresh(sim,Forge.preview(c.team,pair))&&pair.join()!==forms.join());
      const next=free[Math.floor(Math.random()*free.length)];if(next){forms[0]=next[0];forms[1]=next[1];render()}
    });
    click('applyTune',()=>{
      if(!Forge.tune(sim,forms,draft.style,draft.end))return;
      if(sim.forgeLab){
        planTeam.loanEnd=draft.end;
        if(planTeam.inspectEnd!=null)planTeam.inspectEnd=draft.end;
        keepLabDraft(forms,draft.style,sim.forgeLab.mode);
      }
      refreshBuild();audio.sfx('card');tuneDialog.close();after?.();
    });
  };
  render();tuneDialog.showModal();
}
function forgePower(j){
  const c=sim.band,f=c.forge,front=Concert.pilot(sim,c.active),back=Concert.pilot(sim,1-c.active);
  if(front.path<0||back.path<0)return '';
  const id=front.path*1024+back.path*16+4*(1+front.fork)+back.fork+1;
  if(!f.plan||+j.dataset.form!==id){
    const v=f.plan=Forge.plan(sim);
    j.dataset.form=id;j.title=v.name+'　'+v.lead+'　×　'+v.aid;
    delete j.dataset.odeStatus;
  }
  const v=f.plan,sec=Forge.remaining(sim),respond=Forge.answer(sim,v);
  j.classList.toggle('respond',respond);
  const ode=respond&&f.end===4?c.key:-1;
  if(+j.dataset.odeStatus!==ode){
    j.dataset.odeStatus=ode;
    j.setAttribute('aria-label',ode>=0?'专属终式 · '+Pledge.list[ode].name:'合击 · '+v.name);
    j.title=ode>=0?Pledge.list[ode].name+'　'+Pledge.list[ode].desc:v.name+'　'+v.lead+'　×　'+v.aid;
    j.querySelector('div').innerHTML=ode>=0?odeIcon(ode):'<span class="jointArts">'+artIcon(v.front)+artIcon(v.back)+'</span>';
  }
  if(c.race||sim.forgeLab)return '';
  if(sim.octave&&!sim.octave.open)return !sim.boss?'待首领入场　保留合击':sim.hero===sim.octave.last?(mobile?'点头像':'F')+' 换人破阵':(mobile?'点合击':'G 合击')+'　'+v.name+' 破阵';
  if(respond)return (mobile?'回旋':'G 回旋')+'　'+(f.end===4?Sky.finish(c.key,4).name:v.name)+'　'+sec.toFixed(1)+'s';
  if(c.link===100&&!c.auto)return (mobile?'点合击':'G 合击')+'　'+v.name;
  return sec>0&&c.ready<=sim.t&&c.link>=70?(mobile?'换人接终式':'F 换人接终式')+'　'+sec.toFixed(1)+'s':'';
}
function labRoster(){
  const m=planTeam,d=drillRoster(),k=Relay.index(...m.team),w=d.forge=Armory.book(db.forge);
  w.routes[k]=null; // The rehearsal uses unsaved form selectors.
  w.unlocks[k]=7;w.ends[k]=m.loanEnd>=0?m.loanEnd:m.ends[k];
  w.kits[k]=Armory.load(m.kits[k],w.gear);
  if(m.loanSet>=0){
    w.kits[k].wear=[m.loanSet,8+m.loanSet];
    for(const id of w.kits[k].wear)w.gear[id]||=1;
  }else if(m.loan>=0){
    w.gear[m.loan]=1;w.kits[k].wear[m.loan>>3]=m.loan;
  }
  d.band.presets=m.styles.slice();
  const b=d.sky=Sky.book(db.sky),end=w.ends[k];
  if(m.loanDesign>=0){
    const t=Sky.design(m.loanDesign);w.kits[k].wear=[t.a,t.b+8];
    for(const id of w.kits[k].wear)w.gear[id]||=1;
  }
  b.xp[k]=48;b.branches[k]=m.loanVow??m.branches[k];b.dedicated[k]=+(end===4);
  if(end===4)w.ends[k]=0;
  b.bound[k]=+(m.loanDesign>=0||!!m.bound[k]);b.plans[Sky.code(w.kits[k].wear)]=1;
  return d;
}
const labModes=['密集阵','首领靶','环形阵'];
function labHud(){
  const c=sim.band,f=c.forge,x=sim.forgeLab,v=f.plan||Forge.plan(sim),n=sim.damageLog;
  const value=key=>n[key]?.total||0;
  const dmg=value('forge')+value('joint')+value('reply'),extra=value('regalia')+value('temper')+value('vow');
  txt('labPattern',labModes[x.mode]+'　↻');
  const answer=Forge.answer(sim,v);
  const label=$('#forgeLab b'),stats=$('#forgeLab small');
  const now=sim.base.model+'　'+v.name+'　'+(x.demo?'演示 '+(x.demo.tick/60).toFixed(1)+'/9s':x.score?'合计 '+x.score.total.toLocaleString('en-US'):answer?'可接回旋':'合击 '+c.combo+' 次');
  if(label.textContent!==now)label.textContent=now;
  const info=(x.showVow&&f.vows?(x.sampled?'试触发 ':'')+vowName(c.key,f.vow)+' ×'+f.vows+'　':'')+'合击 '+dmg.toLocaleString('en-US')+'　追击 '+value('coda').toLocaleString('en-US')+'　装备 '+extra.toLocaleString('en-US')+(planTeam.loanSet>=0?'　试穿 '+kitName(f)+' × '+f.procs[2]:planTeam.loan>=0?'　试穿 '+duoPiece(planTeam.loan):'');
  if(stats.textContent!==info)stats.textContent=info;
  txt('wave','演武场');txt('hint',f.end?'回旋终式 · '+Sky.finish(c.key,f.end).name+(x.demo?'　操作接管':mobile?'　合击 → 换人 → 合击':'　G → F → G'):x.demo?'操作即可接管':x.score?'演示完成 · 继续操作可接管':mobile?'点合击 → 点头像 → 再合击':'G 合击 → F 换人 → G 回旋终式');
}
function labBack(){
  const n=planTeam.returnTab||3;
  const preview=planTeam.inspectEnd;planTeam.inspectEnd=null;
  planTeam.loanVow=null;planTeam.loanDesign=-1;planTeam.loan=planTeam.loanSet=planTeam.loanEnd=-1;home();teamRoom(null,n,null,true);
  if(preview!=null)endingWorkshop(planTeam,()=>teamRoom(null,n,null,true),preview);
}
function resetTargets(mode){
  if(!sim?.forgeLab||!Forge.targets(sim,mode))return;
  planTeam.labMode=mode;
  resetLabVisuals();
}
function resetLabVisuals(){
  sim.band.forge.impact=-20;el('odeBadge').hidden=el('jointCall').hidden=true;el('cut').classList.remove('on');slow=0;resetKeys();
  fx=new CombatFX(el('fx'));fx.reduce=db.reduce;fx.quality=db.reduce?.38:scale<1?.62:1;size();
}
function labPause(){
  show('pause','合击演武场',teamLabel(sim.band.team)+'　/　不计战绩',
    '<p>合击约 3 秒充满。点「九式对比」看相同条件下的连招伤害，点「演示连招」观看并随时接管。换靶或改流派会重置统计。'+(sim.forgeLab.showVow?'试招会模拟一次未触发的进化羁绊，正式战斗需要满足原羁绊条件。':'')+'</p>'+forgeBrief()+
    '<div class="actions">'+action('exitLab','返回编队','home')+action('resetLab','重置靶阵','roll')+action('resume','继续练习','play',true)+'</div>');
  click('exitLab',labBack);click('resetLab',()=>{resetTargets(sim.forgeLab.mode);resume()});click('resume',resume);
}
click('labBack',labBack);
click('labPattern',()=>{if(!paused&&sim?.forgeLab)resetTargets((sim.forgeLab.mode+1)%3)});
click('labTune',()=>{
  if(!sim?.forgeLab||paused)return;
  paused=true;cancelAnimationFrame(raf);resetKeys();audio.mode('pause');
  tuneDialog.onclose=()=>{tuneDialog.onclose=null;resume()};
  openTune();
});

function keepLabDraft(forms,style,mode){
  const c=sim.band;
  c.team.forEach((h,i)=>planTeam.routes[h]=forms[i]);planTeam.styles[c.key]=style;
  resetTargets(mode);
}
const compareDialog=newDialog('compareDialog','演武场九式与终式对比');
function freshComparison(mode,end){
  const d=labRoster(),g=new Sim(d.hero,0,()=>{},{...C.loadout(d),random:Relay.random(10)});
  Concert.start(g,Concert.config(d));Forge.lab(g,mode);
  // The five options are free loans in the lab. Only naturally triggered
  // passives count towards scores, including the selected gear's crown echo.
  g.band.forge.end=end;
  return g;
}
function labCompare(){
  if(!sim?.forgeLab||paused||compareDialog.open)return;
  paused=true;cancelAnimationFrame(raf);resetKeys();audio.mode('pause');
  const c=sim.band,i=c.active,style=c.style,cache=new Map();
  let mode=sim.forgeLab.mode,forms=Forge.forms(sim),end=c.forge.end,compareEnds=false;
  const format=n=>n.toLocaleString('en-US');
  const branch=h=>heroes[h].model+' '+(forms[c.team.indexOf(h)]%2?'B':'A');
  const stats=(row)=>'<div class="labNums">'+[[row.damage-row.reply,'基础与进化'],[row.reply,'回旋终式'],[row.follow,'换人追击'],[row.gear,'装备与羁绊']].map(([n,label])=>'<div><small>'+label+'</small><b>'+format(n)+'</b></div>').join('')+'</div>';
  const sample=(pair,id)=>{
    const key=[mode,...pair,id].join('.');
    if(!cache.has(key)){
      const g=freshComparison(mode,id);
      const result=Forge.measure(g,mode,pair,style,i);
      cache.set(key,{...result,end:id,echo:g.band.forge.echoes||0});
    }
    return cache.get(key);
  };
  const remember=row=>{forms=row.forms.slice();end=row.end};
  const apply=()=>{
    planTeam.loanEnd=end;
    if(planTeam.inspectEnd!=null)planTeam.inspectEnd=end;
    c.team.forEach((h,j)=>planTeam.routes[h]=forms[j]);
    planTeam.labMode=mode;
  };
  const showTable=()=>{
    const list=(compareEnds?Sky.ends(c.key).map(e=>sample(forms,e.id)):Array.from({length:9},(_,j)=>
      sample([Math.floor(j/3)*2+forms[0]%2,(j%3)*2+forms[1]%2],end)))
      .sort((a,b)=>b.total-a.total||a.v.code-b.v.code||a.end-b.end);
    const peak=list[0].total||1,selected=sample(forms,end),v=selected.v,rev=Forge.reverse(v),final=Sky.finish(c.key,end);
    const team=branch(c.team[i])+'　→　'+branch(c.team[1-i])+'　·　'+Bonds.styles[style].name;
    const pattern=()=>'<div class="cmpGrid">'+list.map((row,j)=>'<button data-lab-row="'+j+'" aria-pressed="'+(row===selected)+'" style="--part:'+(row.total/peak*100)+'%"><small>'+two(j+1)+'</small>'+artIcon(row.v.front)+artIcon(row.v.back)+'<span><b>'+row.v.name+'</b><em>'+Forge.reverse(row.v).name+'</em></span><strong>'+format(row.total)+'</strong></button>').join('')+'</div>'+
       '<section><h3>'+v.name+'　→　'+rev.name+'</h3><p>'+v.lead+'　×　'+v.aid+'</p><p>'+rev.lead+'　×　'+rev.aid+'</p>'+stats(selected)+'</section>';
    const five=()=>{
      const rows=list.map((row,j)=>{
        const e=Sky.finish(c.key,row.end);
        return '<button data-bench-end="'+row.end+'" aria-pressed="'+(row===selected)+'" style="--tone:'+e.color+';--part:'+(row.total/peak*100)+'%"><small>'+two(j+1)+'</small>'+endMark(e.id,c.key)+
          '<b>'+e.name+'<em>'+e.role+(row.echo?' · 回响':'')+'</em></b><span>'+format(row.reply)+'</span><strong>'+format(row.total)+'</strong></button>';
      }).join('');
      return '<div class="benchEnds"><div><span>终式　/　按总伤害排列</span><span>终式伤害</span><span>连招总伤害</span></div>'+rows+'</div>'+
        '<section class="benchDetail"><h3 style="color:'+final.color+'">'+final.name+'　·　'+final.role+'</h3><p>'+final.desc+(selected.echo?' 王座回响额外触发融合技，计入装备与羁绊。':'')+'</p>'+stats(selected)+'</section>';
    };
    compareDialog.innerHTML='<div class="panelTitle"><div><small>LAB　/　'+team+'　·　'+(compareEnds?v.name:final.name)+'</small><h2>'+(compareEnds?'五招对比':'九式对比')+'</h2></div><button id="compareType">'+icon('swap')+(compareEnds?'九式对比':'五招对比')+'</button><button id="exitCompare" aria-label="关闭">'+icon('close')+'</button></div>'+
     '<div class="dpsTabs">'+labModes.map((m,n)=>'<button data-dummy="'+n+'" aria-pressed="'+(n===mode)+'">'+m+'</button>').join('')+'</div>'+
     '<p>'+(compareEnds?'固定 '+v.name+' → '+rev.name+'，只换终式。':'固定终式和配装，原地合击 → 1 秒换人 → 第 3.33 秒回旋。')+'统计 9 秒伤害，护盾、控制和治疗另有价值。</p>'+
     (compareEnds?five():pattern())+
     '<div class="actions">'+action('bestForm','选第一名','trophy')+action('watchForm','演示连招','play')+action('useForm','带回演武场','check',true)+'</div>';
    click('exitCompare',()=>compareDialog.close());
    click('compareType',()=>{compareEnds=!compareEnds;showTable();compareDialog.scrollTop=0});
    bind('dummy',n=>{mode=+n;showTable()});
    bind('lab-row',n=>{remember(list[+n]);showTable()});
    bind('bench-end',n=>{end=+n;showTable()});
    click('bestForm',()=>{remember(list[0]);showTable()});
    click('watchForm',()=>{
      const g=freshComparison(mode,end);
      if(!Forge.routine(g,mode,forms,style,i))return;
      apply();g.emit=event;sim=g;
      setConcertControls();refreshBuild();resetLabVisuals();compareDialog.close();
    });
    click('useForm',()=>{
       if(Forge.tune(sim,forms,style,end)){apply();keepLabDraft(forms,style,mode)}
       compareDialog.close();
    });
  };
  compareDialog.onclose=()=>{compareDialog.onclose=null;resume()};
  showTable();compareDialog.showModal();compareDialog.scrollTop=0;
}
click('labCompare',labCompare);

const endDialog=newDialog('endDialog','回旋终式改造');
function endMark(id,key=planTeam?Relay.index(...planTeam.team):sim?.band?.key){
  if(id===4)return odeIcon(key);
  const single=[
    '<path d="M0 -24 21 12 -21 12Z M0 -24V0L21 12 M0 0 -21 12"/><circle cy="-24" r="3"/><circle cx="21" cy="12" r="3"/><circle cx="-21" cy="12" r="3"/>',
    [-1,0,1].map(i=>'<path transform="rotate(33) translate('+i*12+' '+Math.abs(i)*6+')" d="M0 -27 4 -12 0 1 -4 -12Z M0 1V19" />').join(''),
    Array.from({length:6},(_,i)=>'<path transform="rotate('+60*i+')" d="M0 0V-25 M-6 -20 0 -14 6 -20 M-9 -10 0 -5 9 -10"/>').join(''),
    Array.from({length:6},(_,i)=>'<path transform="rotate('+60*i+')" d="M0 -4 Q-9 -14 0 -25 Q9 -14 0 -4Z M7 -12 11 -19"/>').join('')
  ][id];
  return '<svg class="endMark" style="color:'+Armory.ends[id].color+'" viewBox="-34 -34 68 68" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle r="31" stroke-opacity=".26" stroke-dasharray="14 3"/><circle r="26" stroke-opacity=".17"/>'+single+'<path d="M0 -8 2 -2 8 0 2 2 0 8 -2 2 -8 0 -2 -2Z" fill="white" stroke-width=".5"/></svg>';
}
function endingWorkshop(m,redraw,selection){
  const k=Relay.index(...m.team),w=db.forge,span=m.kits[k].signs.includes(14)?26:16;
  let id=selection??m.ends[k];
  function paint(){
    const mask=w.unlocks[k],tier=Armory.endTier(w,k),active=Sky.finish(k,id);
    const got=n=>n===4?db.sky.xp[k]>=6:!n||Armory.validEnd(mask,n)===n;
    const can=id!==4&&tier.progress>=tier.need&&w.ore>=tier.cost;
    const target=tier.n===3?'通用改造已解锁':('下一项需要 '+tier.need+' 格双向　·　'+tier.cost+' 星砂');
    const label=got(id)?(id===m.ends[k]?'当前终式':'装入编队'):id===4?'默契 '+db.sky.xp[k]+' / 6':tier.progress<tier.need?'还差 '+(tier.need-tier.progress)+' 格双向':w.ore<tier.cost?'还差 '+(tier.cost-w.ore)+' 星砂':'解锁 · '+tier.cost+' 星砂';
    const names=m.team.map(i=>heroes[i].model).join(' × ');
    endDialog.innerHTML='<div class="panelTitle"><div><small>'+names+'　/　'+tier.n+' 项改造</small><h2>回旋终式改造</h2></div><button id="endClose" aria-label="关闭">'+icon('close')+'</button></div>'+
      '<div class="endTrack"><div><b>双向图谱　'+tier.progress+' / 9</b><span>'+target+'</span></div><b class="oreValue">'+icon('gem')+'星砂 '+w.ore+'</b></div>'+
      '<div class="endGrid">'+Sky.ends(k).map(e=>'<button data-end="'+e.id+'" aria-pressed="'+(e.id===id)+'" style="--end:'+e.color+'">'+
      endMark(e.id)+'<strong>'+e.name+'</strong><span>'+e.role+'</span><small>'+(e.id===m.ends[k]?'已选':got(e.id)?'可用':'可试招')+'</small></button>').join('')+'</div>'+
      '<section style="--end:'+active.color+'"><b>'+active.name+'</b><p>'+active.desc+'</p></section>'+
      '<p>进化合击后 '+span+' 秒内换人再合击。第 5 招为这对搭档独有，6 默契解锁。通用改造需双向点亮 1、4、9 格，任选顺序。改造立即扣星砂，换招免费。</p>'+
      '<div class="actions">'+action('endTry','免费试招','play')+action('endSelect',label,got(id)?'check':'gem',true)+'</div>';
    bind('end',n=>{id=+n;paint()});click('endClose',()=>endDialog.close());
    el('endSelect').disabled=got(id)?id===m.ends[k]:!can;
    click('endSelect',()=>{
      if(!got(id)){
        if(!Armory.unlockEnd(w,k,id))return;
        save();audio.sfx('buy');paint();return;
      }
      m.ends[k]=id;endDialog.close();redraw();
    });
    click('endTry',()=>{
      endDialog.close();m.loanEnd=id;m.labMode=[0,1,0,2,0][id];m.returnTab=m.tab;
      m.inspectEnd=id;start('lab');
    });
  }
  paint();endDialog.showModal();endDialog.scrollTop=0;
}
