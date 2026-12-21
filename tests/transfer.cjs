'use strict';
// Optional cross-release test. Pass the previously distributed 3.0 HTML path.
// Uses disposable contexts and the actual export/import dialogs in both files.
const {launch,pageFor,fs,path,root}=require('./browser.cjs');
const A=require('node:assert/strict'),{pathToFileURL}=require('node:url'),C=require('../src/campaign.js');
const source=path.resolve(process.argv[2]||path.join(root,'../零域战姬-界域远征.html'));
const {veteran}=require('./court.cjs');
const read=async p=>{
  const dl=p.waitForEvent('download');await p.click('#export');
  const file=await dl;return fs.readFileSync(await file.path());
};
const use=async(p,bytes,confirm=true)=>{
  await p.setInputFiles('#readSave',{name:'backup.json',mimeType:'application/json',buffer:bytes});
  await p.click(confirm?'#confirmImport':'#cancelImport');await p.waitForSelector('#export');
};
const fields=['coins','metal','hero','stage','gear','wear','stars','xp','clears','meta','runs','signs','plans','badges','record'];
(async()=>{
  if(!fs.existsSync(source))throw Error('Provide the 3.0 HTML as first argument');
  const browser=await launch();
  try{
    const old=await browser.newPage({offline:true,acceptDownloads:true}),errors=[];
    old.on('pageerror',e=>errors.push(e.message));
    const v=veteran(5);delete v.vault;v.schema=3;v.coins=5638;v.metal=327;v.stage=3;v.mute=true;v.runs=19;v.wins=16;v.badges=[0,1,2,3];v.plans=[{wear:v.wear.slice(),signs:v.signs.slice()}];
    await old.goto(pathToFileURL(source).href);
    await old.evaluate(d=>localStorage.setItem('zero-division.expedition.v3',JSON.stringify(d)),v);await old.reload();
    await old.click('#archive');const bytes=await read(old),before=JSON.parse(bytes);
    A.equal(before.schema,3);A.equal(before.coins,v.coins);A.equal(before.stars.length,8);A(before.plans[0]);A.deepEqual(errors,[]);
    await old.context().close();
    const p=await pageFor(browser,1366,768,false),blank=await p.db();
    await p.click('#archive');await use(p,bytes,false);A.deepEqual(await p.db(),blank);
    await use(p,bytes);
    const converted=await p.db();
    A.equal(converted.schema,7);A.equal(converted.vault.book.length,110);
    for(const key of fields)A.deepEqual(converted[key],before[key],key);
    await p.reload();A.deepEqual(await p.db(),converted);
    await p.click('#archive');const convertedBytes=await read(p);
    A.deepEqual(JSON.parse(convertedBytes),converted);A.deepEqual(p.errors,[]);
    await p.context().close();
    const now=await pageFor(browser,390,844,true);
    await now.tap('#archive');await use(now,convertedBytes);await now.reload();
    A.deepEqual(await now.db(),converted);
    A.deepEqual(now.errors,[]);
    console.log('PASS offline 3.0 HTML to 7.0 HTML:',fields.length,'fields match,',Object.keys(converted.gear).length,'items,',C.totalStars(converted),'stars, cancel, export, reimport on mobile, reload');
  }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,980));process.exitCode=1});
