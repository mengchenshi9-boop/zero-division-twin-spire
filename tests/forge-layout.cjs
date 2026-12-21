'use strict';
// Exercise all schools, branches, finishers and tactics in the most crowded
// intermission. Check buttons by hit testing instead of relying on screenshots.
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict'),C=require('../src/campaign.js');
const viewport=[[1440,810],[390,844],[320,568],[768,1024],[844,390],[1280,720],[1024,768],[1366,768],[1512,650]];
async function test(browser,width,height){
  const touch=width<880, p=await pageFor(browser,width,height,touch);
  const d=C.fresh();d.band.enabled=true;d.forge.unlocks.fill(7);d.sky.xp.fill(48);d.forge.pages.fill(3);d.mute=true;
  try {
    await p.load(d);
    const old=await p.db();
    for(const sel of ['#rushBtn','#octaveStart','#tunePair'])await (touch?p.tap(sel):p.click(sel));
    await p.waitForSelector('#tuneDialog[open]');
    await p.waitForTimeout(295);
    const outcome=await p.evaluate(async()=>{
      await document.fonts.ready;
      const issues=[],menu=document.querySelector('#tuneDialog');
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const all=(s,fn)=>menu.querySelectorAll(s).forEach(fn);
      let count=0;
      for(let i=0;i<36;i++){
        all('select',(e,k)=>{
          const el=menu.querySelector('[data-adjust="'+k+'"]');
          el.value=String(k?i%6:Math.floor(i/6));el.dispatchEvent(new Event('change'));
        });
        menu.querySelector('[data-tune-end="'+(i%5)+'"]').click();
        menu.querySelector('[data-style-id="'+(i%3)+'"]').click();
        if(menu.querySelectorAll('.octaveCells button').length!==9||menu.querySelectorAll('.tuneEnds button').length!==5)throw Error('lost buttons');
        if(menu.scrollWidth>menu.clientWidth+2)issues.push([i,'dialog width']);
        for(const sel of ['#cancelTune','#applyTune','#randomTune']){
          const r=rect(sel),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          if(!document.querySelector(sel).contains(t)||r.bottom>innerHeight+1||r.y<0)issues.push([i,sel,r.y,r.bottom]);
        }
        all('button, .forgeLine, .forgeLine h3, .comboForms, .tuneStyles, .tuneEnds, .octaveCells',e=>{
          if(e.scrollWidth>e.clientWidth+2)issues.push([i,e.className||e.dataset.newCell||e.innerText,e.scrollWidth,e.clientWidth]);
        });
        count++;
      }
      return {count,issues};
    });
    A.deepEqual(outcome.issues,[],width+'×'+height+' '+JSON.stringify(outcome.issues.slice(0,4)));
    await (touch?p.tap('#cancelTune'):p.click('#cancelTune'));
    A.deepEqual(await p.db(),old);A.deepEqual(p.errors,[]);
    console.log('PASS',width,height,outcome.count,'builds, 5 finishers, 3 tactics, visible cancel and confirm, unchanged preset');
  }catch(e){await p.capture('tune-layout-fail-'+width+'.jpg',50);throw e}
  finally{await p.context().close()}
}
(async()=>{
  const b=await launch();try{
    for(const [w,h] of viewport)await test(b,w,h);
  }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,920));process.exitCode=1});
