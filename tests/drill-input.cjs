'use strict';
// Drive the shipped page with real key/pointer events and a controlled frame clock.
const {pageFor,launch}=require('./browser.cjs'),A=require('node:assert/strict'),C=require('../src/campaign.js');
const gallery=process.argv.includes('gallery');
async function run(b,w,h,touch){
 const p=await pageFor(b,w,h,touch),click=id=>touch?p.tap(id):p.click(id);
 const frames=n=>p.evaluate(n=>drive(n),n);
 const press=async(id,key)=>{if(touch)await click('#'+id);else await p.keyboard.press(key);return frames(1)};
 const cap=async(label,desktop,phone)=>{
    if(gallery&&(w===1440&&desktop||w===390&&phone))await p.capture('!'+(w===1440?desktop:phone)+'.png',243);
    else if(process.argv.includes('view'))await p.capture('steps-'+w+'-'+label+'.jpg',220);
    else await p.waitForTimeout(164);
    const fail=await p.evaluate(()=>{
      const items=document.querySelectorAll('#box,#drillCard,#drillHelp,#drillDots,.actions,.drillReceipt,.bandHint');
      const errors=Array.from(items).filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+3).map(el=>el.id||el.className);
      const btn=document.querySelector('#controls button.learn');
      if(btn&&document.getElementById('overlay').hidden){
        const r=btn.getBoundingClientRect();
        if(!btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push('button');
        const sr=btn.querySelector('span').getBoundingClientRect();
        if(sr.bottom>innerHeight+.5||sr.right>innerWidth+.5)errors.push('label');
      }
      return errors;
    });
    A.deepEqual(fail,[],w+' '+label+' overflow '+fail);A.deepEqual(p.errors,[]);
 };
 try{
   const seed=C.fresh();seed.hero=2;seed.band.mate=3;seed.band.auto=true;seed.mute=true;seed.stage=3;
   await p.load(seed);await click('#teamBtn');await p.selectOption('[data-team-member="0"]','4');await p.selectOption('[data-team-member="1"]','5');
   await p.evaluate(()=>{
     let t=performance.now(),raf;
     window.requestAnimationFrame=f=>{raf=f;return 1};
     const base=Sim.prototype.step;
     Sim.prototype.step=function(dt,inp){window.gg=this;return base.call(this,dt,inp)};
     window.drive=n=>{
       for(let j=0;j<n;j++){t+=50;raf(t)}
       return {hero:gg.hero,step:gg.drill?.step,ready:Concert.counter(gg),auto:gg.band.auto,tries:gg.drill?.tries};
     };
   });
   await cap('entry');await click('#trainTeam');let st=await frames(4);
   A.equal(st.hero,4);A(!st.auto);A.equal(st.step,0);
   await cap('start');await click('#pause');await cap('pause');await click('#home');A.equal(await p.inputValue('[data-team-member="0"]'),'4');A.deepEqual(await p.db(),seed);
   await click('[data-band-tab="2"]');await click('#trainTeam');await frames(3);
   await press('tag','f');await frames(1);A.match(await p.innerText('#drillHelp'),/先冲刺/);
   await press('dash','Space');st=await frames(30);A.equal(st.tries,1);
   await press('dash','Space');await frames(4);await cap('perfect','104-冲刺换人练习','107-手机换人练习');
   st=await press('tag','f');A.equal(st.step,1);A.equal(st.hero,5);
   await frames(18);await press('joint','g');await frames(9);await cap('joint','105-合击追击练习','108-手机合击练习');
   st=await press('tag','f');A.equal(st.step,2);A.equal(st.hero,4);
   await frames(44);await press('tag','f');A.equal((await frames(1)).step,2);
   st=await frames(57);A.equal(st.tries,2);
   for(let j=0;j<28&&!st.ready;j++)st=await frames(4);
   A(st.ready);await cap('gold','106-首领金环练习','109-手机金环练习');
   st=await press('tag','f');A.equal(st.step,3);await frames(40);await cap('win','110-连招三步完成','111-手机练习结算');
   A.match(await p.innerText('#box'),/练习完成/);A.deepEqual(await p.db(),seed);
   await click('#again');st=await frames(3);A.equal(st.step,0);A.equal(st.tries,0);
   await click('#pause');await click('#resume');st=await frames(2);A.equal(st.step,0);
   await press('dash','Space');await press('tag','f');await frames(19);await press('joint','g');await press('tag','f');
   st=await frames(66);for(let j=0;j<15&&!st.ready;j++)st=await frames(2);
   A(st.ready);await press('tag','f');await frames(40);A.match(await p.innerText('#box'),/一次通过/);
   await click('#trainGo');st=await frames(4);A.equal(st.step,undefined);A(st.auto);
   A.equal(st.hero,4);A.equal((await p.db()).band.mate,5);A(await p.isHidden('#drillCard'));A.equal(await p.locator('.learn').count(),0);
   A.deepEqual(p.errors,[]);console.log('PASS',w,h,'guided steps, recover, retry, saved draft unchanged, deployed team');
 }finally{await p.context().close()}
}
(async()=>{const b=await launch();try{
 for(const spec of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true],[768,1024,true]]){
   if(process.argv.some(x=>/^\d+$/.test(x))&&!process.argv.includes(''+spec[0]))continue;
   await run(b,...spec);
 }
}finally{await b.close()}})().catch(e=>{console.error(String(e.stack).slice(0,1260));process.exitCode=1});
