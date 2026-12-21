'use strict';
// Real-time, offline interaction checks, without writing to the simulation.
const {chromium}=require('./runtime.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../../零域战姬-双星天塔.html')).href;
async function check(browser,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},offline:true,isMobile:mobile,hasTouch:mobile});
 let errors=[],requests=[];
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:'))requests.push(r.url().slice(0,100))});
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))});
 page.setDefaultTimeout(13000);
 await page.goto(url);
 const press=selector=>page.locator(selector)[mobile?'tap':'click']();
 const see=async sel=>page.waitForSelector(sel,{state:'visible'});
 const close=async sel=>page.waitForSelector(sel,{state:'hidden'});
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zero-division.sky.v7')));
 const inView=async selector=>assert(await page.evaluate(selector=>{
   const es=[...document.querySelectorAll(selector)];
   return es.length>0&&es.every(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
 },selector),selector+' needs to be visible and clickable');
 await inView('#menu nav button:not(.full),#start,#mode,#outfit button,#mapBtn,.tile');
 await press('#archive');await press('#close');await press('#lab');await press('#close');
 await press('#help');await press('#got');
 await press('#mode');assert.equal((await read()).hard,1);await press('#mode');
 await press('nav .sound');assert((await read()).mute);await page.reload();await press('nav .sound');
 assert(!(await read()).mute);
 for(const i of [1,0,3,2,7,4,6,5]){
  await press('.tile:nth-child('+(i+1)+')');assert.equal((await read()).hero,i);
  assert.equal(await page.locator('#bio h1').evaluate(h=>h.firstChild.textContent),['DeepSeek','ChatGPT','Gemini','Claude','Grok','千问','Kimi','豆包'][i]);
 }
 await page.evaluate(()=>{
  // A read-only observer of actual gameplay input and sample playback.
  window.obs={dash:0,steps:0,moved:0,sounds:0};
  const step=Sim.prototype.step;
  Sim.prototype.step=function(dt,input){obs.steps++;if(input.x||input.y)obs.moved++;if(input.dash)obs.dash++;return step.call(this,dt,input)};
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){obs.sounds++;return start.apply(this,args)};
 });
 await press('#start');await see('#battle');
 await page.waitForFunction(()=>window.obs.steps>0);
 const draft=async()=>{
   await see('.card');await page.waitForTimeout(200);await inView('.card,#reroll');
   await press('#reroll');assert.match(await page.locator('#reroll').innerText(),/1/);
   if(mobile)await press('.card:first-child');else await page.keyboard.press('1');await close('#overlay');
 };
 await draft();
 if(mobile){
   const c=await page.context().newCDPSession(page);
   const touch=(type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
   await touch('touchStart',[{x:62,y:512,id:1}]);await touch('touchMove',[{x:132,y:533,id:1}]);
   await page.waitForFunction(()=>obs.moved>0);
   await touch('touchEnd',[]);
   await press('#dash');
 }else{
   await page.keyboard.down('KeyD');await page.waitForFunction(()=>obs.moved>0);
   await page.keyboard.press('Space');await page.keyboard.up('KeyD');
 }
 await page.waitForFunction(()=>obs.dash>0);
 const halt=async()=>{
    if(await page.locator('.card').count())await press('.card:first-child');
    if(mobile)await press('#pause');else await page.keyboard.press('Escape');
    await see('#resume');
 };
 await halt();
 const metrics=await page.evaluate(()=>({...obs}));
 assert(metrics.sounds>0);await page.waitForTimeout(300);
 assert.equal(metrics.steps,await page.evaluate(()=>obs.steps));
 await press('#manual');await press('#got');await press('#reduce');await press('#resume');
 await page.waitForFunction(steps=>obs.steps>steps,metrics.steps);
 await halt();
 await press('#return');await press('#stay');await press('#return');await press('#leave');await see('#again');
 assert.equal((await read()).runs,1);
 await press('#again');await see('#battle');await page.waitForFunction(n=>obs.steps>n,metrics.steps);
 await halt();await press('#return');await press('#leave');await press('#home');
 assert.equal((await read()).runs,2);
 await page.reload();await press('#archive');await see('.logRow');assert.equal(await page.locator('.logRow').count(),2);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('PASS',{mobile,metrics,errors,requests});
 await page.close();
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{await check(b,false);await check(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
