'use strict';
const fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
const read = name=>fs.readFileSync(name,'utf8');
const art = ['deepseek','gpt','gemini','claude','grok','qwen','kimi','doubao'].map(name=>'data:image/webp;base64,'+fs.readFileSync('assets/'+name+'.webp').toString('base64'));
const maps=['map-a','map-b'].map(name=>'data:image/webp;base64,'+fs.readFileSync('assets/'+name+'.webp').toString('base64'));
const skills=['path-a','path-b'].map(name=>'data:image/webp;base64,'+fs.readFileSync('assets/'+name+'.webp').toString('base64'));
const bonds=['bond-a','bond-b'].map(name=>'data:image/webp;base64,'+fs.readFileSync('assets/'+name+'.webp').toString('base64'));
const spire=['spire','ode-a','ode-b','treasure'].map(n=>'data:image/webp;base64,'+fs.readFileSync('assets/'+n+'.webp').toString('base64'));
const forge='data:image/webp;base64,'+fs.readFileSync('assets/forge.webp').toString('base64');
const equipment=['gear-a','gear-b'].map(name=>'data:image/webp;base64,'+fs.readFileSync('assets/'+name+'.webp').toString('base64'));
const js = ['vendor/three.min.js',...['icons','audio','hero','resonance','relay','armory','pledge','sky','forge','bonds','concert','campaign','missions','journey','spire','regions','skydeck','arena','finale','arts','corona','coach','sim','fieldfx','resfx','skyfx','bondfx','fx','game'].map(name=>'src/'+name+'.js')].map(n=>read(n)).join('\n;\n');
const game=js.replace('/* HANGAR */',()=>read('src/hangar.js')+'\n'+read('src/route-ui.js')+'\n'+read('src/report.js')+'\n'+read('src/res-ui.js')+'\n'+read('src/relay-ui.js')+'\n'+read('src/practice.js')+'\n'+read('src/concert-ui.js')+'\n'+read('src/forge-ui.js')+'\n'+read('src/sky-ui.js')+'\n'+read('src/spire-ui.js'));
const file=read('src/index.html').replace('/* CSS */',()=>['style','panel','mobile','roster','expedition','report','paths','relay','practice','concert','forge','sky','spire'].map(n=>read('src/'+n+'.css')).join('\n')).replace('/* CODE */',()=>('const SPIREART='+JSON.stringify(spire)+',ART='+JSON.stringify(art)+',MAPS='+JSON.stringify(maps)+',BONDS='+JSON.stringify(bonds)+',REGALIA='+JSON.stringify(forge)+',EQUIPMENT='+JSON.stringify(equipment)+',SKILLS='+JSON.stringify(skills)+';\n'+game).replace(/<\/script/gi,'<\\/script'));
const out=path.resolve(process.argv[2]||'../零域战姬-双星天塔.html');
fs.writeFileSync(out,file);
console.log(out, (Buffer.byteLength(file)/1048576).toFixed(2)+' MiB');

