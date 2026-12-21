// Original score in F# minor. Short synthesized one-shots are reused by the
// transport and the battle effects. They never consume the game's RNG.
class Sound {
  constructor(){
    this.ctx=null; this.enabled=true; this.scene='menu';
    this.clock=0; this.step=0; this.next=0; this.last={}; this.gem=0;
    this.samples=Object.create(null);
    this.beat=60/144;
    this.stage=0;this.transpose=0;
    this.musicVoices=[]; this.fxVoices=[];
    this.chords=[
      [38,54,57,61,64], [40,56,59,61,64], [37,52,56,59,64], [42,52,57,61,68],
      [35,54,57,61,62], [37,53,56,59,61], [33,52,56,61,64], [40,54,57,59,64]
    ];
    // Each eight-bar phrase has its own harmony, response melody and cadence.
    this.sequence=[
      [0,1,2,3,0,7,3,3],
      [4,1,6,3,0,4,7,5],
      [3,0,6,1,3,0,4,5]
    ];
    // [step, MIDI pitch, length in sixteenths]
    this.lines=[
      [
        [[0,73,4],[6,76,2],[8,78,4],[14,76,2]],
        [[0,71,3],[4,73,2],[7,76,5],[14,68,2]],
        [[0,73,5],[6,71,2],[8,68,3],[12,64,3]],
        [[2,66,3],[6,69,3],[10,73,4]],
        [[0,69,4],[6,73,1],[8,76,3],[12,73,2]],
        [[0,71,5],[6,69,2],[8,68,4],[14,64,2]],
        [[0,66,7],[10,68,2],[12,69,3]],
        [[0,73,8],[12,71,1],[14,73,1]]
      ],[
        [[2,66,3],[6,69,2],[10,73,4],[14,74,2]],
        [[0,76,5],[8,73,2],[11,71,4]],
        [[0,69,4],[6,73,2],[8,76,3],[12,80,3]],
        [[0,78,6],[7,76,1],[8,73,4],[14,69,2]],
        [[0,74,3],[4,73,2],[6,69,3],[12,66,2]],
        [[2,71,5],[8,74,3],[12,78,2]],
        [[0,76,6],[8,71,3],[12,69,2]],
        [[0,68,8],[10,65,4]]
      ],[
        [[0,66,2],[3,73,2],[6,78,4],[12,76,3]],
        [[0,73,3],[4,69,3],[8,73,2],[11,76,4]],
        [[0,80,5],[6,78,2],[8,76,2],[12,73,3]],
        [[0,71,4],[6,68,3],[12,64,3]],
        [[0,66,3],[4,69,2],[7,73,4],[12,78,3]],
        [[2,76,3],[6,74,2],[8,73,3],[12,69,3]],
        [[0,71,3],[4,74,3],[8,78,5],[14,76,2]],
        [[0,73,6],[8,68,4],[12,65,3]]
      ]
    ];
  }
  unlock(){
    if(!this.enabled)return;
    if(!this.ctx){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try{
        const c=this.ctx=new Context({latencyHint:'interactive'});
        const gain=(dest,volume)=>{
          const g=c.createGain();g.gain.value=volume;g.connect(dest);return g;
        };
        const limiter=c.createDynamicsCompressor();
        limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=4.5;
        limiter.attack.value=.003;limiter.release.value=.158;
        limiter.connect(gain(c.destination,.68));
        this.main=gain(limiter,.85);
        this.music=gain(this.main,this.scene==='play'?1:0);
        this.fx=gain(this.main,1);
        const stereo=(out,pan)=>{
          if(!c.createStereoPanner)return out;
          const n=c.createStereoPanner();n.pan.value=pan;n.connect(out);return n;
        };
        const space=(out,amount)=>{
          const dry=gain(out,1);
          // Two filtered taps, timed to a dotted eighth and a quarter.
          for(const s of [-1,1]){
            const d=c.createDelay(1),filter=c.createBiquadFilter();
            d.delayTime.value=this.beat*(s<0?.75:1);
            filter.type='lowpass';filter.frequency.value=3100;filter.Q.value=.32;
            dry.connect(d);d.connect(filter);filter.connect(gain(stereo(out,s*.64),amount*(s<0?1:.82)));
            filter.connect(gain(d,.18));
          }
          return dry;
        };
        this.buses={drum:this.music,bass:this.music,left:stereo(this.music,-.54),
          right:stereo(this.music,.54),lead:space(this.music,.17),
          fx:this.fx,bell:space(this.fx,.12)};
        this.seed=18391;
      }catch(_){this.ctx=null;return;}
    }
    const c=this.ctx;
    if(c.state==='suspended'||c.state==='interrupted'){
      const started=c.resume();if(started&&started.catch)started.catch(()=>{});
    }
  }
  fade(node,value,tau){
    if(!node)return;
    const a=node.gain, now=this.ctx.currentTime;
    a.cancelScheduledValues(now);a.setTargetAtTime(value,now,tau);
  }
  enable(on){
    this.enabled=!!on;
    this.fade(this.main,on?.85:0,.012);
    if(!on)this.next=0;
  }
  mode(name){
    if(this.scene===name)return;
    const prev=this.scene;this.scene=name;
    if(name==='play'){
      if(prev!=='level'&&prev!=='pause'){
        this.step=this.clock=this.gem=0;this.last={};
      }
      this.next=0;this.fade(this.music,1,.048);
    }else{
      this.fade(this.music,0,name==='level'?.073:.044);
      if(name==='win'||name==='lose')this.sfx(name);
    }
  }
  // Sample generation is lazy. Frequencies are low enough for 24 kHz PCM.
  sample(id){
    if(this.samples[id])return this.samples[id];
    const durations={
      kick:.31,clap:.235,hat:.104,open:.292,splash:1.12,
      low:.46,pad:2.56,lead:1.28,arp:.79,
      chime:1.13,tick:.108,rail:.37,steel:.265,thunder:.22,
      slash:.34,impact:.36,crack:.154,frost:.77,wind:.49,warp:.85,
      blast:1.12,riser:1.46
    };
    const sr=24000,duration=durations[id];
    const b=this.ctx.createBuffer(1,Math.ceil(sr*duration),sr),a=b.getChannelData(0);
    const {sin,cos,exp,tanh,min,max,PI}=Math, tau=2*PI;
    let nSeed=14237, lp=0, hp=0, noise=0;
    for(let i=0;i<a.length;i++){
      const t=i/sr,u=t/duration,k=t*tau;
      nSeed=(Math.imul(1664525,nSeed)+1013904223)>>>0;
      const noise0=nSeed/2147483648-1;
      lp+=.071*(noise0-lp);hp+=.68*(noise0-hp);noise=noise0-hp;
      let v=0;
      switch(id){
        case 'kick':{
          const p=45*k+21*(1-exp(-55*t))+2.2*(1-exp(-750*t));
          v=tanh(1.92*sin(p)*exp(-10*t))+.22*noise0*exp(-170*t);break;
        }
        case 'clap':{
          const body=sin(176*k+3.2*(1-exp(-90*t)))*exp(-24*t);
          const snap=(hp-2*lp)*exp(-max(0,t-.033)*19)*(1-.6*exp(-45*t)*cos(k*84));
          v=.39*body+.74*snap;break;
        }
        case 'hat': case 'open':
          v=(noise*1.82+.12*(sin(6307*k)+sin(8163*k)))*exp(-(id==='hat'?48:15)*t);break;
        case 'splash':v=(noise*1.4+.24*(hp-lp))*exp(-4.5*t);break;
        case 'low':{
          const p=k*55;
          v=tanh(1.33*(sin(p)+.43*sin(2*p)+(.36*sin(3*p)+.25*sin(4*p)+.16*sin(6*p))*exp(-17*t)))*exp(-3.85*t);break;
        }
        case 'pad':{
          const p=k*220+.054*sin(4*k);
          v=(.41*sin(p)+.34*sin(p*1.004)+.17*sin(p*1.996)+.07*sin(3.011*p)+.03*sin(4.004*p))
            *min(1,t*11)*exp(-.51*t);break;
        }
        case 'lead':{
          const p=k*440+.139*sin(k*5.4)*min(1,t*4)-.69*(1-exp(-126*t));
          v=(.49*sin(p)+.24*sin(1.004*p)+.16*sin(2.001*p)+.098*sin(3*p)+.061*sin(4*p)*exp(-11*t))
            *(1-exp(-175*t))*exp(-1.38*t);break;
        }
        case 'arp':{
          const p=k*440;
          v=(.68*sin(p)+.19*sin(2*p)+.13*sin(3.003*p)*exp(-10*t))*exp(-8.4*t);break;
        }
        case 'chime':{
          const p=659.255*k;
          v=(.68*sin(p)+.16*sin(2.004*p)+.12*sin(3.027*p)*exp(-6*t)+.094*sin(p*.5))*exp(-5.7*t);break;
        }
        case 'tick':v=(sin(968*k+1.66*(1-exp(-280*t)))+.35*noise)*exp(-51*t);break;
        case 'rail':{
          const p=126*k+93*(1-exp(-65*t));
          v=(.31*sin(p)+.18*sin(1.97*p)+.32*(hp-lp))*exp(-12*t)+.53*sin(73*k+15*(1-exp(-71*t)))*exp(-8*t);break;
        }
        case 'steel':v=(.36*sin(934*k)+.28*sin(1523*k)+.12*sin(2114*k)+.67*(hp-lp))*exp(-21*t);break;
        case 'thunder':v=(tanh(3.9*(hp-lp))*.52+.32*sin(123*k+2.4*sin(42*k)))*exp(-15*t)*(.75+.25*cos(31*k));break;
        case 'slash':{
          const w=exp(-Math.abs(t-.057)*24);
          v=(1.6*lp+.36*noise+.19*sin(k*(331-690*t)))*w+.28*sin(k*93+4.1)*exp(-14*t);break;
        }
        case 'impact':v=(tanh(4*lp)+.49*sin(k*74+17*(1-exp(-49*t))))*exp(-13*t);break;
        case 'crack':v=(hp-.54*lp+sin(k*337+9*(1-exp(-171*t))))*exp(-38*t);break;
        case 'frost':{
          const p=782*k+1.72*sin(k*.7);
          v=(sin(p)+.46*sin(p*1.47)+.38*sin(p*1.512)+.34*noise)*.43*exp(-5.4*t);break;
        }
        case 'wind':v=(2.2*lp+.28*(hp-lp)+.16*sin((171+179*t)*k))*sin(u*PI)*exp(-3.8*t);break;
        case 'warp':v=(sin(67*k+66*(1-exp(-13*t)))+.54*tanh(3.8*lp))*.59*exp(-4.2*t);break;
        case 'blast':v=(tanh(4.4*lp)+.62*sin(k*45+21*(1-exp(-45*t)))+.21*hp)*.72*exp(-3.77*t);break;
        case 'riser':v=(.36*sin((74+96*t)*k)+.18*sin((147+193*t)*k)+.8*(lp+.28*noise))*sin(u*PI);break;
      }
      a[i]=v*min(1,i/35,(a.length-1-i)/340);
    }
    return this.samples[id]=b;
  }
  play(id,bus,at,amp,rate=1,length=0){
    const c=this.ctx, music=bus!=='fx'&&bus!=='bell';
    if(!c||!this.enabled||amp<=0)return;
    const live=music?this.musicVoices:this.fxVoices;
    const now=c.currentTime;
    for(let i=live.length-1;i>=0;i--)if(live[i]<=now)live.splice(i,1);
    if(live.length>=(music?38:bus==='bell'?27:19))return;
    const buffer=this.sample(id),n=c.createBufferSource(),v=c.createGain();
    const duration=Math.min(length||Infinity,buffer.duration/rate);
    n.buffer=buffer;n.playbackRate.value=rate;
    v.gain.setValueAtTime(amp,at);
    if(length&&length<buffer.duration/rate){
      const tail=Math.min(length*.29,id==='pad'?.22:id==='low'?.034:.09);
      v.gain.setValueAtTime(amp,at+duration-tail);v.gain.linearRampToValueAtTime(0,at+duration);
    }
    n.connect(v);v.connect(this.buses[bus]);
    n.start(at);n.stop(at+duration);live.push(at+duration);
  }
  note(id,bus,t,midi,amp,length){
    const root=id==='low'?33:id==='pad'?57:id==='chime'?76:69;
    this.play(id,bus,t,amp,2**((midi-root+(bus==='bell'?0:this.transpose))/12),length);
  }
  update(t,zone=0,progress=t){
    this.stage=zone;
    this.transpose=[0,3,-2,5,1,-4,-3,2][zone];
    this.beat=60/[144,147,159,134,141,129,154,150][zone];
    if(t<this.clock-.75){this.next=0;this.step=0;}
    this.clock=t;
    const c=this.ctx;
    if(!this.enabled||!c||this.scene!=='play'||c.state!=='running')return;
    const now=c.currentTime;
    if(!this.next||this.next<=now-.08)this.next=now+.018;
    while(this.next<now+.262){
      this.score(this.step++,this.next,progress);
      this.next+=this.beat/4;
    }
  }
  score(step,at,time){
    const bar=step>>4,i=step&15,b=bar&7,phrase=bar>>3;
    const boss=time>=300, intro=bar<4&&!boss, bridge=!boss&&phrase%6===4;
    const rise=bar>=8||time>=15, full=time>=120, rush=boss||time>=239;
    const theme=boss?2:[0,0,1,0,1,2,0,1,2,1,1,0][(phrase+this.stage*2)%12];
    const chord=this.chords[this.sequence[theme][b]],base=chord[0];
    const unit=this.beat*.25,fill=b===7&&i>=12;
    if(this.stage>0&&!boss){
      const part=this.stage;
      if(part===1&&[2,8,11,14].includes(i))this.note('chime','left',at,chord[1+i%4]+12,.056,.47);
      if(part===2&&[1,5,11,14].includes(i))this.note('low','bass',at,base+12,.102,.09);
      if(part===3&&i%8===0)this.note('chime','right',at,chord[4]+12,.081,.91);
      if(part===4&&[3,7,8,11,13].includes(i))this.play('steel','right',at,.028,.62+i*.018,.074);
      if(part===5&&i%4===2)this.note('pad','left',at,chord[2]+7,.043,8*unit);
      if(part===6&&[2,6,11,15].includes(i))this.play('impact','drum',at,.095,.76,.14);
      if(part===7&&[0,6,9].includes(i))this.note('lead','right',at,chord[i?2:4]-12,.061,.52);
    }
    if(i===0){
      if(b===0&&rise)this.play('splash','left',at,.092);
      if(b===7&&!bridge)this.play('riser','right',at+.08,.046,1);
      for(let j=1;j<5;j++)
        this.note('pad',j%2?'left':'right',at+j*.008,chord[j],intro?.066:.045,16.8*unit);
    }
    if(!bridge||b>=4){
      const beat=full||boss?i%4===0:i===0||i===8||(!intro&&i===6);
      if(beat||(rush&&b%2===1&&i===14&&!fill))this.play('kick','drum',at,.291);
      if(!intro&&(i===4||i===12))this.play('clap','drum',at+.004,.177);
      if(fill&&rise&&i>=14)this.play('clap','drum',at,.071+.025*(i-14),1.05+(i-14)*.11);
      if(i%4===2)this.play(full&&!fill?'open':'hat','right',at,.077,b%2?.981:1.021);
      if(full&&(i%4===0||rush&&i%8===7))this.play('hat','left',at,.046,1.18);
    }else if(i===0||i===8)this.play('kick','drum',at,.164,.91);
    if(intro||bridge){
      if(i===0||i===8)this.note('low','bass',at+.014,base,.16,6*unit);
    }else{
      const steps=full?[0,2,3,6,8,10,11,14]:[0,3,6,8,10,14];
      if(steps.includes(i)){
        const octave=i===3||(i===11&&b%2===1);
        const pitch=base+(octave?12:i===14&&fill?7:0);
        this.note('low','bass',at+.012,pitch,octave?.121:i%4===0?.155:.202,
          unit*(octave?1.4:i%4===2&&full?.89:1.82));
      }
    }
    // High notes trade places with the lower melody across alternate phrases.
    if(i%2===0&&(!intro||i%4===2)&&(!bridge||i%4===0)){
      const pattern=phrase%2?[1,3,4,2,3,2,1,3]:[3,2,1,2,3,4,3,2];
      const pitch=chord[pattern[i/2]]+12+(rush&&i===14?12:0);
      this.note('arp',i%4===0?'right':'left',at+.006,pitch,intro?.081:bridge?.074:rise?.042:.067,unit*3.9);
    }
    if(rise&&(phrase%3!==0||b<4||boss)&&(!bridge||b>3)){
      for(const [slot,note,len] of this.lines[theme][b]){
        if(slot!==i)continue;
        const pitch=note-(bridge||phrase%5===2?12:0);
        this.note('lead','lead',at+.014,pitch,.106,unit*len);
        if(full&&b%2===1&&len>=4)
          this.note('arp','left',at+.023,pitch-12,.068,unit*len);
        if(boss&&len>=3)
          this.note('arp','right',at+.024,pitch+12,.039,unit*len);
      }
    }
  }
  gate(key,gap){
    const now=this.ctx.currentTime;
    if(now<(this.last[key]??-1)+gap)return false;
    this.last[key]=now;return true;
  }
  melody(notes,at,spacing,gain=.165,instrument='chime'){
    notes.forEach((pitch,i)=>this.note(instrument,'bell',at+i*spacing,pitch,gain*(1-.034*i)));
  }
  sfx(id){
    if(!this.enabled||!this.ctx||!this.gate('ui'+id,.042))return;
    const at=this.ctx.currentTime+.007;
    switch(id){
      case 'click':this.play('tick','fx',at,.113,1.14);break;
      case 'select':
        this.play('wind','fx',at,.124,1.92);
        this.melody([78,81],at,.052,.098);break;
      case 'start':
        this.play('warp','fx',at,.245,1.1);
        this.melody([54,61,66,69,73],at,.053,.107,'arp');break;
      case 'buy':this.melody([73,78,85],at,.063,.135);break;
      case 'ready':this.melody([78,73,85],at,.098,.107);break;
      case 'card':
        this.play('wind','fx',at,.121,1.66);
        this.melody([69,76,81],at,.043,.134,'arp');break;
      case 'win':
        this.play('splash','bell',at,.127,.942);
        this.melody([57,61,64,69,73,76,81],at,.116,.182,'arp');
        this.melody([69,73,76,81],at+.449,.223,.113,'lead');
        for(const pitch of [45,52,57,61])this.note('pad','bell',at+.625,pitch,.097,2);
        break;
      case 'lose':
        this.play('warp','fx',at,.199,.718);
        this.melody([69,68,61,66],at,.241,.128,'lead');
        for(const pitch of [42,49,57])this.note('pad','bell',at+.512,pitch,.082,1.9);
        break;
    }
  }
  event(e){
    if(!this.enabled||!this.ctx||this.scene==='menu')return;
    const at=this.ctx.currentTime+.005;
    const rand=()=>{
      this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;
    };
    const effect=(sound,amp,rate=1,delay=0)=>this.play(sound,'fx',at+delay,amp,rate);
    switch(e.type){
      case 'lockon':effect('steel',.13,.73);break;
      case 'finisher':if(this.gate('finisher',1)){effect('wind',.114,1.34);effect('impact',.15,.83,.137);this.melody([81,88,93],at,.059,.113,'arp')}break;
      case 'joint':{
        const notes=[69,71,73,76,78,81,83,85];
        effect('warp',.186,1.06);effect('impact',.181,.79,.158);
        effect(['rail','steel','frost','slash','thunder','wind','frost','splash'][e.partner],.126,1.23,.32);
        const song=e.form?[notes[e.hero]-12,notes[e.partner],81+[0,4,7][e.form.front%3],88+[0,2,5][e.form.back%3],93,97]:[notes[e.hero]-12,notes[e.partner],81,88,93,97];
        this.melody(song,at,.063,.13,'arp');break;
      }
      case 'wardBreak':effect('frost',.135,.64);effect('steel',.13,1.45,.09);this.melody([74,86,93],at,.071,.094,'arp');break;
      case 'answerHit':
        if(e.end===4){
          const [a,b]=Pledge.list[e.key].pair,base=69+[0,2,4,7,9,12,14,16][a];
          effect(a%2?'frost':'steel',.13,1+a*.033);
          effect(b%2?'blast':'frost',.104,.88+b*.05,.32);
          this.melody([base,base+7,base+[0,2,4,5,7,9,11,12][b],base+12,base+19],at,.087+b*.006,.092,'arp');break;
        }
        if(e.end===1){for(let i=0;i<3;i++)effect('steel',.131,1.31+i*.16,.21*i);this.melody([78,85,90],at,.205,.109,'arp');break}
        if(e.end===2){effect('frost',.136,.7);effect('frost',.121,1.26,.42);this.melody([83,88,95],at,.105,.101,'arp');break}
        if(e.end===3){effect('blast',.129,1.11);this.melody([78,81,88,93,95,100],at+.082,.061,.092,'arp');break}
        effect('steel',.143,1.09);effect('impact',.148,.74,.11);this.melody([81,88,93,97,100],at,.043,.11,'arp');break;
      case 'coda':effect('steel',.11,1.46,.073);this.melody([86,90,93],at+.13,.045,.089,'arp');break;
      case 'crescendo':effect('impact',.107,1.36,.17);this.melody([85,88,90,93,100],at+.19,.058,.11,'arp');break;
      case 'windup':effect('warp',.17,.67);break;
      case 'volley':effect('wind',.173,1.03);break;
      case 'parry':effect('steel',.18,.82);effect('impact',.22,1.1,.14);break;
      case 'tagReady':this.melody([81,93],at,.054,.159,'arp');break;
      case 'tag':effect('warp',.177,1.42);this.melody(e.perfect||e.big?[69,76,83,88,93]:[72,79,84],at,.052,.118,'arp');break;
      case 'duet':
        effect('splash',.147,1.19,.08);this.melody([81,85,88,90,97],at+.247,.071,.104,'arp');break;
      case 'transform':
        effect('warp',.17,1.36);this.melody([69,76,81,88],at,.068,.137,'arp');break;
      case 'signature':
        if(this.gate('path',.57))effect(['rail','steel','frost','slash','thunder','wind','frost','splash'][Math.floor((e.index||0)/3)],.086,1.19);break;
      case 'link':
        if(this.gate('link',.61))this.melody([66,73,78+(e.level||1)],at,.041,.06,'arp');break;
      case 'legacy':
        if(this.gate('legacy',.72))this.melody([85,78,81],at,.088,.079,'lead');break;
      case 'court':
        effect('steel',.163,.814);this.melody([54,61,66,73],at,.072,.14,'arp');break;
      case 'native':effect('wind',.143,1.4);this.melody([61,69,68],at,.061,.092,'arp');break;
      case 'mission':effect('splash',.097,1.05);this.melody([73,76,81],at,.096,.111);break;
      case 'rail':
        if(!this.gate('rail',.127))break;
        effect('rail',e.big?.243:.186,.94+.13*rand());
        if(e.big)effect('impact',.146,.854);break;
      case 'slash':
        if(!this.gate('slash',.14))break;
        effect('slash',.304,.872+rand()*.173);effect('steel',.078,1.18,.034);
        if(e.big)effect('impact',.145,.961,.036);
        break;
      case 'chain':
        if(this.gate('chain',.2))effect('thunder',.161,1.04+.2*rand());break;
      case 'shot':
        if(!e.hop&&this.gate('twin',.16)){
          effect('crack',.161,.73);effect('impact',.125,1.36);effect('crack',.147,1.18,.076);
        }break;
      case 'note':
        if(this.gate('note',.225))this.melody([73,81,85],at,.036,.051,'arp');break;
      case 'arrow':
        if(this.gate('arrow',.31)){effect('wind',.19,1.64);effect('steel',.098,1.39,.052);this.melody([81,88],at+.049,.061,.074);}
        break;
      case 'attack':
        if(e.id==='blade'&&this.gate('blade',.35))effect('steel',.096,.84+.16*rand());
        if(e.id==='star'&&this.gate('cast',.36))this.melody([78,85],at,.052,.081,'arp');
        if(e.id==='fan'&&this.gate('fan',.39)){effect('wind',.171,1.13);this.melody([73,76,81],at,.061,.076,'arp');}
        break;
      case 'burst':
        if(!this.gate('burst'+e.id,e.id==='missile'?.132:.216))break;
        switch(e.id){
          case 'star':effect('frost',.152,.677+.19*rand());effect('impact',.16,.87);break;
          case 'missile':effect('impact',.144,.91+.24*rand());break;
          case 'danger':effect('blast',.147,1.18);break;
          case 'nova':effect('frost',.149,1.14);effect('wind',.188,.865);break;
          case 'bomb':effect('blast',.266,.81);effect('splash',.103,.723);break;
          case 'blade':effect('steel',.109,1.15);break;
          case 'moon':effect('frost',.095,1.49);break;
          case 'bao':if(e.r>4){effect('impact',.155,.83);this.melody([61,69,73],at,.07,.105,'arp');}break;
          case 'fan':effect('wind',.145,1.65);break;
          case 'twin':effect('impact',.13,.89);break;
        }
        break;
      case 'hit':
        if(e.crit&&this.gate('crit',.117))effect('crack',.08,1.3+.24*rand());break;
      case 'kill':
        if(e.elite){effect('blast',.214,.84);this.melody([69,73,78],at+.071,.09,.094);}
        else if(this.gate('kill',.089))effect('crack',.078,.657+.281*rand());
        break;
      case 'hurt':
        if(this.gate('hurt',.286)){effect('impact',.294,.728);effect('thunder',.168,.638);}
        break;
      case 'dash':
        effect('wind',.293,1.87);effect('slash',.13,1.47);break;
      case 'ult':
        effect('warp',.233,.86);effect('blast',.244,.816,.119);
        this.melody([54,61,66,69,73,78,81],at,.049,.149,'arp');
        effect(['rail','steel','frost','slash','thunder','wind','frost','splash'][e.hero]||'frost',.226,.647,.25);break;
      case 'pickup':
        if(e.id==='heal'||e.id==='magnet')this.melody(e.id==='heal'?[73,76,81]:[78,81,85],at,.087,.111);
        else if(e.id!=='bomb'&&this.gate('gem',.133)){
          const notes=[78,81,85,88,85,81];
          this.note('chime','fx',at,notes[this.gem++%6],e.id==='gem'?.088:.057,.169);
        }
        break;
      case 'level':this.melody([66,73,78,81,85],at,.067,.141);break;
      case 'evolve':
        effect('frost',.164,.912);this.melody([61,66,69,73,78,81,85],at,.068,.149);break;
      case 'wave':
        if(e.wave===1)break;
        if(e.wave<6){effect('wind',.154,.91);this.melody([54,66],at,.111,.097,'arp');break;}
        effect('blast',.236,.698);
        this.melody([54,53,54,53],at,.191,.113,'lead');break;
      case 'elite':effect('warp',.196,.848);this.melody([61,54],at,.181,.117,'lead');break;
    }
  }
}
