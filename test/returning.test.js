// Deleting an account is allowed at any time. It must not be a way to escape a report, a block or a pause.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
process.env.TRUST_PROXY = '1'; process.env.PING_MS = '600';
const { as, me, admin, login, toPending, verified, sock, pair, online, pause, AGREE, PHOTO, PROFILE } = await import('./support/helper.js');
const { q } = await import('../lib/store.js'), { tidy } = await import('../lib/calls.js');

async function comeBack(old, email = old.email) { // the same person joins again and is approved
  const u = await login(email); u.id = q('SELECT id FROM users WHERE email=?').get(email).id; if (u.me.status !== 'new') return u;
  await as(u)('birth', { dob: '1995-05-05' }); await as(u)('challenge', AGREE); await as(u)('selfie', { image: PHOTO }); await as(u)('profile', PROFILE);
  u.desk = (await admin('queue')).pending.find(p => p.id === u.id); await admin('decide', { id: u.id, action: 'approve', at: u.desk.at }); return u;
}
async function reportedBy(bad, sb, reason) { const u = await verified(), s = await sock(u); await s.wait('ready'); sb.send({ t: 'next' }); s.send({ t: 'next' }); const m = await s.wait('matched'); s.send({ t: 'report', room: m.room, reason }); await s.wait('ended'); s.close(); }

