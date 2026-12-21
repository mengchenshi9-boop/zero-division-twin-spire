'use strict';
const A=require('node:assert/strict'),C=require('../src/campaign.js'),R=require('../src/resonance.js'),Sim=require('../src/sim.js'),P=require('../src/coach.js');
function run(id,tier,manual=false,interrupt=0){
  const spec=P.plan(id,tier),g=new Sim(spec.hero,0,()=>{},P.config(spec)),db=C.fresh(),before=JSON.stringify(db);
  A(P.start(g,spec,manual));A.equal(g.trial,true);
  if(interrupt)A(!g.coach.move);
  let n=0;
  while(g.state==='play'){
    if(interrupt&&n===interrupt)g.coach.auto=false;
    g.step(1/60,n===interrupt&&interrupt?{x:-1,y:0,dash:true}:{});
    A(++n<60*137);
  }
  A.equal(C.settle(db,g),null);A.equal(before,JSON.stringify(db));
  A(!g.continueEndless());
  const flags=g.state==='win'?1+(g.t<=g.duel.par?2:0)+(!g.revived&&g.res.injuries<=g.duel.limit?4:0):0;
  return {...spec,flags,hit:g.res.injuries,time:+g.t.toFixed(2),state:g.state};
}
if(require.main===module){
  const rows=[];
  for(let id=0;id<24;id++)for(let tier=0;tier<3;tier++)rows.push(run(id,tier));
  const bad=rows.filter(q=>q.flags!==7);
  if(bad.length)console.table(bad.map(({id,tier,flags,time,hit,state})=>({id,tier,flags,time,hit,state})));
  A.equal(bad.length,0);
  for(const row of rows)A.equal(R.paths[row.echo].hero!==row.hero,true);
  A.equal(run(13,2,true).flags,0);A.equal(run(1,2,false,88).flags,0);
  console.log('PASS',rows.length,'Crown demonstrations,',rows.reduce((t,n)=>t+R.countBits(n.flags),0),'stars, zero progression, interrupt and manual practice');
  const fs=require('node:fs');fs.mkdirSync('tests/inspect',{recursive:true});fs.writeFileSync('tests/inspect/coach.json',JSON.stringify(rows,null,2));
}
module.exports={run};