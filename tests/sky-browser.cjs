'use strict';
const {launch,pageFor}=require('./browser.cjs');
const A=require('node:assert/strict'),C=require('../src/campaign.js');
const {driver}=require('./team-browser.cjs');
const {frame,seek}=require('./showcase.cjs');
const gallery=process.argv.includes('gallery');
async function spirePilot(page,video=false){
  await driver(page,video);
  await page.evaluate(()=>{
    const play=demoControls;
    window.demoControls=g=>{
      if(g.forgeLab)return {x:0,y:0};
      const p=play(g),c=g.band,t=g.tower;
      if(!t)return p;
      if(t.room.id===3&&t.count===1){
        const acted=c.byHero[c.active]>t.by[c.active];
        p.tag=acted&&g.t>=c.ready;p.joint=!acted&&c.link>=100;
      }
      if(t.target){
        p.x=t.target.x-g.p.x;p.y=t.target.y-g.p.y;
        p.dash=Math.hypot(p.x,p.y)>6&&!g.p.dashCd;
      }
      return p;
    };
  });
}
async function verify(page){
  const q=await page.evaluate(()=>[...document.querySelectorAll('#box,#alloyDialog,.alloyGrid,.duoBoard,.rankHeader,.spireRank,.shelfTabs,#atlasSlot,#towerIndex,#endDialog,#rsBody,.shelfScroll,.skyNav,.skyNav button,.skyPages,.skyMerge,.skyBuild,.vow,.forgeFoot,.campVow,.towerCrew,.towerOpts,.towerActions,.spireOffer,.campHead,.campFoot,.campMission,.tuneEnds,.tuneEnds button,.campRoads,.towerRecords,.packSummary,.towerPanel,.endGrid,.skyAward,.prizeLine,.actions')].filter(a=>a.clientWidth&&a.scrollWidth>a.clientWidth+2).map(a=>[a.id||a.className,a.scrollWidth,a.clientWidth]));
  A.deepEqual(q,[]);A.deepEqual(page.errors,[]);A.doesNotMatch(await page.innerText('body'),/NaN|undefined|\[object Object\]/);
}
async function play(b,w,h,touch){
 const page=await pageFor(b,w,h,touch);
 const tap=sel=>touch?page.tap(sel):page.click(sel);
 const cap=async(desktop,phone)=>{
   await page.waitForTimeout(105);await verify(page);
   const title=w===1440?desktop:w===390?phone:'';
   if(gallery&&title){await page.mouse.move(1,1);await page.capture('!'+title+'.png',240)}
 };
 try{
   const d=C.fresh();d.mute=true;
   await page.load(d);const empty=await page.db();
   await cap('158-天塔主界面','159-手机天塔入口');
   await tap('#teamBtn');await tap('[data-band-tab="5"]');
   await cap('160-搭档进化','161-手机攻守羁绊');
   A(await page.isDisabled('#armOde'));await tap('#seeEnds');await tap('[data-end="4"]');
   await cap('162-第五招','163-手机专属终式');
   A(await page.isDisabled('#endSelect'));await tap('#endClose');await tap('[data-sky-tab="2"]');
   A.equal(await page.locator('[data-ode]').count(),28);
   await cap('164-终式图鉴','165-手机终式图鉴');
   await tap('[data-ode="12"]');A.match(await page.innerText('#box'),/绝对音域/);
   await page.selectOption('#skyPair','22');
   await tap('[data-sky-tab="1"]');await tap('[data-part="7"]');await tap('[data-part="12"]');
   A(await page.isDisabled('#bindMerge'));
   await tap('#openAtlas');A.equal(await page.locator('[data-blueprint]').count(),64);
   await tap('[data-blueprint="0"]');await page.focus('[data-blueprint="0"]');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowDown');
   A.equal(await page.getAttribute('[data-blueprint="9"]','aria-pressed'),'true');
   await tap('[data-blueprint="60"]');await cap('194-融合图鉴','195-手机融合图鉴');
   await tap('#atlasPick');A.equal(await page.getAttribute('[data-part="7"]','aria-pressed'),'true');
   await spirePilot(page);await tap('#testMerge');
   await page.tick(.23);await seek(page,4.55);await frame(page,4.73);
   const test=await page.evaluate(()=>[game.band.key,game.band.forge.alloy,game.band.forge.end,game.band.forge.temps,game.band.forge.odes,game.damageLog.temper?.total]);
   A.deepEqual(test.slice(0,5),[22,60,4,1,1]);A(test[5]>0);
   await cap('166-千纸葬星','167-手机千纸葬星');await tap('#labBack');
   A.deepEqual(await page.db(),empty);
   await tap('[data-part="0"]');await tap('[data-part="11"]');
   A(await page.isEnabled('#bindMerge'));await cap('168-融合预览','169-手机融合预览');
   await tap('#bindMerge');A.equal((await page.db()).forge.ore,0);await tap('#forgeSave');
   let saved=await page.db();A.equal(saved.sky.plans[3],1);A.equal(saved.sky.bound[22],1);A.deepEqual(saved.forge.kits[22].wear,[0,11]);
   await page.reload();
   await tap('#towerBtn');await cap('170-双星天塔','171-手机双星天塔');
   await tap('#towerShelf');await cap('172-遗物图鉴','173-手机遗物图鉴');await tap('[data-shelf-tab="1"]');A.equal(await page.locator('.towerItem').count(),24);
   await tap('[data-shelf-tab="2"]');await cap('174-流派组合');await tap('#shelfClose');
   await tap('#towerGroup');await tap('#flipTeam');await tap('#pairStart');
   A.match(await page.innerText('.towerCrew'),/千问 × Grok/);
   await tap('#dailyTower');A(await page.locator('#towerCode').evaluate(e=>e.readOnly));
   await tap('#dailyTower');await page.fill('#towerCode','468');
   await spirePilot(page);await tap('#towerGo');await cap('175-起始词条','176-手机起始词条');
   const zero=(await page.db()).sky.camp;A.equal(zero.seed,468);A.equal(zero.report.sky.alloy,3);A.equal(zero.report.forge.end,4);
   await tap('#spireRoll');const rerolled=(await page.db()).sky.camp;A.equal(rerolled.rolls,2);A.notDeepEqual(zero.offers,rerolled.offers);
   await tap('#campHome');await tap('#archive');
   const download=page.waitForEvent('download');await tap('#export');
   const buffer=require('node:fs').readFileSync(await (await download).path());
   A.deepEqual(JSON.parse(buffer).sky.camp,rerolled);
   await page.setInputFiles('#readSave',{name:'sky-checkpoint.json',mimeType:'application/json',buffer});
   await tap('#confirmImport');await page.waitForSelector('#export');await tap('#close');
   await page.reload();await tap('#towerBtn');await cap('177-天塔续爬');await spirePilot(page);await tap('#towerGo');
   A.deepEqual((await page.db()).sky.camp,rerolled);await tap('[data-spire-pick="0"]');
   await tap('[data-risk="1"]');await tap('#changeVow');await tap('#campAuto');await cap('178-险路营地','179-手机险路营地');
   await tap('#tunePair');await page.selectOption('[data-adjust="0"]','4');await tap('[data-tune-end="4"]');await tap('#applyTune');
   const checkpoint=(await page.db()).sky.camp;
   A.equal(checkpoint.report.band.forms[0],4);A.equal(checkpoint.report.sky.vow,2);A(checkpoint.auto);A(checkpoint.risk);
   await tap('#campEnter');await page.tick(301.24);await tap('#pause');await verify(page);
   await tap('#pauseBank');await tap('#towerBtn');await page.evaluate(()=>resetDriver());await tap('#towerGo');
   A.deepEqual((await page.db()).sky.camp,checkpoint);
   await tap('#campEnter');await page.tick(300.32);await frame(page,301.27);
   await cap('180-天塔合击','181-手机天塔实战');
   await page.tick(350);
   const cp=(await page.db()).sky.camp;
   A(cp&&cp.won===1);A.equal(cp.danger,1);A(cp.points>=200);
   const end=w===1440?31:w===390?10:2;
   for(let i=2;i<=end;i++){
     let snap=(await page.db()).sky.camp;A.equal(snap.won,i-1);
     if(i===6||i===11){
       await tap('#campHome');await page.reload();await spirePilot(page);
       await tap('#towerBtn');await tap('#towerGo');A.deepEqual((await page.db()).sky.camp,snap);
     }
     while(snap.pick){
       if(i===6&&snap.pick===2)await cap('182-守门遗物','183-手机遗物三选一');
       if(i===11&&snap.pick===1)await cap('184-高层词条');
       await tap('[data-spire-pick="'+(i%3)+'"]');
       snap=(await page.db()).sky.camp;
     }
     if(i===2)await tap('[data-risk="0"]');
     if(i===31)await cap('185-王座营地');
     await tap('#campEnter');
     const from=300+snap.frames/60;
     if(i===2||i===5||i===20||i===31){
       await page.tick(from+.15);await frame(page,from+.46);
       if(i===31)await cap('196-王座星盘');
       await frame(page,from+1.3);
       if(i===2){await frame(page,from+3.61);await frame(page,from+4.68);A.equal(await page.evaluate(()=>!!game.tower.exit),true);await cap('197-天塔终式','198-手机天塔终式')}
       if(i!==2){
         await frame(page,from+1.84);await frame(page,from+2.04);
         if(i===5)await cap('186-金环反击','187-手机金环反击');
         if(i===20)await cap('188-镜界双王');
         if(i===31)await cap('189-天外王座');
       }
     }
     const result=await page.tick(from+165);
     if(i<31)A.equal(result.state,'camp','floor '+i+' '+JSON.stringify(result));
   }
   if(w===1440){
     await cap('190-天塔结算');
     const data=await page.db();A.equal(data.sky.best[22],30);A.equal(data.sky.secret[22],1);A.match(await page.innerText('#box'),/王座回响/);
     await tap('#damageBtn');await verify(page);await page.keyboard.press('Escape');
   }else{
     await tap('#campRetire');await tap('#backCamp');
     await tap('#campRetire');await tap('#confirmBank');
     await cap('', '191-手机天塔结算');
   }
   const data=await page.db();
   A(!data.sky.camp);A.equal(data.runs,1);A(data.sky.xp[22]>=6);A(data.record[0].summary.sky.tower);A.equal(data.record[0].round,end===31?30:end);
   A.equal(data.marathon,0);A.equal(data.highRound,0);A.equal(data.sky.used[3],1);
   await tap('#pairTree');await tap('#armOde');
   if(data.sky.xp[22]>=18)await tap('[data-vow="2"]');
   await tap('#forgeSave');await page.reload();
   A.equal((await page.db()).sky.dedicated[22],1);await tap('#archive');await tap('[data-log="0"]');
   await verify(page);A.match(await page.innerText('#damageDialog'),/双星天塔/);await page.keyboard.press('Escape');
   await tap('#close');await tap('#teamBtn');await tap('[data-band-tab="5"]');await cap('192-知己与进化','193-手机进化装配');
   if(w===1440||w===390){
     if(w===1440)A.match(await page.innerText('#box'),/王座回响/);
     await tap('[data-sky-tab="1"]');await tap('#openAtlas');await tap('[data-blueprint="3"]');
     const before=await page.db();await spirePilot(page);await tap('#atlasTry');
     await page.tick(.34);await seek(page,4.55);await frame(page,4.68);
     const x=await page.evaluate(()=>[game.band.forge.echoes,game.band.forge.temps,document.querySelector('#odeBadge').textContent]);
     A.equal(x[0],+(w===1440));A.equal(x[1],1+x[0]);A.match(x[2],w===1440?/王座回响/:/专属终式/);
     await cap('199-王座回响','200-手机千纸试招');await tap('#labBack');A.deepEqual(await page.db(),before);
   }
   await tap('#close');await tap('#towerBtn');await tap('#towerBoard');
   A.equal(await page.locator('[data-rank-pair]').count(),28);
   A.equal(await page.getAttribute('[data-rank-pair]:first-child','data-rank-pair'),'22');
   A.equal((await page.db()).sky.points[22],data.sky.record);
   await cap('201-搭档登塔榜','202-手机搭档战绩');
   await page.selectOption('#rankOrder','open');A.equal(await page.locator('[data-rank-pair]').count(),w===1440?27:28);
   await tap('[data-rewalk="0"]');await tap('#pairStart');
   A.equal(await page.inputValue('#towerCode'),'468');A.match(await page.innerText('.towerCrew'),/千问 × Grok/);
   A.deepEqual(page.errors,[]);A.equal((await page.db()).sky.camp,null);
   console.log('PASS',w,h,'trial and fusion, import, reload, climb, battle, receipts and archive',end);
 }finally{await page.context().close()}
}
if(require.main===module)(async()=>{
 const b=await launch();
 try{
   const ws=process.argv.slice(2).map(Number).filter(Boolean);
   for(const [w,h] of [[1440,810],[390,844],[320,568],[844,390],[768,1024]])if(!ws.length||ws.includes(w))await play(b,w,h,w<880);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1670));process.exitCode=1});
module.exports={spirePilot,verify};
