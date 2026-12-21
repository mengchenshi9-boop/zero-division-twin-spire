'use strict';
// Search only player-accessible loadouts. No mutations to live combat.
const A=require('node:assert/strict'),C=require('../src/campaign.js'),Sim=require('../src/sim.js'),R=require('../src/resonance.js'),D=require('../src/corona.js');
const {veteran}=require('./court.cjs'),{rng}=require('./expedition.cjs');
const presets=[
  [3,23,[4,5,6],7,2,1.09,2.1],
  [3,4,[4,6,7],7,2,1.61,1.53],
  [3,4,[4,5,6],7,3,1.29,1.8],
  [3,4,[4,6,7],7,1,1.72,1.64],
  [3,4,[4,6,7],7,2,-1.33,1.76],
  [3,4,[4,5,6],7,1,-1.71,1.69],
  [3,4,[4,6,7],7,0,1.41,1.61],
  [3,4,[4,5,6],7,0,1.23,1.6],
  [6,4,[4,5,6],7,1,1.23,1.6],
  [3,4,[6,5,7],7,1,.99,1.3],
  [6,4,[4,5,8],7,0,1.41,1.4],
  [3,23,[5,6,7],7,1,1.32,1.25],
  [6,23,[5,8,19],7,1,1.42,1.5],
  [3,4,[6,5,7],7,0,1.92,1.22],
  [6,4,[5,8,0],7,0,1.27,1.4],
  [3,4,[4,6,7],8,0,1.42,1.4],
  [6,4,[0,5,8],7,1,1.72,1.8]
];
function candidate(id,tier,style,side,seed=152){
  const [s,source,signs,mod,aim,spin,radius]=presets[style];
  const h=Math.floor(id/3),d=veteran(h);
  const echo=R.paths[source].hero===h?(h===1?23:4):source;
  d.vault.paths[echo]=3;d.vault.echo[h]=echo;d.signs=signs.slice();
  d.wear=[0,1,2,3].map(k=>4*s+k);
  for(const k of d.wear)d.gear[k]={rank:3,lv:8,mod};
  d.vault.stars[3*id]=tier?1:0;d.vault.stars[3*id+1]=tier===2?1:0;
  const recipe=aim===2?R.find('missile','nova'):aim===3?R.find('twin','nova'):aim?R.find('missile','twin'):R.find(Sim.heroes[h].weapon,R.paths[id].partner);
  d.vault.targets[h]=recipe.id;
  const saved=C.normalize(d);
  A.deepEqual(saved.signs,d.signs);A.deepEqual(saved.wear,d.wear);A.equal(saved.vault.echo[h],echo);A.equal(R.maxTier(saved,id),tier);
  const g=new Sim(h,0,()=>{},{...C.loadout(saved),random:rng(seed)});
  A(D.start(g,id,side,tier,recipe.id));
  let angle=0;
  while(g.state==='play'){
    const c=g.duel,t=g.t,b=g.boss,p=g.p;
    const dist=o=>Math.hypot(p.x-o.x,p.y-o.y);
    const spot=c.locked?c.sigil.filter(j=>!j.lit).sort((x,y)=>dist(x)-dist(y))[0]:null;
    let x,y,dash=false,ult=false;
    if(spot){
      x=spot.x-p.x;y=spot.y-p.y;
      dash=dist(spot)>4.18&&!p.dashCd;
      angle=Math.atan2(p.y-b.y,p.x-b.x);
    }else{
      ult=p.energy>=100;
      angle+=spin/60;
      const reach=3.7*radius;
      x=b.x+reach*Math.cos(angle)-p.x;y=b.y+reach*Math.sin(angle)-p.y;
      const quick=[1,5,9,14].includes(id);
      if(!p.dashCd&&((quick&&p.inv>.7)||p.inv<=.10&&g.fields.some(f=>f.age>f.wait-.12&&f.age<f.wait+.18&&f.type==='line'))){
        dash=true;
        if(quick&&p.inv>.7&&dist(b)>3.4){x=b.x-p.x;y=b.y-p.y}
      }
    }
    g.step(1/60,{x,y,dash,ult});
  }
  const result=C.settle(saved,g,false,rng(seed));
  if(g.state==='win')A.equal(g.duel.taken,g.duel.nodes*g.duel.shields);
  return {id,tier,side,style,seed,flags:result.res.stars,hit:g.res.injuries,time:+g.t.toFixed(2),hp:+g.p.hp.toFixed(0),boss:Math.round(g.boss.hp),echo,set:s,signs,mod,link:recipe.id};
}
function check(){
  let n=0,stars=0;const absent=[],runs=[];
  const range=process.argv[2]?[+process.argv[2]]:[2,1,0];
  for(const tier of range)for(let id=0;id<24;id++){
    let flags=0,bestHit=999,bestTime=999,prev=0;
    for(let i=0;i<presets.length*2&&flags!==7;i++){
      const row=candidate(id,tier,i>>1,i%2);n++;
      if(row.flags){bestHit=Math.min(row.hit,bestHit);bestTime=Math.min(row.time,bestTime)}
      if(row.flags&~flags){flags|=row.flags;runs.push(row)}
      prev=i;
    }
    stars+=R.countBits(flags);console.log(id,tier,flags,bestHit,bestTime,'attempts',1+prev);
    if(flags!==7)absent.push({id,tier,flags,bestHit,bestTime});
  }
  console.log('Stars',stars,'attempts',n,'incomplete',JSON.stringify(absent));
  const fs=require('node:fs');fs.mkdirSync('tests/inspect',{recursive:true});
  fs.writeFileSync('tests/inspect/crown-route-'+(process.argv[2]||'all')+'.json',JSON.stringify(runs,null,2));
  A.deepEqual(absent,[]);
}
module.exports={candidate,presets};if(require.main===module)check();
