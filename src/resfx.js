// Combat drawings for paths, resonance and the Crown Court.

const ResFX=(()=>{
const {PI,sin,cos,max,min,atan2,hypot}=Math,TAU=2*PI;
function crown(tier,{plate,horn,box,oval,both,eyes,joint}){
  const ink=0x1b122f,a=[0x22e5fc,0xff6c24,0xe15aff][tier],shine=[0xd2ffff,0xfff1b4,0xffd4ff][tier],shell=[0xf5faff,0x433853,0x392570][tier],gold=0xffca4b;
  // Two oppositely rotating broken astrolabes behind a floating sentinel.
  for(let ring=0;ring<=tier;ring++){
    joint(ring===1?5:4);
    const cnt=ring===1?18:24,rad=1.2+ring*.39;
    for(let i=0;i<cnt;i++){
      const angle=i*TAU/cnt;
      const q=(r,da)=>[r*cos(angle+da),r*sin(angle+da)];
      const outer=rad+.087;
      plate([q(rad,-.113),q(outer,-.113),q(outer,.113),q(rad,.113)],-.77-ring*.056,.06,i%3===0?gold:a,0,.9);
      if(i%3===0){
        plate([q(outer-.08,0),q(outer+.13,-.095),q(outer+.46,0),q(outer+.13,.095)],-.58,.15,ink,.12);
        plate([q(outer,0),q(outer+.12,-.07),q(outer+.35,0),q(outer+.12,.07)],-.52,.061,i%2?shine:gold,0,1);
      }
    }
  }
  joint(0);
  // Faceted central breastplate, deep visor and luminous heart.
  oval(0,0,-.14,.8,.95,.64,ink,.06,9,6);
  plate([[-.79,.41],[0,.99],[.79,.41],[.58,-.57],[0,-1.4],[-.58,-.57]],.21,.46,shell,.19);
  plate([[-.59,.48],[0,.74],[.59,.48],[.51,-.37],[0,-.92],[-.51,-.37]],.39,.29,ink,.1);
  eyes(.53,a,shine);
  both((s,p)=>{
    p([[.05,.4],[.6,.78],[1.07,.62],[.56,.42],[.11,.21]],.6,.17,gold,.13,.15);
    p([[.41,-.44],[.86,.1],[.75,-.75],[.21,-1.2]],.52,.21,shell,.12);
    p([[.48,-.64],[.77,-.16],[.64,-.88],[.38,-1.02]],.54,.03,a,0,.93);
    horn([s*.37,.58,.06],[s*.83,1.44,.09],.16,0,gold);
    horn([s*.34,.73,.06],[s*.55,1.26,.24],.105,0,shine,1);
    joint(2*s);
    for(let i=0;i<3+tier;i++){
      const y=.26-i*.25,L=1.76+.22*tier+.15*cos(i*3),rise=1.15-i*(tier===0?.94:tier===1?.64:.54);
      const end=[L+.39,rise+y];
      p([[.37,y-.07],[.97,y+.44],[L,y+rise*.87+.08],end,[L-.46,y+rise*.61-.28],[.75,y-.35]],-.11-i*.037,.2,ink,.12);
      p([[.52,y],[.97,y+.34],[L,y+rise*.84],end,[L-.45,y+rise*.6-.19],[.87,y-.21]],-.07-i*.037,.16,i%2?shell:0xe9f0ff,.13);
      p([[.83,y-.11],[1.04,y+.18],[L+.24,y+rise*.96],[1.25,y+rise*.42-.14]],-.035-i*.037,.03,i%2?gold:a,0,.95);
    }
    joint(3*s);
    const x=1.06+.13*tier;
    p([[x-.25,0],[x,.45],[x+.24,-.11],[x+.16,-.72],[x,-1.21],[x-.16,-.73]],.41,.37,shell,.21);
    p([[x-.12,-.21],[x,.16],[x+.13,-.21],[x,-.94]],.48,.081,gold,.12,.66);
    oval(s*x,-.2,.54,.11,.165,.09,a,.02,6,5,1);
    joint(0);
  });
  plate([[0,1.5],[.21,.71],[0,.28],[-.21,.71]],.78,.13,shine,.1,1);
  plate([[0,.12],[.38,-.46],[0,-1.1],[-.38,-.46]],.62,.23,gold,.15);
  plate([[0,-.08],[.26,-.46],[0,-.89],[-.26,-.46]],.68,.12,a,.1,1);
  plate([[0,-.16],[.08,-.46],[0,-.77],[-.08,-.46]],.7,.01,0xffffff,0,1);
}
function poly(c,points,color,alpha=1,stroke=false,size=1){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.globalAlpha=alpha;
  if(stroke){c.strokeStyle=color;c.lineWidth=size;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function regular(c,x,y,r,n,angle,color,opacity,width=1,flat=1){
  const pts=Array.from({length:n},(_,i)=>[x+r*cos(angle+i*TAU/n),y+flat*r*sin(angle+i*TAU/n)]);
  poly(c,pts,color,opacity,true,width);
}
function wings(c,r,amp,col,alpha,fire){
  for(const s of [-1,1]){
    c.save();c.scale(1,s);
    for(let i=0;i<6;i++){
      const f=i/6,v=r*(1-.31*f),x=v*(.64-f*1.31),y=v*(.91+amp*.085);
      const bx=r*(.16-f*.43);
      poly(c,[[bx,0],[bx+.13*r,y*.47],[x,y],[bx-.096*r,y*.33]],col,alpha*(1-.41*f));
      poly(c,[[bx,0],[bx+.075*r,y*.4],[x,y],[bx,y*.31]],fire?'#ffe485':'#f3fcff',alpha*.81);
    }
    c.restore();
  }
}
// Curved trailing body and a pair of flukes for the moving whale.
function whale(c,r,k,color,alpha){
  c.save();c.scale(r,r);c.translate(3.2*k-.26,-.46*sin(k*PI));
  const tail=.5*sin(8*k);
  c.beginPath();c.moveTo(-1.27,tail);c.quadraticCurveTo(-.43,.08,.03,.32);
  c.bezierCurveTo(.61,.61,1.12,.16,1.06,-.1);c.bezierCurveTo(1.03,-.52,.51,-.58,-.11,-.36);
  c.quadraticCurveTo(-.72,-.1,-1.27,tail-.12);c.closePath();c.fillStyle=color;c.globalAlpha=alpha*.76;c.fill();
  c.strokeStyle='#e6fcff';c.lineWidth=.018;c.stroke();
  poly(c,[[-1.22,tail],[-1.75,tail+.47],[-1.57,tail],[-1.61,tail-.52],[-1.1,tail]],color,alpha);
  poly(c,[[.4,.14],[-.51,.92],[-.15,.13]],'#f8ffff',alpha*.9);
  poly(c,[[.27,-.19],[-.24,-.69],[-.12,-.17]],'#91d8ff',alpha*.82);
  poly(c,[[.69,-.08],[.78,-.017],[.7,.06],[.64,-.01]],'#0d347c',alpha);
  c.restore();
}
function nodes(s){
  const {sim:g,c,X,Y,u,fy,t,glow,line,ring,flare}=s,r=g.res;
  for(const v of r.nodes){
    const k=min(1,(t-v.born)*6+.37,(v.until-t)*4),x=X(v.x),y=Y(v.y),rad=v.size*u;
    if(k<=0||x<-rad||y<-rad||x>s.w+rad||y>s.h+rad)continue;
    const col=({stage:'#ff8fea',shade:'#48fdea',ink:'#a188ff',turret:'#4edfff',gravity:'#ffaa51',fire:'#ff7039'})[v.kind];
    const rate=t-v.born;
    if(v.kind==='turret'){
      const z=Y(v.y,1.12+.22*sin(t*5+v.phase));
      c.save();c.translate(x,z);c.scale(1,fy);c.rotate(v.angle||0);
      for(const a of [-1,1]){
        poly(c,[[-rad*.54,rad*.09*a],[.8*rad,rad*.33*a],[-.68*rad,rad*.7*a]],col,k*.85);
        line(-rad*.25,rad*a*.34,rad*.89,rad*a*.29,u*.089,'#f4ffff',k);
      }
      regular(c,0,0,.47*rad,6,t*2,col,k,u*.069);
      glow(0,0,rad*.6,col,k);c.restore();continue;
    }
    if(v.kind==='gravity'||v.kind==='ink'){
      c.save();c.globalCompositeOperation='source-over';
      ring(x,y,rad*.79,'#190648',1,k*.7,fy,0,TAU,.32*k);
      if(v.kind==='gravity')ring(x,y,rad*.21,'#060a22',u*.08,k*.97,1,0,TAU,.97*k);
      c.restore();
      for(let i=0;i<5;i++){
        const a=t*(i%2?1.8:-2.4)+i,r0=rad*(.27+.177*i);
        ring(x,y,r0,i<1?'#ffffff':col,u*(i===0?.12:.045),k*.81,fy,a,a+3.2);
        glow(x+cos(a)*r0,y+sin(a)*r0*fy,u*.73,col,.76*k);
      }
    }else if(v.kind==='shade'){
      for(let i=0;i<3;i++){
        const a=t*4.1+i*TAU/3;
        ring(x,y,rad,col,u*.074,k*.83,fy,a,a+1.54);
        flare(x+cos(a)*rad,y+sin(a)*rad*fy,u*.43,'#ebffff',k,a);
      }
      regular(c,x,y-u*.7,u*.72,4,t*1.7,col,.86*k,u*.082);
    }else if(v.kind==='stage'){
      regular(c,x,y,rad,8,t,col,.62*k,u*.073,fy);
      regular(c,x,y,.79*rad,4,t*2,col,.49*k,u*.064,fy);
      for(let i=0;i<5;i++){
        const a=i*TAU/5+t*.91,xx=x+cos(a)*rad,yy=y+sin(a)*rad*fy;
        line(xx,yy,x+cos(a)*rad*1.14,yy-u*(3+sin(t*9+i)),u*.15,col,.55*k);
      }
    }else{
      ring(x,y,rad,col,1.6,k*.57,fy,0,TAU,.135*k);
      for(let i=0;i<8;i++){
        const a=i*2.4,len=(i%4+1)*.2*rad,xx=x+len*cos(a),yy=y+len*sin(a)*fy;
        flare(xx,yy-u*(rate*2+i*.75)%u,u*.77,col,k*.6,a*.54);
      }
    }
  }
  if(r.duet){
    const q=r.duet,x=X(q.x),y=Y(q.y),col=Resonance.colors[q.hero],k=min(1,(q.until-t)*6);
    line(X(g.p.x),Y(g.p.y),x,y,.052*u,col,.54*k);
    ring(x,y,1.53*u,col,.075*u,.91*k,fy);
    regular(c,x,y,1.16*u,6,t*1.74,'#fffbec',.77*k,.036*u,fy);
    for(let i=0;i<6;i++){
      const a=t*3+i*PI/3;
      flare(x+cos(a)*1.35*u,y+sin(a)*1.35*u*fy-u*((i*.71+t)%1),u*.37,col,k*.96);
    }
  }
  for(const o of r.orbit||[]){
    const x=X(o.x),y=Y(o.y,.86);
    glow(x,y,1.94*u,g.base.color,.9);
    ring(x,y,.56*u,'#ffe6ff',u*.077,.96,1,0,TAU,.39);
    ring(x,y,u,g.base.color,u*.08,.95,.51,t*2,t*2+4.1);
    flare(x,y,.75*u,'#ffffff',.94,t*1.7);
  }
}

function draw(v,fx){
  const {sim:g,c,X,Y,u,t,w,h,fy,line,glow,ring,flare}=v;
  const less=fx.reduce,r=g.res;
  c.save();c.globalCompositeOperation='lighter';nodes(v);
  if(r.path===0&&r.charge>.04){
    const x=X(g.p.x),y=Y(g.p.y,.16);
    ring(x,y,1.47*u,'#92faff',.068*u,.92,fy,-PI/2,-PI/2+r.charge*TAU);
    glow(x,y-u*1.1,u*(.6+r.charge),g.base.color,.44*r.charge);
  }
  let at=0;
  for(const e of fx.forms){
    const m=(t-e.born)/e.life;
    if(m>1||m<0)continue;
    fx.forms[at++]=e;
    const x=X(e.x),y=Y(e.y,.56),r=e.r*u,col=e.color,a=e.angle||0;
    const alpha=min(1,2.37*(1-m))*max(.48,fx.quality);
    if(e.form==='lance'||e.form==='jet'){
      const x2=X(e.x2),y2=Y(e.y2,.56),q=atan2(y2-y,x2-x),l=hypot(y2-y,x2-x)*min(1,m*(e.form==='lance'?6:1.97));
      c.save();c.translate(x,y);c.rotate(q);const wide=max(2,r*.81*(1-m)),xs=e.form==='jet'?max(0,l-3.12*u):0;
      poly(c,[[xs,0],[l*.52+xs*.48,-wide],[l,0],[l*.58+xs*.42,wide]],col,alpha*.44);
      line(xs,0,l,0,.44*wide,col,alpha*.84);
      line(xs,0,l,0,max(1,.174*wide),'#fff6df',alpha);
      if(!less){
        for(const side of [-1,1])line(xs,side*wide*.31,l*.85+.15*xs,side*wide*.78,u*.039,col,alpha*.79);
        flare(l,0,max(u*.35,wide),col,alpha);
      }
      c.restore();continue;
    }
    if(x+2*r<0||x-2*r>w||y+2*r<0||y-2*r>h)continue;
    c.save();c.translate(x,y);c.scale(1,fy);
    const radius=(1-(1-m)**3)*r;
    switch(e.form){
      case 'whale':
        c.rotate(a);whale(c,r,m,col,alpha);break;
      case 'wings':
      case 'phoenix':
        c.rotate(e.form==='wings'?-PI/2:a);
        if(e.form==='phoenix')c.translate(m*2*r,0);
        wings(c,r*(.6+.47*sin(m*PI)),sin(m*9),col,alpha*.79,e.form==='phoenix');
        flare(0,0,u*1.74,'#fffbde',alpha,.63);break;
      case 'blade':{
        c.rotate(a);const k=r*m;
        poly(c,[[k-.48*r,-.33*r],[k,-.16*r],[k+.13*r,0],[k,.16*r],[k-.48*r,.33*r],[k-.06*r,.13*r],[k,0],[k-.06*r,-.13*r]],col,alpha*.71);
        ring(k-r*.26,0,r*.38,'#ffffff',u*.082,alpha,1,-.88,.88);
        break;
      }
      case 'prism':
      case 'lock':
      case 'seal':{
        const z=e.form==='prism'?r*(.61+.34*sin(PI*m)):e.form==='lock'?r*(1.9-m*1.37):radius;
        const count=e.form==='prism'?4:e.form==='lock'?8:3+(e.index||0)%5;
        regular(c,0,0,z,count,a+m*2,col,alpha,u*.071);
        if(!less)regular(c,0,0,z*.79,count,a-m*2,'#ffffff',alpha*.72,u*.031);
        for(let i=0;i<4;i++){
          const a=i*PI/2+t;
          line(cos(a)*z*.68,sin(a)*z*.68,cos(a)*z*1.23,sin(a)*z*1.23,u*.069,col,alpha*.82);
        }
        break;
      }
      case 'petal':{
        // Opaque outlines stay readable when a gravity field draws several blooms together.
        c.globalCompositeOperation='source-over';c.rotate(a+.47*m);
        const size=radius*(1-.24*m),w=1-m;
        const ink=['#FF87C9','#F7BBFF','#9BB4FF','#AB87FF','#97E9FF','#E497FF'][Math.round(a*6/TAU)%6];
        for(let j=0;j<(less?3:6);j++){
          c.rotate(TAU/(less?3:6));
          const px=size*(.56+w*.47);
          c.beginPath();c.moveTo(size*.14,0);
          c.quadraticCurveTo(size*.62,-size*.37,px,0);
          c.quadraticCurveTo(size*.62,size*.37,size*.14,0);
          c.fillStyle=ink;c.globalAlpha=alpha*.21;c.fill();
          c.strokeStyle=ink;c.lineWidth=u*.047;c.globalAlpha=alpha*.88;c.stroke();
          if(!less)flare(px,0,u*.33,'#fff8d4',alpha*.9,m);
        }
        flare(0,0,u*.76,'#fff3d4',alpha,t*.62);
        break;
      }
      case 'ice':case 'bloom':case 'shield':{
        const n=e.form==='ice'?6:e.form==='bloom'?8:10;
        regular(c,0,0,radius,n,t*.46,col,alpha*.78,u*.058);
        for(let i=0;i<n;i++){
          c.rotate(TAU/n);
          if(e.form==='shield'){
            const a=-radius*.28,b=radius*.28;
            poly(c,[[a,radius*.95],[0,radius*.72],[b,radius*.95],[b,radius*1.09],[0,radius*1.19],[a,radius*1.09]],col,alpha*.67,true,u*.058);
          }else{
            const bound=e.form==='bloom'?.31:.11;
            poly(c,[[radius*.19,0],[radius*.62,bound*radius],[radius,0],[radius*.62,-bound*radius]],col,alpha*.36);
            line(radius*.42,0,radius*1.06,0,u*.045,'#fff',alpha*.68);
          }
        }
        break;
      }
      default:
        ring(0,0,radius,col,.098*u,alpha*.75,1,0,TAU,.055*alpha);
        if(!less)ring(0,0,radius*.87,'#fcfbff',.047*u,alpha*.72,1,m*TAU,m*TAU+4.35);
        if(e.form==='speaker')for(let i=0;i<32;i++){
          const a=i*TAU/32,d=radius*(1.18+.13*sin(9*a+16*m));
          line(radius*cos(a),radius*sin(a),d*cos(a),d*sin(a),u*.13,i%3?col:'#ffffbe',alpha*.75);
        }
    }
    c.restore();
  }
  fx.forms.length=at;
  c.restore();
}

function court(v){
  const {sim:g,c,X,Y,w,h,px,py,u,fy,t,line,glow,ring,flare}=v,b=g.boss,d=g.duel;
  if(!b||!b.hp)return;
  c.save();c.globalCompositeOperation='source-over';
  const bx=X(b.x),by=Y(b.y,.5),color=d.color,yr=Y(b.y,2.48);
  ring(bx,by,u*2.19,d.locked?color:'#ff344f',max(2,.062*u),.94,fy);
  if(d.locked){
    for(let i=0;i<4;i++){
      const k=t*1.6+TAU*i/4;
      ring(bx,yr,2.46*u,color,max(2,u*.111),.95,1,k,k+1.24);
      ring(bx,yr,2.63*u,'#e7fcff',1.45,.93,1,-k,-k+.83);
    }
    for(const f of d.sigil){
      const x=X(f.x),y=Y(f.y),r=u*1.85,k=.5+.5*sin(t*4.2+f.num);
      if(f.lit){
        ring(x,y,r*.68,'#4effc9',2,.66);
        line(x-.36*u,y,x-.08*u,y+.22*u,2,'#77ffca',.94);line(x-.08*u,y+.22*u,x+.32*u,y-.27*u,2,'#77ffca',.94);
        continue;
      }
      const inBounds=x>r*.72&&x<w-r*.72&&y>r*.72&&y<h-r*.72;
      if(inBounds){
        ring(x,y,r,'#13284f',max(3,u*.171),1,fy,0,TAU,.47);
        ring(x,y,r,'#90fff8',max(2,.094*u),1,fy,0,TAU,.08);
        regular(c,x,y,r*.92,6,t*.84,'#80ffec',.95,u*.054,fy);
        regular(c,x,y,r*.74,4,-t*.92,'#f5ffff',.98,u*.049,fy);
        ring(x,y,r*(.46+.37*k),'#fffada',max(1.2,u*.032),1,fy);
        glow(x,y,u*1.26,'#13ffff',.82);
        flare(x,y,u*.76,'#ffffff',1);
        const z=y-u*(1.46+.28*k);
        for(let i=0;i<2;i++){
          const y0=z-.3*u*i;
          for(const s of [-1,1]){
            line(x,y0,x+.34*u*s,y0-.29*u,u*.21,'#153553');
            line(x,y0,x+.34*u*s,y0-.29*u,u*.11,i?'#fff':'#76fff5');
          }
        }
      }else{
        const dx=x-px,dy=y-py,a=atan2(dy,dx),l=min(.39*w/(Math.abs(cos(a))||1),.35*h/(Math.abs(sin(a))||1));
        const xx=w*.5+l*cos(a),yy=h*.5+l*sin(a);
        c.save();c.translate(xx,yy);c.rotate(a);const size=max(11,.47*u)*(1+.14*k);
        poly(c,[[-size,-size],[size,0],[-size,size],[-size*.45,0]],'#032044',1);
        poly(c,[[-size*.7,-size*.66],[size*.68,0],[-size*.7,size*.66],[-size*.29,0]],'#68fff4',1);
        c.restore();
      }
    }
  }else if(t<d.until){
    ring(bx,by,2.44*u,'#ffe571',max(2,.12*u),1,fy,-PI/2,-PI/2+TAU*(d.until-t)/d.open);
  }
  c.restore();
}
function relay({sim:g,c,X,Y,px,py,u,fy,t,line,ring,glow,flare},reduced){
  const b=g.boss,d=g.relay;
  if(!b?.hp)return;
  const x=X(b.x),y=Y(b.y,1.13),at=t-d.flash;
  c.save();c.globalCompositeOperation='source-over';
  if(d.warn){
    const k=max(0,min(1,(d.next-t)/2.48)),sharp=Relay.counterNow(g)&&t>=d.ready;
    const r=u*(2.35+k*2),col=sharp?'#ffe04b':'#ff697d';
    ring(x,y,r,'#13163c',max(3,.16*u),.94,1);
    ring(x,y,r,col,max(2,.082*u),1,1,-PI/2,-PI/2+k*TAU);
    for(let j=0;j<4;j++){
      const a=PI*.5*j+(reduced?0:1.4*k);
      const xx=x+cos(a)*r,yy=y+sin(a)*r;
      line(xx,yy,x+cos(a)*(r+.37*u),y+sin(a)*(r+.37*u),u*.13,col,.99);
      flare(xx,yy,u*.38,col,.95);
    }
    if(sharp)ring(px,py,u*1.56,col,max(2,.113*u),1,fy);
  }
  if(at<.64){
    const k=at/.64,col=d.sharp?'#ffe573':g.base.color;
    ring(px,py,u*(.94+4*k),col,max(1,.14*u*(1-k)),1-k,fy);
    if(d.sharp&&!reduced){
      const a=Math.atan2(y-py,x-px);
      for(let i=-1;i<=1;i+=2){
        const angle=a+i*.56,r=u*(2.4+3.6*k),v=1-k;
        line(x-r*cos(angle),y-r*sin(angle),x+r*cos(angle),y+r*sin(angle),u*.46*v,col,.87*v);
        line(x-r*cos(angle),y-r*sin(angle),x+r*cos(angle),y+r*sin(angle),u*.18*v,'#ffffff',v);
      }
      glow(x,y,u*2.85,col,.86*(1-k));
    }
  }
  c.restore();
}
return {draw,court,crown,relay};
})();
