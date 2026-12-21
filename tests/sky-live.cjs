'use strict';
// Observe inputs and sound under Chrome's real animation clock. No synthetic
// step clock, save editing, granting resources, or changing battle state.
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict');
async function run(b,w,h,touch){
 const p=await pageFor(b,w,h,touch),tap=sel=>touch?p.tap(sel):p.click(sel);
 p.setDefaultTimeout(45000);
 const wait=sel=>p.waitForSelector(sel,{state:'visible'});
 const action=(sel,key)=>touch?tap(sel):p.keyboard.press(key);
 await p.evaluate(()=>{
   const step=Sim.prototype.step,ev=Sim.prototype.event,aud=AudioBufferSourceNode.prototype.start;
   window.trace={joint:[],vows:0,alloy:0,audio:0,answer:[],frames:0,start:performance.now()};
   AudioBufferSourceNode.prototype.start=function(...a){trace.audio++;return aud.apply(this,a)};
   Sim.prototype.step=function(...a){trace.frames++;window.sample=this;return step.apply(this,a)};
   Sim.prototype.event=function(type,at,info){
     if(type==='answerHit')trace.answer.push([info.end,info.key]);
     if(type==='vow')trace.vows++;
     if(type==='temper')trace.alloy++;
     if(type==='joint')trace.joint.push([info.form?.name,!!info.reply]);
     return ev.apply(this,arguments);
   };
 });
 try{
   const old=await p.db();
   await tap('#teamBtn');await tap('[data-band-tab="5"]');await tap('[data-vow="2"]');
   await tap('[data-sky-tab="1"]');await tap('#openAtlas');await tap('[data-blueprint="63"]');await tap('#atlasTry');
   await wait('#odeBadge');A.match(await p.innerText('#odeBadge'),/千纸葬星/);
   const first=await p.evaluate(()=>({...trace,vow:sample.band.forge.vow,code:sample.band.forge.alloy}));
   A.equal(first.vow,2);A.equal(first.code,63);A.equal(first.alloy,1);A(first.vows>0);A.deepEqual(first.answer,[[4,22]]);
   await tap('#labPattern');await wait('#joint.ready');
   await action('#joint','g');await wait('#tag.pursuit');await action('#tag','f');
   await wait('#joint.respond.ready');A.equal(await p.locator('#joint .odeArt').count(),1);
   await action('#joint','g');await p.waitForFunction(()=>trace.answer.length>=2);
   A.equal(await p.evaluate(()=>sample.band.forge.answers),1);
   await tap('#labBack');A.equal(await p.locator('#joint[data-ode]').count(),0);await tap('#close');A.deepEqual(await p.db(),old);
   await tap('#towerBtn');await p.fill('#towerCode','111');await tap('#towerGo');await tap('[data-spire-pick="0"]');
   await tap('#campEnter');await wait('#joint.ready');await action('#joint','g');
   await wait('#tag.pursuit');await action('#tag','f');await p.waitForFunction(()=>sample.tower&&sample.band.swaps>0);
   await tap('#pause');await tap('#pauseBank');await wait('#towerBtn');
   const cp=(await p.db()).sky.camp;
   A.equal(cp.won,0);A.equal(cp.seed,111);A.equal(cp.report.band.swaps,0);
   await p.reload();await tap('#towerBtn');await tap('#towerGo');await p.waitForSelector('#campEnter');
   A.deepEqual((await p.db()).sky.camp,cp);await tap('#campHome');
   A.deepEqual(p.errors,[]);console.log('PASS realtime',w,h,'manual G F G, loan demonstration, tower swap, quit and resume',first.audio,'sound starts in lab');
   A(first.audio>15);
 }catch(e){await p.capture('sky-live-err-'+w+'.jpg',1);console.error(await p.evaluate(()=>({events:window.trace,text:document.querySelector('#box')?.innerText.slice(0,100)})));throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await launch();try{
 for(const spec of [[1366,768,false],[390,844,true]])await run(b,...spec);
}finally{await b.close()}})().catch(e=>{console.error(String(e.stack).slice(0,1370));process.exitCode=1});
