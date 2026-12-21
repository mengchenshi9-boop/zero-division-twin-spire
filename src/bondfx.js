// The geometry follows the simulation lock, independent of the HUD cut-in.
// A compact two-tone motif at each end combines the emblems of both pilots.
const BondFX=(()=>{
const {PI,sin,cos,min,max}=Math,TAU=2*PI,gold='#ffde84',white='#fffbed';
const durations=[1.64,1.53,1.13,1.6,1.32,1.51,1.44,1.41,1.79,1.64,1.84,1.35,1.42,1.51,1.52,1.52,1.92,1.76,1.4,1.78,1.65,1.7,2.12,1.63,1.64,1.87,1.62,1.6];
// Each row selects a separate motion, lobe count and world radius.
const glyphs=[
 [0,7,6.9],[1,3,7.7],[2,2,8.3],[3,3,8.9],[2,3,7.7],[1,5,9.7],[4,4,10.7],
 [1,6,7.2],[0,4,6.9],[3,2,8],[0,6,7.2],[1,4,7],[4,3,9.7],[2,5,8.7],
 [0,2,8.4],[1,5,6.6],[5,2,8.1],[4,8,8.8],[3,4,7.9],[5,4,7.5],[2,5,7.7],
 [4,7,8.3],[0,8,8.22],[3,6,8.8],[4,4,8.8],[0,8,5.84],[5,2,6.2],[2,7,8.9]
];
// World-space strands land on the same three points as the attack. The shortest
// casts still keep their reply seal until the delayed finishing impact resolves.
// Draw the main path once at the lock and the reserve at each delayed impact.
// Local coordinates face the actual attack. All strokes use the battle camera.
function insignia(v,form,id,x,y,k,angle,phase,partner,budget){
 const {c,u,fy}=v,h=phase;
 if(h<=0||h>=1)return;
 const a=min(1,h*5.8,(1-h)*3.4)*budget*(partner?.78:1);
 const fork=partner?form.b:form.a,sg=fork===1?-1:1;
 const n=h*h*(3-2*h),p=sin(PI*h),z=k*u*(.65+.34*p+.075*(form.rank||0));
 const tint=Resonance.colors[partner?form.mate:form.main],alt=Resonance.colors[partner?form.main:form.mate];
 const light=partner?white:gold,dark='#111433',tau=TAU;
 c.save();c.translate(x,y);c.scale(z,z*fy);c.rotate(angle);
 c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
 const ink=(col,w,t)=>{c.globalAlpha=a*t;c.lineWidth=w;c.strokeStyle=col;c.stroke()};
 const paint=(col,t)=>{c.globalAlpha=t*a;c.fillStyle=col;c.fill()};
 const path=arr=>{c.beginPath();c.moveTo(arr[0],arr[1]);for(let j=2;j<arr.length;j+=2)c.lineTo(arr[j],arr[j+1])};
 const stroke=(arr,col=tint,w=.026,t=1)=>{path(arr);ink(col,w,t)};
 const shape=(arr,col=tint,t=.98,outline=white,w=.014)=>{
   path(arr);c.closePath();paint(col,t);if(w)ink(outline,w,.91);
 };
 const arc=(x,y,r,from=0,to=tau,col=tint,w=.023,t=1)=>{
   c.beginPath();c.arc(x,y,r,from,to);ink(col,w,t);
 };
 const orbit=(count,theta,draw)=>{
   for(let i=0;i<count;i++){
     c.save();c.rotate(theta+tau*i/count);draw(i);c.restore();
   }
 };
 const mirror=fn=>{c.save();fn(1);c.scale(1,-1);fn(-1);c.restore()};
 const shard=(x,y,r,col=tint)=>shape([x+r,y,x,y-r*.28,x-r*.8,y,x,y+r*.28],col,.86,white,.012);
 const blade=(x,y,theta,r)=>{
   c.save();c.translate(x,y);c.rotate(theta);c.scale(r,r);
   c.beginPath();c.moveTo(-.72,-.02);c.quadraticCurveTo(.14,-.27,.78,-.35);c.quadraticCurveTo(.23,.06,-.72,-.02);
   paint(tint,.84);ink(white,.014,.94);c.restore();
 };
 const poly=(sides,r,offset=0)=>Array.from({length:sides},(_,i)=>[r*cos(offset+i*tau/sides),r*sin(offset+i*tau/sides)]).flat();
 switch(id){
 case 0:{ // accelerator rails
   const m=-1.22+2.5*n;
   mirror(()=>{
     stroke([-1.18,.15,1.23,.15],tint,.054,.84);
     stroke([-1,.19,1.12,.19],white,.017);
     for(let j=0;j<4;j++){const x=-.94+j*.56;stroke([x,.21,x+.21,.21,x+.37,.38],light,.033,.85)}
   });
   shard(m,0,.47,white);shard(m-.24,0,.34,alt);break;
 }
 case 1:{ // wave crests
   for(let j=0;j<3;j++){
     const x=n*1.4-1.04+j*.42;
     c.beginPath();c.moveTo(x-.48,-.81);c.quadraticCurveTo(x+.82,.04,x-.47,.81);
     c.bezierCurveTo(x-.12,.47,x+.16,.02,x-.48,-.81);paint(j===1?white:tint,.73);ink(tint,.016,.96);
   }
   break;
 }
 case 2: // levitating turrets
   arc(0,0,.84,0,tau,tint,.012);
   orbit(3,n*sg*1.83,()=>{
     c.translate(.84,0);shape(poly(6,.21),dark,.85,tint,.029);stroke([-.18,0,-.78,0],white,.033,.86);
     shape([-.32,0,.11,.08,.04,0,.11,-.08],tint);
   });break;
 case 3:
   orbit(fork===1?6:4,sg*5*n,()=>{
     arc(0,0,.83,.2,1.12,tint,.043,.76);blade(.85,0,PI*.6,.66);
   });break;
 case 4: // segmented mirror
   shape(poly(6,.84),tint,.11,tint,.044);shape(poly(6,.72),dark,.15,white,.013);
   orbit(6,0,()=>{stroke([.53,0,.83,0,.93,-.08],light,.018);shard(.98,0,.112)});
   break;
 case 5:
   for(let j=-1;j<=1;j++){const y=j*.53;blade(0,y,-.52+n*.51,.96);blade(-.11,y+.13,-.52+n*.51,.72)}
   break;
 case 6:
   c.rotate(-.94-angle);
   orbit(3,.31,()=>{
     const x=.73-.67*n;
     shape([x-.21,0,x+.17,-.19,x+1.1,-.27,x+.31,.08,x+.89,.33,x+.11,.24],'#ff8944',.72,light);
     shape([x-.19,0,x,.18,x+.22,0,x,-.15],white,.93,tint);arc(x,0,.32,1,5,tint,.023);
   });break;
 case 7:
   orbit(3,n*sg*1.19,()=>{shape([.22,0,.65,-.44,1.05,0,.65,.27],tint,.38);stroke([.22,0,1.05,0,.65,-.44,.65,.27],light,.019)});
   break;
 case 8:
   orbit(2,n*sg*3.55,()=>{
     arc(0,0,.78,0,2.66,alt,.022);arc(0,0,.82,.21,2.27,tint,.048,.95);
     c.translate(.78,0);shape(poly(5,.24),tint);c.rotate(n*6);shard(0,0,.42,white);
   });break;
 case 9:
   c.rotate(-.64*sg);blade(0,.17,.03,1.77);
   stroke([-1.11,.23,1.33,-.36],tint,.078,.8);stroke([-.95,.19,1.33,-.36],white,.019);
   shape([-.51,.28,.49,-.45,.16,-.02,-.24,.32],light);break;
 case 10:
   mirror(()=>{for(let i=0;i<5;i++){
     c.save();c.rotate(.12*i);
     const w=.86+.37*p-.11*i;
     shape([.21,.01,-.14,.2,-w,.67+.5*p,-.39,.19],i%2?light:tint,.88);c.restore();
   }});shard(.31,0,.68,white);break;
 case 11:
   orbit(8,h*sg*.79,i=>{
     c.beginPath();c.moveTo(.07,0);c.quadraticCurveTo(.51,.37,.89,0);c.quadraticCurveTo(.56,-.37,.07,0);
     paint(i%2?tint:'#ff6052',.42);ink(light,.017,.86);
     if(i%2===0)shard(.67,0,.52,white);
   });break;
 case 12: // jagged conduction
   orbit(3,sg*n*2.22,()=>{
     const coords=[0,0,.39,-.19,.32,.03,.7,.11,.62,.23,1.13,.05];
     stroke(coords,tint,.083,.85);stroke(coords,white,.021);shard(1.11,.04,.18);
   });break;
 case 13:{
   const r=.38+.095*p;
   orbit(3,sg*n*4.27,i=>{
     c.beginPath();c.moveTo(1.33,0);c.bezierCurveTo(.66,-.92,-.55,-.31,-.12,.27);
     c.quadraticCurveTo(.11,-.49,1.33,0);paint(i===1?alt:tint,.76);ink(white,.012,.97);
   });
   c.beginPath();c.arc(0,0,r,0,tau);paint('#07041a',.93);ink(tint,.061,.92);
   arc(0,0,r-.046,0,tau,white,.018);break;
 }
 case 14: // telescopic sight
   arc(0,0,.59,0,tau,tint,.018);
   arc(0,0,.22,0,tau,white,.019);
   orbit(4,0,()=>{
     arc(0,0,.73,.14,1.43,tint,.036);stroke([.2,0,1.13,0],dark,.07);
     stroke([.21,0,1.08,0],light,.027);
     const l=.76+.54*(1-n);
     shape([l,0,l+.17,-.08,l+.17,.08],tint,.94);
     for(let j=1;j<=3;j++)stroke([.27+j*.085,-.054,.27+j*.085,.054],white,.016);
   });break;
 case 15: // wings
   mirror(()=>{
     shape([-.7,.12,.19,.08,.89,.9-.39*p,.12,.56],white,.94,tint);
     shape([.19,.08,.1,.51,.89,.9-.39*p],tint,.98,white,.012);
     shape([-.63,.17,-1,.48,.04,.28],alt,.83);
   });
   shape([.12,.14,.85,-.1,.55,-.17,-.31,0],white);break;
 case 16:
   orbit(3,n*sg*3.54,j=>{
     c.beginPath();c.moveTo(.38,.91);c.quadraticCurveTo(-.19,1.04,-.86,.34);
     c.quadraticCurveTo(-.41,.68,.38,.91);paint(j===1?tint:'#251341',.97);ink(tint,.021,.9);
     for(let i=0;i<4;i++){
       c.beginPath();c.arc(.12+.16*i,.78+.05*i,.105/(i+1),0,tau);paint(i%2?tint:dark,.96);
     }
   });break;
 case 17:{
   c.translate(-.5,0);
   const rad=1.56,theta=.26+1.03*p;
   for(let j=-5;j<5;j++){
     const t=theta*j*.2,d=t+.2*theta;
     shape([0,0,rad*cos(t),rad*sin(t),rad*cos(d),rad*sin(d)],j%2?tint:alt,j%2?.23:.42,tint,.012);
     stroke([0,0,rad*cos(t),rad*sin(t)],white,.017,.88);
   }
   arc(0,0,rad,-theta,theta,light,.061);arc(0,0,rad*.84,-theta,theta,tint,.039);break;
 }
 case 18:
   arc(0,0,.85,-1.35,1.35,tint,.06);arc(0,0,.79,-1.46,1.46,white);
   stroke([.17,-.83,-.64+.36*n,0,.17,.83],light,.018);
   stroke([-1.14,0,1.1,0],white,.044);shape([1.23,0,.61,-.22,.78,0,.61,.22],tint,.95);
   break;
 case 19:
   orbit(6,sg*n*.9,()=>{
     shape([.16,0,.56,-.088,.96,0,.56,.088],tint,.76);
     mirror(()=>stroke([.25,0,.52,.25,.45,.12,.71,.19],white,.031));
     shard(1.04,0,.16,light);
   });break;
 case 20:
   for(let j=-2;j<=2;j++){
     const x=1.8*n-1+.33*cos(j*2.6),y=j*.29;
     stroke([x-1,y,x+.24,y],tint,.055,.71);shard(x,y,.39,white);
   }break;
 case 21:
   for(let j=-1;j<=1;j++){
     c.save();c.translate(n*1.79-1-.29*Math.abs(j),j*.48);
     stroke([-1,0,-.1,0],tint,.051,.8);shape([.48,0,-.25,.23,-.1,0,-.25,-.23],alt,.83);
     shape([.36,0,-.15,.09,-.04,0,-.15,-.09],white);c.restore();
   }break;
 case 22:
   for(let j=-9;j<=9;j++){
     const r=.16+.63*(.5+.5*sin(j*1.77+h*11))*(1-Math.abs(j)/12),x=j*.11;
     stroke([x,-r,x,r],j%2?tint:alt,.056,.8);stroke([x,-r-.08,x,-r-.04],white,.04);
   }break;
 case 23:
   shape(poly(5,.97,PI),dark,.17,tint,.017);
   orbit(5,sg*n*1.18,i=>{
     stroke([.34,0,1.17,0],white,.03);arc(0,0,.88,.11,1.11,i%2?tint:light,.049);
     shard(1,0,.24,i%2?tint:alt);
   });break;
 }
 c.restore();
}
function strands(v,e,fx){
  const {X,Y,u,t,fy,c,ring,line,glow,flare}=v;
  const elapsed=t-e.born,form=e.form;
  if(elapsed<0||elapsed>1.84)return;
  const main=Resonance.colors[form.main],guest=Resonance.colors[form.mate];
  const reduced=fx.reduce,quality=reduced?.31:fx.quality<1?.74:1;
  const center=[X(e.tx),Y(e.ty,.34)],sites=e.sites.map(p=>[X(p.x),Y(p.y,.34)]);
  if(!reduced)insignia(v,form,form.front,...center,4.18,e.angle,elapsed/1.34,false,quality);
  for(let i=0;i<3;i++){
    const [x,y]=sites[i],from=i?sites[i-1]:[X(e.x),Y(e.y,.54)],time=elapsed-.315*i;
    if(time<0)break;
    const s=min(1,time*7),fade=min(1,max(0,(.85-time)*2.45))*quality;
    const vx=x-from[0],vy=y-from[1];
    if(fade>0){
      const tint=time<.23?main:guest;
      const endX=from[0]+vx*s,endY=from[1]+vy*s;
      line(from[0],from[1],endX,endY,.22*u,tint,.61*fade);
      line(from[0],from[1],endX,endY,.056*u,white,fade);
      const count=3+form.back%3,z=u*(1.2+time*.99);
      if(!reduced)glow(x,y,z,tint,.39*fade);
      flare(endX,endY,.82*u,tint,fade,time*3);
      for(let j=0;j<count;j++){
        const a=TAU*j/count+time*(form.b===1?-3.12:2.72);
        ring(x,y,z,tint,.072*u,fade,fy,a,a+.72*TAU/count);
        if(form.rank>0&&!reduced)flare(x+z*cos(a),y+fy*z*sin(a),.27*u,j%2?white:main,.91*fade,a);
      }
    }
    if(!reduced&&time>.25)insignia(v,form,form.back,x,y,1.87,e.angle,(time-.25)/.87,true,quality);
    if(!e.reply||elapsed<.65||reduced)continue;
    const ease=min(1,(elapsed-.65)/.38),alpha=min(1,ease*2,max(0,(1.62-elapsed)*2.3))*quality;
    if(e.end){
      const tint=Sky.finish(e.key,e.end).color;
      const dest=e.end===2?[X(v.sim.p.x),Y(v.sim.p.y,.65)]:center;
      const angle=e.angle+i*TAU/3+(e.end===3?elapsed*2.9:0);
      const [dx,dy]=e.end===3?[x+cos(angle)*u*4.4,y+sin(angle)*u*4.4*fy]:dest;
      const xx=x+(dx-x)*ease,yy=y+(dy-y)*ease;
      line(x,y,xx,yy,u*.15,tint,alpha);flare(xx,yy,u*.84,tint,alpha,angle);
      continue;
    }
    const b=sites[(i+1)%3],xx=x+(b[0]-x)*ease,yy=y+(b[1]-y)*ease;
    line(x,y,xx,yy,u*.19,gold,.66*alpha);line(x,y,xx,yy,u*.054,white,alpha);
    const p=min(1,max(0,(elapsed-.76)/.27));
    flare(x+(center[0]-x)*p,y+(center[1]-y)*p,u*.81,gold,alpha,p*2);
  }
  if(e.reply&&e.end!==4&&elapsed>=1.03){
    const q=(elapsed-1.03)/.81,f=quality*(1-q),rad=u*(1.1+7.2*q*(2-q));
    const [x,y]=e.end===2?[X(v.sim.p.x),Y(v.sim.p.y,.37)]:center;
    if(e.end){
      const tint=Sky.finish(e.key,e.end).color;
      if(e.end===1){
        for(let i=0;i<3;i++){
          const a=e.angle+i*TAU/3,z=u*(2+6*(1-q));
          const spoke=(r,d)=>[x+r*cos(a+d),y+r*sin(a+d)*fy];
          for(const s of [-1,1])line(...spoke(z*.48,0),...spoke(z,s*.15),u*.2,tint,f);
          flare(...spoke(z*.48,0),u*.64,white,f,a);
        }
      }else if(e.end===2){
        for(let i=0;i<6;i++){
          const a=i*TAU/6+q*.56;
          ring(x,y,rad*1.18,tint,.19*u,f,fy,a,a+.96);
          flare(x+cos(a)*rad*1.18,y+sin(a)*rad*1.18*fy,.82*u,white,f,a);
        }
      }else for(let i=0;i<12;i++){
        const a=e.angle+i*TAU/12,z=rad*(i%2?.78:1.46),c=i%2?guest:tint;
        line(x+z*.56*cos(a),y+z*.56*sin(a)*fy,x+z*cos(a),y+z*sin(a)*fy,.16*u,c,f);
        flare(x+z*cos(a),y+z*sin(a)*fy,.78*u,c,f,a);
      }
      return;
    }
    for(let i=0;i<8;i++){
      const a=PI*i/4+q*.83;
      ring(x,y,rad,i%2?main:guest,u*.17,f,fy,a,a+.64);
      if(!reduced){
        line(x+.65*rad*cos(a),y+.65*rad*sin(a)*fy,x+rad*cos(a),y+rad*sin(a)*fy,.102*u,gold,f);
        flare(x+rad*cos(a),y+rad*sin(a)*fy,.51*u,white,f,a);
      }
    }
    ring(x,y,rad*.9,gold,u*.055,.89*f,fy,0,TAU);
  }
}
function draw(v,fx){
 const {sim,c,X,Y,px,py,fy,u,t,line,ring,glow,flare}=v,b=sim.band;
 const now=sim.base.color,guest=Resonance.colors[Concert.reserve(sim)],dt=t-b.flash;
 const maxed=b.marks===15,amp=t<b.until;
 c.save();
 if(b.forge?.victor&&!fx.reduce){
   for(let j=0;j<8;j++){
     const a=j*PI/4-t*.78,r=u*1.69;
     line(px+cos(a)*r,py+sin(a)*fy*r,px+cos(a-.09)*r*.85,py+sin(a-.09)*fy*r*.85,u*.074,j%2?gold:guest,.86);
   }
 }
 if((maxed||amp)&&!fx.reduce){
   for(let j=0;j<2;j++){
     const a=t*(amp?4.7:1.9)+PI*j,r=(1.39+.08*sin(6*t))*u;
     ring(px,py,r,j?now:guest,u*.063,.83,fy,a-1.78,a);
     ring(px,py,r*1.09,gold,u*.036,.76,fy,a-1.22,a);
     flare(px+cos(a)*r,py+sin(a)*fy*r,u*.38,gold,1,a);
   }
 }
 if(!sim.relay&&Concert.perfect(sim)&&(!Concert.charging(sim)||Concert.counter(sim))){
   const s=min(1,((Concert.counter(sim)?b.signal.end:b.window)-t)/1.35),r=(1.88+.08*sin(13*t))*u;
   for(const j of [-1,1]){
     const a=j*PI/2;
     ring(px,py,r,gold,.12*u,.96,fy,a-PI*.46*s,a+PI*.46*s);
     flare(px,py+j*r*fy,.34*u,white,1);
   }
 }
 if(dt>=0&&dt<.71&&!fx.reduce){
   const s=dt/.71,f=1-s,sharp=b.sharp,rad=u*(.92+(sharp?5.8:3.36)*(1-f*f));
   for(let j=0;j<8;j++){
     const a=j*PI/4+3*s,col=j%2?guest:now;
     ring(px,py,rad,col,.125*u*f,.94*f,fy,a,a+.64);
     const x=px+rad*cos(a),y=py+rad*fy*sin(a);
     flare(x,y,u*(sharp?.63:.39),sharp?gold:col,f,a);
     if(sharp)line(x,y,px+rad*.73*cos(a-.12),py+rad*.73*fy*sin(a-.12),u*.052,gold,f);
   }
 }
 const e=fx.joint;
 if(e?.form)strands(v,e,fx);
 if(!e||t<e.born||t-e.born>=durations[e.key]){c.restore();return}
 const k=e.key,L=e.color,R=e.other,[kind,count,range]=glyphs[k],center=k===6||k===12;
 const x=X(center?e.x:e.tx),y=Y(center?e.y:e.ty),a=e.angle;
 const q=(t-e.born)/durations[k],s=min(1,q*6,(1-q)*3.65),rad=u*range;
 const power=(fx.reduce?.25:fx.quality<1?.73:1)*(e.form?.rank>=0?.42:1);
 c.translate(x,y);c.scale(1,fy);
 const arc=(radius,start,span,color,strength=1,width=.056)=>ring(0,0,radius,color,u*width,strength*s*power,1,start,start+span);
 const stroke=(a,b,d,f,col,alpha=.64,width=.06)=>line(a,b,d,f,u*width,col,alpha*s*power);
 const node=(x,y,j,angle,r=1)=>{
   const col=j%2?R:L;
   glow(x,y,1.13*u*r,col,.57*s*power);flare(x,y,.48*u*r,white,.98*s*power,angle);
   if(fx.reduce)return;
   const id=Bonds.list[k].pair[j%2];
   c.save();c.translate(x,y);c.rotate(angle);c.scale(u*r,u*r);
   c.beginPath();
   if(id===5){ // folded crane
     c.moveTo(-1.13,-.86);c.lineTo(.04,-.19);c.lineTo(.87,-.51);c.lineTo(1.22,-.26);
     c.lineTo(.73,-.3);c.lineTo(.17,.2);c.lineTo(-1.42,.34);c.lineTo(-.2,.01);
     c.closePath();c.fillStyle=col;c.globalAlpha=s*.86*(e.form?.58:1);c.fill();
     c.beginPath();c.moveTo(-.93,.91);c.lineTo(.37,.05);c.lineTo(-.25,-.09);c.closePath();
   }else if(id===6){
     c.arc(0,0,.74,-2.14,2.14);c.quadraticCurveTo(.88,0,-.4,-.62);
   }else if(id===4){
     c.moveTo(-.59,0);c.lineTo(0,-.58);c.lineTo(.59,0);c.lineTo(0,.58);c.closePath();
     c.moveTo(-.38,0);c.lineTo(0,.38);c.lineTo(.38,0);c.lineTo(0,-.38);
   }else if(id===7){
     c.arc(-.3,.17,.29,0,TAU);c.moveTo(-.07,.17);c.lineTo(-.07,-.8);c.lineTo(.63,-.58);c.lineTo(.14,-.43);c.lineTo(.14,.2);
   }else if(id===2){
     for(let h=0;h<10;h++){const theta=h*PI/5,r=h%2?.33:.93;c.lineTo(cos(theta)*r,sin(theta)*r)}c.closePath();
   }else{
     c.moveTo(-.72,.02);c.lineTo(.035,-.21);c.lineTo(1.08,0);
     if(id===0)c.quadraticCurveTo(.7,.66,-.72,.02);
     else if(id===1){c.lineTo(.035,.21);c.closePath()}
     else c.quadraticCurveTo(.09,.97,-.72,.02);
   }
   c.fillStyle=id===5?white:col;c.globalAlpha=s*.94*(e.form?.58:1);c.fill();c.restore();
 };
 if(fx.reduce){
   arc(rad*.72,a,PI,L);arc(rad*.72,a+PI,PI,R);c.restore();return;
 }
 const spin=q*4.22,beat=sin(q*PI),rim=rad*(.79+.21*beat);
 for(let i=0;i<2;i++){
   const h=a+PI*i+spin,co=i?L:R;
   arc(rim,h,.86*PI,co,.56,.05);arc(rim*.93,h,.64*PI,co,.91,.09);
   arc(rim*1.046,h-.3,1.76,white,.68,.031);
 }
 if(kind===0){
   for(let j=0;j<count;j++){
     const h=a+j*TAU/count+spin*(k===10&&j%2?-1:1),r=rad*(1-.77*beat);
     const d=h-.83;
     c.beginPath();c.moveTo(cos(d)*rad,sin(d)*rad);c.quadraticCurveTo(cos(h)*rad,sin(h)*rad,cos(h)*r,sin(h)*r);
     c.strokeStyle=j%2?R:L;c.lineWidth=u*.077;c.globalAlpha=.67*s*power;c.stroke();
     node(r*cos(h),r*sin(h),j,h+PI);
   }
 }else if(kind===1){
   const jump=k===15?2:count===6?2:1;
   for(let j=0;j<count;j++){
     const h=a+TAU*j/count,d=h+TAU*jump/count,r=rad*(k===15?1:.88);
     stroke(r*cos(h),r*sin(h),r*cos(d),r*sin(d),j%2?L:R,.88,.09);
     node(r*cos(h),r*sin(h),j,d+PI/2);
   }
 }else if(kind===2||kind===3){
   for(let j=0;j<count;j++){
     const f=j-(count-1)*.5,h=a+(kind===3?j*PI/count:k===2?f*2.08:0),
      n=kind===2&&k!==2?rad*f*1.6/count:0,x=-sin(h)*n,y=cos(h)*n,v=(j%2?-1:1)*rad*cos(q*PI);
     stroke(x-rad*cos(h),y-rad*sin(h),x+rad*cos(h),y+rad*sin(h),j%2?R:L,.53,.066);
     node(x+v*cos(h),y+v*sin(h),j,h+(j%2?0:PI),1.23);
   }
 }else if(kind===4){
   for(let j=0;j<count;j++){
     const h=a+j*TAU/count+spin*.33,r=rad*(.68+.26*sin(q*PI*6+j*.78));
     arc(r,h,TAU/count*.91,j%2?L:R,.75,.096);
     node(cos(h)*r,sin(h)*r,j,h+1.57);
   }
 }else{
   c.rotate(a);
   for(let j=0;j<count;j++){
     const h=TAU*q+TAU*j/count,r=rad*.89;
     for(let l=0;l<7;l++){
       const m=h-.128*l,d=m-.128;
       stroke(r*cos(m),r*.51*sin(2*m),r*cos(d),r*.51*sin(2*d),j%2?R:L,(7-l)/9,(8-l)*.021);
     }
     node(r*cos(h),r*.51*sin(2*h),j,Math.atan2(cos(2*h),-sin(h)),1.5);
   }
 }
 c.restore();
}
function counter({sim,c,X,Y,u,t,ring,line,flare},reduced){
 const b=sim.boss,q=sim.band.signal,x=X(b.x),y=Y(b.y,1.05);
 const sharp=Concert.counter(sim),col=sharp?gold:'#ff8b67',r=(sharp?2.22:2.63)*u;
 const at=min(1,max(0,(q.end-t)/(sharp?1.35:3.05)));
 c.save();c.globalCompositeOperation='source-over';
 ring(x,y,r,'#0f133c',u*.235,.94,1);
 ring(x,y,r,col,u*.134,.99,1,-PI/2,-PI/2+TAU*at);
 for(let j=0;j<6;j++){
   const d=TAU*j/6+(reduced?0:t*1.13);
   const xx=x+r*cos(d),yy=y+r*sin(d);
   line(xx,yy,x+r*1.15*cos(d),y+r*1.15*sin(d),u*.071,col,.91);
   flare(xx,yy,.36*u,white,.97,d);
 }
 c.restore();
}
// Barrier plates sit outside the smaller, independent parry countdown.
function ward({sim,c,X,Y,u,t,line,ring,glow,flare},fx){
 const shattered=sim.octave.open,src=shattered?fx.fracture:sim.boss;
 if(!src||shattered&&t-src.born>.79)return;
 const p=shattered?min(1,max(0,(t-src.born)/.79)):0;
 const f=1-p,soft=fx.reduce,x=X(src.x),y=Y(src.y,1.08),spin=soft?0:(t-(p*.79))*.41;
 const rose='#f4caff',edge='#b39bff';
 c.save();c.translate(x,y);c.globalCompositeOperation='source-over';
 if(!shattered){
   ring(0,0,3.71*u,'#17163a',.12*u,.93,1);
   ring(0,0,3.71*u,edge,.046*u,.92,1,0,TAU,.053);
 }else if(!soft){
   ring(0,0,u*(3+4.64*(1-f*f*f)),gold,.107*u,.87*f,1);
   glow(0,0,5.2*u,edge,.4*f*f);
 }
 for(let j=0;j<8;j++){
   const r=(3.53+(soft?0:(j%2?3.78:2.5)*(1-f*f)))*u;
   const a=j*PI/4+spin;
   c.save();
   c.rotate(a);c.translate(r,shattered&&!soft?u*p*(j%2?1.15:-1.1):0);
   if(shattered&&!soft)c.rotate((j%2?1:-1)*p*2.32);
   c.beginPath();c.moveTo(0,0);c.lineTo(-.51*u,-1.13*u);c.lineTo(-.64*u,-.96*u);
   c.lineTo(-.34*u,0);c.lineTo(-.64*u,.96*u);c.lineTo(-.51*u,1.13*u);c.closePath();
   c.globalAlpha=.84*f;c.lineWidth=.06*u;c.strokeStyle='#211b5a';c.stroke();
   c.fillStyle=shattered?gold:j%2?edge:rose;c.fill();
   line(-.34*u,0,-.61*u,.91*u,.061*u,white,f);
   if(!soft)flare(0,0,(shattered?.56:.29)*u,white,.98*f,p*3);
   c.restore();
 }
 c.restore();
}
return {draw,counter,ward};
})();