test('someone who deletes the account right after a call can still be reported, and comes back paused', async () => {
  const p = await pair(); await as(p.b)('delete', {}); await p.sa.wait('left');
  const { calls } = await as(p.a)('recent'); assert.equal(calls.length, 1); assert.equal(calls[0].name, null);
  p.sa.send({ t: 'report', room: p.ma.room, reason: 'underage' }); assert.equal((await p.sa.wait('noted')).why, 'reported'); p.end();
  const again = await login(p.b.email); assert.equal(again.me.status, 'suspended'); assert.equal(again.me.note, 'minor');
  const desk = (await admin('reports')).suspended.find(s => s.email === p.b.email); assert.equal(desk.ref, again.me.ref); assert.equal(desk.ref.length, 8);
});
test('a block still holds when the blocked person deletes the account and joins again, and the gift comes once', async () => {
  const p = await pair(); p.sa.send({ t: 'block', room: p.ma.room }); await p.sa.wait('ended'); await as(p.b)('delete', {});
  const b = await comeBack(p.b); assert.equal((await me(b)).status, 'verified'); assert.equal((await me(b)).gems, 0); assert.equal(b.id, p.b.id);
  const s = await sock(b); await s.wait('ready'); s.send({ t: 'next' }); p.sa.send({ t: 'next' }); await assert.rejects(s.wait('matched', 2500)); s.close(); p.end();
});
test('someone who never met anybody leaves nothing behind', async () => {
  const u = await verified(); await as(u)('delete', {}); assert.equal(q('SELECT count(*) n FROM gone WHERE user_id=?').get(u.id).n, 0); assert.notEqual((await comeBack(u)).id, u.id);
});
test('reports are not forgotten by deleting, and the desk is told about them at the next check', async () => {
  const bad = await verified(), sb = await sock(bad); await sb.wait('ready'); for (const r of ['nudity', 'harassment']) await reportedBy(bad, sb, r); await as(bad)('delete', {}); sb.close();
  const b = await comeBack(bad); assert.deepEqual(b.desk.told.sort(), ['harassment', 'nudity']); assert.equal((await me(b)).status, 'verified');
  const s = await sock(b); await s.wait('ready'); await reportedBy(b, s, 'other'); assert.equal((await me(b)).status, 'suspended'); s.close(); // the third person, not the first
});
test('when the team clears a paused account, the count starts again', async () => {
  const bad = await verified(); let s = await sock(bad); await s.wait('ready'); for (let i = 0; i < 3; i++) await reportedBy(bad, s, 'fake'); assert.equal((await me(bad)).status, 'suspended');
  await admin('decide', { id: bad.id, action: 'recheck' }); await as(bad)('challenge', AGREE); await as(bad)('selfie', { image: PHOTO }); await admin('decide', { id: bad.id, action: 'approve' });
  s = await sock(bad); await s.wait('ready'); for (let i = 0; i < 2; i++) { await reportedBy(bad, s, 'fake'); assert.equal((await me(bad)).status, 'verified'); } await reportedBy(bad, s, 'fake'); assert.equal((await me(bad)).status, 'suspended');
});
test('the desk can pause an account that is still open, and the person is told why', async () => {
  const p = await pair(); p.sa.send({ t: 'report', room: p.ma.room, reason: 'nudity' }); await p.sa.wait('ended');
  const r = (await admin('reports')).reports.find(x => x.target === p.b.name); assert.equal(r.status, 'verified'); assert.equal((await admin('decide', { id: r.who, action: 'pause' })).code, 200);
  assert.equal((await p.sb.wait('kicked')).reason, 'suspended'); assert.equal((await me(p.b)).note, 'team'); assert.equal((await admin('decide', { id: r.who, action: 'pause' })).code, 409); p.end();
  await as(p.b)('delete', {}); assert.equal((await login(p.b.email)).me.note, 'team'); // still true after coming back
});
test('a decision counts only for the photo that was looked at', async () => {
  const u = await toPending(), first = (await admin('queue')).pending.find(p => p.name === u.name);
  await admin('decide', { id: first.id, action: 'retry', at: first.at }); await as(u)('challenge', AGREE); await pause(5); await as(u)('selfie', { image: PHOTO });
  assert.equal((await admin('decide', { id: first.id, action: 'approve', at: first.at })).code, 409); assert.equal((await me(u)).status, 'pending');
});
test('someone closed as under 18 does not come back with another spelling of the same mailbox', async () => {
  const kid = await login('kid.one@gmail.com'); await as(kid)('birth', { dob: '2012-01-01' });
  for (const e of ['kidone+1@gmail.com', 'k.i.d.one@googlemail.com']) assert.equal((await login(e)).me.status, 'underage', e); assert.equal((await login('kid.two@gmail.com')).me.status, 'new');
});
test('an account closed by mistake can be opened again from the computer of the owner, and only that one', async () => {
  const u = await login('adult@example.test'); await as(u)('birth', { dob: '2015-01-01' }); assert.equal((await me(u)).status, 'underage');
  const tool = who => execFileSync(process.execPath, ['tools/reopen.mjs', who], { cwd: new URL('..', import.meta.url), env: process.env, stdio: 'pipe' }).toString();
  assert.throws(() => tool('nobody@example.test')); assert.throws(() => tool('')); assert.match(tool('Adult@example.test'), /Open again/); assert.equal((await me(u)).status, 'new'); assert.equal((await as(u)('birth', { dob: '1990-01-01' })).status, 'needs_selfie');
});
test('after 14 days nothing tells who met whom, not even the gems', async () => {
  const p = await pair({ gender: 'f' }, { gender: 'f' }, { gender: 'f' }, { gender: 'f' }), old = Date.now() - 15 * 864e5; q('UPDATE met SET at=? WHERE room=?').run(old, p.ma.room); q('UPDATE gem_moves SET at=? WHERE ref=?').run(old, p.ma.room); tidy();
  assert.equal(q('SELECT count(*) n FROM met WHERE room=?').get(p.ma.room).n, 0); assert.equal(q('SELECT count(*) n FROM gem_moves WHERE ref=?').get(p.ma.room).n, 0);
  assert.equal((await as(p.a)('orders')).gems.length, 2); assert.equal((await me(p.a)).gems, 20); tidy(); assert.equal((await me(p.a)).gems, 20); p.end();
});
test('someone whose phone went silent is taken out of the line', async () => {
  const a = await online(), b = await online(); a.s.freeze(); await pause(1500); assert.equal((await b.s.wait('ready', 10).catch(() => 'alive')), 'alive'); a.s.thaw(); await pause(100); assert.ok(a.s.dead()); assert.ok(!b.s.dead()); b.s.close();
});
