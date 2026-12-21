'use strict';
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict'),P=require('../src/coach.js');
const {setup}=require('./replay.cjs'),C=require('../src/campaign.js'),{frame,seek}=require('./showcase.cjs');
async function run(b,w,h,touch,shots){
  const p=await pageFor(b,w,h,touch),tap=s=>touch?p.tap(s):p.click(s);
  const cap=async(key,no)=>{
    await p.waitForTimeout(165);
    if((shots&&no)||process.argv.includes('view')){
      await p.mouse.move(4,4);await p.capture(shots&&no?'!'+no+'.png':'coach-'+w+'-'+key+'.jpg',95);
    }
    const bad=await p.evaluate(()=>[...document.querySelectorAll('#coachDialog[open],#coachDialog[open] button,#box button:not([data-res-hero]),#box,#coaching,#coaching button,.trainRows,.coachGear,.trainSigns,.trainHead,.rsFoot')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+3).map(x=>[x.id||x.className,x.scrollWidth,x.clientWidth]));
    A.deepEqual(bad,[],key+' '+JSON.stringify(bad));
  };
  try{
    const d=C.fresh();d.hero=1;d.hard=1;d.mute=true;d.contracts=[0,1,2];
    await p.load(d);const original=await p.db();
    await tap('#pathBtn');await tap('[data-res-tab="3"]');await tap('[data-crown="2"]');
    A(await p.isDisabled('#enterCourt'));await cap('locked');
    await tap('#viewCoach');await cap('guide',w===1440?'69-冠冕配装':w===390?'72-手机配装':null);
    A((await p.innerText('#coachDialog')).includes('尚未获得'));A(!(await p.innerText('#coachDialog')).includes('undefined'));
    await setup(p,152,true,true);await tap('#coachWatch');
    await p.evaluate(()=>{window.demoControls=()=>({})});
    await frame(p,.52);await cap('watch',w===390?'73-手机演示':null);
    await tap('#lessonRate');A.equal(await p.innerText('#lessonRate'),'2×');
    await tap('#lessonRate');A.equal(await p.innerText('#lessonRate'),'0.5×');
    await tap('#lessonRate');A.equal(await p.innerText('#lessonRate'),'1×');
    await seek(p,6.76);await frame(p,6.76);await cap('late',w===1440?'70-三星演示':null);
    const overlap=await p.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      const collide=(a,b)=>a.top<b.bottom&&a.left<b.right&&a.bottom>b.top&&a.right>b.left;
      return ['ult','dash','coaching','syncMeter','artHud','inventory'].flatMap((s,i,a)=>a.slice(i+1).filter(k=>!(s==='syncMeter'&&k==='artHud')&&collide(rect(s),rect(k))).map(k=>s+' x '+k));
    });
    A.deepEqual(overlap,[],w+' practice controls overlap');
    A(await p.evaluate(()=>game.coach.auto&&!game.difficulty&&game.contracts.length===0));
    await tap('#pause');A(await p.isHidden('#coaching'));await tap('#resume');
    const s=await p.tick(140);A.equal(s.state,'win');A.equal(await p.evaluate(()=>game.res.injuries),6);
    A.equal(await p.evaluate(()=>game.duel.taken),12);A((await p.innerText('#box')).includes('3 / 3'));
    await cap('win',w===1440?'71-三星战果':null);
    await tap('#damageBtn');A(!(await p.innerText('#damageDialog')).includes('undefined'));await tap('#exitReport');
    await p.evaluate(()=>resetDriver());await tap('#repeatWatch');await p.tick(2);
    if(touch)await tap('#takeOver');else await p.keyboard.press('f');
    A(await p.evaluate(()=>!game.coach.auto&&game.coach.manual>=1.9));
    await cap('interrupt');A(await p.isHidden('#takeOver'));A(await p.isHidden('#lessonRate'));
    await tap('#pause');await tap('#return');await tap('#leave');await cap('retreat');
    await p.evaluate(()=>resetDriver());await tap('#retryLesson');await p.tick(.26);
    A(await p.evaluate(()=>!game.coach.auto&&game.coach.manual===0));
    await tap('#pause');await tap('#return');await tap('#leave');await tap('#backLesson');
    A(await p.isDisabled('#enterCourt'));A.equal(await p.getAttribute('[data-crown="2"]','aria-pressed'),'true');
    await tap('#close');await p.reload();A.deepEqual(await p.db(),original);A.deepEqual(p.errors,[]);
    await tap('#start');A(await p.isHidden('#coaching'));
    console.log('PASS',w,'locked preview,',s.t,'seconds, 3 stars, takeover, retry, manual, zero db writes');
  }catch(e){await p.capture('coach-'+w+'-failed.jpg').catch(()=>{});throw e}
  finally{await p.context().close()}
}
(async()=>{
  const b=await launch(),shots=process.argv.includes('gallery');let bad=0;
  try{
    for(const a of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true]]){
      if(shots&&![1440,390].includes(a[0]))continue;
      if(process.argv.some(k=>/^\d+$/.test(k))&&!process.argv.includes(String(a[0])))continue;
      try{await run(b,...a,shots)}catch(e){console.error(e);bad++}
    }
  }finally{await b.close()}
  if(bad)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});