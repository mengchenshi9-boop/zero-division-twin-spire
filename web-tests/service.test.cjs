'use strict';
const test=require('node:test'),A=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {local}=require('./dev.cjs'),{C,flight,token,monday}=require('../server/base.cjs');
const {record}=require('./flight.test.cjs');
function client(url){
  let cookie='';
  const post=async(op,body={},expect=200,headers={})=>{
    const response=await fetch(url+'/api/cloud?op='+op,{method:'POST',headers:{
      Origin:url,'Content-Type':'application/json','X-Twin-Spire':'8',Cookie:cookie,...headers},body:JSON.stringify(body)});
    const value=await response.json();
    A.equal(response.status,expect,op+' '+response.status+' '+value.error);
    A.match(response.headers.get('cache-control'),/no-store/);
    const h=response.headers.get('set-cookie');
    if(h){A.match(h,/HttpOnly/i);A.match(h,/SameSite=Lax/i);cookie=h.split(';')[0]}
    return value;
  };
  return post;
}
test('server keeps two devices, guests and public records separate',async t=>{
  const db=await local();
  t.after(()=>db.close());
  const home=client(db.url),phone=client(db.url),other=client(db.url),visitor=client(db.url);
  const data=C.normalize(C.fresh());data.band.auto=true;
  const login='pilot_'+token().slice(0,8).replace(/-/g,'x').toLowerCase(),password=token(),nick='飞鸟';
  const credentials={login,password};
  const register={...credentials,nick,data,sharing:true};
  await home('register',register,403,{Origin:'https://unrelated.invalid'});
  await home('register',{...register,nick:'<p>'},400);
  await home('register',{...register,password:'short'},400);
  const a=await home('register',register),{owner}=a;
  A.equal(a.rev,1);A(a.code);A(!JSON.stringify(a).includes(password));
  await home('register',register,409);
  await phone('login',{...credentials,password:token()},401);
  const s=await phone('login',credentials);
  A.equal(s.owner,owner);A.equal(s.code,undefined);A.deepEqual(s.data,data);
  const record2=await other('register',{...register,login:'archer2',nick:'星猫',sharing:false});
  await other('save',{owner},409);await other('logout',{owner},409);
  await visitor('save',{owner},401);
  const make=(rev,coins)=>({owner,rev,action:randomUUID(),data:{...data,coins}});
  const pack=body=>({owner,packed:require('node:zlib').gzipSync(JSON.stringify(body)).toString('base64')});
  await phone('save',pack({owner:record2.owner}),400);
  await phone('save',{owner,packed:'arbitrary'},400);
  await phone('save',pack({owner,filler:'0'.repeat(1120001)}),413);
  const b=make(1,333),r=await phone('save',pack(b));
  A.equal(r.rev,2);A.equal((await phone('save',b)).rev,2);
  const conflict=await home('save',make(1,666),409);
  A.equal(conflict.current.data.coins,333);
  A.equal((await home('sync',{owner,rev:1})).data.coins,333);
  A.equal((await home('sync',{owner,rev:2})).same,true);
  const confirm={...make(2,666),backup:true};
  A.equal((await home('save',confirm)).rev,3);
  A.equal((await phone('backup',{owner})).data.coins,333);
  A.equal((await phone('sync',{owner:record2.owner})).changed,true);
  const racers=await Promise.all([home,phone].map(async (c,i)=>{
    const body=make(3,101+i);
    try{return await c('save',body)}catch(e){A.match(e.message,/save 409 conflict/);return {}}
  }));
  A.equal(racers.filter(x=>x.rev===4).length,1);
  const fake={...make(4,421),runs:[{level:30,id:randomUUID(),points:50000}]};
  fake.data.sky={...data.sky,best:Array(28).fill(30)};
  A.equal((await home('save',fake)).rankState,'unverified');
  A.equal((await visitor('board',{})).total,0);
  const id=randomUUID(),first={seed:468,scale:0,roster:data};
  const cp=flight.initial(data,468,0);
  const {packet,sim}=record(cp);
  const after=globalThis.Spire.checkpoint(sim);
  const run={level:1,id,first,packet};
  const postCamp={...make(5,500),runs:[run],trail:{id,picks:[]}};
  postCamp.data.sky={...data.sky,camp:after};
  const reply=await phone('save',postCamp);A.equal(reply.rankState,'verified');A(reply.best);
  const top=await visitor('board',{});
  A.equal(top.total,1);A.equal(top.mine,null);
  const item=top.rows[0];
  A.equal(item.nick,nick);A.equal(item.place,1);A.equal(item.stage,1);A.equal(item.mine,false);
  const full=await visitor('detail',{entry:item.entry,replay:true});
  A(!JSON.stringify([top,full]).includes(login));A(!JSON.stringify(full).includes(owner));
  A(!JSON.stringify(full).includes('"coins"'));A(!JSON.stringify(full).includes('"password"'));
  const film=flight.driver(full.replay.packet),ghost=flight.begin(full.replay.cp);
  while(ghost.state==='play')ghost.step(1/60,film.read(ghost));
  A(film.done());A.equal(ghost.tower.points,full.points);
  A.equal((await home('board',{pair:full.pair,weekly:true})).mine.stage,1);
  A.equal((await home('board',{pair:(full.pair+1)%28,weekly:true})).total,0);
  const reload=await home('sync',{owner});
  A.equal(reload.trail.id,id);
  const room2=record(reload.data.sky.camp,1);
  const room3=record(globalThis.Spire.checkpoint(room2.sim),2);
  const rec=await home('save',{...make(6,521),runs:[{id,level:2,packet:room2.packet},{id,level:3,packet:room3.packet}]});
  A.equal(rec.rankState,'verified');
  A.equal((await visitor('board',{})).rows[0].stage,3);
  await visitor('detail',{entry:item.entry},404);
  await home('profile',{owner,nick:'神速',sharing:false});
  A.equal((await visitor('board',{})).total,0);
  await home('profile',{owner,nick:'神速',sharing:true});
  A.equal((await visitor('board',{})).rows[0].nick,'神速');
  const fresh=token(),last=token();
  const change=await home('password',{owner,password,next:fresh});
  A.equal((await phone('sync')).owner,null);
  await phone('recover',{login,password:last,code:a.code},400);
  const reset=await phone('recover',{login,password:last,code:change.code});
  A(reset.code);A.equal(reset.rev,7);
  await home('recover',{login,password:last,code:change.code},400);
  A.equal((await home('sync')).owner,null);
  await phone('logout',{owner});
  await phone('login',{login,password:last});
  await phone('erase',{owner,rev:7,password:last,confirm:login});
  A.equal((await visitor('board',{})).total,0);
  A.equal((await db.sql('SELECT COUNT(*)::int AS n FROM zd_scores'))[0].n,0);
  A.equal((await db.sql('SELECT COUNT(*)::int AS n FROM zd_sessions WHERE owner=$1',[owner]))[0].n,0);
  A.equal(monday(Date.parse('2026-12-20T16:00Z')),'2026-12-21');
  A.equal(monday(Date.parse('2026-12-20T15:59Z')),'2026-12-14');
});

