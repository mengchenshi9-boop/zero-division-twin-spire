'use strict';
const assert=require('node:assert/strict');
const Sim=require('../src/sim.js'),C=require('../src/campaign.js');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function pilot(g,seek=true){
  const p=g.p,z=g.stage,o=g.object;
  let x=Math.cos(g.t),y=Math.sin(g.t), dash=false;
  if(seek&&z===6&&!o){
    x=Math.cos(g.t*.59);y=Math.sin(g.t*.59);
    for(const f of g.fields){
      if(f.type!=='lava'||Math.hypot(f.x-p.x,f.y-p.y)>f.r+.95)continue;
      const dx=p.x-f.x,dy=p.y-f.y;
      if(Math.hypot(dx,dy)>.5){x=dx;y=dy}
    }
  }
  if(seek&&o&&!g.endless){
    x=o.x-p.x;y=o.y-p.y;const d=Math.hypot(x,y);
    if(z===7&&d<4){x=Math.cos(g.t*1.4);y=Math.sin(g.t)}
    if(z===6&&d<4.2&&!p.dashCd){dash=true;if(d<.01)x=1}
    if(z!==6&&d<.6){x=0;y=0}
  }
  return {x,y,dash,ult:p.energy>=100};
}
function play(opts={}){
  const {h=0,z=0,d=C.fresh(),seed=212,difficulty=0,rush=false,seek=true,dt=1/40,score=false}=opts;
  const random=rng(seed);
  d.stage=z;d.hero=h;
  let hits=0,picks=0,ul=0,peak=0,moves=new Set(),summons=0,prev=null;
  const g=new Sim(h,difficulty,e=>{
    if(e.type==='hurt')hits++;
    if(e.type==='ult')ul++;
    if(e.type==='wave'&&e.boss)summons++;
    assert(Number.isFinite(e.x)&&Number.isFinite(e.y));
  },{...C.loadout(d),random});
  if(rush)assert(g.startRush());
  for(let i=0;i<Math.ceil(540/dt);i++){
    if(g.state==='level'){
      picks++;
      assert.equal(g.choices.length,g.special==='fork'?2:g.special==='fusion'?g.choices.length:3);
      assert(g.choices.length>=2);
      assert.equal(new Set(g.choices.map(v=>v.id)).size,g.choices.length);
      let index=0;
      if(score){
        let best=-Infinity;
        g.choices.forEach((c,j)=>{
          const rank=c.awakened?10:c.id===g.base.weapon?7:c.kind==='weapon'?4:c.id==='power'||c.id==='multi'?3:c.kind==='assist'?(c.mode===2?1:5):2;
          if(rank>best){best=rank;index=j}
        });
      }
      assert(g.choose(index));
    }
    if(g.state!=='play')break;
    g.step(dt,pilot(g,seek));
    if(g.boss&&g.boss!==prev){prev=g.boss;moves.add(g.zone.boss)}
    if(i%16===0){
      assert(Number.isFinite(g.p.hp)&&Number.isFinite(g.p.x)&&Number.isFinite(g.p.y));
      assert(g.enemies.length<=267);
      assert(g.ownedWeapons<=4&&g.passives<=5);
      peak=Math.max(g.enemies.length,peak);
    }
  }
  const s={z:g.stage,h:h,hard:difficulty,t:Math.round(g.t-(rush?300:0)),state:g.state,hp:Math.round(g.p.hp),kills:g.kills,level:g.p.level,goal:Math.floor(g.objectCount),stars:g.objectDone,moves:moves.size,won:g.rushWon,peak,hits,ul,picks,relics:g.relics.length};
  return {g,d,s,random};
}
if(require.main===module){
  const tier=process.argv[2]||'sample',sweep=tier==='sweep',rows=[];
  for(let z=0;z<8;z++)for(const h of sweep?[0,1,2,3,4,5,6,7]:[z]){
    const out=play({z,h,dt:1/60});rows.push(out.s);
  }
  for(const h of sweep?[0,1,2,3,4,5,6,7]:[0,4]){
    const out=play({h,rush:true,dt:1/60});rows.push(out.s);
  }
  console.table(rows);
  console.log(rows.filter(s=>s.state==='win').length, 'wins of',rows.length);
}
module.exports={play,pilot,rng};
