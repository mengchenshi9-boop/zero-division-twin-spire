'use strict';
const {chromium}=require('./runtime.cjs');
const path=require('path'),assert=require('node:assert/strict');
const fs=require('fs');
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
try {
const page=await browser.newPage({viewport:{width:1600,height:1200},offline:true});
const errors=[];
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1550))});
page.on('pageerror',e=>errors.push(e.message));
await page.addScriptTag({path:path.resolve(__dirname,'../vendor/three.min.js')});
await page.addScriptTag({path:path.resolve(__dirname,'../src/hero.js')});
const side=process.argv.includes('--side');
const classic=process.argv.includes("--classic");
const {png,info}=await page.evaluate(({side,classic})=>{
  const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  r.setSize(1600,1200);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x49688a);
  const heroes=[0,1,2,3].map(i=>{
    const h=createHero(i+(classic?0:4));scene.add(h.root);h.root.position.x=(i-1.5)*3.3;
    h.root.traverse(o=>{
      if(o.geometry)for(const attr of Object.values(o.geometry.attributes)){
        if(!attr.array.every(Number.isFinite))throw Error('non-finite attribute');
      }
    });
    return h;
  });
  const camera=new THREE.OrthographicCamera(-6.6,6.6,1.65,-1.65,.1,40);
  r.setScissorTest(true);
  let info;
  for(const [row,tilt,yaw] of side?[[0,.18,1.56],[1,.87,1.56],[2,.87,0]]:[[0,.19,0],[1,.87,-.32],[2,.87,2.7]]){
    camera.position.set(0,1.24+12*Math.sin(tilt),12*Math.cos(tilt));camera.lookAt(0,1.24,0);
    for(const h of heroes) {
      h.root.rotation.y=yaw;
      for(let k=0;k<13;k++)h.update(.26+k/60,1/60,row===2?1:0,row===2?.49:0,0,0);
    }
    r.setScissor(0,800-400*row,1600,400);r.setViewport(0,800-400*row,1600,400);
    r.render(scene,camera);info=r.info.render;
  }
  const png=r.domElement.toDataURL().split(',')[1];
  for(const h of heroes){
    for(let k=0;k<300;k++){
      h.update(k/60,1/60,k%2,(k%12)/12,(k%45)/45,k>125?1:0);
      h.root.updateMatrixWorld();
      h.root.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('NaN transform')});
    }
    h.dispose();
  }
  if(scene.children.length||r.info.memory.geometries||r.info.memory.textures)throw Error('resource not released');
  r.dispose(); return {png,info};
},{side,classic});
assert.deepEqual(errors,[]);
assert.ok(info.calls>0&&info.calls<88&&info.triangles<90000);
console.log(info);
fs.writeFileSync(path.resolve(__dirname,classic?"hero-classic.png":side?'hero-side.png':'hero.png'),Buffer.from(png,'base64'));
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
