'use strict';
const {launch,pageFor}=require('./browser.cjs'),C=require('../src/campaign.js'),A=require('node:assert/strict');
const {setup}=require('./replay.cjs'),{pilot}=require('./expedition.cjs'),R=require('../src/resonance.js');
const gallery=process.argv.includes('gallery');
async function driver(p,record=false){
  await setup(p,212,true,record);
  await p.evaluate(src=>{
    const move=eval('('+src+')');
    window.demoControls=g=>{
      const dir=move(g);if(!g.p.dashCd)dir.dash=true;
      dir.tag=Concert.charging(g)?Concert.counter(g)&&g.band.signal.end-g.t<.69:Concert.perfect(g)||g.band.codaEnd>=g.t+.02&&g.t-g.band.jointAt>.42;
      dir.joint=g.band.link===100;
      return dir;
    };
    const choose=window.selectOption;
    window.selectOption=()=>{
      const g=window.game;
      if(!g)return choose();
      const picked=document.querySelector('.card.chosen');
      if(picked&&['path','fork','tactic'].includes(g.special)){picked.click();return}
      if(g.state==='level'&&!g.special){
        const primary=g.band.team.map(i=>Sim.heroes[i].weapon);
        const scores=g.choices.map(c=>c.awakened?16:primary.includes(c.id)?14:primary.some(k=>Sim.items[k].need===c.id)?11:c.kind==='weapon'?10:['crit','multi','power','haste'].includes(c.id)?9:2);
        if(scores.length&&Math.max(...scores)>2){document.querySelectorAll('.card')[scores.indexOf(Math.max(...scores))].click();return}
      }
      choose();
    };
  },pilot.toString());
}
async function check(b,w,h,touch){
 const p=await pageFor(b,w,h,touch);
 const tap=s=>touch?p.tap(s):p.click(s);
 const cap=async(label,desktop,phone,delay=190)=>{
   const name=w===1440?desktop:w===390?phone:null;
   if(gallery&&name)await p.capture('!'+name+'.png',delay);
   else if(process.argv.includes('view'))await p.capture('dual-'+w+'-'+label+'.jpg',delay);
   else await p.waitForTimeout(75);
   const issues=await p.evaluate(()=>[...document.querySelectorAll('#box,#rsBody,.relayTeam,.bandSelect,.teamGo,.bandPlay,.bandInfo,.bandCover,.bandNext,.bandMarks,.bandGuide,.bandFilters,.bondAlbum,.bandBrief,.bandResult,.extraMix,.rsSwitch,.rsChoices,.chooseArt,.actions,.reportGear')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+3).map(e=>[e.className||e.id,e.clientWidth,e.scrollWidth]));
   A.deepEqual(issues,[],w+' '+label+' '+JSON.stringify(issues));
   A(!/undefined|NaN|\[object Object\]/.test(await p.innerText('body')),w+' '+label);
   A.deepEqual(p.errors,[]);
 };
 const visible=async s=>A.deepEqual(await p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>{
   const {x,y,width,height}=e.getBoundingClientRect();
   return !width||!height||x<-.75||y<-.75||x+width>innerWidth+.75||y+height>innerHeight+.75||!e.contains(document.elementFromPoint(x+width/2,y+height/2))
 }).map(e=>e.id||e.className),s),[]);
 try{
   const d=C.fresh();d.stage=1;d.mute=true;
   await p.load(d);await p.waitForTimeout(240);
   await visible('#teamBtn,#mapBtn,#start,#mode,#trial,.tile');await tap('#teamBtn');
   await tap('#randomTeam');await tap('#close');A.deepEqual((await p.db()).band,d.band);
   await tap('#relayBtn');await tap('[data-rtab="1"]');
   await p.selectOption('[data-member="0"]','4');await p.selectOption('[data-member="1"]','5');
   await cap('bridge','76-接力带入战区');await tap('#carryTeam');
   A.equal(await p.inputValue('[data-team-member="0"]'),'4');
   A.equal(await p.inputValue('[data-team-member="1"]'),'5');
   await tap('[data-band-tab="1"]');A.equal(await p.locator('[data-team-pair]').count(),28);
   await cap('album','77-羁绊图鉴','88-手机羁绊图鉴');
   await p.selectOption('#bandFilter','4');await p.selectOption('#bandState','new');
   A.equal(await p.locator('[data-team-pair]').count(),7);
   await tap('[data-team-pair="22"]');await tap('#flipTeam');A.equal(await p.inputValue('[data-team-member="0"]'),'5');
   await p.selectOption('[data-team-member="1"]','5');A.equal(await p.inputValue('[data-team-member="0"]'),'4');
   await tap('[data-band-tab="2"]');await cap('guide','78-双人换人教学');
   await tap('#guideTeam');
   await p.selectOption('[data-team-form="0"]','2');await p.selectOption('[data-team-form="1"]','3');
   await tap('[data-tactic="2"]');await tap('#jointAuto');await tap('#jointAuto');
   await cap('team','79-双人编队','89-手机双人编队');
   await tap('#keepTeam');await p.reload();await p.waitForTimeout(341);
   A.equal((await p.db()).band.enabled,true);A.equal((await p.db()).band.presets[22],2);A.equal((await p.db()).hero,4);
   await visible('#teamBtn,#mapBtn,#start,#mode,#trial,.tile');await cap('home','80-双星出击','90-手机双星出击');
   await tap('.tile:nth-child(6)');A.equal((await p.db()).band.mate,4);
   await tap('.tile:nth-child(5)');A.equal((await p.db()).band.mate,5);
   await driver(p);
   await tap('#mapBtn');await tap('#deploy');
   const draft=async(s,level,hero,desktop,phone)=>{
     const state=await p.tick(190,s);A.equal(state.special,s);A.equal(state.level,level);
     const sub=await p.innerText('#box');A(sub.includes(hero),sub);
     await cap(s+level,desktop,phone);A.equal(await p.locator('.card.chosen').count(),1);await tap('.card.chosen');
   };
   await draft('path',4,'Grok');await draft('path',6,'千问','81-后援专属进化');
   await draft('tactic',10,'协奏战术','82-三种协奏战术','91-手机协奏战术');
   await draft('fork',15,'Grok');await draft('fork',17,'千问','83-后援二阶进化');
   await p.tick(65.37);await visible('#dash,#tag,#joint,#ult,#pause');await cap('fight');
   await tap('#pause');await tap('#swapAuto');A.equal((await p.db()).band.auto,true);
   await cap('pause','84-战中调整','92-手机战中调整');await tap('#resume');
   const z=await p.tick(200);A.equal(z.state,'win',JSON.stringify(z));
   const won=await p.db(),t=won.record[0].summary.band;
   A.equal(won.runs,1);A.equal(won.band.seals[22],7);A.equal(t.key,22);A.equal(t.style,2);
   A.deepEqual(t.forms,[2,3]);A(t.ults.every(v=>v>0));A(t.times.every(v=>v>0));
   A(t.codas[0]+t.codas[1]>0);A.equal(won.xp[4],won.xp[5]);A(won.xp[4]>0);
   A(won.vault.paths[13]&1);A(won.vault.paths[16]&2);
   await cap('win','85-双人战区首胜');await tap('#damageBtn');
   A.match(await p.innerText('#damageDialog'),/万鹤归墟/);await cap('report');await tap('#exitReport');
   await tap('#more');await p.tick(z.t+51.98);
   A(await p.evaluate(()=>Concert.counter(game)));await cap('interrupt','102-金环打断首领','103-手机无尽反击');
   const r=await p.tick(z.t+95,'surge');A.equal(r.special,'surge');
   const opposite=async s=>tap('['+s+'][aria-pressed="false"]');
   const old=await p.evaluate(()=>Concert.snap(game).forms);
   await opposite('data-branch');await opposite('data-mate-branch');await tap('[data-tune="1"]');
   await tap('[data-bounty="1"]');await cap('tune','86-无尽双人变奏','93-手机双人变奏');await tap('.rsChoices .card:first-child');
   await p.tick(r.t+.72);
   A.deepEqual(await p.evaluate(()=>Concert.snap(game).forms),old.map(v=>v^1));
   A.equal(await p.evaluate(()=>game.band.style),1);
   A(await p.evaluate(()=>game.res.contract.duo));
   const q=await p.tick(r.t+90,'surge');A.equal(q.special,'surge');
   A((await p.evaluate(()=>game.band.guards))>0);A.equal(await p.locator('[data-bonus]').count(),2);await tap('[data-bonus="0"]');
   await cap('bounty','94-双战术悬赏','95-手机悬赏奖励');
   await tap('[data-bounty="0"]');await tap('.rsChoices .card:first-child');await p.tick(q.t+.53);
   A.deepEqual(await p.evaluate(()=>[game.band.style,game.band.bonus,!!game.res.contract.duo]),[1,0,false]);
   await p.tick(z.t+205);A.equal(await p.evaluate(()=>game.band.bonus),-1);A.equal(await p.evaluate(()=>game.state),'play');await tap('#pause');await tap('#return');await tap('#leave');
   const end=await p.db();A.equal(end.runs,1);A.equal(end.record[0].summary.band.bounties,1);A.equal(end.band.seals[22],15);A.equal(end.band.clears[22],1);A.equal(end.record.length,1);
   A(end.band.rounds[22]>=3);A.equal(end.band.casts[22],end.record[0].summary.band.combo);
   await cap('end','87-四枚羁绊徽记');await tap('#home');await tap('#archive');await tap('[data-log="0"]');
   A.match(await p.innerText('#damageDialog'),/换人追击/);await tap('#exitReport');await tap('#close');
   await tap('#teamBtn');A.match(await p.innerText('#box'),/金环已解锁/);
   await tap('[data-band-tab="1"]');await p.selectOption('#bandState','open');A.equal(await p.locator('[data-team-pair]').count(),27);
   await tap('[data-band-tab="0"]');await tap('#toSingle');A.equal((await p.db()).band.enabled,false);
   await p.reload();await setup(p);await tap('#start');await p.tick(1.6);
   A(await p.isHidden('#tag'));A(await p.isHidden('#joint'));A.equal(await p.evaluate(()=>!!game.band),false);
   A.deepEqual(p.errors,[]);console.log('PASS',w,h,'both pilot upgrades, tactic, story + endless, relay picker, report, 4 seals and solo restored',t.swaps,t.combo);
 }finally{await p.context().close()}
}
if(require.main===module)(async()=>{
 const b=await launch();
 try{
   for(const spec of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true],[768,1024,true]]){
    if(process.argv.some(x=>/^\d+$/.test(x))&&!process.argv.includes(''+spec[0]))continue;
    await check(b,...spec);
   }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1150));process.exitCode=1});
module.exports={driver};
