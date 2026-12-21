'use strict';
// End-to-end through the actual UI. Only throwaway accounts created here are
// modified, and cleanup never targets another person's account.
const {launch,key,root,fs,path}=require('../tests/browser.cjs');
const {randomBytes}=require('node:crypto');
const A=require('node:assert/strict');
const {local}=require('./dev.cjs');
const live=process.argv[2];
const captureDir=path.join(root,'tests/inspect/cloud');
fs.mkdirSync(captureDir,{recursive:true});
const login='play_'+randomBytes(7).toString('hex'),password=randomBytes(24).toString('hex');
const nick='试航'+randomBytes(2).toString('hex');
const errorList=[];
let registered=false,owner,site,b,db;
const shot=async(p,name)=>{
  await p.waitForTimeout(260);
  await p.screenshot({path:path.join(captureDir,(live?'live-':'')+name+'.png')});
};
function safeError(e){return String(e).replaceAll(login,'[test]').replaceAll(password,'[hidden]').slice(0,490)}
async function browser(w,h,mobile,tag){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  p.setDefaultTimeout(live?50000:25000);
  p.on('pageerror',e=>{console.log(tag,'ERROR',safeError(e.stack));errorList.push(e.message)});
  p.on('response',async r=>{
    if(!r.url().includes('/api/cloud'))return;
    const op=new URL(r.url()).searchParams.get('op');
    if(op==='save'){
      const request=r.request().postDataJSON();
      const raw=Buffer.byteLength(JSON.stringify(request));
      console.log(tag,'upload',raw,'bytes',request.packed?'compact':'plain');
    }
    try{
      const j=await r.json();
      if(op==='register'&&r.ok()){registered=true;owner=j.owner}
      console.log(tag,op,r.status(),j.rev||'',j.error||j.rankState||'',j.best?'PB':'',j.current?.rev||'',Math.round(r.request().timing().responseStart)+'ms');
    }catch{}
  });
  p.on('requestfailed',r=>{if(r.url().includes('/api/cloud?'))console.log(tag,'retry',new URL(r.url()).searchParams.get('op'),r.failure()?.errorText)});
  p.hit=async s=>{if(mobile)await p.tap(s);else await p.click(s)};
  p.wait=async s=>p.waitForSelector(s,{state:'visible'});
  p.read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  p.saved=()=>p.waitForSelector('#cloudBtn[data-state=ok]',{state:'attached',timeout:live?120000:25000});
  p.closePanel=async()=>{await p.hit('#cloudPanel:not([aria-busy]) #netClose');await p.waitForSelector('#cloudPanel',{state:'hidden'})};
  p.enter=async(reg=false)=>{
    await p.hit('#cloudBtn');
    if(reg){await p.hit('#tab-register');await p.fill('#cloud-nick',nick);A(!await p.isChecked('#cloud-share'));await p.check('#cloud-share')}
    await p.fill('#cloud-login',login);await p.fill('#cloud-password',password);
    const reply=p.waitForResponse(r=>r.url().endsWith(reg?'op=register':'op=login'));
    await p.hit('#cloudSubmit');const r=await reply;
    if(!r.ok())throw Error('auth '+r.status()+' '+(await r.json()).error);
    if(reg){
      registered=true;owner=(await r.json()).owner;
      const flags=await r.headerValue('set-cookie')||'';
      A(/HttpOnly/i.test(flags)&&/SameSite=Lax/i.test(flags),'session cookie attributes');
      if(live)A(/^__Host-zd=/.test(flags)&&/; Secure/i.test(flags),'production cookie attributes');
      await p.wait('#keepCode');await p.hit('#keepCode');
    }
    await p.wait('#forceSync');await p.closePanel();
  };
  await p.goto(site,{waitUntil:'load',timeout:90000});await p.wait('#cloudBtn');
  return p;
}
async function climb(p,floor){
  await p.hit('#campEnter');
  await p.wait('#joint.ready');await p.hit('#joint');await p.wait('#tag.pursuit');
  await p.hit('#dash');await p.hit('#tag');
  if(floor===1)await p.hit('#ult');
  else{await p.wait('#joint.respond.ready');await p.hit('#joint')}
  await p.wait(floor===1?'#campEnter':'[data-spire-pick="0"]');
  await p.saved();
}
async function top(p){
  await p.hit('#leagueBtn');await p.wait('[data-record].mine');
  const row=p.locator('[data-record].mine');A((await row.innerText()).includes(nick));
  return row;
}
async function ensureDelete(p){
  if(!registered||!owner)return;
  let ctx;
  try{
    const opts={Origin:new URL(site).origin,'X-Twin-Spire':'8'};
    const op=async(n,body)=>{const r=await ctx.post(new URL('/api/cloud?op='+n,site).href,{headers:opts,data:body,timeout:60000});if(!r.ok())throw Error('cleanup '+r.status()+' '+n);return r.json()};
    ctx=p.context().request;
    let u=await op('sync',{});
    if(!u.owner)u=await op('login',{login,password});
    A(u.login===login&&u.owner===owner,'test account did not match');
    const result=await op('erase',{owner,rev:u.rev,password,confirm:login});A(result.ok);
    registered=false;
    const status=await op('sync',{});A.equal(status.owner,null);
    console.log('Deleted throwaway credentials, sessions, saves and scores.');
  }catch(err){console.log('Cleanup failed',safeError(err));process.exitCode=2}
}
(async()=>{
  if(!live)db=await local();
  site=live||db.url;b=await launch();
  let a,p;
  try{
    a=await browser(1440,810,false,'desktop');
    await a.hit('#deck button:nth-child(6)');await a.hit('#deck button:nth-child(5)');
    const old=await a.read();
    await a.enter(true);
    await a.hit('#towerBtn');await a.fill('#towerCode','468');await a.hit('#towerGo');
    await a.hit('[data-spire-pick="0"]');
    await climb(a,1);
    await a.hit('#campHome');await a.saved();
    A.deepEqual(await a.read(),old);
    const row=await top(a);
    A.equal(await row.locator('.netStage b').innerText(),'1 F');
    await shot(a,'board');await row.click();await a.wait('#watchClimb');await shot(a,'kit');await a.closePanel();
    p=await browser(390,844,true,'touch');
    await p.hit('#deck button:nth-child(3)');const phoneGuest=await p.read();
    await p.enter();
    await p.wait('html.turned #cloudBtn');await shot(p,'signed');
    A.equal(await p.locator('#towerBtn b').textContent(),'续爬 2F');
    await p.hit('#towerBtn');await p.hit('#towerGo');await p.wait('#campEnter');
    await shot(p,'camp');await climb(p,2);await p.hit('#campHome');await p.saved();
    const r2=await top(p);
    A.equal(await r2.locator('.netStage b').innerText(),'2 F');
    const entry=await r2.getAttribute('data-record');
    await p.hit('#rankTab1');await p.wait('[data-record].mine');await shot(p,'weekly');await p.hit('[data-record].mine');
    await p.wait('#watchClimb');await shot(p,'team');await p.hit('#watchClimb');await p.wait('#flightSpeed');
    await p.hit('#flightSpeed');await p.wait('#filmPlay');
    A.equal(await p.locator('#box h2').innerText(),'回放完成');
    await shot(p,'replay-win');
    await p.hit('#filmAgain');await p.wait('#flightTake');await p.hit('#flightTake');
    await p.hit('#flightStop');await p.hit('#filmPlay');await p.wait('#flightStop');
    await p.hit('#joint');await p.hit('#flightStop');await p.hit('#filmBack');await p.closePanel();
    A.equal(await p.locator('#towerBtn b').textContent(),'续爬 3F');
    await p.reload();await p.saved();A.equal(await p.locator('#towerBtn b').textContent(),'续爬 3F');
    await a.hit('#cloudBtn');await a.hit('#forceSync');
    await a.wait('#cloudError[data-ok=true]');
    await a.waitForFunction(()=>document.querySelector('#towerBtn b').textContent==='续爬 3F');
    await a.closePanel();
    await p.hit('#cloudBtn');await p.hit('#cloudLogout');await p.wait('#cloudBtn[data-state=guest]');
    A.deepEqual(await p.read(),phoneGuest);
    await p.hit('#leagueBtn');await p.wait('[data-record]');
    A((await p.locator('.netRows').innerText()).includes(nick));await p.closePanel();
    await p.goto(site.replace(/\/$/,'')+'/?record='+entry);await p.wait('#watchClimb');await p.hit('#samePath');await p.hit('#pairStart');
    A.equal(await p.locator('#towerCode').inputValue(),'468');await p.hit('#close');
    await a.hit('#cloudBtn');await a.hit('#editNick');await a.uncheck('#cloud-share');
    await a.hit('#cloudSubmit');await a.wait('#forceSync');await a.closePanel();
    await p.hit('#leagueBtn');await p.waitForSelector('#leagueMain[aria-busy=true]',{state:'hidden'});
    A(!(await p.locator('#leagueMain').innerText()).includes(nick));
    await p.closePanel();
    A.deepEqual(errorList,[]);
    console.log('PASS account, real climb, cross-device resume, public leaderboard, replay, borrowed build, privacy, guest isolation.');
  }catch(e){
    console.error('E2E failure',safeError(e.stack));process.exitCode=1;
    for(const [which,x] of [['desktop',a],['touch',p]])if(x){
      console.log(which,await x.evaluate(()=>[document.querySelector('#cloudError')?.textContent,document.querySelector('#cloudPanel').dataset.view,document.querySelector('#box h2')?.textContent,document.querySelector('#syncNote')?.textContent]));
      if(!await x.locator('#rescueCode,[name=password]').count())await shot(x,which+'-failure');
    }
  }finally{
    if(a)await ensureDelete(a);await b.close();await db?.close();
  }
})();
