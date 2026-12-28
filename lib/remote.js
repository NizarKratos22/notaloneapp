// The separate database (DATABASE_URL, for example Supabase). Orkali works on a quick copy next to it and sends every change over,
// so a host that wipes its files at each restart, like Render's free plan, loses nothing.
// One Orkali at a time holds the lease. Every save checks it in the same transaction, so an older copy can never write over a newer one.
import { randomUUID } from 'node:crypto';
import { rootCertificates } from 'node:tls';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const STALE = Number(process.env.LEASE_STALE_S ?? 30), LOOK = Number(process.env.LEASE_LOOK_MS ?? 5000), me = randomUUID();
const dirty = new Map(); // table -> Set of keys that still have to be sent
let db, client, tables, on = false, running = null, next = null, timer = null, closed = false, ending, stop = () => {};

// The password may hold any sign, also when it was pasted as it is.
export function address(text) {
  const m = /^postgres(?:ql)?:\/\/([^:/@]+):(.*)@([^@/:?]+)(?::(\d+))?\/([^?]+)/.exec(String(text).trim());
  if (!m || /^\[.*\]$/.test(m[2])) throw new Error('DATABASE_URL is not complete. Copy the "Session pooler" text from Supabase and put your database password in place of [YOUR-PASSWORD].');
  const plain = v => { try { return decodeURIComponent(v); } catch { return v; } }, host = m[3];
  return { user: plain(m[1]), password: plain(m[2]), host, port: Number(m[4] ?? 5432), database: m[5], ssl: /^(localhost|127\.0\.0\.1)$/.test(host) ? false : { ca: [...rootCertificates, readFileSync(new URL('./supabase-ca.pem', import.meta.url), 'utf8')], servername: host } };
}
let opening = null; // those who ask while it is being opened share one connection
const line = async () => client ?? await (opening ??= dial().finally(() => { opening = null; })); // the open connection, or a new one
async function dial() {
  const { default: pg } = await import('pg');
  const c = new pg.Client({ ...address(process.env.DATABASE_URL), keepAlive: true, connectionTimeoutMillis: 10000, query_timeout: 20000, application_name: 'orka', types: { getTypeParser: (id, format) => (id === 20 ? Number : pg.types.getTypeParser(id, format)) } });
  const gone = () => { if (client === c) client = null; };
  c.on('error', gone); c.on('end', gone); await c.connect(); return client = c;
}
const drop = (c = client) => { if (client === c) client = null; c?.end().catch(() => {}); };
async function atomic(work) {
  const c = await line();
  try { await c.query('BEGIN'); const r = await work(c); await c.query('COMMIT'); return r; } catch (e) { drop(c); throw e; } // a broken line rolls back by itself
}
const says = e => e.message || e.code || String(e);

/* ---------- starting ---------- */
const HEAVY = ['pictures', 'passed'];
const kind = type => (type === 'INTEGER' ? 'bigint' : 'text');
function shape() { // the same tables as the quick copy, read from the copy itself
  return db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(({ name }) => {
    const cols = db.prepare('SELECT name,type,pk FROM pragma_table_info(?)').all(name), keys = cols.filter(c => c.pk).sort((a, b) => a.pk - b.pk).map(c => c.name);
    if (!keys.length) keys.push(...db.prepare(`SELECT c.name FROM pragma_index_list(?) l, pragma_index_info(l.name) c WHERE l."unique"`).all(name).map(c => c.name));
    if (!keys.length) throw new Error('no key: ' + name);
    const list = cols.map(c => `"${c.name}"`).join(), key = keys.map(k => `"${k}"`).join(), rest = cols.filter(c => !keys.includes(c.name)).map(c => `"${c.name}"=excluded."${c.name}"`).join();
    const quick = HEAVY.includes(name) ? cols.map(c => (c.name === 'image' ? `'' AS "image"` : `"${c.name}"`)).join() : list; // the photos are heavy, and stay where they are until somebody looks at one
    return { name, cols, keys, list, quick, key, one: db.prepare(`SELECT * FROM "${name}" WHERE ${keys.map(k => `"${k}"=?`).join(' AND ')}`), put: db.prepare(`INSERT INTO "${name}"(${list}) VALUES(${cols.map(() => '?').join()})`),
      upsert: `INSERT INTO orka."${name}"(${list}) SELECT ${list} FROM json_populate_recordset(null::orka."${name}",$1::json) ON CONFLICT(${key}) DO ${rest ? 'UPDATE SET ' + rest : 'NOTHING'}`,
      remove: `DELETE FROM orka."${name}" t USING json_populate_recordset(null::orka."${name}",$1::json) k WHERE ${keys.map(k => `t."${k}"=k."${k}"`).join(' AND ')}` };
  });
}
const build = c => c.query(`CREATE SCHEMA IF NOT EXISTS orka; REVOKE ALL ON SCHEMA orka FROM PUBLIC;
  CREATE TABLE IF NOT EXISTS orka."lease"(one int PRIMARY KEY, holder text, wanted text, beat timestamptz NOT NULL DEFAULT now(), demo boolean NOT NULL); INSERT INTO orka."lease"(one,demo) VALUES(1,${process.env.DEMO !== '0'}) ON CONFLICT DO NOTHING; ALTER TABLE orka."lease" ENABLE ROW LEVEL SECURITY;
  ${tables.map(t => `CREATE TABLE IF NOT EXISTS orka."${t.name}"(${t.cols.map(c => `"${c.name}" ${kind(c.type)}`).join()}, PRIMARY KEY(${t.key})); ALTER TABLE orka."${t.name}" ENABLE ROW LEVEL SECURITY; ${t.cols.map(c => `ALTER TABLE orka."${t.name}" ADD COLUMN IF NOT EXISTS "${c.name}" ${kind(c.type)};`).join(' ')}`).join('\n')}`);

