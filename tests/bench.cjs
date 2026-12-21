'use strict';
const A=require('node:assert/strict'),T=require('../src/relay.js'),C=require('../src/campaign.js'),F=require('../src/forge.js');
const {start}=require('./team.cjs');
const directions=new Set(),examples=[];
let distinct=0,n=0;
for(const [k,pair] of T.pairs.entries()){
  const d=C.fresh();d.forge.gear.fill(3);
  d.forge.kits[k]={wear:[k%8,k%8+8],signs:[k%16,(k+7)%16]};
  const build=(a,b)=>{
    const {g}=start(...pair,0,{d});g.band.routes=[a,b];
    A(F.lab(g));A.equal(g.p.level,41);A.equal(g.crit,.54);A.equal(g.area,1.45);
    return g;
  };
  for(let active=0;active<2;active++){
    const leaders=new Set();
    for(let mode=0;mode<3;mode++){
      const rows=[];
      for(let i=0;i<9;i++){
        const forms=[2*Math.floor(i/3)+(k%2),2*(i%3)+((k>>1)%2)];
        const x=F.measure(build(1,0),mode,forms,k%3,active);
        A(x);A(x.damage>0&&x.reply>0&&x.total>0,x.v.name);
        A.equal(x.casts,2);A.equal(x.replies,1);
        A.equal(x.total,x.damage+x.gear+x.follow);
        directions.add(x.v.name);
        const copy=build(4,5);
        A(F.routine(copy,mode,forms,k%3,active));
        for(let j=0;j<540;j++)copy.step(1/60,{x:0,y:0});
        A(!copy.forgeLab.demo);
        A.deepEqual(copy.forgeLab.score,x);
        A.equal(C.settle(d,copy),null);
        rows.push(x);n++;
      }
      rows.sort((a,b)=>b.total-a.total);
      leaders.add(rows[0].v.name);A(rows[0].total>rows[8].total);
      if(k===22)examples.push([mode,active,rows[0].v.name,rows[0].total]);
    }
    if(leaders.size>1)distinct++;
  }
}
A.equal(directions.size,504);
console.log('PASS',n,'measurements and independent nine second replays, 504 directions, three static formations, different top recipe across targets',distinct+'/56');
console.log('Example test gear',JSON.stringify(examples));
