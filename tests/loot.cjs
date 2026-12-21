'use strict';
const {launch,pageFor}=require('./browser.cjs'),{setup}=require('./replay.cjs'),C=require('../src/campaign.js');
const A=require('node:assert/strict');
async function receipt(b,w,h,touch,endless){
  const p=await pageFor(b,w,h,touch);
  try{
    const d=C.fresh();d.hero=1;d.stage=1;d.mute=true;d.stars=[7,0,7,0,0,0,0,0];d.clears=[1,0,1,0,0,0,0,0];
    await p.load(d);await setup(p);
    const press=s=>touch?p.tap(s):p.click(s);
    await press('#start');A.equal((await p.tick(225)).state,'win');
    A.match(await p.locator('.unlockLine').innerText(),/第三词条位/);
    A.equal(await p.locator('[data-loot]').count(),2);
    const before=await p.db();A.equal(before.runs,1);
    const ids=await p.evaluate(()=>Array.from(document.querySelectorAll('[data-loot]'),e=>+e.dataset.loot));
    const inspect=async kind=>{
      await p.capture('receipt-'+w+'-'+kind+'.jpg',174);
      const overflow=await p.evaluate(()=>{
        const errors=[];
        for(const e of document.querySelectorAll('#box,.unlockLine,.prizeLine,.prizeItems,.prizeItems>button,#lootDialog,.lootInfo,.changeList>div,.actions,.swapHead')){
          if(e.clientWidth&&e.scrollWidth>e.clientWidth+4)errors.push([e.id||e.tagName,e.className,e.scrollWidth-e.clientWidth]);
        }
        return errors;
      });
      A.deepEqual(overflow,[]);
    };
    await inspect('won');
    const first='[data-loot="'+ids[0]+'"]';
    await press(first);await inspect('compare');await press('#lootBack');A.deepEqual(await p.db(),before);
    await press(first);await p.keyboard.press('Escape');await p.waitForSelector('#lootDialog',{state:'hidden'});
    A.deepEqual(await p.db(),before);
    const expect=JSON.parse(JSON.stringify(before));
    for(const id of ids){
      const selector='[data-loot="'+id+'"]';
      await press(selector);await press('#lootEquip');
      expect.wear[id%4]=id;A.deepEqual(await p.db(),expect);
      A.match(await p.locator(selector+' em').innerText(),/已穿戴/);
      await press(selector);A.equal(await p.locator('#lootEquip').count(),0);
      await inspect('equipped');await press('#exitLoot');
    }
    A.deepEqual(await p.db(),expect);
    await press('#damageBtn');await press('#exitReport');A.deepEqual(await p.db(),expect);
    if(endless){
      await press('#more');await p.tick(180);
      A.deepEqual(await p.evaluate(()=>game.gearIds),[0,1]);
    }else{
      await p.evaluate(()=>resetDriver());await press('#nextZone');await p.tick(1.5);
      A.deepEqual(await p.evaluate(()=>game.gearIds),expect.wear.filter(id=>id>=0));
      A.deepEqual(await p.evaluate(()=>game.bonus),C.loadout(expect).bonus);
    }
    A.equal((await p.db()).runs,1);A.deepEqual(p.errors,[]);
    console.log('PASS gear receipt',w,ids,endless?'retained endless':'equipped next stage');
  }finally{await p.close()}
}
(async()=>{
  const b=await launch();
  try{for(const dims of [[1440,810,false,false],[390,844,true,true],[844,390,true,false],[320,568,true,true]])await receipt(b,...dims)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

