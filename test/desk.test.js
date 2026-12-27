import { test, before } from 'node:test';
import assert from 'node:assert/strict';
process.env.TRUST_PROXY = '1'; // each guess at the key can come from its own address
const H = await import('./support/helper.js'), { admin, as, req, me, verified, toPending, login, pair, online, vip, pause } = H; let base; before(async () => { if (!H.server.listening) await new Promise(r => H.server.once('listening', r)); base = `http://localhost:${H.server.address().port}`; });
const { q, tunisDay, DAY, count } = await import('../lib/store.js'), config = await import('../lib/config.js'), { PRODUCTS, COST } = config;
const today = async () => (await admin('stats?range=7')).days.at(-1), total = async () => (await admin('stats?range=7')).total;
const named = async name => { const u = await verified(); await as(u)('profile', { name }); u.name = name; return u; };
const REF = () => 'ref-' + Math.random().toString(36).slice(2, 12);
const back = async t => { const { now } = await admin('settings'); t.after(() => admin('settings', Object.fromEntries(Object.entries(now).map(([k, x]) => [k, x.value])))); };

test('every address of the desk asks for the key, and says nothing without it', async () => {
  const { readFileSync } = await import('node:fs'), all = [...readFileSync(new URL('../server.js', import.meta.url), 'utf8').matchAll(/'(GET|POST) \/api\/admin\/(\w+)'/g)]; assert.ok(all.length >= 11);
  const u = await verified(); let n = 0;
  for (const [, method, path] of all) for (const headers of [{ authorization: 'Bearer ' + u.token }, { 'x-admin-key': '' }]) { const r = await fetch(`${base}/api/admin/${path}`, { method, headers: { ...headers, 'x-forwarded-for': '10.77.0.' + ++n }, // each from another address, because guesses are limited
      body: method === 'POST' ? '{}' : undefined }); assert.equal(r.status, 401, path); assert.deepEqual(await r.json(), { error: 'admin' }); }
});
test('the day in SQL and the day in the code are the same, also around midnight in Tunis', () => {
  for (const at of [Date.UTC(2026, 11, 26, 22, 59, 59), Date.UTC(2026, 11, 26, 23, 0, 0), Date.UTC(2027, 6, 1, 23, 30), Date.UTC(2028, 1, 29, 12)]) assert.equal(q(`SELECT ${DAY('?1')} d`).get(at).d, tunisDay(at));
});
test('sign-ups, checks, calls, talk time, reports and sales are counted once each', async () => {
  const before = await today(), p = await pair({}, { langs: ['English'] }, { lang: 'English' }), room = p.ma.room; // one paid choice
  p.sa.send({ t: 'live', room: p.ma.room }); p.sb.send({ t: 'live', room: p.ma.room }); p.sa.send({ t: 'live', room: p.ma.room }); await pause(1100);
  p.sa.send({ t: 'report', room: p.ma.room, reason: 'other' }); await p.sa.wait('ended'); p.sa.send({ t: 'report', room: p.ma.room, reason: 'other' }); await pause(80); await vip(p.a);
  const now = await today(), more = k => now[k] - before[k]; assert.ok(room);
  assert.equal(more('joined'), 2); assert.equal(more('approved'), 2); assert.equal(more('checks'), 2); assert.equal(more('active'), 2); assert.equal(more('calls'), 1); assert.ok(more('seconds') >= 1 && more('seconds') <= 3); assert.equal(more('reports'), 1); assert.equal(more('vip'), PRODUCTS.vip_week.price); assert.ok(now.peak >= 2);
  assert.ok((await admin('stats?range=7')).hours.reduce((a, b) => a + b) >= 1); p.end();
});
test('the totals hold no name, no email and no account number', async () => {
  const u = await named('Zohra'); await as(u)('me'); const raw = JSON.stringify([q('SELECT * FROM totals').all(), await admin('stats?range=30'), await admin('now'), await admin('books')]);
  for (const x of [u.id, u.id.slice(0, 8), u.email, u.name]) assert.ok(!raw.includes(x), x);
});
test('gems that came back do not count as spent, and refunded money is not income', async () => {
  const before = await total(), u = await verified(), { order } = await as(u)('buy', { product: 'gems_s', gateway: 'demo', agree: true }); await as(u)('pretend', { id: order, ok: true });
  assert.equal((await total()).money - before.money, PRODUCTS.gems_s.price); assert.equal((await total()).buyers - before.buyers, 1);
  assert.equal((await admin('refund', { id: order })).code, 200); assert.equal((await total()).money, before.money); assert.equal((await total()).buyers, before.buyers);
  assert.equal((await admin('person', { id: u.id })).log[0].what, 'refund');
});
test('periods: the right number of days, the last one is today, and anything odd means 30 days', async () => {
  for (const [r, n] of [['7', 7], ['30', 30], ['91', 91], ['365', 365], ['', 30], ['constructor', 30], ['9999999', 30]]) { const s = await admin('stats?range=' + r); assert.equal(s.days.length, n); assert.equal(s.days.at(-1).day, tunisDay()); assert.equal(new Set(s.days.map(d => d.day)).size, n); }
});
test('the period before is only compared when it is whole, and an average starts on the first day', async () => {
  const s = await admin('stats?range=30'); assert.equal(s.prev, null); assert.equal(s.total.active, s.days.at(-1).active); // Orkali is one day old here, not thirty
  q("INSERT INTO totals VALUES(?,'active',1)").run(tunisDay(Date.now() - 9 * 864e5)); assert.equal((await admin('stats?range=7')).prev, null); for (const [k, n] of [['calls', 40], ['active', 2]]) q('INSERT INTO totals VALUES(?,?,?)').run(tunisDay(Date.now() - 13 * 864e5), k, n);
  try { assert.equal((await admin('stats?range=7')).prev.calls, 40); assert.equal((await admin('stats?range=30')).prev, null); } finally { q('DELETE FROM totals WHERE day<?').run(tunisDay()); }
});
test('the steps never grow on the way from joining to buying', async () => {
  const u = await login(); await as(u)('birth', { dob: '1990-01-01' }); await vip(await verified()); const { steps } = await admin('stats?range=7'), n = Object.fromEntries(steps.map(s => [s.step, s.n]));
  assert.deepEqual(steps.map(s => s.step), ['joined', 'adult', 'photo', 'approved', 'met', 'bought']); assert.ok(n.joined >= n.adult && n.adult >= n.photo && n.photo >= n.approved && n.approved >= n.met); assert.ok(n.bought >= 1);
});
test('example numbers have the same shape as real ones, and are clearly asked for', async () => {
  const real = await admin('stats?range=30'), fake = await admin('stats?range=30&example=1'); assert.deepEqual(Object.keys(fake).sort(), Object.keys(real).sort()); assert.deepEqual(Object.keys(fake.days[0]).sort(), Object.keys(real.days[0]).sort()); assert.deepEqual(Object.keys(fake.total).sort(), Object.keys(real.total).sort());
  assert.equal(fake.days.length, 30); assert.notDeepEqual(real.total, fake.total); assert.deepEqual(await admin('stats?range=30&example=1'), fake);
});
test('people are found by name, email or account number, and signs in the search mean themselves', async () => {
  const a = await named('Amel%'), b = await named('Slim_x'), find = async (find, more) => (await admin('people', { find, ...more })).people.map(p => p.id);
  assert.deepEqual(await find('amel%'), [a.id]); assert.deepEqual(await find('M_X'), [b.id]); assert.deepEqual(await find(b.email.toUpperCase()), [b.id]); assert.deepEqual(await find(a.id.slice(0, 8)), [a.id]); assert.deepEqual(await find("'; DROP TABLE users; --"), []); assert.deepEqual(await find('%%'), []); assert.deepEqual(await find('\\'), []);
  assert.deepEqual(await find('amel', { state: 'suspended' }), []); assert.ok((await find('amel', { state: 'nonsense' })).length); for (const odd of [{ find: { a: 1 } }, { from: -5 }, { from: 'x' }, { state: 'constructor' }]) assert.equal((await admin('people', odd)).code, 200);
  const all = await admin('people', {}); assert.equal(all.counts.all, all.total); assert.ok(all.people.length <= 50); assert.equal((await admin('people', { from: all.total })).people.length, 0);
});
test('one account shows what the team needs, and not whom they met or who reported them', async () => {
  const p = await pair(); await as(p.a)('profile', { name: 'Bilel' }); await as(p.b)('profile', { name: 'Sarra' }); p.sa.send({ t: 'live', room: p.ma.room }); p.sb.send({ t: 'report', room: p.ma.room, reason: 'scam' }); await p.sb.wait('ended');
  const seen = await admin('person', { id: p.a.id }); assert.equal(seen.name, 'Bilel'); assert.equal(seen.calls, 1); assert.equal(seen.told, 1); assert.equal(seen.reports[0].reason, 'scam'); assert.equal(seen.age, 31); assert.ok(seen.can.pause);
  for (const x of [p.b.id, p.b.id.slice(0, 8), 'Sarra', p.b.email]) assert.ok(!JSON.stringify(seen).includes(x)); assert.ok(!('dob' in seen)); assert.equal((await admin('person', { id: p.b.id })).said, 1);
  for (const id of ['nobody', null, {}, undefined]) assert.equal((await admin('person', { id })).code, 404); p.end();
});
test('a gift arrives once, however often it is pressed', async () => {
  const u = await verified(), ref = REF(), was = (await me(u)).gems; for (const r of await Promise.all([1, 2, 3].map(() => admin('gift', { id: u.id, gems: 100, ref })))) assert.equal(r.code, 200);
  assert.equal((await me(u)).gems, was + 100); await admin('gift', { id: u.id, vip: 7, ref: REF() }); const until = (await me(u)).vip; assert.ok(Math.abs(until - Date.now() - 7 * 864e5) < 5000);
  const p = await admin('person', { id: u.id }); assert.deepEqual(p.log.slice(0, 2).map(l => [l.what, l.detail]), [['gift_vip', '7'], ['gift_gems', '100']]); assert.equal(p.moves[0].why, 'team'); assert.equal((await as(u)('gems')).moves?.[0]?.why ?? 'team', 'team');
});
test('a gift has a limit, one kind at a time, and goes to nobody who is paused', async () => {
  const u = await verified(), was = (await me(u)).gems;
  for (const x of [{ gems: 0 }, { gems: -5 }, { gems: 1.5 }, { gems: 1001 }, { gems: '50' }, { vip: 91 }, { gems: 5, vip: 5 }, {}, { gems: 5, ref: 'x' }, { gems: 5, ref: undefined }, { gems: null, vip: null }]) assert.equal((await admin('gift', { id: u.id, ref: REF(), ...x })).code, 400, JSON.stringify(x));
  assert.equal((await me(u)).gems, was); await admin('decide', { id: u.id, action: 'pause' }); assert.equal((await admin('gift', { id: u.id, gems: 5, ref: REF() })).code, 409); assert.equal((await admin('gift', { id: 'nobody', gems: 5, ref: REF() })).code, 404);
});
test('a paused person leaves at once and can be let back in, but never someone who may be under 18', async () => {
  const { u, s } = await online(); assert.equal((await admin('decide', { id: u.id, action: 'pause' })).code, 200); await s.wait('kicked'); assert.equal((await me(u)).status, 'suspended');
  assert.equal((await admin('decide', { id: u.id, action: 'pause' })).code, 409); assert.equal((await admin('decide', { id: u.id, action: 'open' })).code, 200); assert.equal((await me(u)).status, 'verified');
  const p = await pair(); p.sa.send({ t: 'report', room: p.ma.room, reason: 'underage' }); await p.sa.wait('ended'); await pause(60); assert.equal((await me(p.b)).status, 'suspended'); assert.equal((await admin('person', { id: p.b.id })).can.open, false); assert.equal((await admin('decide', { id: p.b.id, action: 'open' })).code, 409);
  const early = await toPending(), id = (await admin('people', { find: early.name })).people[0].id; await admin('decide', { id, action: 'pause' }); assert.equal((await admin('decide', { id, action: 'open' })).code, 409); p.end(); s.close();
  const twin = await login(), young = (await admin('people', { find: twin.email })).people[0]; await as(twin)('birth', { dob: '2015-01-01' }); for (const action of ['pause', 'open', 'recheck']) assert.equal((await admin('decide', { id: young.id, action })).code, 409);
});
test('a new price is live everywhere at once, and survives a restart', async t => {
  await back(t); const v = await admin('settings', { price_gems_s: 4500, cost_gender: 12, welcome: 45 }); assert.equal(v.now.price_gems_s.value, 4500); assert.equal(v.log.length, 3);
  const c = await req('/api/config'); assert.equal(c.products.gems_s.price, 4500); assert.equal(c.cost.gender, 12); assert.equal(c.welcome, 45); assert.equal((await me(await verified())).gems, 45);
  const [home, sales] = await Promise.all(['/en', '/en/sales'].map(async p => (await fetch(base + p)).text())); assert.ok(home.includes('approved: 45.')); assert.ok(home.includes('12 gems')); assert.ok(sales.includes('4.5')); assert.ok(sales.includes('45')); assert.ok(sales.includes('12'));
  assert.equal(q("SELECT value FROM settings WHERE key='price_gems_s'").get().value, '4500');
  const { spawnSync } = await import('node:child_process'), again = spawnSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', "await import('./lib/settings.js'); const c=await import('./lib/config.js'); console.log(c.PRODUCTS.gems_s.price,c.COST.gender,c.WELCOME_GEMS); process.exit()"], { cwd: new URL('..', import.meta.url), env: { ...process.env }, encoding: 'utf8' }); assert.equal(again.stdout.trim(), '4500 12 45', again.stderr);
});
test('prices outside the limits, unknown names and half-good lists change nothing', async () => {
  const before = JSON.stringify(await admin('settings'));
  for (const x of [{ price_gems_s: 0 }, { price_gems_s: 499 }, { price_gems_s: 4550 }, { price_gems_s: '4500' }, { price_gems_s: 2e6 }, { price_gems_s: 4000, cost_gender: -1 }, { cost_gender: 0 }, { free: 1.5 }, { welcome: 1e9 }, { constructor: 1 }, { __proto__x: 1 }, {}]) assert.equal((await admin('settings', x)).code, 400, JSON.stringify(x));
  assert.equal(JSON.stringify(await admin('settings')), before);
});
test('nobody pays a price they did not see', async t => {
  await back(t); const u = await verified(), buy = price => as(u)('buy', { product: 'gems_s', gateway: 'demo', agree: true, price }); assert.equal((await buy(1)).error, 'price'); assert.equal((await buy(PRODUCTS.gems_s.price)).code, 200);
  const { order } = await buy(PRODUCTS.gems_s.price); await admin('settings', { price_gems_s: 9900 }); await as(u)('pretend', { id: order, ok: true }); assert.equal((await as(u)('orders')).orders.find(o => o.id === order).price, 3000); // paid what was shown
  const { u: v, s } = await online(), gems = (await me(v)).gems; await admin('settings', { cost_lang: 20 }); await s.wait('config'); s.send({ t: 'next', lang: 'English', max: 5 }); await s.wait('price'); assert.equal((await me(v)).gems, gems); assert.equal(COST.lang, 20); s.close();
});
test('the first page only promises what is true today', async t => {
  await back(t); const read = async () => (await fetch(base + '/en')).text(); assert.ok((await read()).includes('as many people as you like')); await admin('settings', { free: 25, welcome: 0 });
  const now = await read(); assert.ok(!now.includes('as many people as you like')); assert.ok(now.includes('Free matches each day: 25')); assert.ok(!/You get \d+ gems/.test(now)); assert.equal(config.FREE_MATCHES, 25);
});
test('when an account is deleted, what the team did to it is erased too', async () => {
  const u = await verified(); await admin('gift', { id: u.id, gems: 5, ref: REF() }); assert.ok(q('SELECT count(*) n FROM desk_log WHERE user_id=?').get(u.id).n >= 2); const before = q('SELECT count(*) n FROM desk_log').get().n, own = q('SELECT count(*) n FROM desk_log WHERE user_id=?').get(u.id).n; await as(u)('delete', {}); assert.equal(q('SELECT count(*) n FROM desk_log').get().n, before - own); // the privacy page says: erased with the account assert.equal((await admin('person', { id: u.id })).code, 404);
});
test('an older database gets its first totals from what is still there', async () => {
  const { mkdtempSync } = await import('node:fs'), { tmpdir } = await import('node:os'), path = await import('node:path'), { DatabaseSync } = await import('node:sqlite'), { spawnSync } = await import('node:child_process');
  const dir = mkdtempSync(path.join(tmpdir(), 'orka-old-')), run = code => spawnSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), env: { ...process.env, DATA_DIR: dir }, encoding: 'utf8' });
  assert.equal(run("await import('./lib/store.js'); process.exit()").status, 0); const db = new DatabaseSync(path.join(dir, 'orka.db')); db.exec("DROP TABLE totals; INSERT INTO users(id,langs,interests,status,made_at,verified_at) VALUES('a','[]','[]','verified',1766700000000,1766790000000),('b','[]','[]','new',1766700000000,NULL)"); db.close();
  const r = run("const {q}=await import('./lib/store.js'); console.log(JSON.stringify(q('SELECT day,what,n FROM totals ORDER BY day,what').all())); process.exit()"); assert.deepEqual(JSON.parse(r.stdout), [{ day: '2025-12-25', what: 'joined', n: 2 }, { day: '2025-12-27', what: 'approved', n: 1 }], r.stderr);
});

