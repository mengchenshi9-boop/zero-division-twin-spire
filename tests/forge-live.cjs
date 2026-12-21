'use strict';
// Runs the actual browser clock. Observers never inject currency, combat actions or board state.
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict');
const F=require('../src/forge.js');
async function run(b,w,h,touch){
 const p=await pageFor(b,w,h,touch),tap=sel=>touch?p.tap(sel):p.click(sel);
 p.setDefaultTimeout(45000);
 const wait=sel=>p.waitForSelector(sel,{state:'visible'});
 const action=(sel,key)=>touch?tap(sel):p.keyboard.press(key);
 await p.evaluate(()=>{
   const step=Sim.prototype.step,ev=Sim.prototype.event,aud=AudioBufferSourceNode.prototype.start;
   window.trace={forms:[],breaks:[],count:0,audio:0,answer:0,frames:0,start:performance.now()};
   AudioBufferSourceNode.prototype.start=function(...a){trace.audio++;return aud.apply(this,a)};
   Sim.prototype.step=function(...a){trace.frames++;window.sample=this;return step.apply(this,a)};
   Sim.prototype.event=function(type,at,info){
     if(type==='wardBreak')trace.breaks.push(info.name);
     if(type==='answerHit')trace.answer++;
     if(type==='joint')trace.forms.push([info.form?.name,!!info.reply]);
     return ev.apply(this,arguments);
   };
 });
 try{
   const old=await p.db();
   await tap('#teamBtn');await tap('#toGear');await tap('[data-equip="7"]');await tap('#testSet');await wait('#joint.ready');
   await action('#joint','g');await wait('#tag.pursuit');await action('#tag','f');
   await wait('#joint.respond.ready');await action('#joint','g');
   await p.waitForFunction(()=>trace.answer>0&&sample.band.forge.procs[2]===1);
   const begin=await p.evaluate(()=>({n:trace.forms,wear:sample.band.forge.wear,kit:sample.damageLog.regalia.total}));
   A.deepEqual(begin.wear,[7,15]);A(begin.kit>0);A.equal(begin.n.length,2);
   A.deepEqual(begin.n,[['奇点·墨染',false],['泼墨·黑洞',true]]);
   await tap('#labTune');await p.selectOption('[data-adjust="0"]','0');await p.selectOption('[data-adjust="1"]','2');
   await tap('#applyTune');await wait('#joint.ready');await action('#joint','g');
   await p.waitForFunction(()=>trace.forms.length===3);A.equal(await p.evaluate(()=>trace.forms[2][0]),'泼墨·惊雷');
   await tap('#labBack');A.deepEqual(await p.db(),old);await tap('#forgeSave');
   await tap('#rushBtn');await tap('#octaveStart');await tap('.card');await wait('#joint.sealed');
   // locator.tap waits for aria-disabled to clear. Physical contacts must hit the seal itself.
   if(touch){
     const r=await p.locator('#joint').boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   }else await p.keyboard.press('g');
   await wait('#boss.sealed');
   A.equal(await p.evaluate(()=>sample.band.combo),0);await wait('#joint.ready');
   await p.capture('live-ward-'+w+'.jpg',30);await action('#joint','g');
   await p.waitForFunction(()=>trace.breaks.length===1&&!document.querySelector('#boss').classList.contains('sealed'));
   await wait('#tag.sharp');await action('#tag','f');await p.waitForFunction(()=>sample.band.guards>0);
   await tap('#pause');await tap('#return');await tap('#leave');await wait('#home');
   const x=await p.evaluate(()=>({...trace,wall:Math.round((performance.now()-trace.start)/100)/10}));
   const save=await p.db();A.equal(save.record.length,1);A(save.record[0].summary.band.guards>0);
   A.deepEqual(save.record[0].summary.forge.wear,[0,8]);A.equal(x.breaks[0],F.preview([4,5],[0,2]).name);
   A(x.audio>10);A.deepEqual(p.errors,[]);
   console.log('PASS realtime',w,h,'lab + set + reply / octet lock + guard + exit',x.wall,'s',x.audio,'sounds',x.frames,'ticks',x.breaks[0]);
 }catch(e){await p.capture('live-err-'+w+'.jpg',1);console.error(await p.evaluate(()=>({events:trace,text:document.querySelector('#box')?.innerText.slice(0,60)})));throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await launch();try{
 for(const spec of [[1366,768,false],[390,844,true]])await run(b,...spec);
}finally{await b.close()}})().catch(e=>{console.error(String(e.stack).slice(0,1370));process.exitCode=1});
