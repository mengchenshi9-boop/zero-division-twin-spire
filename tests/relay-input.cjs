'use strict';
// Use actual browser controls and the game's fixed simulation steps. Advance the
// browser clock in small deterministic increments for the counter window.
const {pageFor,launch}=require('./browser.cjs'),A=require('node:assert/strict');
async function realInput(b,w,h,touch){
  const p=await pageFor(b,w,h,touch);
  const act=selector=>touch?p.tap(selector):p.click(selector);
  try{
    await act('#relayBtn');await act('[data-rtab="1"]');
    await p.selectOption('[data-member="0"]','4');await p.selectOption('[data-member="1"]','5');
    await p.evaluate(()=>{
      let t=performance.now(),raf=null;
      window.requestAnimationFrame=fn=>{raf=fn;return 1};
      window.nextFrames=n=>{for(let i=0;i<n;i++){t=Math.max(t,window.minFrame||0)+100;raf(t)}};
      const f=Sim.prototype.step;
      Sim.prototype.step=function(dt,inp){window.g=this;f.call(this,dt,inp)};
    });
    await act('#relayStart');
    const tick=n=>p.evaluate(n=>{window.minFrame=window.g?0:performance.now();nextFrames(n);return [g.t,g.hero,g.relay.perfect,g.relay.swaps,g.casts]},n);
    await tick(1);A.equal(await p.locator('#hpface').getAttribute('data-model'),'Grok');
    if(!touch)await p.keyboard.down('d');
    else await p.mouse.move(w/3,h/2);
    await tick(2);
    if(!touch){await p.keyboard.up('d');A((await p.evaluate(()=>g.p.x))>0)}
    if(touch)await act('#ult');else await p.keyboard.press('q');
    A.equal((await tick(3))[4],1);
    let state=await tick(44);
    if(state[0]<4.69)state=await tick(3);
    A(await p.locator('#tag').evaluate(b=>b.classList.contains('sharp')),JSON.stringify(state));
    await act('#pause');await p.keyboard.press('f');A.equal(await p.evaluate(()=>g.relay.swaps),0);
    await act('#resume');await p.evaluate(()=>{window.minFrame=performance.now()});
    if(touch)await act('#tag');else await p.keyboard.press('f');
    await p.evaluate(()=>{window.minFrame=performance.now();nextFrames(1)});
    A.equal(await p.locator('#hpface').getAttribute('data-model'),'千问');
    A.equal(await p.evaluate(()=>g.relay.perfect),1);
    if(touch)await act('#tag');else await p.keyboard.press('f');
    A.equal((await tick(1))[3],1);
    await act('#pause');await act('#return');await act('#leave');
    const data=await p.db();A.equal(data.vault.relay.wins,0);A.equal(data.coins,120);A.equal(data.record[0].quit,true);
    A.equal(data.record[0].summary.relay.perfect,1);
    A.deepEqual(p.errors,[]);
    console.log('PASS input',w,h,touch?'touch':'keyboard','ult + perfect, cooldown, quit, archive');
  }finally{await p.context().close()}
}
(async()=>{const b=await launch();try{for(const spec of [[1440,810,false],[390,844,true],[844,390,true]])await realInput(b,...spec)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

