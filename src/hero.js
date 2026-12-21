/* Rigid-part toon rig. Each moving part bakes its meshes and inverted ink hull
   into one draw, including accessory details and the painted eye atlas. */
function createHero(index,regalia=-1,rankCrown=0) {
  const T=THREE, V=T.Vector3, pi=Math.PI, tau=pi*2, {sin,cos,abs,pow}=Math;
  const id=index|0, blue=id===0, mint=id===1, lilac=id===2, fox=id===3;
  const grok=id===4, qwen=id===5, kimi=id===6, bao=id===7;
  const [hair,high,shadow,tips,accent,glow,trim,eye,iris]=[
    [0x203775,0x4673ff,0x0d193d,0x20d7ff,0x1e4cd3,0x35eeff,0xe7f8ff,0x1e4bc7,0x46eeff],
    [0xd3efec,0xffffff,0x54bfa8,0x87dfcf,0x0c9d83,0x39f6a7,0xf6ffff,0x009274,0x79ffc6],
    [0xb8a0ff,0xe8d3ff,0x835ed7,0xff87d1,0x8152e7,0xff67e7,0xfff4ff,0x783ce0,0x33ebff],
    [0xff752b,0xffca53,0xcd281e,0xff3420,0xe72218,0xffac20,0xffeba6,0xe44a10,0xffdf11],
    [0xffce80,0xfff7cc,0x99603c,0x351f24,0xff293a,0xffac2e,0xfff4d6,0xde5213,0xffda42],
    [0x372455,0x9860c6,0x170f34,0xbc51f9,0x7751da,0x4affef,0xf7edff,0x831ad5,0xec81ff],
    [0xdbddff,0xf6fffe,0x7a80cc,0x8aa7ff,0x254aa5,0x3ef0ff,0xf8f7ff,0x007da9,0x3afffb],
    [0x8b4939,0xffb377,0x522038,0xe0567b,0xff409c,0x48f2ff,0xfff6fa,0x9a381e,0xffbe58]
  ][id];
  const black=0x13203a, night=fox||grok?0x272032:lilac||qwen?0x3a2657:0x182753, metal=0x455676, gold=0xffc747, skin=0xffdac4;
  const sides=[-1,1], root=new T.Group(), batches=new Map(), geometries=[];
  const rgb=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255];
  function mix(a,b,s) {
    const x=rgb(a), y=rgb(b);
    return x.map((v,i)=>v+(y[i]-v)*s);
  }
  function portrait(){
    const c=document.createElement('canvas'); c.width=2048; c.height=512;
    const p=c.getContext('2d');
    function oval(x,y,w,h,col){
      p.fillStyle=col;p.beginPath();p.ellipse(x,y,w,h,0,0,tau);p.fill();
    }
    function line(d,w,col){
      p.lineJoin='round';p.lineCap='round';p.lineWidth=w;p.strokeStyle=col;p.stroke(new Path2D(d));
    }
    const ink='#321432',hex=n=>'#'+n.toString(16).padStart(6,'0');
    p.fillStyle='#fff0dd';p.fillRect(0,0,c.width,c.height);
    for(let closed=0;closed<2;closed++){
      p.save();p.translate(512+1024*closed, .54*512); p.scale(1024/(tau*.46),512);
      for(const s of sides) {
        p.save(); p.scale(s,1);
        const blush=p.createRadialGradient(.33,.143,.002,.33,.143,.13);
        blush.addColorStop(0,'#ff716dc5');blush.addColorStop(1,'#ff786700');
        oval(.33,.143,.14,.09,blush);
        for(let j=0;j<3;j++)line('M'+(.314+j*.034)+' .126l-.021 .029',.008,'#f48e81');
        line(fox?'M.087 -.091 Q.27 -.22 .377 -.18':'M.106 -.13 Q.21 -.22 .327 -.159',.02,hex(shadow));
        if(fox||blue||grok||kimi) {
          p.translate(0,.015);
          p.transform(1,fox?-.131:-.071,0,fox?.85:.93,0,.011);
        }
        if(closed) {
          line('M.09 .056 Q.22 -.027 .382 .059L.42 .046',.035,ink);
        }else{
          const a=lilac&&s===1?0xe42b92:eye,b=lilac&&s===1?0xffdb72:iris;
          const grad=p.createLinearGradient(0,-.085,0,.144);
          grad.addColorStop(0,'#170d30');grad.addColorStop(.5,hex(a));grad.addColorStop(1,hex(b));
          const eyePath=new Path2D('M.071 .031 Q.108 -.125 .279 -.088 Q.426 -.055 .358 .096 Q.295 .176 .146 .147 Q.072 .124 .071 .031Z');
          p.fillStyle='#ffffff';p.fill(eyePath);
          p.save();p.clip(eyePath);
          oval(.207,.024,.124,.135,ink);
          oval(.207,.028,.111,.121,grad);
          oval(.207,.01,.052,.088,'#261039');
          line('M.142 .088 Q.205 .153 .27 .088',.02,hex(b));
          oval(.148,-.037,.044,.04,'#fff');
          oval(.275,.036,.019,.019,'#fff');
          oval(.168,.109,.013,.013,'#fff');
          p.restore();
          line('M.075 .018Q.126 -.123 .295 -.087 Q.352 -.076 .384 -.02',.034,ink);
          p.fillStyle=ink;
          p.fill(new Path2D('M.237 -.09 Q.362 -.098 .401 -.13L.38 -.084L.46 -.088L.394 -.034L.42 -.014L.36 .056Q.36 -.042 .237 -.09'));
          line('M.319 .129L.36 .099',.01,ink);
        }
        p.restore();
      }
      if(lilac||bao){
        const smile=new Path2D('M-.085 .207 Q0 .185 .085 .207 Q.055 .306 0 .306 Q-.062 .307 -.085 .207');
        p.fillStyle='#9b3e52'; p.fill(smile);p.save();p.clip(smile);
        oval(.001,.304,.083,.057,'#ff8d90');
        oval(.008,.19,.092,.028,'#fff');p.restore();
      }else if(fox||grok||qwen){
        p.fillStyle='#fff';
        const grin=new Path2D('M-.08 .216 Q-.04 .24 .083 .19 Q.046 .294 -.08 .216');
        p.fill(grin); p.strokeStyle='#9e413a';p.lineWidth=.011;p.stroke(grin);
      }else{
        line(blue?'M-.056 .231Q-.003 .243 .058 .208':'M-.044 .222Q-.003 .252 .047 .217',.013,'#973351');
      }
      oval(0,.137,.012,.006,'#e99687'); p.restore();
    }
    const tx=new T.CanvasTexture(c);
    tx.anisotropy=4;
    return tx;
  }
  const atlas=portrait();
  const uniforms={blink:{value:0},portrait:{value:atlas},pulse:{value:0},power:{value:0}};
  const material=new T.ShaderMaterial({uniforms,
    vertexShader:`
      attribute vec4 paint;
      varying vec4 tint;
      varying vec3 n;
      varying vec2 face;
      void main() {
        tint=paint; n=normalMatrix*normal; face=uv;
        vec4 viewPos=modelViewMatrix*vec4(position,1.);
        // Keep the player readable when a large enemy overlaps her in combat.
        if(projectionMatrix[3][3]>.5 && projectionMatrix[1][1]<.5) viewPos.z+=6.;
        gl_Position=projectionMatrix*viewPos;
      }`,
    fragmentShader:`
      varying vec4 tint;
      varying vec3 n;
      varying vec2 face;
      uniform sampler2D portrait;
      uniform float blink, pulse, power;
      void main() {
        vec3 N=normalize(n), C=tint.rgb;
        if(tint.a<-.5){ gl_FragColor=vec4(C,1.); return; }
        float key=dot(N,vec3(-.45,.68,.57));
        float edge=smoothstep(.61,.92,1.-abs(N.z));
        if(tint.a>1.5&&tint.a<2.5) {
          C=texture2D(portrait,vec2((face.x+blink)*.5,face.y)).rgb;
          C*=mix(vec3(1.,.81,.81),vec3(1.),smoothstep(-.45,-.38,key));
        } else if(tint.a>.5&&tint.a<1.5) {
          C=mix(C,vec3(1.),.12+.16*pulse+.37*power);
        } else {
          float light=smoothstep(.04,.085,key);
          C*=mix(vec3(.69,.65,.83),vec3(1.),light);
          C+=vec3(.07,.06,.04)*smoothstep(.66,.7,key);
          if(tint.a>2.5) {
            float shine=dot(N,vec3(-.26,.52,.814));
            C+=vec3(.19,.21,.3)*smoothstep(.888,.906,shine);
            C+=vec3(.18,.19,.17)*smoothstep(.97,.98,shine);
          }
          C+=vec3(.25,.36,.42)*edge*step(-.25,N.y);
        }
        gl_FragColor=vec4(C+power*vec3(.08,.07,.12),1.);
      }`
  });
  function part(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);
    batches.set(g,{pos:[],n:[],color:[],uv:[],idx:[]});
    return g;
  }
  function join(g,points,normals,indices,color,ink=.012,kind=0,uv){
    const b=batches.get(g), start=b.pos.length/3, cs=typeof color==='number'?rgb(color):null;
    const dark=fox?[.15,.045,.09]:[.035,.048,.15];
    const len=points.length;
    for(let j=0;j<len;j++){
      const v=points[j],n=normals[j];
      b.pos.push(v.x,v.y,v.z);b.n.push(n.x,n.y,n.z);
      b.color.push(...(cs||color[j]),kind);
      b.uv.push(...(uv?uv[j]:[0,0]));
    }
    for(const i of indices)b.idx.push(start+i);
    if(ink>0){
      for(let j=0;j<len;j++){
        const v=points[j],n=normals[j];
        b.pos.push(v.x+ink*n.x,v.y+ink*n.y,v.z+ink*n.z);
        b.n.push(n.x,n.y,n.z);b.color.push(...dark,-1);b.uv.push(0,0);
      }
      for(let j=indices.length-1;j>=0;j--)b.idx.push(start+len+indices[j]);
    }
  }
  // A ring loft with smooth, seam-matched normals. Local +Y follows the loft.
  function loft(g,rows,cols,point,c,ink=.012,kind=0,face=false){
    const v=[],idx=[],normals=[],uv=[],colors=[], stride=cols+1;
    const fn=typeof c==='function';
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=i*tau/cols-pi,s=j/rows;
      const pt=point(a,s,j,i);v.push(pt);
      if(fn)colors.push(c(a,s,j,i));
      if(face)uv.push([i/cols,pt.y+.46]);
      if(i<cols&&j<rows){
        const k=j*stride+i; idx.push(k,k+1,k+stride,k+1,k+stride+1,k+stride);
      }
    }
    const n1=new V(),n2=new V();
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const k=j*stride+i;
      n1.subVectors(v[k+(i===cols?1-cols:1)],v[k+(i===0?cols-1:-1)]);
      n2.subVectors(v[k+(j===rows?0:stride)],v[k-(j===0?0:stride)]);
      normals.push(new V().crossVectors(n1,n2).normalize());
    }
    join(g,v,normals,idx,fn?colors:c,ink,kind,face?uv:null);
  }
  function lathe(g,c,profile,ink=.012,n=10,kind=0,face=false) {
    loft(g,profile.length-1,n,(a,s,i)=>{
      const [y,r,d=r,z=0,x=0]=profile[i];
      return new V(x+Math.max(.0005,r)*sin(a),y,z+Math.max(.0005,d)*cos(a));
    },c,ink,kind,face);
  }
  function ball(g,c,x,y,z,rx,ry=rx,rz=rx,ink=.012,kind=0,n=10){
    loft(g,Math.ceil(n*.55),n,(a,s)=>{
      const t=(s-.5)*pi*.999;
      return new V(x+sin(a)*cos(t)*rx,y+sin(t)*ry,z+cos(a)*cos(t)*rz);
    },c,ink,kind);
  }
  function box(g,c,x,y,z,w,h,d,rz=0,rx=0,ry=0,ink=.009,kind=0){
    const pts=[],ns=[],idx=[],rot=new T.Euler(rx,ry,rz);
    for(let j=0;j<8;j++) {
      const q=new V(j&1?1:-1,j&2?1:-1,j&4?1:-1),v=q.clone().multiply(new V(w/2,h/2,d/2)).applyEuler(rot);
      pts.push(v.add(new V(x,y,z))); ns.push(q.applyEuler(rot).normalize());
    }
    for(const [a,b,d,e] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[3,2,6,7],[0,1,5,4]])idx.push(a,b,d,a,d,e);
    join(g,pts,ns,idx,c,ink,kind);
  }
  function sweep(g,color,path,width=[1,0,0],ink=.01,kind=0,n=7,segments=0){
    const curve=new T.CatmullRomCurve3(path.map(v=>new V(...v.slice(0,3))));
    const m=segments||Math.max(2,2*(path.length-1)), samples=[];
    let axis=new V(...width).normalize();
    for(let j=0;j<=m;j++){
      const u=j/m,p=curve.getPoint(u),t=curve.getTangent(u),k=u*(path.length-1),i=Math.min(path.length-2,Math.floor(k));
      const bin=new V().crossVectors(axis,t).normalize();
      if(bin.lengthSq()<.1)bin.set(0,0,1);
      axis=new V().crossVectors(t,bin).normalize();
      const interp=l=>Math.max(.0005,(path[i][l]??path[i][3])*(1+i-k)+(path[i+1][l]??path[i+1][3])*(k-i));
      samples.push([p,axis.clone().multiplyScalar(interp(3)),bin.multiplyScalar(interp(4))]);
    }
    loft(g,m,n,(a,s,j)=>samples[j][0].clone().addScaledVector(samples[j][1],sin(a)).addScaledVector(samples[j][2],cos(a)),color,ink,kind);
  }
  function beam(g,c,a,b,r1,r2=r1,ink=0,kind=0,n=7){
    const axis=abs(a[0]-b[0])>abs(a[1]-b[1])?[0,1,0]:[1,0,0];
    sweep(g,c,[[...a,r1],[...b,r2]],axis,ink,kind,n,1);
  }
  function star(g,c,x,y,z,r,depth=.05,count=4,kind=1,angle=0,ink=.009){
    const v=[new V(x,y,z+depth),new V(x,y,z-depth)],n=[new V(0,0,1),new V(0,0,-1)],idx=[];
    for(let j=0;j<count*2;j++){
      const a=j*pi/count+angle,rad=j%2?r*.39:r;
      v.push(new V(x+rad*sin(a),y+rad*cos(a),z));n.push(new V(sin(a),cos(a),0));
      const b=2+(j+1)%(count*2);idx.push(0,b,j+2,1,j+2,b);
    }
    join(g,v,n,idx,c,ink,kind);
  }
  function ribbon(g,c,path,axis=[1,0,0],ink=.009,n=7){
    sweep(g,c,path,axis,ink,3,n);
  }
  const pelvis=part(root,0,.76,0), body=part(pelvis), coat=part(body,0,.14,-.142);
  const head=part(body,0,1.078,.035);
  const arms=[], legs=[], tails=[];
  // Tapered jackets, striped sailor collar and pleated skirt.
  const jacket=fox||grok?black:lilac?0xe3ddff:bao?accent:trim;
  lathe(body,night,[[-.05,.21,.14],[.04,.22,.156],[.24,.165,.116],[.44,.222,.16],[.555,.23,.13],[.62,.106,.1],[.67,.08,.08]],.019,12);
  lathe(body,skin,[[.55,.08],[.715,.083]],0,8);
  lathe(body,jacket,[[.21,.178,.137],[.35,.211,.169],[.44,.239,.18],[.541,.235,.148],[.59,.154,.136],[.608,.06]],.012,12);
  for(const s of sides){
    sweep(body,accent,[[.05*s,.408,.181,.001],[.136*s,.531,.144,.052,.018],[.206*s,.585,.002,.076,.026],[.17*s,.527,-.138,.082,.027],[.055*s,.397,-.158,.01]],[s,0,0],.007);
    box(body,night,.216*s,.301,.018,.062,.24,.216,.24*s,0,0,.009);
    box(body,glow,.238*s,.246,.07,.034,.076,.104,.24*s,0,0,0,1);
  }
  if(blue||mint||bao){
    box(body,black,0,.31,.183,.066,.3,.03);
    box(body,accent,0,.317,.205,.044,.21,.02,0,0,0,0);
    box(body,night,0,.458,.211,.124,.124,.033,mint?0:.785);
    if(blue)star(body,glow,0,.46,.234,.073,.037);
    else box(body,glow,0,.458,.235,.056,.076,.018,0,0,0,0,1);
  }else if(lilac){
    for(const s of sides){
      sweep(body,0x8638b8,[[0,.461,.198,.027,.022],[s*.097,.462,.205,.061,.031],[s*.167,.464,.169,.091,.045],[s*.183,.463,.164,.005,.004]],[0,1,0],.008);
      sweep(body,0xf984d2,[[0,.445,.185,.018,.021],[s*.063,.341,.194,.036,.018],[s*.114,.265,.17,.001]],[1,0,0],.006);
    }
    star(body,gold,0,.452,.242,.099,.049,5);
  }else if(qwen){
    lathe(body,accent,[[.21,.183,.146],[.382,.215,.182],[.58,.127,.137],[.635,.098,.11]],.009,10);
    for(let i=0;i<3;i++){
      box(body,gold,0,.304+i*.084,.193,.132,.016,.016,0,0,0,.003);
      ball(body,gold,0,.304+i*.084,.211,.025,.025,.021,.004,1,6);
    }
    for(const s of sides)ribbon(coat,trim,[[s*.16,.09,.038,.087,.048],[s*.36,-.22,.045,.112,.056],[s*.481,-.55,-.12,.095,.03],[s*.341,-.676,-.36,.003]],[1,0,0],.008);
  }else{
    for(const s of sides){
      sweep(body,s<0?gold:accent,[[s*.168,.569,.138,.063,.033],[s*.099,.469,.203,.046,.019],[-s*.097,.192,.179,.031,.023]],[1,0,0],.006);
    }
  }
  lathe(body,black,[[.115,.21,.155],[.203,.197,.148]],.007,12);
  box(body,metal,0,.164,.157,.169,.084,.025);
  box(body,glow,0,.164,.179,.118,.038,.016,0,0,0,0,1);
  const fold=(g,c,y1,y2,r1,r2,ink=.006,kind=0)=>loft(g,1,32,(a,s)=>{
    const r=(r1+s*(r2-r1))*(1+.066*cos(a*16));
    return new V(r*sin(a),y1+(y2-y1)*s-.019*cos(a*8),r*.84*cos(a));
  },c,ink,kind);
  const skirt=part(body);
  fold(skirt,lilac?0x7746d2:night,-.164,.137,.402,.197,.018);
  fold(skirt,accent,-.158,-.093,.415,.372);
  fold(skirt,fox?gold:trim,-.113,-.088,.394,.371,0);
  fold(skirt,glow,-.166,-.148,.42,.409,0,1);
  if(fox){
    lathe(body,accent,[[.087,.25,.184],[.204,.219,.178]],.008,14);
    lathe(body,gold,[[.134,.252,.193],[.173,.237,.186]],.004,14);
    star(body,gold,.071,.146,.193,.09,.041,5);
    sweep(skirt,accent,[[-.117,.097,.16,.064,.033],[-.217,-.057,.201,.083,.026],[-.291,-.242,.256,.001]],[1,0,0],.008);
  }
  if(lilac){
    fold(skirt,0xf8aeff,-.211,-.146,.458,.349,.007);
    fold(skirt,trim,-.247,-.199,.449,.401,.008);
    for(let i=-1;i<=1;i++)star(skirt,gold,.238*i,-.053,.337-abs(i)*.109,.058,.031,4,1,.16*i,.004);
  }
  for(const s of sides){
    sweep(coat,jacket,[[.135*s,.045,0,.075,.036],[.246*s,-.123,-.072,.127,.042],[.31*s,-.32,-.155,.137,.031],[.389*s,-.485,-.253,.001]],[1,0,.19*s],.012);
    sweep(coat,accent,[[.2*s,-.051,-.068,.027,.021],[.316*s,-.203,-.15,.039,.022],[.386*s,-.425,-.251,.022,.02],[.403*s,-.483,-.265,.003]],[1,0,0],0);
    const hip=part(pelvis,s*.134,0,0), knee=part(hip,0,-.324,0);
    lathe(hip,fox?skin:night,[[-.379,.077],[-.273,.088],[-.145,.112],[-.039,.107],[.003,.083]],.012,9);
    lathe(hip,black,[[-.31,.09],[-.197,.111]],.009,9);
    lathe(hip,accent,[[-.255,.105],[-.219,.112]],0,9);
    lathe(knee,night,[[-.34,.072],[-.14,.087],[-.05,.099],[.035,.093]],.012,9);
    lathe(knee,fox?accent:trim,[[-.312,.102,.103,.015],[-.267,.092],[-.18,.115,.1],[-.116,.102]],.012,9);
    lathe(knee,black,[[-.398,.001,.001,.033],[-.398,.114,.177,.041],[-.337,.121,.182,.042],[-.29,.108,.146,.03],[-.252,.095,.084,.014]],.012,10);
    lathe(knee,glow,[[-.378,.121,.184,.041],[-.352,.124,.187,.041]],0,10,1);
    box(knee,accent,s*.092,-.206,.017,.032,.116,.156,0,-.24,0,.008);
    legs.push({s,hip,knee});
    const shoulder=part(body,.226*s,.516,0), elbow=part(shoulder,0,-.226,0);
    arms.push({s,shoulder,elbow});
    ball(shoulder,jacket,.014*s,-.078,0,.122,.158,.124,.013);
    box(shoulder,night,.089*s,-.072,.012,.075,.134,.199,0,0,0,.008);
    box(shoulder,glow,.129*s,-.073,.024,.016,.045,.124,0,0,0,0,1);
    lathe(shoulder,black,[[-.246,.078],[-.18,.088],[-.116,.104]],.012,8);
    lathe(shoulder,accent,[[-.196,.107],[-.144,.119]],.006,9);
    const wide=fox||qwen;
    lathe(elbow,fox?accent:bao?trim:jacket,[[-.22,wide?.178:.1],[-.11,wide?.152:.094],[-.032,.09],[.038,.078]],.013,9);
    lathe(elbow,lilac||qwen?0x924de8:night,[[-.252,.103],[-.2,wide?.18:.109],[-.14,wide?.168:.102]],.009,9);
    lathe(elbow,qwen?gold:glow,[[-.217,wide?.18:.112],[-.19,wide?.19:.118]],0,9,1);
    ball(elbow,black,0,-.285,.012,.09,.106,.086,.009,0,8);
    box(elbow,accent,s*.068,-.277,.008,.039,.09,.088,0,0,0,.006);
  }
  // Face surface wraps the painted texture around both cheeks.
  lathe(head,skin,[[-.406,.004,.003,.152],[-.391,.146,.18,.149],[-.341,.299,.3,.108],[-.247,.398,.376,.072],[-.134,.454,.415,.052],[-.032,.47,.43,.042],[.086,.475,.431,.035],[.215,.441,.402,.027],[.348,.348,.329,.008],[.421,.181,.192],[.437,.001]],.016,28,2,true);
  // Scalloped cut on the nape and a parted, open fringe in front.
  loft(head,9,32,(a,s)=>{
    const rear=Math.max(0,Math.min(1,(.81-cos(a))*1.58));
    const k=(.33-rear*.97)*(1-s)+1.569*s;
    const r=.549*cos(k)*(1+.024*cos(12*a)*(1-s));
    return new V(r*sin(a),.537*sin(k)+.019,r*cos(a)-.024);
  },(a,s)=>mix(shadow,hair,Math.min(1,.24+s*1.6+.16*cos(a*12))),.019,3);
  for(const s of sides){
    ribbon(head,hair,[[s*.114,.487,.089,.085,.04],[s*.284,.376,.295,.152,.066],[s*.406,.189,.298,.104,.058],[s*.453,.016,.242,.055,.045],[s*.4,-.131,.288,.001]],[1,0,-.68*s],.009);
    ribbon(head,(a,u)=>mix(hair,blue?high:tips,pow(u,2.3)*.8),[[s*.339,.344,.198,.057,.08],[s*.478,.184,.168,.115,.072],[s*.487,-.021,.193,.109,.067],[s*.501,-.238,.167,.075,.054],[s*(mint?.41:.51),mint?-.364:-.46,.236,.001]],[.58,0,-.9*s],.009);
    // Long narrow side locks make the face readable in silhouette.
    ribbon(head,hair,[[s*.32,.325,.286,.09,.039],[s*.391,.113,.33,.089,.052],[s*.406,-.051,.323,.06,.044],[s*.36,mint?-.243:-.313,.357,.002]],[1,0,-.85*s],.009);
    if(!fox&&!grok){
      ribbon(head,hair,[[s*.056,.518,.092,.065,.032],[s*.194,.403,.331,.171,.049],[s*.25,.231,.456,.126,.063],[s*.302,.131,.425,.071,.045],[s*.348,.04,.389,.001]],[1,0,-.42*s],.009);
    }
    for(let j=0;j<(mint?7:5);j++){
      const a=1.27+j*(pi-1.27)/(mint?6.5:4.5), X=s*sin(a),Z=cos(a);
      const len=(mint?.452:fox?.582:grok?.397:.445)+.055*cos(j*3.4);
      ribbon(head,(a,u)=>mix(hair,mint?tips:shadow,Math.min(1,u*u*.95)),[[X*.347,.388,Z*.341,.08,.045],[X*.497,.156,Z*.522,.131,.087],[X*.494,-.138,Z*.51,.155,.087],[X*(fox?.54:.469),-len*.8,Z*.476,.108,.068],[X*(fox?.65:.392),-len,Z*(fox?.62:.41),.001]],[cos(a),0,-s*sin(a)],.008,6);
    }
  }
  const bang=(c,p)=>ribbon(head,c,p,[1,0,0],.011,8);
  if(blue||lilac){
    ribbon(head,hair,[[-.004,.526,.168,.019,.031],[-.117,.63,.115,.024,.022],[-.258,.586,.102,.014,.015],[-.354,.468,.179,.002]],[0,0,1],.006,6);
  }
  if(grok){
    bang(hair,[[.17,.493,.061,.15,.04],[.147,.391,.353,.207,.065],[-.072,.238,.513,.152,.071],[-.256,.113,.498,.073,.036],[-.444,.012,.369,.003]]);
    bang(hair,[[.111,.511,.151,.071,.05],[.059,.439,.38,.102,.063],[.114,.237,.488,.095,.05],[.195,.092,.483,.003]]);
    bang(hair,[[.112,.549,.081,.074,.045],[-.18,.473,.317,.154,.052],[-.346,.277,.418,.13,.072],[-.561,.131,.325,.002]]);
    bang(high,[[.136,.502,.251,.011,.006],[.088,.369,.462,.03,.022],[-.16,.206,.562,.002]]);
    bang(hair,[[.104,.546,.058,.021],[.051,.686,.084,.038],[-.188,.656,.147,.002]]);
  }else if(fox){
    bang(hair,[[-.19,.506,.08,.07,.03],[-.228,.393,.319,.166,.079],[-.072,.225,.503,.177,.068],[.148,.128,.492,.085,.047],[.26,.07,.452,.002]]);
    bang(hair,[[-.054,.529,.101,.11,.036],[.127,.407,.34,.207,.086],[.245,.259,.458,.132,.071],[.345,.144,.414,.071,.043],[.42,.012,.368,.001]]);
    bang(hair,[[-.146,.488,.145,.082,.03],[-.287,.355,.33,.14,.059],[-.332,.169,.365,.103,.043],[-.256,.035,.42,.001]]);
    bang(high,[[-.18,.48,.205,.012,.034],[-.154,.356,.443,.035,.02],[.052,.222,.533,.001]]);
  } else {
    const lean=blue?-.092:lilac?.042:0;
    bang(hair,[[lean,.537,.093,.084,.035],[lean-.068,.412,.359,.127,.061],[lean-.079,.239,.479,.112,.058],[lean-.093,.128,.492,.068,.041],[lean-.153,.076,.465,.001]]);
    bang(hair,[[lean,.552,.074,.051,.024],[lean+.074,.431,.35,.136,.054],[lean+.111,.266,.478,.122,.06],[lean+.128,.149,.5,.056,.043],[lean+.203,.077,.478,.001]]);
    bang(hair,[[lean-.023,.528,.164,.07,.037],[lean+.019,.362,.447,.12,.069],[lean+.023,.177,.52,.096,.045],[lean+.021,.08,.514,.044,.025],[lean+.065,mint?.029:-.012,.493,.001]]);
    bang(high,[[lean-.018,.482,.315,.007,.008],[lean-.032,.362,.502,.023,.018],[lean+.043,.224,.561,.001]]);
  }
  // Accessories are unique silhouettes even from an overhead camera.
  let halo, satellite, focus;
  if(blue||lilac){
    for(const s of (blue?[0]:sides)){
      const tail=part(body,s*.482,blue?1.314:1.179,blue?-.401:-.211);
      tails.push({s,tail});
      ball(tail,night,0,0,0,.128,.105,.132);
      ball(tail,glow,s*.074,.018,-.043,.108,.104,.144,.007,1);
      const length=blue?1.35:1.37;
      for(let j=-2;j<=2;j++){
        const k=s||1,w=j/2,K=(s?.4:.678),d=pow(w,2),center=blue?.239:0;
        const hstart=blue?hair:high, hend=blue?(j===1||j===-1?tips:high):tips;
        ribbon(tail,(a,u)=>mix(hstart,hend,Math.max(0,Math.min(1,pow(u,1.45)+.09*j+.11*cos(a*2)))),[
          [0,0,0,.069,.045],[k*(s*.17*k+w*.089+center),(blue?.142:.258)-d*.05,-.203,.135,.094],
          [k*(K*.77+w*.137),-.18+d*.084,-.371,.128,.1],
          [k*(K+w*.168),-.54,-.46+.13*w,.124,.088],
          [k*(K*(blue?1.04:.73)+w*.18),-.846+d*.031,-.578+.161*w,.102,.061],
          [k*(K*(blue?.87:.65)+w*.22),-length+.222+d*.14,-.73+.14*w,.06,.046],
          [k*(K*(blue?1.21:.81)+w*.307),-length+.185*d,-.81+.193*w,.001]
        ],[1,0,.38*w],.009,7);
      }
      if(lilac){
        ribbon(tail,night,[[0,0,0,.071],[s*.129,.103,.079,.078,.06],[s*.199,.166,.061,.052,.039],[s*.263,.199,.048,.001]],[0,1,0],.011);
        ribbon(tail,night,[[0,0,0,.069],[s*.21,-.033,.021,.073,.047],[s*.302,-.14,-.057,.001]],[0,1,0],.011);
        ribbon(tail,night,[[0,0,0,.055],[s*.16,-.181,-.068,.058,.039],[s*.251,-.382,-.267,.001]],[1,0,0],.009);
        star(tail,gold,s*.184,.036,.097,.076,.05);
      }else{
        ribbon(tail,trim,[[0,0,0,.027],[.194,.064,-.13,.037,.029],[.372,-.142,-.26,.061,.017],[.434,-.362,-.511,.001]],[1,0,0],.008);
      }
    }
  }
  for(const s of sides){
    if(blue){
      ball(head,night,s*.499,.084,.068,.134,.15,.156,.018,0,9);
      ball(head,glow,s*.585,.085,.078,.054,.098,.103,.009,1,8);
      ribbon(head,trim,[[s*.451,.047,.176,.063],[s*.543,.205,.125,.116,.07],[s*.644,.41,.033,.067,.039],[s*.699,.59,-.097,.001]],[.95,-s*.5,0],.013);
      ribbon(head,trim,[[s*.521,.1,.082,.061],[s*.691,.224,.027,.088,.042],[s*.795,.313,-.079,.003]],[0,1,0],.012);
      beam(head,glow,[s*.525,.126,.211],[s*.65,.411,.091],.034,.011,0,1);
      beam(head,glow,[s*.379,.128,.408],[s*.504,.176,.285],.019,.021,.006,1);
      star(head,glow,s*.509,.106,.228,.073,.034);
    }else if(mint){
      box(head,black,s*.497,.018,.005,.19,.292,.219,-.087*s,0,0,.014);
      box(head,trim,s*.549,.044,.011,.143,.174,.232,.06*s,0,0,.009);
      box(head,glow,s*.575,.081,.032,.109,.082,.249,.06*s,0,0,.008,1);
      for(let i=0;i<5;i++){
        const a=i*.239+.299,r=.532+.017*cos(i*pi);
        ball(head,i%2?0xc7e6ef:0xe3f8fc,s*r*sin(a),r*cos(a),.116-.037*i,.066,.069,.078,.004,0,7);
      }
      if(s===1){
        for(const d of [0,.068])beam(head,accent,[.337,.189+d,.426-d*.42],[.464,.228+d,.288-d*.42],.024,.024,.007,1);
      }
      star(head,glow,s*.547,-.171,.145,.087,.044,4);
    }else if(lilac){
      star(head,s>0?gold:0x83ebff,s*.487,.249,.245,.182,.091,5,1,.18*s,.013);
      star(head,trim,s*.589,.116,.135,.071,.04,4);
      star(head,glow,s*.429,.385,.115,.061);
      ball(head,night,s*.553,.016,.081,.056,.076,.072,.007,0,7);
      star(head,gold,s*.573,-.078,.142,.084,.043,4,1,.15*s,.006);
    }else if(fox){
      const ear=[[s*.242,.323,-.04,.188,.113],[s*.393,.482,-.063,.16,.086],[s*.453,.661,-.098,.081,.067],[s*.482,.782,-.119,.001]];
      ribbon(head,hair,ear,[1,-s*.18,0],.018,9);
      ribbon(head,black,[[s*.291,.391,.043,.117,.045],[s*.398,.517,.024,.112,.046],[s*.473,.726,-.067,.001]],[1,-s*.18,0],.009);
      ribbon(head,0xffdac5,[[s*.32,.413,.079,.078,.04],[s*.409,.537,.066,.072,.039],[s*.456,.647,.019,.001]],[1,-s*.14,0],.004);
      ball(head,night,s*.515,.057,.106,.091,.115,.081,.009,0,8);
      if(s<0){
        for(let i=0;i<5;i++){
          const a=i*tau/5;
          ball(head,accent,s*.442+.082*sin(a),.18+.083*cos(a),.314,.068,.071,.057,.009,0,7);
        }
        star(head,gold,s*.442,.18,.384,.067,.044,5);
      }else star(head,gold,s*.497,.094,.198,.094,.055,4);
      beam(head,accent,[s*.543,.044,.139],[s*.548,-.159,.136],.018,.016,.004);
      ball(head,gold,s*.547,-.156,.144,.059,.055,.054,.008,0,7);
    }else if(grok){
      ball(head,gold,s*.511,-.091,.158,.038,.056,.033,.004,1,7);
      for(let j=0;j<3;j++){
        const z=-.03-j*.177;
        ribbon(head,(a,u)=>mix(hair,tips,u*u),[[s*.46,.077,z,.055,.058],[s*.502,-.119,z-.042,.108,.072],[s*.573,-.24,z-.126,.073,.053],[s*(.653-j*.053),-.197,z-.184,.001]],[.24,0,s],.01);
      }
      box(head,0xf3f9ff,.357,.282,.356,.277,.054,.045,s*.85,-.44,.66,.011,1);
    }else if(qwen){
      const ring=[];
      for(let j=0;j<=12;j++){
        const a=j*tau/12;
        ring.push([s*(.461+.201*cos(a)),.455+.235*sin(a),-.068+.066*cos(a),.083+.011*sin(2*a),.094]);
      }
      sweep(head,(a,u)=>mix(shadow,hair,.64+.31*cos(9*u+a)),ring,[0,0,1],.014,3,8,20);
      sweep(head,high,ring.slice(1,6).map(([x,y,z])=>[x,y,z+.079,.016]),[0,0,1],0,3);
      for(const k of sides)ribbon(head,gold,[[s*.447,.323,.168,.047],[s*(.463+.076*k),.399,.145,.047],[s*(.491+.116*k),.473,.093,.001]],[1,0,0],.006);
      star(head,gold,s*.465,.293,.201,.091,.046,4);
      beam(head,gold,[s*.556,.308,.082],[s*.596,-.063,.098],.011,.014,.003);
      ball(head,gold,s*.6,-.067,.108,.042,.054,.035,.006,1,8);
      const tail=part(body,s*.493,1.309,-.211);tails.push({s,tail});
      ribbon(tail,0x17ced5,[[0,0,0,.04],[.206*s,-.106,-.14,.087,.034],[.277*s,-.459,-.28,.088,.033],[.161*s,-.831,-.392,.075,.029],[.298*s,-1.018,-.577,.002]],[1,0,0],.01);
      ribbon(tail,accent,[[0,0,0,.04],[.117*s,-.192,-.18,.061,.031],[.121*s,-.644,-.334,.064,.026],[.293*s,-.821,-.501,.002]],[1,0,.3],.009);
    }else if(kimi){
      const tail=part(body,s*.188,1.112,-.368);tails.push({s,tail});
      for(let j=-1;j<=2;j++){
        const k=j*.13;
        ribbon(tail,(a,u)=>mix(j===1?high:hair,tips,u*u),[[(k*.54-.065)*s,.19,.141,.001,.001],[k*s,.032,-.078,.142,.068],[(.071+k)*s,-.35,-.196,.132,.064],[(k+.111)*s,-.87,-.291,.131,.053],[(k+.163)*s,-1.204+j*.072,-.54,.088,.041],[(.074+k)*s,-1.385+.073*j,-.81,.003]],[1,0,s*k],.008);
      }
      star(head,glow,s*.495,-.131,.199,.068,.044);
    }else if(bao){
      ball(head,trim,s*.535,-.049,.02,.116,.24,.214,.016);
      ball(head,accent,s*.606,-.049,.017,.111,.206,.188,.009);
      ball(head,night,s*.665,-.048,.012,.086,.172,.155,.007);
      for(let j=-2;j<=2;j++)box(head,glow,s*.749,-.043,.039*j,.013,.16-abs(j)*.046,.02,0,0,0,0,1);
    }
  }
  if(grok){
    lathe(body,accent,[[.454,.204,.238],[.551,.287,.232],[.635,.164,.194]],.015,14);
    const tail=part(body,0,.562,-.158);tails.push({s:0,tail});
    for(const s of sides){
      ribbon(tail,accent,[[0,0,0,.061],[s*.322,.008,-.27,.12,.069],[s*.614,-.109,-.52,.137,.031],[s*.707,.053,-.863,.102,.035],[s*.94,-.122,-1.277,.002]],[0,1,0],.01);
    }
  }
  if(kimi){
    const moon=[[-.431,.571,.142,.001],[-.421,.357,.31,.051],[-.27,.296,.443,.081],[-.099,.333,.454,.045],[.011,.462,.365,.001]];
    ribbon(head,night,moon,[0,0,1],.009,9);
    sweep(head,glow,moon.map(([x,y,z])=>[x,y-.021,z+.054,.012]),[0,0,1],0,1);
    lathe(body,night,[[.44,.25,.197],[.531,.299,.211],[.687,.182,.191]],.009,10);
    ribbon(coat,night,[[0,.331,0,.21,.074],[-.159,-.04,-.11,.36,.069],[-.358,-.33,-.347,.3,.063],[-.704,-.568,-.797,.005]],[1,0,0],.014);
    star(body,glow,-.141,.508,.186,.085,.045,4);
  }
  if(bao){
    const band=[];
    for(let j=0;j<=12;j++){const a=j*pi/12;band.push([.558*cos(a),.573*sin(a),-.028,.084,.048]);}
    sweep(head,trim,band,[0,0,1],.011);
    sweep(head,accent,band.map(([x,y,z])=>[x*1.07,y*1.07,z,.058,.025]),[0,0,1],.005);
    ribbon(head,hair,[[.071,.549,.163,.022],[.009,.723,.18,.031],[-.207,.761,.186,.032],[-.277,.646,.14,.014],[-.195,.587,.113,.001]],[0,1,0],.008);
    beam(head,black,[-.542,-.134,.19],[-.341,-.244,.462],.017,.019,.003);
    ball(head,metal,-.321,-.237,.47,.062,.041,.043,.007);
  }
  if(fox){
    const tail=part(body,0,.026,-.122);tails.push({tail,s:0});
    ribbon(tail,(a,u)=>mix(hair,trim,Math.min(1,Math.max(0,6*u-3.72))),[
      [0,0,0,.064],[.14,-.079,-.295,.132],[.422,-.064,-.52,.206],[.542,.125,-.65,.209],[.489,.361,-.74,.156],[.347,.556,-.764,.003]
    ],[1,0,.2],.016,9);
  }
  if(mint){
    halo=part(body,0,1.688,-.235);
    for(let j=0;j<6;j++){
      const a=j*tau/6,b=(j+1)*tau/6;
      const u=[.512*cos(a),0,.512*sin(a)],v=[.512*cos(b),0,.512*sin(b)];
      beam(halo,glow,u,v,.039,.039,.011,1);
      ball(halo,trim,...u,.056,.046,.056,.008,1,7);
      beam(halo,accent,[.369*cos(a),0,.369*sin(a)],[.369*cos(b),0,.369*sin(b)],.014,.014,0,1,5);
    }
    satellite=part(body,0,.439,0);
    for(const s of sides){
      sweep(satellite,night,[[s*.59,.007,-.24,.003],[s*.781,.046,.018,.122,.068],[s*.846,.095,.461,.054,.042],[s*.793,.101,.672,.001]],[1,.26*s,0],.016);
      sweep(satellite,glow,[[s*.712,.074,-.089,.019],[s*.743,.094,.165,.072,.052],[s*.808,.131,.498,.033,.025],[s*.793,.103,.689,.001]],[1,.19*s,0],.004,1);
      box(satellite,trim,s*.864,.041,.044,.068,.105,.302,0,.054,s*.11,.009);
    }
  }
  // Wrist-relative weapon, constrained to preserve aim while the elbow flexes.
  const {shoulder:main,elbow:hand}=arms[0];
  const weapon=part(hand,0,-.281,.022);
  const offhand=grok?part(arms[1].elbow,0,-.281,.022):null;
  if(blue) {
    box(weapon,night,0,.033,.01,.174,.34,.153,-.08,-.17,0,.016);
    box(weapon,black,0,.172,.226,.265,.262,.879,0,0,0,.015);
    box(weapon,accent,0,.175,-.117,.278,.275,.256);
    box(weapon,trim,0,.32,.171,.261,.052,.542);
    box(weapon,night,0,.379,.172,.092,.07,.261);
    box(weapon,glow,0,.375,.273,.055,.034,.072,0,0,0,0,1);
    for(const s of sides){
      box(weapon,trim,s*.13,.16,.236,.074,.196,.556,0,.041,0,.01);
      box(weapon,glow,s*.169,.159,.242,.021,.044,.401,0,.047,0,0,1);
      box(weapon,accent,s*.122,.18,.688,.113,.151,.594,0,0,0,.011);
      box(weapon,trim,s*.151,.202,.723,.059,.155,.492,0,-.071,0,.007);
      box(weapon,black,s*.128,.177,.952,.122,.166,.158);
      box(weapon,glow,s*.128,.18,1.034,.087,.102,.025,0,0,0,0,1);
    }
    beam(weapon,glow,[0,.176,.345],[0,.176,1.11],.076,.061,0,1,8);
    ball(weapon,0xf1ffff,0,.176,1.099,.052,.053,.051,0,1,7);
  }else if(lilac){
    beam(weapon,night,[0,-.654,0],[0,.938,0],.044,.051,.012);
    beam(weapon,gold,[0,-.678,0],[0,-.525,0],.021,.071,.009,1);
    beam(weapon,gold,[0,.468,0],[0,.688,0],.044,.111,.007,1);
    focus=part(weapon,0,.923,0);
    star(focus,gold,0,0,0,.392,.111,4,1,0,.015);
    for(const s of sides){
      star(focus,glow,0,0,s*.077,.236,.073,4,1,0,.009);
      star(focus,trim,0,0,s*.14,.108,.059,4,1,0,0);
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8,b=(j+1)*tau/8;
      beam(focus,gold,[.245*cos(a),.245*sin(a),0],[.245*cos(b),.245*sin(b),0],.023,.023,.007,1,6);
    }
  }else if(fox){
    beam(weapon,night,[0,0,-.277],[0,0,.196],.044,.059,.012);
    beam(weapon,gold,[0,0,-.28],[0,0,-.225],.061,.061,.009);
    box(weapon,black,0,0,.179,.155,.376,.055,0,0,0,.016);
    box(weapon,gold,0,0,.207,.126,.346,.034,0,0,0,.008,1);
    sweep(weapon,accent,[[0,0,.204,.088,.038],[0,.013,.82,.092,.036],[0,.064,1.303,.073,.032],[0,.148,1.643,.003]],[0,1,0],.013,1);
    for(const s of sides){
      sweep(weapon,0xffdd64,[[s*.035,.028,.214,.027,.016],[s*.036,.037,.814,.042,.014],[s*.029,.087,1.322,.031,.013],[0,.152,1.643,.002]],[0,1,0],0,1);
    }
  }else if(grok){
    for(const gun of [weapon,offhand]){
      box(gun,night,0,.02,.012,.13,.268,.144,0,-.216,0,.01);
      box(gun,black,0,.141,.217,.166,.164,.667,0,0,0,.014);
      box(gun,0xa99daf,0,.227,.227,.181,.047,.631,0,0,0,.007);
      for(const s of sides){
        box(gun,glow,s*.087,.148,.252,.02,.049,.348,0,0,0,.005,1);
        box(gun,gold,s*.093,.141,-.041,.028,.122,.088);
      }
      beam(gun,metal,[0,.141,.409],[0,.141,.608],.111,.106,.009);
      beam(gun,glow,[0,.141,.595],[0,.141,.654],.08,.08,0,1);
      ball(gun,night,0,.143,.652,.047,.052,.014,.002);
    }
  }else if(qwen){
    // Accordion-folded paper between 13 gilded ribs, double sided.
    const edge=(i,r)=>{const a=(i-6)*.206; return new V(r*sin(a),r*cos(a),i%2?.035:-.035)};
    for(let i=0;i<=12;i++){
      const a=edge(i,.89);
      beam(weapon,gold,[0,0,0],a.toArray(),.014,.009,.003);
      if(i===12)continue;
      const pts=[edge(i,.236),edge(i,.88),edge(i+1,.88),edge(i+1,.236)];
      const normal=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
      for(const k of sides)join(weapon,pts,pts.map(()=>normal.clone().multiplyScalar(k)),k===1?[0,1,2,0,2,3]:[0,2,1,0,3,2],i%2?0xc2b4ff:trim,0);
      for(const [r,c,w] of [[.878,night,.025],[.823,gold,.015],[.38,accent,.05],[.438,glow,.009]]){
        beam(weapon,c,edge(i,r).toArray(),edge(i+1,r).toArray(),w,w,0,1);
      }
      beam(weapon,accent,edge(i,.47).toArray(),edge(i+1,.64+.085*sin(i*3.8)).toArray(),.074,.002,0,0);
    }
    ball(weapon,night,0,0,0,.098,.061,.051);
    star(weapon,gold,0,0,.06,.091,.025);
    beam(weapon,gold,[0,0,0],[0,-.19,0],.01);
    beam(weapon,glow,[0,-.18,0],[.018,-.347,0],.024,.063,.009,1);
  }else if(kimi){
    beam(weapon,night,[0,-.27,0],[0,.27,0],.057,.057,.008);
    for(const s of sides){
      const arc=[[0,s*.12,0,.046,.06],[0,s*.354,.12,.07,.1],[0,s*.662,.011,.066,.084],[0,s*.868,-.18,.047,.056],[0,s*.977,-.378,.003]];
      sweep(weapon,accent,arc,[1,0,0],.016,0);
      sweep(weapon,glow,arc.map(([x,y,z])=>[x,y,z+.087,.024]),[1,0,0],.006,1);
      sweep(weapon,trim,arc.map(([x,y,z])=>[x-.054,y,z,.025]),[1,0,0],.005);
      beam(weapon,glow,[0,s*.958,-.36],[0,0,-.59],.011,.009,0,1);
      star(weapon,glow,0,s*.305,.183,.131,.038,4);
    }
    beam(weapon,glow,[0,0,-.645],[0,0,.762],.019,.02,0,1);
    beam(weapon,trim,[0,0,.46],[0,0,.804],.109,.001,.009,1,4);
  }else if(bao){
    box(weapon,night,0,.074,.106,.632,.119,.451,0,0,0,.016);
    box(weapon,accent,0,.132,.106,.608,.04,.438);
    box(weapon,black,0,.148,.106,.557,.025,.386);
    ball(weapon,glow,-.116,.17,.102,.126,.017,.127,.009,1);
    ball(weapon,night,-.116,.189,.102,.094,.015,.093,.007);
    ball(weapon,accent,-.116,.197,.102,.041,.014,.04,.003,1);
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)box(weapon,(j+k)%2?glow:accent,.055+.077*j,.177,.009+.097*k,.06,.023,.068,0,0,0,0,1);
  }
  // Four pieces add an articulated accessory. It uses the character's toon
  // shader, depth, outline and existing geometry disposal path.
  const finery=[];
  if(Number.isInteger(regalia)&&regalia>=0&&regalia<8){
    const set=regalia;
    const [ink,jet,light]=[
      [0x192e67,0x4198ff,0x65f8ff],[0x8a164b,0xff6085,0xffc6de],
      [0x311962,0xaa54ff,0x53ffff],[0x185777,0x52ddff,0xbeffed],
      [0x72351f,0xf29f24,0xffe370],[0x122768,0x018bd6,0x52f6ff],
      [0x4c172b,0xf14218,0xffb939],[0x241052,0x693ee2,0xf1a5ff]
    ][set];
    if(set===4||set===7){
      const wheel=part(root,0,1.42,-.66);
      finery.push({wheel});
      const pt=(a,r,z=0)=>[Math.sin(a)*r,Math.cos(a)*r,z];
      const n=set===4?16:12;
      for(let j=0;j<n;j++){
        const a=j*tau/n,b=(j+1)*tau/n;
        if(set===4){
          beam(wheel,ink,pt(a,.94),pt(b,.94),.062,.062,.006);
          beam(wheel,light,pt(a,.943,.059),pt(b,.943,.059),.017,.017,0,1);
          beam(wheel,jet,pt(a,.85),pt(a,j%2?1.095:1.25),.113,.008,.006,0,4);
          star(wheel,light,...pt(a,.978,.065),.053,.034,4,1,a);
        }else{
          beam(wheel,light,pt(a,.955),pt(a+(b-a)*.82,.955),.017,.017,0,1);
          beam(wheel,ink,pt(a-.13,1),pt(a+.13,1),.044,.1,.006);
          const out=pt(a,1.085,.074);
          box(wheel,jet,...out,.17,.17,.08,pi*.25-a,0,0,.007,0);
          star(wheel,light,...pt(a,1.085,.126),.105,.033,4,1,-a);
          beam(wheel,light,pt(a,.77),pt(a-.1,.885),.008,.033,.005,1);
        }
      }
    }else for(const s of sides){
      const wing=part(root,s*.18,1.26,-.37);
      finery.push({wing,s});
      const v=(x,y,d=0)=>[x*s,y,d];
      const span=(color,a,b,r,tip,emit=0)=>beam(wing,color,v(...a),v(...b),r,tip,.006,emit,5);
      if(set===0){
        for(let i=0;i<4;i++){
          const y=.89-i*.38,x=1.18-i*.09;
          span(ink,[.02,-.14],[x,y,-.22],.137,.021);
          span(i%2?jet:0xc8eeff,[.25,.08-i*.1,.06],[x,y+.08,-.18],.116,.009);
          span(light,[.38,.02-i*.102,.122],[x-.04,y,-.145],.034,.008,1);
        }
        star(wing,light,...v(.61,.125,.125),.14);
      }else if(set===1){
        for(let i=0;i<3;i++){
          const y=.54-i*.4;
          const path=[[.04,0,-.05,.075,.013],[.42,.04-i*.14,0,.142,.02],[.78,y-.1,-.08,.115,.023],[1.1,y+.12,-.17,.015,.008]];
          ribbon(wing,i===1?ink:jet,path.map(([x,y,z,w,h])=>[s*x,y,z,w,h]),[0,1,0]);
          ribbon(wing,light,path.map(([x,y,z,w])=>[s*x,y+.44*w,z+.027,.015,.009]),[0,1,0]);
        }
        for(let j=0;j<5;j++){
          const a=j*tau/5;
          ball(wing,j%2?0xff7b9b:0xffbcd2,...v(.68+.11*sin(a),.27+.11*cos(a),.14),.086,.093,.037,.005,0,7);
        }
        star(wing,gold,...v(.68,.27,.2),.094);
        span(gold,[.68,.23,.14],[.68,-.32,.1],.014,.011);
        ball(wing,gold,...v(.68,-.379,.1),.078,.088,.077,.007);
      }else if(set===2){
        const path=[[.1,-.12],[.8,.72],[.65,.26],[1.17,.51],[.63,-.31],[.78,.03],[.4,-.06]];
        for(let k=1;k<path.length;k++){
          const [ax,ay]=path[k-1],[bx,by]=path[k];
          span(ink,[ax,ay],[bx,by],.103,.08);
          span(jet,[ax,ay,.066],[bx,by,.066],.079,.054,1);
          span(light,[ax,ay,.12],[bx,by,.12],.036,.012,1);
        }
        for(let k=0;k<3;k++)star(wing,k===2?jet:light,...v(.59+.165*k,-.25-.12*k),.095-.012*k,.045);
      }else if(set===3){
        for(let j=0;j<5;j++){
          const a=.66-j*.304,length=j%2?1.24:1.06,tip=[length*cos(a),length*sin(a),-.158];
          span(ink,[.05,-.03,0],tip,.166,.011);
          span(j%2?jet:light,[.41*cos(a),.42*sin(a),.052],tip,.146,.001,1);
          span(0xffffff,[.52*cos(a),.49*sin(a),.156],tip,.019,.004,1);
        }
        ball(wing,ink,...v(.56,0,.15),.15,.15,.068);
        star(wing,light,...v(.559,0,.235),.178,.021,6);
      }else if(set===5){
        for(let j=0;j<3;j++){
          const path=[[0,-.12,.035],[.52,.38-.36*j,.066],[1.135,.125-.41*j,-.228],[.835,.773-.33*j,-.29]];
          const pts=path.map(([x,y,d],i)=>[x*s,y,d,[.05,.14,.11,.003][i],i===3?.001:.029]);
          sweep(wing,j%2?ink:jet,pts,[0,1,0],.006,0);
          sweep(wing,light,pts.map(([x,y,d,w])=>[x,y+w*.59,d+.04,.028]),[0,1,0],.002,1);
        }
        for(let j=0;j<4;j++)ball(wing,j%2?jet:light,...v(.74+.21*cos(j*2.4),.025+.18*j,.11),.047,.047,.048,.002,1,6);
      }else{
        for(let j=0;j<3;j++){
          const y=.66-j*.37;
          span(ink,[.1,0],[.784,y,.02],.14,.165);
          span(jet,[.65,y-.1,.04],[1.026,y+.1,.02],.188,.141);
          span(ink,[.92,y-.115,.04],[1.14,y+.205,.02],.15,.041);
          span(light,[.81,y,.22],[1.24,y+.22,.034],.085,.001,1);
        }
        for(let j=0;j<3;j++)span(light,[.47+j*.071,.19,.18],[.54+j*.071,-.16,.18],.028,.025,1);
      }
    }
  }
  // Crown Court cosmetics are baked with the rig, like set ornaments.
  const crowns=[];
  if(rankCrown>0){
    const shade=[0,0x98ffff,0xffd375,0xf8b5ff][rankCrown];
    for(let j=0;j<(rankCrown===3?2:1);j++){
      const crown=part(root,0,2.64,-.09),r=j?.68:.49,n=32;
      crowns.push(crown);
      const pt=(a,d=r,y=0)=>[d*cos(a),y,d*sin(a)];
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        if(!j||i%4!==0)beam(crown,j?glow:gold,pt(a),pt(b),j?.014:.024,j?.014:.024,.002,1,5);
        if(i%4===0&&!j){
          const length=i%8?.091:rankCrown>=2?.215:.132;
          beam(crown,shade,pt(a,r,.005),pt(a,r+.068,length),.06,.002,.004,1,5);
          ball(crown,glow,...pt(a,r+.031,.028),.037,.042,.031,.003,1,6);
        }
        if(rankCrown>=2&&i%8===2){
          const c=j?0xe3eeff:shade;
          star(crown,c,...pt(a,r+.01,j?0:.052),j?.106:.082,.025,4,1,.036,.005);
        }
      }
    }
  }
  for(const [g,b] of batches){
    if(!b.idx.length)continue;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    geo.setAttribute('paint',new T.Float32BufferAttribute(b.color,4));
    geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geo.setIndex(b.idx);
    geo.computeBoundingSphere();
    geometries.push(geo);
    g.add(new T.Mesh(geo,material));
  }
  batches.clear();
  const handPose=new T.Quaternion(),angles=new T.Euler();
  let stride=0,run=0,lag=0,vel=0;
  function update(t,dt,speed=0,attack=0,dash=0,ult=0){
    const d=Math.max(0,Math.min(.05,dt));
    run+=(speed-run)*(1-Math.exp(-d*16));
    stride+=d*(9+run*6);
    const kick=sin(stride)*run, wave=cos(stride), hop=abs(cos(stride))*run, lift=sin(3.6*t+id);
    // A damped joint adds drag to ponytails, coat and skirt.
    vel+=((run+.8*dash+.22*ult-lag)*103-vel*13)*d;
    lag+=d*vel;
    uniforms.pulse.value=.5+.5*sin(t*5.2);
    uniforms.power.value=ult;
    uniforms.blink.value=(t+id*.61)%3.97>3.85&&attack<.35?1:0;
    crowns.forEach((crown,j)=>{
      crown.position.y=2.64+.033*lift+.042*hop;
      crown.rotation.set(.122*(j?-1:1)+.055*sin(t*2),t*(j?-1.2:.48),.071*kick);
      crown.scale.setScalar(1+.08*attack+.165*ult);
    });
    for(const {s,wing,wheel} of finery){
      if(wheel){
        wheel.position.y=1.44+.036*lift;
        wheel.rotation.set(-.12-.27*dash,.079*kick,t*(regalia===4?.27:-.35));
        wheel.scale.setScalar(1+.071*ult+.031*attack);
      }else{
        wing.position.y=1.285+.049*lift+.072*hop+.092*ult;
        wing.rotation.set(-.17*dash,s*(.16+.16*lag+.123*sin(3.8*t)),s*(.065*lift+.098*attack+.12*ult));
      }
    }
    const slash=fox?sin(pi*attack):0;
    pelvis.position.y=.744+.015*lift-.06*run+.102*hop-.095*dash+.062*ult;
    pelvis.rotation.y=.145*kick;
    body.rotation.set(.036+.131*run+.414*dash-.067*attack, -.23*kick+.38*slash, .042*kick+.018*lift-.12*slash);
    head.rotation.set(-.474-.088*run-.177*dash+.03*lift-.042*attack,.067*sin(t*1.75)-.17*slash,.042*sin(t*2.55)-.048*kick);
    head.position.y=1.078+.009*lift+.015*attack;
    skirt.rotation.set(-.1*run-.13*dash,.055*kick+.095*lag,.042*sin(t*3.2));
    coat.rotation.set(.14+.63*lag+.087*sin(t*4.39),.06*lag+.12*sin(t*3.88),.12*kick);
    for(const {s,tail} of tails){
      tail.rotation.x=(fox?-.097:.236)*lag+.068*sin(t*3.57+s)+.054*hop;
      tail.rotation.y=.203*sin(t*3.31+s)+.11*lag+.091*s*lift;
      tail.rotation.z=.148*cos(t*3.43+s)+.101*kick;
    }
    for(const {s,hip,knee} of legs){
      hip.rotation.set(-.08-.273*run+s*kick*.75+s*dash*.57,-s*.074,s*(.128+.058*dash));
      knee.rotation.x=.122+run*(.373+.451*s*wave)+.23*dash;
    }
    for(const {s,shoulder,elbow} of arms){
      const active=s<0||grok, swing=s*kick*(active?.162:.582);
      const liftArm=active?(blue||grok||kimi?.49:mint?.39:fox?.42:.26):kimi||bao?.49:.1;
      shoulder.rotation.set(-liftArm-swing-(active?.44*attack:.078*attack)+dash*.285,.03*s,s*((active?.416:.296)+.06*lift+.173*ult));
      elbow.rotation.x=-(active?.632:.27)-.15*run-.108*lift;
    }
    if(blue)angles.set(.056-.188*attack+.063*dash,-.134+.071*attack,.078-.017*lift);
    if(lilac){
      angles.set(-.154+.42*attack+.063*dash,.047,.55+.048*lift+.17*attack);
      focus.rotation.set(-.355-.37*attack,-.216+.06*sin(t*4),-.573+.12*sin(t*3.8)+1.56*attack);
    }
    if(fox)angles.set(-.372-.098*lift-.132*attack,-.892+1.842*slash,.115+.54*attack,'YXZ');
    if(grok)angles.set(-.109-.31*attack,-.23+.14*attack,.077-.11*attack);
    if(qwen)angles.set(-.37+.31*attack,.15-.52*attack,1.23-.84*attack+.05*lift,'YXZ');
    if(kimi)angles.set(-.13-.094*attack,-.18+.082*attack,.775-.38*attack+.07*lift);
    if(bao)angles.set(.064+.19*attack,-.07,.023+.16*lift);
    handPose.setFromEuler(angles);
    weapon.quaternion.copy(main.quaternion).multiply(hand.quaternion).invert().multiply(handPose);
    if(offhand){
      handPose.setFromEuler(angles.set(-.109-.26*attack,.23-.14*attack,-.077+.11*attack));
      offhand.quaternion.copy(arms[1].shoulder.quaternion).multiply(arms[1].elbow.quaternion).invert().multiply(handPose);
    }
    if(halo){
      halo.position.y=1.704+.046*lift+.068*attack;
      halo.rotation.set(-.098+.066*lift,t*1.1, .085*sin(t*3.2));
      satellite.rotation.set(.123*cos(t*2.81),t*2.66+.36*attack,.229*sin(t*2.42));
      satellite.position.y=.391+.084*sin(t*3.19)+.19*attack;
    }
  }
  update(0,0);
  return {root,update,dispose(){
    root.removeFromParent();
    for(const geo of geometries)geo.dispose();
    material.dispose();atlas.dispose();
  }};
}