test('board deduplicates across pairs, handles hidden players, ties, weekly periods and pages',async t=>{
  const db=await local();
  t.after(()=>db.close());
  const {board,detail}=require('../server/ranking.cjs');
  // Synthetic entries never leave the disposable local PostgreSQL process.
  const ids=Array.from({length:25},()=>randomUUID());
  await db.sql(`INSERT INTO zd_players(id,login,credential,recovery,nick,sharing,save)
    SELECT id::uuid,'bot'||i,'','','试炼'||i,i<25,'{}'::jsonb
    FROM jsonb_array_elements_text($1::jsonb) WITH ORDINALITY x(id,i)`,[JSON.stringify(ids)]);
  const score=async(who,pair,stage,scale,points,frames,period='all',stars=1)=>{
    const entry=randomUUID();
    await db.sql(`INSERT INTO zd_scores (owner,period,pair,entry,stage,scale,stars,points,frames,public,replay)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'{"team":[1,2],"wear":[3,12]}'::jsonb,'{}'::jsonb)`,
      [ids[who],period,pair,entry,stage,scale,stars,points,frames]);
    return entry;
  };
  for(let i=0;i<24;i++)await score(i,1,1+i,0,100,60);
  const secret=await score(24,1,31,5,1000,90);
  await score(23,2,1,5,100,55);
  await score(22,2,30,5,150,120);
  await score(21,2,31,0,60,160);
  await score(20,2,30,5,150,110);
  await score(19,2,30,5,150,180,'all',2);
  await score(18,2,30,1,300,80);
  await score(17,2,30,5,160,180);
  await score(0,1,17,0,50,70,monday());
  await score(1,1,20,0,30,50,'2000-01-01');
  const a=await board(db.sql,{},ids[0]);
  A.equal(a.total,24);A.equal(a.rows.length,20);
  A.deepEqual(a.rows.slice(0,7).map(r=>r.nick),[22,18,20,21,23,19,24].map(i=>'试炼'+i));
  A.equal(a.mine.place,24);A.equal(a.mine.nick,'试炼1');
  const b=await board(db.sql,{page:1},ids[21]);
  A.equal(b.rows.length,4);A.equal(b.mine.place,1);
  A.deepEqual(b.rows.map(r=>r.place),[21,22,23,24]);
  A.equal((await board(db.sql,{page:2})).total,24);
  A.equal((await board(db.sql,{pair:2})).total,7);
  A.equal((await board(db.sql,{pair:1})).rows[0].stage,24);
  const w=await board(db.sql,{weekly:true});
  A.equal(w.total,1);A.equal(w.rows[0].stage,17);
  await A.rejects(detail(db.sql,{entry:secret}),{code:'missing'});
});
