'use strict';
const {launch,pageFor}=require('./browser.cjs');
(async()=>{
  const b=await launch();
  try{
    for(const [w,h,touch] of [[1440,810,false],[390,844,true],[844,390,true],[1024,768,false],[360,640,true],[768,1024,true]]){
      if(process.argv[2]&&!process.argv.slice(2).includes(String(w)))continue;
      const p=await pageFor(b,w,h,touch);await p.waitForTimeout(550);
      const snap=async name=>{
        await p.capture(w+'-'+name+'.jpg');
        const problems=await p.evaluate(()=>{
          const b=document.getElementById('box');
          const errs=[];
          for(const el of document.querySelectorAll('button:not(.zoneCard):not(#mapBtn),.labelLine,.expTabs,.goals,.gearDetail,.expBody,.expFoot,.gearHead,.budget,.skillrow,#bio,.lootTile>span,.zBottom,.summary,.statGrid>div')){
            if(el.clientWidth>0&&el.scrollWidth>el.clientWidth+3)errs.push((el.id||el.className||el.tagName)+' '+(el.scrollWidth-el.clientWidth));
          }
          if(!document.getElementById('overlay').hidden&&b.scrollHeight>b.clientHeight+4)errs.push('scroll '+(b.scrollHeight-b.clientHeight));
          const dist=(x,y)=>Math.round(document.querySelector(y).getBoundingClientRect().top-document.querySelector(x).getBoundingClientRect().bottom);
          if(document.getElementById('overlay').hidden)errs.push('gaps '+[['header','#bio'],['#bio','#outfit'],['#outfit','#deck']].map(a=>dist(...a)).join('/'));
          return [...new Set(errs)];
        });if(problems.length)console.log(w,name,problems.join(' | '));
      };
      await snap('menu');
      for(let [sel,name] of [['#mapBtn','map'],['[data-open="gear"]','gear'],['[data-open="core"]','core'],['[data-open="signs"]','signs'],['[data-open="badges"]','badges'],['[data-open="logs"]','logs']]){
        await p.click(sel);await snap(name);
      }
      await p.click('#close');await p.click('#rushBtn');await snap('rush');await p.click('#close');await p.click('#start');await p.waitForTimeout(600);await snap('battle');
      console.log(w,'errors',p.errors);await p.close();
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
