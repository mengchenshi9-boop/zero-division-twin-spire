'use strict';
// Loopback only. This instance always runs a disposable PostgreSQL database.
const {PGlite}=require('@electric-sql/pglite');
const {handler}=require('../server/http.cjs');
const {store}=require('../server/db.cjs');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain'};
async function local(port=0){
  const db=new PGlite();
  const sql=store(async(q,p)=>(await db.query(q,p)).rows);
  await sql('SELECT 1');
  const server=http.createServer(),blocked=new Set();
  const api=handler(sql,{local:true,onError:e=>console.error(e.code,e.message,e.stack?.split('\n')[1])});
  server.on('request',(req,res)=>{
    if(!/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host))return res.writeHead(403).end();
    const url=new URL(req.url,'http://127.0.0.1'),f=url.pathname==='/'?'/index.html':url.pathname;
    if(f==='/api/cloud'&&blocked.has(url.searchParams.get('op')))return res.writeHead(503,{'Content-Type':'application/json'}).end(JSON.stringify({error:'offline'}));
    if(f==='/api/cloud')return api(req,res);
    if(f!=='/index.html'&&!/^\/static\/[a-z0-9.-]+$/.test(f)||!fs.existsSync(root+f))return res.writeHead(404).end();
    const csp=require('../vercel.json').headers[0].headers.find(h=>h.key==='Content-Security-Policy');
    if(csp)res.setHeader(csp.key,csp.value);
    res.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain','Cache-Control':f.endsWith('.html')?'no-store':'public, max-age=31536000, immutable'});
    fs.createReadStream(root+f).pipe(res);
  });
  await new Promise((ok,fail)=>server.on('error',fail).listen(port,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port;
  return {url,sql,db,blocked,async close(){server.closeAllConnections();await new Promise(ok=>server.close(ok));await db.close()}};
}
module.exports={local};
if(require.main===module)local(+process.argv[2]||4273).then(({url})=>console.log('Local cloud ready',url));
