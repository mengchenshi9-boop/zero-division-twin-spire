'use strict';
const {launch,path,root,fs}=require('../tests/browser.cjs'),A=require('node:assert/strict');
const {local}=require('./dev.cjs');
const scratch=path.join(root,'tests/inspect/cloud');
fs.mkdirSync(scratch,{recursive:true});
const live=process.argv[2];
(async()=>{
  const srv=live?null:await local(),b=await launch(),errors=[];
  const test=async(w,h,full)=>{
    const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:w,height:h},deviceScaleFactor:1});
    p.setDefaultTimeout(18000);
    p.on('pageerror',e=>errors.push(e.message));
    const shot=async s=>{await p.waitForTimeout(260);await p.screenshot({path:path.join(scratch,(live?'live-':'')+s+'-'+w+'.png')})};
    const tapped=s=>p.tap(s);
    const point=async s=>p.evaluate(sel=>{
      const v=document.querySelector(sel),r=v.getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;
      return {visible:(r.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight&&v.contains(document.elementFromPoint(x,y))),size:Math.round(Math.min(r.width,r.height))};
    },s);
    const check=async(...list)=>{for(const sel of list){const o=await point(sel);A(o.visible,'button covered '+w+' '+sel+' '+JSON.stringify(o))}};
    const stick=async turned=>{
      const x=turned?Math.round(Math.min(w,h)*.36):Math.round(Math.max(w,h)*.24),y=turned?Math.round(Math.max(w,h)*.24):Math.round(Math.min(w,h)*.64);
      const s=await p.context().newCDPSession(p);
      const event=(type,X,Y)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:X,y:Y,id:1}]});
      await event('touchStart',x,y);
      await event('touchMove',x+(turned?0:59),y+(turned?59:0));
      await p.waitForFunction(()=>document.querySelector('#pad').style.display==='block'&&document.querySelector('#pad span').style.transform.includes('translate'));
      const pad=await p.evaluate(()=>{const node=document.querySelector('#pad'),r=node.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,node.firstElementChild.style.transform]});
      A(Math.abs(pad[0]-x)<2&&Math.abs(pad[1]-y)<2,JSON.stringify({pad,x,y}));
      A.match(pad[2],/translate\(37px(?:, 0px)?\)/);
      await event('touchMove',x-(turned?59:0),y+(turned?0:59));
      await p.waitForFunction(()=>document.querySelector('#pad span').style.transform.includes('0px, 37px'));
      await event('touchEnd');await p.waitForSelector('#pad',{state:'hidden'});await s.detach();
      console.log('Thumbstick axes and center OK',turned?'rotated':'natural');
    };
    try{
      await p.goto(live||srv.url,{waitUntil:'load',timeout:90000});
      await p.waitForSelector('#cloudBtn');await p.waitForTimeout(420);
      await check('#cloudBtn','#leagueBtn','#towerBtn','#archive','#lab','#relayBtn','#landscapeBtn','#teamBtn','#start','#pathBtn','#rushBtn','#deck button:last-child');
      await shot('home');
      await tapped('#towerBtn');await p.waitForTimeout(220);
      await shot('tower');
      await check('#close','#towerGo','#towerLeague','#towerCode','#towerScale');
      await tapped('#towerLeague');await check('#netClose','#rankTab1','#rankPair');await tapped('#netClose');
      await tapped('#close');
      if(!full)return;
      await tapped('#towerBtn');await p.fill('#towerCode','468');await tapped('#towerGo');await p.waitForSelector('[data-spire-pick="0"]');
      await shot('choose');await check('[data-spire-pick="0"]','[data-spire-pick="2"]','#campHome');
      await tapped('[data-spire-pick="1"]');await shot('roads');await check('#campEnter','#changeVow','#campAuto','#tunePair');
      await tapped('#campEnter');await p.waitForSelector('#joint.ready');await check('#dash','#tag','#ult','#joint','#pause');
      await stick(w<h);await shot('fight');
      await tapped('#pause');await p.waitForTimeout(280);if(!await p.locator('#pauseWide').count())await tapped('#pause');await p.waitForSelector('#pauseWide');
      await p.setViewportSize({width:h,height:w});await p.waitForTimeout(250);await tapped('#resume');
      await p.waitForSelector('#pause');await stick(w>h);await check('#dash','#tag','#ult','#joint','#pause');
      await tapped('#pause');await p.waitForTimeout(280);if(!await p.locator('#pauseBank').count())await tapped('#pause');await tapped('#pauseBank');await p.waitForSelector('#towerBtn');
      await tapped('#landscapeBtn');await p.waitForTimeout(260);await check('#cloudBtn','#leagueBtn','#towerBtn','#landscapeBtn');
      await p.setViewportSize({width:w,height:h});await p.waitForTimeout(320);
      await check('#cloudBtn','#leagueBtn','#towerBtn','#landscapeBtn','#archive','#start');
      A(!await p.locator('html.turned').count());
      await tapped('#landscapeBtn');await p.waitForTimeout(250);await check('#cloudBtn','#leagueBtn','#towerBtn','#landscapeBtn');
    }catch(e){console.error('size',w,h);await shot('landscape-fail');throw e}
    finally{await p.context().close()}
  };
  try{
    for(const [w,h] of [[390,844],[844,390],[320,568],[667,375],[360,800],[915,412],[1024,768],[768,1024],[375,812],[820,1180]]){
      await test(w,h,w===390||w===320);console.log('Layout PASS',w,h);
    }
    A.deepEqual(errors,[]);
  }finally{await b.close();await srv?.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,640));process.exitCode=1});
