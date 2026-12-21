'use strict';
// Render the reference sheet and searchable text guide directly from the shipped data.
const A=require('node:assert/strict'),{fs,launch,pageFor,root,path}=require('./browser.cjs');
const G=require('../src/sim.js'),B=require('../src/bonds.js');
const team=pair=>pair.map(h=>G.heroes[h].model).join(' × ');
function book(){
  const notes=['# 双星搭档手册','',
  '从[双人编队](实机截图/79-双人编队.png)选择两人。点击中间的黄箭头交换首发，点「羁绊图鉴」可以按战姬筛选所有搭档。所有组合从新档就能用。最初是单人模式，开启编队后会记住最近搭档和自动合击设置。','',
  '第一次玩，可以先点「实战练习」。跟着金色按键，依次完成[冲刺后换人](实机截图/104-冲刺换人练习.png)、[合击后追击](实机截图/105-合击追击练习.png)和[首领反击](实机截图/106-首领金环练习.png)。每一步都可以重试。练习时临时关闭自动合击，用当前选择的两人练习，回编队后仍可修改。只有选择保存或出击才会启用编队。','',
  '想快速看招式，点「合击图谱 → 演武场 → 九式对比」。无尽试炼也可以满配体验。想收集徽记、晶核、装备和熟练度，点「双人出击」，通关后继续无尽。三境远征和首领连战也能选择双人编队，由一名玩家操控两位战姬轮换。','',
  '[查看一张图版](双星羁绊图鉴.png)　·　[九式进化和双人装备](合击共铸手册.md)　·　[全部玩法](玩法与构建.md)　·　[技能融合](流派与融合手册.md)','',
  '## 第一次搭档，试试这三组','',
  '- **Grok × 千问**　先用「万鹤归墟」聚怪，冲刺后换千问，纸鹤会从爆心穿过并吸回全图掉落。遇到首领时可反过来让 Grok 接招，用「零点穿甲」突破连击护甲。推荐选轮舞。',
  '- **Claude × 豆包**　贴着怪群边沿打完美换人，在脚下留下火场并回血。被包围时让豆包接招，清弹、震退，再开「焰舞唱片」横扫。推荐选守奏。',
  '- **Gemini × 千问**　冲刺沿路放陨石，大群敌人靠近时用「星图折纸」。等第一轮五芒星炸完，再让 Gemini 上场补陨石。推荐选追奏。','',
  '## 战斗节奏','',
  '1. **移动与发育**　WASD、方向键或按住屏幕拖动。武器自动攻击，两把主武器占四个武器位里的两个。两人共享血量、能量、装备、等级、支援和两组融合。当前主武器伤害乘 1.18，后援主武器乘 0.58。首发熟练度影响开局，出场的后援同获熟练度。',
  '2. **完美换人**　空格冲刺或 Q 开大，1.35 秒内按 F 换人。触屏点冲刺或终结技，再点后援头像。普通换人冷却 5.2 秒，完美换人 3.7 秒，还会清弹并返 15 能量。每连续 3 次完美换人，充满合击并在 4 秒内增伤 26%。换人会把终结技剩余时间交给接棒者。',
  '3. **合击与换人追击**　时间、换人、开大、融合和击破都会充能。满槽且附近有敌人时按 G 或点合击。两次主动合击至少间隔 3 秒。合击刷新换人冷却，2.4 秒内换人可追加接棒者的个人追击，保留连切次数。冲刺衔接还可同时触发完美换人。自动合击可在编队或暂停页关闭。',
  '4. **独立分支**　首发在 4 级选流派、15 级选分支，后援在 6 级和 17 级选择。7 级起可融合，10 级选择战术。换人后使用当前战姬的终结技、专属技与共鸣进度。正式战斗里的推荐项可改选，试炼直接装配。',
  '5. **首领反击**　双人超载、裂隙、远征、连战和无尽首领的蓄力持续 3.05 秒，期间受到 16% 伤害。前半段等金环，最后 1.35 秒按 F 打断、清弹并充满合击，额外扣除首领 9% 最大生命。错过可冲刺避开弹幕。第 5 层裂隙优先看主首领的环。',
  '6. **90 秒接力赛**　保留独立的装备、强化、倒计时和打断规则。可以发动同一组专属合击、常驻羁绊，接力赛的反击时机由首领金条决定。接力赛可以使用进化合击，但保留比赛配装，不带入换人追击、双人装备、词条、悬赏与战术。','',
  '## 28 对合击与常驻羁绊','',
  '| 搭档 | 合击 | 羁绊 |','| --- | --- | --- |',
  ...B.list.map(q=>'| '+team(q.pair)+' | **'+q.name+'**　'+q.desc+' | **'+q.bond+'**　'+q.passive+' |'),'',
  '## 谁来接招','',
  '在合击后 2.4 秒内换人，接棒者决定这一击的效果。','',
  '| 入场战姬 | 换人追击 | 效果 |','| --- | --- | --- |',
  ...B.finales.map((q,h)=>'| '+G.heroes[h].model+' | '+q.name+' | '+q.desc+' |'),'',
  '## 协奏战术与双人悬赏','',
  ...B.styles.map(q=>'- **'+q.name+'**　'+q.desc),'',
  '正式无尽击败首领后，可以给两位战姬换流派、二阶分支和战术，并选择普通目标或当轮双人悬赏。两种目标完成后都能保留一项变奏。悬赏额外解锁下一轮的第二种战术，持续一轮。想延续双战术，就继续接新悬赏。悬赏进度从选定变奏的那一刻重新计算。任务栏会提示该谁开大、合击或接招。[查看双战术奖励](实机截图/94-双战术悬赏.png)','',
  '- 完美换人 5 次、两人各开一次终结技、换人追击 3 次。',
  '- 两人各主导一次合击、两人各出战 12 秒、双向追击要求两人各接一次招。','',
  '## 每对搭档的四枚徽记','',
  ...B.goals.map((v,i)=>(i+1)+'. '+v+(i===3?'。在无尽中放过一次合击，再击破第 3 轮或之后的任一首领即可。':'。')),'',
  '同一对搭档可以分局补齐，交换首发共享记录。每枚首次获得奖励 55 晶核和 5 材料，集齐 4 枚解锁该组合的金色双星光环。28 对共 112 枚。可在编队图鉴筛选「徽记未满」。满配试炼不发奖励。','',
  '点暂停或结算页的「伤害统计」，可查看合击、羁绊、换人追击和首领反击的实际伤害。治疗、磁吸和护盾没有伤害数字，在下方记录区看触发次数。',''];
  fs.writeFileSync(path.join(root,'双星搭档手册.md'),notes.join('\n'));
}
book();
(async()=>{
 const b=await launch();
 try{
  const p=await pageFor(b,2240,2740);
  const result=await p.evaluate(async()=>{
    const txt=document.createElement('style');
    txt.textContent=[
      '#chart{color:#f7faff;background:radial-gradient(ellipse at 98% 4%,#322d64,transparent 36%),radial-gradient(ellipse at 1% 13%,#194168,transparent 42%),#0a152b;height:100vh;padding:52px 62px;font:24px/1.48 "Microsoft YaHei",Arial,sans-serif;letter-spacing:0}',
      '#chart *{box-sizing:border-box;font-style:normal;text-shadow:none}',
      '#chart .head{display:flex;align-items:end;justify-content:space-between;margin:0 0 32px;border-bottom:2px solid #bee0ff4d;padding:0 3px 28px}',
      '#chart .head small,#chart footer b{font:italic 900 25px Bahnschrift,Arial;letter-spacing:4px;color:#87efff}',
      '#chart strong.headline{display:block;font:italic 900 76px/1.32 "Microsoft YaHei";letter-spacing:2px}',
      '#chart .head aside{font-size:27px;text-align:right;font-weight:bold;line-height:1.85;color:#d1e5ff}',
      '#chart .head b,#chart .style b{color:#ffdf77}',
      '#chart .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:17px}',
      '#chart .joint{position:relative;padding:17px 22px 17px;border-radius:13px;background:linear-gradient(125deg,#243858b8,#111f39);border:2px solid #709ace52;display:grid;grid-template-columns:106px 1fr;grid-template-rows:106px 64px 72px;align-content:start;column-gap:19px;row-gap:9px;height:297px}',
      '#chart .joint:nth-child(even){background:linear-gradient(125deg,#39365c9e,#16233f)}',
      '#chart .bondArt{width:106px;border-radius:15px;box-shadow:0 0 19px #060c26a6;border:1px solid #bfd3ff4f}',
      '#chart .joint h2{margin:6px 0;font-size:35px;line-height:1.31;font-weight:1000;letter-spacing:1px}',
      '#chart .joint small{font:italic 800 24px/1.36 Bahnschrift,"Microsoft YaHei";color:#90e8ff}',
      '#chart .joint p,#chart .joint div.note{margin:0;grid-column:1/-1;font-size:22px;color:#e0ebfc;line-height:1.43;font-weight:500}',
      '#chart .joint div.note{font-size:21px;color:#cadaf4;border-top:1px solid #7094c54d;padding-top:8px}',
      '#chart .note b{color:#ffdb7a;font-weight:900;margin-right:13px}',
      '#chart .names{display:flex;align-items:center;gap:8px;font-weight:700;margin-top:6px;white-space:nowrap}',
      '#chart .names i{height:39px;width:39px;background-size:450% auto;background-position:var(--pos);border-radius:50%;border:1.5px solid var(--tone)}',
      '#chart .style{display:flex;align-items:center;gap:17px;margin-top:25px;padding:18px 23px;background:linear-gradient(115deg,#222944,#122642);border:1px solid #a7c6ec57;border-radius:11px;font-size:21px;color:#dbe7fb;min-height:135px}',
      '#chart .style .bondArt{width:75px}#chart .style b{display:block;font-size:25px}',
      '#chart footer{font-size:24px;color:#cadcf9;display:flex;justify-content:space-between;gap:16px;border-top:1px solid #629bc570;margin-top:29px;padding-top:24px}'
    ].join('\n');document.head.append(txt);
    const chart=document.createElement('div');chart.id='chart';
    const faces=[[.708,.277],[.705,.279],[.668,.27],[.748,.291],[.697,.258],[.73,.305],[.737,.324],[.706,.268]];
    const art=h=>'<i class="bondArt" style="--tile:var(--bondSheet'+(h>>4)+');--bx:'+(h%4*100/3)+'%;--by:'+((h>>2)%4*100/3)+'%"></i>';
    const face=h=>'<i style="background-image:var(--pilotArt'+h+');--pos:'+((faces[h][0]*4.5-.5)/3.5*100)+'% '+((faces[h][1]*2.53-.5)/1.53*100)+'%;--tone:'+Sim.heroes[h].color+'"></i>';
    await Promise.all([...ART,...BONDS].map(src=>{const x=new Image();x.src=src;return x.decode()}));
    chart.innerHTML='<div class="head"><div><small>ZERO DIVISION　 /　 DUO　06</small><strong class="headline">双星共铸　羁绊图鉴</strong></div><aside><b>空格</b> 冲刺或 <b>Q</b> 开大　　1.35 秒内按 <b>F</b> 完美换人<br><b>G</b> 释放合击　　2.4 秒内按 <b>F</b> 追加接棒者的个人追击</aside></div>'+
    '<div class="grid">'+Bonds.list.map(q=>'<div class="joint">'+art(q.id)+'<div><div class="names">'+q.pair.map(face).join('')+'<small>'+q.pair.map(h=>Sim.heroes[h].model).join(' × ')+'</small></div><h2>'+q.name+'</h2></div><p>'+q.desc+'</p><div class="note"><b>'+q.bond+'</b>'+q.passive+'</div></div>').join('')+'</div>'+
    '<div class="grid">'+[...Bonds.styles,{icon:31,name:'双人悬赏',desc:'无尽首领战后可选。完成目标，下轮可同时使用两种战术。'}].map(q=>'<div class="style">'+art(q.icon)+'<div><b>'+q.name+'</b>'+q.desc+'</div></div>').join('')+'</div>'+
    '<footer><span>图鉴选搭档　 /　 双方选流派后进化　 /　 换人再合击触发回旋终式</span><b>08 PILOTS　 /　 28 DUOS　 /　 56 ORDERS</b></footer>';
    document.body.replaceChildren(chart);await document.fonts.ready;
    return {bottom:chart.querySelector('footer').getBoundingClientRect().bottom,overflow:[...chart.querySelectorAll('.joint,.note,.names,.style,h2,p')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.innerText.slice(0,25))};
  });
  console.log(result);
  await p.waitForTimeout(320);await p.screenshot({path:path.join(root,'双星羁绊图鉴.png')});
  A.deepEqual(result.overflow,[]);A(result.bottom<=2710);A.deepEqual(p.errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1});
