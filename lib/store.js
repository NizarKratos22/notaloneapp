// The database, and everything that decides what a person may do.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import path from 'node:path';
import { DATA, FREE_MATCHES, WELCOME_GEMS, REPORTS_TO_SUSPEND } from './config.js';
import { start } from './remote.js';

mkdirSync(DATA, { recursive: true });
// With DATABASE_URL the real database is elsewhere (remote.js). The file here is then only a quick copy, made again at every start.
const FAR = !!process.env.DATABASE_URL, FILE = path.join(DATA, FAR ? 'copy.db' : 'orka.db'); if (FAR) for (const end of ['', '-journal']) rmSync(FILE + end, { force: true });
export const db = new DatabaseSync(FILE);
db.exec('PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON; PRAGMA recursive_triggers=ON'); // wait while a backup reads, and wipe inside the file what is erased
if (FAR) db.exec('PRAGMA journal_mode=MEMORY; PRAGMA synchronous=OFF');

export const keyFile = path.join(DATA, 'admin-key.txt');
if (FAR && !process.env.ADMIN_KEY) { console.error('With DATABASE_URL, ADMIN_KEY is needed too: at least 20 random characters.'); process.exit(1); }
if (!process.env.ADMIN_KEY && !existsSync(keyFile)) writeFileSync(keyFile, randomBytes(18).toString('base64url'));
export const ADMIN_KEY = process.env.ADMIN_KEY ?? readFileSync(keyFile, 'utf8').trim();

