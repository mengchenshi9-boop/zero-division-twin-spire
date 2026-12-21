const netPaths={
  user:'<circle cx="12" cy="7.5" r="3.75"/><path d="M4 21v-1.4c0-3.9 3.2-6 8-6s8 2.1 8 6V21"/>',
  cloud:'<path d="M7 18.5H6A4.5 4.5 0 0 1 5 9.6a7 7 0 0 1 13.6.1A4.5 4.5 0 0 1 18 18.5h-1M8.8 16l3.2 3.2L17 14"/>',
  rotate:'<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 11v2M6 3h10l-2-2M18 21H8l2 2"/>',
  world:'<path d="M3 20v-9h5v9zm6.5 0V5h5v15zM16 20v-6h5v6z"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 15H3V3h12v2"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
  view:'<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  refresh:'<path d="M20 10a8 8 0 1 0-2 7M20 4v6h-6"/>',
  play:'<path d="m7 4 13 8-13 8z"/>',target:'<circle cx="12" cy="12" r="8"/><path d="M2 12h5m10 0h5M12 2v5m0 10v5"/>'
};
function netIcon(k){return '<svg class="netIcon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+netPaths[k]+'</svg>'}
const escapeNet=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const cloudPanel=newDialog('cloudPanel','账号与云存档');
let panelBusy=false,secretVisible=false,panelView='',panelBack=null;
const uiBtn=(id,label,cls='',glyph='')=>'<button type="button" id="'+id+'" class="netBtn '+cls+'">'+(glyph?netIcon(glyph):'')+label+'</button>';
function panelMessage(str='',error=true){
  const node=el('cloudError');
  if(node){node.textContent=str;node.dataset.ok=String(!error);node.hidden=!str;if(str)node.scrollIntoView({block:'nearest'})}
}
function panel(title,sub,html,view='account',back=null){
  panelView=view;panelBack=back;secretVisible=view==='code';
  const typing=['auth','recover','security','profile','erase','code'].includes(view);
  playScreen.typing(typing);
  cloudPanel.dataset.view=view;
  cloudPanel.setAttribute('aria-label',title);
  cloudPanel.innerHTML='<div class="netHead">'+(back?'<button type="button" class="netRound" id="netBack" aria-label="返回">'+netIcon('back')+'</button>':'')+
    '<div><small>'+sub+'</small><h2>'+title+'</h2></div>'+
    (secretVisible?'':'<button type="button" class="netRound" id="netClose" aria-label="关闭">'+netIcon('close')+'</button>')+'</div>'+
    '<div class="netPage">'+html+'<p id="cloudError" role="status" hidden></p></div>';
  click('netBack',()=>{if(!panelBusy)back()});click('netClose',()=>{if(!panelBusy)cloudPanel.close()});
  if(!cloudPanel.open)cloudPanel.showModal();
  cloudPanel.scrollTop=0;
  for(const btn of cloudPanel.querySelectorAll('[data-reveal]')){
    btn.onclick=()=>{
      const input=el(btn.dataset.reveal);
      input.type=input.type==='password'?'text':'password';
      btn.setAttribute('aria-pressed',String(input.type==='text'));
      btn.setAttribute('aria-label',input.type==='text'?'隐藏密码':'显示密码');
    };
  }
}
cloudPanel.addEventListener('cancel',e=>{
  if(panelBusy||secretVisible||panelBack)e.preventDefault();
  if(!panelBusy&&!secretVisible&&panelBack)panelBack();
});
cloudPanel.addEventListener('click',e=>{if(panelBusy||(secretVisible&&e.target===cloudPanel))e.stopImmediatePropagation()},true);
cloudPanel.addEventListener('close',()=>{
  if(cloudPanel.open)return;
  cloudPanel.replaceChildren();panelView='';secretVisible=false;
  playScreen.typing(false);sync.home();
});
async function panelTask(fn){
  if(panelBusy)return;
  panelBusy=true;panelMessage();
  const nav=cloudPanel.querySelectorAll('#netBack,#netClose');
  for(const b of nav)b.disabled=true;
  const submit=cloudPanel.querySelector('[type="submit"]');
  if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
  cloudPanel.setAttribute('aria-busy','true');
  try{await fn()}catch(e){panelMessage(e.message||netErrors.offline)}
  finally{panelBusy=false;cloudPanel.removeAttribute('aria-busy');for(const b of nav)b.disabled=false;if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}}
}
function onForm(fn){
  const form=el('cloudForm');
  form.onsubmit=e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(form));panelTask(()=>fn(fields))};
}
function inputField(name,label,placeholder,ac='off',value=''){
  const pass=name==='password'||name==='next',nick=name==='nick',id='cloud-'+name;
  return '<label class="netField">'+label+'<span><input id="'+id+'" name="'+name+'" type="'+(pass?'password':'text')+
    '" required autocapitalize="none" spellcheck="false" autocomplete="'+ac+'" maxlength="'+(pass?128:nick?12:name==='code'?52:24)+
    '" minlength="'+(pass?15:nick?2:name==='code'?32:4)+'" placeholder="'+placeholder+'" value="'+escapeNet(value)+'">'+
    (pass?'<button type="button" data-reveal="'+id+'" aria-label="显示密码" aria-pressed="false">'+netIcon('view')+'</button>':'')+'</span></label>';
}
const shareField=v=>'<label class="netCheck"><input type="checkbox" id="cloud-share" name="sharing" '+(v?'checked':'')+'><span>参加天塔全服榜（可选）<small>公开昵称、成绩、搭档配装和上榜层的游戏操作回放。随时可隐藏。</small></span></label>';
const netSubmit=label=>'<button class="netBtn gold" type="submit" id="cloudSubmit">'+label+icon('go')+'</button>';
function numbers(d,title,at){
  const t=d?.sky?.camp,h=d?.hero??4;
  return '<article class="netNumbers"><div><strong>'+escapeNet(title)+'</strong><small>'+escapeNet(at||'')+'</small></div>'+
    '<p>'+heroes[h].model+'　·　'+nFormat(d.runs)+' 场　·　'+nFormat(d.coins)+' 晶核　·　'+C.totalStars(d)+' 颗星</p>'+
    '<span>天塔最高 '+Math.max(...d.sky.best)+' 层'+(t?'　/　营地 '+floorLabel(t)+' · '+teamLabel(t.report.band.team):'　/　无暂存营地')+'</span></article>';
}
function authPage(tab='login',name=''){
  const reg=tab==='register',recover=tab==='recover',current=sync.user;
  const reset=!!current;
  const picker=reset||recover?'':'<div class="netTabs">'+['login','register'].map((op,i)=>
    '<button type="button" id="tab-'+op+'" aria-pressed="'+(tab===op)+'">'+(i?'注册新账号':'登录')+'</button>').join('')+'</div>';
  const myName=current?.login||name;
  const intro=reg?'用游戏账号跨设备续玩。注册后请保存一次性找回码。':recover?
    '输入上次保留的找回码。重设成功后，其他设备将退出，旧码失效。':'在手机和电脑登录同一个账号即可接着玩。游客进度独立保留。';
  const cover='<div class="netPoster"><div>'+towerGlyph()+'<small>TWIN SPIRE　 /　 08</small><h3>双星同航</h3><p>同一座天塔<br>换个屏幕，继续攀登</p></div></div>';
  panel(recover?'找回账号':reset?'重新登录':'账号与云存档','ZERO DIVISION　/　CLOUD SAVE',
    '<div class="netAuth">'+cover+'<form id="cloudForm" data-mode="'+tab+'">'+picker+'<p class="netSub">'+intro+'</p>'+
    inputField('login','游戏账号','4–24 位字母、数字或下划线','username',myName)+
    (reg?inputField('nick','公开昵称','2–12 个字，与账号不同','nickname'):recover?inputField('code','一次性找回码','输入注册或改密时保存的码'):'')+
    inputField('password',recover?'新密码':'密码','15–128 位，建议使用长句',reg||recover?'new-password':'current-password')+
    (reg?'<label class="netCheck"><input id="cloud-carry" type="checkbox" name="carry" '+(corrupt?'disabled':'checked')+'><span>带入本机游客进度<small>'+nFormat(db.runs)+' 场 · '+nFormat(db.coins)+' 晶核'+(db.sky.camp?' · 营地 '+floorLabel(db.sky.camp):'')+'</small></span></label>'+shareField(false):'')+
    '<div class="netFoot">'+(!reg&&!recover?uiBtn('recoverBtn','忘记密码','text'):'')+netSubmit(recover?'重设并登录':reg?'创建账号':'登录并同步')+'</div>'+
    '<details class="privacy"><summary>数据与隐私</summary><p>登录只用游戏账号。密码经加盐计算后存储。云档、找回码校验值和战绩保存在美国东部的 Neon 数据库，请勿使用真实姓名或其他网站密码。关闭参榜可隐藏记录，注销账号会删除云端数据。手机与电脑须使用同一个游戏网址。</p></details></form></div>',
    recover?'recover':'auth',recover?()=>authPage('login',myName):reset?accountPage:null);
  if(reset)el('cloud-login').readOnly=true;
  click('tab-login',()=>authPage('login',el('cloud-login').value));
  click('tab-register',()=>authPage('register',el('cloud-login').value));
  click('recoverBtn',()=>authPage('recover',el('cloud-login').value));
  onForm(async f=>{
    const payload={login:f.login,password:f.password};
    if(reg)Object.assign(payload,{nick:f.nick,sharing:!!f.sharing,data:f.carry?db:C.fresh()});
    if(recover)payload.code=f.code;
    const r=await callCloud(tab,payload);
    sync.signed(r);
    if(r.code)codePage(r.code);
    else if(sync.conflict)conflictPage();
    else{accountPage();panelMessage('已登录 · 游客存档仍保留在原设备。',false)}
  });
}
function codePage(code){
  panel('保管好找回码','ACCOUNT　/　RECOVERY','<p class="netSub">账号 <strong>'+escapeNet(sync.user.login)+'</strong> 已登录。无邮箱验证，忘记密码时需要这份找回码。仅显示一次，请保存在安全位置，不要发给其他人。</p>'+
    '<code id="rescueCode">'+escapeNet(code)+'</code><div class="netFoot">'+uiBtn('copyCode','复制找回码','','copy')+uiBtn('keepCode','我已保存','gold')+'</div>','code');
  click('copyCode',async()=>{try{await navigator.clipboard.writeText(code);panelMessage('已复制，请妥善保管。',false)}catch{panelMessage('请长按上方找回码并复制。')}});
  click('keepCode',()=>sync.conflict?conflictPage():accountPage());
}
function accountPage(){
  const u=sync.user;
  if(!u){authPage();return}
  if(sync.conflict){conflictPage();return}
  const s=sync.status();
  panel('账号与云存档','ZERO DIVISION　/　CLOUD SAVE',
    '<div class="netIdentity">'+portrait(db.hero)+'<div><h3>'+escapeNet(u.nick)+'</h3><small>账号　'+escapeNet(u.login)+'　·　'+(u.sharing?'已公开参榜':'战绩私密')+'</small></div>'+
    uiBtn('editNick','编辑资料')+'</div>'+
    numbers(db,'当前进度','双星天塔')+'<div class="netStatus"><span id="syncNote" data-state="'+s.state+'" role="status">'+escapeNet(s.text)+'</span>'+
    (sync.blocked?uiBtn('reauth','重新登录','gold'):uiBtn('forceSync','立即同步','gold','refresh'))+'</div>'+
    '<div class="netLinks">'+uiBtn('cloudBackup','存档与备份','','cloud')+uiBtn('cloudSecurity','账号安全','','user')+uiBtn('cloudLogout',sync.blocked?'返回游客':'退出登录','text')+'</div>'+
    '<p class="netSub">换设备前请确认已同步。天塔在营地存档，战斗中断从本层开头继续。其他模式结算后保存。</p>','account');
  click('forceSync',()=>panelTask(async()=>{
    const ok=await sync.flush();accountPage();if(ok)panelMessage('两端使用同一份云档。',false);
  }));
  click('editNick',profilePage);click('reauth',()=>authPage());
  click('cloudBackup',backupPage);click('cloudSecurity',securityPage);
  click('cloudLogout',()=>panelTask(async()=>{
    if(sync.blocked){
      if(sync.dirty)downloadSave(db,'待同步进度');
    }else{
      if(!await sync.flush()){accountPage();return}
      await callCloud('logout',{owner:u.owner});
    }
    sync.guestMode();cloudPanel.close();toast('已切回独立的游客存档');
  }));
}
function conflictPage(){
  const r=sync.conflict;
  if(!r)return accountPage();
  panel('选择要继续的进度','CLOUD SAVE　/　两端都有更新',
    '<p class="netSub">自动上传已暂停。两份进度不会合并，未选的版本会保留一份备份。可以先下载两份再选择。</p>'+
    numbers(db,'本机 · 尚未同步','基于版本 '+sync.user.rev)+
    '<div class="netFoot">'+uiBtn('downloadHere','下载本机版','text')+uiBtn('keepHere','用本机版更新云端')+'</div>'+
    numbers(r.data,'云端 · 版本 '+r.rev,cloudDate(r.saved))+
    '<div class="netFoot">'+uiBtn('downloadThere','下载云端版','text')+uiBtn('keepThere','在这里继续云端版','gold')+'</div>','conflict');
  click('downloadHere',()=>downloadSave(db,'本机'));click('downloadThere',()=>downloadSave(r.data,'云端'));
  const choose=local=>panelTask(async()=>{
    const ok=await sync.resolve(local);accountPage();
    if(ok)panelMessage('已采用'+(local?'本机':'云端')+'进度，另一份可在「存档与备份」中下载。',false);
  });
  click('keepHere',()=>choose(true));click('keepThere',()=>choose(false));
}
function backupPage(){
  const u=sync.user,spare=sync.spare,other=sync.extras;
  const cards=[['当前账号',db],['本机游客',sync.guest],...(spare?[['冲突前本机副本',spare.data]]:[])];
  panel('存档与备份','ACCOUNT　/　BACKUPS',
    '<p class="netSub">导出为存档文件，可在「作战记录 → 导入存档」中恢复。云端保留一份近期备份，导入或手动替换时会优先备份原进度。</p>'+
    cards.map(([title,d],i)=>'<div class="backupRow"><span>'+title+'<small>'+nFormat(d.runs)+' 场 · '+nFormat(d.coins)+' 晶核</small></span>'+uiBtn('export-'+i,'导出')+'</div>').join('')+
    (u.backupAt?'<div class="backupRow"><span>云端备份<small>'+cloudDate(u.backupAt)+'</small></span>'+uiBtn('getBackup','查看')+'</div>':'')+
    other.map((q,i)=>'<div class="backupRow"><span>其他页面待上传<small>'+cloudDate(q.at)+'</small></span>'+uiBtn('other-'+i,'导出')+'</div>').join(''),
    'backup',accountPage);
  cards.forEach(([title,d],i)=>click('export-'+i,()=>downloadSave(d,title)));
  other.forEach((v,i)=>click('other-'+i,()=>downloadSave(v.data,'其他设备副本')));
  click('getBackup',()=>panelTask(async()=>{
    const r=await callCloud('backup',{owner:u.owner});
    panel('恢复云端备份','CLOUD SAVE　/　RESTORE',numbers(db,'现在的进度',cloudDate(u.saved))+numbers(r.data,'云端备份',cloudDate(r.saved))+
      '<p class="netSub">恢复会替换当前账号进度。现在的版本会变成新备份，公开排名不会被回滚。</p><div class="netFoot">'+uiBtn('downloadBackup','下载备份')+uiBtn('restoreBackup','确认恢复','gold')+'</div>','restore',backupPage);
    click('downloadBackup',()=>downloadSave(r.data,'云端备份'));
    click('restoreBackup',()=>panelTask(async()=>{
      const old=u.rev;
      if(!await sync.flush()||sync.user.rev!==old){accountPage();panelMessage('进度有更新，请重新核对备份。');return}
      sync.replace(r.data);const ok=await sync.flush();accountPage();if(ok)panelMessage('已恢复，替换之前的进度保留在云端备份中。',false);
    }));
  }));
}
function profilePage(){
  const u=sync.user;
  panel('公开资料','ACCOUNT　/　PROFILE','<form id="cloudForm">'+inputField('nick','公开昵称','2–12 个字','nickname',u.nick)+shareField(u.sharing)+
    '<p class="netSub">关闭参榜会隐藏已上榜的纪录和回放，重新开启后恢复展示。新参榜的挑战请从第一层开始。</p><div class="netFoot">'+netSubmit('保存资料')+'</div></form>','profile',accountPage);
  onForm(async f=>{sync.configure(await callCloud('profile',{owner:u.owner,nick:f.nick,sharing:!!f.sharing}));accountPage();panelMessage('资料已保存。',false)});
}
function securityPage(){
  const u=sync.user;
  panel('账号安全','ACCOUNT　/　SECURITY','<form id="cloudForm">'+
    inputField('password','当前密码','输入当前密码','current-password')+inputField('next','新密码','15–128 位','new-password')+
    '<p class="netSub">修改密码后，其余设备会退出登录，系统也会提供一份新的找回码。</p><div class="netFoot">'+uiBtn('eraseLink','注销账号','text danger')+netSubmit('修改密码')+'</div></form>','security',accountPage);
  onForm(async f=>{
    const {code}=await callCloud('password',{...f,owner:u.owner});codePage(code);
  });
  click('eraseLink',()=>{
    panel('永久注销账号','ACCOUNT　/　DELETE','<p class="netSub">将永久删除此账号、游戏云存档、备份和所有公开战绩。无法撤销。建议先导出备份，本机游客进度不受影响。</p><form id="cloudForm">'+
      inputField('login','输入完整账号确认','输入游戏账号','username')+inputField('password','当前密码','输入密码','current-password')+
      '<div class="netFoot">'+uiBtn('eraseExport','先导出备份')+'<button id="eraseConfirm" type="submit" class="netBtn danger">确认永久注销</button></div></form>','erase',securityPage);
    click('eraseExport',()=>downloadSave(db));
    onForm(async f=>{
      if(sync.dirty&&!await sync.flush()){accountPage();return}
      await callCloud('erase',{owner:u.owner,rev:sync.user.rev,confirm:f.login.trim().toLowerCase(),password:f.password});
      for(const q of sync.extras)storeLocal(outbox+u.owner+'.'+q.id,null);
      storeLocal('zd.cloud.spare.'+u.owner,null);
      sync.guestMode();cloudPanel.close();toast('账号已注销，已回到本机游客进度');
    });
  });
}
