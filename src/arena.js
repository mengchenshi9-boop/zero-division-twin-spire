/* Neon transit deck. Everything here is generated at load time. Units use
   horizontal X,Z with Y up. Animated enemies are one draw per species. */
function createArena(scene,zoneId=0,courtTier=-1,spire=0){
  const T=THREE, PI=Math.PI, TAU=2*PI, {sin,cos,abs,max,min}=Math;
  const root=new T.Group(), resources=new Set(), clock={value:0};
  const alarm={value:0};
  scene.add(root);
  const keep=o=>(resources.add(o),o);
  function display(geom,mat,layer=0){
    const mesh=new T.Mesh(keep(geom),keep(mat));
    mesh.renderOrder=layer;
    mesh.frustumCulled=false;
    root.add(mesh);
    return mesh;
  }
  let seed=9103;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const color=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];
  const tile=40;
  function texture(size,draw){
    const c=document.createElement('canvas');c.width=c.height=size;
    const g=c.getContext('2d');g.scale(size/tile,size/tile);
    draw(g);
    const tex=keep(new T.CanvasTexture(c));
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=2;
    return tex;
  }
  // Deck plates, transit lanes and windows onto the city. Each element is
  // drawn once into a repeating atlas, not re-painted as the camera moves.
  const deck=texture(spire?1:2048,g=>{
    if(spire)return;
    if(zoneId)return Regions.paint(g,zoneId,rng);
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const outline=(x,y,w,h,s,c)=>{g.strokeStyle=c;g.lineWidth=s;g.strokeRect(x,y,w,h)};
    function path(xy){
      g.beginPath();g.moveTo(...xy[0]); for(let i=1;i<xy.length;i++)g.lineTo(...xy[i]);
    }
    function lines(xy,w,c){
      path(xy);g.strokeStyle=c;g.lineWidth=w;g.stroke();
    }
    function polygon(xy,c){path(xy);g.closePath();g.fillStyle=c;g.fill()}
    function ring(r,a,b,w,c){
      g.beginPath();g.arc(0,0,r,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
    }
    function wash(x,y,r,c){
      let grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,c);grad.addColorStop(1,'rgba(0,0,0,0)');fill(x-r,y-r,r*2,r*2,grad);
    }
    function lamp(x,y,w,c='#5adcf2',halo='#2dcdff'){
      g.save();g.shadowBlur=24;g.shadowColor=halo;fill(x-.05,y-.06,w+.1,.12,halo+'6b');
      g.shadowBlur=7;fill(x,y-.03,w,.06,c);g.restore();
    }
    function bevel(x,y,w,h,b){
      return [[x,y+b],[x+b,y],[x+w-b,y],[x+w,y+b],[x+w,y+h-b],[x+w-b,y+h],[x+b,y+h],[x,y+h-b],[x,y+b]];
    }
    function hash(x,y,n,d,c){
      for(let i=0;i<n;i++,x+=d)polygon([[x,y],[x+.15,y],[x+.54,y-.44],[x+.39,y-.44]],c);
    }
    const ink='#131e38';
    fill(0,0,tile,tile,ink);
    for(let i=0;i<10;i++)for(let j=0;j<10;j++){
      g.save();g.translate(i*4,j*4);
      const edge=bevel(.025,.025,3.95,3.95,.095);
      polygon(edge,['#283755','#2a3a59','#283654','#253553','#2a3957'][~~(rng()*5)]);
      lines(edge,.035,'#608aca42');
      if(rng()<.42){
        lines([[.05,3.2],[.43,3.2],[.68,3.45],[3.28,3.45],[3.53,3.2],[3.95,3.2]],.033,'#0d19338c');
        fill(1.55,3.41,.9,.075,'#0f1e38');
        if(rng()<.45) fill(1.65,3.45,.7,.025,'#728dab');
      }
      for(const x of [.16,3.79])for(const y of [.16,3.79])fill(x,y,.054,.054,'#16253d');
      if(rng()<.15){
        const x=rng()>.5?.45:2.5;
        if(Math.hypot(i*4+x-22,j*4-20)>4){
          fill(x,.4,1.18,.52,'#15203cb0');outline(x,.4,1.18,.52,.024,'#6880a37d');
          for(let k=0;k<9;k++)fill(x+.06+k*.125,.45,.054,.4,'#314663');
        }
      }
      if(rng()<.25)hash(.45,3,3,.245,'#9ab6d31f');
      g.restore();
    }
    // Cold and magenta reflections from the skyline.
    wash(25,20,14,'#145ea969');wash(12,10,15,'#9a428153');
    wash(15,31,13,'#653e8a66');wash(32,7,11,'#15295065');
    for(let n=0;n<300;n++){
      const x=rng()*40,y=rng()*40;
      lines([[x,y],[x+rng()*.63,y-rng()*.46]],.017,'#9baecd14');
    }
    // Stencilled transfer hub
    g.save();g.translate(22,20);
    ring(6.09,0,TAU,.45,'#111e3f7d');ring(5.76,0,TAU,.05,'#577caf8a');
    ring(4.88,0,TAU,.05,'#8fc6ec47');
    for(let j=0;j<12;j++){
      ring(6.15,.01,.51,.16,'#668bc95e');
      ring(6.03,.015,.507,.04,'#84bbd754');
      if(j%3===0){
        polygon([[5.97,-.21],[5.72,0],[5.97,.21]],'#8ecbea61');
        ring(6.1,-.073,.073,.09,'#80dbef98');
      }
      for(let k=0;k<8;k++)fill(4.95,0,k===0?.27:.083,.04,'#7ab2ef67'),g.rotate(TAU/96);
    }
    g.transform(1,0,-.22,1,0,0);g.textAlign='center';
    g.fillStyle='#a2cdf332';g.font='900 2.8px Arial';g.fillText('01',0,.8);
    g.fillStyle='#a4c7ea45';g.font='bold .53px Arial';g.fillText('Z E R O   /   0 1',0,1.73);
    g.restore();
    function corridor(x,y,len,c='#5adcf2',halo='#2dcdff'){
      g.save();g.translate(x,y);
      for(const sign of [-1,1]){
        g.save();g.scale(1,sign);
        fill(0,1.6,len,.58,'#101e39');fill(0,1.64,len,.43,'#314262');
        fill(0,1.66,len,.04,'#5976a3');fill(0,1.81,len,.14,'#122039');
        fill(0,2.42,len,.05,'#8fabc54f');fill(0,2.56,len,.018,'#8fabc543');
        for(let k=1;k<len-1;k+=4){
          fill(k,1.55,.36,.65,'#152644');fill(k+.04,1.62,.28,.52,'#3c5072');
          fill(k+.15,1.68,.06,.41,'#637da3');
          lamp(k+.68,1.88,1.46,c,halo);
          if(k%8===1)hash(k+.2,3.03,5,.29,'#9cacbf5c');
          fill(k-.08,1.45,.54,.13,ink);
        }
        g.restore();
      }
      g.clearRect(0,-1.6,len,3.2);
      for(let k=1;k<len;k+=4){
        polygon([[k-.12,-1.6],[k+.46,-1.6],[k+.46,-1.22],[k-.51,1.17],[k-.51,1.6],[k-1,1.6],[k-1,1.09],[k-.12,-1.17]],'#162341');
        lines([[k+.36,-1.6],[k+.36,-1.24],[k-.61,1.18],[k-.61,1.6]],.036,'#556891');
      }
      g.restore();
    }
    g.save();g.translate(8,0);g.rotate(PI/2);corridor(0,0,40);g.restore();
    corridor(10.5,6,29.5,'#da8bd0','#eb4f9a');corridor(10.5,33,29.5);
    corridor(0,6,5.5,'#da8bd0','#eb4f9a');corridor(0,33,5.5);
    // Side trench with illuminated rails and service hatches.
    g.save();g.translate(34,0);g.rotate(PI/2);
    fill(0,-1,40,2,'#101a33');fill(0,-.83,40,1.66,'#223353');
    for(let k=0;k<10;k++){
      g.save();g.translate(k*4,0);
      polygon(bevel(.023,-.75,3.96,1.50,.18),'#35486a');
      fill(.15,-.2,3.7,.4,'#182843');
      fill(.36,-.1,3.28,.2,'#293953');
      if(k%2)lamp(.56,0,2.66,'#eb92c1','#d5499e');
      else hash(1.22,.21,6,.24,'#abb8d955');
      for(const s of [-1,1]){
        fill(.05,s*1.44-.04,3.9,.08,'#91abc954');
        fill(1.75,s*.56-.06,.5,.12,'#121e39');
      }
      g.restore();
    }g.restore();
    for(let k=0;k<4;k++){
      for(const [x,y,s] of [[14,12,1],[29,27,-1],[3,14,1],[38,25,-1]]){
        g.save();g.translate(x,y+k*s*.71);g.scale(s,s);
        lines([[-.52,.3],[0,0],[.52,.3]],.22,k===0?'#69c6dc95':'#87a6c744');g.restore();
      }
    }
    // Atmospheric sheen
    g.globalCompositeOperation='source-atop';
    for(const [x,y,c] of [[9,23,'#198edd57'],[33,19,'#ee589038'],[22,8,'#df538c35'],[22,31,'#596df457']])wash(x,y,8,c);
  });
  // Keep the sRGB paint from the atlas in display space. A moving tracer
  // rides the light strips; most of the deck stays quiet behind gameplay.
  deck.colorSpace=T.NoColorSpace;
  const deckMesh=display(new T.PlaneGeometry(tile*5,tile*5),new T.ShaderMaterial({
    uniforms:{clock,alarm,atlas:{value:deck}},
    vertexShader:`
      varying vec2 coord;
      void main(){coord=vec2(uv.x,1.-uv.y)*5.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float clock;
      uniform float alarm;
      varying vec2 coord;
      void main(){
        vec4 texel=texture2D(atlas,vec2(coord.x,1.-coord.y));
        if(texel.a<.39)discard;
        vec3 c=texel.rgb;vec2 p=fract(coord)*40.;
        float rail=smoothstep(.48,.86,max(c.r,c.g));
        float phase=fract(coord.x*2.+coord.y*3.-clock*.45);
        float pulse=smoothstep(.72,.96,phase)*(1.-smoothstep(.96,1.,phase));
        c+=pulse*rail*vec3(.66,.39,.49);
        vec2 v=p-vec2(22.,20.);
        float ring=1.-smoothstep(.018,.06,abs(length(v)-5.92));
        if(${zoneId===0?'true':'false'} && ring>.001)c+=vec3(.19,.48,.55)*ring*smoothstep(.74,.99,cos(atan(v.y,v.x)*3.-clock*1.53));
        c+=alarm*(vec3(.069,-.022,.018)+rail*vec3(.32,-.23,-.17));
        gl_FragColor=vec4(c,1.);
      }
    `
  }),-6);
  deckMesh.rotation.set(-PI/2,0,.155);
  const skyGeo=new T.InstancedBufferGeometry().copy(new T.BoxGeometry(1,1,1)), skyline=[];
  const district=Array.from({length:16*16},()=>[rng()*12+3,rng()]);
  for(let j=-19;j<=19;j++)for(let i=-19;i<=19;i++)skyline.push(i*4,j*4,...district[(i&15)+(j&15)*16]);
  skyGeo.setAttribute('tower',new T.InstancedBufferAttribute(new Float32Array(skyline),4));
  skyGeo.instanceCount=skyline.length/4;
  const town=display(skyGeo,new T.ShaderMaterial({
    uniforms:{clock,alarm},
    vertexShader:`
      attribute vec4 tower;
      varying vec3 uvw; varying vec3 nm; varying float seed; varying vec2 deckCoord;
      void main(){
        vec3 p=position*vec3(2.1+tower.w,19.,1.75+fract(tower.w*15.)*1.35)+vec3(tower.x,-tower.z-9.5,tower.y);
        uvw=p;nm=normal;seed=tower.w;
        vec3 world=(modelMatrix*vec4(p,1.)).xyz;
        vec3 ray=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
        vec2 q=world.xz-ray.xz*world.y/ray.y;
        deckCoord=mat2(cos(.155),sin(.155),-sin(.155),cos(.155))*q;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 uvw; varying vec3 nm; varying float seed; varying vec2 deckCoord;
      uniform float clock; uniform float alarm;
      void main(){
        vec3 c=vec3(.05,.085,.21);
        vec3 neon=mix(vec3(.07,.57,.95),vec3(.85,.27,.67),step(.59,seed));
        if(nm.y>.5){
          vec2 p=abs(mod(uvw.xz+2.,4.)-2.);
          float d=min(1.05+seed*.5-p.x,.875+fract(seed*15.)*.675-p.y);
          c=vec3(.135,.193,.33)+neon*step(.07,d)*.12;
          if(abs(d-.13)<.028)c+=neon*.46;
          if(max(p.x,p.y)<.43)c*=.63;
          if(max(p.x,p.y)<.26)c+=vec3(.045,.075,.11);
        }else{
          vec2 grid=vec2(uvw.x+uvw.z,uvw.y)*vec2(4.1,2.9);
          float rnd=fract(dot(floor(grid),vec2(57.365,71.284))+seed*99.);
          float lit=step(.36,rnd)*step(.28,fract(grid.x))*step(.46,fract(grid.y));
          c+=neon*(.06+.77*lit*rnd)+neon*step(.96,fract(grid.y*.18))*.28;
        }
        c=mix(c,vec3(.073,.145,.347),smoothstep(1.,26.,-uvw.y));
        // A laminated glass layer anchors the character over the city.
        vec2 f=abs(fract(deckCoord*.5+.5)-.5);
        float grid=1.-smoothstep(.003,.014,min(f.x,f.y));
        float reflection=fract(dot(deckCoord,vec2(.33,.17))*.44-clock*.033);
        float streak=smoothstep(.34,.51,reflection)*(1.-smoothstep(.51,.6,reflection));
        c=mix(c,vec3(.148,.214,.334),.31);
        c+=vec3(.10,.31,.47)*(grid*.36+streak*.19);
        c+=vec3(.107,-.023,.013)*alarm;
        gl_FragColor=vec4(c,1.);
      }`
  }),-5);
  town.rotation.y=-.38;
  const abyss=display(new T.PlaneGeometry(160,160),new T.MeshBasicMaterial({color:0x1d355a}),-4);
  abyss.rotation.x=-PI/2;abyss.position.y=-34;
  town.visible=abyss.visible=!spire&&zoneId===0;
  deckMesh.visible=!spire;
  const observatory=spire?SkyDeck.build(root,keep,clock,spire):null;
  const scenery=!spire&&zoneId?Regions.build(root,zoneId,keep,rng):null;
  const moteColor=zoneId?color(parseInt(Regions.tones[zoneId][2].slice(1),16)):[.28,.73,.94];

  // Rigid sub-parts are baked into a single indexed mesh. "rig" selects a
  // joint in the vertex shader and negative luminance denotes an ink hull.
  const ink=0x0a0d23, iron=0x22243e, silver=0xe2f2ff, red=0xff385d, pink=0xff5394, gold=0xffab22;
  function sculpt(type,design=zoneId){
    const pos=[],normal=[],paint=[],index=[], joint=[];
    let rig=0;
    const V=T.Vector3;
    function face(pts,col,glow=0,back=false){
      const [a,b,c]=pts;
      const n=new V().crossVectors(new V().subVectors(b,a),new V().subVectors(c,a)).normalize();
      if(!n.lengthSq())return;
      let i=pos.length/3;
      for(const v of pts){pos.push(...v);normal.push(...n);paint.push(...color(col),glow);joint.push(rig)}
      for(let j=1;j<pts.length-1;j++)index.push(i,i+(back?j+1:j),i+(back?j:j+1));
    }
    // Local geometry faces +Z, with a camera-friendly pitch applied on GPU.
    function oval(x,y,z,w,h,d,col,edge=.05,n=9,m=6,glow=0){
      const p=(i,j,e)=>{
        let t=TAU*i/n,a=PI*j/m-PI/2;
        return new V(x+(w+e)*sin(t)*cos(a),y+(h+e)*sin(a),z+(d+e)*cos(t)*cos(a));
      };
      for(let i=0;i<n;i++)for(let j=0;j<m;j++)for(const e of edge?[0,edge]:[0]){
        let points=[p(i,j,e),p(i+1,j,e),p(i+1,j+1,e),p(i,j+1,e)];
        if(j===0)points.splice(1,1);
        if(j===m-1)points.pop();
        face(points,e?ink:col,e?1:glow,!!e);
      }
    }
    function plate(points,z,d,col,bevel=0,glow=0){
      let turn=0,mx=0,my=0;
      const l=points.length;
      for(let i=0;i<l;i++){
        const [x,y]=points[i],[u,v]=points[(i+1)%l];
        turn+=x*v-y*u;mx+=x/l;my+=y/l;
      }
      if(turn<0)points=points.slice().reverse();
      const ps=(scale,z)=>points.map(([x,y])=>new V(mx+(x-mx)*scale,my+(y-my)*scale,z));
      const f=ps(1-bevel,z),r=ps(1,z-d*bevel),b=ps(1,z-d);
      face(f,col,glow);if(!d)return;
      for(let i=0;i<l;i++){
        const j=(i+1)%l;
        if(bevel)face([f[i],r[i],r[j],f[j]],col,glow);
        face([r[i],b[i],b[j],r[j]],col,glow);
      }
      face(b,col,glow,true);
    }
    function box(x,y,z,w,h,d,col,bevel=.16,glow=0){
      let a=w/2,b=h/2,c=min(a,b)*.35;
      plate([[x-a,y-b+c],[x-a+c,y-b],[x+a-c,y-b],[x+a,y-b+c],[x+a,y+b-c],[x+a-c,y+b],[x-a+c,y+b],[x-a,y+b-c]],z,d,col,bevel,glow);
    }
    function horn(a,b,r,t,col,glow=0,n=6){
      const A=new V(...a),B=new V(...b),w=new V().subVectors(B,A).normalize();
      const u=new V().crossVectors(w,abs(w.z)<.94?new V(0,0,1):new V(0,1,0)).normalize(),v=new V().crossVectors(w,u);
      const ring=(p,r)=>Array.from({length:n},(_,i)=>p.clone().addScaledVector(u,r*cos(i*TAU/n)).addScaledVector(v,r*sin(i*TAU/n)));
      const q=ring(A,r),s=ring(B,t);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        face(t?[q[i],q[j],s[j],s[i]]:[q[i],q[j],s[i]],col,glow);
      }
      if(t)face(s,col,glow);
      face(q,col,glow,true);
    }
    const both=fn=>{for(const s of [-1,1])fn(s,(a,z,d,c,b=0,f=0)=>plate(a.map(([x,y])=>[x*s,y]),z,d,c,b,f));rig=0};
    function eyes(z,col,white){
      both((s,p)=>{
        p([[.07,.05],[.58,.34],[.53,-.07],[.24,-.2],[.115,-.145]],z,.07,col,0,1);
        p([[.11,.035],[.54,.245],[.4,-.015],[.17,-.089]],z+.012,0,white,0,1);
      });
    }
    if(type==='tram'){
      // A two-car shuttle runs below the transparent central track.
      // Muted colours and a recessed roof distinguish it from pickups.
      box(0,0,.11,.61,.85,.3,0x223154,.17,1);
      for(const s of [-1,1]){
        const shift=s*1.75;
        plate([[.09*s,-.61],[2.59*s,-.61],[3.52*s,-.35],[3.52*s,.35],[2.59*s,.61],[.09*s,.61]],.29,.67,0x4a5984,.12,1);
        box(shift,0,.31,1.75,.81,.04,0x273957,.08,1);
        box(shift,0,.33,1.59,.48,.03,0x3b5077,.12,1);
        for(const side of [-1,1]){
          box(shift-.35*s,side*.59,.315,2.34,.12,.21,0x192c46,.1,1);
          for(let i=0;i<6;i++)box((.41+.36*i)*s,side*.59,.346,.26,.069,.111,0x449dca,.06,1);
          box(shift-.37*s,side*.49,.31,2.45,.047,.065,0x528bcc,.12,1);
          box(3.29*s,side*.258,.324,.18,.107,.043,s===1?0x7ab5e4:0xaf527e,.12,1);
        }
        plate([[2.62*s,-.41],[3.16*s,-.23],[3.16*s,.23],[2.62*s,.41]],.34,.11,0x1d3758,.08,1);
        for(let i=0;i<5;i++)box(shift+.18*i-.36,0,.36,.107,.396,.074,0x233555,.12,1);
      }
    }
    if(type==='bug'){
      oval(0,0,0,1,.93,.87,0xf24576,.072,10,6);
      oval(0,-.03,.51,.821,.65,.48,0x2a193f,0,10,6);
      eyes(1.01,0xff305e,0xffe3d6);
      both((s,p)=>{
        p([[.34,.64],[.92,1.16],[.86,.25]],.31,.47,0x471b43,.13);
        p([[.48,.65],[.89,1.08],[.74,.49]],.32,.03,0xff97a6,.16);
        p([[.18,-.31],[.38,-.31],[.24,-.5]],.975,0,silver);
        rig=s;oval(.64*s,-.68,0,.28,.37,.4,0x461e40,.05,6,4);
      });
      plate([[-.2,.62],[.2,.62],[0,.38]],.915,.1,pink,0,1);
    }
    if(type==='bat'){
      oval(0,0,0,.82,.82,.68,0x9c59ff,.08,8,6);
      oval(0,-.04,.38,.67,.55,.43,0x211941,0,8,6);
      eyes(.83,0xfa5395,0xffefbf);
      both((s,p)=>{
        p([[.15,.58],[.56,1.23],[.65,.38]],.32,.28,0x6028cc,.18);
        p([[.15,-.3],[.28,-.3],[.24,-.52]],.79,0,silver);
        rig=2*s;
        p([[.49,.1],[1.15,.92],[2,.98],[1.6,.13],[.81,-.31]],.05,.29,0x442083,.09);
        p([[.58,-.08],[1.22,.72],[1.78,.83],[1.37,.33]],.09,.035,0xc28fff,.04);
        p([[.79,.04],[1.56,.24],[1.19,-.56]],.07,.22,0x9037e8,.1);
      });
    }
    if(type==='tank'){
      box(0,.05,.4,1.87,1.69,1.03,iron,.23);
      box(0,.13,.66,1.95,1.39,.83,0xfd5519,.22);
      box(0,.12,.735,1.7,.66,.16,ink,.25);
      box(0,.13,.765,1.3,.25,.025,0xff7300,0,1);
      box(0,.115,.79,.99,.12,.025,0xffed92,0,1);
      horn([0,.44,.5],[0,1.03,1.02],.25,.137,gold);
      horn([0,1.03,1.02],[0,1.52,1.07],.14,0,0xffe16c);
      both((s,p)=>{
        p([[.62,.22],[.93,.81],[1.08,.28],[.91,-.31],[.62,-.31]],.84,.57,0xff8636,.24);
        rig=s;
        box(s*.52,-.76,.28,.63,.57,.95,iron,.22);
        box(s*1.02,-.34,.56,.62,.99,1.05,ink,.15);
        box(s*1.05,-.18,.65,.62,.88,.74,0xc33119,.23);
        for(let j=0;j<2;j++)box(s*1.05,-.27+j*.18,.67,.41,.09,0,gold,0,1);
      });
      box(0,-.49,.82,1.14,.5,.38,0x33364a);
      for(let j=-1;j<=1;j++)box(.22*j,-.49,.83,.12,.32,0,ink);
    }
    if(type==='gun'){
      oval(0,0,0,.82,.8,.61,0x215266,.07,9,5);
      horn([0,0,0],[0,0,.56],.93,.67,0x6fe2ad,0,8);
      horn([0,0,.55],[0,0,.76],.63,.54,iron,0,8);
      horn([0,0,.75],[0,0,.78],.39,.36,0x64ffaa,1,8);
      oval(0,0,.81,.22,.22,.12,0xedffdc,0,6,4,1);
      both((s,p)=>{
        rig=3*s;
        p([[.64,.52],[1.08,.91],[1.23,.29],[.81,-.76]],.3,.49,0x132d47,.07);
        p([[.72,.4],[1.06,.77],[1.13,.33],[.87,-.34]],.34,.22,0xa3ffba,.14);
        p([[.33,-.48],[.78,-.64],[.38,-1.18]],.03,.3,0x39bfb0,.12);
      });
      plate([[-.17,.69],[.17,.69],[0,1.28]],.27,.18,0xa8ffbc,.07,1);
    }
    if(type==='native'&&typeof Regions!=='undefined'){
      Regions.native(design,{box,horn,plate,oval,both,eyes,joint:n=>rig=n});
    }
    if(type==='boss'&&courtTier>=0){
      ResFX.crown(courtTier,{box,horn,plate,oval,both,eyes,joint:n=>rig=n});
    }else if(type==='boss'&&design){
      Regions.boss(design,{box,horn,plate,oval,both,eyes,joint:n=>rig=n});
    }else if(type==='elite'||type==='boss'){
      const boss=type==='boss', trim=boss?0xb879ff:0xffae24, fire=boss?0xfe297a:0xff3c1e, enamel=boss?0xf6f1ff:0xff770d;
      // Node guardian: segmented aureole, blade-feathers and an oni visor.
      if(boss){
        rig=4;
        for(let i=0;i<24;i++){
          let a=i*TAU/24;
          const q=(r,offset)=>[r*cos(a+offset),r*sin(a+offset)];
          plate([q(1.39,-.1),q(1.48,-.1),q(1.48,.1),q(1.39,.1)],-.89,.04,0xff95ef,0,1);
          if(i%3===0)plate([q(1.52,-.057),q(1.88,0),q(1.52,.057),q(1.29,0)],-.83,.15,0xffe581,.12,1);
        }
        // Six black crystal lances counter-rotate outside the aureole.
        rig=5;
        for(let i=0;i<6;i++){
          const a=i*TAU/6;
          const q=(r,u)=>[r*cos(a+u),r*sin(a+u)];
          plate([q(1.98,-.13),q(2.16,-.14),q(1.9,.22),q(1.83,.05)],-.76,.23,0x28134a,.17);
          plate([q(2.08,-.102),q(2.12,-.1),q(1.93,.17)],-.72,0,0xf661ea,0,1);
        }
        rig=0;
      }
      box(0,0,.45,1.6,1.74,1.17,iron,.25);
      oval(0,.27,.32,.82,.82,.53,trim,.048,12,8);
      oval(0,.14,.56,.66,.59,.47,0x1c1131,0,12,8);
      eyes(1.04,fire,0xffefca);
      both((s,p)=>{
        p([[.08,.71],[.74,1.1],[.68,.58],[.1,.16]],1.04,.42,enamel,.13);
        p([[.38,.73],[1.03,1.02],[1.3,1.67],[1.12,.75],[.66,.51]],.64,.32,trim,.2);
        p([[.55,.78],[1.05,.97],[1.2,1.36],[1.04,.83]],.68,.07,0xffebac,.1,1);
        p([[.14,.51],[.62,.88],[.53,.64]],1.063,0,boss?0xab5ee6:0xffde63,.12);
        p([[.4,-.09],[.7,.14],[.96,-.47],[.46,-.39]],.9,.64,enamel,.17);
        p([[.13,-.16],[.24,-.11],[.22,-.36]],1.036,.12,silver,.16);
        p([[0,-.39],[.52,-.19],[.28,-.51],[.05,-.68]],1.03,.29,trim,.16);
        p([[.13,-.65],[.78,-.33],[.54,-1.22],[.21,-.92]],.63,.86,iron,.2);
        p([[.18,-.62],[.74,-.37],[.55,-.85]],.67,.3,enamel,.19);
        rig=s*3;
        p([[.77,.21],[1.28,.67],[1.55,.43],[1.39,-.38],[1,-.56]],.57,.9,0x201535,.17);
        p([[.73,.18],[1.24,.59],[1.51,.4],[1.49,-.17],[.94,-.22]],.63,.48,enamel,.19);
        p([[.9,.22],[1.52,.34],[1.36,.1],[.98,.02]],.67,.043,trim,.12);
        p([[1.05,.21],[1.36,.26],[1.18,.13]],.71,0,fire,0,1);
        box(1.22*s,-.5,.66,.55,.64,.65,iron,.18);
        for(let i=0;i<3;i++)horn([s*(1.01+i*.19),-.67,.53],[s*(.94+i*.19),-1.13+abs(i-1)*.1,.86],.113,0,trim);
        rig=s*2;
        if(!boss){
          p([[.49,.42],[1.07,1.29],[1.63,1.13],[1.8,.48],[1.23,-.15]],-.22,.52,iron,.2);
          p([[.76,.61],[1.19,1.17],[1.58,1.05],[1.66,.58],[1.18,.19]],-.16,.21,trim,.19);
          p([[1.23,.88],[1.53,.89],[1.59,.64]],-.12,0,0xfff5c1,.12,1);
          p([[.72,-.28],[1.44,.13],[1.84,-.43],[1.43,-.76]],-.37,.31,0xff4328,.14);
          p([[.32,-.72],[1.05,-.26],[1.32,-1.14],[.91,-.93]],-.38,.31,0xb62933,.09);
        }
        for(let i=0;boss&&i<4;i++){
          const x=2.47-.116*i,y=1.64-.72*i;
          p([[.6,.42-.22*i],[x,y],[x-.29,y-.5],[.72,-.08-.19*i]],-.29-i*.057,.2,0x2a1746,.09);
          p([[.82,.43-.21*i],[x-.1,y-.036],[x-.33,y-.37]],-.25-i*.057,.135,boss&&i%2===1?trim:enamel,.18);
          p([[1,.42-.22*i],[x-.12,y-.098],[x-.37,y-.255]],-.23-i*.057,0,fire,0,1);
        }
        if(boss){
          p([[.32,-.62],[.82,-.59],[1.36,-1.78],[.59,-1.32]],-.32,.16,0x941c60,.18);
          p([[.61,-.59],[.78,-.55],[1.3,-1.66]],-.28,.031,0xff4896,.12,1);
        }
      });
      plate([[-.18,.64],[0,1.31],[.18,.64],[0,.28]],1.07,.34,trim,.24);
      plate([[-.104,.66],[0,.97],[.104,.66],[0,.44]],1.09,.035,fire,.17,1);
      plate([[-.21,-.75],[0,-.55],[.21,-.75],[0,-1.14]],.95,.32,fire,.22,1);
      if(boss)plate([[-.091,-.76],[0,-.67],[.091,-.76],[0,-.94]],.97,.024,0xffddee,.18,1);
    }
    if(type==='xp'||type==='gem'){
      const rich=type==='gem';
      const ring=[[0,.14,.81],[.76,.17,0],[0,.18,-.81],[-.76,.17,0]].map(p=>new V(...p));
      const peak=new V(0,1.2,0),base=new V(0,-1.1,0);
      const tones=rich?[0xffef94,0xffb000,0xffffee,0xffd03a]:[0x8bfbff,0x44a9ff,0xb2ffff,0x39e6ff];
      for(let i=0;i<4;i++){
        let a=ring[i],b=ring[(i+1)%4];
        face([a,b,peak],tones[i],1);
        face([b,a,base],rich?(i%2?0xfa6a0a:0xffbe2e):(i%2?0x247bff:0x0fbcea),1);
      }
    }
    if(type==='heal'||type==='magnet'||type==='bomb'){
      const col=type==='heal'?0x0fe788:type==='magnet'?0xc371ff:0xff8137;
      horn([0,0,-.26],[0,0,0],1.02,.98,ink,0,12);
      horn([0,0,0],[0,0,.12],.97,.95,col,1,12);
      horn([0,0,.12],[0,0,.17],.87,.83,iron,.43,12);
      if(type==='heal'){
        box(0,0,.22,1.19,.44,0,col,0,1);box(0,0,.23,.44,1.19,0,col,0,1);
      }
      if(type==='magnet'){
        both(s=>{
          box(s*.365,-.04,.235,.32,.72,0,col,0,1);
          box(s*.365,.435,.245,.32,.25,0,silver,0,1);
        });
        box(0,-.36,.24,.85,.34,0,col,0,1);
      }
      if(type==='bomb'){
        horn([-.095,-.111,.18],[-.095,-.111,.21],.47,.47,col,1,12);
        box(.20,.27,.23,.31,.27,0,col,0,1);
        plate([[.22,.53],[.65,.66],[.51,.31]],.25,0,silver,0,1);
        box(-.29,.016,.26,.13,.14,0,0xffeddc,0,1);
      }
    }
    const geo=new T.InstancedBufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    geo.setAttribute('paint',new T.Float32BufferAttribute(paint,4));
    geo.setAttribute('joint',new T.Float32BufferAttribute(joint,1));
    geo.setIndex(index);
    return geo;
  }

  // 'body' is X,Z,radius,phase. 'state' is facing, hit flash, frost, health.
  // Buffer capacity expands only when a larger wave actually arrives.
  const pools={};
  function batch(name,geometry,material,order=0){
    const mesh=display(geometry,material,order);
    let limit=0,count=0,A,B;
    function allocate(n){
      const grow=x=>{
        let y=new T.InstancedBufferAttribute(new Float32Array(4*n),4);
        y.setUsage(T.DynamicDrawUsage);if(x)y.array.set(x.array);return y;
      };
      if(limit){
        geometry.dispose();geometry._maxInstanceCount=undefined;
      }
      A=grow(A);B=grow(B);
      geometry.setAttribute('body',A);geometry.setAttribute('state',B);
      limit=n;
    }
    allocate(32);
    mesh.visible=false;
    pools[name]={
      push(x,z,r,id,a=0,b=0,c=0,d=0){
        if(count===limit)allocate(limit*2);
        A.setXYZW(count,x,z,r,id);B.setXYZW(count,a,b,c,d);count++;
      },
      flush(){
        geometry.instanceCount=count;
        mesh.visible=count>0;
        if(count){A.needsUpdate=B.needsUpdate=true}
        count=0;
      }
    };
  }
  const basic=`
    uniform float clock;
    attribute vec4 body; attribute vec4 state;
    mat2 turn(float a){
      float c=cos(a),s=sin(a);return mat2(c,s,-s,c);
    }
  `;
  const vertex=basic+`
    attribute vec4 paint; attribute float joint;
    varying vec3 vColor;
    void main(){
      vec3 p=position,n=normal;
      float phase=body.w;
      float t=clock;
      float stepCycle=t*11.+phase;
      float beat=sin(stepCycle);
      float height=1.13;
      float pitch=.58;
      float rot=state.x;
      float glow=paint.a;
      vec3 col=paint.rgb;
      #if defined(TRAM)
        pitch=1.5707963;
        height=-2.18;
      #elif defined(XP) || defined(GEM)
        rot=clock*2.1+phase;
        pitch=.13;
        height=1.63+.22*sin(clock*4.+phase);
        col+=.12*pow(max(0.,sin(phase+clock*2.9)),8.);
      #elif defined(HEAL) || defined(BOMB) || defined(MAGNET)
        pitch=.872665;
        height=1.47+.14*sin(clock*3.+phase);
      #else
        #ifdef BUG
          height+=.13*abs(beat);
          p.y*=1.-.08*cos(stepCycle*2.);
          p.xy=turn(beat*.079)*p.xy;
          if(abs(joint)>.1)p.yz+=vec2(.13,.41)*joint*beat;
        #endif
        #ifdef TANK
          height+=.06*abs(beat);
          pitch=.49;
          if(abs(joint)>.1)p.yz+=vec2(.075,.29)*joint*beat;
        #endif
        #ifdef BAT
          height=2.05+.21*beat;
          p.xy=turn(.13*sin(stepCycle*.36))*p.xy;
          if(abs(joint)>1.9)p.y+=.71*beat*(abs(p.x)-.55);
        #endif
        #ifdef NATIVE
          height=1.35+.17*sin(t*5.4+phase);
          pitch=.7;
          rot*=.78;
          if(joint==4.)p.xy=turn(t*1.56)*p.xy;
          if(abs(joint)==2.)p.y+=.19*beat*abs(p.x);
        #endif
        #ifdef GUN
          height=1.62+.14*sin(t*5.+phase);
          pitch=.68;
          if(abs(joint)>.1)p.x+=.15*sign(joint)*beat;
        #endif
        #if defined(ELITE) || defined(BOSS)
          float pulse=sin(t*3.9+phase);
          height=1.51+.137*pulse;
          pitch=.72;
          rot*=.59;
          if(joint==4.)p.xy=turn(t*.48)*p.xy;
          if(joint==5.)p.xy=turn(-t*.64)*p.xy;
          if(abs(joint)==2.)p.y+=.22*pulse*(abs(p.x)-.68);
          if(abs(joint)==3.)p.y+=.149*sin(t*4.8+phase+joint*.53);
        #endif
      #endif
      mat2 tip=turn(-pitch),yaw=turn(-rot);
      p.yz=tip*p.yz;n.yz=tip*n.yz;
      p.xz=yaw*p.xz;n.xz=yaw*n.xz;
      p.y+=height;
      p*=body.z;p.xz+=body.xy;
      float lambert=dot(n,vec3(-.46,.77,.44));
      vec3 shade=lambert<-.06?vec3(.47,.44,.62):lambert<.37?vec3(.76,.71,.87):vec3(1.);
      if(lambert>.85)shade+=.09;
      float rim=smoothstep(.5,.87,dot(n,vec3(.36,.51,-.78)));
      col=mix(col*shade+rim*vec3(.18,.23,.33),col,glow);
      #ifdef BOSS
        col=mix(col,vec3(.96,.08,.24)+col*.32,max(0.,state.w)*(.29+.18*sin(t*7.)));
      #endif
      #if defined(BOSS) || defined(ELITE) || defined(GUN)
        float charging=clamp(-state.w,0.,1.);
        col+=charging*glow*vec3(.66,.34,.07);
      #endif
      col=mix(col,vec3(.27,.78,1.)+col*.39,state.z*.59);
      vColor=mix(col,vec3(1.,.95,.97),state.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `;
  const fragment=`varying vec3 vColor;void main(){gl_FragColor=vec4(vColor,1.);}`;
  for(const kind of ['bug','bat','tank','gun','elite','boss','native','xp','gem','heal','magnet','bomb','tram']){
    if(kind==='native'&&typeof Regions==='undefined')continue;
    batch(kind,sculpt(kind),new T.ShaderMaterial({uniforms:{clock},defines:{[kind.toUpperCase()]:1},vertexShader:vertex,fragmentShader:fragment}));
  }
  const alternateBoss=()=>{
    batch('mirror',sculpt('boss',(zoneId+3)%8),new T.ShaderMaterial({uniforms:{clock},defines:{BOSS:1},vertexShader:vertex,fragmentShader:fragment}));
    batches.push(pools.mirror);
  };
  // Per-instance soft shadows, light pools, pickup halos and elite markers.
  const planes=(kind,vs,fs,order,add=false)=>batch(kind,new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2)),new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,
    vertexShader:basic+`
      varying vec2 q; varying vec4 info;
      void main(){ q=position.xy;info=state;
        vec3 p=vec3(body.x,.024,body.y);
        `+vs+`
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 q;varying vec4 info;uniform float clock;
      void main(){float d=length(q);`+fs+`}`
  }),order);
  planes('shade','p.xz+=vec2(q.x,-q.y*.81)*body.z*1.47;',`
    float a=.19*(1.-smoothstep(.48,1.,d))+.48*(1.-smoothstep(.47,.7,d));
    gl_FragColor=vec4(.015,.019,.082,a);`,-3);
  planes('aura','p.y=.037;p.xz+=vec2(q.x,-q.y)*body.z;',`
    float a=.48*pow(max(0.,1.-d),2.);
    if(info.w>.0){
      float s=abs(d-.61);
      a+=.59*(1.-smoothstep(.019,.04,s));
      float arc=sin(atan(q.y,q.x)*4.-clock*4.);
      a+=.58*smoothstep(.02,.085,arc)*(1.-smoothstep(.012,.026,abs(d-.71)));
    }
    gl_FragColor=vec4(info.rgb,a);`,-2,true);
  planes('gauge','p+=vec3(q.x*body.z*1.24,body.z*5.38+.16*q.y,0.);',`
    vec3 c=vec3(.027,.032,.083);
    if(abs(q.x)<.956&&abs(q.y)<.54)c=q.x<=info.w*1.91-.956?info.rgb:vec3(.26,.147,.23);
    gl_FragColor=vec4(c,1.);`,4);
  planes('glint',`
    p+=vec3(q.x,body.w+q.y*.64,-q.y*.765)*body.z;
    info.a*=.76+.24*sin(clock*4.7+body.x*13.);`,`
    float a=pow(max(0.,1.-d),3.);
    float b=pow(max(0.,1.-abs(q.y)*14.),3.)*(1.-smoothstep(.04,.78,abs(q.x)));
    gl_FragColor=vec4(info.rgb,info.w*(a+b));`,2,true);
  // A few drifting motes at different heights sell depth without occluding
  // incoming enemies. They follow deck coordinates and freeze when paused.
  const motes=Array.from({length:90},()=>[rng()*40,rng()*40,.5+rng()*2,rng()*TAU]);
  const pickup={
    xp:[.18,.09,.68,1],gem:[.27,1,.65,.07],heal:[.46,.13,1,.5],magnet:[.46,.74,.31,1],bomb:[.46,1,.37,.07]
  };
  const batches=Object.values(pools);
  function snap(mesh,x,z,angle,span){
    const a=cos(angle),b=sin(angle);
    const i=Math.round((a*x-b*z)/span)*span,j=Math.round((b*x+a*z)/span)*span;
    mesh.position.x=a*i+b*j;mesh.position.z=-b*i+a*j;
  }
  function update(sim,dt,still=false){
    const t=sim.t,px=sim.p.x,pz=sim.p.y;
    clock.value=t;
    if(observatory)observatory.update(t,px,pz,still);
    alarm.value=sim.boss?.83+.17*sin(t*2.94):max(0,(sim.wave||1)-1)*.06;
    snap(deckMesh,px,pz,.155,tile);
    if(scenery){snap(scenery.group,px,pz,.155,tile);scenery.animate(t,px,pz)}
    snap(town,px,pz,-.38,4*16);
    // Shift the skyline in whole grid steps as the player crosses cells.
    // Building heights are deterministic in world space, even across wraps.
    abyss.position.x=px;abyss.position.z=pz;
    pools.shade.push(px,pz,.58,0);
    const c=cos(.155),s=sin(.155),u=px*c-pz*s,v=pz*c+px*s;
    const center=Math.round((u+11.72)/tile);
    if(!zoneId&&!spire)for(let j=center-1;j<=center+1;j++){
      const a=j*tile-11.72, dir=j%2?-1:1;
      const travel=(t-4)*dir*14+j*38-1.8;
      const b=travel+144*Math.round((v-travel)/144);
      if(abs(a-u)<39&&abs(b-v)<32)pools.tram.push(a*c+b*s,-a*s+b*c,1,0,.155-dir*PI/2);
    }
    for(let i=0;i<sim.enemies.length;i++){
      const e=sim.enemies[i],r=e.r;
      if(!(e.type in pools))continue;
      const flash=Math.min(e.type==='boss'?.29:e.elite?.54:.95,(e.hit||0)*(e.elite?4.2:12)), ice=e.slow>0||e.freeze>0?1:0;
      const charge=e.cd>=0&&e.cd<.63?e.cd/.63-1:0;
      const fury=e.type==='boss'&&e.hp<e.maxHp*.45;
      if(e.secondary&&!pools.mirror)alternateBoss();
      pools[e.secondary?'mirror':e.type].push(e.x,e.y,r,e.id*.692,cos(e.angle||0)*.84,flash,ice,fury?1:charge);
      pools.shade.push(e.x,e.y,r,0);
      if(e.type==='elite'||e.type==='boss'){
        pools.aura.push(e.x,e.y,r*2.23,0,1,e.type==='boss'?.09:.55,.16,1);
        if(e.type==='elite')pools.gauge.push(e.x,e.y,r,0,1,.63,.16,e.hp/e.maxHp);
      }
    }
    for(let i=0;i<sim.drops.length;i++){
      const d=sim.drops[i];
      if(abs(d.x-px)>39||abs(d.y-pz)>32)continue;
      const desc=pickup[d.type];if(!desc)continue;
      const [r,rr,gg,bb]=desc;
      pools[d.type].push(d.x,d.y,r,d.id*.738);
      pools.aura.push(d.x,d.y,r*3.22,0,rr,gg,bb,r>.3?1:0);
      pools.glint.push(d.x,d.y,r*2.55,.69,rr,gg,bb,.45);
    }
    for(const [u,v,y,a] of motes){
      const x=u+sin(t*.48+a)*.42,z=v+t*.23;
      pools.glint.push(x+40*Math.round((px-x)/40),z+40*Math.round((pz-z)/40),.092+.052*sin(a+t*1.5),y+.25*sin(a+t),...moteColor,.76);
    }
    for(const b of batches)b.flush();
  }
  function dispose(){
    scene.remove(root);
    for(const o of resources)o.dispose();
    resources.clear();
  }
  return {update,dispose};
}

