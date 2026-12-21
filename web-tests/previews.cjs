'use strict';
const {launch}=require('../tests/browser.cjs');
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'../dist');
const content={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const files=new Map(['index.html', ...fs.readdirSync(path.join(root,'static')).map(f=>'static/'+f)].map(f=>['/'+f,fs.readFileSync(path.join(root,f))]));
let block=true;
const server=http.createServer((req,res)=>{
  const url=req.url==='/'?'/index.html':req.url;
  if(!files.has(url))return res.writeHead(404).end();
  if(block && url.endsWith('.webp'))return res.writeHead(503).end();
  res.writeHead(200,{'Content-Type':content[path.extname(url)]||'text/plain','Cache-Control':'public, max-age=600'}).end(files.get(url));
});
async function test(b,w,h,remote) {
  const page=await b.newPage({viewport:{width:w,height:h},isMobile:w<h,hasTouch:w<h});
  const click=s=>w<h?page.tap(s):page.click(s);
  const checks=[],images=[],fail=[];
  page.setDefaultTimeout(55000);
  page.on('pageerror',e=>fail.push(e.message));
  page.on('request',r=>{if(r.url().endsWith('.webp'))images.push(path.basename(r.url()).split('.')[0])});
  const pic=async name=>{
    if(!process.env.QA_SHOTS)return;
    await page.screenshot({path:path.join(process.env.QA_SHOTS,name+'-'+w+'.png'),animations:'disabled'});
  };
  const wait=()=>page.waitForFunction(()=>[...document.querySelectorAll('#splash img,.tile img')].length===16&&
    [...document.querySelectorAll('#splash img,.tile img')].every(i=>i.complete&&i.naturalWidth>0));
  const onHero=async n=>{
    await page.waitForFunction(n=>document.querySelector('#splash .active')===document.querySelectorAll('#splash img')[n],n);
  };
  const ready=async()=>page.waitForFunction(()=>{const i=document.querySelector('#splash img.active');return i.complete&&i.naturalWidth>1000});
  try {
    if(!remote){
      block=true;
      const local='http://127.0.0.1:'+server.address().port+'/';
      await page.goto(local);await wait();
      assert.deepEqual(images,['grok']);
      // End by swapping the original pair twice so the selected partner is preserved.
      for(const n of [0,1,2,3,6,7,4,5]){await click('.tile:nth-child('+(n+1)+')');await onHero(n)}
      await wait();await click('.tile:nth-child(5)');await onHero(4);
      await pic('fallback');
      await click('#towerBtn');await page.waitForSelector('#towerGo');
      assert((await page.innerText('.towerCrew')).includes('千纸葬星'));
      await page.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--spire0').includes('blob:'));
      await pic('fallback-tower');
      await page.fill('#towerCode','468');await click('#towerGo');
      await click('[data-spire-pick="0"]');
      await page.waitForSelector('.tuneBar .artIcon',{state:'attached'});
      assert(await page.evaluate(()=>getComputedStyle(document.querySelector('.tuneBar .artIcon')).backgroundImage.includes('blob:')));
      await click('#campHome');await click('#teamBtn');
      await page.waitForSelector('#toGear .armIcon',{state:'attached'});
      assert(await page.evaluate(()=>getComputedStyle(document.querySelector('#toGear .armIcon')).backgroundImage.includes('blob:')));
      await click('#close');
      await page.evaluate(()=>localStorage.removeItem('zero-division.sky.v7'));
      block=false;images.length=0;await page.reload({waitUntil:'domcontentloaded'});
      checks.push('8 preview portraits, tower and duo gear with all external WebPs blocked');
    }else {
      await page.goto(remote,{waitUntil:'domcontentloaded',timeout:90000});
    }
    await wait();
    await ready();await wait();
    assert.deepEqual([...new Set(images)],['grok']);
    await pic('menu');
    await click('#towerBtn');await page.waitForSelector('#towerGo');
    await page.waitForFunction(()=>['--spire0','--spire2'].every(k=>getComputedStyle(document.documentElement).getPropertyValue(k).includes('/static/')));
    await pic('spire');await click('#close');
    assert.deepEqual([...new Set(images)].sort(),['grok','ode-b','spire']);
    checks.push('one full image at launch and two on tower open');
    if(!remote) {
      for(let n=0;n<8;n++) {
        await click('.tile:nth-child('+(n+1)+')');await onHero(n);await ready();
      }
      await wait();
      assert.equal(await page.locator('#splash img[src^="/static/"]').count(),8);
      assert.equal(await page.locator('#deck img[src^="/static/"]').count(),8);
      await click('#mapBtn');
      await page.waitForFunction(()=>['--map0','--map1'].every(k=>getComputedStyle(document.documentElement).getPropertyValue(k).includes('/static/')));
      checks.push('all portraits and both zone maps upgraded');
    }
    assert.deepEqual(fail,[]);
    console.log('PASS',w,checks.join(' / '));
  }finally{await page.context().close()}
}
(async()=>{
  const url=process.argv[2];
  if(!url)await new Promise(res=>server.listen(0,'127.0.0.1',res));
  const b=await launch();
  try{await test(b,1440,810,url);await test(b,390,844,url)}finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,770));process.exitCode=1}).finally(()=>{if(server.listening)server.close()});
