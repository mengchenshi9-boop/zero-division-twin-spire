// Inserted in the same UI closure as hangar.js.
let nextTrip=null;
function routePicker(nodes=Journey.plan(),mid=false){
  const r=mid?sim.route:null,i=r?r.won:0;
  const title=i?'第 '+i+' 境突破':'三境远征';
  const detail=mid?'生命 '+Math.ceil(sim.p.hp)+' / '+sim.p.maxHp+'　·　Lv.'+sim.p.level+'　·　遗物 '+sim.relics.length+'　·　击破 '+sim.kills:
    (db.band.enabled?teamLabel([db.hero,db.band.mate]):heroes[db.hero].model)+'　/　'+(db.hard?'超载':'标准')+'　/　远征胜利 '+db.journeys+' 次';
  const phases=nodes.map(([a,b],j)=>{
    const done=r&&r.path[j];
    return '<div class="'+(done?'passed':j===i?'current':'')+'"><b>'+icon(done?'check':j===i?'pin':'lock')+'第 '+(j+1)+' 境</b>'+
      '<span>'+(done?C.ZONES[done.z].name:C.ZONES[a.z].name+' / '+C.ZONES[b.z].name)+'</span></div>';
  }).join(icon('shift'));
  const cards=nodes[i].map(({z,boon,seconds,need},k)=>{
    const dest=C.ZONES[z],gift=Journey.BLESSINGS[boon];
    return '<button class="road '+(gift.risk?'red':'')+'" data-road="'+k+'" style="--zone:'+dest.color+'">'+
      '<div class="roadPhoto">'+illustration(z)+'<small>'+icon('timer')+clock(seconds)+'　'+dest.boss+'</small>'+
      '<span>'+dest.name+'</span><b>'+icon(gift.risk?'fury':'heal')+(gift.risk?'险路 · 2 件':'补给 · 1 件')+'</b></div>'+
      '<div class="roadGift"><strong>'+icon(gift.icon)+gift.name+'</strong><p>'+gift.desc+'</p>'+
      '<div><span>'+icon(dest.icon)+dest.goal+' '+need+(z===7?' 秒':' 次')+'</span><small>晶核 +35</small></div>'+
      '<p class="roadRule">'+dest.rule+'</p></div>'+
      '<div class="roadBottom"><span>'+deckThumb(z)+dest.set+'</span><b>'+(i?'前往':'从此出发')+icon('shift')+'</b></div></button>';
  }).join('');
  show('roads',title,detail,(mid?tuneBar():teamEntry('trip'))+'<div class="course">'+phases+'</div>'+
    '<p>'+(mid?'保留当前生命与构筑，进入下一境后重抽 +1。':'每境二选一，连续击破三位首领。保留生命、武器与遗物，每境途中再选一件遗物。')+'</p>'+
    '<div class="fork">'+cards+'</div><p>击败本境首领获得装备和目标奖励，全程通关必得一件传说。此模式不计战区星级与裂隙进度。</p>'+
    '<div class="actions">'+(mid?action('cashOut','带回战利品','home'):
      action('tripRisk','契约 +'+contractRate()+'%','fury')+action('newTrip','重新规划','roll')+action('routeBack','返回基地','back'))+'</div>',!mid);
  bind('road',side=>{
    if(mid){
      if(!Journey.enter(sim,+side))return;
      noticeTime=slow=combo=0;prevEnergy=false;prevKill=sim.t;
      fx=new CombatFX(el('fx'));fx.reduce=db.reduce;fx.quality=db.reduce?.38:scale<1?.62:1;
      size();audio.sfx('start');resume();
    }else{
      nextTrip={nodes,side:+side};start('trip');
    }
  });
  if(mid){
    click('tunePair',()=>openTune(()=>routePicker(nodes,true)));
    click('cashOut',()=>{
      show('confirmRoad','结束远征？','RETURN TO BASE','<p>已突破 '+i+' 境。现在返回将结算已获得的奖励，无法继续这条路线。</p>'+
        '<div class="actions">'+action('keepGoing','继续选择','back')+action('cashIn','结算返回','home',true)+'</div>',false);
      click('keepGoing',()=>routePicker(nodes,true));click('cashIn',()=>finish(true));
    });
  }else{
    click('routeTeam',()=>teamRoom(null,0,null,false,{name:'三境远征',back:()=>routePicker(nodes)}));
    click('tripRisk',()=>{nextTrip={nodes};contracts('route')});
    click('newTrip',()=>routePicker());click('routeBack',dismiss);
  }
}
function deckThumb(z){return lootImage(z*4,!db.gear[z*4])}
function routeStop(){
  paused=true;release();resetKeys();audio.mode('level');audio.sfx('buy');
  routePicker(sim.route.stages,true);
}
function routeName(g){return '第 '+(g.route.leg+1)+' 境　'+g.zone.name}
function routeReport(g){
  const r=g.route;
  return '<p>'+r.path.map((n,i)=>(i<r.won?'✓ ':'')+C.ZONES[n.z].name).join('　→　')+'</p>'+
    '<p>突破 '+r.won+' / 3 境　·　完成目标 '+r.goals+'　·　额外装备 '+r.path.slice(0,r.won).filter(n=>n.boon>=3).length+' 件</p>';
}
click('journeyBtn',()=>routePicker());

