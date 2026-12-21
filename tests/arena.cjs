'use strict';
const {chromium}=require('./runtime.cjs');
const path=require('node:path');
const assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:810},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error'){console.error(e.text());errors.push(e.text())}});
    await page.setContent('<body style="margin:0;overflow:hidden"></body>');
    for(const s of ['vendor/three.min.js','src/hero.js','src/regions.js','src/arena.js'])await page.addScriptTag({path:s});
    const construction=await page.evaluate(()=>{
      const T=THREE,w=innerWidth,h=innerHeight,W=17,H=W*h/w;
      const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.OrthographicCamera(-W,W,H,-H,.1,120);
      gl.setSize(w,h);document.body.append(gl.domElement);
      const key=new T.DirectionalLight(0xffffff,2);key.position.set(-3,6,4);scene.add(key,new T.HemisphereLight(0xffffff,0x83acde,1.8));
      cam.position.set(0,32*Math.sin(50*Math.PI/180),32*Math.cos(50*Math.PI/180));cam.lookAt(0,0,0);
      const before=performance.now();
      const arena=createArena(scene), hero=createHero(0); scene.add(hero.root);
      const built=performance.now();
      const sim={t:4,p:{x:0,y:0},enemies:[],drops:[]};
      const enemy=(type,x,y,r)=>sim.enemies.push({type,x,y,r,id:sim.enemies.length,angle:Math.atan2(-y,-x),hp:80,maxHp:100,hit:0,slow:0});
      for(let k=0;k<6;k++){
        const type=['bug','bug','bat','bat','tank','gun'][k];
        enemy(type,-12+k*2.35,-5,[.41,.41,.33,.33,.68,.48][k]);
      }
      enemy('elite',-9,2,1.1);enemy('boss',8,-2,1.8);
      let x=-6;
      for(const type of ['xp','gem','heal','magnet','bomb'])sim.drops.push({id:x,x:x+=1.8,y:4,type});
      for(let i=0;i<28;i++)enemy('bug',6+Math.cos(i*2.4)*Math.sqrt(i)*1.6,7+Math.sin(i*2.4)*Math.sqrt(i)*.75,.41);
      const draw=()=>{hero.update(sim.t,.016,.2,.1,0,0);arena.update(sim,.016);gl.render(scene,cam);return [gl.info.render.calls,gl.info.render.triangles]};
      window.inspectScene={gl,sim,draw,enemy,hero,arena,scene,cam};return [built-before,draw()];
    });
    console.log('build ms and mixed scene [draw calls, triangles]',construction);
    await page.screenshot({path:'tests/arena.png'});
    const pressure=await page.evaluate(()=>{
      const {gl,sim,draw,enemy}=inspectScene;
      sim.enemies=[];sim.drops=[];
      for(let i=0;i<260;i++)enemy('bug',Math.sin(i*2.4)*Math.sqrt(i)*1.08,Math.cos(i*2.4)*Math.sqrt(i)*.91,.41);
      for(let i=0;i<430;i++)sim.drops.push({id:i,x:Math.cos(i*2.4)*Math.sqrt(i)*.88,y:Math.sin(i*2.4)*Math.sqrt(i)*.61,type:'xp'});
      let results=draw();
      const counts=sceneCounts();
      function sceneCounts(){
        const {scene}=inspectScene;
        const a=[];scene.traverse(o=>{if(o.visible&&o.geometry?.isInstancedBufferGeometry)a.push(o.geometry.instanceCount)});
        return a;
      }
      const start=performance.now();for(let i=0;i<30;i++){sim.t+=.05;draw()}
      return [results,(performance.now()-start)/30,counts];
    });
    assert(pressure[2].includes(260)&&pressure[2].includes(430));
    console.log('crowd [draw calls, triangles], CPU submit ms (excludes GPU), instance counts',pressure);
    await page.screenshot({path:'tests/arena-wave.png'});
    await page.evaluate(()=>{
      const {gl,sim,draw,enemy,hero,arena,scene,cam}=inspectScene;
      sim.enemies=[];sim.drops=[];sim.wave=6;sim.t=322;
      const dx=44,dz=-36;
      sim.p={x:dx,y:dz};hero.root.position.set(dx,0,dz);cam.position.x+=dx;cam.position.z+=dz;
      enemy('boss',dx,dz+2.1,1.8);sim.boss=sim.enemies[0];sim.boss.hp=41;
      enemy('elite',dx+7,dz+.3,1.1);
      enemy('tank',dx-6,dz-3,.68);sim.enemies[2].slow=1;
      enemy('gun',dx-10,dz-2,.48);sim.enemies[3].cd=.1;
      draw();
    });
    await page.screenshot({path:'tests/arena-boss.png'});
    const released=await page.evaluate(()=>{
      const {gl,sim,draw,enemy,hero,arena,scene,cam}=inspectScene;
      sim.enemies=[];sim.drops=[];draw();
      hero.dispose();arena.dispose();gl.render(scene,cam);
      for(let z=1;z<8;z++){
        const a=createArena(scene,z);sim.enemies=[];
        enemy('boss',45,-32,1.8);enemy('boss',42,-36,1.8);enemy('native',44,-32,.87);
        sim.enemies[1].secondary=true;
        a.update(sim,.016);gl.render(scene,cam);
        if(gl.info.render.calls>32)throw Error('Regional draw count unexpectedly high');
        a.dispose();gl.render(scene,cam);
      }
      return gl.info.memory;
    });
    assert.deepEqual(released,{geometries:0,textures:0});
    console.log('after disposal',released);
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
