'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),Sim=require('../src/sim.js');
const R=require('../src/resonance.js'),Arts=require('../src/arts.js');
const {rng,pilot}=require('./expedition.cjs');
function walk(g,code,dt=1/60){
  const t=g.t,p=g.p,o=g.object;
  const move=pilot(g),slow=code===0&&(t%3.6)<1.85;
  if(slow)move.x=move.y=0;
  if([1,5,9,14].includes(code)&&!p.dashCd)move.dash=true;
  if(g.stage===6&&o&&Math.hypot(p.x-o.x,p.y-o.y)<4.1)move.dash=true;
  g.step(dt,move);
}
function run(id,side=0,opts={}){
  const d=opts.d||C.fresh(),h=R.paths[id].hero;
  d.hero=h;d.stage=opts.zone??1;
  d.vault.focus[h]=id%3;
  const q=R.find(Sim.heroes[h].weapon,R.paths[id].partner);
  d.vault.targets[h]=q.id;
  let signatures=0;
  const g=new Sim(h,0,e=>{if(e.type==='signature')signatures++;A(Number.isFinite(e.x)&&Number.isFinite(e.y))},{...C.loadout(d),random:rng(opts.seed??212)});
  const menus=[];
  for(let i=0;i<60*385;i++){
    if(g.state==='level'){
      const c=g.choices;let k=0;
      if(g.special==='path'){k=id%3;A.equal(g.p.level,4);A(!g.reroll())}
      else if(g.special==='fork'){k=side;A.equal(g.p.level,15);A.equal(c.length,2);A(!g.reroll())}
      else if(g.special==='fusion'){k=Math.max(0,c.findIndex(x=>x.token===q.id));A(!g.reroll())}
      else if(!g.special){
        const scores=c.map(v=>v.awakened?10:v.id===q.b&&v.level<=2?9:v.id===g.base.weapon?8:v.id===q.b?7:v.kind==='weapon'?5:v.id==='crit'?6:3);
        k=scores.indexOf(Math.max(...scores));
      }
      if(g.special)menus.push([g.special,g.p.level]);
      A(g.choose(k));A(g.passives<=5&&g.ownedWeapons<=4);
    }
    if(g.state!=='play')break;
    walk(g,id);
    if(i%60===1){
      A(g.res.wait.length<97&&g.res.nodes.length<31);
      A(Number.isFinite(g.p.hp)&&Number.isFinite(g.p.x)&&Number.isFinite(g.p.y));A(g.res.links.length<=2);
    }
  }
  const res=g.res,log=C.summary(g),result=C.settle(d,g,false,rng(18));
  A.equal(res.path,id);A.equal(res.fork,side);
  A.equal(signatures,res.casts);
  A.equal(Object.values(log.damage).reduce((x,y)=>x+y.kills,0),g.kills);
  A(!Object.hasOwn(g.damageLog,'undefined'));
  if(g.state==='win'){
    A.equal(Object.values(log.damage).reduce((x,y)=>x+y.boss,0),g.boss.maxHp);
    A.equal(d.vault.paths[id]&(1<<side),1<<side);
    A.equal(result.res.newFork,true);
  }
  A.equal(C.settle(d,g),null);
  A.deepEqual(C.normalize(JSON.parse(JSON.stringify(d))).vault,d.vault);
  A.deepEqual(C.normalize(d).record,d.record);
  const line={id,side,name:R.paths[id].name,hero:h,state:g.state,casts:res.casts,kills:g.kills,signature:log.damage.path?.total||0,fused:res.used.includes(q.id),links:res.links.length,pairs:res.used.map(k=>R.pairs[k].name).join('-'),hp:Math.round(g.p.hp),t:Math.round(g.t)};
  return {line,d,g,menus};
}
function targets(g,n=35){
  g.enemies=[];
  for(let i=0;i<n;i++){
    const a=2.39996*i,r=1+(i%8);
    const e=g.addEnemy(i===0?'elite':'bug',Math.cos(a)*r,Math.sin(a)*r);e.hp=e.maxHp=1e5;
  }
}
function coverage(){
  const d=C.fresh();let n=0;
  for(const pair of R.pairs){
    const g=new Sim(4,0,()=>{},{...C.loadout(d),random:rng(552)});
    g.lv[pair.a]=g.lv[pair.b]=6;
    A(Arts.connect(g,pair.id));
    A(!Arts.connect(g,pair.id));
    A(!Arts.connect(g,R.find(pair.b,pair.a).id));
    targets(g);
    for(let j=0;j<138;j++){
      g.t+=1/60;Arts.tick(g,1/60,false);g.projectiles(1/60);g.flyCranes(1/60);
    }
    const code='mix'+pair.id;
    A(g.damageLog[code]?.total>0,pair.name+' did not hit');
    A.equal(Object.keys(g.damageLog).length,1);A.equal(C.summary(g).damage[code].hits,g.damageLog[code].hits);
    A.equal(g.res.seen[pair.id],4);A.deepEqual(g.res.used,[pair.id]);
    const allowed=1+Math.min(2,R.bookRank(d.vault));A.equal(g.res.wire,allowed);
    A(Arts.rewire(g,R.find(pair.b,pair.a).id));A.equal(g.res.wire,allowed-1);
    if(allowed===1)A(!Arts.rewire(g,pair.id));A.equal(g.res.links[0].a,pair.b);
    const initial=C.settle(d,g,true);A.equal(initial.res.links.length,1);n++;
  }
  A.equal(d.vault.book.filter(k=>k===4).length,110);
  console.log('All directed fusions',n);
  for(const p of R.paths){
    const h=(p.hero+1)%8;d.hero=h;d.vault.paths[p.id]=1;d.vault.echo[h]=p.id;
    const game=new Sim(h,0,()=>{},{...C.loadout(d),random:rng(11)});
    targets(game);game.res.nextEcho=0;
    for(let j=0;j<270;j++){
      game.t+=1/60;Arts.tick(game,1/60,false);game.projectiles(1/60);game.flyCranes(1/60);
    }
    A(game.damageLog.echo?.total>0,p.name+' echo damage');A.equal(Object.keys(game.damageLog).length,1);
    const imported=C.normalize(JSON.parse(JSON.stringify(d)));
    A.equal(imported.vault.echo[h],p.id);
    imported.vault.echo[p.hero]=p.id;A.equal(C.normalize(imported).vault.echo[p.hero],-1);
  }
  console.log('All 24 cross-pilot echoes activated');
}
if(require.main===module){
  coverage();
  const rows=[],count=Number(process.argv[2]||24);
  for(let i=0;i<count;i++)for(const j of [0,1]){
    const {line}=run(i,j);rows.push(line);
  }
  console.table(rows);console.log('Win',rows.filter(r=>r.state==='win').length,'Main path active',rows.filter(r=>r.signature>0).length,'Preferred pairs',rows.filter(r=>r.fused).length,'two slots',rows.filter(r=>r.links===2).length);
  A(rows.every(r=>r.signature>0&&r.casts>0&&r.fused));
}
module.exports={run,walk,targets,coverage};

