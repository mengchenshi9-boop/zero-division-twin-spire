'use strict';
const assert=require('node:assert/strict'),{pageFor,launch,key}=require('./browser.cjs'),C=require('../src/campaign.js'),R=require('../src/resonance.js');
const {setup}=require('./replay.cjs'),{veteran}=require('./court.cjs');
async function leave(p){
  await p.click('#pause');await p.click('#return');await p.click('#leave');await p.waitForSelector('#box.end');
}
async function exercise(browser,w=1440,h=810,touch=w<h,capture=false){
  const p=await pageFor(browser,w,h,touch);
  const frame=async name=>{if(capture)await p.capture('p'+w+'-'+name+'.jpg',230)};
  try{
    const old=veteran(4);old.schema=3;old.coins=3731;old.mute=true;delete old.vault;
    await p.evaluate(d=>localStorage.setItem('zero-division.expedition.v3',JSON.stringify(d)),old);
    await p.reload();
    let v=await p.db();
    assert.equal(v.coins,3731);assert.equal(v.schema,7);
    assert.deepEqual(v.gear,old.gear);assert.deepEqual(v.wear,old.wear);assert.deepEqual(v.stars,old.stars);
    await p.click('#pathBtn');await frame('entry');
    await p.click('[data-res-hero="5"]');
    await p.click('[data-side="33"]');await p.click('[data-track="16"]');
    assert.equal((await p.db()).vault.focus[5],1);
    await p.click('[data-res-tab="1"]');await p.click('[data-emitter="0"]');
    await p.click('[data-payload="0"]');await p.click('#reverse');await frame('recipe');
    await p.click('#pinRecipe');
    const q=R.find('blade','rail');
    assert.equal((await p.db()).vault.targets[5],q.id);
    await p.click('[data-res-tab="0"]');await p.click('[data-preset="16"]');await p.click('#saveBuild');
    await p.click('[data-track="15"]');await p.reload();await p.click('#pathBtn');
    await p.click('[data-preset="16"]');await frame('preset');await p.click('#applyBuild');
    const savedBuild=await p.db();
    assert.equal(savedBuild.vault.focus[5],1);assert.equal(savedBuild.vault.builds[16].target,q.id);
    assert.equal(savedBuild.vault.targets[5],q.id);assert.equal(savedBuild.vault.builds[16].side,1);
    assert.deepEqual(savedBuild.signs,old.signs);assert.deepEqual(savedBuild.wear,old.wear);
    await p.click('[data-res-tab="1"]');
    console.log(w,'migration, preset and tracking OK');
    await setup(p,152);await p.click('#tryRecipe');
    let s=await p.tick(304.2);assert.equal(s.state,'play');await frame('demo');
    let state=await p.evaluate(()=>Resonance.snap(game));
    assert.equal(state.path,16);assert.equal(state.fork,1);assert.equal(state.links[0],q.id);
    assert.equal(state.links.length,2);assert(state.used.includes(q.id));
    await p.click('#pause');await frame('pause');await p.click('#wire');await frame('rewire');
    const resume=await p.locator('#resume').elementHandle();
    await p.click('[data-rewire="0"]');await p.click('#wireYes');await p.waitForSelector('#box.pause');
    assert.equal((await p.evaluate(()=>game.res.links[0].id)),0);
    assert(await resume.evaluate(b=>{const q=b.getBoundingClientRect();return b.isConnected&&b.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))}),'resume must be clickable immediately after changing a recipe');
    if(touch)await p.tap('#resume');else await p.click('#resume');await p.tick(309.52);await leave(p);
    await p.click('#damageBtn');await frame('mix-log');
    assert(!(await p.locator('#damageDialog').innerText()).includes('undefined'));
    await p.click('#exitReport');
    v=await p.db();assert.equal(v.vault.book.filter(Boolean).length,0);assert.equal(v.runs,old.runs);
    await p.click('#home');
    console.log(w,'full-power test, rewire and report OK');
    await p.evaluate(()=>resetDriver());
    await p.click('#pathBtn');await p.click('[data-res-hero="4"]');await p.click('[data-track="13"]');
    await p.click('#pathGo');
    s=await p.tick(120,'path');assert.equal(s.special,'path');await frame('pick-path');
    await p.keyboard.press('r');assert.equal(await p.locator('.card').count(),3);await p.click('[data-card="1"]');
    s=await p.tick(130,'fusion');assert.equal(s.special,'fusion');await frame('pick-fusion');
    await p.click('#deferLink');const deferred=s.level;
    s=await p.tick(140,'fusion');assert.equal(s.special,'fusion');assert(s.level>deferred);await p.click('[data-card="0"]');
    s=await p.tick(170,'fork');assert.equal(s.special,'fork');await frame('pick-fork');
    await p.click('[data-card="1"]');
    s=await p.tick(235);assert.equal(s.state,'play');await frame('battle');
    s=await p.tick(380);assert.equal(s.state,'win');await frame('result');
    v=await p.db();assert.equal(v.vault.paths[13],2);assert(v.vault.book.filter(Boolean).length);
    assert.equal(v.record[0].summary.res.fork,1);
    await p.click('#home');await p.click('#pathBtn');await p.click('[data-res-hero="0"]');await p.click('[data-res-tab="2"]');
    await p.click('[data-donor="4"]');await p.click('[data-equip-echo="13"]');await frame('echo');
    assert.equal((await p.db()).vault.echo[0],13);
    console.log(w,'formal play, branch B, book, unlock echo OK');
    await p.click('[data-res-tab="3"]');await p.click('[data-court-path="2"]');
    await p.click('[data-side="5"]');await frame('duel-menu');
    await p.evaluate(()=>resetDriver());await p.click('#enterCourt');
    s=await p.tick(.08);await frame('duel-open');assert.equal(s.boss,s.bossMax);
    s=await p.tick(4.8);await frame('duel-fight');
    s=await p.tick(8.95);await frame('duel-second');
    s=await p.tick(103);assert.equal(s.state,'win');await frame('duel-won');
    v=await p.db();assert(v.vault.stars[6]&1);assert(v.vault.times[6]);assert(v.vault.halo[0]>0);
    assert.equal(v.record[0].summary.res.echo,13);assert(v.record[0].summary.damage.echo?.total>0);
    await p.click('#damageBtn');await frame('duel-log');await p.click('#exitReport');
    await p.evaluate(()=>resetDriver());await p.click('#nextCourt');
    s=await p.tick(.15);await frame('duel-gold');
    s=await p.tick(120);console.log(w,'court, next tier',s.state,s.t);
    if(s.state==='win'){
      await p.evaluate(()=>resetDriver());await p.click('#nextCourt');
      await p.tick(.09);await frame('duel-mythic');
      await p.tick(2.1);await frame('duel-mythic2');
      s=await p.tick(137);console.log(w,'top tier',s.state,s.t);
    }
    await p.click('#backCourt');await p.click('#close');await p.click('#archive');await p.click('[data-log="0"]');
    assert((await p.locator('#damageDialog').innerText()).includes('光印'));
    await p.click('#exitReport');await p.click('#close');await p.reload();
    const saved=await p.db();assert.equal(saved.vault.echo[0],13);assert(saved.vault.halo[0]>0);
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('zero-division.expedition.v3'))),old);
    await p.click('#pathBtn');await p.click('[data-res-tab="3"]');await p.click('#viewHalo');
    await frame('crown');await p.click('#backProfile');await p.waitForSelector('#enterCourt');
    assert.deepEqual(p.errors,[]);console.log(w,'saved crown model and archives OK');
  }catch(e){
    await p.capture('p'+w+'-error.jpg').catch(()=>{});
    console.log(await p.evaluate(()=>[...document.querySelectorAll('#resume,#box,#overlay,#wireDialog')].map(b=>{
      const z=b.getBoundingClientRect();return [b.id,b.open,z.top,z.height,b.scrollTop,document.elementFromPoint(z.x+z.width/2,z.y+z.height/2)?.id]
    })));
    console.error((await p.locator('#box').innerText().catch(()=>''))?.slice(0,202));
    throw e;
  }finally{await p.close()}
}
if(require.main===module)(async()=>{
 const browser=await launch();try{
   for(const [w,h,touch] of [[1440,810,false],[390,844,true],[844,390,true]]){
     if(process.argv.some(x=>/^\d+$/.test(x))&&!process.argv.includes(String(w)))continue;
     await exercise(browser,w,h,touch,true);
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,920));process.exitCode=1});
module.exports={exercise};

