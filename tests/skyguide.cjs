'use strict';
const {launch,pageFor,root,path,fs}=require('./browser.cjs');
const A=require('node:assert/strict'),G=require('../src/sim.js');
const {Campaign:C,Pledge:P,Spire:S,Bonds:B,Sky,Armory:W,Relay:T}=globalThis;
const label=p=>p.map(i=>G.heroes[i].model).join(' × ');
const table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
function book(){
 const all=Array.from({length:64},(_,i)=>Sky.design(i));
 const notes=['# 零域战姬 7.0 · 双星天塔与搭档进化','',
 '[打开离线版](../零域战姬-双星天塔.html)　·　[一页图鉴](双星天塔图鉴.png)　·　[合击共铸手册](合击共铸手册.md)　·　[所有模式与按键](玩法与构建.md)　·　[测试记录](验证记录.md)','',
 '## 第一次进塔，先打出千纸葬星','',
 '1. 首页点[双星天塔](实机截图/170-双星天塔.png)，用 Grok 和千问。路线填 **468** 可重复走同一条路线。留空则随机生成。「今日路线」随本地日期更新。',
 '2. 选一张起始词条。想先熟悉操作就走稳行。每层大招和合击充满，生命、护盾在楼层之间继承。营地里可以切换攻守进化、双方流派、战术和终式。',
 '3. 按 **G** 打第一发合击，马上按空格冲刺，再按 **F** 换人。合击后 2.4 秒内换人会有追击，冲刺后迅速换人还会触发完美换人。两种条件任意满足一项即可打出融合技。触屏依次点合击、冲刺和后援头像。',
 '4. 让另一位主攻，等槽满再按 **G**。两发进化合击要在 16 秒内，带延长窗口的词条时为 26 秒。第二层「双星回路」换给尚未合击的队员会直接补满槽，等 3 秒冷却结束再按即可。看到合击键变成专属图标，就能接出[千纸葬星](实机截图/197-天塔终式.png)。',
 '5. 首领蓄力时，等换人键变金再按 **F**，打断蓄力并补满合击。开着自动合击时只要管走位、冲刺、换人和大招。追求挑战星时，留一次换人给金环。','',
 '每次登塔都会借用本队专属终式、进化羁绊和当前装备的融合技，营地还能切换四招通用终式。借用只在这次攀登生效。正式关卡需要在「双人编队 → 搭档进化」装备并保存。90 秒双星接力保持统一配置。','',
 '## 楼层、路线和奖励','',
 table(['时机','玩法'],[
 ['第 1 层前','起始词条三选一，全局有 3 次初始重抽。数字键 1、2、3 选牌，R 重抽。'],
 ['每 2 层','从 24 种词条中选 1 张，可叠到 3 级。重抽优先避开刚才的三张。'],
 ['每 5 层','挑战守门人，赢后选一件遗物。已选遗物不再出现。每过 10 层额外掉一件未收集的双人装备，收齐后换成星砂。'],
 ['第 20、30 层','镜界双王同时现身。高天阶会让所有守门层出现双王。'],
 ['每层选路','稳行过层回 8% 生命。险路敌人更强、额外陨石，分数翻倍，每层多得 1 星砂。每个守门营地可将累计 3 次险路折成 1 次重抽。'],
 ['第 30 层后','不足 12 星直接登顶结算。满 12 星可以见好就收，或领最后的词条和遗物，挑战天外王座。加赛失败仍算登顶。'],
 ['王座首胜','额外获得 16 星砂。通关的搭档永久解锁「王座回响」，专属终式会再触发一次已装备的融合技，保留换人的冷却计时。以后再击破也得 16 星砂。']
 ]),'',
 '每过 2 层得 1 星砂，新收集的天塔词条和遗物每件给 1 星砂。每对搭档首次打出专属终式得 6 星砂，每种融合武装首次实战得 3 星砂。局内[行囊](实机截图/174-流派组合.png)显示本局流派和藏品，永久图鉴在结算时更新。武装、熟练度、晶核和材料进入局外仓库。天塔单独计分，不增加普通关卡星级或首领连战纪录。','',
 table(['遭遇','通关要求','挑战星条件'],S.room.map(r=>[r.name,r.hint,r.id===7?'加赛专属奖励':r.star])),'',
 '在营地点「暂存回城」，或战斗中暂停再暂存。每个存档只保留一支登塔队，重新进入时从本层开头继续，上一层拿到的遗物、重抽余量和搭档配置都会保留。撤离结算会结束攀登。可从「作战记录」导出含营地的 JSON。在天塔大厅点最高分，进入[本机搭档榜](实机截图/201-搭档登塔榜.png)。近期战报可取回同一队伍和路线编号，重新从第一层开始。','',
 '## 四个天塔流派','',
 '每次选择本流派的词条或遗物，计数加 1。词条升级也计数。达到 5 层后同时保留 2 层效果。','',
 table(['流派','2 层','5 层'],S.families.map(f=>[f.name,f.small,f.large])),'',
 '先升连奏，合击和换人更频繁。喜欢让专属终式收尾就选星蚀，优先拿双面月和鸦色镜。经常被弹幕逼退时，选守望、极地之翼和冰甲。挑战高天阶时可以尝试追锋搭配天顶王冠。','',
 '## 24 个可叠加词条','',
 table(['流派','词条','每级效果'],S.boons.map(e=>[S.families[e.family].name,e.name,e.desc])),'',
 '## 16 件天塔遗物','',
 table(['流派','遗物','效果'],S.relics.map(e=>[S.families[e.family].name,e.name,e.desc])),'',
 '## 六档天阶','',
 '通过当前最高可选天阶的第 30 层，下一档对所有搭档开放。新规则与前面所有天阶叠加。下表的百分比相对天阶 0，得分另受星数、速度、险路与遗物影响。','',
 table(['天阶','新增规则','生命','伤害','得分'],S.laws.map((s,i)=>[i,s,'+'+i*25+'%','+'+i*10.5+'%','+'+i*22+'%'])),'',
 '## 默契与专属终式','',
 '交换首发共用同一份进度。换人、完美换人、合击、回旋终式和通关都能积累默契。普通战区的两位主角在 4、6 级选主流派，选完后才会打出进化合击。若想先看效果，进入[搭档进化](实机截图/160-搭档进化.png)选攻或守，再点试用。演武场会模拟一次未能自然触发的羁绊，练习不发奖励。','',
 table(['默契','阶段','获得'],Sky.steps.map((v,i)=>[v,Sky.ranks[i],['可在天塔借用，在演武场免费试招','本队专属第五招，装备后取代当前通用收尾','选攻或守，原羁绊每次触发都可追加进化效果，间隔 3.45 秒','进化间隔缩短到 2.35 秒，进化伤害提高 30%，守势额外获得 4 护盾和 3 能量'][i]])),'',
 '四招通用终式为连星、贯星、霜环和花火。每对搭档另有一招独有的收尾。新旧招式可免费切换，原合击九宫格、双方分支和羁绊效果继续生效。','',
 table(['搭档','专属终式','战斗效果'],P.list.map(q=>[label(q.pair),q.name,q.desc])),'',
 '在演武场点「九式对比 → [五招对比](实机截图/203-五招对比.png)」，保持当前搭档、流派、分支和配装，三种靶阵均可比较。表格按 9 秒连招总伤害排序，另列终式本身的伤害。王座回响计入装备与羁绊。选中一招，点「演示连招」会播放这套动作，点击「带回演武场」只会改变本次练习。护盾、治疗和控制请结合招式说明判断。', '',
 '## 56 种羁绊进化','',
 table(['搭档','原羁绊与触发条件','进攻','守护'],P.list.map(q=>{const e=B.list[q.key];return [label(q.pair),e.bond+' · '+e.passive,q.attack+' · '+q.a,q.defend+' · '+q.b]})),'',
 '## 64 个双人装备配方','',
 '在「搭档进化 → 装备融合」打开[融合图鉴](实机截图/194-融合图鉴.png)。横向选饰品，纵向选武装。点格子能预览或借用，键盘可用方向键移动。任意一件已拥有的双人武装配一件已拥有的双人饰品，花 8 星砂永久铸造这份配方。保留两件原装备、强化等阶和套装效果。配方全员共用，每对搭档分别决定是否启用。','',
 '武装决定攻击方式，饰品决定附加效果。I 阶基础威力 100%，武装每升一阶加 12 个百分点，饰品加 10 个百分点，两件 III 阶合计 144%。完美换人或合击后换人追击可触发一次，冷却 2.4 秒。','',
 table(['武装与饰品',...W.items.slice(8).map(e=>e.name)],W.items.slice(0,8).map(e=>[e.name,...all.slice(e.id*8,e.id*8+8).map(x=>x.name)])),'',
 table(['武装','主攻击','饰品','附加效果'],W.items.slice(0,8).map(e=>[e.name,all[e.id*8].main,W.items[e.id+8].name,all[e.id].mod])),'',
 '例如「逐风双刃 × 霜星链」合成霜印·风轮，十字风刃同时冰封周边、补盾。Grok 和千问配这套，选择「归藏」可以边换人边回复。拿下王座后，每次千纸葬星命中都会追加一轮风刃和冰封。','',
 '## 新增成就','',
 table(['成就','目标','晶核','材料'],C.BADGES.slice(40).map(q=>[q.name,q.desc,q.coins,q.metal])),''];
 const doc=notes.join('\n');
 A.equal(new Set(all.map(v=>v.name)).size,64);A(!/undefined|NaN|\[object Object\]/.test(doc));
 fs.writeFileSync(path.join(root,'天塔与搭档进化手册.md'),doc);
}

