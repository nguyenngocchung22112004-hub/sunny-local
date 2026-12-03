import {createHash} from 'node:crypto';
export const domainSchema=`
CREATE TABLE IF NOT EXISTS schema_versions(version INTEGER PRIMARY KEY, name TEXT NOT NULL, checksum TEXT NOT NULL, applied BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS players(id BIGINT PRIMARY KEY, account BIGINT UNIQUE REFERENCES accounts(id), name TEXT NOT NULL, revision BIGINT NOT NULL DEFAULT 0, properties TEXT NOT NULL, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS wallets(player BIGINT NOT NULL REFERENCES players(id), currency TEXT NOT NULL, amount BIGINT NOT NULL CHECK(amount>=0), PRIMARY KEY(player,currency));
CREATE TABLE IF NOT EXISTS heroes(player BIGINT NOT NULL REFERENCES players(id), hero INTEGER NOT NULL, level INTEGER NOT NULL CHECK(level>=1), exp BIGINT NOT NULL CHECK(exp>=0), quality INTEGER NOT NULL CHECK(quality>=1), properties TEXT NOT NULL, PRIMARY KEY(player,hero));
CREATE TABLE IF NOT EXISTS inventory(player BIGINT NOT NULL REFERENCES players(id), kind TEXT NOT NULL, item INTEGER NOT NULL, amount BIGINT NOT NULL CHECK(amount>=0), PRIMARY KEY(player,kind,item));
CREATE TABLE IF NOT EXISTS lineups(player BIGINT NOT NULL REFERENCES players(id), mode TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY(player,mode));
CREATE TABLE IF NOT EXISTS chapter_progress(player BIGINT NOT NULL REFERENCES players(id), chapter INTEGER NOT NULL, stars INTEGER NOT NULL CHECK(stars BETWEEN 0 AND 3), clears BIGINT NOT NULL DEFAULT 0, PRIMARY KEY(player,chapter));
CREATE TABLE IF NOT EXISTS player_systems(player BIGINT NOT NULL REFERENCES players(id), system TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY(player,system));
CREATE TABLE IF NOT EXISTS reward_claims(player BIGINT NOT NULL REFERENCES players(id), source TEXT NOT NULL, cycle TEXT NOT NULL, receipt TEXT NOT NULL, created BIGINT NOT NULL, PRIMARY KEY(player,source,cycle));
CREATE TABLE IF NOT EXISTS economy_ledger(id TEXT PRIMARY KEY, player BIGINT NOT NULL REFERENCES players(id), source TEXT NOT NULL, changes TEXT NOT NULL, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS migration_snapshots(player BIGINT NOT NULL REFERENCES players(id), version INTEGER NOT NULL, json TEXT NOT NULL, created BIGINT NOT NULL, PRIMARY KEY(player,version));
CREATE TABLE IF NOT EXISTS role_names(name TEXT PRIMARY KEY, player BIGINT NOT NULL UNIQUE REFERENCES players(id));
CREATE TABLE IF NOT EXISTS game_mail(id TEXT PRIMARY KEY, player BIGINT NOT NULL REFERENCES players(id), title TEXT NOT NULL, body TEXT NOT NULL, reward TEXT NOT NULL, read_at BIGINT, claimed_at BIGINT, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS game_events(id TEXT PRIMARY KEY, definition TEXT NOT NULL, starts BIGINT NOT NULL, ends BIGINT NOT NULL, version INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS guilds(id BIGINT PRIMARY KEY, name TEXT UNIQUE NOT NULL, properties TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS guild_members(guild BIGINT NOT NULL REFERENCES guilds(id), player BIGINT NOT NULL UNIQUE REFERENCES players(id), role INTEGER NOT NULL, joined BIGINT NOT NULL, PRIMARY KEY(guild,player));
CREATE TABLE IF NOT EXISTS bot_profiles(player BIGINT PRIMARY KEY REFERENCES players(id), definition TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS arena_entries(mode TEXT NOT NULL, player BIGINT NOT NULL REFERENCES players(id), rank INTEGER NOT NULL, points BIGINT NOT NULL, defence TEXT NOT NULL, PRIMARY KEY(mode,player));
CREATE TABLE IF NOT EXISTS fight_records(sign TEXT PRIMARY KEY, player BIGINT NOT NULL REFERENCES players(id), mode TEXT NOT NULL, snapshot TEXT NOT NULL, result TEXT, status TEXT NOT NULL, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS scheduled_jobs(id TEXT PRIMARY KEY, kind TEXT NOT NULL, due BIGINT NOT NULL, payload TEXT NOT NULL, completed BIGINT);
CREATE INDEX IF NOT EXISTS mail_player_idx ON game_mail(player,created);
CREATE INDEX IF NOT EXISTS ledger_player_idx ON economy_ledger(player,created);
CREATE INDEX IF NOT EXISTS fights_player_idx ON fight_records(player,status);
CREATE INDEX IF NOT EXISTS jobs_due_idx ON scheduled_jobs(completed,due);
`;
export const migrationChecksum=createHash('sha256').update(domainSchema).digest('hex');
export async function migrateDomain(db:any){
  await db.transaction(async()=>{
    const checksumNow=createHash('sha256').update(domainSchema).digest('hex');
    const exists=db.kind==='postgres'?await db.get('SELECT to_regclass(?) AS name',db.schema+'.schema_versions'):await db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='schema_versions'");
    if(exists?.name){const applied=await db.get('SELECT checksum FROM '+(db.kind==='postgres'?db.schema+'.':'')+'schema_versions WHERE version=?',2);if(applied){if(applied.checksum!==checksumNow)throw Error('Migration checksum mismatch; add a new migration instead of editing an applied migration');return;}}
    await db.exec(domainSchema);
    const checksum=createHash('sha256').update(domainSchema).digest('hex');
    const prior=await db.get('SELECT checksum FROM schema_versions WHERE version=?',2);
    if(prior&&prior.checksum!==checksum)throw Error('Migration checksum mismatch; add a new migration instead of editing an applied migration');
    if(!prior)await db.run('INSERT INTO schema_versions VALUES(?,?,?,?)',2,'normalized-game-state',checksum,Date.now());
    if(db.kind==='postgres')await db.exec(['players','wallets','heroes','inventory','lineups','chapter_progress','player_systems','reward_claims','economy_ledger','migration_snapshots','role_names','game_mail','game_events','guilds','guild_members','bot_profiles','arena_entries','fight_records','scheduled_jobs','schema_versions'].map(table=>'ALTER TABLE '+table+' ENABLE ROW LEVEL SECURITY;').join(''));
  });
}