const ready = new Map();
export const q = sql => ready.get(sql) ?? ready.set(sql, db.prepare(sql)).get(sql);
export function tx(work) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = work(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

const USERS = `CREATE TABLE users(
  id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, dob TEXT, gender TEXT,
  langs TEXT NOT NULL DEFAULT '[]', interests TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'new', note TEXT,
  gems INTEGER NOT NULL DEFAULT 0 CHECK(gems >= 0), vip_until INTEGER NOT NULL DEFAULT 0,
  match_day TEXT, matches INTEGER NOT NULL DEFAULT 0, terms_at INTEGER, verified_at INTEGER, made_at INTEGER)`;
const columns = db.prepare("SELECT name FROM pragma_table_info('users')").all().map(c => c.name);
if (!columns.length) db.exec(USERS);
else if (!columns.includes('gems')) tx(() => { // made before gems and Google sign-in: rebuild the table, keep the people
  db.exec(`ALTER TABLE users RENAME TO users_old; ${USERS};
    INSERT INTO users(id,email,name,dob,langs,interests,status,note,vip_until,match_day,matches,terms_at,verified_at)
      SELECT id,email,name,dob,langs,interests,status,note,pass_until,match_day,matches,terms_at,verified_at FROM users_old;
    DROP TABLE users_old;`);
});
db.exec(`
  CREATE TABLE IF NOT EXISTS identities(provider TEXT, subject TEXT, user_id TEXT NOT NULL, PRIMARY KEY(provider,subject));
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS blocks(a TEXT, b TEXT, PRIMARY KEY(a,b));
  CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, reporter TEXT, target TEXT, reason TEXT, at INTEGER);
  CREATE TABLE IF NOT EXISTS consents(user_id TEXT NOT NULL, what TEXT NOT NULL, version TEXT NOT NULL, lang TEXT, at INTEGER NOT NULL, UNIQUE(user_id,what,version));
  CREATE TABLE IF NOT EXISTS met(room TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS met_a ON met(a,at); CREATE INDEX IF NOT EXISTS met_b ON met(b,at);
  CREATE TABLE IF NOT EXISTS bans(email_hash TEXT PRIMARY KEY, reason TEXT, at INTEGER);
  CREATE TABLE IF NOT EXISTS gone(hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS gem_moves(id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, delta INTEGER NOT NULL,
    why TEXT NOT NULL, ref TEXT NOT NULL, at INTEGER NOT NULL, UNIQUE(user_id,why,ref));
  CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, user_id TEXT, product TEXT NOT NULL, price INTEGER NOT NULL,
    gateway TEXT NOT NULL, pay_ref TEXT, status TEXT NOT NULL DEFAULT 'open', lang TEXT, method TEXT,
    made_at INTEGER NOT NULL, paid_at INTEGER, checked_at INTEGER, terms TEXT NOT NULL, UNIQUE(gateway,pay_ref));
  CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS desk_log(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, what TEXT NOT NULL, user_id TEXT, detail TEXT, ref TEXT UNIQUE);
  CREATE INDEX IF NOT EXISTS desk_log_user ON desk_log(user_id); CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id); CREATE INDEX IF NOT EXISTS reports_target ON reports(target);
  CREATE TABLE IF NOT EXISTS selfies(user_id TEXT PRIMARY KEY, image TEXT NOT NULL, gesture TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS passed(user_id TEXT PRIMARY KEY, gesture TEXT NOT NULL, at INTEGER NOT NULL, said TEXT, image TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS messages_a ON messages(a,b); CREATE INDEX IF NOT EXISTS messages_b ON messages(b,a);
  CREATE TABLE IF NOT EXISTS pictures(user_id TEXT NOT NULL, state TEXT NOT NULL, image TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(user_id,state));
`);
// Columns that came later: what an order sold, when the team last cleared a paused account, the last day someone was here, what Amazon said about a selfie, what a reported person wrote, the day of the last free message, and the number a page gives to each message.
for (const [table, column, type = 'INTEGER'] of [['orders', 'gems'], ['orders', 'vip'], ['orders', 'vip_from'], ['users', 'cleared_at'], ['users', 'seen_day', 'TEXT'], ['selfies', 'said', 'TEXT'], ['reports', 'said', 'TEXT'], ['users', 'msg_day', 'TEXT'], ['messages', 'ref', 'TEXT']])
  if (!db.prepare('SELECT 1 FROM pragma_table_info(?) WHERE name=?').get(table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);

export const sha = s => createHash('sha256').update(s).digest('hex');
export const events = new EventEmitter(); // 'status' (user id, status) and 'me' (user id)
export class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }

/* ---------- people ---------- */
export const getUser = id => q('SELECT * FROM users WHERE id=?').get(id);
const inTunis = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis' }); // made once: making it is slow
export const tunisDay = (t = Date.now()) => inTunis.format(t);
// The same day inside SQL. Tunisia stays one hour ahead of UTC all year.
export const DAY = column => `date(${column}/1000+3600,'unixepoch')`;
export const bare = s => s?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() ?? null; // 'Élodie' is found with 'elodie'
db.function('bare', { deterministic: true }, bare);

/* ---------- totals for each day ---------- */
// Only how many, never who: this is all the desk's charts are drawn from, besides the orders.
if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name='totals'").get()) tx(() => db.exec(`CREATE TABLE totals(day TEXT, what TEXT, n INTEGER NOT NULL, PRIMARY KEY(day,what)) WITHOUT ROWID;
  INSERT INTO totals SELECT ${DAY('made_at')} d, 'joined', count(*) FROM users WHERE made_at IS NOT NULL GROUP BY d;
  INSERT INTO totals SELECT ${DAY('verified_at')} d, 'approved', count(*) FROM users WHERE verified_at IS NOT NULL GROUP BY d;
  INSERT INTO totals SELECT ${DAY('at')} d, 'reports', count(*) FROM reports GROUP BY d;`)); // a desk that is new to an older database starts with what can still be counted
if (FAR) await start(db);
export const count = (what, n = 1) => q('INSERT INTO totals VALUES(?,?,?) ON CONFLICT DO UPDATE SET n=n+excluded.n').run(tunisDay(), what, Math.round(n));
export const peak = (what, n) => q('INSERT INTO totals VALUES(?,?,?) ON CONFLICT DO UPDATE SET n=max(n,excluded.n)').run(tunisDay(), what, n);
export function seen(u) { const day = tunisDay(); if (u.seen_day === day) return; q('UPDATE users SET seen_day=? WHERE id=?').run(day, u.id); count('active'); }
// What the team did, so that it can be looked up later. The same ref is never written twice.
export const logged = (what, userId = null, detail = null, ref = null) => !!q('INSERT OR IGNORE INTO desk_log(at,what,user_id,detail,ref) VALUES(?,?,?,?,?)').run(Date.now(), what, userId, detail === null ? null : String(detail), ref).changes;

export const isVip = u => u.vip_until > Date.now();
export const usedToday = u => (u.match_day === tunisDay() ? u.matches : 0);
export const freeLeft = u => (isVip(u) || !FREE_MATCHES ? null : Math.max(0, FREE_MATCHES - usedToday(u)));
// Verification comes first; name, gender and languages are asked while the reviewer looks at the photo.
export const profileDone = u => !!(u.name && u.gender && u.langs !== '[]');
export const refOf = u => u.id.slice(0, 8); // what a person can quote when they write to the team
// The welcome gems come once. Someone who had an account here before, and met people with it, already had them.
const gift = u => WELCOME_GEMS > 0 && !q("SELECT 1 FROM gem_moves WHERE user_id=?1 AND why='welcome' UNION SELECT 1 FROM gone WHERE user_id=?1").get(u.id);
// Your own picture: since when people see it, whether another one is being checked, and whether the last one was refused.
const faceOf = id => { const has = Object.fromEntries(q('SELECT state,at FROM pictures WHERE user_id=?').all(id).map(p => [p.state, p.at])); return { at: has.ok ?? 0, wait: !!has.wait, no: !!has.no }; };
export const publicMe = u => ({
  name: u.name, email: u.email, gender: u.gender, status: u.status, note: u.note, done: profileDone(u),
  langs: JSON.parse(u.langs), interests: JSON.parse(u.interests),
  gems: u.gems, vip: isVip(u) ? u.vip_until : 0, left: freeLeft(u), gift: gift(u), ref: refOf(u), face: faceOf(u.id), news: q('SELECT count(*) n FROM messages WHERE b=? AND seen=0').get(u.id).n,
});

export function ageOn(dob, today = tunisDay()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob ?? '')) return NaN;
  const d = new Date(dob + 'T00:00:00Z');
  if (isNaN(d) || d.toISOString().slice(0, 10) !== dob) return NaN;
  return Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);
}

// Every way a person can sign in, hashed, so a closed account stays closed whichever button they press next time.
const plain = e => { const [n, d] = e.split('@'), g = /^(gmail|googlemail)\.com$/.test(d), m = n.split('+')[0]; return g ? m.replaceAll('.', '') + '@gmail.com' : m + '@' + d; }; // a+1@gmail.com is the mailbox a@gmail.com
const traces = u => [u.email && sha(plain(u.email)), ...q('SELECT provider,subject FROM identities WHERE user_id=?').all(u.id).map(i => sha(i.provider + ':' + i.subject)), ...q('SELECT hash FROM gone WHERE user_id=?').all(u.id).map(g => g.hash)].filter(Boolean);
export const paused = u => !!banned(traces(u)); // closed or paused before, and nobody has cleared it since
const banned = hashes => { const all = hashes.map(h => q('SELECT reason FROM bans WHERE email_hash=?').get(h)?.reason).filter(Boolean); return all.find(r => r !== 'new') ?? all[0]; };
export const watch = u => { for (const h of traces(u)) q("INSERT OR IGNORE INTO bans VALUES(?,'new',?)").run(h, Date.now()); }; // 'new': the account stays open, but the team does the next check, also when they delete the account and come back

export function setStatus(id, status, note = null) {
  q("UPDATE users SET status=?, note=?, verified_at=CASE WHEN ?='verified' THEN ? ELSE verified_at END WHERE id=?").run(status, note, status, Date.now(), id);
  const u = getUser(id); if (status === 'suspended') count('paused'); if (status === 'underage') count('closed');
  if (status === 'underage' || status === 'suspended') for (const h of traces(u)) q('INSERT OR REPLACE INTO bans VALUES(?,?,?)').run(h, status, Date.now());
  if (status === 'verified') {
    let cleared = 0; for (const h of new Set(traces(u))) cleared += Number(q('DELETE FROM bans WHERE email_hash=?').run(h).changes);
    if (cleared) q('UPDATE users SET cleared_at=? WHERE id=?').run(Date.now(), id); // it was paused and the team looked again: older reports are settled
    if (gift(u)) tx(() => moveGems(id, WELCOME_GEMS, 'welcome', 'once'));
  }
  events.emit('status', id, status);
}

// provider is 'email', 'google', 'facebook', 'apple' or 'demo'. The address is passed only when the provider has checked it.
export function findOrMake(provider, subject, email = null) {
  let id = provider !== 'email' && q('SELECT user_id FROM identities WHERE provider=? AND subject=?').get(provider, subject)?.user_id;
  let u = id && getUser(id);
  if (!u && email) u = q('SELECT * FROM users WHERE email=?').get(email);
  if (!u) {
    const hashes = [email && sha(plain(email)), provider !== 'email' && sha(provider + ':' + subject)].filter(Boolean);
    // Back after deleting: the same number again, so the blocks and reports against this person still hold.
    id = hashes.map(h => q('SELECT user_id FROM gone WHERE hash=?').get(h)?.user_id).find(x => x && !getUser(x)) ?? randomUUID();
    const status = banned(hashes) ?? 'new', told = q("SELECT count(DISTINCT reporter) n, max(reason='underage') young FROM reports WHERE target=?").get(id);
    const note = status !== 'suspended' ? null : told.young ? 'minor' : told.n >= REPORTS_TO_SUSPEND ? 'many' : 'team';
    q('INSERT INTO users(id,email,status,note,made_at,terms_at) VALUES(?,?,?,?,?,?)').run(id, email, status, note, Date.now(), Date.now()); count('joined');
    u = getUser(id);
  }
  if (provider !== 'email') q('INSERT OR REPLACE INTO identities VALUES(?,?,?)').run(provider, subject, u.id);
  return u;
}

// Bans survive as hashes only. Paid orders stay for the accounts, without the person.
// Whoever met, blocked or reported this person stays protected: the same sign-in gets the same number back.
export const banGone = id => { for (const g of q('SELECT hash FROM gone WHERE user_id=?').all(id)) q("INSERT INTO bans VALUES(?,?,?) ON CONFLICT(email_hash) DO UPDATE SET reason=excluded.reason, at=excluded.at WHERE reason='new'").run(g.hash, 'suspended', Date.now()); };
export const deleteUser = u => tx(() => {
  if (q('SELECT 1 FROM met WHERE a=?1 OR b=?1 UNION SELECT 1 FROM blocks WHERE b=?1 UNION SELECT 1 FROM reports WHERE target=?1').get(u.id)) for (const h of traces(u)) q('INSERT OR REPLACE INTO gone VALUES(?,?,?)').run(h, u.id, Date.now());
  for (const s of ['DELETE FROM sessions WHERE user_id=?', 'DELETE FROM consents WHERE user_id=?', 'DELETE FROM identities WHERE user_id=?', 'DELETE FROM gem_moves WHERE user_id=?', 'UPDATE orders SET user_id=NULL WHERE user_id=?', 'DELETE FROM desk_log WHERE user_id=?', 'DELETE FROM selfies WHERE user_id=?', 'DELETE FROM passed WHERE user_id=?', 'DELETE FROM pictures WHERE user_id=?', 'DELETE FROM messages WHERE ?1 IN (a,b)', 'UPDATE reports SET said=NULL WHERE target=?', 'DELETE FROM users WHERE id=?']) q(s).run(u.id);
  q('DELETE FROM blocks WHERE a=?').run(u.id);
});

// What someone agreed to, which version of the text, in which language and when. The law wants proof.
export const agreed = (userId, what, version, lang) => q('INSERT OR IGNORE INTO consents VALUES(?,?,?,?,?)').run(userId, what, version, lang, Date.now());

/* ---------- gems ---------- */
// Every change is written down once. The same reason and reference can never count twice, and a balance cannot go below zero.
export function moveGems(userId, delta, why, ref) { // call inside tx()
  const fresh = q('INSERT OR IGNORE INTO gem_moves(user_id,delta,why,ref,at) VALUES(?,?,?,?,?)').run(userId, delta, why, String(ref), Date.now()).changes;
  if (fresh) q('UPDATE users SET gems=gems+? WHERE id=?').run(delta, userId);
  return !!fresh;
}

/* ---------- small limiter ---------- */
const hits = new Map();
export function limit(key, max, ms) {
  const now = Date.now(), list = (hits.get(key) ?? []).filter(t => t > now - ms);
  if (list.length >= max) throw new Fail(429, 'many');
  list.push(now); hits.set(key, list);
}
setInterval(() => { const old = Date.now() - 36e5; for (const [k, v] of hits) if (v.at(-1) < old) hits.delete(k); }, 6e5).unref();
