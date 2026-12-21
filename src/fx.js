// Combat ink, lighting, hit feedback and projection for the orthographic battle camera.
class CombatFX {
  constructor(canvas) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d');
    this.forms=[];this.beams=[];this.particles=[];this.numbers=[];this.lights=new Map();
    this.time=0;this.shake=0;this.hurt=-1;this.flash=-1;this.cast=-5;
    this.attack=-1;this.level=-2;this.quality=1;this.reduce=false;
  }
  resize(w,h,d){
    this.w=w;this.h=h;this.d=d;
    this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
  }
  texture(color){
    if(this.lights.has(color))return this.lights.get(color);
    const el=document.createElement('canvas');el.width=el.height=96;
    const c=el.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#ffffff');g.addColorStop(.17,color);g.addColorStop(.49,color+'66');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(0,0,96,96);this.lights.set(color,el);return el;
  }
  sparks(e,n,s,color){
    const list=this.particles;
    n=Math.round(n*this.quality);
    for(let i=0;i<n && list.length<260*this.quality;i++){
      const a=Math.random()*6.283, v=s*(.36+Math.random());
      list.push({born:this.time,x:e.x,y:e.y,color:i%4?color:'#ffffff',a,dx:v*Math.cos(a),dy:v*Math.sin(a),life:.19+Math.random()*.34,size:.04+Math.random()*.096,star:i%5===0});
    }
  }
  event(e,t){
    this.time=t;
    const push=life=>{if(this.beams.length<125)this.beams.push({...e,born:t,life})};
    const kick=v=>this.shake=Math.max(this.shake,v);
    switch(e.type){
      case 'resonance':
        if(this.forms.length<(this.reduce?20:68)&&(!this.reduce||!['seal','pulse'].includes(e.form)))this.forms.push({...e,born:t});
        break;
      case 'finisher':this.sparks(e,25,3.78,e.color);kick(.09);break;
      case 'parry':this.sparks(e,38,5.2,e.color);kick(.13);break;
      case 'wardBreak':this.fracture={x:e.x,y:e.y,born:t};this.sparks(e,20,5.8,'#cbb8ff');kick(.105);break;
      case 'vow':case 'temper':this[e.type]={...e,born:t};this.sparks(e,7,2.7,e.color);break;
      case 'answerHit':if(e.end===4)this.ode={...e,born:t};this.sparks(e,24,4.2,e.color);kick(.107);break;
      case 'joint':
        this.joint={...e,born:t};
        this.sparks(e,22,4.2,e.color);this.sparks({x:e.tx,y:e.ty},24,4.8,e.other);kick(.117);break;
      case 'crescendo':this.sparks(e,32,4.5,e.color);kick(.117);break;
      case 'tag':this.sparks(e,e.perfect?42:19,3.9,e.color);kick(e.perfect?.149:.07);break;
      case 'transform':this.sparks(e,13,5,e.color);break;
      case 'attack': this.attack=t;break;
      case 'rail': push(e.big?.29:.24);this.sparks(e,4,1,e.color);kick(e.big?.082:.039);break;
      case 'chain':push(.2);break;
      case 'shot':push(e.storm?.18:.235);if(!e.hop)kick(.034);break;
      case 'arrow':push(.4);kick(.061);break;
      case 'note':push(.285);break;
      case 'slash':push(.31);kick(e.big?.085:.046);break;
      case 'burst':
        push(e.id==='star'?.46:e.id==='rail'?.17:.39);
        this.sparks(e,e.id==='rail'?2:e.big?12:7,Math.min(e.r,4),e.color);if(e.r>2)kick(.047);break;
      case 'hurt':this.hurt=t;kick(.18);this.sparks(e,18,1.5,'#ff3561');break;
      case 'hit':
        if(this.numbers.length<42*this.quality||e.crit&&this.numbers.length<52*this.quality)this.numbers.push({...e,born:t,dx:Math.random()-.5,life:.54});
        this.sparks(e,2,.67,e.color);break;
      case 'kill':this.sparks(e,e.elite?25:5,e.r*2.4,e.color);if(e.elite){kick(.19);this.flash=t;push(.6)}break;
      case 'dash':push(.34);this.sparks(e,13,1.2,e.color);kick(.07);break;
      case 'pickup':if(!['xp','gem'].includes(e.id))this.sparks(e,14,1.7,e.id==='heal'?'#4eff86':'#ffda24');break;
      case 'level':this.level=t;break;
      case 'assist':this.sparks(e,8,1.8,e.color);break;
      case 'ult':this.cast=t;this.flash=t;this.sparks(e,55,5,e.color);kick(.19);break;
      case 'evolve':this.flash=t;this.sparks(e,33,3,e.color);kick(.14);break;
    }
  }
  draw(sim,cx,cy,u,fy,fz,dt){
    const c=this.ctx,w=this.w,h=this.h,D=this.d,t=sim.t,p=sim.p,pi=Math.PI,tau=2*pi;
    const cos=Math.cos,sin=Math.sin,min=Math.min,max=Math.max,ac=sim.base.color;
    const X=x=>w/2+(x-cx)*u,Y=(y,z=0)=>h/2+(y-cy)*u*fy-u*fz*z;
    const px=X(p.x),py=Y(p.y),line=(x,y,x2,y2,sz,col,a=1)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=sz;c.strokeStyle=col;c.globalAlpha=a;c.stroke();
    };
    const glow=(x,y,r,col,a=1)=>{c.globalAlpha=a;c.drawImage(this.texture(col),x-r,y-r,2*r,2*r)};
    const ring=(x,y,r,col,size=1,a=1,flat=fy,start=0,end=tau,fill=0)=>{
      if(!(r>.1))return;
      c.beginPath();c.ellipse(x,y,r,r*flat,0,start,end);
      if(fill){c.globalAlpha=fill;c.fillStyle=col;c.fill()}
      c.strokeStyle=col;c.lineWidth=size;c.globalAlpha=a;c.stroke();
    };
    const flare=(x,y,r,col,a=1,ang=0)=>{
      c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=col;c.globalAlpha=a;c.beginPath();
      c.moveTo(0,-r);for(let j=0;j<4;j++){c.quadraticCurveTo(0,0,r*.76,0);c.rotate(pi*.5)}
      c.fill();c.restore();
    };
    c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,w,h);
    this.shake*=Math.exp(-dt*17);
    // A rotating seal with a different rhythm and geometry for each ultimate.
    if(p.ult>0&&!this.reduce){
      const life=min(1,(3-p.ult)*6,p.ult*3),count=[7,6,4,9,8,10,12,5][sim.hero],a=t*[1.24,-1.56,.8,2,-2.25,1.6,-.74,2.6][sim.hero];
      const r=u*(2.17+(1-life)*1.64);
      c.save();c.translate(px,py);c.scale(1,fy);
      ring(0,0,r,ac,2,life*.75,1);
      ring(0,0,r*.91,ac,1.2,life*.75,1);
      c.beginPath();
      for(let j=0;j<count;j++){
        const b=j*tau/count+a;
        c.moveTo(cos(b)*r,sin(b)*r);
        c.lineTo(cos(b+tau*2/count)*r,sin(b+tau*2/count)*r);
      }
      c.strokeStyle=ac;c.lineWidth=1.25;c.globalAlpha=.85*life;c.stroke();
      for(let j=0;j<count;j++){
        const b=j*tau/count+a;
        ring(0,0,1.15*r,ac,.072*u,life,1,b+.035,b+tau/count-.18);
        flare(cos(b)*r,sin(b)*r,.34*u,'#fff',life,b);
        for(let k=0;k<5;k++){
          const a2=b+.055*k;
          line(cos(a2)*r*1.24,sin(a2)*r*1.24,cos(a2)*r*(k?1.3:1.39),sin(a2)*r*(k?1.3:1.39),1.6,ac,life);
        }
      }
      c.restore();
    }
    c.globalCompositeOperation='lighter';
    if(sim.well){
      const well=sim.well,x=X(well.x),y=Y(well.y,1.1),r=u*min(1,well.t*3,(3.2-well.t)*2)*(1.76+.12*sin(t*16));
      c.save();c.translate(x,y);c.rotate(-.32);
      glow(0,0,r*2.55,'#ff6217',.49);
      ring(0,0,r*1.17,'#ffb036',.29*r,.6,1);
      ring(0,0,r*2.3,'#ff7617',.28*r,.8,.225);
      c.globalCompositeOperation='source-over';
      ring(0,0,r,'#fff6c1',.064*r,1,1,0,tau,.5);
      ring(0,0,r*.964,'#872231',.048*r,1,1,0,tau,.9);
      ring(0,0,r*.901,'#100e28',.07*r,1,1,0,tau,1);
      c.globalCompositeOperation='lighter';
      for(let i=0;i<9;i++){
        const a=i*.6+t*(i%2?5:3.5),rr=r*(1.18+i*.218);
        ring(0,0,rr,i%3?'#ffbd39':'#ff5c26',(.085+.051*sin(i*8))*r,.94,.26,a,a+2.82);
        flare(rr*cos(a),rr*sin(a)*.26,.28*r,'#fffebe',.82,.31);
      }
      ring(0,0,2.32*r,'#fff5d8',.105*r,.84,.235,0,pi);
      c.restore();
    }
    if((sim.hero===6&&p.ult||sim.eclipse>0)&&!this.reduce){
      const k=sim.eclipse>0?min(1,sim.eclipse*3):min(1,(3-p.ult)*4,p.ult*3);
      c.save();c.globalCompositeOperation='source-over';c.fillStyle='#0b1051';c.globalAlpha=.21*k;c.fillRect(0,0,w,h);
      c.translate(px,py);c.scale(1,fy);
      const rad=u*(6+.13*sin(t*5));
      ring(0,0,rad,'#bdfeff',.045*u,k*.85,1);
      ring(0,0,rad*.96,'#6195fb',.079*u,k*.87,1);
      for(let j=0;j<60;j++){
        const a=j*tau/60+t*.08,L=rad-(j%5?.33:.68)*u;
        line(cos(a)*rad,sin(a)*rad,cos(a)*L,sin(a)*L,(j%5?.033:.092)*u,'#c1fdff',k*.79);
      }
      c.restore();
    }
    if(p.inv>0){
      ring(px,py-u*1.03*fz,1.31*u,ac,2,.45+sin(30*t)*.24,1,0,tau,.065);
      ring(px,py,u*1.07,'#ffffff',1.5,.65);
    }
    if(sim.hero===6&&sim.cd.moon>0&&!this.reduce){
      const charge=1-min(1,sim.cd.moon/(sim.lv.moon>=3?.91:1.14));
      const bx=px+u*cos(p.angle)*1.06,by=Y(p.y,1.16)+u*sin(p.angle)*.91*fy;
      glow(bx,by,u*(.48+.53*charge),'#52eaff',charge);
      for(let i=0;i<4;i++){
        const a=t*3.28+i*1.571,d=u*(1.43-1.24*charge);
        line(bx+cos(a)*d,by+sin(a)*d,bx+cos(a+.17)*d*1.4,by+sin(a+.17)*d*1.4,u*.063,'#87faff',.94*charge);
      }
      flare(bx,by,u*.61*charge,'#d9ffff',charge,t*.5);
    }
    // Blades with a tapering arc in the plane of their orbit.
    let guide=0;
    for(const s of sim.shots){
      if(s.type==='bullet'||s.delay>0)continue;
      const x=X(s.x),y=Y(s.y,.9),a=s.angle;
      if(s.type==='blade'){
        const b=Math.atan2(s.y-p.y,s.x-p.x),r=u*Math.hypot(s.y-p.y,s.x-p.x),dir=sin(a-b)>0?1:-1,col='#12ffc0';
        if(Math.abs(r-guide)>1){ring(px,Y(p.y,.9),r,col,1.2,.35);guide=r}
        for(let i=0;i<8;i++){
          const a1=b-dir*i*.095,a2=a1-dir*.099;
          ring(px,Y(p.y,.9),r,col,u*(.20-.023*i),.68-i*.08,fy,min(a1,a2),max(a1,a2));
        }
        glow(x,y,.91*u,col,.68);
        c.save();c.translate(x,y);c.scale(u,fy*u);c.rotate(a);c.scale(1,dir);c.globalAlpha=1;
        c.beginPath();c.moveTo(-.84,-.19);c.lineTo(.25,-.34);c.lineTo(.99,.31);c.lineTo(.1,.03);c.lineTo(-.5,.16);c.closePath();
        c.fillStyle='#dffff8';c.fill();c.lineWidth=.073;c.strokeStyle=col;c.stroke();c.restore();
      }else{
        const dx=u*cos(a),dy=u*sin(a)*fy;
        line(x,y,x-dx*1.36,y-dy*1.36,.17*u,'#ff436f',.68);
        line(x,y,x-dx*2.2,y-dy*2.2,.045*u,'#ffd188');
        glow(x,y,.69*u,'#ff5734');line(x-dx*.16,y-dy*.16,x+dx*.23,y+dy*.23,.21*u,'#fff9cc');
      }
    }
    const stars=[];
    const overlaps=(x,y,r)=>{
      for(const v of stars)if((v.x-x)**2+(v.y-y)**2<r*r)return true;
      stars.push({x,y});return false;
    };
    for(const s of sim.warnings)if(s.type==='moon'){
      const x=X(s.x),y=Y(s.y),r=s.r*u,m=s.t/s.max;
      if(overlaps(x,y,r*.5))continue;
      ring(x,y,r,'#6db3ff',.051*u,.75,fy,0,tau,.1);
      ring(x,y,r*m,'#a3faff',.047*u,.86);
      c.save();c.translate(x,y-u*.4);c.rotate(m*.83-.8);
      const z=u*.5;
      c.beginPath();c.arc(0,0,z,-.63,pi*1.2);c.quadraticCurveTo(0,.94*z,.81*z,-.59*z);
      c.fillStyle='#9afaff';c.globalAlpha=.99;c.fill();c.restore();
      flare(x+.23*u,y-.55*u,.35*u,'#ffffff');
      if(s.big){
        const d=m*m*11*u;
        line(x+d*.26,y-d,x+(d+u*5)*.26,y-d-u*5,.19*u,'#51bbff',.77);
        line(x+d*.26,y-d,x+(d+u*4)*.26,y-d-u*4,.067*u,'#c0fcff');
        flare(x+d*.26,y-d,u*.81,'#ffffff',1,.26);
      }
    }
    stars.length=0;
    for(const s of sim.warnings)if(s.type==='star'){
      const x=X(s.x),y=Y(s.y),r=s.r*u,m=s.t/s.max;
      if(overlaps(x,y,r*.31))continue;
      ring(x,y,r,'#d499ff',.055*u,.6,fy,0,tau,.1);
      ring(x,y,r*m,'#edbaff',1.8,.67);
      for(let k=0;k<4;k++){
        const a=t*3+k*pi*.5;flare(x+cos(a)*r,y+sin(a)*r*fy,.24*u,'#ffcaff');
      }
      const d=m*m*min(.75*h,11*u),x1=x+d*.48,y1=y-d;
      line(x1,y1,x1+d*.4,y1-d*.84,u*.32,'#c263ff',.72);
      line(x1,y1,x1+d*.4,y1-d*.84,u*.095,'#ffe5f7',.91);
      glow(x1,y1,1.7*u,'#bc48ff');flare(x1,y1,.93*u,'#fff7e7',1,t*7);
    }
    stars.length=0;
    let n=0;
    for(const s of this.beams){
      const m=(t-s.born)/s.life;
      if(m>=1)continue;
      this.beams[n++]=s;
      const f=1-m,col=s.color||ac,rad=s.r*u;
      const x=X(s.x),y=Y(s.y,.77);
      if(s.type==='rail'){
        const x2=X(s.x2),y2=Y(s.y2,.77),a=Math.atan2(y2-y,x2-x),ww=max(u*.085,rad)*(.37+.63*f),off=ww*1.24;
        line(x,y,x2,y2,ww*3.3,col,f*.09);line(x,y,x2,y2,ww*1.23,col,f*.55);
        line(x,y,x2,y2,ww*.41,'#d4fcff',min(1,f*1.18));
        for(let d=-1;d<=1;d+=2){
          const ox=-sin(a)*d*off,oy=cos(a)*d*off;
          line(x+ox,y+oy,x2+ox,y2+oy,1.35,col,f);
          const pr=(m*.8+.15)*(d<0?.7:1);
          const xx=x+(x2-x)*pr,yy=y+(y2-y)*pr;
          line(xx+ox,yy+oy,xx+ox+cos(a)*u*2,yy+oy+sin(a)*u*2,1.45,'#c4f2ff',f);
        }
        glow(x,y,u*(s.big?1.34:1.22),col,.32*f);
        flare(x,y,u*1.23*f,'#bafbff',.63*f,a);
      }else if(s.type==='shot'){
        const x2=X(s.x2),y2=Y(s.y2,.77),phase=min(1,m*4),xx=x+(x2-x)*phase,yy=y+(y2-y)*phase;
        line(x,y,xx,yy,u*(s.hop?.129:.27),'#ff741b',f*.51);
        line(x,y,xx,yy,u*(s.hop?.044:.077),'#ffcf5a',f);
        line(xx+(x-xx)*.19,yy+(y-yy)*.19,xx,yy,.081*u,'#ffffdb',f);
        glow(xx,yy,u*.97,'#ff751d',.6*f);
        const l=u*(.56+.25*m);
        for(const dir of [-1,1])line(xx-dir*l,yy-l,xx+dir*l,yy+l,u*.066,'#ffcf5a',f);
        flare(xx,yy,u*.63*f,'#fffbbc',f,.74);
      }else if(s.type==='arrow'){
        const x2=X(s.x2),y2=Y(s.y2,.77),a=Math.atan2(y2-y,x2-x),len=Math.hypot(x2-x,y2-y);
        c.save();c.translate(x,y);c.rotate(a);
        const l=len*min(1,m*2.9),z=u*(.28+.8*f);
        line(0,0,l,0,rad*1.95,'#5675f5',f*.22);line(0,0,l,0,z*.21,'#67d9ff',f);
        line(0,0,l,0,.075*u,'#c5ffff',f);
        for(const side of [-1,1]){
          line(l,0,l-z*1.3,side*z*.55,z*.14,'#aaffff',f);
          line(0,side*rad,l,0,.032*u,'#5683ff',f);
        }
        for(let j=0;j<6;j++)flare(l*j/6,0,.41*z,'#c2ffff',f,.28);
        flare(l,0,1.4*z,'#52ccff',f,.16);c.restore();
      }else if(s.type==='note'){
        const x2=X(s.x2),y2=Y(s.y2,.77),y0=Y(s.y,s.lift),phase=min(1,m*2.55);
        const xx=x+(x2-x)*phase,yy=y0+(y2-y0)*phase-u*.52*sin(phase*pi);
        line(x,y0,xx,yy,.105*u,'#ff4892',f);
        line(x,y0,xx,yy,.032*u,'#99faff',f);
        glow(xx,yy,.78*u,'#ff71c1',f);
        ring(xx,yy,.123*u,'#ffb6fa',2,f,1,0,tau,f);
        line(xx+.12*u,yy,xx+.12*u,yy-.39*u,.062*u,'#fff0fa',f);
        line(xx+.12*u,yy-.39*u,xx+.34*u,yy-.32*u,.094*u,'#fff0fa',f);
      }else if(s.type==='chain'){
        const x2=X(s.x2),y2=Y(s.y2,.77),len=Math.hypot(x2-x,y2-y),cnt=max(4,Math.ceil(len/u*1.9));
        c.beginPath();c.moveTo(x,y);
        for(let j=1;j<cnt;j++){
          const b=j/cnt,amp=sin(j*73+Math.floor(m*4)*.6)*.34;
          c.lineTo(x+(x2-x)*b+(y2-y)*amp/cnt*1.8,y+(y2-y)*b-(x2-x)*amp/cnt*1.8);
        }
        c.lineTo(x2,y2);c.globalAlpha=.29*f;c.lineWidth=u*.25;c.strokeStyle=col;c.stroke();
        c.globalAlpha=min(1,f*1.6);c.lineWidth=u*.069;c.strokeStyle='#ffec8d';c.stroke();
        glow(x2,y2,u*.94,col,.81*f);flare(x2,y2,u*.84*f,'#ffebaa',1,.5);
      }else if(s.type==='slash'){
        const angle=s.angle,arc=s.arc,rr=rad*(1-.33*f*f),sweep=min(1,.19+4.7*m);
        c.save();c.translate(x,y);c.scale(1,fy);c.rotate(angle-arc/2);
        const end=arc*sweep;
        c.beginPath();c.moveTo(0,0);c.arc(0,0,rr,0,end);c.closePath();c.fillStyle='#ff5921';c.globalAlpha=.13*f;c.fill();
        for(let j=0;j<3;j++){
          const radius=rr*(1.04-j*.075),wid=(j===1?.03:.084)*rr;
          c.beginPath();c.arc(0,0,radius,.01,end);
          for(let k=30;k>=0;k--){
            const pr=k/30,rad2=radius-wid*sin(pi*pr)*(.6+.58*f);
            c.lineTo(cos(pr*end)*rad2,sin(pr*end)*rad2);
          }
          c.closePath();c.fillStyle=['#ff4317','#fff895','#ff690a'][j];c.globalAlpha=f*(j===2?.58:1);c.fill();
        }
        c.restore();
        const a=angle-arc/2+end;glow(x+cos(a)*rr,y+sin(a)*rr*fy,1.44*u,'#ff5111',f);
        ring(x,y,rr*1.12,'#ffad44',1.5,f,fy,angle-arc/2,angle-arc/2+end);
      }else if(s.type==='dash'){
        const dx=u*cos(s.angle),dy=u*fy*sin(s.angle);
        for(let i=-2;i<=2;i++){
          const ox=.21*i*dy,oy=-.21*i*dx;
          line(x+ox,y+oy,x+ox+dx*min(m*10,5.1),y+oy+dy*min(m*10,5.1),(i===0?.39:.083)*u,col,f);
        }
        ring(x,y,u*(.4+m),col,3,f,1);
      }else{
        const cy=Y(s.y,.2),r=(s.type==='kill'?rad*2.2:rad)*(1-f*f*f*.85);
        if(x+r<0||x-r>w||cy+r<0||cy-r>h)continue;
        const ice=s.id==='nova',star=s.id==='star',seg=ice?12:star?6:8;
        if((star||s.id==='moon'||s.id==='bao')&&f>.18&&overlaps(x,cy,rad*.52)){
          ring(x,cy,r,col,1.65,.48*f);
          continue;
        }
        ring(x,cy,r,col,max(1,r*.051*f),.79*f,fy,0,tau,(star?.065:s.id==='twin'?.036:.115)*f);
        ring(x,cy,r*(.9+.07*m),'#ffffff',max(1,2.6*f),f*.9);
        ring(x,cy,r*1.09,col,1.25,f);
        if(s.id==='bao'&&rad>4*u&&!this.reduce){
          for(let j=0;j<66;j++){
            const b=j*tau/66+t*.29,R=r+(.51+.38*sin(j*1.65+12*t))*u*f;
            line(cos(b)*r+x,sin(b)*r*fy+cy,cos(b)*R+x,sin(b)*R*fy+cy,j%4?u*.079:u*.123,j%3?'#ff56aa':'#59ecff',.91*f);
          }
        }
        if(s.id==='fan'){
          for(let k=0;k<5;k++){
            const a=t*1.4+k*tau/5;
            ring(x,cy,r+.13*u,'#4dffd4',.14*u,f,fy,a,a+.74);
            flare(x+cos(a)*r,cy+fy*sin(a)*r,.36*u,'#ffde8f',f,a);
          }
        }
        if(ice||star||s.id==='blade'||s.id==='slash'){
          for(let j=0;j<seg;j++){
            const a=t*(ice?.5:1.4)+tau*j/seg,X=x+cos(a)*r,Y=cy+sin(a)*r*fy;
            if(ice){
              c.beginPath();c.moveTo(X,Y);c.lineTo(X+u*.16,Y-u*.4);c.lineTo(X,Y-f*u*1.65);c.lineTo(X-u*.14,Y-.34*u);c.fillStyle='#87deff';c.globalAlpha=f*.84;c.fill();
            }else flare(X,Y,u*.45*f,col,f,a);
          }
        }
        glow(x,cy,min(3.4*u,rad*.82),col,(star?.48:s.id==='twin'&&sim.well?.15:.79)*f);
        if(star){
          flare(x,cy,rad*.91*f,'#fba2ff',f*.75,.36+m*.37);
          flare(x,cy,rad*.65*f,'#fff0fd',f,.36+m*.37);
        }
      }
    }
    this.beams.length=n;
    n=0;
    for(const s of this.particles){
      const m=(t-s.born)/s.life;if(m>=1)continue;
      this.particles[n++]=s;const f=1-m,x=X(s.x+s.dx*(1-f*f)),y=Y(s.y+s.dy*(1-f*f),.65+sin(m*pi)*.7);
      if(s.star)flare(x,y,u*s.size*4*f,s.color,f*1.2>1?1:f*1.2,m);
      else line(x,y,x-u*s.dx*.18*f,y-u*s.dy*.18*f,max(.75,s.size*u*f),s.color,f);
    }
    this.particles.length=n;
    if(p.ult>0&&!this.reduce){
      const len=min(w,h);
      for(let j=0;j<3;j++){
        const a=t*2.6+j*2.094;
        ring(px,py,1.3*u,ac,3,.85,fy,a,a+1.41);
        ring(px,py,1.5*u,ac,1,.65,fy,-a,-a+1.1);
      }
      for(let j=0;j<48;j++){
        const a=j*2.4,d=(.51+.55*((t*1.88+j*.727)%1))*len;
        line(w/2+d*cos(a),h/2+d*sin(a),w/2+d*.81*cos(a),h/2+d*.81*sin(a),j%3?1:2.7,ac,.49);
      }
    }
    if(sim.res)ResFX.draw({sim,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare},this);
    if(sim.band)SkyFX.draw({sim,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare},this);
    if(sim.band)BondFX.draw({sim,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare},this);
    // Preserve silhouettes under stacked damage effects, even in a full barrage.
    c.globalCompositeOperation='destination-out';
    function clearBloom(x,y,r,strength){
      const g=c.createRadialGradient(x,y,.36*r,x,y,r);
      g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
      c.fillStyle=g;c.globalAlpha=strength;c.fillRect(x-r,y-r,2*r,2*r);
    }
    clearBloom(px,py-.84*u,1.66*u,.97);
    if(sim.boss){
      const x=X(sim.boss.x),y=Y(sim.boss.y,sim.duel?2.7:1.74);
      clearBloom(x,y,u*(sim.duel?4.44:2.83),sim.duel?.985:.71);
    }
    if(sim.res?.duet)clearBloom(X(sim.res.duet.x),Y(sim.res.duet.y,1.32),u*1.37,.95);
    if(sim.mirror)clearBloom(X(sim.mirror.x),Y(sim.mirror.y,1.74),u*2.83,.71);
    // Enemy telegraphs are redrawn above the player's additive effects.
    c.globalCompositeOperation='source-over';
    for(const s of sim.cranes){
      const x=X(s.x),y=Y(s.y,.92),a=Math.atan2(fy*sin(s.angle),cos(s.angle));
      if(x<-2*u||x>w+2*u||y<-2*u||y>h+2*u)continue;
      const sz=u*(s.big?.66:.54),color=s.back?'#18edda':'#b17dff';
      c.save();c.translate(x,y);c.rotate(a);c.scale(sz,sz);
      line(-.3,0,-3,0,.21,color,.74);
      line(-.3,.17,-2.27,.36,.048,'#fff0ad',.95);
      line(-.3,-.17,-2.27,-.36,.048,'#efe4ff',.91);
      const wing=.9+.27*sin(t*13+s.life);
      c.globalAlpha=.99;c.lineJoin='round';c.lineWidth=.085;c.strokeStyle='#462777';
      c.beginPath();c.moveTo(-1.08,-.43);c.lineTo(-.28,-.1);c.lineTo(-.57,-wing);c.lineTo(.39,-.18);
      c.lineTo(.72,-.48);c.lineTo(1.14,-.22);c.lineTo(.81,-.25);c.lineTo(.49,.089);c.lineTo(-.64,wing);c.lineTo(-.24,.21);c.closePath();
      c.fillStyle='#fff9e4';c.fill();c.stroke();
      c.beginPath();c.moveTo(-.85,-.33);c.lineTo(.42,.04);c.lineTo(-.55,wing*.9);c.lineTo(-.07,.073);c.fillStyle=color;c.fill();
      line(.41,.07,-.43,-wing*.83,.058,'#ffc653');c.restore();
    }
    for(const d of sim.drones){
      const x=X(d.x),y=Y(d.y,d.lift),r=u*(d.big?.54:.475);
      c.save();c.translate(x,y);c.rotate(.13*sin(t*4+d.x));
      const disk=(a,b,rx,ry,col,outline)=>{
        c.beginPath();c.ellipse(a*r,b*r,rx*r,ry*r,0,0,tau);c.globalAlpha=1;c.fillStyle=col;c.fill();
        if(outline){c.lineWidth=r*.089;c.strokeStyle=outline;c.stroke()}
      };
      disk(0,.69,.51,.13,'#3dedff');
      for(const s of [-1,1])disk(s*.89,.083,.26,.33,'#ff5aaf','#461c53');
      disk(0,0,.964,.74,'#fff6ea','#401d55');
      for(let i=-1;i<2;i++)disk(i*.215,-.665,.16,.186-Math.abs(i)*.04,'#ffe8de','#be8d90');
      disk(0,.066,.733,.455,'#211e49');
      for(const side of [-1,1]){
        const xx=side*r*.31;
        c.beginPath();c.arc(xx,.034*r,.125*r,pi,tau);c.lineWidth=.106*r;c.strokeStyle='#44ffff';c.stroke();
        disk(.424*side,.212,.092,.051,'#ff7bc3');
      }
      c.restore();
    }
    if(sim.expedition)FieldFX.draw({sim,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare});
    if(sim.octave)BondFX.ward({sim,c,X,Y,u,t,line,ring,glow,flare},this);
    if(sim.band&&!sim.relay&&Concert.charging(sim))BondFX.counter({sim,c,X,Y,u,t,line,ring,glow,flare},this.reduce);
    if(sim.relay)ResFX.relay({sim,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare},this.reduce);
    if(sim.duel)ResFX.court({sim,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare});
    for(const s of sim.warnings)if(s.type==='danger'){
      const x=X(s.x),y=Y(s.y),r=s.r*u,k=1-s.t/s.max;
      ring(x,y,r,'#ff3457',max(1,u*.074),1,fy,0,tau,.19);
      ring(x,y,r*k,'#ff662e',max(1,u*.045),.93,fy,0,tau,.22);
      ring(x,y,r,'#fff0af',2.1,1,fy,-pi/2,-pi/2+tau*k);
      for(let j=0;j<4;j++){
        const a=pi/2*j;
        line(x+r*cos(a)*.85,y+r*sin(a)*fy*.85,x+r*cos(a)*1.1,y+r*sin(a)*fy*1.1,2,'#ffffff');
      }
    }
    for(const s of sim.shots)if(s.type==='bullet'){
      const x=X(s.x),y=Y(s.y,.55),r=max(4,u*s.r);
      if(x<-30||x>w+30||y<-30||y>h+30)continue;
      line(x,y,x-cos(s.angle)*r*3.8,y-sin(s.angle)*fy*r*3.8,r*1.4,'#ff154f',.53);
      glow(x,y,r*2.25,'#ff0948');
      ring(x,y,r,'#500d36',1.7,1,1,0,tau,1);
      ring(x,y,r*.73,'#ff1643',r*.55,1,1,0,tau,1);
      ring(x,y,r*.44,'#fff0c9',1,1,1,0,tau,1);
    }
    for(const e of sim.enemies)if(e.elite){
      const x=X(e.x),y=Y(e.y),dx=x-w*.5,dy=y-h*.5,z=min((w/2-34)/Math.abs(dx),(h/2-54)/Math.abs(dy));
      if(z<1){
        c.save();c.translate(w/2+dx*z,h/2+dy*z);c.rotate(Math.atan2(dy,dx));c.beginPath();c.moveTo(12,0);c.lineTo(-8,-10);c.lineTo(-4,0);c.lineTo(-8,10);c.closePath();c.fillStyle=e.type==='boss'?'#ff365a':'#ffca30';c.strokeStyle='#411526';c.lineWidth=3;c.globalAlpha=1;c.stroke();c.fill();c.restore();
      }
    }
    // Floating combat numbers.
    n=0;c.textAlign='center';c.lineJoin='round';
    const cells=new Set();
    for(const s of this.numbers){
      const m=(t-s.born)/s.life;if(m>=1)continue;
      this.numbers[n++]=s;
      const x=X(s.x+s.dx*m),y=Y(s.y,1.5+2.3*m+.5*s.dx);
      if(x<-20||x>w+20||y<-20||y>h+20||Math.abs(x-px)<.74*u&&y>py-2.3*u&&y<py)continue;
      const cell=Math.floor(x/max(28,u*.87))+Math.floor(y/max(16,u*.54))*1024;
      if(cells.has(cell))continue;cells.add(cell);
      const size=Math.round(max(12,min(24,u*.415))*(s.crit?1.47:1)*(1+max(0,.29-m)));
      c.globalAlpha=min(1,2.8*(1-m));c.font='italic 900 '+size+'px Arial';c.lineWidth=size*.18;c.strokeStyle='#1f153a';
      const str=s.damage+(s.crit?'!':'');c.strokeText(str,x,y);c.fillStyle=s.crit?'#ffe129':'#ffffff';c.fillText(str,x,y);
    }
    this.numbers.length=n;c.globalAlpha=1;
    if(t-this.hurt<.44){
      const g=c.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,max(h,w)*.6);
      g.addColorStop(0,'#ff204000');g.addColorStop(1,'#ff0a38d1');c.fillStyle=g;c.globalAlpha=(1-(t-this.hurt)/.44)*.86;c.fillRect(0,0,w,h);
    }
    if(!this.reduce&&t-this.flash<.155){c.fillStyle='#ffffff';c.globalAlpha=.18*(1-(t-this.flash)/.155);c.fillRect(0,0,w,h)}
    c.globalAlpha=1;
  }
}