async function take() { // waits until the Orkali before this one has saved everything and let go
  const from = Date.now(), polite = !process.env.RENDER; let told = false;
  for (;;) {
    const r = await atomic(async c => {
      const { rows: [l] } = await c.query(`SELECT holder, demo, beat < now() - make_interval(secs => ${STALE}) AS stale FROM orka."lease" FOR UPDATE`);
      if (l.demo !== (process.env.DEMO !== '0')) throw Object.assign(new Error(l.demo ? 'This database holds demo people. Use another one for real people.' : 'This database holds real people. Demo mode must not use it.'), { final: true });
      if (l.holder === me || !l.holder || l.stale || (!polite && Date.now() - from > 2e3 * STALE)) { await c.query('UPDATE orka."lease" SET holder=$1, wanted=NULL, beat=now()', [me]); return true; }
      if (!polite) await c.query('UPDATE orka."lease" SET wanted=$1', [me]);
    });
    if (r) return;
    if (polite && Date.now() - from > 1500 * STALE) throw Object.assign(new Error('Another Orkali is using this database. Stop it first.'), { final: true });
    if (!told) { told = true; console.log('Waiting for the Orkali before this one to save and let go.'); }
    await sleep(500);
  }
}
const beat = async c => { const { rows: [l] } = await c.query('UPDATE orka."lease" SET beat=now() WHERE holder=$1 RETURNING wanted', [me]); if (!l) throw Object.assign(new Error('Another Orkali took over.'), { lost: true }); return l.wanted; };

export async function start(local) { // fills the empty quick copy. Orkali never opens with an empty one because the database did not answer.
  db = local; tables = shape(); for (const t of tables) dirty.set(t.name, new Set());
  for (let wait = 1000; ; wait = Math.min(wait * 2, 15000)) {
    try {
      await atomic(build); await take(); db.exec('BEGIN');
      let n = 0; for (const t of tables) for (let last = null; ;) {
        const c = await line(), { rows } = await c.query({ text: `SELECT ${t.quick} FROM orka."${t.name}" ${last ? `WHERE (${t.key}) > (${last.map((_, i) => `$${i + 1}`)})` : ''} ORDER BY ${t.key} LIMIT 5000`, values: last ?? [], rowMode: 'array' });
        for (const r of rows) t.put.run(...r); n += rows.length; await beat(c);
        if (rows.length < 5000) break; last = t.keys.map(k => rows.at(-1)[t.cols.findIndex(c => c.name === k)]);
      }
      db.exec('COMMIT'); console.log(`The database is connected: ${n} rows.`); break;
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch {} drop(); if (e.final) { console.error(says(e)); process.exit(1); }
      console.error(`The database does not answer (${says(e)}). Trying again.${/ENETUNREACH|ENOTFOUND/.test(e.code) ? ' On Supabase, use the "Session pooler" text.' : ' On Supabase, check that the project is not paused and that the password is right.'}`); await sleep(wait);
    }
  }
  // From here on every change notes which row it touched. Notes from work that was undone do no harm: the row is simply sent as it is.
  db.function('touched', { directOnly: false }, (table, key) => { note(table, key); return null; });
  for (const t of tables) { const k = row => `SELECT touched('${t.name}', json_array(${t.keys.map(k => `${row}."${k}"`)}))`; db.exec(`CREATE TEMP TRIGGER "${t.name}_i" AFTER INSERT ON main."${t.name}" BEGIN ${k('NEW')}; END; CREATE TEMP TRIGGER "${t.name}_u" AFTER UPDATE ON main."${t.name}" BEGIN ${k('OLD')}; ${k('NEW')}; END; CREATE TEMP TRIGGER "${t.name}_d" AFTER DELETE ON main."${t.name}" BEGIN ${k('OLD')}; END;`); }
  on = true; setInterval(() => { if (!closed) trip().catch(() => {}); }, LOOK).unref();
}

