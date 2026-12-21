'use strict';
// Quick acceptance check for the built website or a deployed public URL.
// Uses isolated Chrome profiles. No real player data is read or uploaded.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {launch,key} = require('../tests/browser.cjs');
const dir = path.join(__dirname,'../dist');
const files = new Map(['index.html',...fs.readdirSync(path.join(dir,'static')).map(f=>'static/'+f)].map(rel=>['/'+rel,fs.readFileSync(path.join(dir,rel))]));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.txt':'text/plain'};
const server = http.createServer((req,res)=>{
  const url=req.url==='/'?'/index.html':req.url;
  if(!files.has(url))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(url)]}).end(files.get(url));
});
async function check(b,url,w,h,touch){
  const page=await b.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];
  const tap=s=>touch?page.tap(s):page.click(s);
  const act=(s,k)=>touch?tap(s):page.keyboard.press(k);
  const wait=s=>page.waitForSelector(s,{state:'visible'});
  const db=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{ if(r.status()>=400)errors.push(r.status()+' '+r.url()) });
  page.on('requestfailed',r=>{ if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()) });
  page.setDefaultTimeout(45000);
  try {
    const response=await page.goto(url,{waitUntil:'load',timeout:90000});
    assert.equal(response.status(),200);
    assert.match(await page.title(),/零域战姬.*双星天塔/);
    assert.equal(new URL(page.url()).origin,new URL(url).origin);
    await wait('#towerBtn');
    await page.waitForFunction(()=>document.querySelector('#splash img')?.naturalWidth>0);
    if(!touch) {
      const assets = [...files.keys()].filter(f=>f!='/index.html');
      const ok=await page.evaluate(async paths=>{
        const result=[];
        for(let i=0;i<paths.length;i+=5){
          const group=await Promise.all(paths.slice(i,i+5).map(async f=>{
            const r=await fetch(f);
            const body=await r.arrayBuffer();
            const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',body))].map(v=>v.toString(16).padStart(2,'0')).join('');
            if(f.endsWith('.webp')){const image=new Image();image.src=f;await image.decode()}
            return r.ok && digest.startsWith(f.split('.')[1]);
          }));
          result.push(...group);
        }
        return result;
      },assets);
      assert(ok.every(Boolean),'Wrong assets: '+assets.filter((_,i)=>!ok[i]).join(','));
      console.log('Verified all '+ok.length+' static resources and decoded all game art');
    }
    await tap('#towerBtn');
    await page.fill('#towerCode','468');
    await tap('#towerGo');
    await tap('[data-spire-pick="0"]');
    for(let i=1;i<=2;i++){
      await tap('#campEnter');
      await wait('#joint.ready');
      await act('#joint','g');
      await wait('#tag.pursuit');
      await act('#dash','Space');
      await act('#tag','f');
      if(i===1) await act('#ult','q');
      else {await wait('#joint.respond.ready');await act('#joint','g')}
      await wait(i===1?'#campEnter':'[data-spire-pick="0"]');
      assert.equal((await db()).sky.camp.won,i);
    }
    const camp=(await db()).sky.camp;
    assert.equal(camp.seed,468);
    assert(camp.report.sky.odes>=1 && camp.report.sky.temps>=2);
    await tap('#campHome');
    await page.reload();
    await tap('#towerBtn');await tap('#towerGo');await wait('[data-spire-pick="0"]');
    assert.deepEqual((await db()).sky.camp,camp);
    await tap('#campRetire');await tap('#confirmBank');await wait('#pairTree');
    assert(!(await db()).sky.camp);
    assert.equal((await db()).runs,1);
    assert.deepEqual(errors,[]);
    console.log('PASS',w,h,touch?'touch':'keyboard','route 468, character swap, special, gear fusion, reload and settlement');
  }catch(e){
    console.error('Page:',page.url(),(await page.title().catch(()=>'')),errors.slice(0,5));
    throw e;
  }finally {await page.context().close()}
}
(async()=>{
  let url=process.argv[2];
  if(!url) {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    url='http://127.0.0.1:'+server.address().port+'/';
  }
  const b=await launch();
  try{for(const spec of [[1366,768,false],[390,844,true]])await check(b,url,...spec)}
  finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1024));process.exitCode=1})
.finally(()=>{if(server.listening)server.close()});
