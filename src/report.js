// A native dialog keeps its parent panel intact, so closing a report or trying
// equipment cannot pay out a second time or advance a paused simulation.
function newDialog(id,title){
  const view=document.createElement('dialog');
  view.id=id;view.className='detailDialog';
  view.setAttribute('aria-label',title);document.body.append(view);
  view.addEventListener('keydown',e=>e.stopPropagation());
  view.addEventListener('click',e=>{
    if(e.target!==view)return;
    const r=view.getBoundingClientRect();
    if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)view.close();
  });
  return view;
}
const damageDialog=newDialog('damageDialog','伤害统计');
const lootDialog=newDialog('lootDialog','战利品对比');
function damageButton(){
  const b=document.createElement('button');
  b.id='damageBtn';b.innerHTML=icon('power')+'伤害统计';
  b.onclick=()=>damagePage(C.summary(sim),sim.hero,Math.floor(sim.t-(sim.trial||sim.rush?sim.endlessStart:0)));
  const title=box.querySelector('.panelTitle');
  title.insertBefore(b,el('close')||null);
}
// Only a hangar record can open a new draft. A pause or result panel is read-only.
function replayTools(data){
  const d=data.band,w=data.forge;
  if(!d)return '';
  const editable=!sim&&modal==='logs';
  const steps=(w?.history||[]).map((s,i)=>{
    if(!s)return '';
    const v=Forge.recipe(s.front,s.back,s.a,s.b);
    if(!v||v.key!==d.key)return '';
    const label='第 '+(i+1)+' 战，'+C.ZONES[i].boss+'，'+v.name;
    return '<button '+(editable?'data-reprise="'+i+'"':'disabled')+' aria-label="'+label+'">'+artIcon(v.front)+artIcon(v.back)+'<span><small>'+two(i+1)+'　'+C.ZONES[i].boss+'</small><b>'+v.name+'</b><small>'+heroes[v.main].model+' 主攻　·　'+Bonds.styles[s.style].name+(s.end?' · '+Sky.finish(d.key,s.end).name:'')+'</small></span>'+(editable?icon('shift'):'')+'</button>';
  }).join('');
  const ready=editable&&d.forms.every(k=>k>=0);
  if(!ready&&!steps)return '';
  return '<div class="reprise"><div><b>'+(steps?'八式破阵 · 招式回顾':'双人配装')+'</b>'+(ready?'<button data-reprise="-1">'+icon('swap')+' 用结算流派编队</button>':'')+'</div>'+
     (steps?'<div class="strikeGrid">'+steps+'</div>':'')+(editable?'<p>'+(steps?'点击任一式，用当时的主攻、流派和战术编队。':'')+'可用的双人装备和词条一并带回，保存前可以调整。</p>':'')+'</div>';
}
function restoreTeam(data,index){
  if(sim||modal!=='logs')return;
  const t=data.band,f=data.forge,x=f?.history?.[index];
  let team=t.team,forms=t.forms,style=t.style;
  if(x){
    const v=Forge.recipe(x.front,x.back,x.a,x.b);
    if(!v||v.key!==t.key)return;
    team=[v.main,v.mate];forms=[2*(v.front%3)+v.a,2*(v.back%3)+v.b];style=x.style;
  }
  if(!forms.every(k=>k>=0))return;
  damageDialog.close();teamRoom(team,3,forms);
  planTeam.fromArchive=true;
  if(style>=0)planTeam.styles[t.key]=style;
  if(f?.wear.length){
    planTeam.kits[t.key]=Armory.load(f,db.forge.gear);
    const next=x?.end??f.end;
    planTeam.ends[t.key]=next===4&&db.sky.xp[t.key]>=6?4:Armory.validEnd(db.forge.unlocks[t.key],next);
    if(data.sky){
      if(db.sky.xp[t.key]>=18)planTeam.branches[t.key]=data.sky.vow;
      planTeam.bound[t.key]=+(data.sky.alloy>=0&&db.sky.plans[data.sky.alloy]);
    }
  }
  teamRoom(null,3,null,true);
}
function damagePage(data,h,t){
  if(!data)return;
  const records=Object.entries(data.damage);
  const extra={
    ult:{name:heroes[h].ult,icon:ults[h],color:heroes[h].color},
    support:{name:'战姬支援',icon:'cube',color:'#ffac72'},
    extra:{name:'装备与词条',icon:'gear',color:'#69f6bd'},
    field:{name:'战区与拾取',icon:'pin',color:'#ffdb65'}
  };
  const res=data.res;
  extra.finale={name:data.relay?'双人共鸣技':R.finales[res?.path]?.name||'共鸣技',icon:'star',color:'#fff177'};
  extra.counter={name:'接力反击',icon:'swap',color:'#ffe472'};
  extra.duet={name:'协同终结',icon:'star',color:'#ffdd82'};
  extra.surge={name:'无尽变奏',icon:'eclipse',color:'#d3a7ff'};
  extra.path={name:R.paths[res?.path]?.name||'专属进化',icon:heroes[h].weapon,color:heroes[h].color};
  extra.echo={name:'回响 · '+(R.paths[res?.echo]?.name||'战姬'),icon:'radio',color:'#ffb5ef'};
  for(const q of R.pairs)extra['mix'+q.id]={name:q.name,icon:q.b,color:q.color};
  const total=key=>records.reduce((n,[,s])=>n+s[key],0);
  const fmt=n=>Math.round(n).toLocaleString('en-US');
  const gear=data.gear.map(id=>C.GEAR[id].name);
  const load=[['装备',gear],['初始词条',data.signs.map(id=>C.SIGILS[id].name)],['遗物',data.relics.map(id=>C.EVENTS[id].name)],['契约',data.contracts.map(id=>C.CONTRACTS[id].name)]];
  if(res?.path>=0)load.unshift(['专属进化',[forkTitle(res.path,res.fork),'出招 '+res.sig+' 次','共鸣 '+res.finals+' 次','受伤 '+res.injuries+' 次']],['当前融合',res.links.map(i=>R.pairs[i].name)]);
  if(data.relay){
    const t=data.relay;
    extra.path.name='双人专属技';extra.ult.name='双人终结技';extra.duet.name='后援合击';extra.echo.name='后援回响';
    load.splice(0,2,['双星接力',t.team.map(n=>heroes[Relay.hero(n)].model+' · '+sideName(Relay.id(n),n%2))],
      ['战斗记录',['换人 '+t.swaps,'完美 '+t.perfect,'漏防 '+t.missed,'受伤 '+t.hits]],
      ['接力强化',t.picks.map(i=>Relay.boosts[i].name)]);
  }
  if(data.band){
    const t=data.band,b=Bonds.list[t.key];
    if(!data.relay)extra.counter={name:'破防反击',icon:'swap',color:'#ffde6a'};
    extra.forge={name:'流派合击',icon:'chain',color:'#98eaff'};
    extra.reply={name:'回旋终式',icon:'star',color:'#ffe98b'};
    extra.temper={name:'融合武装',icon:'gear',color:'#ffc37a'};
    extra.vow={name:'进化羁绊',icon:'radio',color:'#faafff'};
    extra.spire={name:'天塔词条与遗物',icon:'star',color:'#8bfbff'};
    extra.regalia={name:'双人装备与词条',icon:'gear',color:'#90f2ce'};
    extra.coda={name:'换人追击',icon:'swap',color:'#9facff'};
    extra.joint={name:b.name+' · 合击',icon:'chain',color:'#ffc758'};
    extra.bond={name:b.bond+' · 羁绊',icon:'radio',color:'#97ffc7'};
    extra.path.name='双人专属技';extra.ult.name='双人终结技';extra.duet.name='后援支援';extra.finale.name='双人共鸣技';extra.echo.name='回响借招';
    if(!data.relay&&res?.path>=0)load.shift();
    load.unshift(['双星协奏',[teamLabel(t.team),b.name+' '+t.combo+' 次',b.bond+' '+t.passives+' 次']],
      ...(t.guards||t.missed?[['首领反击',['打断 '+t.guards+' 次','漏防 '+t.missed+' 次']]]:[]),
      ...(t.bounties?[['双人悬赏',['完成 '+t.bounties+' 次',...(t.bonus>=0?['追加战术 · '+Bonds.styles[t.bonus].name]:[])]]]:[]),
      ['切换记录',['换人 '+t.swaps,'完美 '+t.perfect,'最高连切 '+t.streak,'追击 '+(t.codas[0]+t.codas[1]),'支援 '+t.calls,...(t.style>=0?[Bonds.styles[t.style].name]:[])]],
      ...t.team.map((h,i)=>[heroes[h].model,[roleText(h,t.forms[i]),(t.times[i]/10).toFixed(1)+' 秒','大招 '+t.ults[i],'合击 '+t.byHero[i],'追击 '+t.codas[i],'专属 '+t.signatures[i],'共鸣 '+t.finals[i]]]));
  }
  if(data.band&&data.forge){
    const f=data.forge,n=f.last,p=n?Forge.recipe(n.front,n.back,n.a,n.b):null;
    if(f.octave)load.unshift(['八式破阵',[f.octave.length+' / 8',...f.octave.map(cell=>'配方 '+(cell+1))]]);
    if(p)load.unshift(['流派合击',['最后一式 '+p.name,'进化 '+f.casts+' 次','回旋终式 · '+Sky.finish(data.band.key,f.end).name+' '+f.answers+' 次','配方 '+f.chart.filter(Boolean).length+' / 9','调整 '+f.changes+' 次',...data.band.team.map((h,i)=>heroes[h].model+' 主攻 '+f.hits[i]+' 次')]]);
    if(f.wear.length)load.push(['双人专属',[...f.wear.map((id,i)=>duoPiece(id)+' '+f.levels[i]+' 阶 × '+f.procs[i]),kitName(f)+(f.procs[2]?' × '+f.procs[2]:''),...f.signs.map(armLabel)]]);
  }
  if(data.band&&data.sky)load.unshift(...skyLoadout(data));
  if(res?.duets&&!data.relay&&!data.band)load.unshift(['协同终结',[R.together[R.paths[res.echo]?.hero]||'回响',res.duets+' 次']]);
  if(res?.surges?.length)load.unshift(['无尽变奏',res.surges.map(i=>R.surges[i].name)],['无尽目标',['完成 '+res.challenges+' 轮','双变奏破敌 '+res.chords.length+' 对']]);
  if(res?.duel>=0)load.unshift(['冠冕挑战',[R.crowns[res.duel],R.bosses[res.duel],'光印 '+res.tokens]]);
  const keys=[['total','全部伤害'],['boss','首领伤害'],['kills','击破数量']];
  damageDialog.innerHTML='<div class="panelTitle"><div><small>'+heroes[h].model+'　/　Lv.'+data.level+'　/　'+clock(t)+'</small><h2>伤害统计</h2></div>'+
    '<button id="exitReport" aria-label="关闭统计">'+icon('close')+'</button></div>'+
    stats([[fmt(total('total')),'有效伤害'],[fmt(total('total')/Math.max(1,t)),'平均每秒'],[(100*total('crits')/Math.max(1,total('hits'))).toFixed(1)+'%','命中暴击率'],[data.ultimates,'终结技次数']])+
    '<div class="dpsTabs">'+keys.map(([id,name])=>'<button data-chart="'+id+'">'+name+'</button>').join('')+'</div>'+
    '<div id="dpsGraph"></div>'+replayTools(data)+'<div class="reportGear">'+load.filter(([,xs])=>xs.length).map(([title,xs])=>'<div><b>'+title+'</b><span>'+xs.join('　·　')+'</span></div>').join('')+'</div>'+
    '<p>只统计敌人实际损失的生命。遗物和套装独立触发的攻击计入装备与词条，属性增益计入受益技能。</p>';
  function graph(key){
    all('[data-chart]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chart===key)));
    const sum=total(key);
    const list=records.filter(([,s])=>s[key]>0).sort((a,b)=>b[1][key]-a[1][key]);
    const peak=list[0]?.[1][key]||1;
    el('dpsGraph').innerHTML=list.map(([id,s])=>{
      const w=extra[id]||Sim.items[id],pct=100*s[key]/sum;
      return '<div class="dpsRow" style="--bar:'+w.color+'"><b>'+icon(w.icon)+w.name+'</b>'+
        '<div class="bar"><i style="width:'+100*s[key]/peak+'%"></i></div><strong>'+fmt(s[key])+'</strong><span>'+(pct<.1?'&lt;0.1':pct.toFixed(1))+'%</span></div>';
    }).join('')||'<p>'+(key==='boss'?'本局尚未对首领造成伤害。':'尚无战斗数据。')+'</p>';
    el('dpsGraph').scrollTop=0;
  }
  bind('chart',graph);graph('total');
  bind('reprise',n=>restoreTeam(data,+n));
  el('exitReport').onclick=()=>damageDialog.close();
  damageDialog.showModal();damageDialog.scrollTop=0;
}
