'use strict';
// Browser replay drives the same 1/60 s steps as normal play. Only time and input
// are controlled; it never grants health, levels, resources or damage.
const {launch,pageFor}=require('./browser.cjs');
const {pilot}=require('./expedition.cjs'),assert=require('node:assert/strict');
async function setup(page,seed=212,seek=true,recording=false){
  await page.evaluate(({source,bossPilot,relayPilot,seed,seek,recording})=>{
    let at=0,raf,now=performance.now(),random=seed;
    const step=Sim.prototype.step,origin=CombatFX.prototype.event;
    const drive=eval('('+source+')'),follow=eval('('+bossPilot+')'),relay=eval('('+relayPilot+')');
    const el=id=>document.getElementById(id);
    window.requestAnimationFrame=f=>{raf=f;return 903};
    window.battleEvents=[];window.openCards=[];
    if(recording){
      Object.defineProperty(performance,'now',{value:()=>now});
      window.sounds=[];window.recordFrame=-1;
    }
    Sim.prototype.step=function(dt,input){
      // The in-game lab compares disposable simulations while the live game is paused.
      if(this.forgeLab&&window.game&&window.game!==this&&this.forgeLab.demo)return step.call(this,dt,input);
      if(window.game!==this){
        window.game=this;
        random=seed;
        if(!this.relay&&!this.coach&&!this.tower)this.rand=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
        const original=this.emit;
        this.emit=e=>{
          if(recording&&window.recordFrame>=0)sounds.push([recordFrame,e.type,e.id,e.big,e.crit,e.elite,e.wave,e.hero,e.hop,e.r,e.index,e.level,e.partner,e.perfect,e.type==='joint'&&e.form?{front:e.form.front,back:e.form.back}:null,e.end,e.key]);
          if(['wave','mission','level','elite','evolve','ult','support','joint','coda','parry'].includes(e.type))battleEvents.push({type:e.type,stage:this.stage,t:this.t,name:e.name||e.text});
          if(this.t>=at-.85||e.type==='kill'||['wave','level','mission','evolve','support','elite','tag'].includes(e.type))original(e);
        };
      }
      let n=0;
      while(this.t<at-1e-6&&this.state==='play'){
        if(++n>50000)throw new Error('stalled');
        const direction=window.demoControls?window.demoControls(this):this.relay?relay(this):this.duel?follow(this):drive(this,seek);
        if(input){input.x=direction.x;input.y=direction.y}
        step.call(this,dt,direction);
      }
    };
    CombatFX.prototype.event=function(e,t){if(t>=at-.66)origin.call(this,e,t)};
    window.selectOption=()=>{
      const choices=document.querySelectorAll('.card');
      if(!choices.length)return;
      openCards.push(Array.from(choices).map(c=>c.innerText));
      choices[0].click();
      const swap=document.querySelector('[data-swap="0"]');if(swap)swap.click();
    };
    window.moveToTime=(time,stop='')=>{
      at=time;let loops=0;
      for(;;){
        if(++loops>170)throw Error('too many dialogs');
        if(el('box').classList.contains('levelup')&&!el('overlay').hidden){
          if(stop==='draft'||(stop&&window.game?.special===stop))break;
          selectOption();
        }else if(!el('overlay').hidden)break;
        if(window.game?.t>=at-1e-6&&game.state!=='level')break;
        now=recording?now+1000/40:Math.max(now,performance.now())+26;
        raf(now);
      }
      const g=window.game;
      return {t:g?.t,state:g?.state,level:g?.p.level,kills:g?.kills,hp:g?.p.hp,stars:g?.objectCount,won:g?.rushWon,stage:g?.stage,fields:g?.fields?.map(f=>f.type),boss:g?.boss?.hp,bossMax:g?.boss?.maxHp,
        modal:el('overlay').hidden?'':el('box').className,special:g?.special,title:document.querySelector('#box h2')?.textContent};
    };
    window.resetDriver=()=>{window.game=null;window.openCards=[];window.battleEvents=[]};
  },{source:pilot.toString(),relayPilot:require('./relay.cjs').pilot.toString(),bossPilot:require('./court.cjs').follow.toString(),seed,seek,recording});
  page.tick=(t,stop='')=>page.evaluate(([t,s])=>moveToTime(t,s),[t,stop]);
}
async function campaign(browser,z,h=z,capture=true){
  const p=await pageFor(browser,1440,810);
  try{
    await p.click('nav .sound');await p.locator('.tile').nth(h).click();
    await p.click('#mapBtn');await p.click('[data-zone="'+z+'"]');await setup(p);
    await p.click('#deploy');
    const sec=[300,155,175,190,205,220,235,250][z];
    let s;
    for(const [time,name,stop] of [[2.72,'start'],[sec*.3,'relic','relic'],[sec*.78,'late'],[sec+.43,'boss'],[sec+2.18,'attack'],[sec+20,'after']]){
      s=await p.tick(time,stop);
      if(name==='relic'&&s.state!=='lose'){
        assert.equal(s.special,'relic');const before=await p.locator('.card').allInnerTexts();
        assert(before.length===3&&before.every(v=>!v.includes('undefined')));
      }
      if(capture&&name!=='after')await p.capture('z'+z+'-'+name+'.jpg',185);
      if(s.state==='win'||s.state==='lose')break;
    }
    if(s.state==='play')s=await p.tick(sec+90);
    if(capture)await p.capture('z'+z+'-end.jpg');
    console.log(z,h,s.state,s.t?.toFixed(2),s.hp?.toFixed(1),s.kills,s.stars?.toFixed(1),s.title);
    assert.equal(s.modal,'end');
    const first=await p.db();
    assert.equal(first.record.length,1);assert(first.metal>=8);
    if(s.state==='win'){
      assert.equal(first.clears[z],1);assert.equal(first.wins,1);
      if(z===0){
        await p.click('#more');
        const more=await p.tick(s.t+126);
        console.log('endless',more.state,more.t,more.kills);
        if(more.state==='play'){
          await p.click('#pause');await p.click('#return');await p.click('#leave');
        }
        const second=await p.db();
        assert.equal(second.record.length,1);assert.equal(second.runs,1);assert.equal(second.wins,1);
        assert(second.coins>first.coins);assert.equal(second.kills,more.kills);
        console.log('extra',second.coins-first.coins,second.highRound);
        await p.click('#home');
      }else if(z===1){
        await p.evaluate(()=>resetDriver());await p.click('#nextZone');
        assert.equal((await p.tick(4)).stage,2);
      }
    }
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
async function rush(browser){
  const p=await pageFor(browser);await p.click('nav .sound');
  await p.locator('.tile').nth(0).click();await setup(p);await p.click('#rushBtn');await p.click('#bossStart');
  const s=await p.tick(620);
  console.log('rush',s.state,s.title,s.won,s.t);
  await p.capture('rush-end.jpg');
  assert.equal(s.state,'win');assert.equal(s.won,8);
  const db=await p.db();assert.equal(db.marathon,8);assert.equal(db.runs,1);assert.equal(db.stars.reduce((s,n)=>s+n,0),0);
  assert.deepEqual(p.errors,[]);await p.close();
}
if(require.main===module)(async()=>{
  const b=await launch();
  try{
    const list=process.argv.slice(2);
    for(let i=0;i<8;i++)if(!list.length||list.includes(String(i)))await campaign(b,i);
    if(!list.length||list.includes('rush'))await rush(b);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={setup,campaign,rush};
