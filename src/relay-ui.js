// The lobby uses a draft team. Previewing another pair never equips or
// selects either pilot in the campaign save.
let relayTicket,relayPlan,relayTab=0;
const relayDate=day=>new Date(day*86400000).toISOString().slice(5,10).replace('-',' / ');
const relayLabel=code=>heroes[Relay.hero(code)].model+' · '+sideName(Relay.id(code),code%2);
const relayStars=v=>v.stars.reduce((sum,k)=>sum+R.countBits(k),0);
const relayRates=['击破首领','至少 3 次完美且不漏防','48 秒内取胜'];
const relayGoals=flags=>'<div class="rsGoals">'+relayRates.map((label,k)=>'<span class="'+(flags&(1<<k)?'earned':'')+'">★ '+label+'</span>').join('')+'</div>';
const relayTips='读条变金时换人，打断蓄力、清弹并反击。满槽后'+(mobile?'点合击图标':'按 G 合击')+'。';
function relayDefault(h){
  const k=db.vault.focus[h],p=h*3+(k>=0?k:[1,0,2,0,1,1,1,1][h]);
  return p*2+(db.vault.builds[p]?.side??[1,0,0,0,1,1,1,1][h]);
}
function openRelay(tab=0,keep=false){
  const prior=modal==='relay',pos=prior&&keep?box.scrollTop:0;
  const v=db.vault.relay,day=Relay.clockDay();
  if(!relayPlan){
    const h=db.hero,j=R.paths[db.vault.echo[h]]?.hero??(h===5?4:5);
    relayPlan=Relay.ticket(0,relayDefault(h),relayDefault(j),db.stage,0);
  }
  relayTab=tab;
  const daily=tab===0,t=daily?Relay.ticket(day):relayPlan;
  const tabs=['今日挑战','自由组队','搭档图鉴'];
  const bar=tabs.map((s,k)=>'<button class="tab '+(tab===k?'selected':'')+'" data-rtab="'+k+'" aria-pressed="'+(tab===k)+'">'+icon(['star','swap','book'][k])+s+'</button>').join('');
  const top='<div class="expTop"><div class="heading"><small>TWIN RELAY　/　90 S</small><h2>双星接力</h2></div><div class="expTabs">'+bar+'</div>'+
    '<div class="rsCount">接力星数 <b>'+relayStars(v)+'</b> / 84</div><button id="close" aria-label="关闭">'+icon('close')+'</button></div>';
  modal='relay';overlay.hidden=false;box.className='hangar pathways relayRoom '+['daily','custom','album'][tab];
  box.innerHTML=top+'<div id="rsBody"></div>';
  click('close',dismiss);bind('rtab',k=>openRelay(+k));
  if(!prior)reanimate(box,[{opacity:0,transform:'translateY(.77rem)'},{opacity:1,transform:'none'}],{duration:160});
  if(tab===2){
    const first=v.stars.filter(mask=>mask&1).length;
    const rows=Relay.pairs.map(([a,b],i)=>'<button data-team="'+i+'">'+portrait(a)+portrait(b)+'<span><strong>'+heroes[a].model+' × '+heroes[b].model+'</strong><em>'+stars(v.stars[i])+(v.best[i]?'　'+v.best[i]+' 分':'　去挑战')+'</em></span>'+icon('shift')+'</button>').join('');
    el('rsBody').innerHTML='<div class="rsCaption"><b>收集搭档　'+first+' / 28</b><span>累计接力胜利 '+v.wins+' 场　·　每日首胜 '+v.days+' 天</span></div>'+
      '<div class="relayAlbum">'+rows+'</div>'+relayGoals(0)+
      '<div class="rsFoot"><span>同一对搭档的星数可分次获得，首发顺序不限。选中任一组即可自由配置。</span></div>';
    bind('team',k=>{
      const [a,b]=Relay.pairs[k];relayPlan=Relay.ticket(0,relayDefault(a),relayDefault(b),relayPlan.zone,relayPlan.rule);
      openRelay(1);
    });
  }else{
    const best=v.daily.find(a=>a.day===t.day),score=daily?best?.best:v.best[t.key];
    const scene=C.ZONES[t.zone],hazard=Relay.stages[t.rule];
    const cards=t.team.map((code,k)=>{
      const h=Relay.hero(code),p=R.paths[Relay.id(code)],f=p.forks[code%2],model=heroes[h].model;
      const list=heroes.map((a,j)=>'<option value="'+j+'" '+(h===j?'selected':'')+'>'+a.model+'</option>').join('');
      const paths=R.guide(h).map(q=>'<optgroup label="'+q.name+'">'+q.forks.map((s,l)=>'<option value="'+(2*q.id+l)+'" '+(code===2*q.id+l?'selected':'')+'>'+q.name+' · '+s.name+'</option>').join('')+'</optgroup>').join('');
      const art='<div class="relayFace"><img src="'+ART[h]+'" alt="" style="--x:'+faces[h][0]*100+'%;--y:'+faces[h][1]*100+'%"><div><small>'+(k?'02  /  后援':'01  /  首发')+'</small><strong>'+model+'</strong></div></div>';
      const controls='<div class="relaySelect"><select data-member="'+k+'" aria-label="选择'+(k?'后援':'首发')+'">'+list+'</select><select data-route-code="'+k+'" aria-label="选择'+model+'分支">'+paths+'</select></div>';
      return '<article class="relayPilot" style="--c:'+heroes[h].color+'">'+art+(daily?'':controls)+
       '<div class="relayKit">'+artIcon(p.id)+'<div><small>'+p.role+'　·　'+pairFor(p.id).name+'</small><h3>'+p.name+'<em>'+f.name+'</em></h3><p>'+p.desc+f.desc+'</p></div></div></article>';
    }).join('');
    const setting=(values,key,i,label)=>'<select id="'+key+'" aria-label="'+label+'">'+values.map(v=>'<option value="'+(v.i??v.id)+'" '+(i===(v.i??v.id)?'selected':'')+'>'+v.name+'</option>').join('')+'</select>';
    const fields='<div class="relayOptions">'+setting(C.ZONES,'relayZone',t.zone,'战区')+setting(Relay.stages,'relayRule',t.rule,'战场规则')+'</div>';
    const guidance=daily?(best?'今日已首胜，继续挑战可以刷新本机最佳。':'今日首胜额外获得 180 晶核和 18 份材料。'):'换到另一位已上阵战姬将交换首发顺序。';
    el('rsBody').innerHTML='<div class="rsCaption"><b>'+(daily?relayDate(day)+'　每日固定搭档':'任选两位战姬')+'　<span>统一满配 · 无需解锁</span></b><span>'+(daily?'今日':'搭档')+'最佳　<strong>'+(score?score+' 分':'待挑战')+'</strong></span></div>'+
     '<div class="relayTeam">'+cards+'<button id="flipTeam" title="交换首发" aria-label="交换首发" '+(daily?'hidden':'')+'>'+icon('swap')+'</button></div>'+
     '<div class="relaySetting"><div class="rsTarget" style="--c:'+scene.color+'"><div>'+illustration(t.zone)+'</div><small>'+scene.name+'　/　90 秒</small><b>'+scene.boss+'</b></div>'+
       '<div><div class="relayTrait"><b>'+icon(hazard.icon)+hazard.name+'</b>'+(daily?'':fields)+'</div><p>'+hazard.desc+'</p><strong>'+(mobile?'点后援头像':'按 F')+'　'+relayTips+'</strong></div></div>'+
       teamJump(t)+relayGoals(v.stars[t.key])+
       '<div class="rsFoot"><span>'+guidance+'</span><button id="relayStart" class="rsGold">'+icon('go')+(daily?'挑战今日':'接力出击')+'</button></div>';
    click('carryTeam',()=>teamRoom(t.team.map(Relay.hero),0,t.team.map(code=>code%6)));
    const set=(x,y,z=t.zone,rule=t.rule)=>{const plan=Relay.ticket(0,x,y,z,rule);if(plan){relayPlan=plan;openRelay(1,true)}};
    if(!daily){
      const [a,b]=t.team;
      click('flipTeam',()=>set(b,a));
      all('[data-member]').forEach(button=>button.onchange=()=>{
        const k=+button.dataset.member,h=+button.value,n=relayDefault(h);
        if(Relay.hero(t.team[1-k])===h)set(b,a);
        else if(k)set(a,n);else set(n,b);
      });
      all('[data-route-code]').forEach(button=>button.onchange=()=>+button.dataset.routeCode?set(a,+button.value):set(+button.value,b));
      el('relayZone').onchange=e=>set(a,b,+e.target.value);
      el('relayRule').onchange=e=>set(a,b,t.zone,+e.target.value);
    }
    click('relayStart',()=>{
      if(daily&&day!==Relay.clockDay()){openRelay();toast('每日搭档已更新');return}
      relayTicket=t;start('relay');
    });
  }
  box.scrollTop=pos;
}
click('relayBtn',()=>openRelay());
function relayStandby(){
  const h=Concert.reserve(sim);
  el('tag').style.setProperty('--partner',heroes[h].color);
  el('tag').setAttribute('aria-label','换人 · '+heroes[h].model);
  const holder=$('#tag>div'),[x,y]=faces[h];
  holder.style.backgroundImage='var(--pilotArt'+h+')';
  holder.style.backgroundSize='490%';
  holder.style.backgroundPosition=((x*4.9-.5)/3.9*100)+'% '+((y*2.7587-.5)/1.7587*100)+'%';
  $('#tag>span').innerHTML=heroes[h].model+'<kbd>F</kbd>';
}
function relayTransfer(e){
  [hero,ally]=[ally,hero];
  hero.root.visible=true;hero.root.scale.setScalar(1);ally.root.visible=false;
  const guest=Concert.reserve(sim);
  refreshPilot(true,guest);relayStandby();
  if(sim.relay)refreshBuild();else refreshArtHUD();
  if(e.perfect&&!db.reduce)slow=Math.max(.192,slow);
}
function relayHUD(){
  const d=sim.relay,p=sim.p,t=sim.t,cd=Math.max(0,d.ready-t),alert=Relay.counterNow(sim),wait=Math.max(0,d.next-t);
  const sharp=alert&&cd<=.00001,flash=t-d.flash<1.37,late=t-d.missAt<1.15;
  const stage=Relay.stages[d.rule];
  el('mission').style.setProperty('--zone','#b3fbff');
  txt('place',stage.name+'　剩余 '+clock(Math.ceil(Math.max(0,d.time-t))));
  txt('goal','完美 '+d.perfect+'　漏防 '+d.missed);
  txt('climate',t<d.until?'反击增伤 '+(d.until-t).toFixed(1)+'s':'速胜目标 48s');
  txt('shield',sim.shield?'护盾 +'+sim.shield:'');
  el('autoNote').hidden=true;el('mission').classList.toggle('done',t<d.until);
  el('climate').classList.toggle('alarm',t>=d.time-12);
  const b=el('tag'),bar=el('relayBar');
  b.classList.toggle('ready',!cd);b.classList.toggle('sharp',sharp);
  b.querySelector('b').textContent=cd?cd.toFixed(1):'';
  b.style.setProperty('--a',(1-fit(cd/5.6,0,1))*360+'deg');
  bar.className=sharp?'sharp':d.warn||late?'warning':flash&&d.sharp?'perfect':'';
  const press=mobile?'点头像':'按 F';
  const title=sharp?press+'  完美换人':alert?'冷却中 · 冲刺躲避':d.warn?'首领蓄力　等金色':late?'漏防　准备下一击':flash?(d.sharp?'完美接力 × '+d.chain:'接力出场'):'下次蓄力攻击';
  const time=flash?sim.base.model:wait.toFixed(1)+'s';
  const strong=bar.querySelector('strong'),aside=bar.querySelector('span');
  if(strong.textContent!==title)strong.textContent=title;
  if(aside.textContent!==time)aside.textContent=time;
  bar.style.setProperty('--window',Relay.windowSec(d)/6.5*100+'%');
  bar.querySelector('em').style.transform='scaleX('+fit(wait/6.5,0,1)+')';
}


