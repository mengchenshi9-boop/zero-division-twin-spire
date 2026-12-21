'use strict';
const {flight,normalize,uuid,requireThat,random,monday,bytes}=require('./base.cjs');

// Fresh ranked climbs use a bounded, normalized game loadout. An imported
// checkpoint, a save's record fields and a claimed score never count as wins.
function startData(first){
  const {seed,scale,roster}=first;
  const d=normalize(roster);
  d.sky.camp=null;d.record=[];
  const cp=flight.initial(d,seed,scale);
  return {cp,equipment:cp.report.gear.map(id=>({id,...d.gear[id]}))};
}
function tracked(t,d){
  const cp=d.sky.camp;
  if(!cp||!t||!uuid(t.id)||!Array.isArray(t.picks)||t.picks.length>24||
     !t.picks.every(n=>Number.isInteger(n)&&n>=0&&n<=3))return null;
  const result={id:t.id,picks:t.picks};
  if(!cp.won&&t.first){
    try{
      const roster=normalize(t.first.roster);roster.record=[];roster.sky.camp=null;
      result.first={seed:cp.seed,scale:cp.scale,roster};
    }catch{return null}
  }
  return result;
}
function rank(batch,previous,sharing){
  if(!batch?.length)return {proof:previous,state:''};
  if(!sharing)return {proof:null,state:'private'};
  let proof=previous,entry=null;
  try{
    if(!Array.isArray(batch)||batch.length>31||bytes(batch)>760000)throw Error();
    let totalTicks=0;
    for(const row of batch){
      if(!uuid(row.id)||row.id!==batch[0].id)throw Error();
      if(row.level===1)proof={id:row.id,...startData(row.first)};
      if(!proof||proof.id!==row.id||!proof.cp||row.level!==proof.cp.won+1)throw Error();
      totalTicks+=flight.driver(row.packet).ticks;
      if(totalTicks>99000)throw Error();
      const result=flight.verify(proof.cp,row.packet);
      const {seq:stage,pair,scale,points,frames,stars,seed,team,ticks,cp,packet,next}=result;
      if(stage!==row.level)throw Error();
      proof={...proof,cp:next};
      // Strict allowlist. Only the battle state needed to play this particular
      // checkpoint is shared. No account, inventory, or surrounding save data.
      const {band,forge,sky}=cp.report;
      const summary={seed,team,ticks,active:band.active,risk:cp.risk,style:band.style,forms:band.forms,end:forge.end,
        vow:sky.vow,alloy:sky.alloy,wear:forge.wear,levels:forge.levels,signs:forge.signs,
        personal:cp.report.signs,equipment:proof.equipment,boons:cp.boons,relics:cp.relics,
        links:cp.report.res.links,crowned:sky.crowned,auto:cp.auto};
      entry={id:random(),pair,stage,scale,points,frames,stars,summary,replay:{cp,packet}};
    }
    return {proof,entry,state:'verified'};
  }catch{
    return {proof,entry,state:'unverified'};
  }
}
// Score insertion is in the same statement as the revision compare-and-swap.
// Even a valid replay cannot publish from a stale tab or after opting out.
const rankingSQL=`, better AS (
  INSERT INTO zd_scores AS s (owner,period,pair,entry,stage,scale,stars,points,frames,public,replay)
  SELECT changed.id,period,$11::int,$12::uuid,$13::int,$14::int,$15::int,$16::int,$17::int,$18::jsonb,$19::jsonb
    FROM changed CROSS JOIN (VALUES ('all'),($20::text)) AS periods(period)
    WHERE changed.sharing AND $12::uuid IS NOT NULL
  ON CONFLICT(owner,period,pair) DO UPDATE
    SET stage=excluded.stage,entry=excluded.entry,scale=excluded.scale,stars=excluded.stars,
        points=excluded.points,frames=excluded.frames,public=excluded.public,
        replay=excluded.replay,reached=now()
    WHERE (excluded.stage,excluded.scale,excluded.points,excluded.stars,-excluded.frames)
        > (s.stage,s.scale,s.points,s.stars,-s.frames)
  RETURNING period
)`;
const rankArgs=v=>v?[v.pair,v.id,v.stage,v.scale,v.stars,v.points,v.frames,JSON.stringify(v.summary),JSON.stringify(v.replay),monday()]:
    [null,null,null,null,null,null,null,null,null,monday()];
const order='stage DESC,scale DESC,points DESC,stars DESC,frames,reached,entry';
async function board(sql,body,owner){
  const {pair=-1,page=0,weekly=false}=body;
  requireThat(Number.isInteger(pair)&&pair>=-1&&pair<28&&Number.isInteger(page)&&page>=0&&page<=9999);
  const period=weekly?monday():'all',skip=page*20;
  const result=await sql(`WITH best AS (
      SELECT DISTINCT ON (s.owner) s.owner,s.entry,s.stage,s.scale,s.stars,s.points,s.frames,s.reached,s.pair,p.nick
        FROM zd_scores s JOIN zd_players p ON s.owner=p.id
        WHERE p.sharing AND period=$1 AND ($2::int=-1 OR s.pair=$2)
        ORDER BY s.owner,${order}
    ), ordered AS (
      SELECT row_number() OVER(ORDER BY ${order})::int AS place,count(*) OVER()::int AS total,
        owner,entry,stage,scale,points,stars,frames,pair,nick,COALESCE(owner=$3::uuid,false) AS mine FROM best
    )
    SELECT o.entry,o.stage,o.scale,o.stars,o.frames,o.points,o.pair,o.nick,o.mine,o.place,o.total,
           s.public->'team' AS team,s.public->'wear' AS wear
      FROM ordered o JOIN zd_scores s ON o.owner=s.owner AND o.entry=s.entry AND s.period=$1
      WHERE o.mine OR (o.place>$4 AND o.place<=$5) OR o.place=1 ORDER BY place`,
    [period,pair,owner||null,skip,skip+20]);
  const total=result[0]?.total||0;
  return {period,total,mine:result.find(r=>r.mine)||null,rows:result.filter(r=>r.place>skip&&r.place<=skip+20)};
}
async function detail(sql,b){
  requireThat(uuid(b.entry));
  const [result]=await sql(`SELECT p.nick,s.entry,s.stage,s.scale,s.stars,s.frames,s.points,s.pair,s.public AS kit,
      CASE WHEN $2::boolean THEN s.replay END AS replay
    FROM zd_scores s JOIN zd_players p ON s.owner=p.id
    WHERE s.entry=$1 AND p.sharing AND s.period IN ('all',$3) LIMIT 1`,[b.entry,b.replay===true,monday()]);
  requireThat(result,'missing',404);return result;
}
module.exports={rank,tracked,board,detail,rankingSQL,rankArgs};
