// The observatory. The engraved floor repeats in world space, with a second
// slower sky below. Facets and hanging prisms share two instanced meshes.
const SkyDeck=(()=>{
const {PI,cos,sin,round}=Math,tau=PI*2,span=32;
const themes=[
  ['#191833','#35416c','#754575','#eea184','#9ce5ff','#f7cc83','#34314f','#162442'],
  ['#0b1431','#2c3c83','#463681','#639ff5','#a0fffd','#d9b3ff','#212e54','#10172e'],
  ['#271333','#613c7b','#a14c75','#ffcb7f','#ffd6cb','#ffe29e','#422c48','#1c1931']
];
function firmament(g,rnd,c){
  g.scale(1/32,1/32);
  g.fillStyle=c[0];g.fillRect(0,0,1024,1024);
  function glow(x,y,r,col,alpha){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const a=x+i*1024,b=y+j*1024;
      if(a+r<0||b+r<0||a-r>1024||b-r>1024)continue;
      g.globalAlpha=alpha;
      const w=g.createRadialGradient(a,b,0,a,b,r);
      w.addColorStop(0,col);w.addColorStop(1,col+'00');g.fillStyle=w;g.fillRect(a-r,b-r,r*2,r*2);
    }
  }
  for(let i=0;i<480;i++){
    const x=rnd()*1024,k=rnd();
    const y=(2603-x+sin(x*.01227)*100+(k-.5)*510)%1024;
    glow(x,y,40+rnd()*155,c[i%3+1],.06+rnd()*.11);
  }
  for(let i=0;i<1570;i++){
    const x=5+rnd()*1014,y=5+rnd()*1014,r=.36+rnd()**6*1.63;
    g.globalAlpha=.27+rnd()*.57;g.fillStyle=c[i%2+4];g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    if(i%42===0){
      g.fillStyle='#fffbe7';g.fillRect(x-.53,y-5,1,10);g.fillRect(x-3,y-.6,6,1.2);
      glow(x,y,15,c[4],.54);
    }
  }
  g.globalAlpha=1;
}
function planisphere(g,c,mode){
  const [,,,,f,gold,light,dark]=c;
  g.translate(16,16);g.lineJoin='round';
  function path(paint,w,draw){
    g.beginPath();draw();
    if(!w){g.fillStyle=paint;g.fill()}else{g.lineWidth=w;g.strokeStyle=paint;g.stroke()}
  }
  const ring=(r,p,w,a=0,b=tau)=>path(p,w,()=>g.arc(0,0,r,a,b));
  const line=(p,w,...coords)=>path(p,w,()=>{for(let j=0;j<coords.length;j+=2)g.lineTo(coords[j],coords[j+1]);if(!w)g.closePath()});
  function sections(n,fn,phase=0){
    g.save();g.rotate(phase);
    for(let i=0;i<n;i++){fn(i);g.rotate(tau/n)}
    g.restore();
  }
  const gem=(x,y,r,h,color,width=0)=>line(color,width,x-r,y,x,y-h,x+r,y,x,y+h,x-r,y);
  // Narrow bridges join the dials, leaving open sky between them.
  sections(4,()=>{
    g.fillStyle=dark+'de';g.fillRect(10,-2.08,6,4.16);
    for(const m of [-1,1]){
      for(const i of [1.92,2.04,1.42])line(gold+'85',.033,10,i*m,16,i*m);
      for(let j=11;j<=16;j+=.42)line(f+'50',.036,j,1.6*m,j+.26,1.75*m);
    }
    for(let j=11;j<=16;j+=.8)line(f+'40',.025,j,1.38,j-.72,0,j,-1.38);
    gem(13.8,0,.97,.64,gold+'95',.048);gem(13.8,0,.52,.28,f+'77');
  });
  const halo=g.createRadialGradient(0,0,1.5,0,0,11.5);
  halo.addColorStop(0,light+'fe');halo.addColorStop(.58,dark+'e8');halo.addColorStop(.83,light+'fd');halo.addColorStop(1,dark);
  ring(11.52,halo,0);
  for(const [r,w,a,col] of [[11.49,.07,'da'],[11.29,.08,'f5',f],[11.06,.14,'ba'],[10.83,.036,'bd'],[10.17,.025,'be'],[9.91,.085,'ab'],[9.74,.044,'a3',f],[9.28,.032,'52'],[6.75,.052,'56',f],[6.62,.03,'96'],[4.62,.045,'60'],[4.35,.034,'75'],[2.23,.04,'74',f],[1.95,.042,'86']])ring(r,(col||gold)+a,w);
  sections(48,i=>{
    const major=i%4===0;
    line((major?gold:f)+'50',.03,6.78,0,9.7,0);
    line(gold+'91',.048,10.2,0,10.37,0);
    for(let j=1;j<5;j++){
      g.save();g.rotate(j*tau/240);line(f+'65',.029,10.2,0,10.28,0);g.restore();
    }
    if(!major)gem(10.55,0,.086,.074,gold+'ad');
    line(gold+'39',.027,2.3,0,4.35,0);
  });
  sections(12,i=>{
    const large=i%3===0;
    const tip=large?10.36:9.42;
    line((i%2?f:gold)+'17',0,1.47,0,4.22,-.69,tip,0,4.22,.69);
    line(gold+'66',.032,2.3,.14,4.21,.69,tip,0,4.21,-.69,2.3,-.14);
    line(f+'33',.026,1.49,0,tip,0);
    gem(6.64,0,.43,.18,gold+'82',.04);
    gem(10.55,0,.46,.5,dark);gem(10.55,0,.45,.5,gold+'d0',.052);gem(10.55,0,.25,.24,large?f:gold+'a6');
    ring(11.28,gold+'a9',.11,.04,.29);
    line(f+'40',.036,7.08,.62,7.29,1.964,6.46,2.93);
    gem(7.3,1.964,.16,.16,gold+'9a');
  },PI/12);
  sections(4,()=>{
    line(gold+'93',.034,2,0,3.92,-.38,8.94,0,3.92,.38,2,0);
    line(f+'4a',0,2.36,0,3.91,-.37,8.94,0);
  });
  sections(8+mode*2,()=>{line(f+'56',.036,.24,0,1.28,-.37,1.86,0,1.28,.37,.24,0)});
  ring(.36,gold+'8e',.045);gem(0,0,.26,.26,f+'9c');
}
function build(root,keep,clock,mode){
  const T=THREE,c=themes[mode-1],dummy=new T.Object3D();
  let seed=10;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const make=(res,step,h,fn,alpha)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=res;
    const g=canvas.getContext('2d');g.scale(res/span,res/span);fn(g);
    const tex=keep(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,5);
    const surface=new T.Mesh(keep(new T.PlaneGeometry(step*5,step*5)),keep(new T.MeshBasicMaterial({map:tex,transparent:alpha,depthWrite:!alpha})));
    surface.renderOrder=alpha?-11:-17;surface.rotation.x=-PI/2;root.add(surface);surface.position.y=h;
    return surface;
  };
  const stars=make(1024,48,-25,g=>firmament(g,rnd,c),false);
  const dial=make(1536,span,-.02,g=>planisphere(g,c,mode),true);
  // Two independent orbital bands. The vertex positions and colors are
  // generated just once. Extra prisms hang between the platforms, below foot level.
  const geo=new T.BufferGeometry(),verts=[],cols=[];
  const vertex=(a,r,h,color)=>{
    verts.push(r*cos(a),h,r*sin(a));cols.push(...new T.Color(color).toArray());
  };
  for(let id=0;id<2;id++){
    const rad=11.88+id*.77,H=-.23-id*1.12;
    for(let j=0;j<360;j++){
      const start=j*tau/360,end=start+tau/360;
      if(j%60>49)continue;
      const col=j%60<2?c[4]:c[5];
      for(const [x,y] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
        const a=x?end:start;
        vertex(a,rad+y*(j%60<2?.31:.074),H+.37*sin(a*4),col);
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  const bands=new T.InstancedMesh(keep(geo),keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),25);
  root.add(keep(bands));bands.frustumCulled=false;
  const locs=[];
  for(let i=0;i<16;i++){
    const a=(i+.5)*tau/16,r=i%2===0?12.8:14.8;
    locs.push([r*cos(a),r*sin(a),i%2?1.75:1.25,a]);
  }
  const prisms=new T.InstancedMesh(keep(new T.OctahedronGeometry(1)),keep(new T.MeshStandardMaterial({roughness:.34,metalness:.24,flatShading:true})),25*locs.length);
  root.add(keep(prisms));prisms.frustumCulled=false;
  const cells=[];
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)cells.push([i*span,j*span]);
  for(let i=0;i<prisms.count;i++)prisms.setColorAt(i,new T.Color(i%2?c[4]:c[5]));
  return {update(t,x,z,still){
    const u=still?0:t;
    const ax=span*round(x/span),az=span*round(z/span);
    stars.position.x=x*.36+48*round(x*.64/48);stars.position.z=z*.36+48*round(z*.64/48);
    dial.position.x=bands.position.x=prisms.position.x=ax;dial.position.z=bands.position.z=prisms.position.z=az;
    let n=0,m=0;
    for(const [i,j] of cells){
      const dx=x-ax-i,dz=z-az-j;
      if(Math.abs(dx)>59||Math.abs(dz)>59)continue;
      dummy.position.set(i,0,j);dummy.rotation.set(0,u*.085,0);dummy.scale.set(1,1,1);dummy.updateMatrix();bands.setMatrixAt(n++,dummy.matrix);
      for(const [px,pz,r,a] of locs){
        dummy.position.set(i+px,-r+.36*sin(u*1.38+a*3)-.66,j+pz);
        dummy.scale.set(.44*r,r,.44*r);dummy.rotation.set(0,a+.44*u,0);
        dummy.updateMatrix();prisms.setMatrixAt(m++,dummy.matrix);
      }
    }
    bands.count=n;prisms.count=m;bands.instanceMatrix.needsUpdate=prisms.instanceMatrix.needsUpdate=true;
  }};
}
return {build};
})();
