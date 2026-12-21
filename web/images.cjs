'use strict';
// Install web-specific art loading in the compiled script. The offline game
// has everything in memory; a website should not request eight full portraits
// before it knows which pilot was selected.
const fs = require('node:fs');
const assert = require('node:assert/strict');
function progressiveArt(previews) {
  const ready = new Set();
  const loading = new Map();
  const minis = Object.create(null);
  for (const [src, b64] of Object.entries(previews)) {
    const bytes = Uint8Array.from(atob(b64), c=>c.charCodeAt(0));
    minis[src] = URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
  }
  const small = src => ready.has(src) ? src : (minis[src] || src);
  function load(src, done, priority='auto') {
    if(!src || ready.has(src) || loading.has(src))return;
    const hi = new Image();
    loading.set(src,hi);
    hi.fetchPriority=priority;
    hi.decoding='async';
    hi.src=src;
    hi.decode().then(()=>{
      ready.add(src);
      loading.delete(src);
      done();
    },()=>loading.delete(src)); // Leave the preview intact on slow or lost connections.
  }
  function pilot(i){
    const src=ART[i];
    load(src,()=>{
      document.documentElement.style.setProperty('--pilotArt'+i,'url("'+src+'")');
      for(const el of document.images)if(el.getAttribute('src')===minis[src])el.src=src;
    },'high');
  }
  function atlas(kind,i,src){
    load(src,()=>document.documentElement.style.setProperty('--'+kind+i,'url("'+src+'")'));
  }
  function gear(){
    load(REGALIA,()=>document.documentElement.style.setProperty('--regalia','url("'+REGALIA+'")'));
  }
  return {small,pilot,atlas,gear};
}
module.exports=function adapt(code,refs,sha){
  const previews=JSON.parse(fs.readFileSync('web/previews.json','utf8'));
  const small = {};
  for(const [name,p] of Object.entries(previews)){
    const url = refs[name+'.webp'];
    assert(url && url.includes('.'+p.source.slice(0,16)+'.'), 'Source changed: '+name+'. Run node web/previews.cjs');
    const b=Buffer.from(p.content,'base64');
    assert.equal(b.toString('ascii',8,12),'WEBP');
    assert(b.length<48000 && sha(b)!==p.source);
    small[url]=p.content;
  }
  function replace(part,next,n=1){
    assert.equal(code.split(part).length-1,n,'Update web image hook: '+part);
    code=code.replaceAll(part,()=>next);
  }
  replace('function photo(i){','const webArt=('+progressiveArt.toString()+')('+JSON.stringify(small)+');\nfunction photo(i){');
  replace('img.src=ART[i];','img.src=webArt.small(ART[i]);');
  replace('src="\'+ART[i]+\'"','src="\'+webArt.small(ART[i])+\'"');
  replace('src="\'+ART[h]+\'"','src="\'+webArt.small(ART[h])+\'"',2);
  replace("db.hero=i;const h=heroes[i];","db.hero=i;const h=heroes[i];webArt.pilot(i);");
  replace('function refreshPilot(duet,donor){','function refreshPilot(duet,donor){\n  webArt.pilot(sim.hero);if(duet)webArt.pilot(donor);');
  for (const [a,prefix] of [['ART','pilotArt'],['MAPS','map']]){
    const id=a==='ART'?'h':'i';
    const start=a+'.forEach((src,'+id+')=>css(\''+prefix+'\'+'+id+',';
    replace(start+'\'url("\'+src+',start+'\'url("\'+webArt.small(src)+');
  }
  replace("css('regalia','url(\"'+REGALIA+", "css('regalia','url(\"'+webArt.small(REGALIA)+");
  replace("const duoGear=id=>'<i", "const duoGear=id=>(webArt.gear(),'<i");
  replace("Armory.sets[id%8].color+'\"></i>';", "Armory.sets[id%8].color+'\"></i>');");
  replace("css('path'+i,'url(\"'+src+", "css('path'+i,'url(\"'+webArt.small(src)+");
  replace("const h=R.paths[id].hero;","const h=R.paths[id].hero;webArt.atlas('path',h>>2,SKILLS[h>>2]);");
  replace("function worldMap(keep=false){","function worldMap(keep=false){\n  MAPS.forEach((url,i)=>webArt.atlas('map',i,url));");
  replace("setProperty('--spire'+i,'url(\"'+s+","setProperty('--spire'+i,'url(\"'+webArt.small(s)+");
  replace('function towerLobby(){',"function towerLobby(){\n  webArt.atlas('spire',0,SPIREART[0]);");
  replace('const skyTile=(i,atlas,cls=\'\')=>\'<i class="skyIcon',
          'const skyTile=(i,atlas,cls=\'\')=>{webArt.atlas("spire",atlas,SPIREART[atlas]);return \'<i class="skyIcon');
  replace("';\nconst odeIcon=i=>skyTile(","'};\nconst odeIcon=i=>skyTile(");
  return code;
};
