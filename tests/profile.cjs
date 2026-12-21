'use strict';
const {chromium}=require('./runtime.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../../零域战姬-双星天塔.html')).href;
process.chdir(__dirname);
async function profile(browser,width,height,touch){
 const page=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch});
 page.setDefaultTimeout(13000);
 let errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:'))errors.push(r.url().slice(0,80))});
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,255))});
 await page.goto(url);
 const click=sel=>page.locator(sel)[touch?'tap':'click']();
 await click('nav .sound');
 await page.waitForTimeout(530);
 await click('#profile');
 const models=['DeepSeek','ChatGPT','Gemini','Claude','Grok','千问','Kimi','豆包'];
 for(let j=0;j<8;j++){
   let i=(4+j)%8;
   await page.waitForTimeout(270);
   const info=await page.evaluate(()=>{
     const el=document.getElementById('box');
     return [document.querySelector('.fileCopy h3').firstChild.textContent.trim(),el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,document.querySelectorAll('#modelStage #field').length];
   });
   assert.equal(info[0],models[i]);assert(info[1]<4&&info[3]===1,JSON.stringify(info));
   if(info[2]>3)console.log('scroll',width,i,info[2]);
   if(j<4||i===0)await page.screenshot({path:'inspect/profile-'+width+'-'+i+'.png'});
   if(!j){
     const b=await page.locator('#field').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
     if(touch){
       const c=await page.context().newCDPSession(page);
       const send=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
       await send('touchStart',[{x,y,id:1}]);await send('touchMove',[{x:x+77,y:y+15,id:1}]);await send('touchEnd',[]);
     }else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+77,y+15,{steps:4});await page.mouse.up()}
     await page.waitForTimeout(334);await page.screenshot({path:'inspect/profile-'+width+'-rotated.png'});
     await click('#field');
   }
   await click('#rightHero');
 }
 await click('#leftHero');await page.keyboard.press('ArrowRight');
 await click('#backProfile');
 assert(await page.locator('#battle > #field').count());
 await click('#profile');await click('#rightHero');await click('#pilotPlan');
 await page.waitForTimeout(220);await page.screenshot({path:'inspect/advice-'+width+'.png'});
 await click('#useAdvice');assert.equal(await page.locator('.picked').count(),2);
 await click('#close');await click('#profile');await click('#usePilot');
 await page.waitForFunction(()=>document.querySelector('#hpface').dataset.model==='千问');
 await page.waitForTimeout(490);
 await page.screenshot({path:'inspect/profile-'+width+'-battle.png'});
 await page.waitForSelector('.card');
 await click('.card:first-child');await click('#pause');await click('#return');await click('#leave');await click('#home');
 await click('#profile');await page.keyboard.press('Escape');
 assert.equal(await page.locator('#battle > #field').count(),1);
 await click('#trial');await page.waitForSelector('.aidCard');await click('.aidCard:first-child');
 await page.waitForTimeout(300);assert.deepEqual(errors,[]);
 console.log('Profile PASS',width,height);
 await page.close();
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
   for(const opt of [[1440,810,false],[390,844,true],[320,568,true],[844,390,true]])await profile(b,...opt);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

