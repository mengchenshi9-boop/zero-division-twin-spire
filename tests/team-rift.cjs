'use strict';
const A=require('node:assert/strict'),{stage,start,drive,save}=require('./team.cjs'),{veteran}=require('./court.cjs');
const C=require('../src/campaign.js'),D=require('../src/concert.js');
let wins=0,attempts=0,parry=0,fail=0,times=0,mirrors=0;
for(let z=0;z<8;z++){
  const a=z,b=(z+1+(z%5))%8,d=veteran(a);
  for(let depth=0;depth<=5;depth++){
    d.selectedDepth[z]=depth;d.hard=depth===0?1:0;
    let passed=false;
    for(let n=0;n<4;n++){
      attempts++;
      const v=start(a,b,z,{d,auto:true,seed:393+n*232}),g=v.g;
      A.equal(g.depth,depth);A.equal(g.difficulty,d.hard);
      const send=g.emit;let seen=false;
      g.emit=e=>{
        if(g.mirror&&!seen){seen=true;mirrors++}
        send(e);
      };
      drive(g,456,{style:(depth+z)%3});A(['win','lose'].includes(g.state));
      if(g.state==='win'){
        const r=C.settle(d,g,false);A(r);A.equal(d.bestDepth[z],depth);
        A.equal(g.mirror,null);if(depth===5)A(r.gear.some(q=>q.rank===3));
        A.equal(d.record[0].summary.band.guards,g.band.guards);
        A.equal(g.band.guards,v.checks.parry||0);
        if(g.band.guards)A(g.damageLog.counter.boss>0);
        wins++;parry+=g.band.guards;fail+=g.band.missed;times+=g.t-C.ZONES[z].seconds;
        passed=true;break;
      }
      A(d.bestDepth[z]<depth||depth===0);
    }
    A(passed,JSON.stringify({z,depth}));
  }
}
A.equal(wins,48);A(mirrors>=8);A(parry>0);
console.log('PASS 8 overcharge + 40 rifts with regular gear,',attempts,'attempts',parry,'interrupts',fail,'missed',mirrors,'twins. Mean boss duration',+(times/wins).toFixed(2));
for(let missed=0;missed<=2;missed++){
  const v=start(4,5,missed);const g=v.g;A(g.startTrial());A(g.choose(0));
  const b=g.boss=g.addEnemy('boss',0,5),c=g.band;
  b.hp=b.maxHp=5000000;c.ready=g.t+5;
  g.step(1/60,{});A(D.charging(g));A(!D.counter(g));A(c.ready<g.t+1.71);
  g.t=c.signal.end-.72;A(D.counter(g));
  const before=b.hp;
  if(missed===0){
    g.step(1/60,{tag:true});A.equal(c.guards,1);A.equal(c.link,100);A.equal(c.perfect,1);
    A.equal(g.damageLog.counter.boss,450000);A(before-b.hp>=450000);A(!D.charging(g));
  }else{
    g.t=c.signal.end+.05;g.step(1/60,{});A.equal(c.missed,1);A(!D.counter(g));A.equal(c.guards,0);
    A.equal(v.checks.volley,1);
  }
}
console.log('PASS exact 9% parry damage, cooldown release, missed shots and no instant damage');
