/* Diegetic telegraphs and objective markers. Align every cue with collision geometry. */
const FieldFX=(()=>{
const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
const sprites=new Map();
function sprite(name){
  if(sprites.has(name))return sprites.get(name);
  const img=new Image(),s=icon(name).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" ').replaceAll('currentColor','#ffffff');
  img.src='data:image/svg+xml,'+encodeURIComponent(s);sprites.set(name,img);return img;
}
function draw({sim:g,c,X,Y,w,h,px,py,fy,u,t,line,ring,glow,flare}){
  c.save();c.globalCompositeOperation='source-over';c.lineCap='butt';
  const z=g.stage,o=g.object,p=g.p,accent=g.zone.color;
  const motion=sin(t*5);
  if(g.depth>0||g.route?.path.at(-1)?.boon===4){
    for(const e of g.enemies){
      if(e.hp<=0||(!e.variant&&!e.hunter))continue;
      const x=X(e.x),y=Y(e.y),tint=e.variant?.[2]||'#ff567d';
      ring(x,y,e.r*u*1.44,tint,.08*u,.75);
      if(e.variant){
        const size=max(10,u*.42),img=sprite(e.variant[1]);
        if(img.complete&&img.naturalWidth){
          ring(x,y-2.91*u,size,tint,1.7,1,1,0,TAU,.7);
          c.globalAlpha=1;c.drawImage(img,x-size*.68,y-2.91*u-size*.68,size*1.36,size*1.36);
        }
      }
    }
  }
  if(g.shield>0){
    ring(px,py-.67*u,u*1.1,'#70ffed',1.75,.56,1,0,TAU,.042);
    ring(px,py-.67*u,u*1.16,'#c5fffe',2.2,.82,1,t*3,t*3+1.2);
  }
  if(!g.endless&&o&&z===7){
    const x=X(o.x),y=Y(o.y),r=o.r*u;
    c.beginPath();c.rect(0,0,w,h);c.moveTo(x+r,y);c.ellipse(x,y,r,r*fy,0,0,TAU);
    c.fillStyle=g.inside?'#35115b':'#e80c52';c.globalAlpha=g.inside?.23:.24+.08*motion;c.fill('evenodd');
    ring(x,y,r,'#c68bff',.085*u,.94);ring(x,y,r-.15*u,'#ffffff',1,.82);
    for(let i=0;i<18;i++){
      const a=t*.19+TAU*i/18;
      ring(x,y,r+.23*u,accent,.134*u,.72,fy,a,a+.17);
      flare(x+r*cos(a),y+r*fy*sin(a),.23*u,'#e9ceff',.72);
    }
  }
  for(const f of g.fields){
    const d=f.age-f.wait,k=Math.min(1,f.age/f.wait),active=d>=0;
    const x=X(f.x),y=Y(f.y),r=f.r*u,blink=.24+.15*motion;
    const col=({ice:'#68dcff',lava:'#ff6819',ring:'#52e7ff',sand:'#ffc04d'})[f.type]||'#ff3459';
    if(f.type==='line'||f.type==='dash'){
      c.save();c.translate(x,y);c.scale(1,fy);c.rotate(f.a);
      const start=f.len?0:-42*u,end=f.len?f.len*u:42*u;
      c.fillStyle=col;c.globalAlpha=active?.61:.16;
      c.fillRect(start,-r,end-start,2*r);
      line(start,-r,end,-r,.066*u,col,.93);line(start,r,end,r,.066*u,col,.93);
      line(start,0,end,0,active?.36*u:r*k*1.7,active?'#fff1c6':col,active?.99:blink);
      if(!active){
        for(let i=start+(t*7%2.2)*u;i<end-u;i+=u*2.2){
          line(i,-r*.48,i+u*.49,0,1.5,'#ffebe0',.76);
          line(i,r*.48,i+u*.49,0,1.5,'#ffebe0',.76);
        }
      }else {glow(0,0,r*2,col,.67)}
      c.restore();continue;
    }
    if(f.type==='ring'){
      if(active){
        ring(x,y,r,col,u*.86,.42);ring(x,y,r,'#fff',.064*u,.97);
        ring(x,y,r-.38*u,'#56d0ff',.063*u,.87);
        for(let i=0;i<24;i++)flare(x+r*cos(i*TAU/24+t*.27),y+fy*r*sin(i*TAU/24+t*.27),.25*u,'#edffff',.74);
      }else ring(x,y,(1+2.5*(1-k))*u,col,3,.91,fy,0,TAU,.12);
      continue;
    }
    const fade=active?min(1,(f.duration-d)*2):1;
    ring(x,y,r,col,2,fade*.86,fy,0,TAU,fade*(active?.24:.125));
    if(!active){
      ring(x,y,r,'#fff2b1',u*.082,1,fy,-PI/2,-PI/2+TAU*k);
      ring(x,y,r*k,'#ff425e',2,.95,fy,0,TAU,.12);continue;
    }
    for(let j=0;j<8;j++){
      const a=j*TAU/8+t*.86;
      if(f.type==='sand'){
        ring(x,y,(1-j*.11)*r,'#ffc686',u*.16,fade*.55,fy,a,a+2.9);
      }else if(f.type==='ice'){
        const q=x+.82*r*cos(a),v=y+.82*fy*r*sin(a);
        line(x,y,q,v,.082*u,'#b5efff',fade*.65);flare(q,v,.21*u,'#ddfbff',fade);
      }else{
        const v=.74+.22*cos(t*2+j),q=x+v*r*cos(a),y1=y+v*r*fy*sin(a);
        glow(q,y1,.81*u,col,.84*fade);
        flare(q,y1-(.6+.54*sin(t*4+j))*u,.18*u,'#ffc342',fade);
      }
    }
  }
  if(!g.endless&&o){
    const ox=X(o.x),oy=Y(o.y),r=u*o.r;
    const gold=[1,2,4,6].includes(z)?'#ffdf66':accent;
    const d=Math.hypot(px-ox,py-oy);
    if(z!==7){
      ring(ox,oy,r*1.03,'#08162d',4,.62);
      ring(ox,oy,r,gold,2,.92,fy,0,TAU,z===2?.04:.132);
      for(let j=0;j<4;j++){
        const a=t*.84+j*PI/2;
        ring(ox,oy,r+u*.081,gold,3,.95,fy,a,a+.52);
      }
      if((z===0||z===4)&&o.hold>0)ring(ox,oy,r-.11*u,'#ffffff',.176*u,.98,fy,-PI/2,-PI/2+TAU*min(1,o.hold/(z?1.2:1.5)));
      if(z===5){
        ring(ox,oy-u*.54,r*.88,gold,2,.92,1,0,TAU,.12);
        ring(ox,oy-u*.54,r*.75,'#e6ffff',.136*u,.79,1,3.59,4.45);
      }
    }
    if(z!==7||!g.inside){
      const mr=max(12,min(24,.47*u)),limitX=w*.5-mr*1.5,limitY=h*.5-mr*2.5;
      const by=oy-(z===2?2.57:2.15+.16*motion)*u;
      const dx=ox-w*.5,dy=by-h*.5,clip=min(1,limitX/abs(dx),limitY/abs(dy));
      const x=w*.5+dx*clip,y=h*.5+dy*clip;
      if(clip===1&&z!==7&&d>u*1.86){
        const grad=c.createLinearGradient(x,by,x,oy);
        grad.addColorStop(0,gold+'05');grad.addColorStop(1,gold+'6f');
        c.fillStyle=grad;c.globalAlpha=.84;c.fillRect(x-.2*u,by,.4*u,oy-by);
      }
      if(d>u*5){
        const angle=Math.atan2(oy-py,ox-px);
        c.save();c.translate(px+2.36*u*cos(angle),py+2.36*u*sin(angle));c.rotate(angle);
        c.beginPath();c.moveTo(.27*u,0);c.lineTo(-.22*u,-.24*u);c.lineTo(-.1*u,0);c.lineTo(-.22*u,.24*u);c.closePath();
        c.fillStyle=gold;c.strokeStyle='#0f1839';c.lineWidth=2.4;c.globalAlpha=.98;c.stroke();c.fill();c.restore();
      }
      glow(x,y,mr*2.35,gold,.5);
      ring(x,y,mr,'#111c38',4,1,1,0,TAU,.94);
      ring(x,y,mr,gold,2,.97,1);
      const sym=sprite(['pin','bell','crit','fury','timer','air','haste','eclipse'][z]);
      if(sym.complete&&sym.naturalWidth){c.globalAlpha=1;c.drawImage(sym,x-mr*.62,y-mr*.62,mr*1.24,mr*1.24)}
      if(clip===1&&z!==7){
        line(x-mr*.34,y+mr*1.33,x,y+mr*1.69,2.4,gold,1);
        line(x+mr*.34,y+mr*1.33,x,y+mr*1.69,2.4,gold,1);
      }
    }
  }
  c.restore();
}
return {draw};
})();
