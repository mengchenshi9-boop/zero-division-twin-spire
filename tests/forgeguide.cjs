'use strict';
// Source of the book and one-page visual guide is the same ruleset shipped in the HTML.
const {launch,pageFor,root,path,fs}=require('./browser.cjs');
const A=require('node:assert/strict'),F=require('../src/forge.js'),W=require('../src/armory.js');
const G=require('../src/sim.js'),B=require('../src/bonds.js'),C=require('../src/campaign.js');
const model=id=>G.heroes[id].model, name=p=>F.lines[p].path.name;
const table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
function book(){
  const notes=['# 零域战姬 · 合击共铸手册','',
  '[打开游戏](../零域战姬-双星天塔.html)　·　[速查图](双星共铸图鉴.png)　·　[双人操作与基础羁绊](双星搭档手册.md)　·　[武器融合](流派与融合手册.md)　·　[完整玩法](玩法与构建.md)','',
  '## 先打出一次回旋终式','',
  '在「双人编队」选 Grok 和千问，打开[合击图谱](实机截图/112-合击九式.png)。Grok 选「事件视界 · 吞星」，千问选「墨海山河 · 行书」。点「演武场」就能满阶出招。','',
  '1. **Grok 主攻**　按 G。奇点·墨染在落点聚怪、吞掉子弹并回能，千问留下减速墨迹。','2. **千问接棒**　2.4 秒内按 F，千问追击。先冲刺再换人，还能触发完美换人。','3. **千问主攻**　等大约 3 秒，合击槽满时再按 G。泼墨·黑洞会铺墨池并用引力核心聚怪。三处落点连线引爆，出现「回旋终式」。触屏可直接点合击、头像、合击。','',
  '换掉一个流派再试。Grok 改为「赏金猎手 · 游击手」，主攻会变为[狩猎·墨染](实机截图/115-狩猎墨染.png)，用狙击追击强敌。换千问再放得到[泼墨·鹰眼](实机截图/116-反向回旋终式.png)。点图谱的「下一张未满」会自动寻找有待点亮的方向。','',
  '## 改造回旋终式','',
  '每对搭档有四招通用和一招专属。下面是通用改造路线。专属第五招达到 6 默契后装备，18 默契可选攻击与守护分支，48 默契可强化羁绊。28 招、64 份装备融合配方和王座回响详见[天塔与搭档进化手册](天塔与搭档进化手册.md)。','',
  '在「双人编队 → 合击图谱 → [终式改造](实机截图/148-终式改造.png)」点一招，再点「免费试招」。演武场自动打完一套连招，可以随时接管。每对搭档初始使用「连星」。本队双向点亮 1、4、9 格，分别能任选一招，依次花费 25、45、75 星砂。解锁立即保存。再点「装入编队」和「保存编队」即可带进正式关。交换首发共用解锁进度。','',
  table(['终式','适用情形','效果'],W.ends.map(e=>[e.name,e.role,e.desc])),'',
  '[贯星追击](实机截图/150-贯星追击.png)　·　[霜环清弹](实机截图/152-霜环清弹.png)　·　[花火绽放](实机截图/154-花火绽放.png)　·　[战间切换](实机截图/156-战间更换终式.png)','',
  '演武场可临时改成任意终式，九式对比也会用你选的那一招。实战在远征过境、连战补给、无尽变奏选择「改流派」后，能换成这组搭档已解锁的终式。改动仅本局有效。回顾八式破阵时每战都保留开阵那一刻的终式。双星接力统一使用「连星」。','',
  '## 短时间内找到适合的打法','',
  '在演武场点[九式对比](实机截图/144-九式对比.png)，用密集阵、首领靶、环形阵比较 18、1、30 个目标。排位按当前主攻、A/B 分支位置、战术和双人配装计算。点任意一式看正反招式、伤害分项，点[演示连招](实机截图/146-连招实演.png)能看完整九秒动作。移动、换人或出招即可接管。选「带回演武场」只改变本次试用草稿。','',
  '每个候选方案都运行独立的战斗模拟。约第 0 秒按 G、第 1 秒按 F、第 3.33 秒再次按 G，余下时间让持续效果结算。固定满级攻击被动和随机序列，自动武器与敌人攻击关闭。总分包含基础与流派合击、追奏复刻、回旋终式、换人追击和双人装备词条伤害，不计回血、控制、生存、常驻羁绊和普通技能。真实作战还受走位、等级、首领减伤和技能循环影响。','',
  '## 实战进化时间表','',
  table(['时机','获得的能力'],[
   ['出击','组队基础合击和羁绊，双人武装、饰品和两枚词条。首发与后援的本命武器各占一格。'],
   ['4、6 级','依次为首发和后援选择流派，集齐后开启双星融合。出战者定主招，另一人定附加效果。每次换人都对调。'],
   ['7 级起','满足条件时可以融合武器，与合击进化同时生效。'],
   ['10 级','选择追奏、守奏或轮舞。追奏的复刻继承出手时的配方，不会再触发回旋或刷新追击。'],
   ['15、17 级','分别选择二阶分支。一人完成时为二阶融合，双方完成后为终阶融合。每次生成的 A/B 结构会改变主攻与附加招式。'],
   ['局中改流派','双方完成二阶并选好战术后，在[过境](实机截图/122-过境重铸.png)、[连战补给](实机截图/125-连战补给.png)或无尽变奏时改选。不变更现有武器、融合或遗物。改主流派会清空该流派的技能进度，只改分支保留进度。'],
   ['首领连战、满配试炼','直接使用双人编队里的流派和分支，开局合击满槽。演武场、练习和试炼不写正式战绩。'],
   ['90 秒双星接力','比赛配装由接力规则决定，同样有流派合击。固定赛制不使用仓库双人装备和词条，不给图谱星砂。']
  ]),'',
  '一般实战中合击最短间隔 3 秒，需要重新充满。16 秒内换另一人主攻并再放一次进化合击就能触发回旋。移动、终结技和追击都可以穿插。过境、转场会清空上一次合击的接招窗口。','',
  '## 双人装备与星砂','',
  '在「双人编队 → 装备词条」同时选择一件武装、一件饰品和两条不同词条。装备收藏和等阶全队共享。每一对单独保存预设流派、分支、战术、装备和词条，交换首发共享设置。自动合击开关全队通用。常规装备和开局词条仍然生效。首发本人影响正式作战的开局熟练度。','',
  '初始有掠风、凝雪两套和 8 星砂。单件铸造花费 8，升到 Ⅱ、Ⅲ 阶分别消耗 6、12 星砂。铸造、升阶立即保存。未拥有的单件和整套可在演武场暂借，缺少的部件按 Ⅰ 阶计算。试穿不扣星砂，也不会把装备带到正式关卡。','',
  '正式双人每过一关、远征每过一境、连战每胜两位首领、正式无尽每两轮首领，获得 4 星砂和一件未拥有的双人装备。集齐后单件掉落改发 3 星砂。每 5 次完美换人和每次回旋终式都各加 1 星砂，每种最多加 3。通关后接无尽，只结算新增部分。','',
  '首次点亮一个主攻方向获得 2 星砂。同一组合九式全双向额外获得 15 星砂。每张配方可分局完成，撤离也结算已经释放的方向。换分支会改变效果，图谱以两人的主流派和主攻顺序收录。','',
  table(['套装','武装','饰品','两件套效果'],W.sets.map(({name,desc},i)=>[name,W.items[i].name,W.items[i+8].name,desc])),'',
  table(['装备','Ⅰ 阶','Ⅱ 阶','Ⅲ 阶'],W.items.map(({name,id})=>[name,...[1,2,3].map(j=>W.description(id,j))])),'',
  '## 双人词条','',
  table(['词条','效果'],W.signs.map(x=>[x.name,x.desc])),'',
  '## 推荐搭配','',
  '- **频繁换人清场**　掠风套装和轮舞，带抢拍与续曲。合击后冲刺换人再冲刺，一次接棒触发完美、追击和旋刃。','- **硬吃弹幕**　凝雪套装和守奏，带护航与临界。完美换人积攒护盾，合击时把现有护盾转为额外冰爆威力。','- **反击首领**　霆光套装带破绽和折返。金环亮起再换人，打断、补炮、充满合击。','- **回旋爆发**　蚀夜套装带压轴和连环。利用 26 秒窗口换另一人再合击，落点连线后追加星核爆裂。','',
  '## 八式破阵','',
  '点「首领连战 → 双人编队」确认搭档，另选「八式破阵」。普通双人连战也保留。挑战中首领生命提高 78%，护阵存在时承受 18% 伤害且生命最低 50%。等首领出现后用未使用的配方合击，下一战必须换另一位主攻破阵。金环反击可以打断蓄力、清弹并充能，破阵仍需合击。','',
  '每一战系统推荐剩余配方，优先未点亮的组合。点击「改流派」从[未划线的配方](实机截图/126-破阵选式.png)中手选。只换首发、反转方向或调整 A/B 无法重复使用同一配方。每胜一位首领额外得 1 星砂。每对首次全胜再得 16 星砂与八芒光环。','',
  '从首页「作战记录」点击破阵记录，向下看[逐战回顾](实机截图/142-破阵回顾.png)。点任意一式带回当时的主攻、流派、战术和可用配装，或直接载入结算流派。只打开草稿，确认保存后才覆盖当前编队。保存的是招式和装备选择，装备使用仓库现有等阶。','',
  '## 流派分工','',
  '每行前两列给出主攻和附加效果。A、B 分支分别列出「主攻变化 / 作为后援时的变化」。',''];
  for(let i=0;i<8;i++){
    notes.push('### '+model(i),'',
      table(['流派','主攻','后援','A 分支','B 分支'],F.lines.slice(i*3,i*3+3).map(x=>[x.path.name,x.lead[0],x.aid[0],...x.path.forks.map((f,j)=>f.name+' · '+x.lead[j+1]+' / '+x.aid[j+1])])),'');
  }
  notes.push('## 全部 28 对搭档的 252 张配方','',
    '每格由一对主流派确定。每行前一个招式由左边的战姬主攻，后一个由右边的战姬主攻。招式名可全文搜索。每个方向还可用 AA、AB、BA、BB 四套分支，主攻和附加效果见上表。','');
  const codes=new Set(),names=new Set();
  for(const q of B.list){
    const [a,b]=q.pair;
    const rows=Array.from({length:9},(_,j)=>{
      const v=F.preview(q.pair,[Math.floor(j/3)*2,j%3*2]),r=F.reverse(v);
      codes.add(v.code);names.add(v.name);names.add(r.name);
      return [name(v.front),name(v.back),v.name,r.name];
    });
    notes.push('### '+String(q.id+1).padStart(2,'0')+'　'+model(a)+' × '+model(b),'',
      '**基础合击「'+q.name+'」**　'+q.desc+'　**羁绊「'+q.bond+'」**　'+q.passive,'',
      table([model(a)+' 流派',model(b)+' 流派',model(a)+' 主攻',model(b)+' 主攻'],rows),'');
  }
  A.equal(codes.size,252);A.equal(names.size,504);
  notes.push('## 双人成就','',
   table(['成就','目标','晶核','材料'],C.BADGES.slice(32,40).map(b=>[b.name,b.desc,b.coins,b.metal])),'');
  const text=notes.join('\n');
  A(!/undefined|\[object Object\]|NaN/.test(text));
  fs.writeFileSync(path.join(root,'合击共铸手册.md'),text);
  console.log('Guide written',codes.size,names.size);
}
async function poster(){
  const b=await launch();
  try{
    const p=await pageFor(b,1920,2790);
    const info=await p.evaluate(async()=>{
      const chart=document.createElement('div');chart.id='hand';
      const css=document.createElement('style');
      css.textContent=`
        html,body{display:block!important;position:static!important;background:#0d182e!important;overflow:visible!important;height:auto!important}
        #hand{isolation:isolate;width:1920px;color:#f6faff;padding:55px 65px 42px;font:24px/1.5 "Microsoft YaHei",Arial,sans-serif;background:radial-gradient(ellipse at 90% 5%,#38265278,transparent 45%),radial-gradient(ellipse at 0 0,#154269,transparent 55%),#0c182e}
        #hand *{position:static;font-style:normal;letter-spacing:0;line-height:1.4;text-shadow:none;font-family:inherit;box-sizing:border-box}
        #hand .story{position:relative;isolation:isolate;background:linear-gradient(107deg,#16274e,#35295a);border:2px solid #8fc4ff70;border-radius:24px;padding:38px 48px 37px;overflow:hidden}
        #hand .story:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(95deg,#142546 12%,#142546ee 31%,#14254613 55%,transparent 73%),linear-gradient(0deg,#091837aa,transparent 46%)}
        #hand .hero{position:absolute;z-index:-2;width:921px;height:100%;right:290px;top:0;background:var(--pilotArt4) 68% 27% / 162% auto no-repeat}
        #hand .hero.right{right:0;width:620px;clip-path:polygon(16% 0,100% 0,100% 100%,0 100%);background:var(--pilotArt5) 77% 24% / 205% auto no-repeat}
        #hand .story h1{font-weight:900;font-size:81px;letter-spacing:5px;line-height:1.3;color:#fff;margin:11px 0 14px}
        #hand .story p{color:#d5ecff;font-size:25px;font-weight:600;margin:0;width:810px}
        #hand .story small,#hand footer b{font:italic 800 24px Bahnschrift,Arial;letter-spacing:4.1px;color:#87eaff}
        #hand .story aside{display:flex;position:absolute;right:29px;bottom:29px;gap:42px;background:#0d1d39be;border:1px solid #b1c9dd5b;border-radius:14px;padding:13px 25px}
        #hand .story aside strong{font:italic 900 42px Bahnschrift,Arial;display:inline-block;color:#ffdf7e;margin-right:12px}
        #hand .story aside span{font-weight:850;display:flex;align-items:center}
        #hand h2{display:flex;align-items:center;font-size:40px;font-weight:850;margin:37px 0 20px;gap:19px;color:white}
        #hand h2 small{display:block;letter-spacing:1px;color:#6febff;font:italic 900 34px Bahnschrift,Arial;border-right:3px solid #75d7ff80;padding-right:17px}
        #hand h2 span{color:#a9cbed;font-size:23px;margin-left:auto;font-weight:530}
        #hand .pair,#hand .sets,#hand .signs,#hand .acts{display:grid;grid-template-columns:1fr 1fr;gap:17px}
        #hand .pair{grid-template-columns:1fr 1.08fr}
        #hand .table,#hand .jump,#hand .suit,#hand .sign,#hand .act1{background:linear-gradient(118deg,#1e3557,#14243f);border:1.6px solid #79b3dd58;border-radius:15px}
        #hand .table{background:#0b1b39a8;padding:12px 22px 23px;display:grid;grid-template-columns:1fr repeat(3,1.65fr);grid-template-rows:.74fr repeat(3,1fr);align-items:stretch;gap:12px}
        #hand .cell{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:3px;font-size:24px;border-radius:9px;border:1px solid #93c2f341;background:#223a5dc2;padding:11px 3px}
        #hand .cell b{font-size:28px}#hand .cell small{font-size:22px;font-weight:660;color:#c1d3ef}#hand .cell.hot{background:linear-gradient(108deg,#634e40,#362945);border-color:#ffce75}#hand .cell.hot b{color:#ffdf7e}
        #hand .headIcon,#hand .cross{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#b5c9ed;font-size:22px;font-weight:700;gap:6px}
        #hand .headIcon.top{flex-direction:row;gap:9px}#hand .headIcon .artIcon{width:51px;height:51px;border-radius:9px}
        #hand .headIcon.top{color:#d8b7fc}#hand .headIcon.left{color:#ffda99}
        #hand .jump{padding:16px 29px;background:linear-gradient(125deg,#1e3151,#22294f);display:flex;flex-direction:column;justify-content:center;gap:10px}
        #hand .jump>div{display:flex;gap:22px;align-items:center;padding-block:15px}#hand .jump>div+div{border-top:1px solid #8bbfff46}
        #hand .jump i{width:88px;text-align:center;font:italic 900 49px Bahnschrift,Arial;flex:none;color:#80e0ff}
        #hand .jump b{display:block;color:#ffdd8d;font-weight:800;font-size:30px}
        #hand .jump p{color:#e0ecff;font-size:24px;margin:4px 0 0}
        #hand .armIcon{width:110px;box-shadow:inset 0 0 0 1.6px var(--tone);border-radius:12px}
        #hand .suit{display:flex;align-items:center;gap:22px;padding:19px 22px;min-height:216px;background:linear-gradient(115deg,color-mix(in srgb,var(--tone) 12%,transparent),transparent 76%),#132441}
        #hand .artPair{display:flex;gap:9px;align-items:center}#hand .suit b{color:var(--tone);font-size:29px;font-weight:900}
        #hand .suit p{font-size:23px;color:#e3eeff;margin:5px 0}#hand .suit p small{font-size:22px;color:#b3cfee;font-weight:700}
        #hand .suit .setFx{display:block;border-top:1px solid #bbdcff42;padding-top:6px;margin-top:7px;color:var(--tone);font-size:23px;font-weight:650}
        #hand .signs{grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
        #hand .sign{display:flex;flex-direction:column;gap:7px;min-height:146px;padding:17px 20px}#hand .sign b{color:var(--tone);font-size:28px}
        #hand .sign p,#hand .act1 p{margin:0;color:#d9e8ff;font-size:23px}
        #hand .acts{grid-template-columns:repeat(3,minmax(0,1fr))}#hand .act1{padding:18px 24px;background:linear-gradient(122deg,#253861,#192540)}
        #hand .act1 b{font-size:28px;display:block;margin-bottom:6px;color:#ffe5a0}
        #hand .endlist{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
        #hand .endbox{padding:21px;background:linear-gradient(117deg,color-mix(in srgb,var(--tone) 11%,#1d2b4c),#172544);border:1.7px solid color-mix(in srgb,var(--tone) 45%,transparent);border-radius:16px}
        #hand .endbox b{font-size:30px;color:var(--tone)}
        #hand .endbox p{font-size:24px;color:#e3efff;margin:8px 0 0}
        #hand footer{display:flex;align-items:center;justify-content:space-between;padding-top:21px;margin-top:35px;border-top:2px solid #80b8ff61;font-size:23px;color:#bdceea}
      `;document.head.append(css);
      const header=(n,title,tip)=>'<h2><small>'+n+'</small>'+title+'<span>'+tip+'</span></h2>';
      const pic=i=>'<i class="armIcon" style="--gx:'+i%4*100/3+'%;--gy:'+Math.floor(i/4)*100/3+'%"></i>';
      const box=(i,top)=>{
        const h=Math.floor(i/3);
        return '<div class="headIcon '+(top?'top':'left')+'"><i class="artIcon" style="--sheet:var(--path'+(h>>2)+');--x:'+(i%3)*100/3+'%;--y:'+(h%4)*100/3+'%"></i>'+Forge.lines[i].path.name+'</div>';
      };
      const pair='<div class="pair"><div class="table"><div class="cross">千问 →<br>Grok ↓</div>'+[15,16,17].map(i=>box(i,true)).join('')+
        [12,13,14].map(i=>box(i,false)+[15,16,17].map(j=>{
          const v=Forge.recipe(i,j);
          return '<div class="cell'+(i===13&&j===16?' hot':'')+'"><b>'+v.name+'</b><small>'+Forge.reverse(v).name+'</small></div>';
        }).join('')).join('')+'</div><div class="jump">'+[
          ['G','Grok 主攻　奇点·墨染','「事件视界」聚怪，千问的「墨海山河」在落点铺下减速墨迹。'],
          ['F','换人追击　千羽回书','2.4 秒内换人，纸鹤穿过爆心。先冲刺再换人，还能触发完美换人。'],
          ['G','千问主攻　泼墨·黑洞','16 秒内再合击，墨池叠加引力核心，回旋终式向心引爆。演武场约 3 秒充满。']
        ].map(x=>'<div><i>'+x[0]+'</i><div><b>'+x[1]+'</b><p>'+x[2]+'</p></div></div>').join('')+'</div></div>';
      const sets='<div class="sets">'+Armory.sets.map((s,i)=>'<div class="suit" style="--tone:'+s.color+'"><div class="artPair">'+pic(i)+pic(8+i)+'</div><div><b>'+s.name+'　·　'+Armory.items[i].name+' ＋ '+Armory.items[8+i].name+'</b><p><small>武装　</small>'+Armory.description(i,1)+'</p><p><small>饰品　</small>'+Armory.description(i+8,1)+'</p><span class="setFx">两件　'+s.desc+'</span></div></div>').join('')+'</div>';
      const signs='<div class="signs">'+[0,1,6,15,2,3,4,11,5,9,10,13,7,14,8,12].map((n,i)=>'<div class="sign" style="--tone:'+['#87e6ff','#93ffde','#ffcf98','#dbbcff'][i>>2]+'"><b>'+Armory.signs[n].name+'</b><p>'+Armory.signs[n].desc+'</p></div>').join('')+'</div>';
      const ends='<div class="endlist">'+Armory.ends.map(e=>'<div class="endbox" style="--tone:'+e.color+'"><b>'+e.name+'　/　'+e.role+'</b><p>'+e.desc+'</p></div>').join('')+'</div>';
      const acts='<div class="acts">'+[
        ['演武场　/　免费试招','可借用一整套装备。点击「九式对比」，在密集阵、首领靶、环形阵测试，观看连招或直接接管。'],
        ['三境远征　/　边走边改','4、6 级选流派，10 级选战术，15、17 级二阶进化。双方完成后，过境可改流派，每境掉落双人装备。'],
        ['首领连战　/　八式破阵','满配打八位首领。选破阵挑战，每战换不同配方并交替主攻。战报可以把任一招带回编队。']
      ].map(([a,b])=>'<div class="act1"><b>'+a+'</b><p>'+b+'</p></div>').join('')+'</div>';
      chart.innerHTML='<div class="story"><i class="hero"></i><i class="hero right"></i><small>ZERO DIVISION　 /　 DUO　07</small><h1>双星共铸</h1><p>前场决定主招，后援改变落点效果。<br>同一对搭档，换人再合击就能接出回旋终式。</p><aside><span><strong>28</strong>对搭档</span><span><strong>252</strong>张配方</span><span><strong>504</strong>种主攻</span></aside></div>'+
        header('01','Grok × 千问　九式图谱','上行 Grok 主攻　·　下行千问主攻　·　触屏点合击与后援头像')+pair+
        header('02','八套双人装备','同套激活额外效果　·　表内为Ⅰ阶　·　铸造 8 星砂，升阶 6 / 12')+sets+
        header('03','十六枚双人词条','任意选两枚　·　交换首发共享预设')+signs+
        header('04','四种通用终式','合击图谱 → 终式改造　·　双向 1 / 4 / 9 格　·　任选 25 / 45 / 75 星砂')+ends+
        header('05','三种玩法','正式无尽每次变奏也能改流派和已解锁的终式')+acts+
        '<footer><span>首页 → 双人编队　　合击图谱 / 装备词条 / 换人教学　　·　　专属第五招见《双星天塔图鉴》</span><b>零域战姬　7.0</b></footer>';
      document.body.replaceChildren(chart);
      await Promise.all([ART[4],ART[5],REGALIA,...SKILLS].map(src=>{const img=new Image();img.src=src;return img.decode()}));
      await document.fonts.ready;
      return {height:chart.clientHeight,overflow:[...chart.querySelectorAll('div,h2,p,span,footer')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(x=>x.innerText.slice(0,30))};
    });
    console.log(info);A.deepEqual(info.overflow,[]);A.deepEqual(p.errors,[]);
    await p.locator('#hand').screenshot({path:path.join(root,'双星共铸图鉴.png')});
  }finally{await b.close()}
}
book();poster().catch(e=>{console.error(e.stack?.slice(0,720));process.exitCode=1});
