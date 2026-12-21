'use strict';
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict');
const C=require('../src/campaign.js'),{driver}=require('./team-browser.cjs'),F=require('../src/forge.js');
const gallery=process.argv.includes('gallery'),view=process.argv.includes('view');
const tapper=(p,touch)=>sel=>touch?p.tap(sel):p.click(sel);
const inspect=async(p,n,w,h,sel)=> {
 const issues=await p.evaluate(query=>{
    const failed=[];
    const visible=e=>{
      const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!r.width||r.x<-.6||r.y<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6||!e.contains(t))failed.push([e.id,'offscreen',Math.round(r.top)]);
    };
    if(query)document.querySelectorAll(query).forEach(visible);
    for(const s of ['#box','#rsBody','.duoLinks','.formulaDetail','.forgeTop','.recipeGrid','.slotBar','.armGrid','.armCard','.forgeFoot','.forgeLine','.comboForms','.tuneBar','.duoChips','.armActs','.forgeChoice','.teamEntry','.wardNext','.reprise','.cmpGrid','#compareDialog','.cmpGrid button','.labNums','.strikeGrid','#damageDialog','.actions','#tuneDialog','.forgeLoot','.chartTitle','.octaveCells','#forgeLab','.bandInfo','.bandRecord','.bandHint','.bandMarks','.teamGo']){
      for(const x of document.querySelectorAll(s))if(x.clientWidth&&x.scrollWidth-x.clientWidth>2)failed.push([s,x.clientWidth,x.scrollWidth]);
    }
    return failed;
 },sel);
 A(!/undefined|NaN|\[object Object\]/.test(await p.innerText('body')),n);
 A.deepEqual(issues,[],w+' '+h+' '+n+' '+JSON.stringify(issues));A.deepEqual(p.errors,[]);
};
async function check(b,w,h,touch){
 const p=await pageFor(b,w,h,touch),tap=tapper(p,touch);
 const cap=async (name,a,b,sel='')=>{
   await p.mouse.move(2,2);
   const stored=w===1440?a:w===390?b:null;
   if(gallery&&stored)await p.capture('!'+stored+'.png',365);
   else if(view)await p.capture('forge-'+w+'-'+name+'.jpg',301);
   else await p.waitForTimeout(115);
   await inspect(p,name,w,h,sel);
 };
 try{
   const d=C.fresh();d.stage=1;d.mute=true;
   await p.load(d);const original=await p.db();
   await tap('#teamBtn');await cap('room',null,null,'#keepTeam,#pairStart,#toChart,#toGear');
   await tap('#toChart');A.equal(await p.locator('[data-page]').count(),9);
   await cap('chart','112-合击九式','128-手机九式','#forgeLabGo,#forgeSave');
   const before=await p.innerText('.forgeLine.focus h3');A.equal(before,'奇点·墨染');
   const names=[];
   for(let j=0;j<9;j++){
      await tap('[data-page="'+j+'"]');names.push(await p.innerText('.forgeLine.focus h3'));
   }
   A.equal(new Set(names).size,9);A.equal(names[0],'跳弹·归鹤');
   A.equal(await p.innerText('.forgeLine:not(.focus) h3'),'卷风·鹰眼');
   await tap('#nextRecipe');A.equal(await p.innerText('.forgeLine.focus h3'),names[0]);
   await p.selectOption('[data-page-form="0"]','5');await p.selectOption('[data-page-form="1"]','3');
   A.match(await p.innerText('.forgeLine.focus'),/游击速射/);
   await tap('[data-band-tab="4"]');A.equal(await p.locator('[data-equip]').count(),16);
   await cap('gear','113-双人装备','129-手机装备','#forgeLabGo,#forgeSave');
   await tap('[data-equip="6"]');A.equal(await p.innerText('#wearDuo'),'试穿演武');
   await p.evaluate(()=>{
     let handler,now=performance.now();
     window.requestAnimationFrame=f=>{handler=f;return 1};
     const step=Sim.prototype.step;
     Sim.prototype.step=function(dt,inp){window.sample=this;step.call(this,dt,inp)};
     window.manualFrame=(count=1)=>{
       for(let j=0;j<count;j++){now=Math.max(performance.now(),now)+65;handler(now)}
       const g=sample,c=g.band;
       return {t:g.t,n:c.combo,s:c.swaps,a:c.forge.answers,gear:c.forge.wear,targets:g.enemies.length,
         link:c.link,dmg:g.damageLog.forge?.total,reply:g.damageLog.reply?.total,kit:g.damageLog.regalia?.total,
         name:Forge.plan(g).name,score:g.forgeLab.score,playing:!!g.forgeLab.demo,procs:c.forge.procs,mode:g.forgeLab.mode};
     };
   });
   const frame=n=>p.evaluate(n=>manualFrame(n),n);
   const key=async (s,k,n=1)=>{if(touch)await tap(s);else await p.keyboard.press(k);return frame(n)};
   await tap('#wearDuo');let t=await frame(2);A.deepEqual(t.gear,[6,8]);A.equal(t.n,0);A.equal(t.targets,18);
   await cap('lab','114-演武试穿','130-手机演武','#labPattern,#labTune,#labBack,#joint,#tag');
   t=await key('#joint','g',6);A.equal(t.n,1);A(t.dmg>0);A.equal(t.name,'狩猎·墨染');
   A.match(await p.innerText('#jointCall'),/狩猎·墨染/);
   const inside=await p.evaluate(()=>{const a=document.querySelector('#joint .jointArts').getBoundingClientRect(),b=document.querySelector('#joint').getBoundingClientRect();return a.y>=b.y&&a.bottom<=b.bottom+.25&&a.width>16});
   A(inside);
   await cap('forward','115-狩猎墨染','131-手机进化合击');
   t=await key('#tag','f');A.equal(t.s,1);A.equal(t.name,'泼墨·鹰眼');
   while(t.t<3.5)t=await frame(6);
   t=await key('#joint','g',6);A.equal(t.a,1);A.match(await p.innerText('#jointCall'),/回旋终式/);
   await cap('reverse','116-反向回旋终式','132-手机回旋终式');
   t=await key('#ult','q',18);A(t.kit>0);A(t.reply>0);
   await tap('#labTune');await cap('tune','117-演武换流派',null,'#applyTune');
   await p.selectOption('[data-adjust="0"]','2');await p.selectOption('[data-adjust="1"]','0');
   await tap('[data-style-id="1"]');await tap('#applyTune');await p.waitForTimeout(70);t=await frame(2);
   A.equal(t.name,'千羽·黑洞');A.equal(t.dmg,undefined);A.equal(t.n,0);A.equal(t.link,100);
   await tap('#labPattern');t=await frame(1);A.equal(t.targets,1);
   await tap('#labPattern');t=await frame(1);A.equal(t.targets,30);
   await tap('#labCompare');A.equal(await p.locator('[data-lab-row]').count(),9);
   await tap('[data-dummy="0"]');await tap('#bestForm');const best=await p.innerText('[data-lab-row="0"] b');
   await cap('compare','144-九式对比','145-手机九式对比','#bestForm,#watchForm,#useForm');
   const stats=await p.locator('.labNums b').allInnerTexts();
   A(stats.every(n=>Number.isFinite(+n.replaceAll(',',''))));
   await tap('[data-dummy="1"]');await tap('[data-lab-row="4"]');await tap('#exitCompare');await p.waitForTimeout(62);
   t=await frame(1);A.equal(t.name,'千羽·黑洞');A.equal(t.mode,2);
   await tap('#labCompare');await tap('[data-dummy="0"]');await tap('#bestForm');await tap('#useForm');await p.waitForTimeout(65);
   t=await frame(2);A.equal(t.name,best);A.equal(t.mode,0);
   await tap('#labCompare');await tap('#bestForm');
   const predicted=+(await p.innerText('[data-lab-row="0"] strong')).replaceAll(',','');
   A.equal(stats.reduce((sum,x)=>sum+(+x.replaceAll(',','')),0),predicted);
   await tap('#watchForm');await p.waitForTimeout(79);t=await frame(7);A(t.playing);
   await cap('watch','146-连招实演','147-手机连招实演');
   t=await frame(155);A(!t.playing);A.equal(t.score.total,predicted);A.equal(t.score.replies,1);
   await tap('#labCompare');await tap('#watchForm');await p.waitForTimeout(70);t=await frame(4);A(t.playing);
   t=await key('#tag','f',2);A(!t.playing);A(!t.score);
   await tap('#labTune');await p.selectOption('[data-adjust="0"]','2');await p.selectOption('[data-adjust="1"]','0');
   await tap('#applyTune');await p.waitForTimeout(65);t=await frame(2);A.equal(t.name,'千羽·黑洞');
   await tap('#labTune');await tap('#randomTune');await tap('#cancelTune');await p.waitForTimeout(60);t=await frame(1);A.equal(t.name,'千羽·黑洞');
   await tap('#pause');await tap('#resetLab');await frame(2);await tap('#labBack');
   A.deepEqual(await p.db(),original);A.equal(await p.innerText('#wearDuo'),'试穿演武');
   await tap('#testSet');t=await frame(1);A.deepEqual(t.gear,[6,14]);
   t=await key('#joint','g',3);A.equal(t.procs[2],1);A.match(await p.innerText('#forgeLab'),/心拍套装/);
   await tap('#labBack');A.deepEqual(await p.db(),original);
   await tap('#buyDuo');A.equal((await p.db()).forge.gear[6],1);
   await tap('#wearDuo');await tap('[data-equip="11"]');await tap('#wearDuo');
   await tap('[data-socket="0"]');await tap('[data-imprint="2"]');await tap('[data-imprint="11"]');
   await cap('signs','118-十六枚词条','133-手机词条');
   await tap('#forgeSave');await p.reload();const book=await p.db();
   A.deepEqual(book.forge.kits[22],{wear:[6,11],signs:[2,11]});A.equal(book.forge.ore,0);
   A(book.band.enabled);A.equal(book.band.routes[4],2);A.equal(book.band.routes[5],0);
   A.deepEqual(book.forge.routes[22],[2,0]);
   await tap('#teamBtn');await p.selectOption('[data-team-member="1"]','1');
   await p.selectOption('[data-team-form="0"]','5');await tap('#keepTeam');
   await p.reload();await tap('#teamBtn');await p.selectOption('[data-team-member="1"]','5');
   A.equal(await p.inputValue('[data-team-form="0"]'),'2');
   await tap('#flipTeam');A.equal(await p.inputValue('[data-team-form="1"]'),'2');
   await tap('#flipTeam');await tap('#keepTeam');await tap('#rushBtn');await cap('rush','119-双人首领连战','134-手机双人连战');
   await tap('#rushTeam');await tap('#toSingle');A(await p.isHidden('#octaveStart'));await tap('#rushTeam');
   await tap('#pairStart');A(await p.isVisible('#octaveStart'));await tap('#close');
   // The menu uses its own random source before the replay's combat RNG starts.
   await p.evaluate(()=>{Math.random=Relay.random(178)});
   await tap('#journeyBtn');const initial=await p.locator('.roadPhoto span').allInnerTexts();
   await tap('#routeTeam');await tap('#flipTeam');await tap('#close');
   A.deepEqual(await p.locator('.roadPhoto span').allInnerTexts(),initial);A.equal((await p.db()).hero,4);
   await tap('#routeTeam');await tap('#keepTeam');await cap('route','120-远征编队','135-手机远征编队');
   A.deepEqual(p.errors,[]);console.log('PASS',w,'UI, chart, loan, actual input, both roles, tune, formation context, forge and save');
   if(![1440,390].includes(w))return;
   await driver(p);
   await tap('[data-road="0"]');
   const draft=await p.tick(48,'path');A.equal(draft.special,'path');await tap('.card.chosen');
   const partner=await p.tick(59,'path');A.equal(partner.special,'path');
   await cap('flow','121-进化提示','136-手机进化提示');
   A.equal(await p.locator('.forgeChoice').count(),3);
   const road1=await p.tick(170);A.equal(road1.state,'route',JSON.stringify(road1));
   await cap('stop','122-过境重铸','137-手机过境重铸');
   await tap('#tunePair');
   await p.selectOption('[data-adjust="0"]','5');await p.selectOption('[data-adjust="1"]','4');
   await tap('[data-style-id="2"]');await tap('#applyTune');
   A.deepEqual(await p.evaluate(()=>Forge.forms(game)),[5,4]);
   await tap('[data-road="0"]');
   const road2=await p.tick(255);A.equal(road2.state,'route',JSON.stringify(road2));
   await tap('[data-road="0"]');const end=await p.tick(440);
   A.equal(end.state,'win',JSON.stringify(end));await cap('journeyEnd','123-双人三境通关');
   const data=await p.db(),g=data.record[0];A(g.route&&g.win);A.equal(g.summary.forge.changes,1);
   A.equal(data.forge.journeys[22],1);A.equal(data.journeys,1);
   await tap('#damageBtn');A.match(await p.innerText('#damageDialog'),/双人专属/);A.match(await p.innerText('#damageDialog'),/流派合击/);
   await cap('report','124-流派合击战报');await tap('#exitReport');await tap('#home');
   await p.evaluate(()=>resetDriver());await tap('#rushBtn');await tap('#bossStart');
   await cap('rushPick','125-连战补给');
   await tap('#tunePair');await p.selectOption('[data-adjust="0"]','0');await tap('#applyTune');
   const mid=await p.tick(410,'relic');A.equal(mid.special,'relic',JSON.stringify(mid));A.equal(mid.won,2);
   await tap('#tunePair');await p.selectOption('[data-adjust="0"]','4');await tap('#applyTune');
   const all=await p.tick(541);A.equal(all.state,'win',JSON.stringify(all));A.equal(all.won,8);
   const clear=await p.db();A.equal(clear.forge.marathon[22],8);A.equal(clear.record[0].summary.forge.changes,2);
   await tap('#home');
   await p.evaluate(()=>{
     resetDriver();
     const regular=window.demoControls;
     window.demoControls=g=>{
       const input=regular(g),ward=g.octave;
       // Preserve a swap for the seal. Spending it early can leave the pilot
       // pounding a shield locked at 50% while standing in the next lava wave.
       if(ward&&!ward.open){
         input.tag=!!g.boss&&ward.last===g.hero&&g.t>=g.band.ready;
         input.joint=!!g.boss&&g.band.link===100&&ward.last!==g.hero;
       }
       if(ward&&ward.open&&Concert.charging(g))input.tag=Concert.counter(g);
       return input;
     };
   });
   await tap('#rushBtn');await tap('#octaveStart');
   const next=await p.tick(400,'relic');A.equal(next.won,2,JSON.stringify(next));
   await tap('#tunePair');A.equal(await p.locator('[data-new-cell]:disabled').count(),2);
   await cap('choice','126-破阵选式','138-手机破阵选式');
   const beforeRoll=await p.evaluate(()=>{Math.random=Relay.random(212);return Forge.forms(game)});
   await tap('#randomTune');await tap('#applyTune');
   const rolled=await p.evaluate(()=>({forms:Forge.forms(game),fresh:Forge.fresh(game,Forge.plan(game))}));
   A.notDeepEqual(rolled.forms,beforeRoll);A(rolled.fresh);
   console.log('Roll',beforeRoll,'->',rolled.forms);
   const done=await p.tick(625);
   const seals=await p.evaluate(()=>({used:game.octave.used,order:game.octave.order,guards:game.band.guards,missed:game.band.missed}));
   A.equal(done.state,'win',JSON.stringify({done,seals}));
   A.equal(new Set(seals.used).size,8);
   A(seals.order.every((v,i)=>!i||seals.order[i-1]!==v));
   await cap('octave','127-八式破阵通关','139-手机八式破阵');
   const latest=await p.db(),s=latest.record[0].summary;A.equal(latest.runs,3);
   A.equal(latest.forge.octave[22],8);A.equal(new Set(s.forge.octave).size,8);
   await tap('#home');await tap('#archive');A.match(await p.innerText('[data-log="0"]'),/八式破阵/);
   await tap('[data-log="0"]');A.match(await p.innerText('#damageDialog'),/八式破阵/);
   A.equal(await p.locator('.strikeGrid [data-reprise]').count(),8);
   await p.locator('.reprise').evaluate(e=>e.scrollIntoView({block:'center'}));
   await cap('reprise','142-破阵回顾','143-手机破阵回顾');
   const name=await p.innerText('[data-reprise="3"] b');
   await tap('[data-reprise="3"]');A.equal(await p.innerText('.forgeLine.focus h3'),name);
   await tap('#close');await tap('[data-log="0"]');await tap('[data-reprise="-1"]');
   A.equal(await p.inputValue('[data-page-form="0"]'),''+s.band.forms[0]);
   await tap('#close');await tap('#close');A.deepEqual(await p.db(),latest);
   await tap('#teamBtn');await tap('#toChart');A((await p.innerText('.chartTitle')).includes('双向'));
   await cap('discovered','140-实战收集进度','141-手机双向图谱');
   await tap('#close');await p.evaluate(()=>resetDriver());await tap('#trial');
   const surge=await p.tick(435,'surge');A.equal(surge.special,'surge',JSON.stringify(surge));
   await tap('#tunePair');await p.selectOption('[data-adjust="0"]','1');await p.selectOption('[data-adjust="1"]','5');await tap('#applyTune');
   await tap('.rsChoices .card:first-child');await p.tick(surge.t+1);
   A.deepEqual(await p.evaluate(()=>Forge.forms(game)),[1,5]);
   await tap('#pause');await tap('#return');await tap('#leave');await tap('#home');A.deepEqual(await p.db(),latest);
   A.deepEqual(p.errors,[]);console.log('PASS',w,'route, normal rush, eight seals, archive, trial surge reforge, collected',latest.forge.pages.filter(Boolean).length);
 }catch(e){await p.capture('forge-'+w+'-fail.jpg',200);throw e}
 finally{await p.context().close()}
}
(async()=>{
 const b=await launch();
 try{
   for(const item of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true],[768,1024,true],[1280,720,false]]){
    if(process.argv.some(n=>/^\d+$/.test(n))&&!process.argv.includes(''+item[0]))continue;
    await check(b,...item);
   }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1445));process.exitCode=1});
