'use strict';
// Use the actual game's 3D rig, gear art and stats to print a single cheat sheet.
const {launch,pageFor,root,path}=require('./browser.cjs'),A=require('node:assert/strict');
(async()=>{
  const b=await launch();
  try{
    const page=await pageFor(b,2000,1510);
    const info=await page.evaluate(async()=>{
      const gl=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      gl.setSize(754,666,false);gl.setPixelRatio(1);
      const cam=new THREE.OrthographicCamera(-1.775,1.775,1.568,-1.568,.1,40);
      cam.position.set(0,3.45,12);cam.lookAt(0,1.24,0);
      const scene=new THREE.Scene();
      const sheet=document.createElement('article');sheet.id='folio';
      document.body.replaceChildren(sheet);
      const style=document.createElement('style');
      style.textContent=[
        '#folio{position:absolute;inset:0;box-sizing:border-box;background:radial-gradient(ellipse at top left,#192d50,transparent 60%),linear-gradient(129deg,#0e1e39,#061126);color:#fff;font:24px/1.4 Arial,"Microsoft YaHei",sans-serif;padding:38px 55px 42px}',
        '#folio .headingArt{display:flex;align-items:end;gap:25px;font-family:"Microsoft YaHei",sans-serif;margin:0 0 30px;border-bottom:1px solid #49608a;padding:0 0 25px}',
        '#folio h1{margin:0 0 -2px;font-size:55px;font-style:italic;letter-spacing:3px;line-height:1.24}',
        '#folio .headingArt strong{font-size:21px;color:#81e1ff;letter-spacing:4px;font-weight:900;font-style:italic}',
        '#folio .headingArt em{color:#ffdd77;font-style:normal;font-weight:bold}',
        '#folio .headingArt aside{margin-left:auto;text-align:right;color:#cee1ff;font-size:25px;padding-bottom:3px;line-height:1.58}',
        '#folio .atlasGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:25px}',
        '#folio section{position:relative;isolation:isolate;border:1px solid #8ba5c24c;border-top:4px solid var(--tone);border-radius:11px;background:linear-gradient(160deg,#1d3355,#101e38);box-shadow:0 9px 13px #0002;overflow:hidden}',
        '#folio .pose{height:307px;position:relative;isolation:isolate;background:radial-gradient(ellipse at center,color-mix(in srgb,var(--tone) 20%,#1b2d47),#0e1b3480)}',
        '#folio .pose:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#ffffff0a 1px,transparent 1px) 0 0/28px 28px,linear-gradient(#ffffff0a 1px,transparent 1px) 0 0 /28px 28px;z-index:-1}',
        '#folio .pose:after{content:"";position:absolute;width:60%;height:14%;border-radius:50%;border:2px solid var(--tone);bottom:3.5%;left:20%;box-shadow:0 0 17px color-mix(in srgb,var(--tone) 50%,transparent);z-index:-1}',
        '#folio img{position:absolute;top:-5px;left:50%;transform:translateX(-50%);height:330px;width:auto;filter:drop-shadow(1px 7px 7px #07132580)}',
        '#folio .index{position:absolute;left:20px;top:7px;font:900 italic 44px Bahnschrift;color:var(--tone)}',
        '#folio .model{position:absolute;right:14px;top:14px;background:#09162a99;border-radius:6px;padding:3px 11px;color:#efefff;font:bold 20px/1.48 Arial,"Microsoft YaHei"}',
        '#folio .caption{padding:13px 23px 18px}',
        '#folio .title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:800;font-size:33px;letter-spacing:2px;color:white}',
        '#folio .title span{color:var(--tone);font-size:23px;letter-spacing:1px}',
        '#folio .objects{display:flex;gap:15px;justify-content:center;margin:12px 0 13px}',
        '#folio .objects i{height:79px;aspect-ratio:1;display:inline-block;background-color:#091629;background-size:400% 400%;border-radius:6px;border:1px solid #99d1ff59;box-shadow:inset 0 -3px 0 var(--tone)}',
        '#folio p{font-size:22px;text-wrap:balance;line-height:1.54;color:#f5faff;margin:0 0 7px}',
        '#folio p:last-child{margin-bottom:0}',
        '#folio p b{color:var(--tone);margin-right:12px}',
        '#folio footer{display:flex;justify-content:space-between;margin-top:21px;color:#adc5df;font-size:21px;letter-spacing:1px}',
        '#folio footer b{color:#6cdcff;font-family:Bahnschrift;letter-spacing:3px}'
      ].join('\n');document.head.append(style);
      sheet.innerHTML='<div class="headingArt"><div><strong>ZERO DIVISION　 /　 EXPEDITION</strong><h1>零域战姬　套装图鉴</h1></div><aside>每套都能跨角色穿戴，通关对应战区后可定向制造。<br><em>同套 2 件</em> 提升属性　 ·　<em>同套 4 件</em> 解锁战斗外观与技能</aside></div><div class="atlasGrid"></div>';
      const grid=sheet.querySelector('.atlasGrid');
      const heroes=[0,5,4,1,2,6,3,7];
      let peak=0,count=0;
      for(const s of Campaign.SETS){
        const h=heroes[s.id],rig=createHero(h,s.id);
        scene.add(rig.root);rig.root.rotation.y=-.18;
        for(let f=0;f<10;f++)rig.update(.22+f/60,1/60,0,.06,0,0);
        gl.render(scene,cam);
        peak=Math.max(peak,gl.info.render.triangles);
        const panel=document.createElement('section');
        panel.style.setProperty('--tone',s.color);
        panel.innerHTML='<div class="pose"><img alt=""><b class="index">0'+(s.id+1)+'</b><span class="model">'+Sim.heroes[h].model+'</span></div>'+
          '<div class="caption"><div class="title">'+s.set+'<span>'+s.name+'</span></div><div class="objects"></div>'+
          '<p><b>2 件</b>'+Campaign.label(s.stat,s.value)+'</p><p><b>4 件</b>'+s.effect+'</p></div>';
        const img=panel.querySelector('img');img.src=gl.domElement.toDataURL();
        for(let k=0;k<4;k++){
          const tag=document.createElement('i');tag.style.backgroundImage='var(--equipment'+(s.id>>2)+')';
          tag.style.backgroundPosition=(k*100/3)+'% '+((s.id%4)*100/3)+'%';
          panel.querySelector('.objects').append(tag);
        }
        grid.append(panel);await img.decode();
        rig.dispose();count++;
      }
      sheet.insertAdjacentHTML('beforeend','<footer><span>装备库 → 试穿套装　·　拖动旋转　·　左右切换</span><b>FIELD GUIDE　 /　 08 SETS　 ·　 32 ITEMS</b></footer>');
      // Check every possible hero/set combination, including joints during movement.
      for(let h=0;h<8;h++)for(let s=0;s<8;s++)if(heroes[s]!==h){
        const rig=createHero(h,s);scene.add(rig.root);
        for(let f=0;f<6;f++){
          rig.update(f*.5,.032,.8,.5,.3,.4);rig.root.updateMatrixWorld();
          rig.root.traverse(o=>{
            if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Nonfinite rig transform');
            if(!f&&o.geometry)for(const a of Object.values(o.geometry.attributes))if(!a.array.every(Number.isFinite))throw Error('Invalid accessory mesh');
          });
        }
        gl.render(scene,cam);peak=Math.max(peak,gl.info.render.triangles);count++;rig.dispose();
      }
      gl.render(scene,cam);
      const stats={...gl.info.memory,count,peak,bottom:sheet.querySelector('footer').getBoundingClientRect().bottom};
      gl.dispose();return stats;
    });
    console.log(info);A.equal(info.count,64);A(!info.geometries&&!info.textures);
    await page.waitForTimeout(280);
    await page.screenshot({path:path.join(root,'套装图鉴.png')});A(info.bottom<=1500);A.deepEqual(page.errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

