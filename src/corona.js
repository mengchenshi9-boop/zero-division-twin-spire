/* Endgame combat: the Crown Court. Three shield patterns, no passive
   damage check can bypass a shield. Timings are expressed in simulation seconds. */
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js');
const Art=globalThis.Arts||require('./arts.js');
const {min,max,hypot,sin,cos,PI,atan2}=Math, TAU=PI*2;
const profiles=[
 {zone:3,par:34,limit:5,time:96,shields:2,nodes:2,life:335000,open:12,color:'#7cf5f5',info:'连踩两座光印，避开十字光枪。'},
 {zone:6,par:55,limit:6,time:115,shields:3,nodes:2,life:538000,open:11,color:'#ff996d',info:'光印之间布置焚地与扩散波，破盾后注意脚下。'},
 {zone:7,par:80,limit:6,time:135,shields:4,nodes:3,life:766000,open:10,color:'#edacff',info:'三座光印，旋转光栅与追踪落雷。别忘了留一次冲刺。'}
];
function start(g,path,side,tier,pair){
  if(g.t||!profiles[tier]||!g.res||g.route||g.endless||g.state!=='play'||R.paths[path]?.hero!==g.hero||![0,1].includes(side))return false;
  const c=g.duel={...profiles[tier],tier,phase:0,taken:0,next:1.1,locked:false,sigil:[],cycle:0,pack:1.1};
  g.stage=g.homeStage=c.zone;g.zone=globalThis.Campaign.ZONES[c.zone];g.depth=0;g.startSupport=false;g.signs=g.signs.filter(i=>![2,11,14,18].includes(i));
  g.wave=6;g.nextNative=Infinity;g.scenarioScale=1;g.eventNo=2;
  Art.preset(g,path,side,pair);
  g.p.energy=100;g.p.inv=2;g.p.hp=g.p.maxHp;
  const e=g.boss=g.addEnemy('boss',0,-5.2);
  e.cd=1.8;e.hp=e.maxHp=c.life;e.r=1.85;e.speed=1.95+.38*tier;e.damage=24+6*tier;
  e.zoneId=g.stage;e.crown=tier;
  g.res.next=.32;
  barrier(g);
  return true;
}
function barrier(g){
  const c=g.duel,p=g.p,b=g.boss;
  c.locked=true;c.sigil=[];c.phase++;c.bonus=0;
  const count=c.nodes,angle=.22+c.phase*2.1+c.tier*.8;
  const origin={x:p.x*.75+b.x*.25,y:p.y*.75+b.y*.25};
  for(let i=0;i<count;i++){
    const a=angle+i*TAU/count;
    c.sigil.push({x:origin.x+cos(a)*(6.35+.37*c.tier),y:origin.y+sin(a)*5.22,num:i,lit:false});
  }
  g.event('court',p,{color:c.color,name:'踩亮 '+count+' 座光印破盾'});
}
function vulnerable(g){
  const c=g.duel;
  if(c.locked)return 0;
  return g.t<c.until?1:.66;
}
function cap(g,e){
  if(!g.duel||e!==g.boss)return e.hp;
  const d=g.duel;
  return d.locked?0:e.hp-Math.ceil(e.maxHp*(d.shields-d.phase)/d.shields);
}
function check(g){
  const d=g.duel,e=g.boss;
  if(d&&e&&e.hp>0&&!d.locked&&cap(g,e)<=0)barrier(g);
}
function signal(g,dt){
  const c=g.duel,p=g.p,b=g.boss;
  if(c.locked){
    const spots=c.sigil.filter(s=>!s.lit);
    for(const s of spots)if(hypot(s.x-p.x,s.y-p.y)<1.85){
      s.lit=true;c.taken++;g.p.energy=min(100,p.energy+18);p.dashCd=max(0,p.dashCd-.83);
      g.event('resonance',s,{color:'#a2ffe8',r:2.62,life:.55,form:'prism'});
      g.event('pickup',p,{id:'gem'});
    }
    if(c.sigil.every(s=>s.lit)){
      c.locked=false;c.until=g.t+c.open;b.load=0;p.energy=100;
      g.clearBullets(p,8);p.inv=max(p.inv,1.1);
      g.event('court',p,{color:c.color,name:'破盾 · 能量充满'});
    }
  }
  if(!c.locked&&g.t>=c.until&&!c.bonus&&b.hp>0){
    c.bonus=1;
    g.event('court',b,{color:c.color,name:'弱点关闭 · 伤害减免 34%'});
  }
  if(g.t>c.pack){
    c.pack=g.t+3.73-.19*c.tier;
    const count=8+c.tier*3;
    for(let j=0;j<count&&g.enemies.length<96;j++){
      const a=g.t+j*TAU/count;
      const unit=g.addEnemy(j%4===0?'bat':j%5===1?'gun':'bug',p.x+cos(a)*11,p.y+sin(a)*9.2);
      unit.hp=unit.maxHp=(j%5===1?428:248)*(1+c.tier*.5);
      unit.damage=15+c.tier*4;
    }
  }
  if(g.t>c.next){
    const k=c.cycle++,phase=c.phase,l=c.tier,a=atan2(p.y-b.y,p.x-b.x);
    c.next=g.t+max(1.45,2.9-.35*l-.16*phase);
    const field=(type,at,r,wait,duration,damage,rest={})=>g.fields.push({type,x:at.x,y:at.y,r,wait,duration,damage,age:0,angle:0,...rest});
    const dir=k*.76,tier=l;
    const line=(at,d,wait)=>field('line',at,.56,wait,.36,20+6*tier,{a:d});
    line(p,dir,1.13);
    line(p,dir+PI/2,1.13);
    if(l>=1&&k%2===0)field('lava',p,2.26,1.11,3.3,25);
    if(l>0&&k%3===1)field('ring',b,1,.73,4.1,25+5*l,{pace:5.3});
    if(l===2){
      if(k%2)for(const side of [-1,1])line(b,a+.37*side,1.48);
      else for(let j=0;j<5;j++)g.warn('danger',p.x+3.1*(j-2)*cos(a),p.y+3.1*(j-2)*sin(a),1.96,1.26+.12*j,34);
    }
    g.event('resonance',b,{form:'wings',r:3.3,life:1.02,color:c.color});
  }
  if(g.t>=c.time){c.timeout=true;g.state='lose'}
}
function volley(g,b){
  const d=g.duel,l=d.tier,cycle=b.cycle++;
  let shots=8+l*4+(d.phase-1)*2;
  const a=b.angle;
  if(cycle%2){
    for(let j=-2-l;j<=2+l;j++)g.bullet(b,a+j*.26,6.9,.2,17+4*l);
  }else{
    for(let j=0;j<shots;j++)g.bullet(b,a+.14+j*TAU/shots,4.6+.37*l,.214,15+4*l);
  }
  b.cd=2.45-l*.34-d.phase*.125;
}
function steer(g,e,dt,d,dx,dy,v){
  if(!v)return true;
  const push=min(1,max(-1,(d-(g.duel.locked?6.36:4))*.5)),turn=sin(g.t*.67);
  e.x+=v*(dx*push+dy*.5*turn);e.y+=v*(dy*push-dx*.5*turn);
  return true;
}
const api={profiles,start,vulnerable,cap,check,signal,volley,steer};
globalThis.Court=api;if(typeof module!=='undefined')module.exports=api;
})();

