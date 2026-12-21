// Keep the same document and WebGL context through rotations. Some mobile
// browsers support orientation locking only in fullscreen. For a portrait-
// locked phone we map the stylesheet, native dialogs and stick to the same axes.
const playScreen=(()=>{
  const root=document.documentElement;
  const sheet=document.querySelector('link[rel=stylesheet]');
  let other=null,turned=false,editing=false;
  const phone=mobile&&Math.min(screen.width||innerWidth,screen.height||innerHeight,innerWidth,innerHeight)<700;
  let wide=phone;
  try{const value=localStorage.getItem('zd.landscape');if(value!==null)wide=value==='1'}catch{}
  function swapCss(){
    const swap={vw:'vh',vh:'vw',svw:'svh',svh:'svw',dvw:'dvh',dvh:'dvw',lvw:'lvh',lvh:'lvw'};
    const mirror={left:'top',top:'right',bottom:'left',right:'bottom'};
    const source=Array.from(sheet.sheet.cssRules,r=>r.cssText).join('\n');
    const alt=source.replace(/(\d)([dsl]?v[wh])\b/g,(_,v,u)=>v+swap[u])
      .replace(/safe-area-inset-(left|right|top|bottom)/g,(_,edge)=>'safe-area-inset-'+mirror[edge])
      .replace(/@media[^{]+/g,line=>line
        .replace(/(min|max)-aspect-ratio:\s*([\d.]+)\s*\/\s*([\d.]+)/g,(_,bound,x,y)=>(bound==='min'?'max':'min')+'-aspect-ratio: '+y+'/'+x)
        .replace(/(min|max)-(height|width)/g,(_,b,k)=>b+'-'+(k==='height'?'width':'height'))
        .replace(/portrait|landscape/g,x=>x==='portrait'?'landscape':'portrait'));
    const s=document.createElement('style');
    s.textContent=alt+'\nbody{inset:0 auto auto 0;width:100vh;width:100dvh;height:100vw;transform-origin:0 0;transform:translateX(100vw) rotate(90deg)}\n'+
      'dialog[open].detailDialog{position:fixed;inset:50% auto auto 50%;margin:0;translate:-50% -50%;rotate:90deg;transform-origin:center center}';
    document.head.append(s);return s.sheet;
  }
  function refresh(){
    const want=mobile&&wide&&!editing&&innerHeight>innerWidth;
    if(want!==turned){
      if(want&&!other)other=swapCss();
      if(other)other.disabled=!want;
      sheet.sheet.disabled=want;
      turned=want;root.classList.toggle('turned',turned);resetKeys();
      requestAnimationFrame(()=>{size();if(sim&&paused)render(0)});
    }
    root.classList.toggle('phone',mobile);
    for(const b of all('[data-screen]')){
      b.setAttribute('aria-pressed',String(wide));
      const next=wide?'自动':'横屏';
      b.title=wide?'跟随设备方向，支持竖屏':'开启横屏模式';
      b.setAttribute('aria-label',b.title);
      b.innerHTML=netIcon('rotate')+'<b>'+next+'</b>';
      b.onclick=toggle;
    }
  }
  async function lock(){
    if(mobile&&wide&&!editing)try{await screen.orientation?.lock?.('landscape')}catch{}
    refresh();
  }
  async function toggle(){
    wide=!wide;
    try{localStorage.setItem('zd.landscape',wide?'1':'0')}catch{}
    refresh();
    if(!wide){
      try{screen.orientation?.unlock?.()}catch{}
      if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
      toast('已跟随设备方向 · 竖起手机即可竖屏');
    }else{
      if(!document.fullscreenElement)try{await root.requestFullscreen?.({navigationUI:'hide'})}catch{}
      await lock();toast('横屏已开启 · 将手机向左转动');
    }
  }
  // The browser keyboard often resizes only the visual viewport, especially
  // when a phone is in landscape. Keep the active field inside that window.
  function adjustKeyboard(){
    const v=window.visualViewport,panel=el('cloudPanel');
    if(!panel||!mobile||!v)return;
    const keyboard=editing&&v.height<innerHeight-74&&v.scale<1.1;
    panel.classList.toggle('typingSmall',keyboard);
    if(keyboard){
      panel.style.setProperty('--readingTop',Math.round(v.offsetTop+4)+'px');
      panel.style.setProperty('--readingHeight',Math.max(88,Math.round(v.height-8))+'px');
      const f=document.activeElement;
      if(panel.contains(f)&&f.tagName==='INPUT'){
        const a=f.getBoundingClientRect(),b=panel.getBoundingClientRect();
        if(a.bottom>b.bottom-6||a.top<b.top+6)panel.scrollTop+=a.top-b.top-8;
      }
    }
  }
  function typing(flag){
    editing=flag;refresh();adjustKeyboard();
  }
  window.visualViewport?.addEventListener('resize',adjustKeyboard);
  window.visualViewport?.addEventListener('scroll',adjustKeyboard);
  document.addEventListener('focusin',()=>{if(editing)requestAnimationFrame(adjustKeyboard)});
  function point(e){
    return turned?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY};
  }
  window.addEventListener('resize',refresh);
  document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement)lock();else refresh()});
  return {refresh,point,typing,get turned(){return turned}};
})();
