const climb=(()=>{
  const F=TowerFlight;
  let active=null,tape=null,guestFilm=null,reader=null,rate=1;
  const screen=document.createElement('div');screen.id='flightStrip';screen.hidden=true;battle.append(screen);
  function start(ticket){
    if(guestFilm)return;
    tape=null;reader=null;active=null;
    sync.rankHint='';
    if(!sync.user?.sharing){
      sync.trail=null;return;
    }
    if(!ticket.checkpoint){
      const roster=copySave(db);
      roster.record=[];roster.sky.camp=null;
      active={id:onlineId(),picks:[],first:{seed:sim.tower.seed,scale:sim.tower.scale,roster}};
    }else if(sync.trail&&(sim.tower.won||sync.trail.first)){
      active=sync.trail;
    }else sync.rankHint='这份营地没有完整参榜记录。可正常续爬，下次从首层开始冲榜。';
    sync.trail=active;
  }
  function enter(g){
    if(!active)return Spire.enter(g);
    const cp=Spire.checkpoint(g);
    if(!cp||cp.pick)return false;
    const settings=F.cabin(cp,active.picks);
    const next=F.load(cp);
    next.emit=event;sim=next;
    if(!Spire.enter(next)){sim=g;return false}
    tape=F.recorder(settings);
    return true;
  }
  function step(input){
    if(reader){
      try{
        const p=reader.read(sim);
        input.x=p.x;input.y=p.y;
        sim.step(1/60,p);
        if(!(reader.frame%6))el('flightTime').textContent=clock(reader.frame/60)+' / '+clock(reader.ticks/60);
        if(reader.done()&&sim.state==='play'){sim.state='lose';guestFilm.drift=true}
      }catch{sim.state='lose';guestFilm.drift=true}
      return;
    }
    if(tape)tape.input(sim,input);
    sim.step(1/60,input);
  }
  function arrive(){
    if(guestFilm){finishDemo(false);return true}
    if(tape&&active&&['camp','win'].includes(sim.state)){
      const level=sim.tower.won+Number(sim.tower.hidden);
      const row={level,id:active.id,packet:tape.finish()};
      if(level===1)row.first=active.first;
      sync.offer(row);
      tape=null;active={id:active.id,picks:[]};
      sync.trail=active;
    }
    return false;
  }
  function showFilm(info,mode){
    guestFilm={info,mode};reader=mode==='watch'?F.driver(info.replay.packet):null;
    rate=1;skyTicket={checkpoint:info.replay.cp};
    launchFlight();
  }
  function demo(){
    if(!guestFilm)return false;
    const {info,mode}=guestFilm;
    const watch=mode==='watch';
    active=null;tape=null;
    const cp=info.replay.cp;
    sim=F.load(cp);sim.emit=event;
    battle.classList.toggle('spectating',watch);battle.classList.add('flightMode');
    screen.hidden=false;
    screen.innerHTML='<span><b>'+(watch?'观战 · ':'借装 · ')+escapeNet(info.nick)+'</b><small id="flightTime">'+(watch?'00:00 / '+clock(reader.ticks/60):'本局不计战绩')+'</small></span>'+
      (watch?'<button id="flightSpeed">1×</button><button id="flightTake">接手</button>':'')+'<button id="flightStop">退出</button>';
    click('flightStop',()=>finishDemo(true));
    click('flightSpeed',()=>{rate=rate===1?2:rate===2?4:1;txt('flightSpeed',rate+'×')});
    click('flightTake',()=>{
      reader=null;rate=1;guestFilm.mode='take';
      el('flightTake').remove();el('flightSpeed').remove();battle.classList.remove('spectating');
      screen.querySelector('b').textContent='已接手 · '+info.nick;
      el('flightTime').textContent='本局不计战绩';resetKeys();
    });
    Spire.enter(sim);size();refreshBuild();setConcertControls();resume();return true;
  }
  function backToKit(){
    const info=guestFilm.info;
    home();ladder.paint(info);
  }
  function retry(mode){
    const info=guestFilm.info;
    home();showFilm(info,mode);
  }
  function finishDemo(quit){
    if(!guestFilm||ended)return;
    ended=paused=true;cancelAnimationFrame(raf);resetKeys();audio.mode('menu');
    const {info,mode}=guestFilm,t=sim.tower;
    const win=!quit&&['camp','win'].includes(sim.state),watch=mode==='watch';
    const elapsed=Math.max(0,Math.round((sim.t-t.start)*60)),target=info.kit.ticks;
    const match=win&&elapsed===target&&info.points===t.points;
    const text=quit?'练习已结束':watch?(match?'回放完成':'回放存在差异'):win?'借装挑战成功':'再试一次';
    const tip=watch?(match?'服务器已核验这场战斗。你也可以用相同装备试试。':'当前浏览器未能完整重演。可借用同一套装备亲自挑战。'):
      (win&&mode==='play'?'与上榜时间相比，'+(elapsed===target?'用时相同。':(elapsed<target?'快了 ':'慢了 ')+(Math.abs(elapsed-target)/60).toFixed(2)+' 秒。'):'')+
      (mode==='take'?'从回放中途接手。':'')+'不修改任何存档，不计入排行榜。';
    screen.hidden=true;
    show('flightEnd',text,'TWIN SPIRE　/　'+escapeNet(info.nick)+'　·　'+(t.room.f===31?'天外王座':t.room.f+' F'),
      stats([[(elapsed/60).toFixed(2)+'s','本次用时'],[(target/60).toFixed(2)+'s','上榜用时'],[sim.kills-info.replay.cp.kills,'本层击破']])+
      '<p>'+tip+'</p><div class="actions">'+action('filmBack','返回配装','back')+action('filmAgain','看回放','play')+action('filmPlay','借装挑战','go',true)+'</div>',false);
    click('filmBack',backToKit);click('filmAgain',()=>retry('watch'));click('filmPlay',()=>retry('play'));
  }
  function demoPause(){
    if(!guestFilm)return false;
    paused=true;resetKeys();cancelAnimationFrame(raf);audio.mode('pause');
    show('flightPause',reader?'回放暂停':'借装练习暂停','TWIN SPIRE　/　PRACTICE',
      '<p>本场独立运行，不影响已暂存的营地。</p><div class="actions">'+action('filmBack','返回配装','back')+action('filmResume','继续','play',true)+'</div>',false);
    click('filmBack',backToKit);click('filmResume',resume);return true;
  }
  function clear(){
    tape=reader=guestFilm=active=null;screen.hidden=true;
    screen.replaceChildren();battle.classList.remove('spectating','flightMode');
  }
  return {step,start,enter,arrive,clear,demo,demoPause,show:showFilm,
    watching:()=>!!reader,speed:()=>rate,
    chosen(n){if(active)active.picks.push(n)},
    wire(id,slot){tape?.wire(id,slot)},
    key(e){
      if(!guestFilm)return false;
      if(e.code==='Escape'||e.code==='KeyP'){
        if(!e.repeat){if(modal==='flightPause')resume();else if(modal==='flightEnd')backToKit();else if(!paused)demoPause()}
        return true;
      }
      return !!reader;
    },
    finish(quit){
      if(guestFilm){finishDemo(quit);return true}
      if(sim?.tower){sync.trail=null;active=null;tape=null}
      return false;
    }
  };
})();
function launchFlight(){start('tower')}
