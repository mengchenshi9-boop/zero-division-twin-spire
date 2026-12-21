/* Regional arenas. Canvas tiles are baked once per visit. Low, instanced
   scenery sits above the deck, with real perspective and parallax in motion. */
const Regions=(()=>{
const {PI,sin,cos,abs}=Math,TAU=PI*2;
const tones=[
 ['#1a2a45','#193e71','#51e3ff','#bbeeff'],
 ['#39263f','#653953','#ff8fbc','#ffc592'],
 ['#191838','#373478','#df6aff','#38f1ff'],
 ['#13334b','#245570','#5ce5df','#acf9ff'],
 ['#50332d','#845133','#ffd482','#ffb24a'],
 ['#0c2946','#06516b','#4ce0ff','#7bffd2'],
 ['#292236','#532633','#f5562f','#ffb337'],
 ['#171530','#382560','#af79ff','#edbfff']
];
function paint(c,z,rng){
  const [lo,hi,a,b]=tones[z],tile=40;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function path(points,fill,stroke,width=.04,close=true){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  const line=(p,col,w=.04)=>path(p,null,col,w,false);
  function ring(x,y,r,w,col,start=0,end=TAU){
    c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function wash(x,y,r,col){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');rect(x-r,y-r,2*r,2*r,grad);
  }
  function wheel(x,y,r,pieces=16){
    ring(x,y,r+.25,.11,a+'42');ring(x,y,r,.07,b+'60');ring(x,y,r-.2,.033,b+'4a');
    for(let i=0;i<pieces;i++){
      const t=i*TAU/pieces;
      ring(x,y,r-.47,.17,i%3?a+'42':b+'76',t,t+TAU/pieces*.65);
      const pt=(d,e=0)=>[x+d*cos(t+e),y+d*sin(t+e)];
      path([pt(r-.83),pt(r-.06,.031),pt(r+.18),pt(r-.06,-.031)],b+'75');
    }
  }
  rect(0,0,40,40,lo);
  for(let i=0;i<95;i++)wash(rng()*tile,rng()*tile,1+rng()*10,hi+'75');
  if(z===1){
    // Slate shrine terraces and a vermilion footbridge over two koi channels.
    for(let j=-1;j<21;j++)for(let i=-1;i<11;i++){
      const x=4*i+2*(j&1),y=j*2;
      path([[x+.09,y+.04],[x+3.95,y+.04],[x+3.95,y+1.94],[x+.09,y+1.94]],rng()>.5?'#2319323d':'#f3aed90e','#180f293f');
      rect(x+.16,y+.1,3.7,.032,'#ffd8f01e');
    }
    for(const x of [8,31]){
      rect(x-1.5,0,3,40,'#1d2843');
      for(let j=0;j<40;j+=.45)line([[x-1.28,j],[x-.46,j+.16],[x+.32,j-.06],[x+1.3,j+.27]],'#be7ab437',.043);
      for(let s of [-1,1]){
        rect(x+s*1.57,0,.24,40,'#a04151');rect(x+s*1.57,0,.048,40,'#ffb06a97');
        for(let y=.8;y<40;y+=2.5)rect(x+s*1.56-.1,y,.45,.39,'#321f30');
      }
      for(let y of [9,27])for(let i=0;i<10;i++){
        rect(x-2.2,y+i*.39,4.6,.37,'#833d4c');rect(x-2.17,y+i*.39,4.54,.046,'#ffbc896b');
      }
    }
    function bloom(x,y,r,alpha){
      c.save();c.translate(x,y);c.globalAlpha=alpha;
      for(let i=0;i<5;i++){
        c.rotate(TAU/5);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-r*.68,-r*.3,-r*.38,-r*1.12,0,-r*.82);
        c.bezierCurveTo(r*.37,-r*1.12,r*.66,-r*.3,0,0);c.fillStyle=a;c.fill();
      }
      c.restore();
    }
    wheel(20,20,6.45,30);bloom(20,20,5.4,.22);
    for(let i=0;i<350;i++){
      const x=rng()*40,y=rng()*40;
      if(i%19===0)bloom(x,y,.2+rng()*.63,.21);
      c.save();c.translate(x,y);c.rotate(rng()*PI);
      path([[-.14,0],[0,-.057],[.15,.02],[.09,.089],[-.04,.06]],rng()>.25?'#ff98c560':'#ffdfcd8a');c.restore();
    }
  }else if(z===2){
    // Container docks, numbered crossing and wet electric reflections.
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*5,y=j*5;
      rect(x+.05,y+.1,4.86,4.75,'#0d163b63');rect(x+.15,y+.24,4.62,.05,'#6289c841');
      for(let k=0;k<5;k++)rect(x+.3+k*.27,y+.55,.15,.36,'#7b719e39');
      if((i+j)%3===0)rect(x+1.89,y+4.8,2.4,.058,a+'79');
    }
    for(const x of [3,33]){
      rect(x,0,4,40,'#151932ae');
      for(const i of [0,4]){
        rect(x+i,0,.11,40,b+'96');
        for(let y=0;y<40;y+=10)rect(x+i-.18,y+.55,.48,2.37,'#063551');
      }
      for(let y=0;y<40;y+=2.5)rect(x+1.97,y,.12,1.48,'#55a5e459');
    }
    for(const y of [6,30]){
      rect(0,y,40,3.32,'#171432d4');
      for(let x=0;x<40;x+=.72)path([[x,y+.24],[x+.55,y+.24],[x+1.4,y+1.6],[x+.55,y+3.01],[x,y+3.01],[x+.85,y+1.6]],x%5<.9?a+'53':a+'1b');
      rect(0,y+.01,40,.084,a+'85');rect(0,y+3.3,40,.084,b+'8a');
    }
    for(let i=0;i<9;i++){
      const x=rng()*36+2,y=rng()*32+4;
      for(let j=0;j<40;j++)rect(x-1+rng()*2,y+j*.11,rng()*2,.072,(i%2?a:b)+'1c');
    }
    c.font='900 italic 3.3px Arial';c.fillStyle='#aef2ff33';c.fillText('PORT   03',12.1,20.8);
    rect(12.35,21.48,15,.11,'#eab8ff32');
  }else if(z===3){
    // Faceted pack ice, fractured pressure ridges and snow imprints.
    const point=(i,j)=>[i*4+1.54*sin((i*13+j*17)*PI/5),j*4+1.42*cos((i*11-j*9)*PI/5)];
    const palette=['#9adeff0d','#06193723','#33b3ed20','#67fdff1b','#e8faff17'];
    for(let i=-1;i<=10;i++)for(let j=-1;j<=10;j++){
      const v=point(i,j),w=point(i+1,j),q=point(i+1,j+1),m=point(i,j+1);
      path([v,w,q],palette[Math.floor(rng()*5)],'#aff8ff30');
      path([v,m,q],palette[Math.floor(rng()*5)],'#80f4ff20');
      if(rng()<.15){line([m,v,w],lo,.16);line([m,v,w],a+'a1',.057)}
    }
    for(let i=0;i<7;i++){
      let x=3+rng()*34,y=1+rng()*29;
      for(let j=0;j<6;j++){
        const nx=x+rng()*4-2,ny=y+1.62;
        path([[x,y],[x+.16,y],[nx,ny],[x+1.6,y+2]],'#44edfa27');
        line([[x,y],[nx,ny]],b+'70',.05);x=nx;y=ny;
      }
    }
    for(const [x,y,r] of [[20,20,4],[5,8,2.3],[31,34,3]]){
      c.save();c.translate(x,y);c.strokeStyle=a;
      for(let i=0;i<6;i++){
        c.rotate(PI/3);line([[0,0],[0,r]],b+'38',.083);
        for(let s of [-1,1])line([[0,r*.62],[r*.2*s,r*.85]],b+'35',.07);
      }c.restore();
    }
  }else if(z===4){
    // Ripple dunes and recessed astronomical mosaics.
    for(let j=-6;j<110;j++){
      const pts=Array.from({length:81},(_,i)=>[i*.5,j*.4+sin(i*TAU/40+j*.09)*.52+sin(i*TAU/80+j*.025)*1.44]);
      line(pts,j%5?'#ffc47716':'#ffcb722b',.073);
    }
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const x=6+i*4.6,y=6+j*4.6;
      if(rng()<.24&&(i===0||j===0||i===5||j===5))continue;
      path([[x+.15,y+.1],[x+4.46,y+.1],[x+4.52,y+4.37],[x+.58,y+4.54],[x+.1,y+4]],'#533339d9','#be804446',.08);
    }
    wheel(20,20,9.48,40);wheel(20,20,6.17,24);wheel(20,20,1.52,12);
    for(let i=0;i<16;i++){
      const t=i*TAU/16;
      const pt=(d,e=0)=>[20+d*cos(t+e),20+d*sin(t+e)];
      path([pt(1.77),pt(3,.18),pt(i%2?4.26:5.75),pt(3,-.18)],i%2?a+'26':a+'3e',b+'43');
    }
    for(const x of [3,37]){
      rect(x-.25,0,.54,40,'#351d2d94');
      for(let j=0;j<40;j+=1.23)path([[x,j],[x+.13,j+.25],[x,j+.78],[x-.13,j+.25]],'#ffb9528a');
    }
  }else if(z===5){
    // Glass seafloor with interference caustics, sunken compass and brass ribs.
    for(let k=0;k<3;k++)for(let j=-1;j<17;j++){
      const pts=Array.from({length:121},(_,i)=>[i/3,2.5*j+sin(i*TAU/30+k*1.64)*.74+sin(i*TAU/60+j*.9)*1.08]);
      line(pts,k===0?'#7cfff43b':'#7cffe926',k===1?.094:.042);
    }
    for(const [x,y,r] of [[20,20,12.3],[20,20,5.13],[0,0,8],[40,0,8],[40,40,8],[0,40,8]]){
      ring(x,y,r,.72,'#143652b6');wheel(x,y,r,24);
      for(let i=0;i<12;i++){
        const d=i*TAU/12;
        line([[x+cos(d)*r*.49,y+sin(d)*r*.49],[x+cos(d)*r,y+sin(d)*r]],'#58e5f739',.072);
      }
    }
    for(let i=0;i<147;i++)ring(rng()*40,rng()*40,.06+rng()*.27,.031,'#8bfcff38');
  }else if(z===6){
    // Foundry scaffolding, liquid steel trenches and cogwheels.
    for(let j=0;j<10;j++)for(let i=0;i<10;i++){
      const x=i*4,y=j*4;
      rect(x+.06,y+.06,3.88,3.88,'#2f2630b9');rect(x+.13,y+.14,3.66,.057,'#c6967841');
      for(let u of [.33,3.58])for(let v of [.35,3.6])rect(x+u,y+v,.11,.11,'#e3b18d49');
      if((i+j)%5===0)for(let k=0;k<5;k++)rect(x+.53,y+1+k*.39,2.9,.17,'#1c1a26');
    }
    for(const x of [8,32]){
      rect(x-1.6,0,3.2,40,'#17101e');rect(x-1,0,2,40,'#973327');
      for(let i=0;i<80;i++)wash(x+rng()-.5,rng()*40,1.28,'#ff702752');
      for(let j=0;j<40;j+=.67)rect(x-1.27,j,2.54,.21,'#2f2432');
      for(let s of [-1,1]){
        rect(x+s*1.45,0,.085,40,b+'8a');
        for(let j=0;j<40;j+=1)path([[x+s*1.65,j],[x+s*2,j+.3],[x+s*2,j+.7],[x+s*1.65,j+.4]],'#ffc15370');
      }
    }
    for(const [x,y,r] of [[20,20,5.85],[15,34,3.2],[26,5,3.8]]){
      for(let i=0;i<18;i++){
        const q=i*TAU/18;
        ring(x,y,r,.85,'#1d1c29',q,q+.17);ring(x,y,r*.59,.86,'#201c2d',q,q+.23);
      }
      ring(x,y,r-.58,.65,'#17172a');ring(x,y,r-.58,.113,'#ff7b2e86');
      ring(x,y,r*.40,.13,'#ed923962');
    }
  }else{
    // Shattered violet planisphere with constellations and orbits.
    for(let i=0;i<70;i++){
      const x=rng()*40,y=rng()*40;
      wash(x,y,1.7+rng()*5,i%2?'#6829e027':'#b15bfb11');
      path([[x,y],[x+rng()*3,y+rng()*3],[x-2+rng(),y+rng()*4]],'#08072049','#bd77f827');
    }
    for(let i=0;i<1100;i++){
      const x=rng()*40,y=rng()*40,r=.018+rng()*.04;
      rect(x,y,r,r,i%6?'#dccafa6c':'#c1f0ffcc');
      if(i%23===0){wash(x,y,.42,a+'82');rect(x-.22,y,.46,.027,'#e4baff99');rect(x,y-.24,.02,.5,'#f1e2ffcf')}
    }
    for(const r of [3.54,8.81,15.52])wheel(20,20,r,Math.floor(5*r));
    for(let i=0;i<12;i++){
      const t=i*TAU/12, q=(r,u=0)=>[20+r*cos(t+u),20+r*sin(t+u)];
      path([q(4),q(9,.185),q(14.8),q(9,-.185)],'#2c235584',b+'37');
      line([q(4),q(14.8)],a+'4a');
    }
  }
  for(let i=0;i<400;i++)rect(rng()*40,rng()*40,rng()*.074+.03,.034,b+'45');
  // Softer values keep the silhouettes of enemies and pickups readable.
  rect(0,0,40,40,'#0a102622');
}
function build(root,z,keep,rng){
  const T=THREE,group=new T.Group();root.add(group);group.rotation.y=.155;
  const shapes={},list={},[lo,hi,a,b]=tones[z];
  const object=new T.Object3D();
  function add(shape,x,y,d,w,h,l,col,az=0,tilt=0,lean=0){
    (list[shape]??=[]).push([x,y,d,w,h,l,col,az,tilt,lean]);
  }
  const box=(...args)=>add('box',...args);
  const post=(x,d,s,col)=>{
    add('tube',x,.19,d,.53,.38,.53,'#191629');
    add('tube',x,.61*s,d,.27,.88*s,.27,col);
    add('tube',x,1.075*s,d,.45,.18*s,.45,b);
    add('tube',x,1.19*s,d,.57,.13,.57,'#221824');
  };
  if(z===1){
    for(const x of [-12,11])for(const j of [-12,8]){
      for(const s of [-1,1]){
        box(x+s*1.9,.86,j,.25,1.72,.27,'#b33f46');
        box(x+s*1.9,.25,j,.48,.5,.5,'#2e1f32');
        box(x+s*1.9,.99,j,.32,.13,.34,'#fdb464');
        post(x+s*2.62,j+1.5,.8,'#e6393f');
      }
      box(x,1.52,j,4.82,.21,.24,'#cb4a41');
      box(x,1.93,j,5.05,.24,.36,'#762331');
      box(x,2.1,j,5.53,.14,.5,'#211933');
      box(x,1.72,j,.49,.68,.33,'#ffc666');
      box(x,1.71,j+.03,.37,.54,.34,'#6a2437');
    }
    for(let i=0;i<7;i++){
      const x=i%2?-6:6,d=i*5.2-17;
      for(let k=0;k<9;k++)add('rock',x+rng()*1.55,.2+rng()*.46,d+rng()*1.34,.72,.63,.76,k%2?'#c7608f':'#e78098');
    }
  }
  if(z===2){
    for(let i=0;i<7;i++){
      const x=i%2?10.5:-9.5,d=i*5.6-17;
      box(x,.43,d,3.68,.86,1.62,i%2?'#39295a':'#1e4564');
      for(let k=-4;k<=4;k++)box(x+k*.36,.84,d,.11,.1,1.61,'#342349');
      box(x,.89,d-.68,3.7,.083,.067,i%2?a:b);box(x,.59,d+.81,2.82,.066,.03,i%2?b:a);
      post(x+2.35,d,1,i%2?'#67549e':'#20587c');
    }
  }
  if(z===3||z===7){
    for(let i=0;i<14;i++){
      const x=(i%2?1:-1)*(6+rng()*11.5),d=Math.floor(i/2)*5.36-17;
      for(let k=0;k<6;k++){
        const h=(.26+rng())*(k%3===0?1.84:.78);
        add('gem',x+.84*cos(k),h*.46,d+.68*sin(k),.41+rng()*.33,h,.48,k%3===0?a:k%3===1?hi:z===3?'#478ac5':'#58489f',k,.12*cos(k),.43*sin(k));
      }
      if(z===7)add('gem',x,1.27,d,.47,.83,.44,'#e7bcff',0,Math.PI/6,.72);
    }
  }
  if(z===4){
    for(const x of [-12,-6,6,12])for(const d of [-13,12]){
      box(x,.22,d,1.45,.45,1.45,'#684338');
      box(x,.5,d,1.14,.18,1.14,'#d28e47');
      box(x,1.11,d,.75,1.15,.75,'#9b5d3e');
      add('cone',x,1.99,d,1.07,.76,1.07,'#e0a159',PI/4);
      box(x,1.11,d+.39,.083,.96,.032,b);
      for(let k=0;k<5;k++)add('rock',x+rng()*1.94,.16,d+rng()*1.4,.37,.32,.38,'#754436');
    }
  }
  if(z===5){
    for(let i=0;i<17;i++){
      const x=(i%2?1:-1)*(6+rng()*12),d=-18+rng()*36;
      add('rock',x,.16,d,1.94,.65,1.51,'#132a4e');
      for(let k=0;k<7;k++){
        const h=.35+rng()*1.3,tilt=(k-3)*.23;
        add('tube',x-tilt,.36+h/2,d+.45*cos(k),.13,h,.13,k%2?'#3866ac':'#a8529e',0,.33*cos(k),tilt);
        add('rock',x-tilt-h/2*sin(tilt),.36+h*cos(tilt),d+.58*cos(k),.23,.26,.23,k%2?'#4cc1d7':'#e687b0');
      }
    }
  }
  if(z===6){
    for(const x of [-12,12])for(let d=-16;d<=16;d+=8){
      for(const s of [-1,1]){
        add('tube',x+s*1.48,.58,d,.44,1.16,.44,'#47303b');
        add('tube',x+s*1.48,.86,d,.56,.12,.56,a);
        box(x+s*1.48,.27,d,.69,.41,.69,'#211c2e');
      }
      add('tube',x,1.12,d,.58,3.49,.58,'#654332',0,0,PI/2);
      for(let k=-1;k<=1;k++)add('tube',x+.94*k,1.12,d,.68,.18,.68,k?b:'#2a1f2f',0,0,PI/2);
    }
  }
  const mat=keep(new T.MeshLambertMaterial({flatShading:true}));
  // Wrap groups every 40 units with no discontinuity even on wide monitors.
  for(const k of Object.keys(list)){
    const geo=keep(k==='tube'?new T.CylinderGeometry(.5,.5,1,8):k==='rock'?new T.DodecahedronGeometry(.5,0):
      k==='cone'?new T.ConeGeometry(.5,1,4):k==='gem'?new T.OctahedronGeometry(.5):new T.BoxGeometry());
    const mesh=keep(new T.InstancedMesh(geo,mat,list[k].length*9));mesh.frustumCulled=false;
    let n=0;
    for(const it of list[k]){
      const [x,y,d,w,h,l,col,az,tilt,lean]=it;
      object.rotation.set(tilt,az,lean);object.scale.set(w,h,l);
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        object.position.set(x+i*40,y,d+j*40);object.updateMatrix();
        mesh.setMatrixAt(n,object.matrix);mesh.setColorAt(n++,new T.Color(col).multiplyScalar(.56));
      }
    }
    group.add(mesh);
  }
  const ambient=keep(new T.InstancedMesh(keep(z===5?new T.IcosahedronGeometry(.5,0):new T.PlaneGeometry(1,1)),
    keep(new T.MeshBasicMaterial({color:z===1?'#ff9bce':a,side:T.DoubleSide,transparent:true,opacity:z===5?.4:.77,depthWrite:false})),128));
  ambient.frustumCulled=false;root.add(ambient);
  const seeds=Array.from({length:128},()=>[rng()*40-20,rng()*40-20,rng()*6,rng()*TAU]);
  const wrap=x=>x-40*Math.round(x/40);
  function animate(t,px,pz){
    let i=0;
    for(const [x,y,h,r] of seeds){
      const lift=z===1||z===3||z===2?-1:1,s=z===3?.094:z===2?.033:.14;
      const u=x+t*(z===1?2.33:.42)+sin(r+t)*.64,v=y+cos(t*.74+r)*.97+t*.23;
      object.position.set(px+wrap(u-px),.1+((h+t*lift*(z===2?5.3:.88))%6+6)%6,pz+wrap(v-pz));
      object.rotation.set(-.36,z===2?.03:t+r,z===2?.25:r+t*.88);
      object.scale.set(s,z===2?.52:s*(z===1?1.79:1),s);object.updateMatrix();ambient.setMatrixAt(i++,object.matrix);
    }
    ambient.instanceMatrix.needsUpdate=true;
  }
  return {group,animate};
}
function boss(z,api){
  const {box,horn,plate,oval,both,joint,eyes}=api;
  const ink=0x100e2b,metal=0x393763,gold=0xffc357,ice=0xa5ffff,white=0xfff3eb;
  const tint=[0,0xff4f87,0xeb47fc,0x44edee,0xffac29,0x32c5ff,0xff542b,0xa964ff][z];
  const glow=[0,0xffeeb1,0x64faff,0xe0ffff,0x8afffc,0x89ffe8,0xffdf56,0xffa8ee][z];
  function jewel(x,y,d,r,col=tint){
    plate([[x,y+r],[x+r*.55,y],[x,y-r],[x-r*.55,y]],d,.18,col,.22,.8);
    plate([[x,y+r*.62],[x+r*.17,y],[x,y-r*.45],[x-r*.2,y]],d+.013,0,white,0,1);
  }
  function crown(n,r,depth,width=1){
    joint(4);
    for(let i=0;i<n;i++){
      const a=TAU*i/n;
      const pt=(k,d)=>[cos(a+d)*k,sin(a+d)*k];
      plate([pt(r-.067,-.89*PI/n),pt(r,-.89*PI/n),pt(r,.89*PI/n),pt(r-.067,.89*PI/n)],depth,.12,glow,.07,1);
      plate([pt(r-.28*width,0),pt(r,.09*width),pt(r+.39*width,0),pt(r,-.09*width)],depth+.05,.16,tint,.2,.51);
    }
    joint(0);
  }
  if(z===1){
    // A white fox mask with four pairs of articulated tails and red silk ties.
    both((s,p)=>{
      joint(s*2);
      for(let k=0;k<4;k++){
        const a=k*.58-.86,q=(d,e=0)=>[d*cos(a+e),d*sin(a+e)];
        p([q(.38),q(1.48,-.19),q(2.34,-.17),q(1.89,.07),q(1.34,.19)],-.33-k*.07,.36,k%2?0xff718c:0xffd9e1,.25);
        p([q(1.69,-.15),q(2.34,-.17),q(1.85,.047)],-.28-k*.07,.04,tint,.11,.73);
      }
      joint(0);
      p([[.26,.61],[1.01,1.76],[.99,.58],[.68,.11]],.23,.53,white,.14);
      p([[.43,.65],[.9,1.42],[.8,.58]],.27,.12,tint,.08,.64);
      p([[.55,-.19],[1.36,-.57],[1.01,-.67],[1.35,-1.22],[.44,-.89]],.12,.25,0xb9154b,.12);
      horn([s*.84,-.44,.1],[s*.95,-1.21,.42],.071,.082,gold,.6);
      jewel(s*.95,-1.25,.52,.19,gold);
    });
    oval(0,.13,.27,.97,.93,.68,white,.064,12,8);
    both((s,p)=>{
      p([[0,.75],[.88,.38],[.86,-.18],[0,-1.03]],.95,.94,white,.16);
      p([[.08,.11],[.8,.48],[.63,-.02],[.17,-.16]],.98,.22,0x9f193b,.12);
      p([[.17,.074],[.67,.31],[.44,.053],[.23,-.022]],1.01,.13,glow,0,1);
      p([[.33,-.38],[.99,-.18],[.63,-.55]],.97,.13,tint,.1);
    });
    jewel(0,.52,1.03,.35);jewel(0,-.49,1.06,.21,ink);
  }
  if(z===2){
    // Split swept wings, ion engines and a long mechanical beak.
    both((s,p)=>{
      joint(2*s);
      for(let i=0;i<4;i++){
        const y=1.21-i*.47,x=2.67-i*.17;
        p([[.4,.21-i*.19],[x-.41,y],[x,y+.06],[x-.55,y-.55],[.63,-.35-i*.23]],-.2-i*.06,.42,i%2?0x7347e5:metal,.22);
        p([[.78,.15-i*.2],[x-.18,y-.04],[x-.61,y-.27]],-.156-i*.06,0,i%2?glow:tint,0,.9);
      }
      joint(s*3);box(s*1.02,-.54,.59,.55,1.34,.72,ink,.19);
      for(let i=0;i<3;i++)box(s*1.02,-.44-i*.18,.65,.34,.085,.04,glow,.08,.97);
    });
    oval(0,.12,.11,.88,.85,.81,metal);
    both((s,p)=>{
      p([[.08,.32],[.95,1.4],[.72,.19],[.21,-.18]],.87,.6,tint,.23);
      p([[.11,.2],[.73,.64],[.52,.07]],.92,.22,ice,.22,1);
      p([[.05,-.26],[.81,-.21],[.53,-.68],[.34,-1.61]],.52,.71,0x6141b6,.24);
    });
    plate([[0,.26],[.31,-.29],[0,-.96],[-.31,-.29]],1.09,.72,glow,.34,.59);
    jewel(0,.65,.86,.52,0xff51e5);
  }
  if(z===3){
    crown(12,1.84,-.66,.77);
    joint(5);
    for(let i=0;i<6;i++){
      const a=TAU*i/6;
      horn([.6*cos(a),.6*sin(a),-.45],[2.38*cos(a),2.38*sin(a),-.46],.39,0,0x50d6ff,.18,4);
    }
    joint(0);
    both((s,p)=>{
      p([[.05,.56],[.99,1.75],[.79,.28],[.44,-.19]],.48,.82,tint,.31);
      p([[.24,-.23],[1.34,.41],[.83,-.91],[.18,-1.43]],.59,1.08,0x428ddb,.3);
      p([[.48,-.38],[.94,-.2],[.57,-.83]],.62,.18,ice,.28,.84);
    });
    oval(0,.11,.33,.85,.62,.49,ink);eyes(.86,0x00b9ff,white);
    jewel(0,.79,.81,.95,0xb0fafd);jewel(0,-.83,.88,.71,tint);
  }
  if(z===4){
    crown(16,1.79,-.63);
    joint(5);
    for(let k=0;k<8;k++){
      const a=k*PI/4;
      horn([cos(a)*1.12,sin(a)*1.12,-.34],[cos(a)*2.36,sin(a)*2.36,-.34],.25,0,gold,.34,4);
    }
    joint(0);box(0,.14,.64,1.62,1.68,1.01,0xb75f22,.18);
    both((s,p)=>{
      p([[.23,.78],[.67,1.22],[1.12,.97],[1.44,-1.23],[.64,-.67]],.52,.86,0xffae31,.13);
      for(let k=0;k<4;k++)p([[.68+.05*k,.57-.36*k],[1.15+.047*k,.76-.36*k],[1.18+.047*k,.51-.36*k],[.72+.05*k,.32-.36*k]],.56,.085,0x167180,.1);
      p([[.02,.6],[.91,.43],[.67,-.09],[.11,-.4]],.74,.52,ink,.16);
    });
    eyes(.82,0x22fff1,white);jewel(0,.86,.93,.47,glow);
    horn([0,-.28,.5],[0,-1.45,.59],.49,.12,gold,.13,4);
  }
  if(z===5){
    crown(9,1.47,-.84,.58);
    both((s,p)=>{
      joint(s*3);
      for(let i=0;i<4;i++){
        const x=.12+.34*i;
        let a0=[s*x,-.24+.28*i,-.11];
        for(let j=0;j<4;j++){
          const next=[s*(x+.44*sin(j*1.93+i*.33)+i*j*.084),-.46-j*.45+.21*i,.26*cos(i+j)];
          horn(a0,next,.22-j*.045,.185-j*.055,j%2?0x438ef0:tint,.12);a0=next;
        }
        oval(a0[0],a0[1],a0[2],.109,.13,.11,glow,0,6,4,1);
      }
    });
    oval(0,.42,.16,1.48,1.09,.93,0x237fdc,.066,14,9);
    oval(0,.26,.64,1.17,.74,.62,ink,.024,12,7);
    oval(0,.23,1.04,.65,.65,.47,glow,.034,12,7,.82);
    oval(0,.23,1.46,.21,.52,.08,ink,0);
    oval(.27,.44,1.52,.105,.103,.09,white,0,8,5,1);
    for(let i=-2;i<=2;i++)jewel(i*.46,1.15-abs(i)*.12,.89,.21,glow);
  }
  if(z===6){
    // Massive forge fists with floating vents and a split blazing core.
    box(0,-.22,.71,2.31,2.25,1.65,0x292335,.22);
    oval(0,-.44,.66,.78,.74,.4,0xa63721,.13);
    oval(0,-.44,1.02,.45,.45,.22,glow,0,10,5,.86);
    both((s,p)=>{
      joint(s*3);
      box(s*1.57,.09,.56,1.06,1.58,1.27,0xba3c21);
      box(s*1.57,-.58,.91,1.17,1.29,1.41,metal);
      for(let i=0;i<3;i++)box(s*1.57,-.22-i*.21,.97,.77,.09,.09,tint,.13,1);
      for(let i=0;i<3;i++)horn([s*(1.19+i*.35),-.85,.73],[s*(1.2+i*.38),-1.37,.98],.21,.11,gold);
      horn([s*1.69,.54,-.27],[s*1.82,1.45,-.27],.33,.24,ink);
      horn([s*1.81,1.34,-.27],[s*1.96,1.93,-.27],.21,0,tint,.78);
      joint(0);
      p([[.04,.54],[.74,1.01],[1.14,1.76],[.91,.45],[.37,.18]],.79,.86,tint,.17);
    });
    box(0,.62,1.03,1.27,.79,.73,0x241b29);
    box(0,.6,1.08,1.09,.18,.09,glow,.07,1);
    jewel(0,-.4,1.27,.37,tint);
  }
  if(z===7){
    crown(13,1.87,-1,.78);joint(5);
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      const q=(r,d=0)=>[cos(a+d)*r,sin(a+d)*r];
      plate([q(.39,-.18),q(1.26,-.25),q(2.57),q(1.54,.12),q(.37,.19)],-.68,.32,ink,.2);
      plate([q(1.02,-.18),q(2.47),q(1.56,-.04)],-.64,.09,0xf49bfb,.07,.84);
    }
    joint(0);
    both((s,p)=>{
      p([[.11,.52],[.74,.66],[1.36,-1.5],[.16,-1.21]],.19,.92,0x39215e,.22);
      p([[.07,.49],[.82,.57],[1.12,-.93],[.48,-.42]],.47,.74,tint,.14);
      p([[.18,.4],[.84,.85],[1.36,.64],[1.07,.16],[.54,-.07]],.57,.81,0xfce0ff,.18);
      p([[.57,.61],[.91,.86],[1.18,1.52],[.85,1.22],[.48,.88]],.42,.45,gold,.2);
      joint(3*s);jewel(1.44*s,-.42,.44,.58,glow);joint(0);
    });
    oval(0,.39,.48,.69,.71,.56,ink);eyes(1.065,tint,white);
    plate([[-.93,1.59],[-.38,1.08],[0,1.81],[.38,1.08],[.93,1.59],[.63,.78],[0,.39],[-.63,.78]],1.01,.52,gold,.18,.54);
    jewel(0,.91,1.07,.42,tint);jewel(0,-.75,.88,.72,glow);
  }
}
function native(z,{box,horn,plate,oval,both,joint,eyes}){
  const col=[0x58bdff,0xffb1d3,0xe469ff,0x5aeedc,0xffaf42,0x7ea2ff,0xff6832,0xaa6cff][z];
  const dark=0x17132d,white=0xfff4da;
  if(z===0){
    box(0,0,.45,1.45,1.5,1.04,0x57689f,.24);
    both((s,p)=>{
      box(s*1.09,.14,.17,.81,1.25,.48,dark);
      for(let i=0;i<3;i++)box(s*1.1,.51-i*.36,.24,.66,.28,.06,col,.14,.7);
    });
    oval(0,0,.35,.75,.73,.52,dark);
    oval(0,0,.72,.46,.44,.32,0xf24b70,.03,9,5,.62);
    oval(0,0,1.03,.22,.2,.07,white,0,7,5,1);
    return;
  }
  if(z===1){
    oval(0,.1,.1,.94,.82,.74,white);
    both((s,p)=>{
      p([[.1,.55],[.91,1.5],[1.05,.25],[.46,-.32]],.44,.75,white,.18);
      p([[.42,.56],[.87,1.16],[.89,.45]],.47,.09,0xff4871,.1,.91);
      p([[.09,.15],[.81,.38],[.6,-.15],[.22,-.21]],.85,.37,0xaa2244,.13);
      p([[.18,.096],[.65,.215],[.5,.01]],.9,.06,white,0,1);
      p([[.2,-.26],[1.02,-.28],[.59,-.47]],.61,.36,col,.1);
      joint(2*s);
      p([[.18,-.3],[1.06,.34],[1.71,.59],[1.3,-.41],[.48,-.93]],-.17,.36,col,.18);
      joint(0);
    });
    horn([0,.6,.7],[0,.25,.89],.147,0,0xff435c,.91,4);
    return;
  }
  if(z===2){
    both((s,p)=>{
      p([[.1,.16],[1.6,1.14],[1.37,.1],[.7,-.58],[.29,-.33]],.11,.81,0x7655ce,.24);
      p([[.1,.1],[1.42,.86],[1.22,.41],[.2,-.15]],.14,.16,col,.19,1);
      p([[.61,-.42],[1.13,-.18],[1.27,-1.01]],.14,.62,0x62ffff,.17);
    });
    box(0,0,.65,1.34,1.35,1,dark,.23);eyes(.71,col,white);
    return;
  }
  if(z===3){
    for(let i=-2;i<=2;i++){
      const a=i*.65;
      horn([.6*sin(a),.49*cos(a),-.45],[1.55*sin(a),1.62*cos(a),-.52],.34,0,i%2?col:0x65abff,.16,4);
    }
    box(0,-.19,.58,1.8,1.61,1.34,0x3771c4,.19);
    box(0,0,.76,1.58,.73,.38,dark,.19);
    eyes(.79,col,white);
    both((s,p)=>{joint(s*2);box(1.03*s,-.42,.69,.61,1.14,.97,col,.32)});
    return;
  }
  if(z===4){
    oval(0,-.23,0,.91,.79,.72,0x80413a);
    horn([0,.13,0],[.68,1.11,-.16],.24,.2,col);
    horn([.68,1.11,-.16],[-.11,1.47,.34],.24,.13,0xffca43);
    horn([-.11,1.47,.34],[-.62,.81,.74],.19,0,0xff5332,.37);
    both((s,p)=>{
      joint(s*2);
      p([[.55,-.38],[1.03,.42],[1.2,-.1],[1.59,.12],[1.43,-.74],[.74,-.91]],.6,.7,col,.18);
    });
    eyes(.81,0xff5145,white);return;
  }
  if(z===5){
    oval(0,.19,.28,1.14,.99,.85,0x9273fe);
    oval(0,.01,.74,.9,.47,.44,dark);
    eyes(1.19,0x54eaff,white);
    both((s,p)=>{
      joint(2*s);
      for(let k=0;k<3;k++){
        const x=(.19+.39*k)*s;
        horn([x,-.36,.1],[x+s*.22,-1.24+.13*k,.38],.17,.06,k%2?0x77ffff:col,.66);
      }
    });return;
  }
  if(z===6){
    oval(0,0,.07,1,1,.88,0xb92d28,.086,8,5);
    oval(0,.06,.53,.74,.76,.46,0xffc637,.076,9,6,.76);
    for(let i=0;i<8;i++){
      const x=sin(i*PI/4),y=cos(i*PI/4);
      horn([x*.7,y*.7,0],[x*1.37,y*1.37,.05],.22,.048,0x491e3c,.1,4);
    }
    box(0,.19,1,.16,.67,.12,dark);box(0,-.39,1,.2,.19,.2,dark);return;
  }
  joint(4);
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    horn([cos(a)*.74,sin(a)*.74,-.18],[cos(a)*1.53,sin(a)*1.53,-.24],.32,0,col,.39,4);
  }
  joint(0);oval(0,0,.16,.95,.95,.8,dark);
  oval(0,0,.81,.76,.52,.31,col,.04,8,5,.88);
  oval(0,0,1.04,.19,.47,.15,dark,0);
  oval(.29,.15,1.14,.16,.17,.05,white,0,6,4,1);
}
return {paint,build,boss,tones,native};
})();
