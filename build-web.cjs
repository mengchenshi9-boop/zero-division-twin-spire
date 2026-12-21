'use strict';
// Re-use the offline compiler. Add online features without altering the offline edition.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {Script} = require('node:vm');
const assert = require('node:assert/strict');
process.chdir(__dirname);
const sha = data => createHash('sha256').update(data).digest('hex');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'zero-division-'));
const offline = path.join(temp, 'game.html');
let page;
try {
  execFileSync(process.execPath, ['build.cjs', offline], {stdio:'pipe'});
  page = fs.readFileSync(offline, 'utf8');
} finally {
  if (fs.existsSync(offline)) fs.unlinkSync(offline);
  fs.rmdirSync(temp);
}
const files = new Map();
function asset(name, body) {
  const ext = path.extname(name), slug = path.basename(name, ext);
  assert.match(slug, /^[a-z0-9-]+$/);
  const key = 'static/' + slug + '.' + sha(body).slice(0,16) + ext;
  files.set(key, body);
  return '/' + key;
}

const pictures = new Map();
for (const name of fs.readdirSync('assets').filter(n=>n.endsWith('.webp'))) {
  const body = fs.readFileSync(path.join('assets',name));
  assert.equal(body.toString('ascii',8,12), 'WEBP');
  pictures.set(sha(body), {name,body});
}
const refs = {};
const cssTag = page.match(/<style>([\s\S]*?)<\/style>/);
const jsTag = page.match(/<script>([\s\S]*?)<\/script>/);
assert(cssTag && jsTag, 'Expected the game stylesheet and script');
const online=require('./web/online.cjs');
const css = asset('game.css', online.styles(cssTag[1]));
const external = jsTag[1].replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g, (_, base64)=>{
  const p = pictures.get(sha(Buffer.from(base64, 'base64')));
  assert(p, 'Embedded image not found in game assets');
  return refs[p.name] = asset(p.name, p.body);
});
assert.equal(Object.keys(refs).length,21);
assert(!external.includes('data:image/webp'));
const code = online.script(require('./web/images.cjs')(external,refs,sha));
new Script(code, {filename:'game.js'});
const bundle = asset('game.js',code);
const icon = asset('icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#14223c"/><g transform="translate(6 9)" fill="#fafcff"><path d="M4 32 18 8h61L27 61h28l-7 12H1l53-54H23l-7 13Z"/><path fill="#39b7ff" d="m31 53 20-33h-9l-25 33zM84 13 71 40l-8-2-3-8zM49 79l10-30-22 2 24-10 4-14 4 13 17 2-18 5z"/></g></svg>');
const three = asset('three-license.txt', fs.readFileSync('vendor/THREE-LICENSE.txt'));
const description = '零域战姬 8.0 双星天塔。八位战姬，28 对搭档，交替合击登上三十层浮空遗迹，挑战天外王座。手机横屏与电脑云存档互通，挑战全服天塔榜，观战或试用上榜配装。';
const tags = [
  '<meta name="description" content="'+description+'">',
  '<meta property="og:title" content="零域战姬 · 双星天塔">',
  '<meta property="og:description" content="'+description+'">',
  '<meta property="og:type" content="website">',
  '<meta property="og:locale" content="zh_CN">',
  '<meta property="og:image" content="'+refs['spire.webp']+'">',
  '<link rel="icon" type="image/svg+xml" href="'+icon+'">',
  '<link rel="license" href="'+three+'" title="Three.js">',
  '<link rel="preload" as="script" href="'+bundle+'">',
  '<link rel="stylesheet" href="'+css+'">'
];
const html = page.replace(cssTag[0],()=>tags.join('\n'))
  .replace(jsTag[0],()=>'<script src="'+bundle+'"></script>');
assert(!html.includes('data:image/webp'));
assert(!html.includes('/* CODE */'));
files.set('index.html',html);

// A previous build may contain only our own named artifacts. Refuse to
// publish any unrelated files that may have been placed in dist by mistake.
for (const dir of ['dist','dist/static']) {
  if (fs.existsSync(dir)) {
    const st=fs.lstatSync(dir);
    assert(st.isDirectory() && !st.isSymbolicLink(), 'Expected a local directory: '+dir);
  } else fs.mkdirSync(dir);
}
for (const entry of fs.readdirSync('dist', {recursive:true,withFileTypes:true})) {
  const key=path.relative('dist',path.join(entry.parentPath, entry.name)).split(path.sep).join('/');
  if(key==='static' && entry.isDirectory())continue;
  assert(entry.isFile() && (key==='index.html' || /^static\/[a-z0-9-]+\.[\da-f]{16}\.(js|css|webp|svg|txt)$/.test(key)), 'Unexpected output file: '+key);
  if(!files.has(key))fs.unlinkSync(path.join('dist', key));
}
for (const [name,data] of files) fs.writeFileSync(path.join('dist',name),data);
console.log('Standalone SHA256',sha(page));
console.log('Web index SHA256',sha(html));
console.log(files.size+' files, '+Buffer.byteLength(html)+' bytes of HTML, '+Object.keys(refs).length+' WebP files.');
