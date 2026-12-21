'use strict';
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const stretch=promisify(crypto.scrypt);
const C=require('../src/campaign.js');
require('../src/sim.js'); // installs shared tower, progression, reporting rules
const flight=require('../web/flight.js');
class Problem extends Error{
  constructor(status,code,info){super(code);this.status=status;this.code=code;this.info=info}
}
function requireThat(ok,code='input',status=400){if(!ok)throw new Problem(status,code)}
const bytes=v=>Buffer.byteLength(JSON.stringify(v)??'');
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
const digest=text=>crypto.createHash('sha256').update(text).digest('hex');
const random=()=>crypto.randomUUID();
const token=()=>crypto.randomBytes(32).toString('base64url');
const rescue=()=>crypto.randomBytes(16).toString('hex').toUpperCase().match(/.{4}/g).join('-');
const normalizeCode=v=>typeof v==='string'?v.toUpperCase().replace(/[\s-]/g,''):'';
const passOK=v=>typeof v==='string'&&[...v].length>=15&&v.length<=128&&v.trim().length>=10;
let busy=0;
async function kdf(value,salt){
  requireThat(busy<4,'busy',429);
  busy++;
  try{return await stretch(value,Buffer.from(salt,'hex'),32,{N:32768,r:8,p:3,maxmem:64*1024*1024})}
  finally{busy--}
}
async function password(value){
  requireThat(passOK(value),'password');
  const salt=crypto.randomBytes(16).toString('hex');
  return 's1.'+salt+'.'+(await kdf(value,salt)).toString('hex');
}
async function matches(value,credential){
  const [,salt,expected]=(credential||'').split('.');
  const actual=await kdf(value,salt||'0'.repeat(32));
  return crypto.timingSafeEqual(actual,Buffer.from(expected||'0'.repeat(64),'hex'))&&!!credential;
}
function nickname(raw){
  const n=typeof raw==='string'?raw.normalize('NFKC').trim():'';
  requireThat(/^[\u3400-\u9fffA-Za-z0-9_\u00b7-]{2,12}$/u.test(n),'nickname');
  return n;
}
function login(raw){
  const l=typeof raw==='string'?raw.toLowerCase().trim():'';
  requireThat(/^[a-z0-9_]{4,24}$/.test(l),'login');
  return l;
}
function normalize(raw){
  try{
    if(!raw||raw.schema!==7||!raw.sky||!raw.band||!raw.vault||!raw.forge||bytes(raw)>310000)throw Error();
    const d=C.normalize(raw);
    if(raw.sky.camp&&!d.sky.camp)throw Error();
    return d;
  }catch{throw new Problem(422,'save')}
}
function monday(ms=Date.now()){
  const d=new Date(ms+8*3600e3);
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
async function limit(sql,key,max,seconds=600){
  const bucket=digest(key+'@'+Math.floor(Date.now()/1000/seconds)+'/'+seconds);
  const [r]=await sql('INSERT INTO zd_limits (bucket,hits,expires) VALUES($1,1,now()+$2::int*interval \'1 second\') '+
    'ON CONFLICT(bucket) DO UPDATE SET hits=zd_limits.hits+1 WHERE zd_limits.hits<$3 RETURNING hits',
    [bucket,2*seconds,max]);
  requireThat(r,'limit',429);
}
module.exports={C,flight,Problem,requireThat,bytes,uuid,digest,random,token,rescue,normalizeCode,passOK,password,matches,nickname,login,normalize,monday,limit};
