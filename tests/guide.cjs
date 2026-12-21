'use strict';
// Regenerate player reference sheets from the same data and demo driver as the release.
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const C=require('../src/campaign.js'),R=require('../src/resonance.js'),S=require('../src/sim.js');
const T=require('../src/relay.js'),P=require('../src/coach.js'),{run}=require('./coach.cjs');
const root=path.resolve(__dirname,'..');
const ui=fs.readFileSync(path.join(root,'src/res-ui.js'),'utf8');
const notes=Array.from(ui.split('const echoNotes=[')[1].split('];')[0].matchAll(/'([^']+)'/gu),m=>m[1]);
A.equal(notes.length,R.paths.length);
function publish(name,lines){
  const t=lines.join('\n')+'\n';
  A(!/undefined|NaN|\[object Object\]/.test(t));
  fs.writeFileSync(path.join(root,name+'.md'),t,'utf8');console.log('Wrote',name,t.length);
}
function table(header,rows){
  A(rows.every(r=>r.length===header.length));
  return [header,header.map(()=>'---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
}
const hero=id=>S.heroes[R.paths[id].hero].model;
const arms=q=>S.items[q.a].name+' → '+S.items[q.b].name;
const short=q=>R.words[q.i]+' → '+R.words[q.j];
const guide=['# 零域战姬 · 流派与融合手册','',
  '[返回玩法](玩法与构建.md)　·　[一张图速查](流派图鉴.png)　·　[冠冕三星配装](冠冕三星配装.md)','',
  '## 开一局试试','',
  '新档可以直接从「流派进化」点选 A、B 分支满配试玩。想看两名战姬并肩出手，就去「战姬回响」选一位伙伴，点「合击试玩」后按 Q。正式战斗要先用同一条流派的两个分支各取胜一次，其他角色再借用它的回响。','',
  '1. **黑洞清弹**。Grok 选「事件视界 · 吞星」。引着敌群绕圈，把精英留在奇点旁。优先双枪配陨星，黑洞吸走弹幕时贴近输出。想追求连续爆炸，再试「坍缩」。',
  '2. **冲刺冻结**。DeepSeek 选「踏浪鲸歌」。先把敌群拉成长线，等冲刺就绪再穿过整列。轨炮与冰环同时升到 2 级后融合。进入无尽，追踪「幻影步」搭配「星门迁跃」。',
  '3. **合击回能**。千问选「墨海山河」，借豆包的「全明星」。让首领在墨池边转身，利用回响补充能量，等它重新靠近再开大。','',
  '![协同终结](实机截图/42-双人作战.png)','',
  '## 八人专属进化','',
  '普通战区 4 级选流派，7 级起可融合，15 级选分支。二阶后每次融合出招给共鸣技充 1 格，推荐武器组合正反两个方向都充 2 格。满 6 格并结束冷却后，下一次专属技能会触发共鸣技。下面每条的「借招」指另外一名战姬装备这项回响后，每 9 秒触发的效果。',''];
for(const [h,u] of S.heroes.entries()){
  guide.push('### '+u.model+' · '+u.name,'',
    '**'+u.skill+'**　'+u.skillDesc+'　**终结技 · '+u.ult+'**　'+u.ultDesc+'　**协同终结 · '+R.together[h]+'**','');
  for(const p of R.guide(h)){
    const f=R.finales[p.id],q=R.find(u.weapon,p.partner);
    A(q);
    guide.push('#### '+p.name+'　'+p.role,'',p.desc+p.tip,'',
      '- **A · '+p.forks[0].name+'**　'+p.forks[0].desc,
      '- **B · '+p.forks[1].name+'**　'+p.forks[1].desc,
      '- **融合 · '+q.name+'**　'+arms(q)+'。'+q.desc,
      '- **共鸣 · '+f.name+'**　'+f.desc,
      '- **借招**　'+notes[p.id],'');
  }
}
const a=R.find('twin','nova'),b=R.find('nova','twin');
guide.push('## 110 种定向融合','',
  '第一件决定轨迹，第二件决定攻击效果。实际用过的配方才计入收集。四个武器位最多组成两组，原武器同时保留。同一件武器不能同时接入两组。','',
  '- **'+a.name+'**　'+arms(a)+'。'+a.desc,
  '- **'+b.name+'**　'+arms(b)+'。'+b.desc,'',
  table(['局内武器','放在第一位','放在第二位','觉醒所需被动'],R.ids.map((k,i)=>[S.items[k].name,R.emitters[i],R.payloads[i],S.items[k].pair])),'',
  '收集进度看「流派进化 → 技能融合」。暂停可以改配方。两件武器都至少 2 级即可发动，一起达到 3 级、5 级、觉醒时依次升阶。','',
  table(['已收录配方','新能力'],R.badges.map((n,i)=>[n,['每局可重组两次','每局可重组三次','每次换场补两次，最多三次','无限重组'][i]])),'',
  '### 按第一件武器查找配方','');
for(const [i,k] of R.ids.entries()){
  const rows=R.pairs.filter(q=>q.i===i).map(q=>[S.items[q.b].name,q.name,q.desc]);
  A.equal(rows.length,10);
  guide.push('#### '+S.items[k].name,'',table(['第二件武器','融合技','出招效果'],rows),'');
}
guide.push('## 无尽变奏','',
 '从战区胜利页进入正式无尽。首领倒下时选择变奏。最近两轮出现过的候选会暂时避开。想要特定组合，先从「流派进化 → 专属进化 → 变奏图鉴」追踪，再依次拿到两项。','',
 '每轮会给一个目标。完成后，下次选择时可以保留原有的一项，再补一项。带着组合打倒下一名首领，结算时收录。16 项变奏两两组合，共 120 组，顺序不限。每组首次收录送 40 晶核和 4 份材料。','',
 '轮换目标包括'+R.goals.map(k=>k.name+' '+k.need+' '+k.unit).join('、')+'。','',
 table(['变奏','战斗效果'],R.surges.map(k=>[k.name,k.desc])),'',
 '### 可以先追踪的四组','',
 '- **双面回路 × 共鸣狂想**　每次正向融合会带一次反向效果，还能更快攒满共鸣。记得先选二阶分支。',
 '- **幻影步 × 星门迁跃**　用缩短冷却的冲刺来回布置星门，聚怪以后再换方向。',
 '- **零时超频 × 无相护盾**　提高融合频率，同时利用融合清弹并补盾。两组融合都装上更稳。',
 '- **超新星 × 应急播报**　有能量就开大，先回血清弹，结束时再打两轮星爆。','',
 '![变奏试玩](实机截图/75-双变奏试玩.png)','',
 '## 双星接力','',
 '选一名容易贴近首领的战姬首发，一名擅长爆发的战姬接棒。金色提示出现时按 F 或点替补头像，接着开大。普通换人也能合击，但若刚换过人就碰上预警，只能靠冲刺躲招。90 秒击破为一星，至少 3 次完美且无漏防再得一星，48 秒内取胜另得一星。可分局补齐。','',
 table(['战场规则','应对方式'],T.stages.map(k=>[k.name,k.desc])),'',
 '首领生命降到约三分之二和三分之一时各选一次接力强化。','',
 table(['强化','效果'],T.boosts.map(k=>[k.name,k.desc])), '',
 '![接力反击](实机截图/60-接力反击.png)');
publish('流派与融合手册',guide);

const {profiles}=require('../src/corona.js');
const rows=R.paths.flatMap(p=>[0,1,2].map(t=>run(p.id,t)));
A.equal(rows.length,72);
A(rows.every(r=>r.state==='win'&&r.flags===7));
const d=P.profile(rows[0]);
const times=q=>q.time.toFixed(2)+' 秒';
const badges=['外圈顺时针','内圈顺时针','内圈逆时针'];
const source=r=>hero(r.echo)+' · '+R.paths[r.echo].name;
const manual=['# 冠冕挑战 · 72 场三星配装','',
  '[返回玩法](玩法与构建.md)　·　[流派与融合手册](流派与融合手册.md)　·　[流派图鉴](流派图鉴.png)','',
  '从「流派进化 → 冠冕挑战」选角色、流派和首领，再点「三星演示」。先看落脚位置，再点「接手练习」。新档也能借用演示装备。取胜后若想拿正式奖励，回到挑战页用自己的进度出击。','',
  '![冠冕配装对照](实机截图/69-冠冕配装.png)','',
  '## 看一局就能练的动作','',
  '1. 护盾亮起，先踩最近的光印。远一点的印用冲刺赶路，剩最后一座时留意脚下的预警。',
  '2. 破盾回满能量，立即开大。沿表里所列方向绕首领移动，红线即将命中时用冲刺穿过。内圈贴得更近，外圈给转向多留一点空间。',
  '3. 亮盾后重新踩印。已经够速通星却容易受伤时，下一局优先躲招。三颗星可以分局取得。','',
  table(['首领','盾次数 × 每次光印','破盾输出时间','总时限','速通上限','免复活受伤上限','每颗新星奖励'],profiles.map((k,i)=>[
    R.crowns[i]+' · '+R.bosses[i],k.shields+' × '+k.nodes,k.open+' 秒',k.time+' 秒',k.par+' 秒',k.limit+' 次',(100+40*i)+' 晶核、'+(8+4*i)+' 材料'
  ])),'',
  '每位战姬有 3 条流派，每条流派按初冕、辉冕、极冕依次推进。击破、速通、少受伤且未复活各得一星。个人拿到 1、7、18 星时可换星冠外观。','',
  '## 统一借用的装备','',
  '- **成长**　'+C.TALENTS.length+' 项核心全满，当前角色熟练度 10 级。标准难度，无契约。',
  '- **套装**　'+C.SETS[3].set+'四件，'+C.SETS[3].names.join('、')+'。四件均为传说 +8，附加词条均为「'+C.CARTRIDGES[rows[0].mod][0]+'」。',
  '- **初始词条**　'+d.signs.map(i=>C.SIGILS[i].name).join('、')+'。',
  '- **回响**　演示借用已解锁协同终结的回响。正式出战想配同样效果，需让对应搭档在该流派的两个分支都通关。',
  '- **配方**　表中给出第一组定向融合，在战前追踪即可。模式会补满其他武器、被动和第二组融合，战斗中不用再升级。','',
  '## 按难度查演示记录','',
  '下表由当前游戏的战斗逻辑逐帧跑完 72 场演示生成。以固定随机种子 152、每秒 60 步模拟，演示只给移动、冲刺和终结技输入。所有场次均在同一局达到三星。用时按游戏内时间计，受伤为判定次数。数字只代表这套借用配装与走位，正式作战可能不同。',''];
for(const [tier,k] of profiles.entries()){
  const batch=rows.filter(r=>r.tier===tier);
  const best=batch.reduce((a,b)=>b.time<a.time?b:a),stable=batch.reduce((a,b)=>b.hit<a.hit||b.hit===a.hit&&b.time<a.time?b:a);
  const label=r=>hero(r.id)+'「'+R.paths[r.id].name+' · '+R.paths[r.id].forks[r.side].name+'」';
  manual.push('### '+R.crowns[tier]+' · '+R.bosses[tier],'',
    k.info+' 演示中最快的是 '+label(best)+'，用时 '+times(best)+'。受伤最少的是 '+label(stable)+'，受伤 '+stable.hit+' 次。','',
    table(['战姬','流派','二阶','第一组融合','回响','走位','用时','受伤'],batch.map(r=>[
      hero(r.id),R.paths[r.id].name,(r.side?'B':'A')+' '+R.paths[r.id].forks[r.side].name,short(R.pairs[r.pair]),source(r),badges[r.style],times(r),r.hit
    ])),'');
}
manual.push('![演示中的走位](实机截图/70-三星演示.png)','',
  '## 换成自己的配置','',
  '先对照「三星演示」里显示的持有状态。移速和冲刺冷却影响踩印顺序，优先保证轻装滑步。来不及破盾时，先把路线走短。破盾后伤害不够，确认追踪武器顺序、回响和杀意词条。伤害足够就把冲刺留给交叉线。','',
  '配置可以保存在「专属进化 → 保存流派配装」。演示中临时借用的物品不会进入背包。');
publish('冠冕三星配装',manual);
console.log('PASS',rows.length,'runs,',rows.reduce((n,k)=>n+R.countBits(k.flags),0),'stars,',R.pairs.length,'recipes');
