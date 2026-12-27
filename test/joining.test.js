import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageOn, req, as, admin, login, me, PROFILE, PHOTO, AGREE, toPending, verified, sock } from './support/helper.js';

test('age is exact on the 18th birthday', () => {
  assert.equal(ageOn('2008-12-26', '2026-12-26'), 18); assert.equal(ageOn('2008-12-27', '2026-12-26'), 17); assert.ok(Number.isNaN(ageOn('2001-02-30')));
});
test('the check comes first: nothing about the person can be filled in before the birth date', async () => {
  const u = await login(); assert.equal(u.me.status, 'new'); assert.equal((await as(u)('profile', PROFILE)).code, 409); assert.equal((await as(u)('challenge', AGREE)).code, 409);
  assert.equal((await as(u)('birth', { dob: '1995-05-05' })).status, 'needs_selfie');
});
test('no photo without agreeing to it and to the rules, and the agreement is kept as proof', async () => {
  const u = await login(), go = as(u); await go('birth', { dob: '1995-05-05' });
  for (const half of [{}, { photo: true }, { rules: true }, { photo: 'yes', rules: 1 }]) assert.equal((await go('challenge', half)).code, 400);
  assert.ok((await go('challenge', AGREE)).gesture); const { q } = await import('../lib/store.js'), kept = q("SELECT c.* FROM consents c JOIN users u ON u.id=c.user_id WHERE u.email=? ORDER BY what").all(u.email);
  assert.deepEqual(kept.map(c => [c.what, c.lang]), [['photo', 'fr'], ['privacy', 'fr'], ['rules', 'fr']]); assert.ok(kept[0].version && kept[0].at);
});
test('questions can be answered one by one while the photo is in review', async () => {
  const u = await login(), go = as(u); await go('birth', { dob: '1995-05-05' }); await go('challenge', AGREE); assert.equal((await go('selfie', { image: PHOTO })).status, 'pending');
  assert.equal((await go('profile', { name: '  Amira   B ' })).name, 'Amira B'); assert.equal((await go('profile', { gender: 'f' })).done, false); assert.equal((await go('profile', { langs: ['Derja', 'Klingon'] })).done, true);
  assert.equal((await go('profile', { langs: [] })).code, 400); assert.equal((await go('profile', { name: 'A' })).code, 400);
});
test('gender is chosen once, because others pay to filter by it', async () => {
  const u = await toPending({ gender: 'm' }); assert.equal((await as(u)('profile', { gender: 'f' })).code, 409); assert.equal((await me(u)).gender, 'm'); assert.equal((await as(u)('profile', { gender: 'robot' })).code, 400);
});
test('under 18 is closed for good, even after deleting and signing up again', async () => {
  const u = await login(); assert.equal((await as(u)('birth', { dob: `${new Date().getFullYear() - 16}-01-01` })).status, 'underage'); assert.equal((await as(u)('birth', { dob: '1990-01-01' })).code, 409);
  await as(u)('delete', {}); assert.equal((await login(u.email)).me.status, 'underage');
});
test('unverified people cannot open a call connection, buy anything or get gems', async () => {
  const u = await toPending(), s = await sock(u); assert.equal((await s.wait('kicked')).reason, 'pending');
  assert.equal((await as(u)('buy', { product: 'vip_week', gateway: 'demo' })).code, 409); assert.equal((await me(u)).gems, 0);
});
test('verified people without a finished profile are asked for it before meeting anyone', async () => {
  const u = await login(), go = as(u); await go('birth', { dob: '1995-05-05' }); await go('challenge', AGREE); await go('selfie', { image: PHOTO });
  await admin('decide', { id: (await admin('queue')).pending.find(p => !p.name).id, action: 'approve' });
  const s = await sock(u); await s.wait('ready'); s.send({ t: 'next' }); await s.wait('profile'); s.close();
});
test('selfie needs a gesture first and is erased after the decision', async () => {
  const u = await login(); await as(u)('birth', { dob: '1995-05-05' }); assert.equal((await as(u)('selfie', { image: PHOTO })).code, 409);
  const v = await toPending(), p = (await admin('queue')).pending.find(x => x.name === v.name); assert.ok(p.image && p.gesture);
  await admin('decide', { id: p.id, action: 'approve' }); assert.ok(!JSON.stringify(await admin('queue')).includes(p.id));
});
test('welcome gems arrive with the approval, once', async () => {
  const u = await verified(); assert.equal((await me(u)).gems, 30);
  const { setStatus } = await import('../lib/store.js'); setStatus(u.id, 'suspended', 'many'); setStatus(u.id, 'verified'); assert.equal((await me(u)).gems, 30);
});
test('review desk refuses a wrong key', async () => { for (const p of ['queue', 'money']) assert.equal((await req('/api/admin/' + p, null, { 'x-admin-key': 'nope' })).code, 401); });
test('wrong login codes run out, and signing out ends the session', async () => {
  const email = 'guess@example.test', { demoCode, id } = await req('/api/code', { email });
  for (let i = 0; i < 5; i++) await req('/api/login', { email, code: 'x', id }); assert.equal((await req('/api/login', { email, code: demoCode, id })).code, 400);
  const u = await login(); await as(u)('out', {}); assert.equal((await me(u)).code, 401);
});
