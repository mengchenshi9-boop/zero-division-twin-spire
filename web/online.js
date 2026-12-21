(()=>{
  const nav=$('#menu nav');
  nav.insertAdjacentHTML('afterbegin','<button id="cloudBtn" title="账号与云存档"></button><button id="leagueBtn" title="全服天塔榜" aria-label="全服天塔榜">'+netIcon('world')+'<b>全服榜</b></button>');
  nav.insertAdjacentHTML('beforeend','<button id="landscapeBtn" data-screen></button>');
  el('archive').innerHTML=icon('book');
  el('archive').title='作战记录 · 存档导入与导出';
  document.body.insertAdjacentHTML('beforeend','<div id="signInWait" hidden><div>'+netIcon('cloud')+' 正在读取云存档…'+uiBtn('stayGuest','先用游客游玩','text')+'</div></div>');
  click('cloudBtn',accountPage);click('leagueBtn',ladder.open);
  const lobby=()=>{
    $('.towerHeader').insertAdjacentHTML('afterend','<button class="openLeague" id="towerLeague">'+netIcon('world')+'全服榜</button>');
    click('towerLeague',ladder.open);
    const c=!!db.sky.camp;
    const text=!sync.user?'游客登塔 · 登录后可开启参榜':!sync.user.sharing?'仅保存进度 · 在账号资料中开启参榜':c&&!sync.trail?'旧营地可续爬 · 新开一局参榜':'全服挑战 · 每层通关后自动核验';
    $('.towerPanel').insertAdjacentHTML('beforeend','<div class="leagueLabel">'+text+'</div>');
  };
  const camp=()=>{
    $('.campFoot small').insertAdjacentHTML('beforeend','<span id="campSync"></span>');
    sync.paint();
  };
  const result=()=>{
    const row=$('#box .actions');
    if(row){
      row.insertAdjacentHTML('beforebegin','<div class="resultRank"><span id="rankNote"></span>'+uiBtn('endLeague','全服榜','','world')+'</div>');
      click('endLeague',ladder.open);
    }
    sync.paint();if(sync.dirty)sync.push();
  };
  function pauseWide(){
    const f=$('#box .tools');
    if(!f||!mobile)return;
    f.insertAdjacentHTML('afterbegin','<button id="pauseWide" data-screen></button>');
    playScreen.refresh();
  }
  online={...climb,save:sync.record,account:()=>sync.user,home(){climb.clear();sync.home()},pause:pauseWide,
    key(e){return !sync.ready||!!cloudPanel.open||climb.key(e)},
    lobby,camp,result,beforeImport(){if(sync.user)sync.replace()}};
  playScreen.refresh();
  sync.start().then(()=>{
    const entry=new URLSearchParams(location.search).get('record');
    if(entry&&/^[0-9a-f-]{36}$/.test(entry)){
      history.replaceState(null,'',location.pathname);
      if(!modal&&!sim&&!cloudPanel.open)ladder.detail(entry);
    }
  });
})();
