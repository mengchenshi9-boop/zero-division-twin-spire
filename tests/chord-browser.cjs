'use strict';
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict');
const {master}=require('./res-gallery.cjs'),{setup}=require('./replay.cjs');
const r=require('../src/resonance.js');
async function check(b,w,h,touch,shots){
 const p=await pageFor(b,w,h,touch);
 const tap=selector=>touch?p.tap(selector):p.click(selector);
 const cap=async(name,num)=>{
   await p.waitForTimeout(219);
   if(shots||process.argv.includes('view'))await p.capture(shots&&num?'!'+num+'.png':'chord-'+w+'-'+name+'.jpg',50);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('#chordDialog[open],#chordDialog button,#box,.rsSwitch,.chordPick,.rsCarry,#finDialog,.rsFoot,.rsChoices,.chooseArt')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+3).map(x=>[x.className,x.clientWidth,x.scrollWidth]));
   if(bad.length)console.warn(w,name,bad.slice(0,4));
   A.deepEqual(bad,[]);
 };
 try{
   const d=master(4);d.stage=1;d.vault.targets[4]=r.find('twin','star').id;
   await p.load(d);await tap('#pathBtn');
   await tap('[data-final="13"]');await cap('final',w===1440?'64-流派共鸣技':null);
   await tap('#viewPair');A((await p.innerText('#rsBody')).includes('双生天火'));
   await tap('[data-res-tab="0"]');await tap('#chordBook');
   await tap('[data-chord-l="14"]');await tap('[data-chord-r="0"]');
   await tap('#pinChord');
   const pinned=r.chordId(14,0);A.equal((await p.db()).vault.chordTarget,pinned);
   await cap('book',w===1440?'65-变奏图鉴':w===390?'74-手机追踪变奏':null);A((await p.innerText('#chordDialog')).includes('共鸣狂想'));
   await p.reload();await tap('#pathBtn');await tap('#chordBook');
   A.equal(await p.getAttribute('#pinChord','aria-pressed'),'true');
   const old=await p.db();await setup(p,212,true,true);await tap('#tryChord');
   await p.tick(301.1);A.deepEqual(await p.evaluate(()=>[game.res.carry,game.res.surge]),[0,14]);
   await cap('demo',w===1440?'75-双变奏试玩':null);
   await tap('#pause');await tap('#return');await tap('#leave');await tap('#testMore');
   A.equal(await p.getAttribute('#pinChord','aria-pressed'),'true');
   A.deepEqual(await p.db(),old);
   await tap('#pinChord');A.equal((await p.db()).vault.chordTarget,-1);
   await tap('#chordX');await tap('#close');
   await p.reload();await setup(p);await tap('#start');const start=await p.tick(260);
   A.equal(start.state,'win');await tap('#more');
   await p.evaluate(()=>{window.demoControls=g=>({x:Math.cos(g.t),y:Math.sin(g.t),ult:g.p.energy>=100,dash:g.p.dashCd===0})});
   let s=await p.tick(start.t+96,'surge');A.equal(s.special,'surge');await tap('[data-card="0"]');
   const one=await p.evaluate(()=>game.res.surge);
   const round=await p.evaluate(()=>[game.round,game.res.contract.name]);
   let retained=false;
   for(let j=0;j<4;j++){
     s=await p.tick(s.t+100,'surge');A.equal(s.special,'surge');
     if(await p.locator('[data-keep]').count()){
       const last=await p.evaluate(()=>game.res.surge);
       await tap('[data-keep="'+last+'"]');await tap('[data-branch="1"]');
       await cap('carry',w===1440?'66-双变奏':w===390?'67-手机双变奏':null);
       await tap('[data-card="1"]');A.equal(await p.evaluate(()=>game.res.carry),last);A.equal(await p.evaluate(()=>game.res.fork),1);
       retained=true;break;
     }
     await tap('[data-card="0"]');
   }
   A(retained);s=await p.tick(s.t+92,'surge');A.equal(s.special,'surge');
   const double=await p.locator('[data-keep]').count();
   if(double===2){const carry=await p.evaluate(()=>game.res.carry);await tap('[data-keep="'+carry+'"]');await cap('pick-again',w===1440?'68-保留变奏':null);A.equal(await p.evaluate(()=>game.res.keep),carry)}
   A.equal(await p.evaluate(()=>game.res.chords.length),1);await tap('[data-card="0"]');
   await p.tick(s.t+1.45);await tap('#pause');await tap('#return');await tap('#leave');await cap('paid');
   const saved=await p.db();A.equal(saved.record.length,1);A.equal(saved.vault.chords.length,1);A(saved.vault.challenges>=1);
   A.equal(saved.record[0].summary.res.chords[0],saved.vault.chords[0]);
   await tap('#home');await p.reload();A.deepEqual((await p.db()).vault,saved.vault);
   await tap('#pathBtn');await tap('#chordBook');
   const [a,k]=r.chords[saved.vault.chords[0]];
   if(a!==0)await tap('[data-chord-l="'+a+'"]');await tap('[data-chord-r="'+k+'"]');
   A((await p.innerText('.chordHint')).includes('已收录'));
   A.deepEqual(p.errors,[]);console.log('PASS',w,h,'picked',one,'goal',round,'keep choices',double,'archive',saved.vault.chords);
 }catch(e){await p.capture('chord-'+w+'-failed.jpg').catch(()=>{});throw e}
 finally{await p.context().close()}
}
(async()=>{
 const b=await launch(),shots=process.argv.includes('gallery');let fail=0;
 try{
   for(const a of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true]]){
     if(shots&&![1440,390].includes(a[0]))continue;
     if(process.argv.some(k=>/^\d+$/.test(k))&&!process.argv.includes(String(a[0])))continue;
     try{await check(b,...a,shots)}catch(e){console.error(e);fail++}
   }
 }finally{await b.close()}
 if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

