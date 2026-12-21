'use strict';
const A=require('node:assert/strict'),{launch,pageFor}=require('./browser.cjs');
const C=require('../src/campaign.js'),R=require('../src/resonance.js'),{veteran}=require('./court.cjs');
const {setup}=require('./replay.cjs'),{frame,seek}=require('./showcase.cjs');
// Optional late-game profile, used only by the offline QA browser.
function master(h=5){
  const d=veteran(h);
  d.vault.paths=[3,2,1,3,3,2,1,1,3,2,3,1,2,3,3,3,3,1,3,1,3,3,0,1];
  d.vault.book=d.vault.book.map((_,i)=>i%5===1||i%7===3?0:((i*11)%4)+1);
  for(let i=0;i<8;i++){
    for(let j=0;j<9;j++){d.vault.stars[i*9+j]=[7,7,3,7,5,1,7,7,1][j];d.vault.times[i*9+j]=[27002,36510,74207,24336,67433,89333,26780,40703,86450][j]}
    d.vault.echo[i]=i===4?0:13;d.vault.halo[i]=3;d.vault.focus[i]=[1,0,2,1,1,1,1,2][i];
  }
  d.stage=[3,2,0,6,4,1,7,2][h];d.coins=4173;d.metal=390;
  return d;
}
async function snap(p,name,ms=220){
  if(!process.env.PREVIEW_PROOF){
    await p.mouse.move(3,3);await p.capture('!'+name+'.png',ms);
  }else await p.capture('proof-'+name+'.jpg',ms);
  A.deepEqual(p.errors,[]);
}
async function forceDemo(p,id,side=0,h=Math.floor(id/3),seed=108){
  await p.load(master(h));await setup(p,seed,true,true);
  await p.click('#pathBtn');await p.click('[data-side="'+(id*2+side)+'"]');
  await p.click('[data-demo="'+id+'"]');
  await p.evaluate(()=>{
    window.demoControls=g=>{
      const t=g.t-300,p=g.p,a=Math.cos(t*1.2),b=Math.sin(t*1.2),n=g.res.path;
      const e=g.nearest(p,16,-1,true);
      const dash=[1,5,9,14].includes(n)&&t>1&&p.dashCd===0;
      const slow=n===0&&t%3.8<2.55;
      return {x:slow?0:dash&&e?e.x-p.x:a,y:slow?0:dash&&e?e.y-p.y:b,dash,ult:p.energy>=100&&t>=2};
    };
  });
}
async function forceCourt(p,id=13,tier=2,side=1){
  const h=Math.floor(id/3);await p.load(master(h));await setup(p,152,true,true);
  await p.click('#pathBtn');await p.click('[data-res-tab="3"]');
  await p.click('[data-court-path="'+id+'"]');await p.click('[data-side="'+(id*2+side)+'"]');
  await p.click('[data-crown="'+tier+'"]');await p.click('#enterCourt');
}
async function still(p,at,name){
  const s=await frame(p,at);A.equal(s.state,'play',JSON.stringify(s));await snap(p,name,91);
}
async function menus(b){
  const p=await pageFor(b);
  try{
    await p.load(master(0));
    await p.click('#pathBtn');await p.click('[data-side="3"]');await snap(p,'32-专属进化');
    await p.click('[data-res-tab="1"]');await p.click('[data-emitter="0"]');await p.click('[data-payload="0"]');
    await snap(p,'33-定向融合');
    await p.click('[data-res-tab="2"]');await p.click('[data-donor="4"]');await snap(p,'34-战姬回响');
    await p.click('[data-res-tab="3"]');await p.click('[data-crown="2"]');await snap(p,'35-冠冕挑战');
    await p.click('#viewHalo');await snap(p,'36-星冠外观',640);
    const d=C.fresh();d.hero=4;d.mute=true;d.stage=1;d.vault.focus[4]=1;d.vault.targets[4]=R.find('twin','star').id;
    await p.load(d);await setup(p);await p.click('#start');
    for(const [tag,name,pick] of [['path','37-选择流派',1],['fusion','38-技能融合',0],['fork','39-二阶进化',1]]){
      const s=await p.tick(140,tag);A.equal(s.special,tag);
      await snap(p,name);await p.click('[data-card="'+pick+'"]');
    }
    await p.tick(126);await p.click('#pause');await p.click('#wire');await snap(p,'40-重组融合');
    await p.click('#wireNo');await p.click('#resume');
  }finally{await p.close()}
}
async function fights(b){
  const p=await pageFor(b);
  try{
    await forceDemo(p,16,1);
    await seek(p,302.37);await still(p,302.37,'41-千问与Grok协同');
    await still(p,303.06,'42-双人作战');await still(p,304.93,'43-墨海山河');
    const s=await p.tick(382,'surge');A.equal(s.special,'surge');await p.click('[data-branch="0"]');
    await snap(p,'44-无尽变奏');await p.click('[data-card="0"]');
    A.equal(await p.evaluate(()=>game.res.fork),0);await p.tick(386);
    await p.click('#pause');await p.click('#damageBtn');await snap(p,'45-合击伤害');
    await p.click('#exitReport');
    await forceCourt(p);
    await still(p,.02,'46-永夜天使');
    await still(p,.67,'47-踩印破盾');
    await seek(p,4.91);await still(p,4.91,'48-破盾爆发');
    const end=await p.tick(144);console.log('Court end',end.state,end.t);A.equal(end.state,'win');
    await snap(p,'49-冠冕结算');
    for(const [id,side,at,name] of [[1,1,301.29,'50-逆流'],[8,0,301.75,'51-三星共舞'],[10,1,300.72,'52-凤凰焚城'],[22,0,302.21,'53-重低音']]){
      await forceDemo(p,id,side);if(at>301)await seek(p,at);await still(p,at,name);
    }
  }finally{await p.close()}
}
async function mobile(b){
  const p=await pageFor(b,390,844,true);
  try{
    await p.load(master(5));await p.tap('#pathBtn');await snap(p,'54-手机进化');
    await forceDemo(p,5,1);await seek(p,302.49);await still(p,302.49,'55-手机协同');
    await forceCourt(p,1,1,0);await still(p,.17,'56-手机破盾');
  }finally{await p.close()}
}
if(require.main===module)(async()=>{
  const b=await launch();try{await menus(b);await fights(b);await mobile(b);console.log('PASS resonance gallery')}finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,930));process.exitCode=1});
module.exports={master,forceDemo,forceCourt};

