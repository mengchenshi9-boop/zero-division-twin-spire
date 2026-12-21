/* Three consecutive short maps share a single simulation, an encounter clock,
   and one receipt. No automatic stage clears or stars are awarded here. */
(function(){
'use strict';
const C=globalThis.Campaign||require('./campaign.js');
const M=globalThis.Missions||require('./missions.js');
const TAU=Math.PI*2;
const BLESSINGS=[
 ['维修站','heal','修复 40% 生命，获得 30 护盾。'],
 ['聚能塔','radio','攻速 +12%，立即充满能量。'],
 ['补给舱','gem','重抽 +2，额外选一件遗物。'],
 ['兵工厂','power','全伤害 +22%。本段首领生命 +45%。'],
 ['猎人营地','crit','暴击率 +15%。本段精英携带异变招式。'],
 ['黑市','cube','选一次战姬支援，消耗当前生命的 25%。']
].map(([name,icon,desc],id)=>({id,name,icon,desc,risk:id>=3}));
const durations=[75,85,95];
const targets=[3,5,5,6,3,6,4,48];
function plan(rng=Math.random){
  const pool=C.ZONES.map(z=>z.id),safe=[0,1,2],risky=[3,4,5];
  const pick=(bag,n=bag.length)=>bag.splice(Math.floor(rng()*n),1)[0];
  // Leave suffocation, lava and the moving ring for later in the run.
  return durations.map((seconds,i)=>[safe,risky].map((bag,k)=>{
    const z=pick(pool,i?pool.length:5-k);
    return {z,boon:pick(bag),seconds,need:targets[z]};
  }));
}
function start(g,stages,side){
  if(g.state!=='play'||g.t||g.trial||g.endless||g.route||g.duel||!stages?.[0]?.[side])return false;
  g.depth=0;
  g.route={stages,path:[],won:0,goals:0,origin:0,startGift:false,leg:0};
  return enter(g,side);
}
function enter(g,side){
  const r=g.route;
  if(!r||r.path.length!==r.won||!Number.isInteger(side)||!r.stages[r.won]?.[side])return false;
  if(r.won&&g.state!=='route')return false;
  const node=r.stages[r.won][side];
  r.leg=r.won;r.origin=g.t;r.path.push(node);
  g.stage=node.z;
  if(!r.leg)g.homeStage=node.z;
  g.zone={...C.ZONES[node.z],seconds:node.seconds,need:node.need};
  g.boss=g.mirror=null;g.enemies=[];g.shots=[];g.drops=[];g.cranes=[];g.warnings=[];g.well=null;
  M.resetTerrain(g);
  g.objectDelay=.68;g.objectDone=false;g.objectCount=0;g.inside=false;g.zoneTimer=5;
  g.wave=0;g.spawn=0;g.packIn=9;g.packCount=0;g.nextElite=0;g.eventNo=0;
  g.state='play';g.special='';g.choices=[];g.pull=1;
  g.eclipse=0;g.finishSlash=false;g.queuedIce=g.queuedArc=0;
  const p=g.p;r.centerX=p.x;r.centerY=p.y;
  p.inv=2.25;p.ult=p.dash=p.dashCd=0;
  if(r.leg)g.rerolls++;
  switch(node.boon){
    case 0:p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.4));g.shield=Math.min(75,g.shield+30);break;
    case 1:g.bonus.rate+=12;p.energy=100;break;
    case 2:g.rerolls+=2;r.startGift='relic';break;
    case 3:g.bonus.damage+=22;break;
    case 4:g.bonus.crit+=15;break;
    case 5:p.hp=Math.max(1,Math.ceil(p.hp*.75));r.startGift='support';break;
  }
  g.stats();
  return true;
}
function progress(g){
  const r=g.route;
  return 100*(r.leg+Math.min(1,(g.t-r.origin)/g.zone.seconds));
}
function prepare(g,e){
  const r=g.route,node=r.path[r.leg];
  if(e.type==='boss'){
    const factor=[.19,.63,1.45][r.leg]*(node.boon===3?1.45:1);
    e.hp=e.maxHp=Math.max(1,Math.round(e.hp*factor));
  }
  if(e.type==='elite'&&node.boon===4){
    e.form=(g.champions++ + g.stage)%4;e.variant=C.ELITE_FORMS[e.form];e.cd=1.35;
    e.hp=e.maxHp=Math.round(e.hp*1.32);
  }
}
function encounter(g,dt,ix,iy){
  const r=g.route,p=g.p,t=g.t-r.origin,part=t/g.zone.seconds;
  const heat=progress(g)/300;
  const at=(a,d=17)=>[p.x+Math.cos(a)*d,p.y+Math.sin(a)*d*.8];
  if(part+1e-8>=g.wave/3&&g.wave<4){
    g.wave++;
    if(g.wave===1){
      for(let j=0;j<12;j++)g.addEnemy(r.leg&&j%4===0?'bat':'bug',...at(j*2.39996,4.8+j*.77));
    }else if(g.wave===4){M.createFinal(g);g.pull=2}
    g.event('wave',p,{wave:g.wave,boss:!!g.boss,name:g.boss?g.zone.boss:[g.zone.name,'两翼夹击','群潮来袭'][g.wave-1]});
  }
  if(part>=[.24,.67,.89][g.nextElite]){
    const e=g.addEnemy('elite',...at(g.rand()*TAU,11));
    g.event('elite',e,{name:e.variant?e.variant[0]+'执行者':'侵蚀执行者'});
    g.nextElite++;
  }
  if(!g.boss&&(g.packIn-=dt)<=0){
    const k=g.packCount++,n=Math.min(256-g.enemies.length,Math.floor(15+64*heat));
    const start=g.rand()*TAU;
    for(let i=0;i<n;i++){
      const a=start+(k%3===0?TAU*i/n:k%3===1?(i%2)*Math.PI+i*.04:(i%4)*Math.PI*.5+i*.009);
      const e=g.addEnemy(i%5===0?'bat':'bug',...at(a,18+i%4*.64));
      e.speed*=1.38;e.hp=e.maxHp=Math.ceil(e.hp*.86);
    }
    g.packIn=11.7-5.8*heat;
  }
  g.spawn+=dt*(g.boss?5+7*heat:1.83+10*heat+16*heat*heat)*g.density*(1+.13*g.difficulty);
  while(g.spawn>=1){
    --g.spawn;
    if(g.enemies.length>=256)continue;
    const a=(ix||iy?Math.atan2(iy,ix):0)+(g.rand()-.5)*(g.rand()<.45?2.8:TAU);
    const roll=g.rand(),type=heat>.16&&roll<.105?'tank':heat>.1&&roll>.78?'bat':
      heat>.25&&roll<.17&&g.enemies.filter(e=>e.type==='gun').length<7?'gun':'bug';
    g.addEnemy(M.population(g,type,roll,heat*300),...at(a));
  }
}
function complete(g){
  const r=g.route;
  if(r.won!==r.leg||g.state!=='play')return;
  r.won++;
  if(g.objectDone)r.goals++;
  g.state=r.won===3?'win':'route';
}
const api={BLESSINGS,durations,plan,start,enter,progress,prepare,encounter,complete};
globalThis.Journey=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

