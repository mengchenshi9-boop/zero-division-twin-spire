// The classroom is a separate, non-paying match. Never write its gear to db.
const coachDialog=newDialog('coachDialog','三星演示与配装');
function coachGuide(id,tier){
  const s=Coach.plan(id,tier),p=R.paths[id],f=p.forks[s.side],e=R.paths[s.echo],q=R.pairs[s.pair];
  const available=db.vault.paths[s.echo],donor=heroes[e.hero].model;
  const gear=s.wear.map(i=>{
    const g=db.gear[i];
    const match=g&&g.rank===3&&g.lv===8&&g.mod===s.mod;
    return '<div class="coachGear">'+lootImage(i)+'<div><b>'+C.GEAR[i].name+'</b><span class="'+(match?'ready':'')+'">'+(g?C.tierName(g.rank)+' +'+g.lv+' · '+C.CARTRIDGES[g.mod][0]:'尚未获得')+'</span></div></div>';
  }).join('');
  const other=s.signs.map(k=>C.SIGILS[k]).map(x=>'<span class="'+(x.need<=C.totalStars(db)?'ready':'')+'">'+x.name+' · '+(db.signs.includes(x.id)?'已装':x.need<=C.totalStars(db)?'可用':x.need+' 星')+'</span>').join('');
  const maxed=C.TALENTS.filter(t=>db.meta[t.id]===t.max).length;
  coachDialog.innerHTML='<div class="panelTitle"><div><small>'+R.crowns[tier]+'　/　'+R.bosses[tier]+'　·　'+heroes[s.hero].model+'</small><h2>三星演示</h2></div><button id="coachX" aria-label="关闭">'+icon('close')+'</button></div>'+
    '<div class="trainingHero">'+artIcon(id)+'<div><b>'+p.name+' · '+('AB'[s.side])+' '+f.name+'</b><p>'+f.desc+'</p></div></div>'+
    '<p class="trainingTip">先冲向最近的光印。破盾后立即开大，'+(s.style===2?'逆时针绕行，冲刺穿过首领留下刃影。':s.style===1?'沿首领外圈侧移，预留一次冲刺穿过交叉光枪。':'沿较大的圆弧绕行，看到光枪交叉再冲刺。')+'</p>'+
    '<div class="trainRows"><div><b>融合</b>'+pairIcon(q)+'<span>'+q.name+'　'+pairTag(q)+'</span></div>'+
    '<div><b>回响</b>'+artIcon(e.id,true)+'<span>'+donor+' · '+e.name+'</span><em class="'+(available===3?'ready':'')+'">'+(available===3?'可协同':available?'再通另一分支':'未解锁')+'</em></div></div>'+
    '<div class="trainHead"><b>演示配装</b><span>霜晶壁垒 · 传说 +8 · 杀意</span></div><div class="trainGrid">'+gear+'</div>'+
    '<div class="trainSigns">'+other+'</div>'+
    '<p>你的核心已满级 '+maxed+'/'+C.TALENTS.length+' 项，战姬熟练度 '+C.mastery(db.xp[s.hero])+'/10，初始词条位 '+C.maxSigns(db)+'/3。</p>'+
    '<p class="trainingTip">临时借用满级配置，随时可以接手。演示和练习都不改配装、不记战绩、不发奖励。</p>'+
    '<div class="actions">'+action('coachGo','直接练习','star')+action('coachWatch','观看演示','play',true)+'</div>';
  click('coachX',()=>coachDialog.close());
  const launch=mode=>{coachDialog.close();start(mode)};
  click('coachGo',()=>launch('practice'));click('coachWatch',()=>launch('watch'));
  coachDialog.showModal();coachDialog.scrollTop=0;
}
function takePractice(){
  if(!sim?.coach?.auto||paused||ended||sim.state!=='play')return;
  const track=sim.coach;
  track.auto=false;track.manual=sim.t;track.rate=1;
  el('takeOver').hidden=true;el('lessonRate').hidden=true;
  practiceHUD();notice('练习中','已接手　·　不计战绩',1.4);
}
click('takeOver',takePractice);
click('lessonRate',()=>{
  const track=sim?.coach;
  if(!track?.auto||paused||ended)return;
  track.rate=track.rate===2?.5:track.rate===.5?1:2;
  practiceHUD();
});
function practiceHUD(){
  const t=sim.coach,c=sim.duel,bar=el('coaching');
  const name=t.auto?'三星演示':'接手练习';
  const cue=c.locked?'冲向最近的光印':sim.p.ult>0?'终结技 · 移动输出':sim.p.dash>.01?'冲刺穿过火线':sim.p.energy>=100?'破盾 · 开大':'绕开交叉光枪';
  txt('lessonName',t.auto?name:'练习中');
  txt('lessonCue',t.auto?cue:'不计战绩');
  el('lessonRate').hidden=!t.auto;
  txt('lessonRate',(t.rate||1)+'×');
  bar.classList.toggle('manual',!t.auto);
}
function practiceEnd(quit){
  const g=sim,d=g.duel,t=g.coach,s=t.spec,win=g.state==='win'&&!quit;
  const flags=win?1+(g.t<=d.par?2:0)+(g.res.injuries<=d.limit&&!g.revived?4:0):0;
  const scores=['击破首领',d.par+' 秒内取胜','未复活且受伤 ≤ '+d.limit+' 次'];
  const result=scores.map((v,k)=>'<span class="'+(flags&(1<<k)?'earned':'')+'">★ '+v+'</span>').join('');
  const review=quit?'随时可以从头练习。':!win?'踩印可以缩短冲刺冷却。破盾时能量充满，贴近首领释放终结技。':!(flags&4)?'破盾后尽量保持移动。需要避开交叉光枪时，向斜前方冲刺。':!(flags&2)?'先冲向最近的光印，破盾后尽快开大，减少低伤害阶段。':'全部达标。回到冠冕挑战，带上自己的装备正式夺星。';
  show('end',t.auto?(quit?'已结束演示':'演示结束'):(win?'练习胜利':'练习结束'),R.crowns[s.tier]+'　/　'+forkTitle(s.id,s.side),
    stats([[g.t.toFixed(2)+'s','时间'],[d.taken+'/'+(d.nodes*d.shields),'踩亮光印'],[g.res.injuries,'受伤次数'],[R.countBits(flags)+' / 3','模拟星数']])+
    '<div class="rsGoals">'+result+'</div><p>'+review+'</p><p>'+(t.manual>0?'在 '+t.manual.toFixed(1)+' 秒接手。':'')+'借用配装，本场不计战绩和奖励。</p>'+
    '<div class="actions">'+action('backLesson','返回挑战','back')+action('repeatWatch','再看一次','play')+action('retryLesson','亲自练习','roll',true)+'</div>',false);
  box.classList.add('courtEnd','lessonEnd');
  click('backLesson',()=>{home();pathState.id=s.id;pathState.tier=s.tier;pathHub(3,false,true)});
  click('repeatWatch',()=>start('watch'));click('retryLesson',()=>start('practice'));
}
