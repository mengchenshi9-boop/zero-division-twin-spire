// A fork and any active link enable a signature finisher. The partner
// recipe works in either direction. Nothing is triggered by simply idling
// a dash/stand/move path, or by selecting and deselecting recipes in pause.
(function(){
'use strict';
const R=globalThis.Resonance||require('./resonance.js');
const {PI,min,max,atan2}=Math,TAU=PI*2;
function matches(g,q){
  const a=g.base.weapon,b=R.paths[g.res.path]?.partner;
  return (q.a===a&&q.b===b)||(q.b===a&&q.a===b);
}
function feed(g,q){
  const r=g.res;
  if(r.fork<0)return;
  r.sync=min(6,r.sync+(matches(g,q)?2:1)+(r.surge===14||r.carry===14?2:0));
}
function trigger(g){
  const r=g.res;
  if(r.sync<6||r.fork<0||g.t<r.burstReady||!r.links.length)return;
  const p=g.p,n=r.path,sp=g.nearest(p,19,-1,true);
  if(!sp)return;
  const {area,delay,ray,slice,snare,flare,snap,offset,chill}=helpers;
  const a=atan2(sp.y-p.y,sp.x-p.x),origin=snap(p),goal=snap(sp);
  const c=g.base.color,old=g.source;
  const tier=Math.max(...r.links.map(q=>R.tier(g,q)));
  const k=(.94+.16*tier)*(g.relay?.87:1),big=3.7+g.area*.46;
  const around=(count,fn)=>{for(let j=0;j<count;j++)fn(a+j*TAU/count,j)};
  const inward=(angle,dist,width,power,col=c,delaySec=.19)=>{
    const from=offset(goal,angle,dist);
    flare(g,from,'prism',1.3,col,.5,{angle});
    delay(g,delaySec,()=>ray(g,from,angle+PI,width,power*k,col,dist+7));
  };
  const shot=(pos,dir,wide=1.5,power=288)=>ray(g,pos,dir,wide,k*power,c,22);
  const track=(wide,power,col=c)=>{
    const target=sp.hp>0?sp:g.nearest(g.p,21,-1,true)||goal;
    const dir=atan2(target.y-g.p.y,target.x-g.p.x);
    ray(g,g.p,dir,wide,k*power,col,22);
  };
  const clock=[6,6,8,7,6,6,8,6,6,7,6,8,7,6,6,7,8,7,6,6,6,6,7,6][n];
  g.source='finale';r.sync=0;r.finals++;r.lastFinal=g.t;r.burstReady=g.t+clock;
  g.event('finisher',p,{index:n,color:c});
  flare(g,goal,'bloom',3.17,c,.57);
  switch(n){
    case 0:
      for(const s of [-1,1]){
        const pos=offset(goal,a+s*PI/2,6);
        slice(g,pos,4,192*k,c,1.33);
        inward(a+s*PI/2,6,2.08,347,'#9eeeff');
      }
      shot(origin,a,2.37,499);
      break;
    case 1:{
      const u=g.dashAngle||0,x=offset(origin,u,5.8);
      track(2.28,278,'#a0efff');
      for(const s of [-1,1]){
        const from=offset(x,u+s*PI/2,5.35),b=u-s*PI/2;
        flare(g,from,'whale',3.14,c,.78,{angle:b});
        delay(g,.2,()=>ray(g,from,b,2.6,k*261,c,12));
      }
      delay(g,.49,()=>slice(g,x,7.3,468*k,'#8cffff',2));
      break;
    }
    case 2:around(3,angle=>{
      const pos=offset(goal,angle,5.2);
      area(g,pos,'turret',1.1,2.6,.54,76*k,{angle:angle+PI,phase:angle});
    });break;
    case 3:
      for(let j=0;j<2;j++)delay(g,j*.36,()=>{
        g.slash(origin,a,TAU,7.8+4*j,k*234,true);
        if(j)around(6,angle=>ray(g,origin,angle,1.19,k*126,c,16));
        flare(g,origin,'seal',6.4+4*j,c,.58,{index:4,angle:a+j});
      });break;
    case 4:
      g.clearBullets(p,14);flare(g,p,'shield',7.6,c,.68);
      around(3,angle=>inward(angle,7.28,1.44,358));break;
    case 5:
      for(const side of [-1,1]){
        const loc=offset(goal,a+PI/2,side*2.72);
        area(g,loc,'shade',4.81,3.05,.42,84*k,{phase:a});
      }break;
    case 6:
      for(let j=0;j<5;j++){
        const loc=offset(goal,a+j*PI/2,j?4.35:0);
        g.warn('star',loc.x,loc.y,3.83,.17+.073*j,178*k,true,true);
      }break;
    case 7:snare(g,goal,9,4.8);slice(g,goal,4.86,166*k,c);around(6,(angle,j)=>inward(angle,8.21,1.04,227,j%2?c:'#ffb6ff',.21+j*.063));break;
    case 8:
      snare(g,goal,11,5.5);
      for(const x of (r.orbit||[origin])){
        const u=atan2(goal.y-x.y,goal.x-x.x);
        shot(x,u,1.28,238);
      }
      delay(g,.29,()=>slice(g,goal,5.21,315*k,c));break;
    case 9:{
      const angle=g.dashAngle||0;
      track(1.9,191,'#ffc594');
      for(let j=0;j<3;j++){
        const point=offset(origin,angle,3.2*j);
        delay(g,.074*j,()=>g.slash(point,angle,4.52,4.3,168*k,true));
      }
      delay(g,.26,()=>ray(g,offset(origin,angle,10.74),angle+PI,1.73,221*k,c,15));break;
    }
    case 10:
      for(const s of [-1,1]){
        const pos=offset(goal,a+PI/2,s*6),dir=a-s*PI/2;
        flare(g,pos,'phoenix',4.55,'#ffab65',.86,{angle:dir});
        delay(g,.19,()=>ray(g,pos,dir,2.65,376*k,'#ff8855',18));
      }
      area(g,goal,'fire',5.78,3.4,.46,97*k);break;
    case 11:
      around(6,(angle,j)=>{const pos=offset(goal,angle,4.3);
        delay(g,.076*j,()=>ray(g,pos,angle+PI,.83,k*114,'#ffb68c',8.6))});
      flare(g,goal,'bloom',5.3,'#ff9570',.62);break;
    case 12:around(8,angle=>g.crossfire(offset(goal,angle,6.29),angle+PI,1,5,113*k,6.2,true,true));break;
    case 13:
      snare(g,goal,14,7.1);flare(g,goal,'lock',6.95,c,1.29);
      for(let j=0;j<3;j++)delay(g,.1+.33*j,()=>{
        snare(g,goal,10,3.3);
        slice(g,goal,7.3-j,492*k,j%2?c:'#ffcb81');
      });break;
    case 14:
      for(let j=0;j<3;j++)delay(g,.26*j,()=>{
        const target=sp.hp>0?sp:g.nearest(g.p,22,-1,true)||goal;
        flare(g,target,'lock',1.73,c,.36);
        ray(g,g.p,atan2(target.y-g.p.y,target.x-g.p.x),.94,103*k,c,23,true);
      });break;
    case 15:
      for(const s of [-1,1])g.fold(offset(origin,a+PI/2,4.73*s),a-s*1.37,10,98*k,6,true,true);
      break;
    case 16:
      for(let j=1;j<=3;j++)area(g,offset(origin,g.lastMove,3.72*j),'ink',big*.9,2.3,.43,48*k);
      slice(g,goal,5.4,250*k,c,1.4);break;
    case 17:
      for(let j=-2;j<=2;j++){
        const at=offset(goal,a+PI/2,3.46*j);
        flare(g,at,'blade',7.5,c,.65,{angle:a+PI});
        shot(offset(at,a,5.45),a+PI,1.88,240);
      }
      snare(g,goal,12,5);slice(g,goal,5.4,204*k,c);break;
    case 18:
      for(let j=-2;j<=2;j++)g.arrow(offset(origin,a+PI/2,j*2.4),a,6,2.1*k,true);break;
    case 19:
      chill(g,goal,8.8,2.3);g.clearBullets(goal,9.6);
      around(6,(angle,j)=>{
        const pos=offset(goal,angle,4.74);
        flare(g,pos,'ice',2.34,'#7cefff',.82);
        delay(g,.26+j*.067,()=>slice(g,pos,4.71,257*k,c,1.34));
      });break;
    case 20:
      for(let row=-1;row<=1;row++)for(let j=-3;j<=3;j++){
        const loc=offset(offset(goal,a,3.76*row),a+PI/2,j*2.99);
        g.warn('moon',loc.x,loc.y,3.12,.44+row*.21+.044*(j+3),252*k,true);
      }break;
    case 21:
      around(6,(angle,j)=>{
        const at=offset(goal,angle,8.12);
        flare(g,at,'jet',1.31,c,.43,{x2:goal.x,y2:goal.y});
        delay(g,.3+.04*j,()=>slice(g,sp.hp>0?sp:(g.nearest(g.p,18,-1,true)||goal),4.57,211*k,c));
      });break;
    case 22:
      g.clearBullets(p,12);
      for(let j=0;j<3;j++)delay(g,.26*j,()=>{
        flare(g,origin,'speaker',5.4+j*3,c,.57);
        slice(g,origin,6.2+j*3,k*265,c);
        if(j===2)track(2.58,348);
      });break;
    case 23:
      around(8,(angle,j)=>inward(angle,10.42,1.04,174,j%2?c:'#ffda86',.06*j));
      slice(g,goal,5.25,188*k,c);p.energy=min(100,p.energy+12);break;
  }
  if(r.surge===14||r.carry===14){
    g.source='surge';slice(g,goal,6.3,377,'#ffd47a');delay(g,.47,()=>slice(g,goal,8.27,496,'#ff975d'));
  }
  g.source=old;
}
let helpers;
const api={matches,feed,trigger,setup:h=>{helpers=h}};
globalThis.Finale=api;
if(typeof module!=='undefined')module.exports=api;
})();
