'use strict';
// Drive the actual exported HTML, sim and effects. Inspect both the lead and
// return cast on the same canvas, including all 28 exclusive emblems, 56 evolutions and both graphics levels.
const A=require('node:assert/strict');
const {launch,pageFor,root,path,fs}=require('./browser.cjs');
(async()=>{
  const b=await launch();
  try{
    const p=await pageFor(b);
    const data=await p.evaluate(()=>{
      const cellW=320,cellH=196,grid=document.createElement('canvas');
      grid.width=cellW*4;grid.height=cellH*7;
      const out=grid.getContext('2d');
      const seen=[new Set(),new Set()],distinct=new Set();
      let frames=0,minPixels=1e9,maxPixels=0,casts=0;
      for(let fork=0;fork<2;fork++)for(const reduced of [false,true])
        for(let id=0;id<28;id++){
          const [a,b]=Relay.pairs[id],d=Campaign.fresh();
          d.hero=a;d.band.enabled=true;d.band.mate=b;
          const key=Relay.index(a,b);d.forge.unlocks[key]=7;d.sky.dedicated[key]=1;d.sky.xp[key]=48;d.sky.branches[key]=fork+1;
          d.sky.bound[key]=1;d.sky.plans[Sky.code(d.forge.kits[key].wear)]=1;
          const fx=new CombatFX(document.createElement('canvas'));
          fx.resize(cellW,cellH,1);fx.reduce=reduced;fx.quality=reduced?.51:1;
          const c=fx.ctx;
          let nest=0;
          for(const name of ['save','restore','arc','lineTo','moveTo','quadraticCurveTo','bezierCurveTo','ellipse','translate','scale','rotate','setTransform']){
            const fn=c[name].bind(c);
            c[name]=(...args)=>{
              if(!args.every(v=>typeof v==='boolean'||Number.isFinite(v)))throw Error(id+' '+name+' '+args);
              if(name==='save')nest++;
              if(name==='restore'&&--nest<0)throw Error('extra restore');
              return fn(...args);
            };
          }
          let g;
          g=new Sim(a,0,e=>{if(g)fx.event(e,g.t)}, {...Campaign.loadout(d),random:Relay.random(607)});
          if(!Concert.start(g,Concert.config(d))||!Forge.lab(g))throw Error('boot');
          g.forgeLab.showVow=true;
          const forms=[(id%3)*2+fork,((id+1)%3)*2+1-fork];
          if(!Forge.routine(g,id%3,forms,id%3,0))throw Error('demo');
          for(let i=0;i<318;i++){
            g.step(1/60);
            if(i%200===0){
              const e=fx.joint;
              if(!e||e.sites.length!==3||i===200&&(!e.reply||e.end!==4))throw Error('bad joint '+id);
              seen[0].add(e.form.front+'-'+e.form.a);
              seen[1].add(e.form.back+'-'+e.form.b);
              casts++;
            }
            if(![10,31,58,81,100].includes(i%200))continue;
            fx.draw(g,0,-1.12,11.6,.78,.62,1/60);
            if(nest!==0||!c.getTransform().isIdentity)throw Error('context leak '+id+' '+nest);
            frames++;
            if(i===100||i===281){
              const raw=c.getImageData(0,0,cellW,cellH).data;
              let count=0,hash=17;
              for(let q=3;q<raw.length;q+=4){
                if(raw[q]>38)count++;
                hash=Math.imul(hash,31)^raw[q];
              }
              minPixels=Math.min(minPixels,count);maxPixels=Math.max(maxPixels,count);
              if(!reduced&&!fork&&i===281){
                distinct.add(hash);
                const x=id%4*cellW,y=Math.floor(id/4)*cellH;
                out.fillStyle='#0f1930';out.fillRect(x,y,cellW-2,cellH-2);
                out.drawImage(fx.canvas,x,y);out.fillStyle='white';out.font='bold 15px Microsoft YaHei';
                out.fillText(id+'  '+Pledge.list[id].name,x+10,y+cellH-11);
              }
            }
          }
          if(!fx.vow||!fx.temper||!fx.ode||fx.ode.key!==id||g.band.forge.odes!==1||!g.band.forge.vows||!g.band.forge.temps)throw Error('missing effect '+id+' / '+fork);
          if(g.band.forge.casts!==2||g.band.forge.answers!==1)throw Error('wrong counts');
        }
      return {frames,casts,main:seen[0].size,echo:seen[1].size,distinct:distinct.size,minPixels,maxPixels,png:grid.toDataURL().split(',')[1]};
    });
    const {png,...stats}=data;
    fs.mkdirSync(path.resolve(root,'tests/inspect'),{recursive:true});
    fs.writeFileSync(path.resolve(root,'tests/inspect/sky-fx.png'),Buffer.from(png,'base64'));
    A.equal(data.frames,1120);A.equal(data.casts,224);A.equal(data.main,data.echo);
    A.equal(data.distinct,28);A(data.minPixels>110);A.deepEqual(p.errors,[]);
    console.log('PASS actual release canvas, full + reduced, both forks',stats);
  } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
