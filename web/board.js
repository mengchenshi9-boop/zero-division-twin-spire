const ladder=(()=>{
  let weekly=false,pair=-1,page=0,serial=0;
  const crown=s=>s===31?'天外王座':s===30?'30 层 · 登顶':s+' 层';
  const stageHTML=s=>s===31?'<b class="starSeat">王座</b>':'<b>'+s+'<small> F</small></b>';
  const face=h=>'<span class="netFace">'+photo(h)+'</span>';
  const faces=t=>'<div class="netFaces">'+t.map(face).join('')+'</div>';
  const empty=()=>'<div class="noScores">'+towerGlyph()+'<h3>'+(pair<0?'等待首支登塔队伍':'这对搭档还没有纪录')+'</h3>'+
    '<p>从第一层开始，打过一层即可留下成绩。'+(!sync.user?'登录后可在资料中开启参榜。':!sync.user.sharing?'在账号资料里开启参榜。':'')+'</p>'+
    (!sim?uiBtn('beginRank',sync.user?.sharing?'前往双星天塔':sync.user?'设置公开资料':'登录参榜','gold'):'')+'</div>';
  function open(){
    weekly=false;page=0;pair=-1;list();
  }
  function list(){
    const items=Relay.pairs.map((t,k)=>'<option value="'+k+'" '+(k===pair?'selected':'')+'>'+teamLabel(t)+'</option>').join('');
    panel('全服天塔榜','TWIN SPIRE　/　RANKINGS',
      '<div class="leagueBar"><div class="netTabs">'+['总榜','本周'].map((title,i)=>'<button id="rankTab'+i+'" aria-pressed="'+(i===+weekly)+'">'+title+'</button>').join('')+'</div>'+
      '<select id="rankPair" aria-label="按搭档筛选"><option value="-1">全部搭档</option>'+items+'</select>'+
      '<button id="reloadRank" class="netRound" aria-label="刷新排行榜">'+netIcon('refresh')+'</button></div>'+
      '<section id="leagueMain" aria-live="polite"><div class="netLoading">正在读取战绩…</div></section>'+
      '<details class="privacy" id="leagueRules"><summary>排名规则与回放说明</summary>'+
      '<p>每人只取最佳一局。依次比较楼层、天阶、积分、挑战星，再比用时，平手先到者优先。天外王座高于 30 层。每周一北京时间 00:00 开新榜，按通过该层并同步的时间计算。</p>'+
      '<p>登录后开启参榜，从第一层开始新攀登。只统计经服务器重演通过的楼层。旧战报、导入的营地与借装试打均不上榜。不同浏览器重演如有差异，仅影响排名，云存档照常保留。</p></details>','board');
    for(const i of [0,1])click('rankTab'+i,()=>{weekly=!!i;page=0;list()});
    click('reloadRank',load);
    el('rankPair').onchange=e=>{pair=Number(e.target.value);page=0;load()};
    load();
  }
  function row(r){
    const pos=r.place;
    return '<button type="button" class="rankEntry '+(r.mine?'mine':'')+'" data-record="'+escapeNet(r.entry)+'" data-pos="'+pos+'">'+
      '<span class="netPlace">'+(pos<=3?'0':'')+pos+'</span>'+faces(r.team)+
      '<div class="netName"><strong>'+escapeNet(r.nick)+(r.mine?' <em>我</em>':'')+'</strong><small>'+teamLabel(r.team)+'</small></div>'+
      '<span class="netWear">'+r.wear.map(duoGear).join('')+'</span><span class="netStage">'+stageHTML(r.stage)+'<small>天阶 '+r.scale+'</small></span>'+
      '<span class="netScore">'+nFormat(r.points)+'<small>★ '+r.stars+'　'+clock(r.frames/60)+'</small></span>'+icon('shift')+'</button>';
  }
  async function load(){
    const id=++serial,main=el('leagueMain');if(!main)return;
    main.setAttribute('aria-busy','true');panelMessage();
    try{
      const result=await callCloud('board',{weekly,pair,page});
      if(id!==serial||!main.isConnected)return;
      const {rows,total,mine}=result;
      if(page&&page*20>=total){page=0;return await load()}
      cloudPanel.scrollTop=0;
      const self=mine?'我在第 '+mine.place+' 名　·　'+crown(mine.stage):sync.user?.sharing?'我还未上榜':sync.user?'未公开参榜':'游客浏览';
      main.innerHTML='<div class="netMeta"><span>'+self+'</span><small>'+(weekly?result.period+' 起　':'')+'共 '+total+' 人</small></div>'+
        (total?'<div class="rankHint"><span>名次</span><span>玩家与搭档</span><span>双人装备</span><span>最高层</span><span>积分</span></div>'+
          '<div class="netRows">'+(mine&&!rows.some(r=>r.mine)?row(mine):'')+rows.map(row).join('')+'</div>'+
          '<div class="netPages">'+(page?uiBtn('prevRank','上一页','text'):'')+'<small>第 '+(page+1)+' / '+Math.ceil(total/20)+' 页</small>'+
          ((page+1)*20<total?uiBtn('nextRank','下一页','text'):'')+'</div>':empty());
      bind('record',entry=>detail(entry));
      click('prevRank',()=>{page--;load()});click('nextRank',()=>{page++;load()});
      click('beginRank',()=>{
        if(sync.user?.sharing){cloudPanel.close();towerLobby()}
        else{if(modal==='tower')hide();if(sync.user)profilePage();else authPage()}
      });
    }catch(e){if(id===serial&&main.isConnected){main.innerHTML='<div class="netLoading">榜单暂时无法读取</div>';panelMessage(e.message)}}
    finally{if(id===serial)main.removeAttribute('aria-busy')}
  }
  function gearItem(g){
    const it=C.GEAR[g.id];
    return '<span><b>'+it.name+'</b> '+C.tierName(g.rank)+' +'+g.lv+' · '+C.CARTRIDGES[g.mod][0]+'</span>';
  }
  const bits=(xs,arr)=>xs.map((n,i)=>n?'<span title="'+escapeNet(arr[i].desc)+'">'+arr[i].name+(n>1?' ×'+n:'')+'</span>':'').join('')||'<span>尚未获得</span>';
  function paint(item){
    const {kit:k,pair:kid}=item,v=Forge.preview(k.team,k.forms),ally=Forge.reverse(v),t=Sky.design(k.alloy,k.levels);
    const duo=k.team.map((h,j)=>'<div class="kitPilot">'+face(h)+'<div><small>'+(j===(k.active||0)?'本层首发':'本层后援')+'</small><b>'+heroes[h].model+'</b><span>'+forkTitle(h*3+(k.forms[j]>>1),k.forms[j]%2)+'</span></div></div>').join('');
    const gearInfo=k.wear.map((e,i)=>'<p><b>'+duoPiece(e)+'</b>　'+Armory.description(e,k.levels[i])+'</p><p><b>'+armLabel(k.signs[i])+'</b>　'+Armory.signs[k.signs[i]].desc+'</p>').join('');
    const arms=k.wear.map((e,i)=>'<div>'+duoGear(e)+'<span>'+duoPiece(e)+'<small>阶 '+k.levels[i]+' · '+armLabel(k.signs[i])+'</small></span></div>').join('');
    const meta='路线 '+k.seed+'　·　'+(k.risk?'险路':'稳行')+'　·　天阶 '+item.scale+'　·　本层 '+(k.ticks/60).toFixed(2)+' 秒';
    panel(escapeNet(item.nick)+' 的配装','TWIN SPIRE　/　'+crown(item.stage)+'　·　'+nFormat(item.points)+' 分',
      '<div class="kitSummary"><b>'+meta+'</b><span>★ '+item.stars+'　总用时 '+clock(item.frames/60)+'</span></div>'+
      '<div class="kitPilots">'+duo+'</div>'+
      '<div class="netCombination">'+odeIcon(kid)+'<div><b>'+v.name+' ⇄ '+ally.name+'</b><small>'+Bonds.styles[k.style].name+'　·　'+vowName(kid,k.vow)+'　·　'+Sky.finish(kid,k.end).name+(k.crowned?'　·　王座回响':'')+'</small></div></div>'+
      '<h3 class="kitTitle">双人装备 <small>融合技 · '+t.name+'</small></h3><div class="kitArms">'+arms+'</div>'+
      '<div class="kitButtons">'+uiBtn('watchClimb','看本层回放','','view')+uiBtn('tryClimb','借装挑战','gold','play')+'</div>'+
      '<p class="netSub">使用该层入场时的队伍和属性，练习不会改变存档或排名。</p>'+
      '<details class="privacy kitDetail"><summary>展开装备与融合技效果</summary>'+gearInfo+'<p><b>'+t.name+'</b>　'+t.main+'，'+t.mod+'。威力 '+t.power+'%。</p></details>'+
      '<div class="kitExtras">'+
      '<h3>个人装备</h3><div>'+ (k.equipment.map(gearItem).join('')||'<span>无装备</span>')+'</div>'+
      '<h3>初始词条与技能融合</h3><div>'+k.personal.map(id=>'<span>'+C.SIGILS[id].name+'</span>').join('')+k.links.map(id=>'<span>'+R.pairs[id].name+'</span>').join('')+'</div>'+
      '<h3>天塔词条</h3><div>'+bits(k.boons,Spire.boons)+'</div><h3>登塔遗物</h3><div>'+bits(k.relics,Spire.relics)+'</div></div>'+
      '<div class="netFoot">'+uiBtn('copyRank','复制战绩链接','text','copy')+(!sim?uiBtn('samePath','挑战同路线','','target'):'')+'</div>','record',list);
    for(const [id,mode] of [['watchClimb','watch'],['tryClimb','play']])click(id,()=>panelTask(async()=>{
      const film=item.replay?item:await callCloud('detail',{entry:item.entry,replay:true});
      if(!film.replay)throw Error('录像暂时不可用');
      if(sim&&sim.state==='camp')throw Error('请暂存回城后再试。');
      if(sim)home();
      cloudPanel.close();climb.show(film,mode);
    }));
    click('copyRank',async()=>{
      const link=location.origin+'/?record='+item.entry;
      try{await navigator.clipboard.writeText(link);panelMessage('战绩链接已复制。刷新纪录或设为私密后，旧链接可能失效。',false)}
      catch{const node=el('cloudError');panelMessage(link,false);node.classList.add('selectable')}
    });
    click('samePath',()=>{
      if(db.sky.camp){panelMessage('有未完成的营地。可先借装挑战，结算当前攀登后再走同路线。');return}
      cloudPanel.close();towerSeed=String(k.seed);towerDaily=false;towerLevel=Math.min(k.scale,Spire.maxScale(db));
      teamRoom(k.team.slice(),0,k.forms.slice(),false,{name:'同路线挑战',back:towerLobby});
      toast('已选路线 '+k.seed+' · 确认编队后开始挑战');
    });
  }
  async function detail(entry){
    const id=++serial;
    if(!cloudPanel.open)panel('天塔战绩','TWIN SPIRE　/　REPLAY','<div class="netLoading">正在读取配装…</div>','record',list);
    try{
      const r=await callCloud('detail',{entry});
      if(id===serial&&cloudPanel.open&&['board','record'].includes(panelView))paint(r);
    }catch(e){if(id===serial&&cloudPanel.open){const loading=cloudPanel.querySelector('.netLoading');if(loading)loading.remove();panelMessage(e.message)}}
  }
  return {open,list,detail,paint};
})();
