'use strict';
// Start with one fresh profile. Spend only resources awarded in these fights.
// The selectors, stage decisions and controls use the same API as the offline page.
const A=require('node:assert/strict'),C=require('../src/campaign.js');
const T=require('../src/relay.js'),W=require('../src/armory.js'),F=require('../src/forge.js');
const J=require('../src/journey.js'),{start,inputs,pick}=require('./team.cjs'),{rng}=require('./expedition.cjs');
let d=C.normalize(C.fresh()),issued=0,ore=d.forge.ore,spent=0,forged=0,stamps=0,crowns=0,drops=0,lost=0,won=0,tags=0,guards=0,seconds=0,combos=0,answers=0;
const rewards=C.BADGES.slice(32,40),earned=new Set(),claimed=[];
const ledger=new Set(d.forge.gear.flatMap((n,i)=>n?[i]:[]));
function reload(){
  const r=C.normalize(JSON.parse(JSON.stringify(d)));A.deepEqual(r.forge,d.forge);
  A.deepEqual(r.band,d.band);A.deepEqual(r.badges,d.badges);A.deepEqual(r.record,d.record);
  A.equal(r.runs,won+lost);A.equal(r.wins,won);A.equal(r.record.length,Math.min(won+lost,12));
  A.equal(ore-spent-forged,r.forge.ore);A.equal(ledger.size,r.forge.gear.filter(Boolean).length);
  d=r;
}
function reconcile(g){
  const c=g.band,k=c.key,old=C.normalize(d);
  A(['win','lose'].includes(g.state));if(g.state==='win')won++;else lost++;
  const rc=C.settle(d,g,false,rng(2032+won+lost));
  A(rc);A.equal(C.settle(d,g,false),null);
  A.equal(d.record[0].summary.forge.end,old.forge.ends[k]);A.equal(d.forge.ore-old.forge.ore,rc.forge.ore);ore+=rc.forge.ore;
  for(const id of rc.forge.drops){A(!ledger.has(id));ledger.add(id);drops++}
  for(let j=0;j<9;j++){
    const index=k*9+j;
    A.equal(d.forge.pages[index],old.forge.pages[index]|c.forge.chart[j]);
    for(const dir of [1,2])if(c.forge.chart[j]&dir)earned.add(index+'-'+dir);
  }
  stamps+=rc.forge.stamps;A.equal(stamps,earned.size);
  crowns+=+rc.forge.crown;A.equal(crowns,W.crowns(d.forge));
  tags+=c.swaps;guards+=c.guards;combos+=c.combo;answers+=c.forge.answers;seconds+=g.t-(g.rush?300:0);
  // Every permanent award can be claimed exactly once, including after exporting.
  for(const b of rewards){
    const due=b.progress(d)>=b.goal&&!d.badges.includes(b.id);
    const coins=d.coins,metal=d.metal;
    A.equal(C.claim(d,b.id),due);A(!C.claim(d,b.id));
    if(due){A.equal(d.coins-coins,b.coins);A.equal(d.metal-metal,b.metal);claimed.push([b.name,won]);issued++}
  }
  // Keep upgrading actual drops. No externally supplied gear or ore.
  for(const rank of [1,2])for(let i=0;i<16;i++){
    if(d.forge.gear[i]!==rank)continue;
    const cost=W.price(rank),rich=d.forge.ore>=cost;
    A.equal(W.craft(d.forge,i),rich);
    if(rich)spent+=cost;
  }
  // Keep the new finisher optional. Each purchase must survive reloads.
  for(let j=0;j<28;j++){
    const w=d.forge;
    for(let i=0;i<3;i++){
      const id=1+(i+j)%3;
      if(W.validEnd(w.unlocks[j],id))continue;
      const {cost,need,progress}=W.endTier(w,j),can=progress>=need&&w.ore>=cost;
      if(W.unlockEnd(w,j,id)){
        A(can);A(!W.unlockEnd(w,j,id));forged+=cost;w.ends[j]=id;
      }else {A(!can);break}
    }
  }
  if(g.state==='lose'){
    // Keep any earned loot even on a failed attempt. Buy defensive talents before retrying.
    for(const id of ['hull','aegis'])for(let i=0;i<3;i++)C.buy(d,id);
    C.autoWear(d);
  }
  reload();
}
function journey(k){
  const [a,b]=T.pairs[k],{g}=start(a,b,1,{d,seed:k+3201});
  A(J.start(g,J.plan(rng(351+k)),k%2));
  while(g.t<620&&['play','route','level'].includes(g.state)){
    if(g.state==='level')pick(g,{style:1});
    else if(g.state==='route')A(J.enter(g,(k+g.route.won)%2));
    else g.step(1/60,inputs(g));
  }
  A.equal(g.route.won,3);reconcile(g);
}
function gauntlet(k,run){
  const pair=T.pairs[k],order=run%2?pair.slice().reverse():pair,[a,b]=order;
  const w=d.forge,known=w.pages.slice(k*9,k*9+9),suit=k%8,style=k%3;
  const wear=w.gear[suit]&&w.gear[suit+8]?[suit,suit+8]:[0,8];
  w.kits[k]={wear,signs:[(k*3)%16,(k*3+7)%16]};
  w.routes[k]=[k%6,(k+5)%6];d.band.presets[k]=style;
  const {g}=start(a,b,0,{d,seed:k*30+219+run});
  A(g.startRush(true));const c=g.band,x=g.octave;
  A.deepEqual(F.forms(g),run%2?w.routes[k].slice().reverse():w.routes[k]);
  A.equal(c.forge.end,d.forge.ends[k]);A.deepEqual(c.forge.wear,wear);A.deepEqual(c.forge.signs,w.kits[k].signs);
  const missing=dir=>known.filter(q=>!(q&dir)).length;
  const head=missing(1)>missing(2)?pair[0]:missing(2)>missing(1)?pair[1]:a;
  let lead=head;
  while(g.t<910&&['level','play'].includes(g.state)){
    if(g.state==='level'){
      if(F.canTune(g)){
        lead=x.last===-1?head:x.last===a?b:a;
        const dir=lead===pair[0]?1:2;
        const free=known.map((_,i)=>i).filter(i=>!x.used.includes(i));
        // Cells lit in neither direction take priority for two-shot kills.
        const cell=free.find(i=>!known[i])??free.find(i=>!(known[i]&dir))??free[0];
        const routes=[2*Math.floor(cell/3)+k%2,2*(cell%3)+run%2];
        A(F.tune(g,a<b?routes:routes.reverse(),style));
        A.equal(F.plan(g).cell,cell);
      }
      pick(g);continue;
    }
    const m=inputs(g);
    if(!x.open){m.tag=g.hero!==lead;m.joint=!!g.boss&&lead===g.hero}
    else if(g.t<c.codaEnd&&g.hero===x.last)m.tag=true;
    g.step(1/60,m);
  }
  A.equal(x.used.length,g.rushWon);A.equal(x.order[0],head);
  if(g.state==='lose'){
    const prev=d.forge.octave[k];reconcile(g);
    A.equal(d.forge.octave[k],Math.max(prev,g.rushWon));
    console.log('loss',k,'attempt',run+1,'preserved',g.rushWon,'defeated bosses');return;
  }
  A.equal(x.used.length,8);
  const done=stamps;reconcile(g);
  A.equal(d.forge.octave[k],8);A.equal(d.forge.marathon[k],8);
  if(known.some(n=>n!==3))A(stamps>done,'no new lead directions');
}
async function run(){
  for(const k of [22,4,13])journey(k);
  A.equal(d.journeys,3);A.equal(d.forge.journeys.filter(Boolean).length,3);
  for(let k=0;k<28;k++){
    let attempt=0;
    do{
      A(attempt<10);
      gauntlet(k,attempt++);
    }while(d.forge.octave[k]!==8||d.forge.pages.slice(9*k,9*k+9).some(n=>n!==3));
    console.log('pair',k,'gauntlets',attempt,'collected',stamps,'in',won,'clears');
  }
  A.equal(issued,8);A.equal(new Set(claimed.map(x=>x[0])).size,8);
  A.equal(stamps,504);A.equal(crowns,28);A.equal(drops,12);
  A(d.forge.gear.every(n=>n===3));A.equal(spent,16*18);A.equal(forged,28*(25+45+75));A(d.forge.unlocks.every(n=>n===7));A.equal(d.forge.octave.filter(n=>n===8).length,28);
  for(const b of rewards)A(!C.claim(d,b.id));
  console.log('PASS', {won,lost,tags,guards,seconds:Math.round(seconds),combos,answers,ore,spent,forged,left:d.forge.ore,drops,stamps,crowns,claimed,bytes:Buffer.byteLength(JSON.stringify(d))});
  if(process.argv.includes('--browser'))await checkBackup(d);
}
run().catch(e=>{console.error(e);process.exitCode=1});

