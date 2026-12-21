'use strict';
// Every state transition is a single parameterized PostgreSQL statement.
// The first cold start of a new database serializes schema creation.
const ddl = `
DO $setup$
BEGIN
  PERFORM pg_advisory_xact_lock(897002110);
  CREATE TABLE IF NOT EXISTS zd_players (
    id uuid PRIMARY KEY, login varchar(24) UNIQUE NOT NULL,
    credential text NOT NULL, recovery text NOT NULL,
    nick varchar(20) NOT NULL, sharing boolean NOT NULL DEFAULT false,
    rev integer NOT NULL DEFAULT 1, action uuid,
    save jsonb NOT NULL, trail jsonb, proof jsonb, backup jsonb, backup_at timestamptz,
    saved timestamptz NOT NULL DEFAULT now(), joined timestamptz NOT NULL DEFAULT now(),
    rank_state text NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS zd_sessions (
    digest text PRIMARY KEY, owner uuid NOT NULL REFERENCES zd_players(id) ON DELETE CASCADE,
    expires timestamptz NOT NULL DEFAULT now()+interval '30 days'
  );
  CREATE INDEX IF NOT EXISTS zd_sessions_owner ON zd_sessions(owner,expires DESC);
  CREATE INDEX IF NOT EXISTS zd_sessions_ttl ON zd_sessions(expires);
  CREATE TABLE IF NOT EXISTS zd_limits (
    bucket text PRIMARY KEY, hits integer NOT NULL, expires timestamptz NOT NULL
  );
  CREATE INDEX IF NOT EXISTS zd_limits_ttl ON zd_limits(expires);
  CREATE TABLE IF NOT EXISTS zd_scores (
    owner uuid NOT NULL REFERENCES zd_players(id) ON DELETE CASCADE,
    period text NOT NULL, pair smallint NOT NULL CHECK(pair BETWEEN 0 AND 27),
    entry uuid NOT NULL, stage smallint NOT NULL CHECK(stage BETWEEN 1 AND 31),
    scale smallint NOT NULL CHECK(scale BETWEEN 0 AND 5), stars smallint NOT NULL,
    points integer NOT NULL, frames integer NOT NULL,
    public jsonb NOT NULL, replay jsonb NOT NULL,
    reached timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (owner,period,pair)
  );
  CREATE INDEX IF NOT EXISTS zd_scores_rank ON zd_scores(period,stage DESC,scale DESC,points DESC,stars DESC,frames,reached);
  CREATE INDEX IF NOT EXISTS zd_scores_share ON zd_scores(entry);
END
$setup$`;
function store(execute){
  let init;
  async function prepare(){
    const rows=await execute("SELECT to_regclass('public.zd_scores')::text AS name",[]);
    if(!rows[0]?.name)await execute(ddl,[]);
  }
  return async function sql(query,args=[]){
    if(!init)init=prepare().catch(e=>{init=null;throw e});
    await init;
    return execute(query,args);
  };
}
function production(){
  let driver;
  return store((q,args)=>{
    if(!driver){
      const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;
      if(!url)throw new Error('storage unavailable');
      driver=require('@neondatabase/serverless').neon(url);
    }
    return driver.query(q,args);
  });
}
module.exports={store,production};
