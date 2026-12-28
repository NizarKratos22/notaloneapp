import { test } from 'node:test';
import assert from 'node:assert/strict';
import { req, admin, as, login, me, toPending, verified, sock, pair, jpeg, AGREE, PHOTO } from './support/helper.js';

const FACE = jpeg(512, 512, 'one'), OTHER = jpeg(512, 512, 'two'), mine = u => as(u)('face').then(r => r.image), row = async u => (await admin('queue')).pending.find(p => p.name === u.name);
const send = async (u, image = FACE) => { await as(u)('challenge', { photo: true, lang: 'en' }); return as(u)('face', { image, selfie: PHOTO }); };

test('a picture sent during the 18+ check is decided together with the selfie', async () => {
  const u = await toPending(); let r = await as(u)('face', { image: FACE }); assert.deepEqual(r.face, { at: 0, wait: true, no: false }); assert.equal(await mine(u), FACE);
  const p = await row(u); assert.equal(p.kind, 'age'); assert.equal(p.image, PHOTO); assert.equal(p.face, FACE); await admin('decide', { id: p.id, at: p.at, action: 'approve', face: true, faceAt: p.faceAt });
  r = await me(u); assert.equal(r.status, 'verified'); assert.equal(r.face.at, p.faceAt); assert.equal(r.face.wait, false);
  const v = await toPending(); await as(v)('face', { image: FACE }); const w = await row(v); await admin('decide', { id: w.id, at: w.at, action: 'approve', face: false, faceAt: w.faceAt });
  r = await me(v); assert.equal(r.status, 'verified'); assert.deepEqual(r.face, { at: 0, wait: false, no: true }); assert.equal(await mine(v), null); // the person may come in, the picture not
});
test('later it takes a new selfie, and nobody sees the picture before the team has said yes', async () => {
  const p = await pair(); assert.equal(p.ma.face, false); assert.equal((await as(p.a)('face', { image: FACE })).error, 'challenge');
  assert.equal((await send(p.b)).face.wait, true); assert.equal((await as(p.a)('face?room=' + p.ma.room)).image, null);
  const w = await row(p.b); assert.equal(w.kind, 'face'); assert.equal(w.image, PHOTO); assert.equal((await admin('decide', { id: w.id, action: 'face', face: true, faceAt: w.faceAt - 1 })).code, 409); // another picture than the one on the screen
  await admin('decide', { id: w.id, action: 'face', face: true, faceAt: w.faceAt }); assert.equal((await as(p.a)('face?room=' + p.ma.room)).image, FACE); assert.equal(await row(p.b), undefined);
  assert.equal((await send(p.b, OTHER)).face.at, w.faceAt); assert.equal((await as(p.a)('face?room=' + p.ma.room)).image, FACE); assert.equal(await mine(p.b), OTHER); // people keep seeing the old one until the new one is checked
  p.end();
});
test('only the person in the same call gets a picture', async () => {
  const p = await pair(), c = await verified(); await send(p.b); const w = await row(p.b); await admin('decide', { id: w.id, action: 'face', face: true, faceAt: w.faceAt });
  for (const room of [p.ma.room, '', 'x']) assert.equal((await as(c)('face?room=' + room)).image, null); assert.equal((await req('/api/face?room=' + p.ma.room)).code, 401);
  p.sb.send({ t: 'stop' }); await p.sa.wait('left'); assert.equal((await as(p.a)('face?room=' + p.ma.room)).image, null); p.end();
});
test('taking a picture away, by yourself, by the team, or with the account', async () => {
  const u = await verified(); await send(u); let w = await row(u); await admin('decide', { id: w.id, action: 'face', face: true, faceAt: w.faceAt }); assert.equal((await admin('person', { id: u.id })).face, FACE);
  await admin('decide', { id: u.id, action: 'face', face: false, faceAt: w.faceAt }); assert.deepEqual((await me(u)).face, { at: 0, wait: false, no: true });
  await send(u); await as(u)('face', { remove: true }); assert.equal(await mine(u), null); assert.equal(await row(u), undefined);
  const v = await toPending(); await as(v)('face', { image: FACE }); w = await row(v); await admin('decide', { id: w.id, at: w.at, action: 'underage' }); const { q } = await import('../lib/store.js'); assert.equal(q('SELECT count(*) n FROM pictures WHERE user_id=?').get(w.id).n, 0);
  await send(u); await as(u)('delete', {}); assert.equal(q('SELECT count(*) n FROM pictures WHERE user_id=?').get(u.id).n, 0); assert.equal(q('SELECT count(*) n FROM selfies WHERE user_id=?').get(u.id).n, 0);
});
test('only a square JPEG of a normal size comes in, and only from somebody who gave a birth date', async () => {
  const u = await toPending(); for (const image of [undefined, 7, '', PHOTO, jpeg(512, 400), jpeg(100, 100), jpeg(9000, 9000), FACE.replace('jpeg', 'png'), FACE + '"onerror="', 'data:image/svg+xml;base64,AAAA']) assert.equal((await as(u)('face', { image })).error, 'picture', String(image).slice(0, 40));
  const n = await login(); assert.equal((await as(n)('face', { image: FACE })).error, 'step');
});
test('the desk gets each photo once, not every three seconds', async () => {
  const u = await toPending(); await as(u)('face', { image: FACE }); const p = await row(u), again = (await admin(`queue?have=${p.id}${p.at}.${p.faceAt}`)).pending.find(x => x.id === p.id); assert.ok(!('image' in again) && !('face' in again)); assert.equal(again.faceAt, p.faceAt);
});
test('a picture that cannot be read just now is never approved unseen', async () => {
  const { q } = await import('../lib/store.js'), u = await toPending(); await as(u)('face', { image: jpeg(512, 512, 'lost') }); q("UPDATE pictures SET image='' WHERE image=?").run(jpeg(512, 512, 'lost')); // like after a restart, when the separate database does not answer
  const p = await row(u); assert.equal(p.image, PHOTO); assert.equal(p.face, null); assert.equal(p.faceAt, 0); await admin('decide', { id: p.id, at: p.at, action: 'approve' }); const r = await me(u); assert.equal(r.status, 'verified'); assert.equal(r.face.wait, true); assert.equal(r.face.at, 0);
  assert.equal(await row(u), undefined); q("UPDATE pictures SET image=? WHERE user_id=?").run(FACE, p.id); const later = await row(u); assert.equal(later.kind, 'face'); assert.equal(later.face, FACE); // it comes back as soon as it can be read
});
test('a picture can be taken away in every state of the account', async () => {
  const { q, setStatus } = await import('../lib/store.js'), u = await verified(); await send(u); const w = await row(u); await admin('decide', { id: w.id, action: 'face', face: true, faceAt: w.faceAt }); setStatus(u.id, 'suspended', 'team');
  assert.equal((await as(u)('face', { image: FACE })).error, 'step'); assert.equal((await as(u)('face', { remove: true })).face.at, 0); assert.equal(q('SELECT count(*) n FROM pictures WHERE user_id=?').get(u.id).n, 0);
});
test('a file cannot hide its real size behind a filler', async () => {
  const u = await toPending(), fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xc2, 0x00, 0x11]), Buffer.alloc(0xc200 - 1), Buffer.from([0xff, 0xc0, 0, 17, 8, 2, 0, 2, 0, 3]), Buffer.alloc(300)]);
  for (let shift = 0; shift < 4; shift++) assert.equal((await as(u)('face', { image: 'data:image/jpeg;base64,' + Buffer.concat([fake.subarray(0, 7), Buffer.alloc(shift), fake.subarray(7)]).toString('base64') })).error, 'picture');
});