/* ---------- found by the review of 27 December 2026 ---------- */
const DAYS = 864e5, vipDays = async u => Math.round(10 * ((await me(u)).vip - Date.now()) / DAYS) / 10;
const buyVip = async (u, product, daysAgo = 0) => { const { order } = await as(u)('buy', { product, gateway: 'demo', agree: true }); await as(u)('pretend', { id: order, ok: true }); if (daysAgo) { q('UPDATE orders SET paid_at=paid_at-?1, vip_from=vip_from-?1 WHERE id=?2').run(daysAgo * DAYS, order); q('UPDATE users SET vip_until=vip_until-? WHERE id=?').run(daysAgo * DAYS, u.id); } return order; };
test('a refund takes only the days of that purchase that are still to come', async () => {
  const u = await verified(), month = await buyVip(u, 'vip_month', 10), week = await buyVip(u, 'vip_week'); assert.equal(await vipDays(u), 27);
  await admin('refund', { id: month }); assert.equal(await vipDays(u), 7); await admin('refund', { id: week }); assert.equal((await me(u)).vip, 0);
  const v = await verified(); await buyVip(v, 'vip_month', 10); const later = await buyVip(v, 'vip_week'); await admin('refund', { id: later }); assert.equal(await vipDays(v), 20); // bought later, used last: all seven days go
  const w = await verified(), old = await buyVip(w, 'vip_month', 31); q('UPDATE users SET vip_until=0 WHERE id=?').run(w.id); await admin('gift', { id: w.id, vip: 5, ref: REF() }); await admin('refund', { id: old }); assert.equal(await vipDays(w), 5); // a present stays
});
test('someone who stays past midnight counts on the new day too', async () => {
  const u = await online(), n = (await today()).active; q("UPDATE users SET seen_day='2020-01-01' WHERE id=?").run(u.u?.id ?? u.id); const s = u.s ?? u; s.send({ t: 'next' }); await pause(80); assert.equal((await today()).active, n + 1); s.close?.();
});
test('a name is found with or without its accents and capitals, and Arabic too', async () => {
  const u = await named('Élodie'), v = await named('أميرة'); for (const find of ['Élodie', 'élodie', 'ELODIE', 'elod']) assert.deepEqual((await admin('people', { find })).people.map(p => p.id), [u.id], find); assert.ok((await admin('people', { find: 'أميرة' })).people.some(p => p.id === v.id));
});
test('a buyer who deleted the account is still a buyer', async () => { const u = await verified(), n = (await total()).buyers; await vip(u); await as(u)('delete', {}); assert.equal((await total()).buyers, n + 1); });
test('an older database is not compared with days on which Orkali did not count yet', async () => {
  for (let i = 1; i < 80; i++) q("INSERT OR IGNORE INTO totals VALUES(date('now','-'||?||' days'),'joined',1)").run(i); const s = await admin('stats?range=30'); assert.equal(s.prev, null); assert.equal(s.total.active, s.days.at(-1).active); q("DELETE FROM totals WHERE day<?").run(tunisDay());
});
