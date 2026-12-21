'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=name=>fs.readFileSync('web/'+name,'utf8');
exports.styles=css=>css+'\n'+read('online.css');
exports.script=function(code){
  function hook(part,replacement,n=1){
    assert.equal(code.split(part).length-1,n,'Update online hook: '+part.slice(0,120));
    code=code.replaceAll(part,()=>replacement);
  }
  hook("const C=Campaign,key='zero-division.sky.v7';","const C=Campaign,key='zero-division.sky.v7';\nlet online=null;");
  hook("function save(){if(corrupt)return;","function save(){if(online?.save())return;if(corrupt)return;");
  hook("syncMenu();select(db.hero,false);audio.mode('menu');","syncMenu();select(db.hero,false);audio.mode('menu');online?.home();");
  hook("syncSound();fullBtn();el('resume')","syncSound();fullBtn();online?.pause();el('resume')");
  hook("x:e.clientX,y:e.clientY,","...playScreen.point(e),",2);
  hook("const dx=e.clientX-grab.x,dy=e.clientY-grab.y;","const pt=playScreen.point(e),dx=pt.x-grab.x,dy=pt.y-grab.y;");
  hook("const x=e.clientX-stick.x,y=e.clientY-stick.y,","const pos=playScreen.point(e),x=pos.x-stick.x,y=pos.y-stick.y,");
  hook("if(e.ctrlKey||e.altKey||e.metaKey)return;","if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select'))return;\n  if(online?.key(e))return;");
  hook("if(paused||!sim||id==='joint'", "if(online?.watching()||paused||!sim||id==='joint'");
  hook("if(paused||e.target.closest('button'))return;","if(online?.watching()||paused||e.target.closest('button'))return;");
  hook("if(!Arts.rewire(sim,sel.id,slot))return;","if(!Arts.rewire(sim,sel.id,slot))return;online?.wire(sel.id,slot);");
  hook("if(Spire.reroll(g)){audio.sfx","if(Spire.reroll(g)){online?.chosen(3);audio.sfx");
  hook("if(Spire.choose(g,+s)){audio.sfx","if(Spire.choose(g,+s)){online?.chosen(+s);audio.sfx");
  hook("if(tower){refreshBuild();render(0);audio.sfx('start');towerCamp();return}",
    "if(tower){online?.start(skyTicket);refreshBuild();render(0);audio.sfx('start');if(!online?.demo())towerCamp();return}");
  hook("click('towerShelf',()=>towerArchive());","online?.lobby();click('towerShelf',()=>towerArchive());");
  hook("if(!Spire.enter(g))return;","if(!online.enter(g))return;");
  hook("sim.step(1/60,input);","online.step(input);");
  hook("if(sim.state==='camp'){towerCamp();return}","if(sim.tower&&sim.state!=='play'&&online.arrive())return;\n  if(sim.state==='camp'){towerCamp();return}");
  hook("if(ended)return;\n  paused=ended=true;","if(ended)return;\n  if(online?.finish(quit))return;\n  paused=ended=true;");
  hook("if(!sim||sim.state!=='play'||ended)return;","if(!sim||sim.state!=='play'||ended)return;\n  if(online?.demoPause())return;");
  hook("click('inspectPack',()=>towerArchive(t));click('home',home);","online?.result();click('inspectPack',()=>towerArchive(t));click('home',home);");
  hook("click('campHome',()=>{towerSave();", "online?.camp();click('campHome',()=>{towerSave();");
  hook("db=d;corrupt=false;gearState.id=0;", "online?.beforeImport();db=d;corrupt=false;gearState.id=0;");
  hook("savable?'本机自动保存。", "online?.account()?'云存档已开启。导入后会同步至此账号，并在云端保留替换前的备份。':savable?'本机自动保存。");
  hook("if(sim.t>1&&scale>.72){","if(online?.watching())elapsed+=wall*(online.speed()-1);\n  if(sim.t>1&&scale>.72){");
  hook("const audio=new Sound(), heroes=Sim.heroes;",read('flight.js')+"\nconst audio=new Sound(), heroes=Sim.heroes;");
  const marker="field.addEventListener('webglcontextrestored',()=>{size();toast('画面已恢复，可继续作战')});";
  hook(marker,marker+'\n'+['screen','sync','account','board','climb','online'].map(f=>read(f+'.js')).join('\n'));
  return code;
};
