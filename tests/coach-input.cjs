'use strict';
// Drive the production animation loop with a deterministic browser clock.
// Keep the actual input handlers, action cooldowns and rendering enabled.
const {pageFor,launch}=require('./browser.cjs'),A=require('node:assert/strict');
async function run(b,w,h,touch){
  const p=await pageFor(b,w,h,touch),tap=s=>touch?p.tap(s):p.click(s);
  try{
    const old=await p.db();
    await tap('#pathBtn');await tap('[data-res-tab="3"]');await tap('[data-crown="2"]');
    await tap('#viewCoach');
    await p.evaluate(()=>{
      let t=performance.now(),raf;
      window.requestAnimationFrame=cb=>{raf=cb;return 1};
      const f=Sim.prototype.step;
      Sim.prototype.step=function(dt,input){window.sample=this;f.call(this,dt,input)};
      window.runFrames=(n,reset)=>{
        if(reset)t=performance.now();
        for(let i=0;i<n;i++){t+=50;raf(t)}
        const g=window.sample;
        return {t:g.t,x:g.p.x,auto:g.coach.auto,rate:g.coach.rate||1,manual:g.coach.manual,dash:g.p.dashCd};
      };
    });
    await tap('#coachWatch');
    const runFrames=(n=4,reset=false)=>p.evaluate(([n,reset])=>window.runFrames(n,reset),[n,reset]);
    const first=await runFrames(1,true);A(first.auto);
    const regular=await runFrames();await tap('#lessonRate');const fast=await runFrames();
    await tap('#lessonRate');const slow=await runFrames();
    const check=(a,b,dt)=>A(Math.abs(b.t-a.t-dt)<.018,JSON.stringify({a,b,dt}));
    check(first,regular,.2);check(regular,fast,.4);check(fast,slow,.1);
    await tap('#pause');await p.keyboard.press('f');A(await p.evaluate(()=>sample.coach.auto));
    await tap('#resume');const resumed=await runFrames(1,true);
    A.equal(resumed.rate,.5);A(resumed.auto);
    if(touch)await p.touchscreen.tap(Math.floor(w*.42),Math.floor(h*.58));else await p.keyboard.down('a');
    const hand=await runFrames(1);
    A(!hand.auto);A.equal(hand.rate,1);check(resumed,hand,.05);
    A.equal(hand.manual,resumed.t);A(await p.isHidden('#takeOver'));
    const later=await runFrames(10);check(hand,later,.5);
    if(!touch){await p.keyboard.up('a');A(later.x<hand.x)}
    await tap('#pause');await tap('#return');await tap('#leave');await tap('#backLesson');await tap('#close');
    A.deepEqual(await p.db(),old);A.deepEqual(p.errors,[]);
    console.log('PASS',w,h,'normal/double/half speed, pause,',touch?'touch':'keyboard','takeover, normal speed, no rewards');
  }finally{await p.context().close()}
}
(async()=>{const b=await launch();try{for(const spec of [[1440,810,false],[390,844,true],[844,390,true]])await run(b,...spec)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
