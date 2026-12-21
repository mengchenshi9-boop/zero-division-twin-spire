// The local v7 key always belongs to the guest. Signed-in users keep only
// unsent writes on this device. The server never sees a password on a save.
const netErrors={
  origin:'请从游戏的正式网址重新打开。',offline:'暂时连不上云端，请检查网络后重试。',
  busy:'服务器忙，请稍后重试。',limit:'操作频繁，请稍等片刻再试。',
  login:'账号用 4–24 位英文字母、数字或下划线。',nickname:'昵称用 2–12 个中文、字母、数字或 _ · -。',
  sameNick:'公开昵称请和登录账号区分开。',password:'请使用 15–128 位密码，建议用不重复的长句。',
  wrong:'账号或密码有误，请重新输入。',recovery:'账号或找回码不正确，已使用的码不能重复使用。',
  taken:'这个账号已注册，请登录或换一个。',changed:'当前浏览器已切换账号，请重新登录。',
  unauthorized:'登录已过期，请重新登录。',save:'存档数据不完整，原云档已保留。',
  confirm:'账号或版本不符，请刷新后核对。',conflict:'另一台设备已保存新进度，先选择要保留的版本。',
  large:'存档过大，请先导出备份。',input:'请检查输入内容。',missing:'这条战绩已更新或转为私密，请刷新。'
};
// Send only save operations in a compact envelope. Credentials and recovery
// codes never go through this path. Older browsers can send ordinary JSON.
async function packSave(text,owner){
  if(text.length<3900||typeof CompressionStream!=='function'||document.hidden)return text;
  try{
    const stream=new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    if(bytes.length*1.4>=text.length)return text;
    let data='';
    for(let i=0;i<bytes.length;i+=16384)data+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return JSON.stringify({owner,packed:btoa(data)});
  }catch{return text}
}
async function callCloud(op,body={}){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),op==='save'?36000:27000);
  const error=(code,current)=>Object.assign(new Error(netErrors[code]||netErrors.offline),{code,current});
  try{
    const raw=JSON.stringify(body);
    const text=op==='save'?await packSave(raw,body.owner):raw;
    const r=await fetch('/api/cloud?op='+op,{method:'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Twin-Spire':'8'},body:text,signal:ctrl.signal,keepalive:op==='save'&&text.length<53000&&new Blob([text]).size<60000});
    const data=await r.json();
    if(!r.ok||data.error)throw error(data.error,data.current);
    return data;
  }catch(e){throw e.code&&netErrors[e.code]?e:error('offline')}
  finally{clearTimeout(timer)}
}
const onlineId=()=>crypto.randomUUID();
const copySave=d=>JSON.parse(JSON.stringify(d));
const readLocal=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const storeLocal=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const nFormat=v=>Number(v||0).toLocaleString('zh-CN');
const cloudDate=v=>v?new Date(v).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'尚未保存';
function downloadSave(data,suffix='备份'){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='零域战姬-'+suffix+'-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
const sessionHint='zd.cloud.hint',outbox='zd.cloud.pending.';
const sync=(()=>{
  let user=null,guest=null,changes=null,request=null,pulling=null,conflict=null,stale=false,blocked=false;
  let timer,tries=0,phase='',message='',lastCheck=0,trail=null,runs=[],rankHint='',protect=false,started=false;
  let lastData='',queueId=null,attempts=[];
  const outKey=()=>outbox+user.owner+'.'+queueId;
  function queues(owner){
    const list=[];
    try{
      for(const k of Object.keys(localStorage)){
        if(!k.startsWith(outbox+owner+'.'))continue;
        const entry=readLocal(k);
        if(entry?.data&&entry.owner===owner&&entry.id&&k===outbox+owner+'.'+entry.id)list.push(entry);
      }
    }catch{}
    return list.sort((a,b)=>b.at-a.at);
  }
  function status(){
    if(!user)return {state:'guest',label:'登录',text:'游客 · 仅保存在本机'};
    if(blocked)return {state:'error',label:'重登',text:message||netErrors.unauthorized};
    if(conflict)return {state:'error',label:'选存档',text:'两端进度不同，请选择保留的版本。'};
    if(message)return {state:'error',label:'待同步',text:message};
    if(phase)return {state:'busy',label:'同步中',text:phase};
    if(changes)return {state:'busy',label:'待同步',text:'更改已暂存，正在等待上传'};
    if(stale)return {state:'busy',label:'有更新',text:'另一台设备已保存，回到基地后读取'};
    return {state:'ok',label:'已同步',text:'已同步　'+cloudDate(user.saved)+'　·　版本 '+user.rev};
  }
  function paint(){
    const s=status(),b=el('cloudBtn');
    if(b){
      b.dataset.state=s.state;
      b.title=(user?user.nick+' · ':'')+s.text;
      b.setAttribute('aria-label','账号与云存档 · '+s.label);
      b.innerHTML=netIcon(user?'cloud':'user')+'<b>'+s.label+'</b><i></i>';
    }
    const desc=el('syncNote');
    if(desc){desc.textContent=s.text;desc.dataset.state=s.state}
    const line=el('campSync');if(line)line.textContent=user?s.label:'游客';
    const r=el('rankNote');if(r)r.textContent=rankHint||(!user?'登录后，新攀登可以参加全服排名。':user.sharing?'通过整层后，系统会自动核验战绩。':'仅保存个人进度 · 未公开');
  }
  function cache(){
    if(!changes||!user)return;
    const ok=storeLocal(outKey(),{owner:user.owner,id:queueId,at:Date.now(),rev:user.rev,action:changes,attempts,
      data:db,trail,runs,protect});
    if(!ok&&savable)toast('设备空间不足，请保持页面开启直到同步完成');
    savable=ok;
  }
  function cancel(){clearTimeout(timer);timer=0}
  function schedule(ms=1100){
    cancel();if(!user||blocked||conflict||!changes)return;
    timer=setTimeout(push,ms);
  }
  function record(){
    if(!user)return false;
    const s=JSON.stringify(db);
    if(lastData===s&&!protect&&(!runs.length||changes))return true;
    lastData=s;
    if(!changes)queueId=onlineId();
    changes=onlineId();cache();paint();schedule(sim?.tower&&sim?.state!=='camp'?230:900);
    return true;
  }
  function failed(e){
    phase='';message=e.message||netErrors.offline;
    if(e.code==='unauthorized'||e.code==='changed')blocked=true;
    if(e.code==='conflict'&&e.current){
      conflict=e.current;protect=true;cache();toast('另一台设备有新存档，回基地后选择进度');
    }
    paint();
    if(!blocked&&!conflict&&changes&&tries<6)schedule(Math.min(90000,3000*2**tries++));
  }
  // Multiple saves can leave the device before the first response reaches
  // it. Keep identifiers for this revision only. A later 409 for an earlier
  // accepted write is an acknowledgement, never a reason to replace game data.
  function currentAttempt(r,rev,items){
    return r?.rev===rev+1&&r.action&&items.find(x=>x.action===r.action);
  }
  function acknowledge(done,marker){
    Object.assign(user,{rev:done.rev,saved:done.saved,backupAt:done.backupAt});
    if(done.rankState==='verified')rankHint=done.best?'已核验 · 刷新搭档纪录':'已核验 · 取最佳成绩上榜';
    else if(done.rankState==='unverified')rankHint='本层未通过复算，存档已保留。下次从第一层重新冲榜。';
    else if(done.rankState==='private')rankHint='未公开 · 成绩只留在个人存档';
    if(marker.count&&runs[0]?.id===marker.id&&runs[0]?.level===marker.level)runs.splice(0,marker.count);
    if(marker.backup&&changes===marker.action)protect=false;
    attempts=[];tries=0;phase=message='';
  }
  async function push(){
    cancel();if(request)return request;
    if(!user||!changes||blocked||conflict)return !changes;
    if(pulling)await pulling;
    if(!user||!changes||request||blocked||conflict)return request||!changes;
    const action=changes,sentBackup=protect,count=runs.length,snapshot=copySave(db),sentTrail=trail?copySave(trail):null;
    const body={owner:user.owner,rev:user.rev,action,data:snapshot,trail:sentTrail,runs:runs.slice(),backup:protect};
    // An unusually long offline backlog must not prevent progress from syncing.
    if(count>31||JSON.stringify(body.runs).length>720000){body.runs=[];body.unranked=true}
    let marker={action,count,id:runs[0]?.id,level:runs[0]?.level,backup:sentBackup};
    if(attempts.at(-1)?.action!==action)attempts=[...attempts.slice(-63),marker];
    cache();
    message='';phase='正在写入云存档…';paint();
    request=(async()=>{
      let done;
      try{done=await callCloud('save',body)}
      catch(e){
        const accepted=currentAttempt(e.current,body.rev,attempts);
        if(accepted){done=e.current;marker=accepted}
        else{failed(e);return false}
      }
      if(user?.owner!==body.owner)return false;
      acknowledge(done,marker);
      if(changes===marker.action){changes=null;storeLocal(outKey(),null);queueId=null}
      else{cache();schedule(350)}
      paint();return true;
    })().finally(()=>{request=null});
    return request;
  }
  function install(data){
    const n=C.normalize(data);
    db=n;corrupt=false;lastData=JSON.stringify(db);gearState.id=0;gearState.filter=-2;
    planTeam=null;towerDaily=false;towerLevel=0;towerSeed='';skyTicket={};
    pathState.id=-1;pathState.tab=0;pathState.sides.fill(0);
    syncMenu();select(db.hero,false);syncSound();paint();
  }
  function apply(r){
    const {data,trail:t,code,...profile}=r;
    user=profile;trail=t||null;conflict=null;stale=blocked=false;
    message=phase='';protect=false;attempts=[];lastCheck=Date.now();tries=0;
    install(data);
  }
  function restoreQueue(q,r){
    if(!q)return;
    if(q.action===r.action){storeLocal(outbox+user.owner+'.'+q.id,null);return}
    try{
      const saved=C.normalize(q.data);
      changes=q.action;queueId=q.id;trail=q.trail||null;runs=q.runs||[];protect=!!q.protect;
      attempts=Array.isArray(q.attempts)?q.attempts.slice(-64):q.previousWrite?[{...q.previousWrite,id:runs[0]?.id,level:runs[0]?.level}]:[];
      const accepted=currentAttempt(r,q.rev,attempts);
      if(accepted)acknowledge(r,accepted);
      else if(q.rev!==r.rev)conflict=r;
      install(saved);cache();schedule(240);paint();
    }catch{message='未同步副本无法读取，请先导出检查。';paint()}
  }
  function signed(r){
    cancel();
    if(!user)guest={data:db,corrupt,savable};
    if(user&&changes)cache();
    changes=null;queueId=null;runs=[];rankHint='';
    apply(r);
    storeLocal(sessionHint,r.owner);
    const list=queues(r.owner);
    restoreQueue(list[0],r);
    started=true;paint();
  }
  function guestMode(){
    cancel();changes=null;user=null;trail=null;runs=[];queueId=null;rankHint='';
    phase=message='';conflict=null;blocked=protect=stale=false;
    storeLocal(sessionHint,null);
    if(guest){
      const base=readLocal(key);
      try{install(base||guest.data)}catch{install(guest.data)}
      corrupt=guest.corrupt;savable=guest.savable;guest=null;
    }
    paint();
  }
  const busyUI=()=>!!sim||!!modal||!!$('dialog[open]:not(#cloudPanel)');
  async function pull(manual=false){
    if(!user||blocked||conflict)return false;
    if(request)return request;
    if(changes)return push();
    if(pulling)return pulling;
    if(!manual&&(busyUI()||el('cloudPanel').open||Date.now()-lastCheck<3500))return true;
    const {owner,rev}=user;
    message='';phase='正在核对云端…';paint();
    pulling=(async()=>{
      try{
        const r=await callCloud('sync',{owner,rev});
        if(!user||user.owner!==owner)return false;
        if(!r.owner||r.changed){failed({code:r.changed?'changed':'unauthorized',message:r.changed?netErrors.changed:netErrors.unauthorized});return false}
        lastCheck=Date.now();phase='';
        if(r.same){
          Object.assign(user,{nick:r.nick,sharing:r.sharing,backupAt:r.backupAt});
          stale=false;paint();return true;
        }
        if(changes){failed({code:'conflict',current:r});return false}
        if(busyUI()||(!manual&&el('cloudPanel').open)){stale=true;lastCheck=0;paint();return false}
        apply(r);toast('已读取另一台设备的进度');return true;
      }catch(e){failed(e);return false}
    })().finally(()=>{pulling=null});
    return pulling;
  }
  async function flush(){
    if(pulling)await pulling;
    if(blocked||conflict)return false;
    if(!changes&&!request)return pull(true);
    while(changes&&user&&!blocked&&!conflict)if(!await push())break;
    return !changes&&!blocked&&!conflict;
  }
  async function resolve(useLocal){
    if(!conflict)return;
    const remote=conflict;
    if(useLocal){
      user.rev=remote.rev;user.saved=remote.saved;user.sharing=remote.sharing;user.nick=remote.nick;
      conflict=null;protect=true;changes=onlineId();attempts=[];cache();
      return flush();
    }
    const next=C.normalize(remote.data);
    if(!storeLocal('zd.cloud.spare.'+user.owner,{data:db,at:Date.now()})){
      downloadSave(db,'冲突前的本机进度');
    }
    storeLocal(outKey(),null);changes=null;queueId=null;runs=[];rankHint='';
    apply({...remote,data:next});return true;
  }
  async function start(){
    const hint=readLocal(sessionHint);
    if(typeof hint!=='string'||!hint){started=true;paint();return}
    const cover=el('signInWait');
    cover.hidden=false;menu.inert=true;
    const goGuest=()=>{started=true;menu.inert=false;cover.hidden=true;paint()};
    el('stayGuest').onclick=goGuest;
    try{
      const r=await callCloud('sync',{owner:hint});
      if(started)return;
      if(r.owner)signed(r);
      else{storeLocal(sessionHint,null);toast('已回到游客进度 · 登录后继续云存档')}
    }catch{if(!started)toast('网络未连接，暂用独立游客存档')}
    finally{goGuest()}
  }
  function avoidLoss(){
    if(changes){cache();push()}
  }
  window.addEventListener('pagehide',avoidLoss);
  window.addEventListener('online',()=>{tries=0;if(changes)push();else pull()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)avoidLoss();else pull()});
  window.addEventListener('focus',()=>pull());
  window.addEventListener('storage',e=>{
    if(e.key!==sessionHint||!user)return;
    if(readLocal(sessionHint)!==user.owner){blocked=true;message=netErrors.changed;paint()}
  });
  // Leaving the tab open in the background must not keep a sleeping database awake.
  let recent=Date.now();
  function interaction(){
    const now=Date.now();
    if(now-recent>300000)pull();
    recent=now;
  }
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,interaction,{passive:true});
  setInterval(()=>{if(Date.now()-recent<300000&&!document.hidden&&!busyUI()&&user&&!changes&&!blocked&&!conflict&&!el('cloudPanel').open)pull()},60000);
  return {
    start,record,signed,guestMode,pull,push,flush,status,paint,resolve,
    get ready(){return started},get user(){return user},get blocked(){return blocked},
    get dirty(){return !!changes},get conflict(){return conflict},
    get trail(){return trail},set trail(v){trail=v},
    get guest(){return guest?.data},get stale(){return stale},
    get extras(){return user?queues(user.owner).filter(item=>item.id!==queueId):[]},
    get spare(){return user&&readLocal('zd.cloud.spare.'+user.owner)},
    get rankHint(){return rankHint},set rankHint(v){rankHint=v;paint()},
    offer(v){
      if(runs.length&&runs.at(-1).id!==v.id)runs=[];
      runs.push(v);rankHint='正在复算战斗…';
    },
    replace(data){protect=true;trail=null;runs=[];if(data)install(data);lastData='';if(data)record()},
    configure(r){Object.assign(user,r);if(!user.sharing){runs=[];rankHint=''}paint()},
    home(){if(changes)push();else if(stale||Date.now()-lastCheck>45000)pull();paint()}
  };
})();
