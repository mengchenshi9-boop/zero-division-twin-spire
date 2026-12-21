'use strict';
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict');
const {master}=require('./res-gallery.cjs'),{setup}=require('./replay.cjs');
async function test(b,w,h,touch){
  const p=await pageFor(b,w,h,touch),tap=s=>touch?p.tap(s):p.click(s);
  try{
    const d=master(4);d.stage=2;await p.load(d);await setup(p);
    await tap('#trial');await p.tick(300.1,'draft');
    const choose=async()=>{
      const i=await p.evaluate(()=>game.choices.findIndex(c=>c.kind==='assist'&&c.mode!==2));
      A(i>=0);await tap('[data-card="'+i+'"]');
    };
    // Opening choices may precede the first frame. Use the DOM to select support.
    if(!await p.evaluate(()=>window.game))await tap('.aidCard:has(.cardtop span:not(:text-is("爆发")))');
    else await choose();
    await p.tick(300.16);await tap('#pause');
    A.equal(await p.getAttribute('#autoBurst','aria-pressed'),'false');
    await tap('#autoBurst');A.equal(await p.getAttribute('#autoBurst','aria-pressed'),'true');
    A.equal((await p.db()).autoBurst,true);A.equal((await p.db()).autopick,0);
    if(process.argv.includes('view'))await p.capture('autoburst-'+w+'.jpg');
    await tap('#resume');
    for(let i=0;i<24;i++){
      const n=await p.evaluate(()=>game.assists.length);
      if(n===6)break;
      const s=await p.tick(520,'draft');
      A.equal(s.state,'level');
      if(s.special==='surge')await tap('[data-card="0"]');else await choose();
    }
    const team=await p.evaluate(()=>game.assists.map(x=>x.id));
    A.equal(team.length,6);
    const count=await p.evaluate(()=>game.aidCount);
    for(let i=0;i<4;i++){
      const s=await p.tick(710,'draft');
      A.equal(s.special,'surge');
      A.deepEqual(await p.evaluate(()=>game.assists.map(x=>x.id)),team);
      if(await p.evaluate(n=>game.aidCount>n,count))break;
      await tap('[data-card="0"]');
    }
    const total=await p.evaluate(()=>game.aidCount);
    A(total>count);await tap('[data-card="1"]');
    await p.tick(await p.evaluate(()=>game.t+.24));await tap('#pause');
    await tap('#autoBurst');await tap('#resume');
    for(let i=0;i<4;i++){
      const s=await p.tick(910,'draft');A.equal(s.state,'level');
      if(s.special!=='surge')break;
      await tap('[data-card="0"]');
    }
    A(await p.evaluate(()=>game.choices.every(c=>c.kind==='assist')));
    A.equal((await p.db()).autoBurst,false);
    A.deepEqual(p.errors,[]);console.log('PASS',w,h,total-count,'bursts, no replacements, manual variations, restored manual support');
  }catch(e){await p.capture('burst-failed-'+w+'.jpg').catch(()=>{});throw e}
  finally{await p.context().close()}
}
(async()=>{const b=await launch();try{for(const spec of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true]])await test(b,...spec)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
