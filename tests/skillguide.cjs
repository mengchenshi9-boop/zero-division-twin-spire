'use strict';
// Render the same locally bundled portraits and path icons into a reference sheet.
const assert=require('node:assert/strict'),{launch,pageFor,root,path}=require('./browser.cjs');
(async()=>{
 const b=await launch();
 try{
  const p=await pageFor(b,2120,2520);
  const check=await p.evaluate(async()=>{
    const R=Resonance;
    const faces=[[.708,.277],[.705,.279],[.668,.27],[.748,.291],[.697,.258],[.73,.305],[.737,.324],[.706,.268]];
    const style=document.createElement('style');
    style.textContent=[
      '#sheet{--cyan:#8ce7ff;background:radial-gradient(ellipse at top left,#1e4164,transparent 47%),linear-gradient(125deg,#0d1c35,#07122b);height:100vh;color:white;padding:47px 52px;font:24px/1.4 "Microsoft YaHei",Arial,sans-serif}',
      '#sheet .cap{display:flex;align-items:end;justify-content:space-between;margin-bottom:30px;border-bottom:2px solid #a2ceff45;padding:0 5px 31px}',
      '#sheet .cap small,#sheet footer b{font:900 italic 24px Bahnschrift,Arial;letter-spacing:4px;color:var(--cyan)}',
      '#sheet h1{transform:none;-webkit-text-stroke:0;text-shadow:none;font-size:67px;line-height:1.25;letter-spacing:3px;font-style:italic;margin:0}#sheet h1 small{font-size:27px;letter-spacing:4px;color:#a3f0ff}',
      '#sheet .cap aside{padding-bottom:3px;text-align:right;font-size:26px;font-weight:bold;line-height:1.9;color:#bcd2ef}',
      '#sheet .cap em{font-style:normal;color:#ffe082;font-weight:900}',
      '#sheet .row{display:grid;grid-template-columns:305px repeat(3,1fr);gap:18px;margin-bottom:18px;height:257px}',
      '#sheet .bio,#sheet .spell{position:relative;isolation:isolate;overflow:hidden;border-radius:13px;border:1.7px solid #a1c5ff45}',
      '#sheet .bio{border-left:6px solid var(--ac);display:flex;align-items:end;justify-content:space-between;padding:10px 17px;background-size:280% auto;background-position:var(--bpos);text-shadow:0 2px 6px #00132d}',
      '#sheet .bio b{font:900 italic 38px/1.25 Bahnschrift,"Microsoft YaHei",sans-serif}#sheet .bio span{color:var(--ac);font-size:25px;font-weight:900;line-height:1.9}',
      '#sheet .bio:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(transparent 35%,#00143710 50%,#071329ed 95%)}',
      '#sheet .spell{display:grid;grid-template-columns:119px 1fr;gap:6px 22px;align-items:center;padding:19px 23px;background:radial-gradient(circle at 0 0,color-mix(in srgb,var(--ac) 13%,transparent),transparent 58%),linear-gradient(130deg,#1b2c4a,#10233f)}',
      '#sheet .badge{width:119px;aspect-ratio:1;background-image:var(--sprite);background-position:var(--pos);background-size:405% 405%;border-radius:12px;box-shadow:0 5px 16px #07132768,inset 0 0 0 2px #d7faff29}',
      '#sheet h2{display:flex;align-items:center;justify-content:space-between;margin:0 0 7px;font-size:32px;line-height:1.3;white-space:nowrap}',
      '#sheet h2 em{font-size:21px;color:var(--ac);font-style:normal;letter-spacing:.4px}#sheet p{font-size:23px;line-height:1.47;color:#d6e5fa;margin:0}',
      '#sheet .finale{grid-column:1/-1;color:#ffdc82;font-size:21px;letter-spacing:1.1px;font-weight:800}#sheet .finale span{float:right;color:#c7e5ff;font-size:20px;font-weight:500}#sheet .forks{grid-column:1/-1;display:flex;gap:18px;border-top:1px solid #628ac550;padding-top:10px;align-items:center;white-space:nowrap;font-weight:800;font-size:23px}',
      '#sheet .forks i{color:var(--ac);font:italic 900 21px Bahnschrift,Arial;margin-right:9px}#sheet .forks strong{margin-left:auto;font-size:21px;color:#ffe59b}',
      '#sheet footer{font-size:24px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:14px;color:#c8d8eb}#sheet footer em{color:#86ebff;font-style:normal;font-weight:bold}',
    ].join('\n');
    document.head.append(style);
    const sheet=document.createElement('div');sheet.id='sheet';document.body.replaceChildren(sheet);
    await Promise.all([...ART,...SKILLS].map(s=>{const x=new Image();x.src=s;return x.decode()}));
    sheet.innerHTML='<div class="cap"><div><small>ZERO DIVISION　/　RESONANCE　04</small><h1>零域战姬　流派图鉴</h1></div><aside><em>Lv.4</em>　三选一进化　　 <em>Lv.7</em>　双武器各 2 级可融合　　 <em>Lv.15</em>　选 A 或 B<br>推荐组合正反向均可双倍蓄能。二阶进化后，蓄满 6 格触发共鸣技。</aside></div>';
    for(const [h,hero] of Sim.heroes.entries()){
      const row=document.createElement('div');row.className='row';row.style.setProperty('--ac',hero.color);
      const [ox,oy]=faces[h];
      row.innerHTML='<div class="bio" style="--bpos:'+((ox*2.8-.5)/1.8*100)+'% '+((oy*2.14-.44)/1.14*100)+'%"><b>'+hero.model+'</b><span>'+hero.name+'</span></div>'+
        R.guide(h).map(p=>{
          const q=R.find(hero.weapon,p.partner);
          return '<div class="spell"><div class="badge" style="--sprite:var(--path'+(h>>2)+');--pos:'+(p.id%3*100/3)+'% '+(h%4*100/3)+'%"></div><div><h2>'+p.name+'<em>'+p.role+'</em></h2><p>'+p.desc+'</p></div><div class="forks"><span><i>A</i>'+p.forks[0].name+'</span><span><i>B</i>'+p.forks[1].name+'</span><strong>'+R.words[q.i]+' → '+R.words[q.j]+'</strong></div><div class="finale">✦ 共鸣技 · '+R.finales[p.id].name+'<span>融合 · '+q.name+'</span></div></div>';
        }).join('');
      row.firstChild.style.backgroundImage='url("'+ART[h]+'")';sheet.append(row);
    }
    sheet.insertAdjacentHTML('beforeend','<footer><span><em>任一分支通关</em>　其他战姬可借招　　　 <em>双分支通关</em>　开大召唤原主协同终结</span><b>08 PILOTS　 /　 24 PATHS　 /　 48 FORKS</b></footer>');
    await document.fonts.ready;
    return {bottom:sheet.querySelector('footer').getBoundingClientRect().bottom,overflow:[...sheet.querySelectorAll('.forks,.finale,.spell,p,h2')].filter(x=>x.scrollWidth>x.clientWidth+1||x.scrollHeight>x.clientHeight+1).map(x=>x.innerText.slice(0,9))};
  });
  await p.waitForTimeout(370);await p.screenshot({path:path.join(root,'流派图鉴.png')});
  console.log(check);
  assert.deepEqual(check.overflow,[]);assert(check.bottom<=2500);assert.deepEqual(p.errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,720));process.exitCode=1});

