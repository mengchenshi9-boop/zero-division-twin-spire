'use strict';
const {chromium}=require('./runtime.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../../零域战姬-双星天塔.html')).href;
process.chdir(__dirname);
async function trial(browser,width,height,touch,h,heavy){
 const name='inspect/trial-'+width;
 const page=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch});
 page.setDefaultTimeout(10000);
 let issues=[];
 page.on('pageerror',e=>{issues.push(e.message);console.log(e.message)});
 page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:'))issues.push(r.url().slice(0,80))});
 page.on('console',e=>{if(e.type()==='error')issues.push(e.text().slice(0,120))});
 await page.goto(url);
 const snap=async id=>{await page.waitForTimeout(245);await page.screenshot({path:name+'-'+id+'.png'})};
 const click=sel=>page.locator(sel)[touch?'tap':'click']();
 const visible=async (sel,full=true)=>{
   const issues=await page.evaluate(({sel,full})=>[...document.querySelectorAll(sel)].flatMap(e=>{
     const r=e.getBoundingClientRect();
     return !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||full&&(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)?
       [[e.id||e.className,Math.round(r.x),Math.round(r.y),Math.round(r.right),Math.round(r.bottom)]]:[];
   }),{sel,full});
   assert.deepEqual(issues,[],width+' '+sel+' '+JSON.stringify(issues));
 };
 await page.waitForTimeout(500);
 await visible('#start,#mode,#trial,.tile');
 assert.equal(await page.locator('.tile').count(),8);
 await click('.tile:nth-child(8)');await page.keyboard.press('ArrowRight');
 assert.equal(await page.locator('.tile.active strong').textContent(),'DeepSeek');
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.locator('.tile.active strong').textContent(),'豆包');
 await click('.tile:nth-child('+(h+1)+')');
 await click('nav .sound');await page.waitForTimeout(520);
 await snap('menu');await visible('#start,#mode,#trial,.tile');
 const getSave=()=>page.evaluate(()=>localStorage['zero-division.sky.v7']);
 const before=await getSave();
 await page.evaluate(()=>{
   let seed=701,now=performance.now(),raf;
   const trial=Sim.prototype.startTrial,step=Sim.prototype.step;
   Sim.prototype.startTrial=function(){window.simTest=this;this.rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);return trial.call(this)};
   // Run actual fixed steps during windows between prompts. All choices use the clickable UI.
   window.requestAnimationFrame=fn=>{raf=fn;return 700};
   window.drive=()=>{now=Math.max(now,performance.now())+76;raf(now)};
   window.target=300;
   Sim.prototype.step=function(dt){
     let guard=0;
     while(this.t<target&&this.state==='play'&&guard++<65*60){
       step.call(this,dt,{x:Math.cos(this.t),y:Math.sin(this.t),ult:this.p.energy>=100&&this.t>300.5,dash:this.t>303&&this.p.dashCd===0});
     }
   };
 });
 await click('#trial');
 await page.waitForSelector('.aidCard');await snap('choices');await visible('.card,#reroll');
 const offers=()=>page.evaluate(()=>simTest.choices.map(s=>s.id));
 let first=await offers();assert.equal(first.length,3);
 await click('#reroll');await page.waitForTimeout(230);
 assert(!(await offers()).some(id=>first.includes(id)));
 await visible('.card,#reroll');
 const ongoing=()=>page.evaluate(()=>simTest.choices.findIndex(c=>c.kind==='assist'&&c.mode!==2));
 await click('[data-card="'+(await ongoing())+'"]');
 await page.evaluate(()=>{target=301.32;drive()});
 await snap('cast');
 if(heavy){
   for(let j=1;j<=6;j++){
     let info;
     for(let extra=0;extra<5;extra++){
       info=await page.evaluate(()=>{
         target=simTest.t+46;drive();
         return [simTest.state,simTest.assists.length,simTest.t,simTest.special,simTest.choices[0]?.kind];
       });assert.equal(info[0],'level');assert.equal(info[1],j);
       await page.waitForTimeout(195);
       if(info[3]!=='surge')break;
       await page.waitForSelector('#box.surge');
       await click('[data-card="0"]');
     }
     assert.equal(info[4],'assist');
     const pick=await ongoing();assert(pick>=0);
     await click('[data-card="'+pick+'"]');
   }
   await page.waitForSelector('#box.exchange #cancelSwap');await snap('swap');
   await visible('#cancelSwap,[data-swap]',false);
   const prev=await offers();
   await click('#cancelSwap');await page.waitForTimeout(230);
   assert.deepEqual(await offers(),prev);
   const pick=await ongoing();
   const old=await page.evaluate(()=>simTest.assists.map(s=>s.id));
   await click('[data-card="'+pick+'"]');await click('[data-swap="2"]');
   old.splice(2,1);old.push(prev[pick]);
   assert.deepEqual(await page.evaluate(()=>simTest.assists.map(s=>s.id)),old);
   await page.evaluate(()=>{target=simTest.t+.5;drive()});
   await snap('six');
 }
 await click('#pause');await snap('pause');await visible('#resume,#return');
 await click('#return');await click('#leave');await page.waitForSelector('#again');
 assert.match(await page.locator('#box').innerText(),/试炼结束/);
 assert.equal(await getSave(),before);
 await click('#again');await page.waitForSelector('.aidCard');
 await click('[data-card="0"]');await page.evaluate(()=>{target=300.32;drive()});
 await click('#pause');await click('#return');await click('#leave');await click('#home');
 assert.equal(await getSave(),before);
 assert.deepEqual(issues,[]);await page.close();
 console.log('PASS',width,height,'touch',touch,'swap',heavy);
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
   const sizes=[[1440,810,false,4,true],[390,844,true,5,true],[844,390,true,7,false],[768,1024,true,6,false],[360,640,true,0,false],[412,915,true,1,false],[1024,768,false,2,false],[320,568,true,3,false]];
   for(const test of sizes)if(!process.argv[2]||process.argv.slice(2).includes(String(test[0])))await trial(b,...test);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