// One photo that is not in the quick copy.
export async function oneImage(table, ...key) { if (!on || closed) return null; const { rows } = await (await line()).query(`SELECT image FROM orka."${table}" WHERE ${tables.find(t => t.name === table).keys.map((k, i) => `"${k}"=$${i + 1}`).join(' AND ')}`, key); return rows[0]?.image || null; }

/* ---------- saving ---------- */
function note(table, key) { dirty.get(table).add(key); timer ??= setTimeout(() => { timer = null; if (!closed) trip().catch(() => {}); }, 1000); }
const clean = (t, row) => { for (const c of t.cols) { const v = row[c.name]; row[c.name] = typeof v === 'string' ? v.replaceAll('\0', '') : v; } return row; }; // Postgres has no sign for zero
async function send() {
  const now = tables.map(t => { // read in one go, so what is sent is one moment of the quick copy
    const keys = dirty.get(t.name), put = [], gone = []; dirty.set(t.name, new Set());
    for (const k of keys) { const v = JSON.parse(k), row = t.one.get(...v); if (row) put.push(clean(t, row)); else gone.push(Object.fromEntries(t.keys.map((n, i) => [n, v[i]]))); }
    return { t, keys, put, gone };
  }).filter(x => x.keys.size);
  try {
    const wanted = await atomic(async c => {
      const w = await beat(c);
      for (const { t, put, gone } of now) { for (let i = 0; i < gone.length; i += 1000) await c.query(t.remove, [JSON.stringify(gone.slice(i, i + 1000))]); for (let i = 0; i < put.length; i += 1000) await c.query(t.upsert, [JSON.stringify(put.slice(i, i + 1000))]); }
      return w;
    });
    return wanted;
  } catch (e) {
    for (const { t, keys } of now) for (const k of keys) dirty.get(t.name).add(k); // sending a row twice does no harm
    throw e;
  }
}
async function round() {
  try { const wanted = await send(); if (wanted && !closed) setImmediate(() => handOver(wanted)); }
  catch (e) { if (e.lost) lost(says(e)); else console.error('not saved yet:', says(e)); throw e; }
}
// Those who ask at the same time share one trip.
const trip = () => next ??= (running ?? Promise.resolve()).catch(() => {}).then(() => { next = null; if (closed) throw new Error('closed'); const r = round(); running = r; r.catch(() => {}).finally(() => { if (running === r) running = null; }); return r; });
// Resolves when everything written so far is safe in the separate database.
export function saved() {
  if (!on) return Promise.resolve(); if (closed) return Promise.reject(new Error('closed'));
  const left = () => tables.some(t => dirty.get(t.name).size);
  return left() ? trip() : running ? running.catch(e => { if (left()) throw e; }) : Promise.resolve(); // a trip that failed with nothing on board harms nobody
}

/* ---------- letting go ---------- */
export const whenStopping = f => { stop = f; }; // hangs up the calls, and gives back gems first
function lost(why) { if (closed) return; closed = true; console.error(why, 'This copy stops.'); stop(); watch(); }
async function last(to) { // the last save, then the lease goes to the next one, or to nobody
  closed = true; await running?.catch(() => {});
  for (let i = 0; i < 5; i++) try { await send(); await (await line()).query('UPDATE orka."lease" SET holder=$2, wanted=NULL, beat=now() WHERE holder=$1', [me, to]); return true; } catch (e) { console.error('last save:', says(e)); if (e.lost) return false; await sleep(1000); }
  return false;
}
async function handOver(to) { if (closed) return; stop(); await (ending = last(to)); console.log('Everything is saved. The next Orkali goes on.'); watch(); }
export async function close() { if (on && !closed) ending = last(null); await ending; }
function watch() { // when the next one never came up, start again and take over
  setInterval(async () => { try { const { rows: [l] } = await (await line()).query(`SELECT holder IS NULL OR beat < now() - make_interval(secs => ${STALE}) AS free FROM orka."lease"`); if (l.free) process.exit(1); } catch {} }, LOOK);
}
