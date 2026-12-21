/* Offline Crown practice. The driver can ONLY return input; all damage, timing,
   equipment and stage rules are shared with ordinary Crown challenges. */
(function(){
'use strict';
const C=globalThis.Campaign||require('./campaign.js');
const R=globalThis.Resonance||require('./resonance.js');
const T=globalThis.Relay||require('./relay.js');
function plan(id,tier){
  if(!Number.isInteger(id)||!R.paths[id]||!Number.isInteger(tier)||tier<0||tier>=3)return null;
  const hero=R.paths[id].hero;
  const style=tier!==2?0:id===5?2:[0,1,6,9,12,17,18,20].includes(id)?1:0;
  const [source,a,b,spin,radius]=[
    [23,'missile','nova',1.09,2.1],
    [4,'twin','nova',1.29,1.8],
    [4,'missile','twin',-1.71,1.69]
  ][style];
  const echo=R.paths[source].hero===hero?(hero===1?23:4):source;
  const side=+(tier===1&&id===1||tier===2&&[1,5,8,15,16].includes(id));
  return {id,hero,tier,side,style,echo,pair:R.find(a,b).id,spin,radius,wear:[12,13,14,15],mod:7,signs:[4,5,6]};
}
function profile(spec){
  const d=C.fresh(),h=spec.hero;
  d.hero=h;d.clears.fill(1);d.stars.fill(7);d.xp[h]=C.threshold(10);
  d.meta=Object.fromEntries(C.TALENTS.map(t=>[t.id,t.max]));
  d.vault.paths[spec.echo]=3;d.vault.echo[h]=spec.echo;d.vault.targets[h]=spec.pair;
  d.wear=spec.wear.slice();d.signs=spec.signs.slice();
  for(const k of d.wear)d.gear[k]={rank:3,lv:8,mod:spec.mod};
  for(let i=0;i<spec.tier;i++)d.vault.stars[spec.id*3+i]=1;
  return d;
}
function config(spec){return {...C.loadout(profile(spec)),random:T.random(152)}}
function start(g,spec,manual=false){
  if(!spec||spec.hero!==g.hero)return false;
  if(!globalThis.Court.start(g,spec.id,spec.side,spec.tier,spec.pair))return false;
  g.trial=true;g.endlessStart=0;
  g.coach={spec,auto:!manual,angle:0,manual:manual?0:-1,move:null};
  return true;
}
function drive(g){
  const track=g.coach,c=g.duel,b=g.boss,p=g.p;
  const {id,spin,radius}=track.spec;
  const dist=o=>Math.hypot(p.x-o.x,p.y-o.y);
  const spot=c.locked?c.sigil.filter(j=>!j.lit).sort((x,y)=>dist(x)-dist(y))[0]:null;
  let x,y,dash=false,ult=false;
  if(spot){
    x=spot.x-p.x;y=spot.y-p.y;
    dash=dist(spot)>4.18&&!p.dashCd;
    track.angle=Math.atan2(p.y-b.y,p.x-b.x);
  }else{
    ult=p.energy>=100;
    track.angle+=spin/60;
    const reach=3.7*radius;
    x=b.x+reach*Math.cos(track.angle)-p.x;y=b.y+reach*Math.sin(track.angle)-p.y;
    const quick=[1,5,9,14].includes(id);
    if(!p.dashCd&&((quick&&p.inv>.7)||p.inv<=.10&&g.fields.some(f=>f.age>f.wait-.12&&f.age<f.wait+.18&&f.type==='line'))){
      dash=true;
      if(quick&&p.inv>.7&&dist(b)>3.4){x=b.x-p.x;y=b.y-p.y}
    }
  }
  return track.move={x,y,dash,ult};
}
const api={plan,profile,config,start,drive};globalThis.Coach=api;
if(typeof module!=='undefined')module.exports=api;
})();