async function poster(){
 const browser=await launch();
 try{
  const p=await pageFor(browser,1920,3160);
  const metrics=await p.evaluate(async()=>{
    const style=document.createElement('style');
    style.textContent=`
    html,body{display:block!important;height:auto!important;overflow:visible!important;background:#090d20!important}
    #skyAtlas{position:static;inset:auto;overflow:visible;height:auto;width:1920px;color:#f6f8ff;font:25px/1.42 "Microsoft YaHei",Arial,sans-serif;background:#0d142c;padding:0 62px 32px;isolation:isolate;text-align:left}
    #skyAtlas *{font-family:inherit;letter-spacing:0;font-style:normal;line-height:1.4;text-shadow:none;box-sizing:border-box}
    #skyAtlas header{display:block;position:relative;inset:auto;isolation:isolate;margin:0 -62px;height:478px;padding:69px 88px 0;background:linear-gradient(0deg,#0d142c,transparent 30%),linear-gradient(100deg,#0e1232ef,#171336bf 31%,transparent 63%),var(--spire0) center 40% / cover}
    #skyAtlas header small{font-size:24px;color:#ffe6a1;letter-spacing:6px;font-weight:900}
    #skyAtlas header h1{margin:19px 0 18px;font-weight:1000;font-size:124px;letter-spacing:10px;line-height:1.09;color:#fff1cb;transform:skewX(-7deg);text-shadow:0 8px 30px #15112c}
    #skyAtlas header p{color:white;font-size:33px;margin:0 0 19px;font-weight:700}
    #skyAtlas header span{display:inline-block;background:#241e3ec2;border:1px solid #b1917044;border-left:5px solid #ffd688;color:#ffe79b;padding:10px 19px;font-size:24px;font-weight:700}
    #skyAtlas .ah{margin:36px 0 21px;display:flex;align-items:center;gap:22px}
    #skyAtlas .ah h2{font-weight:900;font-size:43px;color:#f7f7ff;letter-spacing:2px;margin:0;line-height:1.2}
    #skyAtlas .ah i{display:block;color:#f6cb7f;font:900 italic 44px/1 Arial}
    #skyAtlas .ah em{height:1px;flex:1;background:linear-gradient(90deg,#736d9d,#7ca2ca40)}
    #skyAtlas .ah small{font-size:25px;color:#afbfec}
    #skyAtlas .cards{display:grid;align-items:stretch;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
    #skyAtlas .tag{display:flex;align-items:center;gap:18px;padding:17px 15px 17px 18px;background:linear-gradient(100deg,#24234a,#192342);border:1px solid #91aaff30;border-radius:12px}
    #skyAtlas .tag i{display:block;width:115px;aspect-ratio:1;flex:none;background:var(--pic) var(--x) var(--y)/400% 400%;border-radius:21%}
    #skyAtlas .tag small{font-size:22px;color:#dbcffc;display:block;font-weight:660}
    #skyAtlas .tag h3{color:var(--color);font-size:34px;margin:0 0 5px;font-weight:900}
    #skyAtlas .tag p{font-size:22px;color:#eef5fc;line-height:1.42;margin:0}
    #skyAtlas .tag p span{font-size:19px;color:#ffb792;margin-right:6px}
    #skyAtlas .tag p span+span{color:#8eeaff;margin-left:16px}
    #skyAtlas .family{display:flex;flex-direction:column;padding:21px 23px 25px;border:1px solid #ffffff21;border-top:4px solid var(--color);border-radius:12px;background:linear-gradient(152deg,#21234a,#1a2544)}
    #skyAtlas .family b{font-size:32px;color:var(--color)}
    #skyAtlas .family p{display:flex;gap:12px;font-size:24px;margin:9px 0 0;color:white;line-height:1.38}
    #skyAtlas .family em{color:#facb75;white-space:nowrap;font-weight:800}
    #skyAtlas .family p:last-of-type{padding-bottom:16px}
    #skyAtlas .family div{margin-top:auto;border-top:1px solid #94adff50;color:#c2d1f5;font-size:22px;padding-top:14px;line-height:1.68}
    #skyAtlas .linkrow{padding:19px 25px;background:#1c2949;border-radius:12px;display:flex;align-items:center;gap:27px}
    #skyAtlas .linkrow b{display:block;font-size:32px;color:#acaafa;white-space:nowrap}
    #skyAtlas .linkrow small{font-size:23px;color:#d8e6ff}
    #skyAtlas .linkrow>span{color:#ffd679;font-size:35px;text-align:center}
    #skyAtlas .linkrow .piece{display:flex;gap:16px;align-items:center}
    #skyAtlas .piece i{width:85px;aspect-ratio:1;background:var(--pic) var(--x) var(--y)/400% 400%;border-radius:10px}
    #skyAtlas .piece b{color:white}
    #skyAtlas .linkrow aside{margin-left:auto;padding:5px 14px 5px 30px;border-left:1px solid #aecaff4f;color:#ffdd87;font-size:23px}
    #skyAtlas .linkrow aside b{display:block;color:#ffdd87;font-size:28px}
    #skyAtlas .prize{display:flex;align-items:center;gap:15px;background:linear-gradient(105deg,#22213f,#19243f);border-radius:13px;padding:17px}
    #skyAtlas .prize i{display:block;width:99px;flex:none;aspect-ratio:1;background:var(--pic) var(--x) var(--y)/400% 400%;border-radius:16%}
    #skyAtlas .prize b{display:block;font-size:26px;line-height:1.37;color:var(--color);margin-bottom:6px}
    #skyAtlas .prize p{color:#eef2ff;font-size:21px;margin:0;line-height:1.4}
    #skyAtlas footer{display:flex;align-items:center;justify-content:space-between;color:#bdcff7;padding:27px 0 0;font-size:22px}
    #skyAtlas footer b{color:#f3d692;letter-spacing:2px}
    `;
    document.head.append(style);
    const frame=document.createElement('div');frame.id='skyAtlas';
    const section=(i,title,desc)=>'<div class="ah"><i>0'+i+'</i><h2>'+title+'</h2><em></em><small>'+desc+'</small></div>';
    const tile=(id,src)=>'<i style="--pic:'+src+';--x:'+(id%4)*100/3+'%;--y:'+(Math.floor(id/4)%4)*100/3+'%"></i>';
    const deck=entries=>'<div class="cards">'+entries.join('')+'</div>';
    const team=Pledge.list.map(q=>'<article class="tag" style="--color:'+q.color+'">'+tile(q.key,'var(--spire'+(q.key<16?1:2)+')')+
        '<div><small>'+q.pair.map(i=>Sim.heroes[i].model).join(' × ')+'</small><h3>'+q.name+'</h3><p><span>攻</span>'+q.attack+'<span>守</span>'+q.defend+'</p></div></article>');
    const relics=Spire.relics.map(q=>'<article class="prize" style="--color:'+Spire.families[q.family].color+'">'+tile(q.id,'var(--spire3)')+'<div><b>'+q.name+'</b><p>'+q.desc+'</p></div></article>');
    const family=Spire.families.map(q=>{
      const d=Spire.boons.filter(e=>e.family===q.id).map(e=>e.name);
      return '<article class="family" style="--color:'+q.color+'"><b>'+q.name+'</b><p><em>2 层</em>'+q.small+'</p><p><em>5 层</em>'+q.large+'</p><div>'+d.slice(0,3).join('　')+'<br>'+d.slice(3).join('　')+'</div></article>';
    });
    const component=(id,kind)=>'<div class="piece">'+tile(id,'var(--regalia)')+'<div><small>'+kind+'</small><b>'+Armory.items[id].name+'</b></div></div>';
    frame.innerHTML='<header><small>ZERO DIVISION　 /　 TWIN SPIRE　 07</small><h1>双星天塔</h1><p>每 2 层选词条，每 5 层选遗物。<br>携 12 颗挑战星登顶，迎战天外王座。</p><span>G 合击　→　冲刺后按 F 换人　→　槽满再按 G 接终式</span></header>'+
      section(1,'搭档专属终式与羁绊进化','默契 6 解锁专属终式　 /　 18 选攻或守　 /　 48 强化羁绊')+deck(team)+
      section(2,'双人装备融合','8 件武装 × 8 件饰品　 /　 每份配方 8 星砂　 /　 初次实战返 3 星砂')+
      '<div class="linkrow">'+component(0,'武装 · 主攻击')+'<span>＋</span>'+component(11,'饰品 · 附加效果')+'<span>＝</span><div><b>霜印·风轮</b><small>十字风刃打击目标，冰封周边并补盾。</small></div><aside><b>王座回响</b>征服王座后，这对搭档的专属终式<br>会再放一次已装备的融合技。</aside></div>'+
      section(3,'四个流派与 24 个词条','每张词条可升至 3 级　 /　 遗物也计入流派层数')+deck(family)+
      section(4,'天塔遗物','同色表示同流派　 /　 每件限选一次　 /　 仅本轮有效')+deck(relics)+
      '<footer><span>首页 → 双人编队 → 搭档进化　　可免费试招与试用装备　　·　　天塔营地自动暂存</span><b>零域战姬　7.0</b></footer>';
    document.body.replaceChildren(frame);
    await Promise.all([...SPIREART,REGALIA].map(src=>{const i=new Image();i.src=src;return i.decode()}));await document.fonts.ready;
    return {height:frame.offsetHeight,overflow:[...frame.querySelectorAll('*')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.innerText.slice(0,59)),size:frame.querySelectorAll('article').length};
  });
  console.log(metrics);A.equal(metrics.size,48);A.deepEqual(metrics.overflow,[]);A.deepEqual(p.errors,[]);
  await p.locator('#skyAtlas').screenshot({path:path.join(root,'双星天塔图鉴.png')});
 }finally{await browser.close()}
}
book();poster().catch(e=>{console.error(e.stack.slice(0,666));process.exitCode=1});
