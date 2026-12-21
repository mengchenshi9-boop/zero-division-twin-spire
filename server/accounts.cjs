'use strict';
const {Problem,requireThat,normalize,digest,uuid,token,random,rescue,normalizeCode,password,passOK,matches,nickname,login,limit,monday}=require('./base.cjs');
const {tracked,rank,rankingSQL,rankArgs}=require('./ranking.cjs');
const columns='id,nick,login,sharing,rev,saved,action,save,trail,backup_at,rank_state';
const userColumns=columns.split(',').map(k=>'p.'+k).join(',');
const publicView=r=>({owner:r.id,login:r.login,nick:r.nick,sharing:r.sharing,rev:r.rev,saved:r.saved,action:r.action,
  data:r.save,trail:r.trail,backupAt:r.backup_at,rankState:r.rank_state});
async function lookup(sql,sid,full=true){
  if(!sid)return null;
  const [player]=await sql(`SELECT ${full?userColumns+',p.proof':'p.id,p.rev,p.nick,p.sharing,p.saved,p.backup_at,p.action'}
     FROM zd_sessions s JOIN zd_players p ON p.id=s.owner
     WHERE s.digest=$1 AND s.expires>now()`,[sid]);
  return player||null;
}
function checkPlayer(p,b){
  requireThat(p,'unauthorized',401);
  requireThat(b.owner===p.id,'changed',409);
}
async function sweep(sql){
  // Bounded retention. No scheduled job is needed on the free plan.
  await sql(`WITH old_limits AS (DELETE FROM zd_limits WHERE expires < now()),
    old_sessions AS (DELETE FROM zd_sessions WHERE expires < now())
    DELETE FROM zd_scores WHERE period <> 'all' AND period < $1`,[monday(Date.now()-7*864e5)]);
}
async function auth(sql,op,b,ip,session){
  const name=login(b.login);
  requireThat(passOK(b.password),'password');
  await limit(sql,'auth-ip:'+ip,50);
  if(op==='register')await limit(sql,'register-ip:'+ip,8,3600);
  else await limit(sql,'auth-user:'+name,12);
  const secret=token(),hash=digest(secret),code=rescue(),recovery=digest(normalizeCode(code));
  const id=random();let player;
  if(op==='register'){
    const nick=nickname(b.nick);
    requireThat(nick.toLowerCase()!==name,'sameNick');
    const save=normalize(b.data),credential=await password(b.password);
    await sweep(sql);
    [player]=await sql(`WITH made AS (
      INSERT INTO zd_players (id,login,nick,credential,recovery,sharing,save)
      VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)
      ON CONFLICT(login) DO NOTHING RETURNING ${columns}
    ), issued AS (INSERT INTO zd_sessions (digest,owner) SELECT $8,id FROM made)
    SELECT * FROM made`,[id,name,nick,credential,recovery,b.sharing===true,JSON.stringify(save),hash]);
    requireThat(player,'taken',409);
  }else if(op==='recover'){
    const provided=normalizeCode(b.code);
    requireThat(/^[0-9A-F]{32}$/.test(provided),'recovery');
    const credential=await password(b.password);
    [player]=await sql(`WITH changed AS (
      UPDATE zd_players SET credential=$3,recovery=$4 WHERE login=$1 AND recovery=$2 RETURNING ${columns}
    ), expired AS (DELETE FROM zd_sessions WHERE owner IN (SELECT id FROM changed)),
    issued AS (INSERT INTO zd_sessions (digest,owner) SELECT $5,id FROM changed)
    SELECT * FROM changed`,[name,digest(provided),credential,recovery,hash]);
    requireThat(player,'recovery',400);
  }else{
    const [row]=await sql('SELECT credential FROM zd_players WHERE login=$1',[name]);
    requireThat(await matches(b.password,row?.credential),'wrong',401);
    [player]=await sql(`WITH matched AS (
      SELECT ${columns} FROM zd_players WHERE login=$1 AND credential=$2 FOR UPDATE
    ), expired AS (DELETE FROM zd_sessions WHERE digest IN (
        SELECT digest FROM zd_sessions WHERE owner IN (SELECT id FROM matched) ORDER BY expires DESC OFFSET 9
    )), issued AS (INSERT INTO zd_sessions (digest,owner) SELECT $3,id FROM matched)
    SELECT * FROM matched`,[name,row.credential,hash]);
    requireThat(player,'wrong',401);
    if(Math.random()<.12)await sweep(sql).catch(()=>{});
  }
  session(secret);
  return {...publicView(player),...(op==='login'?{}:{code})};
}
async function update(sql,p,b,sid){
  checkPlayer(p,b);
  requireThat(uuid(b.action)&&Number.isSafeInteger(b.rev)&&b.rev>0);
  if(p.action===b.action)return {rev:p.rev,saved:p.saved,backupAt:p.backup_at,rankState:p.rank_state};
  if(b.rev!==p.rev)throw new Problem(409,'conflict',publicView(p));
  const d=normalize(b.data),t=tracked(b.trail,d);
  if(b.runs?.length)await limit(sql,'rank:'+p.id,80,60);
  const {proof,entry,state}=rank(b.runs,p.proof,p.sharing);
  const rankState=b.unranked?'unverified':state;
  const keep=proof&&t&&proof.id===t.id&&proof.cp?.won===d.sky.camp?.won?proof:null;
  const [saved]=await sql(`WITH changed AS (
    UPDATE zd_players SET
      backup=CASE WHEN $8 OR backup IS NULL OR backup_at<now()-interval '12 hours' THEN save ELSE backup END,
      backup_at=CASE WHEN $8 OR backup IS NULL OR backup_at<now()-interval '12 hours' THEN saved ELSE backup_at END,
      rev=rev+1,save=$3::jsonb,saved=now(),action=$4,trail=$5::jsonb,proof=$6::jsonb,
      rank_state=CASE WHEN sharing THEN $7 ELSE '' END
    WHERE id=$1 AND rev=$2 AND sharing=$9 AND EXISTS (
      SELECT 1 FROM zd_sessions WHERE owner=$1 AND digest=$10 AND expires>now()
    ) RETURNING id,rev,saved,backup_at,sharing,rank_state
  )${rankingSQL}
    SELECT rev,saved,backup_at,rank_state,EXISTS(SELECT 1 FROM better) AS best FROM changed`,
    [p.id,p.rev,JSON.stringify(d),b.action,t?JSON.stringify(t):null,keep?JSON.stringify(keep):null,rankState,
     b.backup===true,p.sharing,sid,...rankArgs(entry)]);
  if(!saved){
    const real=await lookup(sql,sid);
    checkPlayer(real,b);
    if(real.action===b.action)return {rev:real.rev,saved:real.saved,backupAt:real.backup_at,rankState:real.rank_state};
    throw new Problem(409,'conflict',publicView(real));
  }
  return {rev:saved.rev,saved:saved.saved,backupAt:saved.backup_at,rankState:saved.rank_state,best:saved.best};
}
async function profile(sql,p,b,sid){
  checkPlayer(p,b);
  const nick=nickname(b.nick);
  requireThat(nick.toLowerCase()!==p.login,'sameNick');
  requireThat(typeof b.sharing==='boolean');
  const [row]=await sql(`UPDATE zd_players SET nick=$2,sharing=$3 WHERE id=$1
    AND EXISTS(SELECT 1 FROM zd_sessions WHERE owner=$1 AND digest=$4 AND expires>now()) RETURNING nick,sharing`,
    [p.id,nick,b.sharing,sid]);
  requireThat(row,'unauthorized',401);
  return row;
}
async function security(sql,p,b,sid,op,clear){
  checkPlayer(p,b);requireThat(passOK(b.password),'wrong',401);
  await limit(sql,'secure:'+p.id,12);
  const [row]=await sql('SELECT credential FROM zd_players WHERE id=$1',[p.id]);
  requireThat(await matches(b.password,row?.credential),'wrong',401);
  if(op==='erase'){
    requireThat(b.confirm===p.login&&b.rev===p.rev,'confirm',400);
    const [deleted]=await sql('DELETE FROM zd_players WHERE id=$1 AND credential=$2 AND rev=$3 RETURNING id',[p.id,row.credential,b.rev]);
    requireThat(deleted,'changed',409);
    clear('');return {ok:true};
  }
  const fresh=token(),code=rescue(),credential=await password(b.next);
  const [changed]=await sql(`WITH changed AS (
    UPDATE zd_players SET credential=$3,recovery=$4 WHERE id=$1 AND credential=$2 RETURNING id
  ), expired AS (DELETE FROM zd_sessions WHERE owner IN(SELECT id FROM changed)),
  issued AS (INSERT INTO zd_sessions(digest,owner) SELECT $5,id FROM changed)
  SELECT id FROM changed`,[p.id,row.credential,credential,digest(normalizeCode(code)),digest(fresh)]);
  requireThat(changed,'unauthorized',401);
  clear(fresh);
  return {code};
}
module.exports={auth,lookup,checkPlayer,publicView,update,profile,security};
