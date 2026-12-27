// What anyone on the internet may send. None of it may stop Orkali, open the desk or lock other people out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';
import { fakes } from './support/fakes.js';
process.env.TRUST_PROXY = '1'; await fakes(); // with fakes the Google button is on; with the proxy setting every test can come from its own address
const H = await import('./support/helper.js'), { req, as, me, login, pair, sock, verified, pause, admin } = H;
const from = ip => ({ 'x-forwarded-for': ip }), alive = async () => assert.equal((await fetch(H.base + '/fr')).status, 200);
const raw = text => new Promise((ok, no) => { const s = net.connect(H.server.address().port, 'localhost', () => s.write(text)); let got = ''; s.on('data', d => { got += d; s.end(); }); s.on('close', () => ok(got)); s.on('error', no); });

test('odd addresses get an answer and nothing breaks', async () => {
  for (const line of ['GET //', 'GET ///', 'POST //[', 'GET /\\\\', 'GET http://[']) assert.match(await raw(`${line} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`), /^HTTP\/1\.1 [34]\d\d/, line);
  await alive();
});
test('odd messages end that line only', async t => {
  t.mock.method(console, 'error', () => {});
  for (const m of [{ t: 'auth', token: 1 }, { t: 'auth', token: {} }, { t: 'auth', token: [] }, [], 'x', { t: 'constructor' }]) { const ws = new WebSocket(H.base.replace('http', 'ws') + '/ws'); await new Promise(r => ws.on('open', r)); ws.send(JSON.stringify(m)); await pause(30); ws.terminate(); }
  const p = await pair(); p.sa.raw(`{"t":"signal","room":"${p.ma.room}","data":${'['.repeat(32000)}${']'.repeat(32000)}}`); p.sb.send({ t: 'block', room: { toString: 0, valueOf: 0 } }); await pause(150); await alive(); p.end();
  const u = await verified(), s = await sock(u); await s.wait('ready'); s.close(); // and the next person is served as usual
});
test('a flood of messages closes the line', async () => {
  const u = await verified(), ws = new WebSocket(H.base.replace('http', 'ws') + '/ws'); await new Promise(r => ws.on('open', r)); ws.send(JSON.stringify({ t: 'auth', token: u.token }));
  const closed = new Promise(r => ws.on('close', r)); ws.on('error', () => {}); for (let i = 0; i < 300; i++) ws.send('{"t":"stop"}'); await closed; await alive();
});
test('only a photo may be large, and only as large as a photo is', async () => {
  assert.equal((await req('/api/login', { email: 'x'.repeat(3e4) })).code, 413);
  const u = await login(), go = as(u); await go('birth', { dob: '1995-05-05' }); await go('challenge', H.AGREE);
  assert.equal((await go('selfie', { image: 'data:image/jpeg;base64,' + 'A'.repeat(8e5) })).code, 400); assert.equal((await go('selfie', { image: 'data:image/jpeg;base64,' + 'A'.repeat(6e5) })).code, 200);
});
test('a stranger cannot use up the login code of somebody else, nor keep them from asking', async () => {
  const email = 'owner@example.test', mine = await req('/api/code', { email }, from('10.0.0.1'));
  for (let i = 0; i < 8; i++) { const theirs = await req('/api/code', { email }, from('10.0.0.2')); await req('/api/login', { email, code: '000000', id: theirs.id }, from('10.0.0.2')); await req('/api/login', { email, code: '000000' }, from('10.0.0.2')); }
  assert.equal((await req('/api/code', { email }, from('10.0.0.1'))).code, 200); assert.equal((await req('/api/login', { email, code: mine.demoCode, id: mine.id }, from('10.0.0.1'))).code, 200);
  const other = await req('/api/code', { email: 'other@example.test' }, from('10.0.0.3')); assert.equal((await req('/api/login', { email, code: other.demoCode, id: other.id }, from('10.0.0.3'))).code, 400); // a code opens only the address it was sent to
});
test('one home counts once, also when it has millions of IPv6 addresses', async () => {
  let last; for (let i = 0; i < 31; i++) last = await req('/api/code', { email: `v6-${i}@example.test` }, from(`2001:db8:1:2::${i.toString(16)}`)); assert.equal(last.code, 429);
  assert.equal((await req('/api/code', { email: 'v6@example.test' }, from('2001:db8:1:3::1'))).code, 200);
});
test('pressing a sign-in button a thousand times stops only the one who does it', async () => {
  const go = ip => fetch(H.base + '/auth/google', { redirect: 'manual', headers: from(ip) }).then(r => r.status);
  const all = await Promise.all(Array.from({ length: 120 }, () => go('10.0.1.1'))); assert.ok(all.includes(429)); assert.equal(await go('10.0.1.2'), 302);
});
test('the desk key cannot be guessed at speed, and the right key keeps working', async () => {
  const guess = () => req('/api/admin/queue', null, { 'x-admin-key': 'nope', ...from('10.0.2.1') }); let last; for (let i = 0; i < 21; i++) last = await guess();
  assert.equal(last.code, 429); assert.equal((await req('/api/admin/queue', null, { 'x-admin-key': 'test-key', ...from('10.0.2.1') })).code, 200);
});
test('signing out also ends the line that is open with that sign-in, and no other', async () => {
  const u = await verified(), s = await sock(u); await s.wait('ready'); const again = await login(u.email); await as(again)('out', {}); await pause(80); assert.equal(s.got.length, 0);
  await as(u)('out', {}); assert.equal((await s.wait('kicked')).reason, 'signed_out');
});
test('an empty line in the settings file is no setting: the desk stays locked', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'orka-blank-')), env = { ...process.env, DATA_DIR: dir, PORT: '0', ADMIN_KEY: '', HOST: '', SITE_URL: '', ICE_SERVERS: '' };
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url), env });
  try {
    const at = await new Promise((ok, no) => { let out = ''; child.stdout.on('data', d => { out += d; const m = /running: (\S+)/.exec(out); if (m) ok(m[1]); }); child.on('exit', c => no(new Error('stopped ' + c))); });
    for (const h of [{}, { 'x-admin-key': '' }]) assert.equal((await fetch(at + '/api/admin/queue', { headers: h })).status, 401);
  } finally { child.removeAllListeners('exit'); const end = new Promise(r => child.on('exit', r)); child.kill(); await end; rmSync(dir, { recursive: true, force: true }); }
});
test('the database waits for a backup, and wipes what is erased', async () => {
  const { q, db } = await import('../lib/store.js'), { readFileSync } = await import('node:fs'); assert.equal(q('PRAGMA busy_timeout').get().timeout, 5000);
  const u = await verified(); q('UPDATE users SET name=? WHERE id=?').run('Zzyzxname', u.id); const file = () => readFileSync(path.join(process.env.DATA_DIR, 'orka.db')).toString('latin1');
  assert.ok(file().includes('Zzyzxname')); assert.ok(file().includes(u.email)); await as(u)('delete', {}); assert.ok(!file().includes('Zzyzxname')); assert.ok(!file().includes(u.email)); assert.ok(db);
});
