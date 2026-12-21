'use strict';
const {launch,pageFor}=require('./browser.cjs'),{veteran}=require('./showcase.cjs'),C=require('../src/campaign.js');
const A=require('node:assert/strict');
async function check(b,w,h,touch=false){
 const p=await pageFor(b,w,h,touch);
 const tap=sel=>touch?p.tap(sel):p.click(sel);
 try{
  const screen=async name=>{
    await p.waitForTimeout(325);
    const issues=await p.evaluate(()=>{
      const errs=[];
      for(const e of document.querySelectorAll('#box,.profileActions,.setCopy,.setCopy h3,.setDetail h4,.gearHead,.gearDetail,.swapHead,.changeList>div,.actions,.setIcons,.gearStats')){
        if(e.clientWidth&&e.scrollWidth>e.clientWidth+4)errs.push([e.className,e.scrollWidth-e.clientWidth]);
      }
      return errs;
    });
    await p.capture('try-'+w+'-'+name+'.jpg',5);A.deepEqual(issues,[]);
  };
  const d=veteran(true);await p.load(d);
  await tap('#gearBtn');await tap('[data-gear="0"]');await screen('gear');
  await tap('#compare');await screen('diff');
  A.match(await p.locator('.setChanges').innerText(),/失去 绯樱剑舞 4 件/);
  await tap('#compareEquip');A.deepEqual((await p.db()).wear,[0,5,6,7]);
  await tap('#fitting');const before=await p.db();
  const n=w===1440?8:2;
  for(let i=0;i<n;i++){
    await screen('set'+i);A.equal(await p.locator('#setLabel').innerText(),C.SETS[i].set);
    A.equal(await p.locator('#modelStage canvas').count(),1);
    if(i<n-1)await tap('#rightHero');
  }
  A.deepEqual(await p.db(),before);
  await tap('#equipSuit');A.deepEqual((await p.db()).wear,[0,1,2,3].map(i=>4*(n-1)+i));
  await tap('#fitting');await p.keyboard.press('Escape');A(await p.isVisible('#gearDetails'));
  await tap('#close');await tap('#profile');A.equal(await p.locator('#setLabel').innerText(),C.SETS[n-1].set);
  await tap('#backProfile');await tap('#gearBtn');await tap('#fitting');await tap('#locateSuit');
  A.equal((await p.db()).stage,n-1);
  await tap('#close');await p.load(C.fresh());await tap('#gearBtn');await tap('#fitting');
  A.equal(await p.locator('#equipSuit').count(),0);await tap('#backProfile');
  A.equal(await p.locator('#battle > canvas#field').count(),1);
  A.deepEqual(p.errors,[]);console.log('PASS wardrobe',w);
 }finally{await p.close()}
}
(async()=>{
  const b=await launch();
  try{
    for(const a of [[1440,810,false],[390,844,true],[844,390,true],[320,568,true],[768,1024,true]]){
      if(!process.argv[2]||process.argv.slice(2).includes(String(a[0])))await check(b,...a);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

