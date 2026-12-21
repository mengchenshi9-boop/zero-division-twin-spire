'use strict';
// Capture actual HTML frames. Gameplay uses inputs from the offline QA pilot.
// 'node tests/preview.cjs proof' only renders sample frames for each cut.
const {fs,launch,pageFor}=require('./browser.cjs'),C=require('../src/campaign.js');
const {seek,frame}=require('./showcase.cjs');
const {spawn,execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
process.chdir(__dirname);
fs.mkdirSync('inspect',{recursive:true});
const fps=24,proof=process.argv.includes('proof');
const executable=process.env.FFMPEG||'ffmpeg';
const ff=(args,opts)=>execFileSync(executable,['-v','error','-y',...args],{windowsHide:true,...opts});
const timeline=[],events=[];
let enc,success;
const chunks=[];
const page=async b=>{
  const p=await pageFor(b,1280,720),remote=await p.context().newCDPSession(p);
  p.image=async()=>Buffer.from((await remote.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})).data,'base64');
  return p;
};
function record(){
  if(proof)return;
  enc=spawn(executable,['-y','-v','error','-r',String(fps),'-f','image2pipe','-c:v','mjpeg','-i','-','-vcodec','libx264','-threads','4','-preset','fast','-crf','18','-pix_fmt','yuv420p','-bf','0','-an','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{windowsHide:true});
  enc.stdout.on('data',x=>chunks.push(x));
  enc.stdin.on('error',e=>console.error('Pipe',e.message));
  enc.stderr.on('data',x=>console.error(x.toString()));
  success=new Promise((r,j)=>enc.on('close',n=>n?j(Error('encoder '+n)):r()));
}
async function push(buf,scene){
  timeline.push(scene);
  if(!proof&&!enc.stdin.write(buf))await new Promise(r=>enc.stdin.once('drain',r));
}
async function hold(p,key,n,sfx,zone=0){
  await p.mouse.move(4,4);
  await p.waitForTimeout(460);const buf=await p.image();
  fs.writeFileSync('inspect/cut-'+key+'.jpg',buf);
  for(let j=0;j<n;j++)await push(buf,[zone,0,!j?sfx:'']);
}
const {setup}=require('./replay.cjs');
async function close(p){assert.deepEqual(p.errors,[]);await p.context().close()}
async function clip(p,key,at,n,warm=true){
  await p.mouse.move(4,4);
  if(warm)await seek(p,at);
  let s;
  const samples=[1,Math.floor(n*.34),Math.floor(n*.63),n-1,...(key==='singularity'||key==='hunter'?[21,102]:[])];
  for(let j=0;j<n;j++){
    const sample=samples.includes(j);
    if(proof&&!sample&&j%5!==0)continue;
    s=await frame(p,at+j/fps,timeline.length);
    assert.equal(s.state,'play',JSON.stringify({key,j,s}));
    if(proof&&!sample)continue;
    const buf=await p.image();
    if(sample)fs.writeFileSync('inspect/cut-'+key+'-'+samples.indexOf(j)+'.jpg',buf);
    await push(buf,[s.stage,at>300?300:s.t*300/C.ZONES[s.stage].seconds,!j?'start':'']);
  }
  const log=await p.evaluate(()=>sounds.splice(0));
  for(const e of log)events.push(e);
  console.log(key,'t',s.t.toFixed(2),'kills',s.kills,'ult',log.filter(e=>e[1]==='ult').length,'events',log.length,'frames',timeline.length);
  return s;
}
const {spirePilot}=require('./sky-browser.cjs');
async function opening(b){
  const p=await page(b),d=C.fresh();
  d.mute=true;
  await p.load(d);await spirePilot(p,true);
  const hit=sel=>p.click(sel),back=async()=>{await hit('#labBack');await p.evaluate(()=>resetDriver())};
  // 0-6. All three demos use the ordinary one-click rehearsal sequence.
  await hit('#towerBtn');await hold(p,'spire',63,'select',1);await hit('#close');
  await hit('#teamBtn');await hit('[data-band-tab="5"]');await hit('[data-sky-tab="2"]');await hold(p,'gallery',65,'card',1);
  await hit('[data-ode="22"]');await hit('[data-vow="2"]');await hold(p,'oath',68,'select',1);
  await hit('#testOde');await clip(p,'paper',.024,145,false);
  assert.equal(await p.evaluate(()=>game.band.forge.odes),1);await back();
  await hit('[data-sky-tab="1"]');await hit('#openAtlas');await hit('[data-blueprint="60"]');
  await hold(p,'matrix',57,'card',2);await hit('#atlasTry');await clip(p,'core',.34,118,false);await back();
  await hit('[data-part="0"]');await hit('[data-part="11"]');await hit('#bindMerge');
  await hold(p,'merge',48,'buy',1);await hit('#forgeSave');
  // 7-11. Fresh account, regular loan rules, first floor on the danger road.
  await hit('#towerBtn');await hit('#towerShelf');await hold(p,'treasure',63,'card',1);await hit('#shelfClose');
  await hit('#towerGroup');await hit('#flipTeam');await hit('#pairStart');
  await p.fill('#towerCode','468');await hit('#towerGo');await hit('#spireRoll');
  await hold(p,'firstDraw',65,'card',1);await hit('[data-spire-pick="0"]');await hit('[data-risk="1"]');
  await hit('#changeVow');await hit('#campAuto');await hold(p,'risk',61,'select',1);
  await hit('#tunePair');await p.selectOption('[data-adjust="0"]','4');await hit('[data-tune-end="4"]');
  await hold(p,'adjust',47,'card',1);await hit('#applyTune');
  await hit('#campEnter');await clip(p,'duet',300.03,82,false);await p.tick(360);
  // 12 onward. The camp must be cleared normally. Never edit the run between captures.
  for(let i=2;i<=31;i++){
    let snap=(await p.db()).sky.camp;
    assert.equal(snap.won,i-1);
    while(snap.pick){
      if(i===6&&snap.pick===2)await hold(p,'relic',65,'card',2);
      if(i===11&&snap.pick===1)await hold(p,'boons',56,'card',2);
      await hit('[data-spire-pick="'+(i%3)+'"]');
      snap=(await p.db()).sky.camp;
    }
    if(i===2)await hit('[data-risk="0"]');
    if(i===31)await hold(p,'throneGate',66,'card',6);
    if(i===20){await hit('#inspectPack');await hold(p,'families',54,'card',4);await hit('#shelfClose')}
    await hit('#campEnter');
    const start=300+snap.frames/60;
    if(i===2)await clip(p,'relay',start+.028,119,false);
    if(i===5)await clip(p,'guardian',start+.036,137,false);
    if(i===10)await clip(p,'spireMoon',start+2.13,106);
    if(i===20)await clip(p,'twinKings',start+.032,152,false);
    if(i===30)await clip(p,'highest',start+1.02,144);
    if(i===31){
      await clip(p,'throne',start+.03,149,false);
      for(let t=6.29;t<90;t+=.16){
        const v=await p.tick(start+t);
        assert.equal(v.state,'play');
        if(await p.evaluate(()=>game.tower.count===2)){
          await clip(p,'throne2',start+t+.04,117,false);break;
        }
      }
    }
    const out=await p.tick(start+165);
    if(i<31)assert.equal(out.state,'camp');
    if(i===31)assert.equal(out.state,'win');
  }
  assert.equal((await p.db()).sky.secret[22],1);
  await hold(p,'clear',72,'win',6);
  await hit('#pairTree');await hit('#armOde');await hit('[data-vow="2"]');await hold(p,'oathMax',58,'card',1);
  await p.evaluate(()=>resetDriver());
  await hit('[data-sky-tab="1"]');await hit('#openAtlas');await hit('[data-blueprint="3"]');await hit('#atlasTry');
  await clip(p,'crown',2.81,84,true);assert.equal(await p.evaluate(()=>game.band.forge.echoes),1);
  await hit('#labCompare');await hit('#compareType');await hit('[data-dummy="1"]');await hold(p,'fiveCompare',72,'card',0);
  await hit('#exitCompare');await back();await hit('[data-sky-tab="0"]');
  for(const [id,key] of [[12,'symphony'],[23,'luna'],[27,'strings']]){
    await p.selectOption('#skyPair',String(id));await hit('[data-vow="'+(id===12?2:1)+'"]');
    await hold(p,key+'Intro',47,'select',0);await hit('#testOde');await p.evaluate(()=>resetDriver());
    await clip(p,key,.28,135,false);await back();
  }
  await hit('#close');await hit('#towerBtn');await hit('#towerBoard');await hold(p,'rank',55,'card',1);await hit('#shelfClose');await hold(p,'last',66,'win',1);
  await close(p);
}
async function audio(b){
  const p=await b.newPage({offline:true});await p.evaluate(list=>window.Pledge={list},require('../src/pledge.js').list);await p.addScriptTag({path:'../src/audio.js'});
  const pcm=await p.evaluate(async({timeline,events,fps})=>{
    const sr=24000,off=new OfflineAudioContext(2,timeline.length*sr/fps,sr);
    let t=0;
    window.AudioContext=class{constructor(){return new Proxy(off,{get(c,n){
      if(n==='currentTime')return t;if(n==='state')return 'running';
      const v=c[n];return typeof v==='function'?v.bind(c):v;
    }})}};
    const s=new Sound();s.unlock();s.mode('play');
    let k=0;
    for(let i=0;i<timeline.length;i++){
      const [z,progress,sfx]=timeline[i];t=i/fps;
      if(sfx==='win')s.mode('win');else if(sfx)s.sfx(sfx);
      s.update(t,z,progress);
      while(k<events.length&&events[k][0]===i){
        const [,type,id,big,crit,elite,wave,hero,hop,r,index,level,partner,perfect,form,end,key]=events[k++];
        s.event({type,id,big,crit,elite,wave,hero,hop,r,index,level,partner,perfect,form,end,key});
      }
    }
    if(k!==events.length)throw Error('timing mismatch');
    const buf=await off.startRendering(),a=buf.getChannelData(0),b=buf.getChannelData(1),out=new Int16Array(2*a.length);
    const quant=v=>Math.min(32767,Math.max(-32767,Math.round(v*32767)));
    for(let i=0;i<a.length;i++){out[i*2]=quant(a[i]);out[i*2+1]=quant(b[i])}
    const bytes=new Uint8Array(out.buffer);let raw='';for(let j=0;j<bytes.length;j+=16384)raw+=String.fromCharCode(...bytes.subarray(j,j+16384));return btoa(raw);
  },{timeline,events,fps});
  await p.close();return Buffer.from(pcm,'base64');
}
(async()=>{
  const b=await launch();
  try{
    if(!process.argv.includes('remux')){
    record();await opening(b);
    if(proof)return;
    enc.stdin.end();await success;
    fs.writeFileSync('inspect/replay.mp4',Buffer.concat(chunks));
    fs.writeFileSync('inspect/timeline.json',JSON.stringify({timeline,events}));
    fs.writeFileSync('inspect/replay.pcm',await audio(b));
    }else{
      const data=JSON.parse(fs.readFileSync('inspect/timeline.json','utf8'));
      for(const t of data.timeline)timeline.push(t);
      for(const e of data.events)events.push(e);
    }
    const raw='inspect/replay.pcm',ready='inspect/preview.mp4';
    // Mark the first frame of each sequence so seeking is useful in local players.
    const scenes=timeline.flatMap((frame,i)=>frame[2]?[i]:[]);
    const cuts=[
      [0,'零域战姬 · 双星天塔'],[1,'28 对搭档与攻守羁绊'],[3,'Grok × 千问 · 千纸葬星'],
      [4,'融合图鉴与装备试招'],[7,'遗物与天塔词条'],[9,'险路营地与五招切换'],
      [11,'双星回路 · 交替合击'],[13,'守门人 · 金环反击'],[14,'守门遗物与高层挑战'],
      [17,'流派共鸣与镜界双王'],[19,'登顶与天外王座'],[23,'通关结算与知己进化'],
      [25,'王座回响 · 追加融合技'],[26,'同一配装五招对比'],[27,'ChatGPT × 豆包 · 绝对音域'],[29,'Grok × Kimi · 一线穿月'],[31,'Kimi × 豆包 · 月琴终章'],[33,'搭档榜与路线重玩']
    ];
    const chapters=[';FFMETADATA1','title=零域战姬 · 双星天塔 7.0','comment=游戏实机剪辑，操作由测试脚本控制。'];
    for(const [i,[idx,title]] of cuts.entries()){
      const begin=scenes[idx],end=cuts[i+1]?scenes[cuts[i+1][0]]:timeline.length;
      assert(begin>=0&&begin<end);
      chapters.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+begin,'END='+end,'title='+title);
    }
    fs.writeFileSync('inspect/chapters.ffmeta',chapters.join('\n')+'\n');
    const mux=['-i','inspect/replay.mp4','-f','s16le','-ar','24000','-ac','2','-i',raw,
        '-f','ffmetadata','-i','inspect/chapters.ffmeta','-map','0:v:0','-map','1:a:0',
        '-map_metadata','2','-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','160k',
        '-af','afade=t=out:st='+(timeline.length/fps-.5)+':d=0.5'];
    try{
      ff([...mux,'-movflags','+faststart',ready],{stdio:'pipe'});
    }catch(e){
      if(!String(e.stderr).includes('Permission denied'))throw e;
      // Some managed FFmpeg installations can only send encodes to stdout.
      const data=ff([...mux,'-movflags','frag_keyframe+empty_moov+default_base_moof','-frag_duration','1000000','-f','mp4','pipe:1'],{maxBuffer:260*1024*1024});
      fs.writeFileSync(ready,data);
    }
    ff(['-i',ready,'-f','null','-']);
    fs.copyFileSync(ready,'../../零域战姬-双星天塔-实机预览.mp4');
    console.log('OK',timeline.length,'frames',timeline.length/fps,'seconds',events.length,'events');
  }finally{
    if(enc&&!enc.stdin.writableEnded)enc.stdin.end();
    await b.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});

