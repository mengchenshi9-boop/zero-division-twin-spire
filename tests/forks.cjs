'use strict';
const {launch,pageFor}=require('./browser.cjs'),{setup}=require('./replay.cjs');
const assert=require('node:assert/strict');
async function roads(b,w,h,touch,mode=0){
  const p=await pageFor(b,w,h,touch);
  try{
    const press=sel=>touch?p.tap(sel):p.click(sel);
    const check=async name=>{
      const errors=await p.evaluate(()=>{
        const issues=[];
        for(const el of document.querySelectorAll('#outfit button,.road,.roadPhoto,.roadGift,.roadGift>div,.roadBottom,.roads .act,.roadPhoto b,.course>div,.roads .actions,#box')){
          if(!el.clientWidth)continue;
          if(el.scrollWidth>el.clientWidth+3)issues.push([el.className||el.id,el.scrollWidth-el.clientWidth]);
          if(el.closest('#outfit')){
            const r=el.getBoundingClientRect();
            if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&document.getElementById('overlay').hidden)issues.push([el.id,'blocked']);
          }
        }
        return issues;
      });console.log(name,w,errors);assert.deepEqual(errors,[]);
    };
    await p.waitForTimeout(610);
    await check('home');await p.capture('home-'+w+'.jpg');
    await press('nav .sound');
    await p.evaluate(()=>{
      const j=Journey.plan;
      Journey.plan=()=>{
        let seed=215*3523;
        return j(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
      };
    });
    await press('#journeyBtn');await check('fork');await p.capture('route-'+w+'.jpg');
    if(!mode)return;
    await press('#tripRisk');await press('[data-pact="0"]');await press('#resetPacts');await press('#pactBack');
    await setup(p,215);
    await press('[data-road="0"]');
    let snap=await p.tick(600);
    console.log(w,snap.state,snap.title,snap.t);
    assert.equal(snap.state,'route');
    await p.capture('shift-'+w+'.jpg');await check('next');
    await press('#cashOut');
    if(mode===2){
      await press('#cashIn');assert.equal((await p.db()).record[0].round,1);
      assert.equal(await p.locator('.prizeItems>button').count(),1);return;
    }
    await press('#keepGoing');
    if(!touch)await p.keyboard.press('Digit1');else await press('[data-road="0"]');
    snap=await p.tick(600);assert.equal(snap.state,'route');
    await press('[data-road="1"]');snap=await p.tick(600);
    assert.equal(snap.state,'win');assert.equal(snap.title,'三境远征胜利');
    const saved=await p.db();
    assert.equal(saved.bestRoute,3);assert.equal(saved.journeys,1);assert.equal(saved.runs,1);assert.equal(saved.wins,1);
    assert.equal(saved.record[0].round,3);assert.equal(saved.record[0].route,true);
    assert.equal(await p.locator('.prizeItems>button').count(),4);
    assert.match(await p.locator('.prizeItems').innerText(),/传说/);
    assert(!saved.stars.some(Boolean));
    await p.capture('end-trip-'+w+'.jpg');await press('#again');await press('#routeBack');
    await press('#archive');assert.match(await p.locator('.logRow').innerText(),/三境远征/);
  }finally{assert.deepEqual(p.errors,[]);await p.close()}
}
(async()=>{
  const b=await launch();
  try{
    for(const args of [[1440,810,false,1],[390,844,true,1],[844,390,true,2],[320,568,true],[360,640,true],[768,1024,true],[1024,768,false],[1280,720,false]]){
      if(process.argv[2]&&!process.argv.slice(2).includes(String(args[0])))continue;
      await roads(b,...args);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

