'use strict';
const {launch,pageFor}=require('./browser.cjs');
const {play}=require('./expedition.cjs'),{setup}=require('./replay.cjs');
const Sim=require('../src/sim.js'),C=require('../src/campaign.js'),A=require('node:assert/strict');
let tested=0;
for(let h=0;h<8;h++){
  const {d,g}=play({h,z:h,dt:1/60});
  A.equal(g.state,'win');
  const log=C.summary(g),damage=Object.values(log.damage);
  A.equal(damage.reduce((a,b)=>a+b.kills,0),g.kills);
  A.equal(damage.reduce((a,b)=>a+b.boss,0),g.boss.maxHp);
  A(log.damage[g.base.weapon].total>0);A(log.damage.ult.total>0);A(log.ultimates>0);
  A(!Object.hasOwn(g.damageLog,'undefined'));
  C.settle(d,g);A.deepEqual(C.normalize(d).record,d.record);tested++;
}
const tiny=new Sim(0,0);tiny.source='rail';const e=tiny.addEnemy('bug',0,0);
tiny.hit(e,1e6,'#fff');A.equal(tiny.damageLog.rail.total,e.maxHp);
console.log('Exact boss and kill totals, starter weapons and ultimates OK',tested);
async function screen(browser,w,h,touch){
  const p=await pageFor(browser,w,h,touch);
  try{
    const press=s=>touch?p.tap(s):p.click(s);
    const inspect=async name=>{
      await p.capture('report-'+w+'-'+name+'.jpg');
      const overflow=await p.evaluate(()=>{
        const errors=[];
        for(const e of document.querySelectorAll('#damageDialog,#box,.dpsRow,.summary,.dpsTabs,.logRow,.pause .tools,.panelTitle')){
          if(e.clientWidth&&e.scrollWidth>e.clientWidth+5)errors.push([e.id||e.className,e.scrollWidth-e.clientWidth]);
        }
        return errors;
      });A.deepEqual(overflow,[]);
    };
    const d=C.fresh();d.mute=true;d.hero=4;d.stage=4;d.signs=[2,8];
    await p.load(d);await setup(p);await press('#start');
    let s=await p.tick(93);A.equal(s.state,'play');await press('#pause');await press('#damageBtn');
    await inspect('pause');await press('[data-chart="boss"]');A.match(await p.locator('#dpsGraph').innerText(),/尚未/);
    await p.keyboard.press('Escape');await p.waitForSelector('#damageDialog',{state:'hidden'});
    await press('#resume');s=await p.tick(310);A.equal(s.state,'win');await inspect('win');
    const before=await p.db();await press('#damageBtn');await inspect('all');
    const text=await p.locator('#dpsGraph').innerText();A(text.includes('反叛双枪'));
    await press('[data-chart="boss"]');await inspect('boss');A(await p.locator('.dpsRow').count()>0);
    await press('#exitReport');A.deepEqual(await p.db(),before);await press('#home');await press('#archive');
    await inspect('list');await press('[data-log="0"]');A.equal(await p.locator('#dpsGraph').innerText(),text);
    await p.reload();await press('#archive');await press('[data-log="0"]');A.equal(await p.locator('#dpsGraph').innerText(),text);
    await press('[data-chart="kills"]');await press('#exitReport');A.deepEqual(p.errors,[]);
    console.log('PASS report',w,s.kills);
  }finally{await p.close()}
}
(async()=>{
  const b=await launch();
  try{for(const args of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true]])await screen(b,...args)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

