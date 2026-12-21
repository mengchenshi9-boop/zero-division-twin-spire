'use strict';
// WebGL readback on the same renderer across three tower boss decks.
// The instance buffers of both orbit bands and crystal clusters have their
// own lifetime in Three.js, separate from geometry/material destruction.
const {launch,root,path}=require('./browser.cjs'),A=require('node:assert/strict');
async function test(browser,w,h){
  const p=await browser.newPage({viewport:{width:w,height:h},offline:true});
  try{
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,120))});
    await p.setContent('<body></body>');
    for(const s of ['vendor/three.min.js','src/regions.js','src/skydeck.js','src/arena.js'])await p.addScriptTag({path:path.join(root,s)});
    const result=await p.evaluate(()=>{
      const T=THREE,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(innerWidth,innerHeight);
      const scene=new T.Scene(),H=innerHeight>innerWidth?16:10,W=innerWidth/innerHeight*H;
      const cam=new T.OrthographicCamera(-W,W,H,-H,.1,150);
      const light=new T.DirectionalLight(0xffffff,2);light.position.set(3,10,6);
      scene.add(light,new T.HemisphereLight(0xffffff,0x83acde,1.8));
      const copy=document.createElement('canvas');copy.width=80;copy.height=48;
      const ctx=copy.getContext('2d',{willReadFrequently:true});
      const frames=[],mem=[],staticShots=[],released=[];
      for(const mode of [1,2,3]){
        const arena=createArena(scene,mode%2?0:5,-1,mode);
        const groups=[];
        scene.traverse(o=>{if(o.isInstancedMesh)groups.push(o)});
        let disposals=0;
        for(const obj of groups)obj.addEventListener('dispose',()=>disposals++);
        const g={t:0,p:{x:0,y:0},boss:true,enemies:[],drops:[]};
        const poses=[];
        for(const [j,[x,z,still]] of [[0,0,false],[15.99,-79.99,false],[16.01,-80.01,false],[424,397,false],[-500,201,true],[-500,201,true]].entries()){
          cam.position.set(x,26,z+22);cam.lookAt(x,0,z);
          g.t=j*5+1;g.p.x=x;g.p.y=z;
          g.enemies=[{type:'boss',x:x+4,y:z-3,id:1,r:1.8,hp:80,maxHp:100},{type:'boss',x:x-4,y:z-3,id:2,r:1.8,secondary:true,hp:40,maxHp:100}];
          arena.update(g,.016,still);renderer.render(scene,cam);
          ctx.drawImage(renderer.domElement,0,0,80,48);
          const pixels=ctx.getImageData(0,0,80,48).data;
          let hash=0,colored=0;
          for(let i=0;i<pixels.length;i+=4){
            if(pixels[i]+pixels[i+1]+pixels[i+2]>35)colored++;
            hash=(Math.imul(hash,31)^((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]))>>>0;
          }
          frames.push([mode,j,hash,colored/3840,renderer.info.render.calls,groups.length,renderer.getContext().getError()]);
          poses.push(groups.map(a=>Array.from(a.instanceMatrix.array.subarray(0,16))));
        }
        staticShots.push(JSON.stringify(poses[4])===JSON.stringify(poses[5])&&JSON.stringify(poses[0])!==JSON.stringify(poses[3]));
        arena.dispose();released.push(disposals);
        renderer.render(scene,cam);
        mem.push([scene.children.length,renderer.info.memory.geometries,renderer.info.memory.textures]);
      }
      renderer.dispose();
      return {frames,mem,staticShots,released};
    });
    const {frames,mem,staticShots,released}=result;
    A.equal(new Set(frames.filter(x=>!x[1]).map(x=>x[2])).size,3);
    for(const f of frames)A(f[3]>.96&&f[4]>=6&&f[4]<=15&&f[5]===2&&f[6]===0,JSON.stringify(f));
    A.deepEqual(mem,Array.from({length:3},()=>[2,0,0]));
    A.deepEqual(staticShots,[true,true,true]);A.deepEqual(released,[2,2,2]);
    A.deepEqual(errors,[]);
    console.log('PASS',w,h,frames.length,'frames, three decks, repeat boundaries, mirror bosses, reduced motion, disposed buffers + geometry + textures',Math.max(...frames.map(x=>x[4])),'max draw calls');
  }finally{await p.context().close()}
}
(async()=>{
  const b=await launch();
  try{await test(b,1366,768);await test(b,390,844)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
