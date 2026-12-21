'use strict';
// Exercise both the file picker and the storage fallback in disposable offline contexts.
const {launch,pageFor,fs,path,root,key}=require('./browser.cjs'), {master}=require('./res-gallery.cjs');
const A=require('node:assert/strict'),{pathToFileURL}=require('node:url'),C=require('../src/campaign.js');
const source=path.resolve(process.argv[2]||path.join(root,'../零域战姬-双星共铸.html'));
const oldKey='zero-division.forge.v6';
const exportSave=async p=>{
 const event=p.waitForEvent('download');await p.click('#export');
 const d=await event;return fs.readFileSync(await d.path());
};
const restore=async(p,bytes,ok=true)=>{
 await p.setInputFiles('#readSave',{name:'origin.json',mimeType:'application/json',buffer:bytes});await p.click(ok?'#confirmImport':'#cancelImport');await p.waitForSelector('#export');
};
(async()=>{
 if(!fs.existsSync(source))throw Error('Need previously released 6.0 game HTML');
 const b=await launch();
 try{
  const p=await b.newPage({offline:true,acceptDownloads:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  const v=master(5);v.schema=6;delete v.sky;v.forge.pages.fill(3,198,207);v.forge.octave[22]=8;v.forge.unlocks[22]=7;v.forge.ends[22]=3;v.forge.routes[22]=[4,5];v.forge.gear[0]=3;v.band.enabled=true;v.band.auto=true;v.band.mate=4;v.band.best[22]=19;v.band.routes[4]=5;v.band.presets[22]=1;v.band.seals[22]=15;v.band.clears[22]=8;v.band.casts[22]=105;v.band.rounds[22]=16;v.mute=true;v.vault.chords=[0,26,79];v.vault.chordTarget=14;v.vault.relay.stars[22]=7;v.vault.relay.best[22]=8350;v.vault.relay.wins=1;v.vault.builds[16]={side:1,wear:v.wear.slice(),signs:v.signs.slice(),echo:13,target:2};
  v.runs=161;v.wins=118;v.stars.fill(7);v.coins=9688;v.metal=673;v.vault.challenges=147;v.badges=[0,7,14];
  await p.goto(pathToFileURL(source).href);await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[oldKey,v]);await p.reload();
  await p.click('#archive');const bytes=await exportSave(p),before=JSON.parse(bytes);
  A.equal(before.coins,v.coins);A.equal(before.vault.relay.stars[22],7);A.equal(before.schema,6);A.deepEqual(errors,[]);await p.context().close();
  const fresh=await pageFor(b);const blank=await fresh.db();
  await fresh.click('#archive');await restore(fresh,bytes,false);A.deepEqual(await fresh.db(),blank);
  await restore(fresh,bytes);const d=await fresh.db();A.deepEqual(d,C.normalize(before));A.equal(d.schema,7);
  for(const k of ['coins','metal','stars','hardWins','signs','xp','meta','gear','wear','plans','vault','badges','stage','wins','runs','bestDepth','selectedDepth','band'])A.deepEqual(d[k],before[k],k);
  A.equal(d.sky.xp[22],48);A.deepEqual(d.forge,before.forge);A(d.band.enabled);A.equal(d.band.casts[22],105);A.equal(d.forge.gear.filter(Boolean).length,4);A.equal(d.band.mate,4);await fresh.click('#close');await fresh.click('#teamBtn');await fresh.click('#toGear');await fresh.click('[data-equip="1"]');await fresh.click('#buyDuo');await fresh.click('#wearDuo');await fresh.click('#forgeSave');
  await fresh.reload();const ready=await fresh.db();A.equal(ready.band.enabled,true);A.equal(ready.band.auto,true);A.equal(ready.forge.gear[1],1);A.equal(ready.forge.kits[22].wear[0],1);A.equal(ready.forge.ore,0);
  await fresh.click('#archive');const newBytes=await exportSave(fresh);A.deepEqual(JSON.parse(newBytes),ready);A.deepEqual(fresh.errors,[]);await fresh.context().close();
  const alt=await pageFor(b,390,844,true);
  await alt.evaluate(([old,newKey,v])=>{localStorage.removeItem(newKey);localStorage.setItem(old,JSON.stringify(v))},[oldKey,key,before]);
  await alt.reload();A.deepEqual(await alt.db(),d);A.deepEqual(await alt.evaluate(k=>JSON.parse(localStorage.getItem(k)),oldKey),before);
  await alt.tap('#archive');await restore(alt,newBytes);await alt.reload();A.deepEqual(await alt.db(),ready);
  A.deepEqual(await alt.evaluate(k=>JSON.parse(localStorage.getItem(k)),oldKey),before);
  A.deepEqual(alt.errors,[]);console.log('PASS released v6 -> v7, restore dialog, same storage fallback, v7 priority, previous storage untouched, export, phone import, reload, equipment, 24 stars, resonance, relay and team');
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1240));process.exitCode=1});