async function checkBackup(doc){
  const {launch,pageFor,fs}=require('./browser.cjs'),b=await launch();
  try{
    const p=await pageFor(b);await p.load(doc);await p.click('#archive');
    const download=p.waitForEvent('download');await p.click('#export');
    const bytes=fs.readFileSync(await (await download).path());
    A.deepEqual(JSON.parse(bytes),doc);A(bytes.length<1048576);
    A.deepEqual(p.errors,[]);await p.context().close();
    const q=await pageFor(b,390,844,true);
    await q.tap('#archive');await q.setInputFiles('#readSave',{name:'book.json',mimeType:'application/json',buffer:bytes});
    A.match(await q.innerText('#box'),/252 \/ 252/);await q.tap('#confirmImport');
    await q.waitForSelector('#export');await q.reload();A.deepEqual(await q.db(),doc);
    await q.tap('#teamBtn');await q.tap('#toChart');A.equal(await q.locator('.recipeGrid .gold').count(),9);
    await q.tap('#nextRecipe');A.equal(await q.locator('.recipeGrid .gold').count(),9);
    await q.tap('#close');await q.tap('#archive');A.equal(await q.locator('[data-log]').count(),12);
    await q.tap('[data-log="0"]');A.equal(await q.locator('.strikeGrid [data-reprise]').count(),8);
    await q.tap('[data-reprise="5"]');await q.tap('#close');await q.tap('#close');
    A.deepEqual(await q.db(),doc);A.deepEqual(q.errors,[]);
    console.log('PASS export from desktop -> restore on mobile, '+bytes.length+' bytes, complete book and replays');
  }finally{await b.close()}
}
