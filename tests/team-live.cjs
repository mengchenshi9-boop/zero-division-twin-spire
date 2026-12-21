'use strict';
// No clock control, test saves or injected gameplay state. Observe the actual
// frame loop and only interact through inputs available to a player.
const {launch,pageFor}=require('./browser.cjs'),A=require('node:assert/strict');
async function run(b,w,h,touch){
 const p=await pageFor(b,w,h,touch);
 p.setDefaultTimeout(18000);
 const tap=s=>touch?p.tap(s):p.click(s);
 const wait=s=>p.waitForSelector(s,{state:'visible'});
 const use=async(id,key)=>{
   await wait('#'+id+'.learn');
   if(touch)await tap('#'+id);else await p.keyboard.press(key);
 };
 try{
   await p.evaluate(()=>{
     const listener=Sim.prototype.event,frame=Sim.prototype.step,source=AudioBufferSourceNode.prototype.start;
     window.realtime={events:{},sounds:0,steps:0,wall:performance.now()};
     Sim.prototype.event=function(type,...a){
       const r=realtime.events;r[type]=(r[type]||0)+1;
       return listener.call(this,type,...a);
     };
     Sim.prototype.step=function(...a){realtime.steps++;return frame.apply(this,a)};
     AudioBufferSourceNode.prototype.start=function(...a){realtime.sounds++;return source.apply(this,a)};
   });
   const original=await p.db();
   await tap('#teamBtn');await tap('#trainTeam');
   await use('dash','Space');await use('tag','f');
   await use('joint','g');await use('tag','f');
   await wait('#drillCard[data-index="2"]');
   await use('tag','f');await wait('#trainGo');
   A.match(await p.innerText('#box'),/练习完成/);
   const x=await p.evaluate(()=>({...realtime,wall:(performance.now()-realtime.wall)/1000}));
   A.equal(x.events.joint,1);A.equal(x.events.coda,1);A.equal(x.events.parry,1);A.equal(x.events.tag,3);
   A(x.sounds>6&&x.steps>160);A.deepEqual(await p.db(),original);
   await tap('#trainGo');await wait('#tag');
   await p.waitForFunction(()=>document.querySelector('#health').textContent.length>0);
   if(touch)await tap('#dash');else await p.keyboard.press('Space');
   await wait('#tag.sharp');
   if(touch)await tap('#tag');else await p.keyboard.press('f');
   await wait('#hpface[data-model="千问"]');
   await tap('#pause');await tap('#return');await tap('#leave');await wait('#home');
   const data=await p.db();A.equal(data.record[0].summary.band.perfect,1);A.equal(data.runs,1);A.deepEqual(p.errors,[]);
   console.log('PASS',w,h,'offline live drill, audio, story tag, settlement',x.steps,x.sounds,x.wall.toFixed(2));
 }catch(e){console.error(await p.evaluate(()=>[document.querySelector('#drillCard')?.innerText,document.querySelector('#box')?.innerText?.slice(0,160),realtime.events.tag,realtime.events.coda,realtime.events.parry,realtime.steps]));throw e}finally{await p.context().close()}
}
(async()=>{const b=await launch();try{
 for(const spec of [[1366,768,false],[390,844,true]])await run(b,...spec);
}finally{await b.close()}})().catch(e=>{console.error(String(e.stack).slice(0,1240));process.exitCode=1});
