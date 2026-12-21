'use strict';
// Use two different pairs and front-line heroes with and without an earned
// crown. All five finishers must be available without editing the profile.
const {launch,pageFor}=require('./browser.cjs'),C=require('../src/campaign.js');
const {spirePilot,verify}=require('./sky-browser.cjs');
const A=require('node:assert/strict'),gallery=process.argv.includes('gallery');
const val=s=>Number(s.replaceAll(',',''));
async function check(b,w,h,touch){
  const p=await pageFor(b,w,h,touch),tap=sel=>touch?p.tap(sel):p.click(sel);
  try{
    const d=C.fresh(),earned=[1440,390,320,844].includes(w);d.mute=true;
    if(earned){d.sky.xp[22]=48;d.sky.secret[22]=1;d.sky.branches[22]=2;d.sky.plans[3]=d.sky.bound[22]=1;d.forge.kits[22].wear=[0,11]}
    await p.load(d);const prev=await p.db();
    await tap('#teamBtn');await tap('[data-band-tab="5"]');
    if(!earned)await p.selectOption('#skyPair','12');
    await spirePilot(p);await tap('#testOde');await p.tick(4.62);
    await tap('#labCompare');A.equal(await p.locator('[data-lab-row]').count(),9);
    const original=await p.evaluate(()=>[game.hero,game.t,game.band.forge.end,Forge.forms(game),game.band.forge.odes]);
    await tap('#compareType');
    const inspect=async()=>{
      await verify(p);
      const bugs=await p.evaluate(()=>[...document.querySelectorAll('#compareDialog,.panelTitle:has(#compareType),#compareType,.benchEnds,.benchEnds>*,.benchEnds b,#compareDialog .labNums>div,#compareDialog .actions button')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>[x.id||x.innerText,x.scrollWidth,x.clientWidth]));
      A.deepEqual(bugs,[],w+' wide '+JSON.stringify(bugs));
      const outcome=await p.evaluate(()=>[...document.querySelectorAll('[data-bench-end]')].map(el=>[el.dataset.benchEnd,el.querySelector('span').textContent,el.querySelector('strong').textContent]));
      A.equal(outcome.length,5);A.equal(new Set(outcome.map(x=>x[0])).size,5);
      for(const [id,hit,total] of outcome){A(val(hit)>0&&val(hit)<=val(total),id+': '+hit+' / '+total)}
      const totals=outcome.map(q=>val(q[2]));
      A.deepEqual(totals,totals.slice().sort((a,b)=>b-a));return outcome;
    };
    for(const mode of [0,2,1]){
      await tap('[data-dummy="'+mode+'"]');
      const rows=await inspect();
      if(mode===1){
        const geom=await p.evaluate(()=>{
          const d=document.querySelector('#compareDialog'),a=d.querySelector('.actions button'),r=a.getBoundingClientRect();
          return [d.clientHeight,d.scrollHeight,Math.round(r.y),Math.round(r.bottom),innerHeight];
        });
        console.log('size',w,geom);
      }
      const playAll=w===1440||w===390;
      for(const id of playAll?[3,2,1,0,4]:[0,4]){
        await tap('[data-bench-end="'+id+'"]');
        const nums=(await p.locator('.labNums b').allInnerTexts()).map(val),e=rows.find(row=>row[0]===String(id));
        A.equal(nums[1],val(e[1]));A.equal(nums.reduce((s,x)=>s+x,0),val(e[2]));
        A.equal((await p.innerText('.benchDetail')).includes('王座回响'),!!(earned&&id===4));
      }
      if(mode===1&&gallery&&(w===1440||w===390)){
        await p.mouse.move(1,1);await p.capture(w===1440?'!203-五招对比.png':'!204-手机五招对比.png');
      }
    }
    await tap('#bestForm');A.equal(await p.getAttribute('.benchEnds button:first-of-type','aria-pressed'),'true');
    await tap('[data-bench-end="2"]');await tap('#exitCompare');await p.waitForTimeout(70);
    A.deepEqual(await p.evaluate(()=>[game.hero,game.t,game.band.forge.end,Forge.forms(game),game.band.forge.odes]),original);
    await tap('#labCompare');await tap('#compareType');await tap('[data-bench-end="1"]');await tap('#useForm');
    await p.waitForTimeout(64);A.equal(await p.evaluate(()=>game.band.forge.end),1);
    await tap('#labCompare');await tap('[data-lab-row="3"]');const chosen=await p.innerText('[data-lab-row="3"] b');
    await tap('#compareType');await tap('[data-bench-end="4"]');await tap('[data-dummy="2"]');
    await tap('#compareType');A.equal(await p.innerText('[data-lab-row][aria-pressed="true"] b'),chosen);
    await tap('#compareType');
    const forecast=val(await p.innerText('[data-bench-end="4"] strong'));
    await tap('#watchForm');await p.waitForTimeout(67);
    // After watch, the active simulation *is* a fresh lab. Attach only on
    // the next render and leave the lab's fixed formation seed unchanged.
    await p.evaluate(()=>{
      const step=Sim.prototype.step;
      Sim.prototype.step=function(dt,direction){window.game=this;return step.call(this,dt,direction)};
    });
    await p.tick(9.42);
    const actual=await p.evaluate(()=>[game.forgeLab.score?.total,game.band.forge.end,game.band.forge.echoes,game.band.forge.odes,game.forgeLab.mode,game.forgeLab.score?.v.name]);
    A.deepEqual(actual,[forecast,4,+earned,1,2,chosen]);await tap('#labBack');A.deepEqual(await p.db(),prev);
    A.deepEqual(p.errors,[]);
    console.log('PASS',w,h,'five endings × three formations, cancel, use, keep branch, 9-second prediction matches replay',actual.join('/'));
  }catch(e){await p.capture('five-'+w+'-debug.jpg',160);throw e}
  finally{await p.context().close()}
}
(async()=>{
  const b=await launch();
  try{
    const ws=process.argv.slice(2).map(Number).filter(Boolean);
    for(const [w,h] of [[1440,810],[390,844],[320,568],[844,390],[768,1024],[1366,768]])if(!ws.length||ws.includes(w))await check(b,w,h,w<880);
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1690));process.exitCode=1});
