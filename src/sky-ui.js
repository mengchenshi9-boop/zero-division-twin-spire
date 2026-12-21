// Drawn from the 4 by 4 atlases embedded in the stand-alone build.
SPIREART.forEach((s,i)=>document.documentElement.style.setProperty('--spire'+i,'url("'+s+'")'));
const skyTile=(i,atlas,cls='')=>'<i class="skyIcon '+cls+'" style="--atlas:var(--spire'+atlas+');--ux:'+(i%4*100/3)+'%;--uy:'+(Math.floor(i/4)%4*100/3)+'%" aria-hidden="true"></i>';
const odeIcon=i=>skyTile(i,i<16?1:2,'odeArt');
const dropIcon=i=>skyTile(i,3,'dropArt');
const vowName=(k,v)=>v===1?Pledge.list[k].attack:v===2?Pledge.list[k].defend:'未选择';
const duoArm=(id)=>duoGear(id>>3)+duoGear(8+id%8);
function skyBrief(c){
  const k=c.key,f=c.forge,t=Pledge.list[k];
  if(!f.active)return '';
  return (f.end===4?'<p><strong>'+t.name+'</strong>　'+t.desc+'</p>':'')+
    (f.vow?'<p>进化羁绊　'+vowName(k,f.vow)+'　·　'+(f.vow===1?t.a:t.b)+'　·　触发 '+f.vows+' 次</p>':'')+
    (f.alloy>=0?'<p>融合武装　'+Sky.design(f.alloy).name+'　·　触发 '+f.temps+' 次'+(f.crowned?'　王座回响 '+f.echoes+' 次':'')+'</p>':'');
}
function skyRewards(r){
  const v=r.sky;if(!v)return '';
  const unlock=v.rank>v.before?['','获得专属终式','解锁攻守进化','羁绊强化'][v.rank]:'';
  const extras=[unlock,v.first?'首发终式 +6 星砂':'',v.alloy?'初试融合 +3 星砂':''].filter(Boolean).join('　·　');
  return '<div class="skyAward">'+odeIcon(v.key)+'<div><b>'+Pledge.list[v.key].name+'　·　'+Sky.ranks[v.rank]+'　默契 +'+v.xp+'　'+v.total+(v.rank<3?' / '+Sky.steps[v.rank+1]:'')+'</b><small>'+(extras||(v.rank===0?'达到 6 默契可装备这对搭档的专属终式':'在「搭档进化」调整终式、羁绊和融合装备'))+'</small></div></div>';
}
function skyLoadout(d){
  const t=d.sky;if(!t)return [];
  const a=[],k=d.band.key;
  if(t.tower)a.push(['双星天塔',['路线 '+t.seed,'天阶 '+t.scale,'险路 '+t.danger+' 次','登上 '+t.won+' 层','得分 '+t.points,'挑战星 '+t.stars,...(t.hidden?['天外王座已破']:[])]],
    ['天塔词条',Spire.boons.filter(q=>t.boons[q.id]).map(q=>q.name+' × '+t.boons[q.id])],
    ['天塔遗物',Spire.relics.filter(q=>t.relics[q.id]).map(q=>q.name)]);
  const v=[t.odes?Pledge.list[k].name+' '+t.odes+' 次':'',t.vow?vowName(k,t.vow)+' '+t.vows+' 次':'',t.crowned?'王座回响 '+t.echoes+' 次':'',t.alloy>=0?Sky.design(t.alloy).name+' '+t.temps+' 次':''].filter(Boolean);
  if(v.length)a.push(['搭档进化',v]);
  return a.filter(x=>x[1].length);
}
function skyRoom(m,body,redraw,apply){
  const k=Relay.index(...m.team),skill=Pledge.list[k],w=db.sky,f=db.forge,q=Bonds.list[k],xp=w.xp[k],rank=Sky.tier(xp);
  const tab=m.skyTab||0,kit=m.kits[k],active=m.ends[k]===4,at=Sky.code(kit.wear);
  const other=m.skyPair===k&&m.blueprint!=null;
  const design=other?m.blueprint:at;
  const wear=[design>>3,8+design%8],pattern=Sky.design(design,wear.map(i=>f.gear[i]));
  const owned=wear.every(id=>f.gear[id]),built=w.plans[design],armed=!!m.bound[k]&&at===design&&built;
  const side=m.testSide||m.branches[k]||1;
  const heading='<div class="skyNav"><select id="skyPair" aria-label="选择搭档">'+Pledge.list.map(({key,pair})=>'<option value="'+key+'" '+(key===k?'selected':'')+'>'+teamLabel(key===k?m.team:pair)+'</option>').join('')+'</select><div>'+
    ['终式与羁绊','装备融合','终式图鉴'].map((v,i)=>'<button data-sky-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+v+'</button>').join('')+'</div></div>';
  const btn=(id,label,block=false,light=false)=>'<button class="skyBtn '+(light?'skyGold':'')+'" id="'+id+'" '+(block?'disabled':'')+'>'+label+'</button>';
  const grow='<div class="skyXp"><b>'+Sky.ranks[rank]+'　·　默契 '+xp+'</b><span>'+['专属终式','攻守进化','羁绊强化'].map((s,i)=>'<em class="'+(rank>i?'lit':'')+'">'+Sky.steps[i+1]+' '+s+'</em>').join('')+'</span></div>';
  const right=tab===0?'<div class="skyBuild" style="--tone:'+skill.color+'">'+
    '<article class="skyOde">'+planArt(m.team[0],0)+planArt(m.team[1],1)+
    '<div class="skySplash">'+odeIcon(k)+'<div><small>专属终式　/　'+skill.role+'</small><h3>'+skill.name+'</h3></div></div>'+
    '<p>'+skill.desc+'</p><div class="skyActions">'+btn('seeEnds','五式切换')+btn('armOde',active?'已选 · 换回通用':rank?'装备专属':'还差 '+(6-xp)+' 默契',!rank,!active)+'</div></article>'+
    '<div class="vowList"><h3>'+q.bond+'　<small>原羁绊触发时追加</small></h3><p>'+q.passive+'</p>'+
    [1,2].map(i=>'<button class="vow" data-vow="'+i+'" aria-pressed="'+(i===side)+'">'+odeIcon(27+i)+'<div><b>'+(i===1?'攻':'守')+'　'+vowName(k,i)+'</b><p>'+(i===1?skill.a:skill.b)+'</p></div><span>'+(m.branches[k]===i?'已选':rank>=2?'选择':'可试招')+'</span></button>').join('')+
    '<small>'+(rank>=3?'知己 · 伤害 +30%，守势额外回 4 盾、3 能量，间隔 2.35 秒':'进化间隔 3.45 秒，知己时强化为 2.35 秒并提高攻守收益')+'</small>'+
    '<div class="skyActions">'+btn('vowOff',m.branches[k]?'还原羁绊':'18 默契开启',!m.branches[k])+btn('testOde','试用 · '+vowName(k,side),false,true)+'</div></div></div>':'';
  const merge=tab===1?'<div class="skyMerge"><div class="loom"><div><b>选择武装与饰品</b><span>已铸 '+w.plans.filter(Boolean).length+' / 64　·　星砂 '+f.ore+'</span></div>'+
    [0,1].map(j=>'<div class="loomGrid">'+Armory.items.slice(j*8,j*8+8).map(({id,name})=>'<button data-part="'+id+'" class="'+(f.gear[id]?'':'partDim')+'" aria-pressed="'+wear.includes(id)+'" title="'+name+'">'+duoGear(id)+'<small>'+name+'</small><em>'+(f.gear[id]?' ⅠⅡⅢ'[f.gear[id]]:icon('lock'))+'</em></button>').join('')+'</div>').join('')+
    '<div class="loomFoot">'+btn('toForge','铸造单件')+btn('resetMerge','当前装备')+btn('diceMerge','随机组合')+btn('openAtlas','融合图鉴')+'</div></div>'+
    '<article class="temperCard" style="--tone:'+pattern.color+'"><div class="composite">'+duoGear(wear[0])+odeIcon(30)+duoGear(wear[1])+'</div>'+
    '<small>融合技　·　'+(built?'永久配方':'未解锁')+'　·　威力 '+pattern.power+'%</small><h3>'+pattern.name+'</h3>'+
    '<p><b>'+duoPiece(wear[0])+'</b>　'+pattern.main+'</p><p><b>'+duoPiece(wear[1])+'</b>　'+pattern.mod+'</p>'+
    '<small>完美换人或合击后立即换人触发，冷却 2.4 秒。原件、强化和套装技全部保留。</small>'+
    '<div class="skyActions">'+btn('testMerge','免费试用')+btn('bindMerge',armed?'停用融合':!owned?'先铸造单件':built?'装备融合':f.ore>=Sky.price?'融合 · 8 星砂':'还差 '+(8-f.ore)+' 星砂',!owned||!built&&f.ore<Sky.price,!armed)+'</div></article></div>':'';
  const album=tab===2?'<div class="skyPages">'+Pledge.list.map(({key,pair,name,color})=>'<button data-ode="'+key+'" style="--tone:'+color+'">'+odeIcon(key)+'<div><small>'+teamLabel(pair)+'</small><b>'+name+'</b><small>'+Sky.ranks[Sky.tier(w.xp[key])]+'　'+(w.secret[key]?'★ 王座回响':w.seen[key]?'◆ 已施放':w.xp[key]+' 默契')+'</small></div></button>').join('')+'</div>':'';
  body.innerHTML=heading+(tab===0?grow:'')+right+merge+album+
    craftFooter(m,[w.secret[k]?'王座回响已解锁。专属终式命中时追加一次已装备的融合技，不计冷却。':'换人、合击与过关积攒默契。击破天外王座可解锁专属终式追加融合技。','配方立即扣星砂，全队共用。组合跟随装备，每对独立启用。','点一招切换搭档　·　已施放 '+w.seen.filter(Boolean).length+' / 28'][tab],'保存编队');
  const change=i=>{if(i!==k)draftPair(m,Relay.pairs[i].slice());m.testSide=0;m.skyPair=null;if(tab===2)m.skyTab=0;redraw()};
  el('skyPair').onchange=e=>change(+e.target.value);
  bind('sky-tab',s=>{m.skyTab=+s;redraw()});
  for(const card of body.querySelectorAll('[data-ode]'))card.onclick=()=>change(+card.dataset.ode);
  bind('vow',s=>{m.testSide=+s;if(rank>=2)m.branches[k]=+s;redraw()});
  const test=(alloy=-1)=>{m.returnTab=5;m.loanEnd=4;m.loanDesign=alloy;m.loanVow=side;m.labMode=0;start('lab')};
  click('armOde',()=>{m.ends[k]=active?f.ends[k]:4;redraw()});
  click('seeEnds',()=>endingWorkshop(m,redraw));
  click('vowOff',()=>{m.branches[k]=0;redraw()});
  click('testOde',()=>test());
  const selectDesign=id=>{m.skyPair=k;m.blueprint=id;redraw()};
  bind('part',s=>{wear[+s>>3]=+s;selectDesign(Sky.code(wear))});
  click('diceMerge',()=>selectDesign((design+1+Math.floor(Math.random()*63))%64));
  click('toForge',()=>{m.gearTab=0;m.pick=wear.find(i=>!f.gear[i])??wear[0];redraw(4)});
  click('resetMerge',()=>selectDesign(at));
  click('openAtlas',()=>alloyAtlas(design,selectDesign,test));
  click('bindMerge',()=>{
    if(!built){if(!Sky.unlock(db,design))return;save();audio.sfx('buy')}
    kit.wear=wear.slice();m.bound[k]=armed?0:1;redraw();toast(armed?'已停用融合':pattern.name+' · 已装入草案，保存编队后出战');
  });
  click('testMerge',()=>test(design));
  footerEvents(m,redraw,apply);
}

const alloyDialog=newDialog('alloyDialog','双人装备融合图鉴');
function alloyAtlas(start,pick,test){
  const s=db.sky,gear=db.forge.gear;
  let at=start;
  const names=Array.from({length:64},(_,i)=>Sky.design(i,[gear[i>>3],gear[8+i%8]]));
  const ready=i=>gear[i>>3]&&gear[8+i%8];
  const state=i=>s.plans[i]?'已铸造':ready(i)?'可融合':'缺部件';
  const heading=i=>'<span data-axis="'+i+'" title="'+duoPiece(i)+'">'+duoGear(i)+'<small>'+(i<8?names[i*8].name.split('·')[1]:names[i-8].name.split('·')[0])+'</small></span>';
  const cell=({id:i,a,b,name,color})=>'<button data-blueprint="'+i+'" title="'+name+' · '+state(i)+(s.used[i]?' · 已实战':'')+'" aria-label="'+duoPiece(a)+'搭配'+duoPiece(b+8)+'，'+name+'，'+state(i)+(s.used[i]?'，已实战':'')+'" class="'+(s.plans[i]?'done':ready(i)?'ready':'need')+'" style="--b:'+color+';--a:'+Armory.sets[a].color+'">'+
    '<i></i>'+(s.used[i]?'<small>★</small>':'')+'</button>';
  alloyDialog.innerHTML='<div class="panelTitle"><div><small>配方 '+s.plans.filter(Boolean).length+' / 64　　实战 '+s.used.filter(Boolean).length+' / 64</small><h2>融合图鉴</h2></div><button id="closeAtlas" aria-label="关闭图鉴">'+icon('close')+'</button></div>'+
    '<div class="alloyLayout"><div class="alloyGrid"><strong>8 × 8</strong>'+Armory.items.slice(8).map(t=>heading(t.id)).join('')+Armory.items.slice(0,8).map(t=>heading(t.id)+names.slice(t.id*8,t.id*8+8).map(cell).join('')).join('')+'</div>'+
    '<div class="alloyInfo"><div class="legend"><span>◆ 已铸造</span><span>◇ 可融合</span><span>· 缺部件</span><span>★ 已实战</span></div>'+
    '<section id="atlasSlot" aria-live="polite"></section><div class="skyActions">'+
    '<button class="skyBtn" id="atlasTry">免费试用</button><button class="skyBtn skyGold" id="atlasPick">选中配方</button></div></div></div>';
  const squares=Array.from(alloyDialog.querySelectorAll('[data-blueprint]'));
  const update=i=>{
    at=i;
    const q=names[i],left=q.a,right=q.b+8;
    squares.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));b.tabIndex=i===j?0:-1});
    for(const label of alloyDialog.querySelectorAll('[data-axis]'))label.classList.toggle('focus',[left,right].includes(+label.dataset.axis));
    el('atlasSlot').innerHTML='<div class="composite">'+duoGear(left)+odeIcon(30)+duoGear(right)+'</div><small>'+duoPiece(left)+'　×　'+duoPiece(right)+'</small><h3 style="color:'+q.color+'">'+q.name+'</h3>'+
      '<div>'+q.main+'，'+q.mod+'。</div><b>'+state(i)+'　·　威力 '+q.power+'%　·　'+(s.used[i]?'已实战':'首次实战 +3 星砂')+'</b>';
  };
  squares.forEach((button,i)=>{
    button.onclick=()=>update(i);
    button.onkeydown=e=>{
      const jump={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];if(!jump)return;
      e.preventDefault();const j=i+jump;
      if(j>=0&&j<64&&(Math.abs(jump)===8||(j>>3)===(i>>3))){update(j);squares[j].focus()}
    };
  });
  click('closeAtlas',()=>alloyDialog.close());
  click('atlasPick',()=>{alloyDialog.close();pick(at)});
  click('atlasTry',()=>{alloyDialog.close();pick(at);test(at)});
  update(start);alloyDialog.showModal();alloyDialog.scrollTop=0;
}
