'use strict';
const {gunzipSync}=require('node:zlib');
const {Problem,digest,requireThat,bytes,limit}=require('./base.cjs');
const {auth,lookup,checkPlayer,publicView,update,profile,security}=require('./accounts.cjs');
const {board,detail}=require('./ranking.cjs');
const productionOrigin='https://zero-division-twin-spire.vercel.app';
const actions=new Set(['register','login','recover','sync','save','profile','logout','erase','password','backup','board','detail','status']);
const json=(res,status,body)=>{
  res.statusCode=status;
  res.end(JSON.stringify(body));
};
const maxBody=1120000;
function unpack(body,owner){
  if(!Object.hasOwn(body,'packed'))return body;
  try{
    requireThat(typeof body.packed==='string'&&body.packed.length%4===0);
    const payload=gunzipSync(Buffer.from(body.packed,'base64'),{maxOutputLength:maxBody});
    const b=JSON.parse(payload.toString('utf8'));
    requireThat(b&&b.owner===owner&&!Object.hasOwn(b,'packed'));
    return b;
  }catch(e){throw new Problem(e.code==='ERR_BUFFER_TOO_LARGE'?413:400,e.code==='ERR_BUFFER_TOO_LARGE'?'large':'input')}
}
async function decode(req){
  const limit=maxBody;
  requireThat(!(Number(req.headers['content-length'])>limit),'large',413);
  try{
    let body=req.body;
    if(body===undefined){
      const parts=[];let n=0;
      for await(const chunk of req){
        n+=chunk.length;
        requireThat(n<=limit,'large',413);
        parts.push(chunk);
      }
      body=Buffer.concat(parts);
    }
    if(Buffer.isBuffer(body))body=body.toString('utf8');
    if(typeof body==='string')body=JSON.parse(body);
    requireThat(body&&typeof body==='object'&&!Array.isArray(body));
    requireThat(bytes(body)<=limit,'large',413);
    return body;
  }catch(e){if(e instanceof Problem)throw e;throw new Problem(400,'input')}
}
function handler(sql,{local=false,onError}={}){
  const key=local?'zd_dev':'__Host-zd';
  const cookie=(res,secret)=>res.setHeader('Set-Cookie',key+'='+secret+'; Path=/; Max-Age='+(secret?2592000:0)+'; SameSite=Lax; HttpOnly'+(local?'':'; Secure'));
  return async (req,res)=>{
    res.setHeader('Cache-Control','private, no-store, max-age=0');
    res.setHeader('CDN-Cache-Control','no-store');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Robots-Tag','noindex');
    try{
      const op=new URL(req.url,productionOrigin).searchParams.get('op');
      requireThat(actions.has(op),'missing',404);
      if(op==='status'&&req.method==='GET'){
        await sql('SELECT 1');
        return json(res,200,{online:true,version:8});
      }
      requireThat(req.method==='POST','method',405);
      const h=req.headers,origin=h.origin;
      const self=local?'http://'+h.host:productionOrigin;
      requireThat(origin===self&&(!h['sec-fetch-site']||h['sec-fetch-site']==='same-origin')&&
        h['x-twin-spire']==='8'&&/^application\/json(?:;|$)/i.test(h['content-type']||''),'origin',403);
      const b=await decode(req);
      const raw=(h.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(key+'='))?.slice(key.length+1);
      const sid=raw&&/^[A-Za-z0-9_-]{43}$/.test(raw)?digest(raw):null;
      const ip=String(local?req.socket?.remoteAddress:(h['x-vercel-forwarded-for']||h['x-real-ip']||h['x-forwarded-for']||'unknown')).split(',')[0].trim().slice(0,64);
      const issue=value=>cookie(res,value);
      let data;
      if(['register','login','recover'].includes(op)){
        data=await auth(sql,op,b,ip,issue);
      }else if(op==='board'||op==='detail'){
        await limit(sql,'browse:'+ip,180,60);
        data=op==='board'?await board(sql,b,(await lookup(sql,sid,false))?.id):await detail(sql,b);
      }else{
        const player=await lookup(sql,sid,op!=='sync'||!b.rev);
        if(op==='logout'){
          if(player)checkPlayer(player,b);
          if(sid)await sql('DELETE FROM zd_sessions WHERE digest=$1',[sid]);
          issue('');data={ok:true};
        }else if(op==='sync'){
          if(!player)data={owner:null};
          else if(b.owner&&b.owner!==player.id)data={changed:true};
          else if(b.rev===player.rev&&b.owner===player.id)data={same:true,owner:player.id,rev:player.rev,saved:player.saved,nick:player.nick,sharing:player.sharing,backupAt:player.backup_at};
          else {
            const full=player.save?player:await lookup(sql,sid);
            requireThat(full,'unauthorized',401);
            data=publicView(full);
          }
        }else{
          checkPlayer(player,b);
          if(op==='save'){
            await limit(sql,'save:'+player.id,100,60);
            data=await update(sql,player,unpack(b,player.id),sid);
          }else if(op==='backup'){
            const [copy]=await sql('SELECT backup AS data,backup_at AS saved FROM zd_players WHERE id=$1 AND backup IS NOT NULL',[player.id]);
            requireThat(copy,'missing',404);data=copy;
          }else if(op==='profile')data=await profile(sql,player,b,sid);
          else if(op==='erase'||op==='password')data=await security(sql,player,b,sid,op,issue);
          else throw new Problem(400,'input');
        }
      }
      return json(res,200,data);
    }catch(e){
      if(e instanceof Problem)return json(res,e.status,{error:e.code,...(e.info?{current:e.info}:{})});
      if(onError)onError(e);
      else console.error('Cloud unavailable',/^[0-9A-Z]{5}$/.test(e?.code)?e.code:'internal');
      return json(res,503,{error:'offline'});
    }
  };
}
module.exports={handler};
