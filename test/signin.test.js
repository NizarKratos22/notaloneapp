import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { fakes } from './support/fakes.js';
const f = await fakes();
const { base, req, as, login } = await import('./support/helper.js');
let site; const url = async () => (site ??= (await import('./support/helper.js')).base);

// Acts as a browser: presses the button, visits the provider, comes back.
async function visit(who, person, { cookie, twist, cancel } = {}) {
  const at = await url(); f.person = person; f.twist = twist;
  const a = await fetch(`${at}/auth/${who}?lang=tn`, { redirect: 'manual' }), to = new URL(a.headers.get('location')), q = Object.fromEntries(to.searchParams), code = 'c' + Math.random();
  f.trips[code] = q; const jar = cookie ?? a.headers.get('set-cookie').split(';')[0];
  const b = await fetch(`${at}/auth/${who}/back?${cancel ? 'error=access_denied' : 'code=' + code}&state=${q.state}`, { redirect: 'manual', headers: { cookie: jar } });
  return { q, to, jar, land: b.headers.get('location') };
}
const enter = (v, jar = v.jar) => req('/api/ticket', { ticket: v.land.split('#in=')[1] }, { cookie: jar });

test('Google: asks for little, comes back in the same language, and signs in once', async () => {
  const v = await visit('google', { sub: 'g1', email: 'G1@Example.test', email_verified: true });
  assert.equal(v.to.pathname, '/google/auth'); assert.equal(v.q.scope, 'openid email'); assert.equal(v.q.redirect_uri, `${await url()}/auth/google/back`); assert.equal(v.q.code_challenge_method, 'S256');
  assert.equal(createHash('sha256').update(f.seen.google.code_verifier).digest('base64url'), v.q.code_challenge); assert.equal(f.seen.google.client_secret, 'google-secret');
  assert.match(v.land, /^\/tn\/app#in=/); const r = await enter(v); assert.equal(r.me.status, 'new'); assert.equal(r.me.email, 'g1@example.test');
  assert.equal((await enter(v)).code, 400); // a ticket works once
});
test('the same person comes back to the same account, by Google or by email', async () => {
  const a = await enter(await visit('google', { sub: 'g2', email: 'g2@example.test', email_verified: true })); await as(a)('birth', { dob: '1995-05-05' });
  assert.equal((await enter(await visit('google', { sub: 'g2', email: 'changed@example.test', email_verified: true }))).me.status, 'needs_selfie');
  assert.equal((await login('g2@example.test')).me.status, 'needs_selfie');
});
test('an address Google has not checked never opens someone else\'s account', async () => {
  const mine = await login('victim@example.test'); await as(mine)('birth', { dob: '1995-05-05' });
  const r = await enter(await visit('google', { sub: 'g3', email: 'victim@example.test', email_verified: false })); assert.equal(r.me.status, 'new'); assert.equal(r.me.email, null);
});
test('a trip started in another browser is refused, on the way back and at the door', async () => {
  const v = await visit('google', { sub: 'g4' }, { cookie: 'orkali_trip=other' }); assert.match(v.land, /#no=provider$/);
  const w = await visit('google', { sub: 'g4' }); assert.equal((await enter(w, 'orkali_trip=other')).code, 400);
});
test('an answer meant for another site, another trip or another time is refused', async () => {
  for (const twist of [{ aud: 'someone-else' }, { nonce: 'old' }, { exp: 1 }, { iss: 'https://evil.example' }]) assert.match((await visit('google', { sub: 'g5' }, { twist })).land, /#no=provider$/);
});
test('changing your mind is not an error', async () => { assert.match((await visit('google', {}, { cancel: true })).land, /^\/tn\/app#no=cancelled$/); });
test('Facebook: only an account number, with a signed request', async () => {
  const r = await enter(await visit('facebook', { sub: '777' })); assert.equal(r.me.status, 'new'); assert.equal(r.me.email, null);
  assert.equal(f.seen.me.fields, 'id'); assert.equal(f.seen.me.appsecret_proof, createHmac('sha256', 'facebook-secret').update('fb-777').digest('hex'));
});
test('Apple: the signed note is real', async () => {
  const r = await enter(await visit('apple', { sub: 'a1' })); assert.equal(r.me.status, 'new');
  const c = f.appleNoteIsReal(f.seen.apple.client_secret); assert.equal(c.iss, 'TEAM'); assert.equal(c.sub, 'apple-id'); assert.equal(c.aud, 'https://appleid.apple.com');
});
test('a closed account stays closed through every door', async () => {
  const a = await enter(await visit('facebook', { sub: '16' })); await as(a)('birth', { dob: `${new Date().getFullYear() - 16}-01-01` }); await as(a)('delete', {});
  assert.equal((await enter(await visit('facebook', { sub: '16' }))).me.status, 'underage');
});
test('when the company is down the person gets a message, not a crash', async () => { const at = await url(); const v = visit('google', { sub: 'g9' }); f.down = true; assert.match((await v).land, /#no=provider$/); f.down = false; assert.equal((await fetch(at + '/api/config')).status, 200); });
