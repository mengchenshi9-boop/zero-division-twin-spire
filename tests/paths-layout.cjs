'use strict';
const {pageFor,launch}=require('./browser.cjs'),assert=require('node:assert/strict');
const {veteran}=require('./court.cjs');
async function inspect(browser,w,h,touch=w<h,capture=true){
  const p=await pageFor(browser,w,h,touch),log=[];
  const snap=async(name,sel='#box')=>{
    await p.waitForTimeout(205);
    if(capture)await p.capture('p'+w+'-'+name+'.jpg',0);
    const info=await p.evaluate(sel=>{
      const box=document.querySelector(sel),rect=box.getBoundingClientRect();
      const over=[...box.querySelectorAll('button,span,p,h3')].filter(b=>b.offsetWidth>0&&b.scrollWidth>b.offsetWidth+4&&b.clientWidth>0&&!b.matches('.tile,[data-res-hero],#mapBtn,.sound,#start,#lab,#mode,#profile, #trial')).map(b=>b.id||b.textContent.trim().slice(0,10));
      const a=document.getElementById('outfit').getBoundingClientRect(),z=document.getElementById('launch').getBoundingClientRect(),b=document.getElementById('bio').getBoundingClientRect();
      return [Math.round(rect.width),Math.round(rect.height),box.scrollHeight-box.clientHeight,box.scrollWidth-box.clientWidth,over.filter(Boolean),a.right>=z.left&&z.top<a.bottom&&a.top<z.bottom,b.bottom>a.top+2,a.left,a.right];
    },sel);
    if(info[3]>2||info[4].length||info[5]||info[6]||info[7]<0||info[8]>w)log.push([name,...info]);
    if(sel==='#box')assert.equal(await p.locator('#box').innerText().then(s=>s.includes('undefined')),false);
  };
  try{
    const d=veteran(4);d.mute=true;d.clears[0]=1;d.vault.paths[2]=3;d.vault.paths[3]=3;
    await p.load(d);
    await snap('home','#menu');
    await p.click('#pathBtn');await snap('paths');
    for(const i of [1,2,3]){await p.click('[data-res-tab="'+i+'"]');await snap('tab'+i)}
    assert.deepEqual(p.errors,[]);
    console.log(w,h,JSON.stringify(log));
    assert.deepEqual(log,[],w+'×'+h+' home and path tabs must fit');
    return log;
  }finally{await p.close()}
}
if(require.main===module)(async()=>{
  const browser=await launch();
  try{
    for(const [w,h,t,s] of [[1440,810,false,true],[390,844,true,true],[844,390,true,true],[320,568,true,true],[768,1024,true,false],[1366,768,false,false],[1050,900,false,false],[640,660,true,false]])await inspect(browser,w,h,t,s);
  }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,840));process.exitCode=1});
module.exports={inspect};

