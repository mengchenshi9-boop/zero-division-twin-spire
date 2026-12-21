'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),W=require('../src/armory.js');
const {launch,pageFor}=require('./browser.cjs'),{driver}=require('./team-browser.cjs');
const gallery=process.argv.includes('gallery');
async function check(b,w,h,touch){
  const p=await pageFor(b,w,h,touch);
  const tap=s=>touch?p.tap(s):p.click(s);
  const cap=async(a,b)=>{
    if(!gallery)return;
    const key=w===1440?a:w===390?b:null;
    if(key){await p.mouse.move(2,2);await p.capture('!'+key+'.png',230)}
  };
  const inspect=async selector=>{
    const errors=await p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>[e.id||e.className,e.clientWidth,e.scrollWidth]),selector);
    A.deepEqual(errors,[]);A.deepEqual(p.errors,[]);A(!/undefined|NaN|\[object Object\]/.test(await p.innerText('body')));
  };
  try{
    const d=C.fresh();d.hero=4;d.band.mate=5;d.mute=true;
    await p.load(d);const empty=await p.db();
    await tap('#teamBtn');await tap('#toChart');await tap('#endPicker');
    A.equal(await p.locator('[data-end]').count(),5);
    await tap('[data-end="3"]');A(await p.isDisabled('#endSelect'));A.match(await p.innerText('#endSelect'),/双向/);
    await inspect('#endDialog,#endDialog .actions,.endGrid,.endGrid button,.endTrack');
    await driver(p);await p.evaluate(()=>{
      const prev=demoControls;
      window.demoControls=g=>g.forgeLab?{x:0,y:0}:prev(g);
      const origin=CombatFX.prototype.event;
      window.ends=[];
      CombatFX.prototype.event=function(e,t){if(e.type==='answerHit')ends.push(e.end);return origin.call(this,e,t)};
    });
    for(const id of [3,2,1,0]){
      await tap('[data-end="'+id+'"]');
      if(id===2)await cap('148-终式改造','149-手机终式改造');
      await tap('#endTry');
      const before=await p.tick(.18);A(before.t>.15);
      for(let tick=.22;tick<5.35;tick+=.21){
        await p.tick(tick);
        if(tick>4.78&&tick<4.96&&id){
          const keys=[null,['150-贯星追击','151-手机贯星追击'],['152-霜环清弹','153-手机霜环清弹'],['154-花火绽放','155-手机花火绽放']];
          await cap(...keys[id]);
        }
      }
      const trial=await p.evaluate(()=>[game.band.forge.end,game.band.forge.answers,game.forgeLab.mode,game.damageLog.reply.total,ends.at(-1)]);
      A.equal(trial[0],id);A.equal(trial[1],1);A.equal(trial[2],[0,1,0,2][id]);A(trial[3]>0);A.equal(trial[4],id);
      await tap('#labCompare');A.equal(await p.locator('[data-lab-row]').count(),9);
      if(id)A((await p.innerText('#compareDialog .panelTitle')).includes(W.ends[id].name));
      await inspect('#compareDialog,.cmpGrid,#forgeLab,#endDialog');
      await tap('#exitCompare');await p.waitForTimeout(65);
      await tap('#labBack');await p.evaluate(()=>resetDriver());
      A(await p.isVisible('#endDialog'));A.equal(await p.getAttribute('[data-end="'+id+'"]','aria-pressed'),'true');
      A.deepEqual(await p.db(),empty);
      if(![1440,390].includes(w))break;
    }
    await p.keyboard.press('Escape');await p.waitForTimeout(80);
    A(await p.isVisible('#endPicker'));A(await p.isHidden('#endDialog'));
    const book=C.fresh();book.mute=true;book.band.enabled=true;book.forge.ore=150;
    book.forge.pages.fill(3,198,207);
    await p.load(book);await tap('#teamBtn');await tap('#toChart');await tap('#endPicker');
    for(const [id,cost] of [[2,25],[1,45],[3,75]]){
      const old=await p.db();await tap('[data-end="'+id+'"]');
      A((await p.innerText('#endSelect')).includes(''+cost));await tap('#endSelect');
      const doc=await p.db();A.equal(doc.forge.ore,old.forge.ore-cost);
      A.equal(doc.forge.ends[22],0);A.equal(doc.forge.unlocks[22],old.forge.unlocks[22]|1<<(id-1));
      A.match(await p.innerText('#endSelect'),/装入编队/);
    }
    await tap('[data-end="2"]');await tap('#endSelect');A.match(await p.innerText('#endPicker'),/霜环/);
    await tap('#forgeSave');await p.reload();const latest=await p.db();
    A.equal(latest.forge.ends[22],2);A.equal(latest.forge.ore,5);
    await tap('#teamBtn');await tap('#flipTeam');await tap('#toChart');A.match(await p.innerText('#endPicker'),/霜环/);
    await tap('#endPicker');await tap('[data-end="1"]');await tap('#endSelect');await tap('#close');A.deepEqual(await p.db(),latest);
    if([1440,390].includes(w)){
      await driver(p);await tap('#rushBtn');await tap('#octaveStart');await tap('#tunePair');
      await tap('[data-tune-end="1"]');await inspect('#tuneDialog,.tuneEnds,.tuneEnds button');
      await cap('156-战间更换终式','157-手机战间换终式');await tap('#applyTune');
      const next=await p.tick(465,'relic');A.equal(next.won,2);
      await tap('#tunePair');await tap('[data-tune-end="3"]');await tap('#applyTune');
      const s=await p.tick(693);A.equal(s.state,'win');await tap('#home');
      const used=await p.db();A.equal(used.forge.ends[22],2);
      const f=used.record[0].summary.forge;A.equal(f.end,3);A.deepEqual(f.history.map(x=>x.end),[1,1,3,3,3,3,3,3]);
      await tap('#archive');await tap('[data-log="0"]');await tap('[data-reprise="0"]');A.match(await p.innerText('#endPicker'),/贯星/);
      await tap('#close');await tap('[data-log="0"]');await tap('[data-reprise="5"]');A.match(await p.innerText('#endPicker'),/花火/);
      await tap('#close');await tap('#close');A.deepEqual(await p.db(),used);
    }
    A.deepEqual(p.errors,[]);console.log('PASS ending workshop, free trial, upgrades, draft and return',w,h);
  }catch(e){await p.capture('end-'+w+'-error.jpg');throw e}
  finally{await p.context().close()}
}
(async()=>{
  const b=await launch();
  try{
    for(const v of [[1440,810,false],[390,844,true],[320,568,true],[844,390,true],[768,1024,true]]){
      if(process.argv.some(s=>/^\d+$/.test(s))&&!process.argv.includes(String(v[0])))continue;
      await check(b,...v);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
