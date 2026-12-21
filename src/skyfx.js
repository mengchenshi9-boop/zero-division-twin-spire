// Perspective-projected strokes for the pair codas and the trail to the
// next island. All timing is in simulation seconds, including slow motion.
(function(){
'use strict';
const {sin,cos,atan2,PI,min,max,hypot}=Math,T=PI*2;
const sigils=[
 [8,1,0],[3,2,1],[4,0,2],[9,2,3],[5,1,4],[3,1,5],[4,1,6],
 [3,1,7],[6,1,0],[4,1,7],[8,3,4],[2,1,5],[6,1,6],[6,1,4],
 [2,1,1],[5,2,7],[4,1,5],[8,3,6],[4,1,2],[6,1,4],[5,2,2],
 [2,1,6],[6,1,4],[3,1,5],[7,2,3],[6,2,0],[2,1,1],[7,1,6]
];
function draw(v,fx){
  const {c,X,Y,u,fy,t,ring,glow,flare,line,sim,px,py,w,h}=v;
  const gold='#ffdc78',ice='#c2f8ff',white='#fff';
  c.save();
  if(sim.tower?.target){
    const q=sim.tower.target,x=X(q.x),y=Y(q.y),a=atan2(y-py,x-px),l=2.25*u;
    const d=hypot(x-px,y-py);
    ring(x,y,l,gold,u*.086,.86,fy,0,T,.1);
    for(let j=0;j<4;j++){
      const b=j*PI*.5+t*.98;
      ring(x,y,l*.85,white,u*.05,.9,fy,b,b+.65);
      flare(x+l*cos(b),y+l*fy*sin(b),.43*u,gold,.9,b);
    }
    const top=y-u*(1.5+sin(t*4)*.14);
    glow(x,top,1.5*u,gold,.64);flare(x,top,.91*u,white,1);
    if(d>u*2.55){
      for(let j=0;j<3;j++){
        const n=u*(1.14+j*.48+(t*1.83%1)*.45),p=px+cos(a)*n,z=py+sin(a)*n;
        for(const k of [-1,1])line(p,z,p-cos(a+k*.76)*u*.41,z-sin(a+k*.76)*u*.41,u*.085,gold,.95);
      }
      if(x<0||x>w||y<0||y>h)flare(min(w-24,max(24,x)),min(h-24,max(24,y)),.61*u,gold,1);
    }
  }
  if(sim.tower?.room?.id===3){
    const b=sim.band;
    for(let j=0;j<2;j++){
      const x=px+u*(j?1.18:-1.18),y=py-u*1.9,lit=b.byHero[j]>sim.tower.by[j],tone=sim.constructor.heroes[b.team[j]].color;
      ring(x,y,u*.35,tone,u*.054,.86,1,0,T,lit?.64:.08);
      if(lit)flare(x,y,.44*u,white,.88);
    }
  }
  c.globalCompositeOperation='lighter';
  for(const e of [fx.temper,fx.vow,fx.ode]){
    if(!e)continue;
    const ode=e.end===4,elapsed=t-e.born,life=elapsed/(ode?1.31:.72);
    if(life<0||life>=1)continue;
    const x=X(e.x),y=Y(e.y,.4),col=e.color,f=min(1,life*13,(1-life)*2.4),alt=e.base||gold;
    if(!ode){
      const r=(e.base?3.1:2.24)*u*(.36+life);
      for(let j=0;j<4;j++){
        const b=PI/2*j+life*2.7;
        ring(x,y,r,j%2?alt:col,u*.09,f*.83,fy,b,b+.9);
        flare(x+cos(b)*r,y+sin(b)*r*fy,.38*u,j%2?alt:col,f,b);
      }
      if(e.echo){
        for(let j=0;j<7;j++){
          const a=j*T/7-life*.72,b=a+T/14;
          const h=r*1.43;
          const ax=x+cos(a)*h,ay=y+sin(a)*h*fy;
          const bx=x+cos(b)*r,by=y+sin(b)*r*fy;
          line(ax,ay,bx,by,u*.076,gold,f);
          line(bx,by,x+cos(a+T/7)*h,y+sin(a+T/7)*h*fy,u*.076,gold,f);
          flare(ax,ay,u*.43,gold,f,a);
        }
      }
      if(!fx.reduce&&e.base)ring(x,y,r*.78,white,u*.041,f*.62);
      continue;
    }
    const k=e.key,[n,skip,shape]=sigils[k],r=u*(3.12+2.48*(1-(1-life)**4)),a=e.angle+life*(k%2?-1:1)*(shape===3?4.25:1.42);
    const v2=sim.constructor.heroes[Pledge.list[k].pair[1]].color;
    const pt=(ang,d=1,z=0)=>[x+cos(ang)*r*d,y+sin(ang)*r*d*fy-u*z];
    const edge=(b,i)=>i%2?v2:col;
    const radius=f*(.82+.18*sin(life*12));
    glow(x,y,r*.68,col,.25*f);
    ring(x,y,r,col,u*.078,f*.73,fy);
    ring(x,y,r*.87,v2,u*.037,f*.87,fy);
    for(let i=0;i<n;i++){
      const b=a+i*T/n,hue=edge(b,i),z=.29*sin(elapsed*6+i);
      const p=pt(b),tip=pt(b,.88,z);
      if(skip)line(...p,...pt(b+T*skip/n),u*.051,hue,f*.69);
      flare(...p,u*.44,hue,f,b);
      if(fx.reduce)continue;
      switch(shape){
        case 0:{
          const bend=.65*sin(life*PI);
          ring(x,y,r*.73,hue,u*.21,radius*.79,fy,b,b+.76);
          ring(x,y,r*.69,white,u*.054,radius,fy,b+.1,b+.62);
          line(...pt(b-.07,.81),...pt(b+bend,.28),u*.116,hue,f);break;
        }
        case 1:{
          const s=pt(b,1.12-life*.78,z);glow(...s,1.96*u,hue,radius*.72);
          ring(...s,.56*u,col,.12*u,f,1);
          ring(...s,.86*u,white,.068*u,f,.46);
          flare(...s,.52*u,white,f,b);break;
        }
        case 2:{
          for(const d of [-1,1])line(...pt(b+.059*d,.97),...pt(b+PI,.67),u*.113,hue,f);
          line(...pt(b,.86),...pt(b+PI,.4),u*.06,white,f);break;
        }
        case 3:
          for(let j=0;j<7;j++)line(...pt(b+j*.25,1-j*.11),...pt(b+(j+1)*.25,.89-j*.11),.11*u,hue,radius);break;
        case 4:{
          const d=1.35-((life+i*.067)%1)*1.6;
          const head=pt(b,d-.21,z+.68),tail=pt(b,d+.27,z+.84);
          line(...head,...tail,.14*u,white,f);
          for(const s of [-1,1]){
            const wing=pt(b+s*.46,d+.11,z+1.08+.46*sin(i+t*16));
            line(...wing,...head,.144*u,hue,f);line(...wing,...tail,.062*u,white,f);
          }
          break;
        }
        case 5:
          ring(x,y,r*.61,hue,.195*u,radius*.76,fy,b,b+1.11);
          line(...pt(b,.91),...pt(b+PI,1.21),.12*u,hue,f);
          for(const s of [-1,1])line(...pt(b+PI,1.21),...pt(b+PI+.11*s,.98),.12*u,white,f);
          break;
        case 6:
          ring(x,y,r*(.23+.66*(life*2%1)),hue,.133*u,f*.87,fy,b,b+T/n*.79);
          line(...tip,...pt(b,.89,1.25+sin(i+life*10)),.21*u,col,f*.71);break;
        case 7:
          for(const s of [-1,1]){
            line(...pt(b,.62),...pt(b+s*.21,.93),u*.086,hue,f);
            line(...pt(b,1.21),...pt(b+s*.21,.93),u*.086,white,f);
          }
          glow(...tip,.64*u,hue,radius*.5);break;
      }
    }
    if(!fx.reduce)for(let i=0;i<24;i++){
      const b=a+T*i/24,delta=(t*1.12+i*.267)%1;
      flare(...pt(b,.61+delta*.54,delta*2),u*(i%3?.14:.31),i%3?ice:gold,f*(1-delta*.55),b);
    }
  }
  c.restore();
}
globalThis.SkyFX={draw};
})();
