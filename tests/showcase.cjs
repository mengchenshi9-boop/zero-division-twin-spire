'use strict';
const C=require('../src/campaign.js');
const {setup}=require('./replay.cjs');
const assert=require('node:assert/strict');
// Deliberately separate test profile. Only used inside new offline browser contexts.
function veteran(gallery=false){
  const d=C.fresh();
  d.hero=5;d.stage=1;d.mute=true;d.meta=Object.fromEntries(C.TALENTS.map(t=>[t.id,t.max]));
  d.coins=10512;d.metal=254;d.bestDepth.fill(4);d.selectedDepth[1]=5;d.clears.fill(3);d.stars.fill(7);
  d.xp.fill(4545);d.signs=[1,18,19];d.wear=[4,5,6,7];
  if(gallery){
    for(let j=0;j<32;j++)d.gear[j]={rank:j%3+1,mod:j%12,lv:j%9};
    d.selectedDepth[1]=0;
  }
  for(let j=4;j<8;j++)d.gear[j]={rank:3,mod:0,lv:8};
  return d;
}
async function story(p,z){
  const d=C.fresh();d.stage=d.hero=z;d.mute=true;
  await p.load(d);await setup(p,212,true,true);
  await p.click('#start');
}
async function dual(p){
  await p.load(veteran());await setup(p,212,true,true);await p.click('#start');
  let state=await p.tick(.1,'draft');assert.equal(state.special,'support');
  await p.click('#reroll');await p.click('.card:nth-child(1)');
  await p.tick(.7);
  await p.click('#pause');await p.click('#autoPick');await p.click('#resume');
  state=await p.tick(44,'relic');assert.equal(state.special,'relic');
  await p.click('#reroll');await p.click('.card:nth-child(2)');
}
// Seek to the action, then give the camera time to track the avatar.
async function seek(p,time){
  return p.evaluate(time=>{
    moveToTime(time-.9);
    let s;
    for(let i=10;i>=1;i--)s=moveToTime(time-i/24);
    return s;
  },time);
}
async function frame(p,time,index=0){
  return p.evaluate(([time,i])=>{
    window.recordFrame=i;
    const state=moveToTime(time);
    window.recordFrame=-1;
    const when=battleEvents.findLast(e=>e.type==='ult')?.t??-10;
    for(const a of document.getAnimations()){
      a.pause();
      if(['cut','duetCut'].includes(a.animationName))a.currentTime=Math.max(0,(game.t-when)*1000);
      else if(a.animationName==='jointIn')a.currentTime=Math.max(0,(game.t-game.band.jointAt)*1000);
      else if(a.animationName==='duoPulse')a.currentTime=i*1000/24;
      else if(a.animationName==='charge')a.currentTime=i*1000/24;
      else a.currentTime=800;
    }
    return state;
  },[time,index]);
}
module.exports={story,dual,veteran,seek,frame};

