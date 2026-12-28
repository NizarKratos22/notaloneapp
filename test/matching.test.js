import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.FREE_MATCHES = '2'; process.env.SHOW_ONLINE_FROM = '2'; process.env.STAY_MS = '900';
const { pair, vip, online, req, as, admin, verified, toPending } = await import('./support/helper.js');

test('two verified people match, exchange signals, and skipping tells the other', async () => {
  const p = await pair(); assert.equal(p.ma.room, p.mb.room); assert.notEqual(p.ma.caller, p.mb.caller); assert.deepEqual(p.ma.shared.interests, ['Music']);
  p.sa.send({ t: 'signal', room: 'wrong', data: 1 }); p.sa.send({ t: 'signal', room: p.ma.room, data: 2 });
  assert.equal((await p.sb.wait('signal')).data, 2); p.sa.send({ t: 'next' }); await p.sb.wait('left'); p.end();
});
test('a match tells the first language and interest of the other person, and nothing else about them', async () => {
  const p = await pair({ langs: ['Français', 'Derja'], interests: ['Films', 'Music'] }, { langs: ['Derja'], interests: [] });
  assert.deepEqual(p.ma.call, { lang: 'Derja', like: '' }); assert.deepEqual(p.mb.call, { lang: 'Français', like: 'Films' });
  assert.deepEqual(Object.keys(p.ma).sort(), ['call', 'caller', 'face', 'ice', 'me', 'name', 'paid', 'relay', 'room', 'shared', 't']); p.end();
});
test('a daily limit, when the owner sets one, stops free matches and VIP lifts it', async () => {
  const p = await pair(); p.sa.send({ t: 'next' }); p.sb.send({ t: 'next' }); await p.sa.wait('matched'); await p.sb.wait('matched');
  p.sa.send({ t: 'next' }); await p.sa.wait('limit'); await vip(p.a); p.sa.got.length = 0; p.sa.send({ t: 'next' }); await p.sa.wait('waiting'); p.end();
});
test('the live count is real, and hidden while few people are here', async () => {
  await new Promise(r => setTimeout(r, 200)); assert.equal((await req('/api/config')).online, null); const a = await online(); assert.equal((await req('/api/config')).online, null);
  const b = await online(); assert.equal((await req('/api/config')).online, 2); a.s.close(); b.s.close();
});
test('everyone with Orkali open is counted once, and only while it is open', async () => {
  const [u, v] = [await verified(), await verified()], n = async x => (await as(x)('here')).n; assert.equal(await n(u), 1); assert.equal(await n(u), 1); assert.equal(await n(v), 2);
  assert.equal(await n(await toPending()), null); const { u: w, s } = await online(); assert.equal(await n(w), 3); assert.equal((await admin('now')).online, 3);
  await as(v)('out', {}); assert.equal(await n(u), 2); s.close(); await new Promise(r => setTimeout(r, 1100)); assert.equal(await n(u), 1);
});
test('a match paid with gems, or with VIP, does not use up the free ones', async () => {
  const p = await pair({}, {}, { gender: 'f' }), left = async u => (await req('/api/me', null, { authorization: 'Bearer ' + u.token })).left; assert.equal(await left(p.a), 2); assert.equal(await left(p.b), 1);
  const { q } = await import('../lib/store.js'); q('UPDATE users SET match_day=(SELECT match_day FROM users WHERE email=?), matches=2 WHERE email=?').run(p.b.email, p.a.email); p.sa.send({ t: 'next' }); await p.sa.wait('limit'); p.sa.send({ t: 'next', gender: 'f' }); await p.sa.wait('waiting'); p.end();
});
test('nobody pays more than the price at the moment the search began', async () => {
  const a = await online(), b = await online(), { q } = await import('../lib/store.js'); await vip(a.u); a.s.send({ t: 'next', gender: 'f' }); await a.s.wait('waiting'); q('UPDATE users SET vip_until=1 WHERE email=?').run(a.u.email);
  b.s.send({ t: 'next' }); const m = await a.s.wait('matched'); assert.equal(m.paid, 0); assert.equal(m.me.gems, 30); a.s.close(); b.s.close();
});
