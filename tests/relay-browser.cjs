'use strict';
const assert=require('node:assert/strict');
const {launch,pageFor}=require('./browser.cjs'),{setup}=require('./replay.cjs'),C=require('../src/campaign.js');
const {frame}=require('./showcase.cjs');
async function custom(p,seed=379,recording=false){
  await p.click('#relayBtn');await p.click('[data-rtab="1"]');
  await p.selectOption('[data-member="0"]','4');await p.selectOption('[data-member="1"]','5');
  await p.selectOption('[data-route-code="0"]','26');await p.selectOption('[data-route-code="1"]','33');
  await p.selectOption('#relayZone','2');await p.selectOption('#relayRule','0');
  await setup(p,seed,true,recording);
}
async function run(b,w,h,touch,shots=false){
  const p=await pageFor(b,w,h,touch);
  let num=0;
  const cap=async(name,final)=>{
    if(['end','pause','pick'].includes(name))assert(await p.locator('#relayBar').isHidden(),name+' covered by countdown');
    if(['warning','tag'].includes(name))assert(await p.locator('#relayBar').isVisible(),name+' missing countdown');
    if(shots||process.argv.includes('view')){
      const file=shots&&final?'!'+final+'.png':'relay'+w+'-'+name+'.jpg';
      await p.capture(file);
    }
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('#box,#rsBody,.relayKit,.rsGoals,.relayTeam,.relaySetting,.rsFoot,.relayAlbum button,.relayPilot,.relayResult')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+3).map(x=>[x.className,x.clientWidth,x.scrollWidth]));
    if(overflow.length){console.warn(w,name,overflow.slice(0,3));num++}
  };
  try{
    const d=C.fresh();d.hero=3;d.mute=true;d.signs=[1,3];d.stage=6;d.hard=1;d.contracts=[0,1,2];await p.load(d);
    const initial=await p.db();
    await cap('home');
    await p.click('#relayBtn');await cap('daily',w===1440?'57-今日挑战':w===390?'62-手机接力':null);
    await p.click('[data-rtab="2"]');assert.equal(await p.locator('[data-team]').count(),28);
    await cap('album');await p.click('[data-team="22"]');
    await p.click('#flipTeam');assert.equal(await p.inputValue('[data-member="0"]'),'5');
    await p.selectOption('[data-member="1"]','5');assert.equal(await p.inputValue('[data-member="0"]'),'4');
    await p.click('#close');await custom(p);await cap('custom',w===1440?'58-自由组队':null);
    await p.click('#relayStart');
    await p.tick(.12);assert.equal(await p.locator('#hpface').getAttribute('data-model'),'Grok');
    await frame(p,4.97);await cap('warning',w===1440?'59-反击预警':null);
    assert(await p.locator('#tag').evaluate(b=>b.classList.contains('sharp')));
    await frame(p,5.46);await cap('tag',w===1440?'60-接力反击':w===390?'63-手机反击':null);
    assert.equal(await p.locator('#hpface').getAttribute('data-model'),'千问');
    assert.equal(await p.evaluate(()=>game.relay.perfect),1);
    await p.click('#pause');await cap('pause');
    await p.click('#damageBtn');assert((await p.innerText('#damageDialog')).includes('接力反击'));await p.click('#exitReport');
    await p.click('#resume');
    let s=await p.tick(40,'relay');assert.equal(s.special,'relay');await cap('pick');
    await p.keyboard.press('1');await p.tick(90,'relay');await p.click('[data-card="0"]');
    s=await p.tick(96);assert.equal(s.state,'win');await cap('end',w===1440?'61-接力战果':null);
    const first=await p.db();assert.equal(first.hero,initial.hero);assert.equal(first.metal,initial.metal+6*first.vault.relay.stars.reduce((n,k)=>n+C.countBits(k),0));
    assert.deepEqual(first.contracts,initial.contracts);assert.equal(first.vault.relay.wins,1);assert.equal(first.clears[2],0);
    await p.click('#damageBtn');await cap('report');assert(!(await p.innerText('#damageDialog')).includes('undefined'));
    await p.click('#exitReport');await p.evaluate(()=>resetDriver());await p.click('#again');
    s=await p.tick(96);assert.equal(s.state,'win');assert.equal((await p.db()).coins,first.coins);
    await p.click('#relayBack');await p.click('[data-rtab="0"]');await p.evaluate(()=>resetDriver());await p.click('#relayStart');
    s=await p.tick(100);assert(['win','lose'].includes(s.state));const v=await p.db();if(s.state==='win')assert.equal(v.vault.relay.days,1);
    await p.click('#home');await p.click('#archive');await p.click('[data-log="0"]');
    assert((await p.innerText('#damageDialog')).includes('双星接力'));
    await p.click('#exitReport');await p.click('#close');await p.reload();
    assert.deepEqual((await p.db()).vault.relay,v.vault.relay);
    await p.click('#start');assert(await p.locator('#tag').isHidden());assert(await p.locator('#relayBar').isHidden());
    assert.equal(await p.locator('#hpface').getAttribute('data-model'),'Claude');
    assert.deepEqual(p.errors,[]);assert.equal(num,0);console.log('PASS',w,h,'daily',s.state,'layouts',num);
  }catch(e){await p.capture('relay-'+w+'-failed.jpg').catch(()=>{});throw e}
  finally{await p.context().close()}
}
if(require.main===module)(async()=>{
  const gallery=process.argv.includes('gallery');
  const b=await launch();let errors=0;
  try{
    for(const spec of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true]]){
      if(gallery&&![1440,390].includes(spec[0]))continue;
      if(process.argv.some(s=>/^\d+$/.test(s))&&!process.argv.includes(String(spec[0])))continue;
      try{await run(b,...spec,gallery)}catch(e){console.error(spec,e);errors++}
    }
  }finally{await b.close()}
  if(errors)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={custom,run};