function relayPause(){
  const c=sim.relay;
  const strong=Relay.stages[c.rule];
  return '<div class="pauseBrief"><b>'+c.team.map(relayLabel).join('　×　')+'</b><p>'+relayTips+' '+strong.name+' · '+strong.desc+'</p>'+
    (c.picks.length?'<p>强化　'+c.picks.map(id=>Relay.boosts[id].name).join('　·　')+'</p>':'')+'</div>';
}
function relayPrompt(){
  const c=sim.relay;
  const items=sim.choices.map((f,k)=>'<button class="card chooseArt" data-card="'+k+'" style="--c:'+['#74edff','#ffe177','#ffa4dc'][k]+'"><span class="rsKey"><b>双人共享</b><kbd>'+(k+1)+'</kbd></span><i class="rsSymbol">'+icon(f.icon)+'</i><div><h3>'+f.name+'</h3><p>'+f.desc+'</p></div><small>持续至本场结束</small></button>').join('');
  show('levelup','接力强化','第 '+(c.picks.length+1)+' / 2 次　·　'+c.team.map(k=>heroes[Relay.hero(k)].model).join(' × '),
    '<div class="rsPrompt"><span>完美反击 '+c.perfect+' 次　·　漏防 '+c.missed+' 次　·　剩余 '+Math.ceil(c.time-sim.t)+' 秒</span></div><div class="rsChoices">'+items+'</div>',false);
  box.classList.add('pathDraft','relayDraft');
  all('[data-card]').forEach(b=>b.onclick=()=>pick(+b.dataset.card));
}
function relayEnd(r,quit){
  const c=sim.relay,win=sim.state==='win',score=Relay.score(sim);
  const earned=r.coins?'<div class="prizeLine">'+costText(r.coins,r.metal)+'<span>'+(r.dayFirst?'今日首胜　':'')+'接力星数 +'+r.earned+'</span></div>':'';
  const title=win?('接力胜利　'+r.pts+' 分'):quit?'已撤退':c.timeout?'接力超时':'接力结束';
  const msg=win?'用时奖励 '+score.pace+'　·　反击 '+score.skill+'　·　剩余生命 '+score.life:relayTips;
  show('end',title,(c.day?'今日挑战':'自由组队')+'　/　'+C.ZONES[c.zone].boss,
    '<div class="relayResult">'+c.team.map(code=>'<div>'+portrait(Relay.hero(code))+'<b>'+relayLabel(code)+'</b></div>').join('<i>×</i>')+'</div>'+
    stats([[sim.t.toFixed(2)+'s','用时'],[c.perfect+' / '+(c.perfect+c.missed),'打断蓄力'],[c.swaps,'换人次数'],[c.hits,'受伤次数']])+
    relayGoals(r.flags)+'<p>'+msg+'</p><p>'+(r.newBest?'刷新纪录　':'')+'搭档最佳 '+(r.best||'—')+(c.day?'　·　今日最佳 '+(db.vault.relay.daily.find(k=>k.day===c.day)?.best||'—'):'')+'　·　接力星数 '+relayStars(db.vault.relay)+' / 84</p>'+
    concertResult() +earned+'<div class="actions">'+action('home','返回基地','home')+action('relayBack','更换搭档','swap')+action('again','再战一次','roll',true)+'</div>',false);
  box.classList.add('courtEnd','relayEnd');
  click('home',home);click('relayBack',()=>{
    home();relayPlan=Relay.ticket(0,...c.team,c.zone,c.rule);openRelay(1);
  });
  click('again',()=>{
    if(c.day&&c.day!==Relay.clockDay()){home();openRelay();toast('每日搭档已更新');return}
    start('relay');
  });
}
