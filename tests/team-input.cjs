'use strict';
// Real key / pointer events into the page. Control only RAF timing, never gameplay values.
const {pageFor,launch}=require('./browser.cjs'),A=require('node:assert/strict');
const gallery=process.argv.includes('gallery');
async function check(b,w,h,touch){
 const p=await pageFor(b,w,h,touch);
 const tap=s=>touch?p.tap(s):p.click(s);
 const frame=async(n=1)=>p.evaluate(n=>nextFrames(n),n);
 const press=async(id,key,n=1)=>{if(touch)await tap('#'+id);else await p.keyboard.press(key);return frame(n)};
 const cap=async(label,num,mob)=>{
   const file=w===1440?num:w===390?mob:null;
   if(gallery&&file)await p.capture('!'+file+'.png',287);
   else if(process.argv.includes('view'))await p.capture('hand-'+w+'-'+label+'.jpg',260);
   const hits=await p.evaluate(()=>['tag','joint','ult','dash','pause'].filter(id=>{
     const b=document.getElementById(id),r=b.getBoundingClientRect();
     return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
       !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }));
   if(hits.length)console.error(label,await p.evaluate(()=>({screen:document.getElementById('box').className,mode:g.state,t:g.t,h:g.hero,lv:g.p.level})));
   A.deepEqual(hits,[]);A.deepEqual(p.errors,[]);
 };
 try{
   await tap('#teamBtn');await tap('[data-tactic="0"]');
   await p.evaluate(()=>{
     let t=performance.now(),raf;
     window.requestAnimationFrame=fn=>{raf=fn;return 1};
     window.nextFrames=n=>{
       for(let i=0;i<n;i++){t=Math.max(t,performance.now())+60;raf(t)}
       let {t:time,band:c,hero,p,state}=g;
       return {time,h:hero,n:c.swaps,k:c.combo,c:c.codas,chain:c.chain,perfect:c.perfect,link:c.link,auto:c.auto,energy:p.energy,level:p.level,state};
     };
     const base=Sim.prototype.step;
     Sim.prototype.step=function(dt,i){if(window.g!==this)this.rand=Relay.random(1367);window.g=this;return base.call(this,dt,i)};
   });
   await tap('#pairStart');let s=await frame(2);A.equal(s.h,4);A.equal(s.k,0);A.equal(s.level,1);
   A.equal(await p.getAttribute('#tag','aria-label'),'换人 · 千问');await cap('story');
   s=await press('joint','g');A.equal(s.k,0);
   await press('dash','Space');A(await p.locator('#tag').evaluate(el=>el.classList.contains('sharp')));
   await cap('perfect','96-战区完美换人窗口','99-手机完美换人窗口');
   s=await press('tag','f');A.equal(s.h,5);A.equal(s.n,1);A.equal(s.perfect,1);A.equal(s.chain,1);
   A.equal(await p.locator('#hpface').getAttribute('data-model'),'千问');A.equal(await p.getAttribute('#tag','aria-label'),'换人 · Grok');
   s=await press('tag','f');A.equal(s.n,1);A.equal(s.h,5);
   // The starter gems can open a legitimate level-up dialog at 0.53 s.
   // The overlay owns the pointer until the player accepts the card.
   if(s.state==='level'){
     A.equal(s.level,2);A(await p.isVisible('.card'));
     await tap('.card');s=await frame(1);A.equal(s.state,'play');
   }
   await cap('tag');await tap('#pause');
   await p.keyboard.press('f');await p.keyboard.press('g');A.equal(await p.evaluate(()=>g.band.swaps),1);
   await tap('#swapAuto');A((await p.db()).band.auto);await tap('#swapAuto');A(!(await p.db()).band.auto);
   await tap('#return');await tap('#leave');await tap('#home');const before=await p.db();A.equal(before.runs,1);
   A.equal(before.record[0].summary.band.perfect,1);A.equal(before.record[0].quit,true);
   await tap('#trial');await p.locator('.card').first()[touch?'tap':'click']();s=await frame(1);A.equal(s.h,4);A.equal(s.link,100);A(s.level>=39);
   await cap('charged');s=await press('joint','g');A.equal(s.k,1);
   A(await p.isVisible('#jointCall'));A.match(await p.innerText('#jointCall'),/万鹤归墟/);
   await cap('joint','97-万鹤归墟','100-手机专属合击');
   s=await press('joint','g');A.equal(s.k,1);
   await press('dash','Space');s=await press('tag','f');A.equal(s.h,5);A.equal(s.perfect,1);A.deepEqual(s.c,[0,1]);
   await frame(4);await cap('chase','98-千羽回书','101-手机双人追击');
   s=await press('ult','q',2);A.equal(await p.evaluate(()=>g.band.ults[1]),1);
   await tap('#pause');await tap('#reduce');await tap('#resume');await frame(1);
   await tap('#pause');await tap('#return');await tap('#leave');
   await tap('#testMore');A.equal(await p.inputValue('[data-team-member="0"]'),'4');
   await tap('#jointAuto');await tap('#pairTrial');await p.locator('.card').first()[touch?'tap':'click']();s=await frame(2);
   A(s.auto);A.equal(s.k,1);A(await p.isHidden('#jointCall'));
   await tap('#pause');await tap('#return');await tap('#leave');await tap('#home');
   const d=await p.db();for(const k of ['runs','wins','record','coins','metal','gear','xp','vault'])A.deepEqual(d[k],before[k],k);
   A.deepEqual(d.band.seals,before.band.seals);A.deepEqual(d.band.casts,before.band.casts);
   A.deepEqual(p.errors,[]);console.log('PASS',w,h,touch?'touch':'keyboard','story to trial, ready/early, perfect, cooldown, joint -> tag, Q, reduced, automatic, save isolation');
 }finally{await p.context().close()}
}
(async()=>{const b=await launch();try{
 for(const spec of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true],[768,1024,true]]){
   if(process.argv.some(x=>/^\d+$/.test(x))&&!process.argv.includes(''+spec[0]))continue;
   await check(b,...spec);
 }
}finally{await b.close()}})().catch(e=>{console.error(String(e.stack).slice(0,1230));process.exitCode=1});
