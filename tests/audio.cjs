'use strict';
const {chromium}=require('./runtime.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{
    const page=await browser.newPage({offline:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addScriptTag({path:path.resolve(__dirname,'../src/audio.js')});
    await page.evaluate(()=>{
      const s=new Sound();
      s.mode('play');s.update(0);s.event({type:'wave',wave:1});s.sfx('click');
      if(s.ctx)throw Error('Unexpected audio before interaction');
      const b=document.createElement('button');
      b.textContent='start';document.body.appendChild(b);
      b.onclick=()=>{
        s.unlock();s.sfx('start');s.update(0);
        window.testSound=s;
      };
    });
    await page.click('button');
    await page.waitForFunction(()=>window.testSound.ctx?.state==='running',{},{timeout:4000});
    await page.evaluate(async()=>{window.testSound.enable(false);await window.testSound.ctx.close();});
    const result=await page.evaluate(async()=>{
      const Native=window.AudioContext;
      const sr=24000;
      const stream=new OfflineAudioContext(2,sr*45,sr);
      let t=0;
      // Use a virtual clock to schedule the actual Web Audio graph offline.
      window.AudioContext=class {
        constructor(){return new Proxy(stream,{
          get(c,n){
            if(n==='currentTime')return t;
            if(n==='state')return 'running';
            const value=c[n];return typeof value==='function'?value.bind(c):value;
          }
        });}
      };
      const s=new Sound();
      s.unlock();window.AudioContext=Native;
      let maxMusic=0,maxSfx=0;
      for(let frame=0;frame<45*30;frame++){
        t=frame/30;
        if(frame<30&&frame%5===0)s.sfx(['click','select','start','buy','ready','card'][frame/5]);
        if(frame===30)s.mode('play');
        if(frame===450)s.mode('pause');
        if(frame===510)s.mode('play');
        if(frame===600)s.enable(false);
        if(frame===660)s.enable(true);
        if(frame===690){s.event({type:'level'});s.mode('level');}
        if(frame===720)s.mode('play');
        if(frame===775)s.event({type:'evolve'});
        if(frame===840)s.event({type:'wave',wave:6});
        if(frame===870)s.event({type:'ult',hero:2});
        if(frame===900)s.event({type:'elite'});
        if(frame===936)s.event({type:'dash'});
        if(frame===989)s.event({type:'hurt'});
        if(frame>=816&&frame<1125){
          s.event({type:'pickup',id:'xp'});
          for(let j=0;j<10;j++){s.event({type:'hit',crit:true});s.event({type:'kill'});}
          if(frame%7===0)for(const type of ['slash','chain','rail','shot','note','arrow'])s.event({type,big:true});
          if(frame%19===0)for(const id of ['missile','star','nova','blade','danger','bomb','moon','twin','bao','fan'])s.event({type:'burst',id,r:8});
          if(frame%29===0)s.event({type:'attack',id:'fan'});
        }
        if(frame===1140)s.mode('win');
        if(frame===1240)s.mode('lose');
        if(frame===1320)s.mode('menu');
        s.update(t+(frame>=840?300:frame>=660?133:0),Math.floor(t/3)%8);
        maxSfx=Math.max(maxSfx,s.fxVoices.length);
        maxMusic=Math.max(maxMusic,s.musicVoices.length);
      }
      const buf=await stream.startRendering(),a=buf.getChannelData(0),b=buf.getChannelData(1);
      let peak=0,side=0;
      const rms=[];
      for(let j=0;j<45;j++){
        let sum=0;
        for(let i=j*sr;i<(j+1)*sr;i++){
          peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));
          sum+=.5*(a[i]*a[i]+b[i]*b[i]);
          side+=Math.abs(a[i]-b[i]);
        }
        rms.push(+Math.sqrt(sum/sr).toFixed(4));
      }
      return {peak,side,rms,maxSfx,maxMusic,voices:Object.keys(s.samples)};
    });
    console.log(result);assert.deepEqual(errors,[]);
    assert.ok(result.peak>.1&&result.peak<1,'clipping');
    assert.ok(result.rms[21]<.0005&&result.rms[16]<.0005,'mute and pause');
    assert.ok(result.rms[3]>.01&&result.rms[18]>.01&&result.rms[25]>.01&&result.rms[35]>.01,'music continuity');
    assert.ok(result.side>100,'stereo field');
    assert.ok(result.maxSfx<=27&&result.maxMusic<=38,'voice budget');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
