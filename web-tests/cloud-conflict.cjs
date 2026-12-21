'use strict';
const {launch,key,root,fs,path}=require('../tests/browser.cjs'),{randomBytes}=require('node:crypto');
const A=require('node:assert/strict');
const {local}=require('./dev.cjs');
const scratch=path.join(root,'tests/inspect/cloud');
fs.mkdirSync(scratch,{recursive:true});
const login='savegame1',password=randomBytes(16).toString('hex');
(async()=>{
  const srv=await local(),b=await launch();
  const errors=[];
  const clients=[];
  const session=async(reg,touch)=>{
    const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
    clients.push(p);
    p.setDefaultTimeout(11000);
    p.on('pageerror',e=>errors.push(e.message));
    p.hit=s=>touch?p.tap(s):p.click(s);
    p.sav=()=>p.waitForSelector('#cloudBtn[data-state=ok]');
    p.shoot=async n=>p.screenshot({path:path.join(scratch,n+'.png')});
    p.guest=()=>p.evaluate(k=>localStorage.getItem(k),key);
    p.pick=async i=>p.hit('#deck button:nth-child('+(i+1)+')');
    p.hero=()=>p.evaluate(()=>[...document.querySelectorAll('#deck button')].findIndex(b=>b.classList.contains('active')));
    p.saveCount=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('zd.cloud.pending.')).length);
    p.syncNow=async()=>{await p.hit('#cloudBtn');await p.hit('#forceSync');await p.waitForSelector('#cloudError[data-ok=true]');await p.hit('#netClose')};
    await p.goto(srv.url);await p.pick(touch?1:2);const guest=await p.guest();
    await p.hit('#cloudBtn');
    if(reg){await p.hit('#tab-register');await p.fill('#cloud-nick','星露');await p.uncheck('#cloud-share')}
    await p.fill('#cloud-login',login);await p.fill('#cloud-password',password);await p.hit('#cloudSubmit');
    if(reg)await p.hit('#keepCode');
    await p.waitForSelector('#forceSync');await p.hit('#netClose');await p.sav();
    A.equal(await p.hero(),2);A.equal(await p.guest(),guest);
    return p;
  };
  try{
    const a=await session(true,false),m=await session(false,true);
    const read=async()=>{const [d]=await srv.sql('SELECT rev,save,backup FROM zd_players');return d};
    await m.context().setOffline(true);
    await m.pick(3);A.equal(await m.saveCount(),1);
    await a.pick(7);await a.sav();A.equal((await read()).save.hero,7);
    await m.context().setOffline(false);
    await m.waitForSelector('#cloudBtn[data-state=error]');
    await m.hit('#cloudBtn');await m.waitForSelector('#keepHere');await m.shoot('conflict');
    await m.hit('#keepHere');await m.waitForSelector('#forceSync');await m.hit('#netClose');
    A.equal((await read()).save.hero,3);A.equal((await read()).backup.hero,7);
    await a.pick(0);await a.waitForSelector('#cloudBtn[data-state=error]');await a.hit('#cloudBtn');
    await a.hit('#keepThere');await a.waitForSelector('#forceSync');
    await a.hit('#cloudBackup');await a.shoot('backup');
    A(await a.locator('#export-2').count());await a.hit('#getBackup');await a.hit('#restoreBackup');await a.waitForSelector('#forceSync');
    await a.hit('#netClose');A.equal(await a.hero(),7);A.equal((await read()).save.hero,7);
    await m.syncNow();A.equal(await m.hero(),7);
    srv.blocked.add('save');
    await m.pick(5);await m.waitForSelector('#cloudBtn[data-state=error]');
    await m.reload();await m.waitForSelector('#cloudBtn[data-state=error]');A.equal(await m.hero(),5);
    A.equal((await read()).save.hero,7);srv.blocked.delete('save');
    await m.syncNow();A.equal((await read()).save.hero,5);A.equal(await m.saveCount(),0);
    let count=0;
    await m.route('**/api/cloud?op=save',async route=>{
      const res=await route.fetch();
      if(!count++){await route.abort();return}
      await route.fulfill({response:res});
    });
    const before=(await read()).rev;
    await m.pick(6);await m.waitForSelector('#cloudBtn[data-state=error]');await m.syncNow();
    A.equal((await read()).rev,before+1);A.equal((await read()).save.hero,6);
    // Drop the acknowledgement again but let the player change state before
    // retry. This is the same device's committed version, not a second player.
    count=0;
    await m.pick(4);await m.waitForSelector('#cloudBtn[data-state=error]');
    A.equal((await read()).save.hero,4);
    await m.pick(3);await m.syncNow();await m.sav();
    A.equal((await read()).save.hero,3);A.equal((await read()).rev,before+3);
    await m.unroute('**/api/cloud?op=save');
    await m.hit('#cloudBtn');await m.hit('#cloudLogout');
    await m.waitForSelector('#cloudBtn[data-state=guest]');
    A.equal(await m.hero(),1);
    await a.syncNow();A.equal(await a.hero(),3);
    A.deepEqual(errors,[]);
    console.log('PASS real offline conflicts in both directions, backup restore, reload with pending changes, retry after lost ACK, guest isolation.');
  }catch(e){
    process.exitCode=1;
    console.error(String(e.stack).replaceAll(password,'hidden').slice(0,530));
    for(const [i,p] of clients.entries()){
      console.log(i,await p.evaluate(()=>[document.querySelector('#cloudBtn').dataset.state,document.querySelector('#cloudPanel').dataset.view,document.querySelector('#cloudError')?.textContent]));
      if(!await p.locator('#rescueCode,[type=password]').count())await p.shoot('sync-error-'+i);
    }
    console.log(errors.slice(0,3));
  }finally{await b.close();await srv.close()}
})();
