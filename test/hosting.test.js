import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
Object.assign(process.env, { DEMO: '0', IP_HEADER: 'CF-Connecting-IP', RENDER_EXTERNAL_URL: 'https://orka-test.onrender.com', ADMIN_KEY: 'a-long-key-for-this-test-only' });
const { req } = await import('./support/helper.js'), config = await import('../lib/config.js');
const file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('on Render the address comes from Render, until the owner sets one', () => { assert.equal(config.siteUrl(), 'https://orka-test.onrender.com'); });
test('visitors are told apart by the header of the host, and not by one they can write themselves', async () => {
  const guess = h => req('/api/admin/now', null, { 'x-admin-key': 'wrong', ...h }); for (let i = 0; i < 20; i++) assert.equal((await guess({ 'cf-connecting-ip': '203.0.113.5', 'x-forwarded-for': '198.51.100.' + i })).code, 401);
  assert.equal((await guess({ 'cf-connecting-ip': '203.0.113.5', 'x-forwarded-for': '198.51.100.99' })).code, 429); assert.equal((await guess({ 'cf-connecting-ip': '203.0.113.6' })).code, 401);
});
test('example numbers do not exist outside demo mode', async () => { const s = await req('/api/admin/stats?range=30&example=1', null, { 'x-admin-key': process.env.ADMIN_KEY }); assert.equal(s.total.joined, 0); assert.equal((await req('/api/admin/now', null, { 'x-admin-key': process.env.ADMIN_KEY })).demo, false); });
test('render.yaml only uses settings that Orkali knows, asks for a separate database on the free plan, and holds no key', () => {
  const y = file('render.yaml'), code = file('lib/config.js') + file('server.js') + file('lib/signin.js') + file('lib/store.js'), keys = [...y.matchAll(/key: (\w+)/g)].map(m => m[1]); assert.ok(keys.length > 6); for (const k of keys) assert.ok(new RegExp(`env\\.${k}\\b`).test(code), k);
  assert.match(y, /plan: free/); assert.doesNotMatch(y, /disk:/); for (const k of ['DATABASE_URL', 'BREVO_API_KEY', 'MAIL_FROM']) assert.match(y, new RegExp(`${k}, sync: false`)); assert.match(y, /ADMIN_KEY, generateValue: true/); assert.match(y, /DEMO, value: "0"/); JSON.parse(/ICE_SERVERS, value: '(.+?)'/.exec(y)[1]);
  for (const x of ['data/', '*.env', '*.db', '*.p8', 'node_modules/']) assert.ok(file('.gitignore').split('\n').includes(x), x);
});
test('a short admin key is refused where real people are', async () => {
  const { spawnSync } = await import('node:child_process'), start = env => spawnSync(process.execPath, ['--no-warnings', 'server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT: '0', ...env }, encoding: 'utf8', timeout: 8000 });
  const r = start({ ADMIN_KEY: 'orka2026' }); assert.equal(r.status, 1); assert.match(r.stderr, /ADMIN_KEY is too short/);
});

test('the database text from Supabase is understood, also with a password full of signs, and is always checked', async () => {
  const { address } = await import('../lib/remote.js'), at = address('postgresql://postgres.abcd:p@s:s/w#rd?@aws-1-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require');
  assert.deepEqual([at.user, at.password, at.host, at.port, at.database], ['postgres.abcd', 'p@s:s/w#rd?', 'aws-1-eu-central-1.pooler.supabase.com', 5432, 'postgres']); assert.ok(at.ssl.ca.at(-1).includes('BEGIN CERTIFICATE')); assert.notEqual(at.ssl.rejectUnauthorized, false);
  assert.equal(address('postgres://u:a%40b@localhost/x').password, 'a@b'); for (const bad of ['', 'https://x.supabase.co', 'postgresql://postgres.abcd:[YOUR-PASSWORD]@h:5432/postgres']) assert.throws(() => address(bad), /not complete/);
});
test('a waiting photo survives a restart, and nobody can read it in the database', async () => {
  const H = await import('./support/helper.js'), { q } = await import('../lib/store.js'), { spawnSync } = await import('node:child_process'); q("INSERT INTO users(id,email,status,made_at) VALUES('p1','p1@example.test','needs_selfie',1)"); q("INSERT INTO users(id,email,status,made_at) VALUES('p1','p1@example.test','needs_selfie',1)").run();
  const C = await import('../lib/check.js'), { getUser } = await import('../lib/store.js'); C.challenge(getUser('p1'), H.AGREE); await C.selfie(getUser('p1'), { image: H.PHOTO }); assert.ok(!q('SELECT image FROM selfies').get().image.includes('AAAAAAAA'));
  const again = key => spawnSync(process.execPath, ['--no-warnings', '-e', "import('./lib/check.js').then(async c => { console.log((await c.queue()).pending[0]?.image ?? 'none'); process.exit(); })"], { cwd: new URL('..', import.meta.url), env: { ...process.env, ADMIN_KEY: key }, encoding: 'utf8' }).stdout.trim();
  assert.equal(again(process.env.ADMIN_KEY), H.PHOTO); assert.equal(again('another-key-of-twenty-signs'), 'none'); assert.equal(getUser('p1').status, 'needs_selfie');
});
