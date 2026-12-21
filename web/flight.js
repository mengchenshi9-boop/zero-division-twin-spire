// Deterministic 60 Hz tower replay. One module is used in the web build and
// by the ranking service. The server starts from its own previous checkpoint.
(function () {
'use strict';
const {Campaign:C, Concert, Spire, Sim, Forge, Arts}=globalThis;
const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<=n;
function check(ok){if(!ok)throw new RangeError('invalid flight')}
function initial(d,seed,scale){
  check(valid(seed,4294967295)&&valid(scale,Spire.maxScale(d)));
  const roster=Spire.roster(d),config=C.loadout(roster);
  config.depth=0;config.contracts=[];
  const g=new Sim(roster.hero,0,()=>{},config);
  check(Concert.start(g,Concert.config(roster))&&Spire.start(g,{seed,scale}));
  return Spire.checkpoint(g);
}
// The same tower camp must work across a phone, a desktop, and a different
// visitor's trial. No outside talents, saves or items can change the fight.
function load(raw){
  const cp=Spire.normalize(raw);
  check(cp);
  const d=Spire.roster(C.fresh(),cp),config=C.loadout(d);
  Object.assign(config,{bonus:cp.meta,sets:cp.sets,signs:cp.report.signs,gearIds:cp.report.gear,depth:0,contracts:[]});
  const g=new Sim(d.hero,0,()=>{},config);
  check(Concert.start(g,Concert.config(d))&&Spire.start(g,{checkpoint:cp}));
  return g;
}
function cabin(cp,picks){
  const {sky,band,forge}=cp.report;
  return {risk:cp.risk,auto:cp.auto,forms:band.forms,style:band.style,end:forge.end,vow:sky.vow,picks:picks.slice()};
}
function options(opts){
  const {risk,auto,forms,style,end,vow,picks}=opts||{};
  check(typeof risk==='boolean'&&typeof auto==='boolean'&&Array.isArray(forms)&&forms.length===2&&forms.every(i=>valid(i,5)));
  check(valid(style,2)&&valid(end,4)&&[1,2].includes(vow));
  check(Array.isArray(picks)&&picks.length<=24&&picks.every(i=>valid(i,3)));
  return {risk,auto,forms,style,end,vow,picks};
}
function prepare(previous,settings){
  const g=load(previous),o=options(settings);
  for(const n of o.picks)check(n===3?Spire.reroll(g):Spire.choose(g,n));
  check(!g.tower.pick);
  g.tower.risk=o.risk;g.band.auto=o.auto;g.band.forge.vow=o.vow;
  check(Forge.tune(g,o.forms,o.style,o.end));
  return Spire.checkpoint(g);
}
function begin(cp,emit){
  const g=load(cp);
  if(emit)g.emit=emit;
  check(Spire.enter(g));
  return g;
}
// Four bytes per run of identical controls. Flags are sampled after pausing,
// so a change to automatic joint attacks is replayed on the right frame.
function recorder(settings){
  const bytes=[],wires=[];
  let frames=0;
  const axis=v=>Math.round(127*Math.max(-1,Math.min(1,v||0)))+127;
  return {
    wire(id,slot){wires.push([frames,id,slot])},
    input(g,p){
      const x=axis(p.x),y=axis(p.y);
      const flags=(p.dash?1:0)|(p.ult?2:0)|(p.tag?4:0)|(p.joint?8:0)|(g.band.auto?16:0);
      const i=bytes.length-4;
      if(i>=0&&bytes[i]<255&&bytes[i+1]===x&&bytes[i+2]===y&&bytes[i+3]===flags)bytes[i]++;
      else bytes.push(1,x,y,flags);
      frames++;p.x=(x-127)/127;p.y=(y-127)/127;
      return p;
    },
    finish(){return {settings,tape:btoa(String.fromCharCode(...bytes)),wires}}
  };
}
function clean(packet){
  const {tape,wires}=packet||{};
  check(typeof tape==='string'&&tape.length>0&&tape.length<=48800&&tape.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(tape));
  let at=0;
  check(Array.isArray(wires)&&wires.length<=80);
  for(const w of wires){
    check(Array.isArray(w)&&w.length===3&&valid(w[0],9100)&&w[0]>=at&&valid(w[1],109)&&valid(w[2],1));at=w[0];
  }
  return {settings:options(packet.settings),tape,wires};
}
function driver(packet){
  const {tape,wires}=clean(packet),data=atob(tape);
  check(data.length%4===0);
  let ticks=0;
  for(let i=0;i<data.length;i+=4){
    const count=data.charCodeAt(i);
    check(count&&data.charCodeAt(i+1)<255&&data.charCodeAt(i+2)<255&&data.charCodeAt(i+3)<32);
    ticks+=count;
  }
  check(ticks>0&&ticks<=9100);
  let frame=0,pos=0,left=0,wi=0,x=0,y=0,flags=0;
  return {
    ticks,get frame(){return frame},
    read(g){
      check(frame<ticks&&g.state==='play');
      while(wires[wi]?.[0]===frame){
        const [,id,slot]=wires[wi++];check(Arts.rewire(g,id,slot));
      }
      if(!left){
        left=data.charCodeAt(pos++);x=(data.charCodeAt(pos++)-127)/127;y=(data.charCodeAt(pos++)-127)/127;
        flags=data.charCodeAt(pos++);
      }
      left--;frame++;g.band.auto=!!(flags&16);
      return {x,y,dash:!!(flags&1),ult:!!(flags&2),tag:!!(flags&4),joint:!!(flags&8)};
    },
    done(){return frame===ticks&&wi===wires.length}
  };
}
function verify(previous,raw){
  const packet=clean(raw),play=driver(packet),cp=prepare(previous,packet.settings),g=begin(cp);
  check(play.ticks<=Math.ceil((g.tower.room.cap+3)*60));
  while(g.state==='play'&&play.frame<play.ticks)g.step(1/60,play.read(g));
  const t=g.tower;
  check(play.done()&&(g.state==='camp'||g.state==='win')&&
    (t.hidden?previous.won===30:t.won===previous.won+1));
  const next=Spire.checkpoint(g),frames=Math.round(t.elapsed*60);
  check(frames===previous.frames+play.ticks);
  return {
    cp,packet,next,frames,seq:t.won+Number(t.hidden),points:t.points,scale:t.scale,
    stars:t.stars,pair:g.band.key,team:g.band.team.slice(),ticks:play.ticks,seed:t.seed
  };
}
const flight={initial,load,options,begin,prepare,cabin,recorder,clean,driver,verify};
if(typeof module!=='undefined'&&module.exports)module.exports=flight;
else globalThis.TowerFlight=flight;
})();
