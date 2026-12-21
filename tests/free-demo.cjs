'use strict';
const A=require('node:assert/strict'),{launch,pageFor}=require('./browser.cjs');
const {frame,seek}=require('./showcase.cjs'),{setup}=require('./replay.cjs');
async function test(browser,w,h){
  const p=await pageFor(browser,w,h,h>w||h<500);
  const press=sel=>p.locator(sel)[h>w||h<500?'tap':'click']();
  try{
    await press('nav .sound');await press('#pathBtn');await press('[data-res-hero="5"]');
    await press('[data-res-tab="2"]');await press('[data-donor="4"]');
    const before=await p.db();
    A.equal(before.vault.paths[13],0);
    await p.capture('free'+w+'-echo.jpg');
    await setup(p,212,true,true);
    await press('[data-try-echo="13"]');
    await frame(p,.0+300.3);await p.capture('free'+w+'-cut.jpg');
    const s=await p.evaluate(()=>[game.res.path,game.res.known[13],game.res.duets,game.trial,game.res.echo]);
    A.deepEqual(s,[15,3,1,true,13]);A.deepEqual(await p.db(),before);
    await frame(p,301.2);await p.capture('free'+w+'-fight.jpg');
    A((await p.evaluate(()=>game.damageLog.duet.total))>0);
    const one=await p.tick(380,'surge');A.equal(one.special,'surge');
    const old=await p.evaluate(()=>game.choices.map(c=>c.token));A.equal(old.length,3);
    await press('[data-branch="1"]');await p.capture('free'+w+'-surge.jpg');await press('[data-card="2"]');
    A.equal(await p.evaluate(()=>game.res.fork),1);
    A.equal(await p.evaluate(()=>game.res.surge),old[2]);await p.tick(390);
    await press('#pause');await press('#return');await press('#leave');await press('#again');await p.evaluate(()=>resetDriver());await frame(p,300.92);
    A.equal(await p.evaluate(()=>game.res.duets),1);
    await press('#pause');await press('#return');await press('#leave');await press('#home');
    A.deepEqual(await p.db(),before);
    await p.evaluate(()=>resetDriver());await press('#start');await p.tick(1.33);
    A.equal(await p.evaluate(()=>game.res.echo),-1);A.equal(await p.evaluate(()=>game.res.duets),0);
    A.deepEqual(p.errors,[]);console.log('PASS duet demo, free switch, retry, campaign unchanged',w,h);
  }finally{await p.close()}
}
(async()=>{const b=await launch();try{
  for(const row of [[1440,810],[390,844],[844,390],[320,568]])await test(b,...row);
}finally{await b.close()}})().catch(e=>{console.error(e.stack?.slice(0,940));process.exitCode=1});

