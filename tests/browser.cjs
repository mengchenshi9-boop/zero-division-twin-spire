'use strict';
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('./runtime.cjs');
const root=path.resolve(__dirname,'..');
const url=require('node:url').pathToFileURL(path.resolve(root,process.env.TEST_GAME||'../零域战姬-双星天塔.html')).href;
const key='zero-division.sky.v7';
const launch=()=>chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
async function pageFor(browser,w=1440,h=810,touch=w<h){
  const page=await browser.newPage({viewport:{width:w,height:h},offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,640))});
  page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))errors.push(r.url().slice(0,85))});
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,222));console.log('ERROR:',e.text().slice(0,476))}});
  page.setDefaultTimeout(8000);
  page.errors=errors;
  page.capture=async(name,delay=239)=>{
    const final=name.startsWith('!');await page.waitForTimeout(delay);
    await page.screenshot({path:path.resolve(root,final?'实机截图':'tests/inspect',name.replace(/^!/,''))});
  };
  page.db=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  page.load=async d=>{await page.evaluate(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[key,d]);await page.reload()};
  await page.goto(url);
  return page;
}
module.exports={path,fs,root,url,key,launch,pageFor};
