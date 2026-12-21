'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),S=require('../src/sim.js');
const {start}=require('./team.cjs'),T=require('../src/relay.js'),D=require('../src/concert.js');
const F=require('../src/forge.js'),W=require('../src/armory.js'),R=require('../src/resonance.js'),Arts=require('../src/arts.js');
const sig=new Map(),book=C.fresh(),names=new Set(),paths=new Set(),seen=new Set(),weak=[];
let n=0,highQueue=0,maxNodes=0,total=0;
const enemies=g=>{
  g.startSupport=false;g.p.next=1e8;g.res.showcase=true;
  for(let j=0;j<19;j++){
    const t=j*2.39996,r=2+(j%5)*1.3;
    const w=g.addEnemy(j<3?'elite':'tank',r*Math.cos(t),r*Math.sin(t));
    w.hp=w.maxHp=1e7;w.speed=0;w.cd=1e4;
    if(j===0)w.hp*=.4;
  }
};
function tick(g,secs,inspect=false){
  for(let j=0;j<Math.round(secs*60);j++){
    g.step(1/60,{});
    A.equal(g.state,'play');
    if(inspect){
      highQueue=Math.max(highQueue,g.res.wait.length);
      maxNodes=Math.max(maxNodes,g.res.nodes.length);
      A(g.res.nodes.length<=30&&g.res.wait.length<96);
    }
  }
}
function set(g,left,right){
  for(let i=0;i<2;i++){
    const code=[left,right][i],p=D.pilot(g,i);
    p.path=g.band.team[i]*3+(code>>1);p.fork=code%2;
    p.next=9999;
  }
}
for(const [aa,bb] of T.pairs){
  for(const [a,b] of [[aa,bb],[bb,aa]]){
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const {g}=start(a,b,0,{seed:53}),c=g.band;
      A.equal(F.plan(g),null);
      enemies(g);set(g,i,j);
      const v=F.plan(g),r=F.reverse(v);
      A.deepEqual(v,F.preview([a,b],[i,j]));
      A.deepEqual(v,F.reverse(r));A.equal(r.code,v.code);A.equal(r.dir+v.dir,3);
      A.equal(R.paths[v.front].hero,a);A.equal(R.paths[v.back].hero,b);
      A.equal(v.rank,2);A.equal(r.lead,F.lines[v.back].lead[0]+' / '+F.lines[v.back].lead[v.b+1]);
      const events=[],emit=g.emit;
      g.emit=e=>{
        emit(e);
        if(e.type==='joint'){A.equal(e.form.name,v.name);A.equal(e.sites.length,3);e.sites.forEach(p=>A(Number.isFinite(p.x+p.y)))}
        if(e.type==='resonance')A(Number.isFinite(e.r)&&(!['jet','lance'].includes(e.form)||Number.isFinite(e.x2+e.y2)));
        if(g.source==='forge')events.push([e.form||e.type,+e.x.toFixed(3),+e.y.toFixed(3),e.r,e.x2,e.y2]);
      };
      g.nextNative=g.nextRain=g.nextHunter=999;g.wave=1;g.p.inv=999;
      g.p.energy=0;g.p.hp=20;g.p.dashCd=2.5;g.p.level=1;g.spawn=99;g.packIn=99;
      g.source='support';c.link=100;A(D.cast(g));A.equal(g.source,'support');
      A.equal(c.forge.casts,1);A.equal(c.forge.answers,0);A.equal(c.forge.chart[v.cell],v.dir);
      A(!F.answer(g));A(!D.cast(g));
      tick(g,3.54,true);
      const h=g.damageLog.forge;
      A(h?.total>0&&h.hits>0,v.name+' '+i+'/'+j);total+=h.total;
      for(const u of [g.p.energy,g.p.hp,g.shield,g.p.dashCd,g.haste,g.eclipse,h.total,h.hits])A(Number.isFinite(u));
      for(const m of g.enemies)A(Number.isFinite(m.hp+m.x+m.y));
      A(g.res.wait.every(x=>x.source!=='forge'));A.equal(g.res.nodes.filter(x=>x.source==='forge').length,0);
      // The signature uses actual events, hits, resources, crowd control and cooldowns,
      // deliberately excludes IDs, sub-branch letters, names and labels.
      const k=v.code*2+v.dir;
      if(!sig.has(k))sig.set(k,new Set());
      sig.get(k).add(JSON.stringify([events,h,g.p.energy,g.p.hp,g.shield,g.p.dashCd,g.haste,g.eclipse,g.enemies.map(e=>[e.hp,e.x,e.y,e.freeze,e.slow])]));
      paths.add(v.code);names.add(v.name);n++;
      if(!(i%2||j%2)){
        const old=book.forge.ore;
        const result=C.settle(book,g,true);
        A(result.forge&&result.forge.stamps===1);
        A(book.forge.ore>old);A.equal(C.settle(book,g),null);seen.add(v.code+'-'+v.dir);
        A.equal(book.record[0].summary.damage.forge.total,h.total);
        A.equal(book.record[0].summary.forge.last.front,v.front);
      }
    }
  }
}
for(const [key,s] of sig)if(s.size!==4)weak.push([key,s.size]);
A.equal(paths.size,252);A.equal(n,2016);A.equal(names.size,504);A.equal(seen.size,504);
A.equal(W.count(book.forge,3),252);A.equal(W.crowns(book.forge),28);
const restored=C.normalize(book);A.deepEqual(restored.forge,book.forge);A.deepEqual(restored.record,book.record);A.deepEqual(restored,C.normalize(restored));A(highQueue<96&&maxNodes<=30);
console.log('PASS '+n+' directional evolutions resolved to HP damage, '+sig.size+' directions, '+W.crowns(book.forge)+' gold pairs. Peak queue '+highQueue+' nodes '+maxNodes+' total '+total);
console.log('Distinct four mechanical footprints',sig.size-weak.length,'of',sig.size,'examples',JSON.stringify(weak.slice(0,12)));
A.equal(weak.length,0);
for(const [a,b] of T.pairs){
  const {g,d}=start(a,b,0),c=g.band;
  g.p.inv=99;enemies(g);g.spawn=99;g.wave=1;g.packIn=99;
  A.equal(F.plan(g),null);set(g,2,0);g.res.fork=D.pilot(g,1).fork=-1;
  A.equal(F.plan(g).title,'双星融合');c.link=100;
  c.style=0;A(D.cast(g));const v=c.castForm;
  g.res.fork=0;A.equal(F.plan(g).title,'二阶融合');
  A(D.swap(g));g.res.fork=1;A.equal(F.plan(g).title,'终阶融合');
  tick(g,3.1);A(F.answer(g));A.equal(c.forge.casts,1);A.equal(c.combo,1);A.equal(c.castForm,v);
  c.link=100;A(D.cast(g));A.equal(c.forge.answers,1);A(!F.answer(g));
  tick(g,1.3);A(g.damageLog.reply?.total>0);
  A(D.swap(g));g.t+=16.1;A(!F.answer(g));
  c.link=100;A(D.cast(g));A.equal(c.forge.answers,1);
  const receipt=C.settle(d,g,true);A.equal(receipt.forge.both,1);A.equal(receipt.forge.stamps,2);
}
console.log('PASS all directions, evolution levels, repeats, swapping in-flight, reply finisher and expiry');
