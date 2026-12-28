import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// A pretend Amazon, with answers shaped like the ones in its documentation.
const asked = [], seen = {}; let answer = {}, down = '';
const amazon = http.createServer(async (rq, res) => {
  const parts = []; for await (const c of rq) parts.push(c); const body = Buffer.concat(parts).toString(), what = rq.headers['x-amz-target']?.split('.')[1], b = JSON.parse(body), send = (v, code = 200) => res.writeHead(code).end(JSON.stringify(v));
  const { sign } = await import('../lib/faces.js'), { authorization, ...h } = sign({ id: 'AKID', secret: 'secret', region: 'eu-west-1', service: 'rekognition', body, at: new Date(rq.headers['x-amz-date'].replace(/(....)(..)(..)T(..)(..)(..)Z/, '$1-$2-$3T$4:$5:$6Z')), headers: { host: rq.headers.host, 'content-type': rq.headers['content-type'], 'x-amz-target': rq.headers['x-amz-target'] } });
  if (authorization !== rq.headers.authorization) return send({ __type: 'InvalidSignatureException', message: 'no' }, 400);
  if (b.Image?.Bytes === 'AAAA') return send({ __type: 'com.amazonaws.rekognition#InvalidImageFormatException', message: 'no' }, 400);
  asked.push(what); if (down) return send({ __type: down }, 400); const strip = Buffer.from(b.Image?.Bytes ?? b.SourceImage.Bytes, 'base64').includes('strip');
  if (what === 'DetectFaces') return send({ FaceDetails: strip ? answer.strip : answer.picture ?? [] }); if (what === 'DetectModerationLabels') return send({ ModerationLabels: answer.bad ?? [] });
  if (what === 'CompareFaces') return send({ FaceMatches: Array(strip ? answer.same ?? 3 : answer.fits ?? 3).fill({ Similarity: 99.5 }) });
});
await new Promise(r => amazon.listen(0, '127.0.0.1', r)); amazon.unref();
Object.assign(process.env, { FACES_URL: `http://127.0.0.1:${amazon.address().port}/`, AWS_ACCESS_KEY_ID: ' AKID\n', AWS_SECRET_ACCESS_KEY: 'secret', FACE_CHECKS_A_DAY: '60' });
const { req, admin, as, login, me, jpeg, AGREE, PHOTO } = await import('./support/helper.js'), { sign, moves } = await import('../lib/faces.js');

const STRIP = jpeg(1440, 640, 'strip'), FACE = jpeg(512, 512, 'picture');
// One face as Amazon describes it. i: which third it stands in. turn: towards the right side of the photo when it is more than 0.
const one = (i, of, { turn = 0, yaw = Math.abs(turn) * 70, mouth = false, smile = false, age = [26, 34], sex = 'Female', big = .5, ...more } = {}) => {
  const x = (i + .5) / of, d = .08 / of * 3, w = big / of; return { BoundingBox: { Left: x - w / 2, Top: .2, Width: w, Height: .5 }, Confidence: 99.9, Pose: { Yaw: yaw, Pitch: 0, Roll: 0 }, Quality: { Brightness: 80, Sharpness: 40 },
    Landmarks: [{ Type: 'eyeLeft', X: x - d / 2, Y: .4 }, { Type: 'eyeRight', X: x + d / 2, Y: .4 }, { Type: 'nose', X: x + turn * d, Y: .5 }], AgeRange: { Low: age[0], High: age[1] }, Gender: { Value: sex, Confidence: 98 },
    MouthOpen: { Value: mouth, Confidence: 95 }, Smile: { Value: smile, Confidence: 95 }, FaceOccluded: { Value: false, Confidence: 99 }, Sunglasses: { Value: false, Confidence: 99 }, ...more };
};
const DO = { front: {}, left: { turn: .4 }, right: { turn: -.4 }, mouth: { mouth: true }, smile: { smile: true } };
const good = (gesture, more) => gesture.split(',').map((m, i) => one(i, 3, { ...DO[m], ...more }));
async function start(gender = 'f', picture) { const u = await login(), me = as(u); await me('birth', { dob: '1995-05-05' }); await me('profile', { gender, name: 'N' + u.email.slice(0, 5) }); if (picture) await me('face', { image: picture }); u.name = 'N' + u.email.slice(0, 5); return u; }
const go = async (u, make = good) => { const { gesture } = await as(u)('challenge', AGREE); answer.strip = make(gesture); return as(u)('selfie', { image: STRIP }); };
const row = async u => (await admin('queue')).pending.find(p => p.name === u.name);

test('the signature is the one Amazon publishes for its own examples', () => {
  const at = new Date('2015-08-30T12:36:00Z'), k = { id: 'AKIDEXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY', at };
  assert.match(sign({ ...k, region: 'us-east-1', service: 'service', body: '', headers: { host: 'example.amazonaws.com' } }).authorization, /SignedHeaders=host;x-amz-date, Signature=5da7c1a2acd57cee7505fc6676e4e544621c30862966e37dddb68e92efbe5d6b$/);
  assert.match(sign({ ...k, region: 'us-east-1', service: 'service', body: 'Param1=value1', headers: { host: 'example.amazonaws.com', 'content-length': '13', 'content-type': 'application/x-www-form-urlencoded', 'x-amz-content-sha256': '9095672bbd1f56dfc5b65f3e153adc8731a4a654192329106275f4c7b24d0b6e' } }).authorization, /Signature=d3875051da38690788ef43de4db0d8f280229d82040bfac253562e56c3f20e0b$/);
  assert.match(sign({ ...k, region: 'eu-west-1', service: 'rekognition', body: '{"Image":{"Bytes":"AAAA"},"Attributes":["ALL"]}', headers: { host: 'rekognition.eu-west-1.amazonaws.com', 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': 'RekognitionService.DetectFaces' } }).authorization, /Signature=76b6e690285fd1d67d1eed88550030f367867ab077de1aea1723f374353bd7bd$/); // checked with curl --aws-sigv4
});
test('a clear adult who follows the moves comes in at once, and the selfie is never stored', async () => {
  assert.equal((await req('/api/config')).faces, true); const u = await start('f', FACE); answer = { picture: [one(0, 1)] }; const r = await go(u); assert.equal(r.status, 'verified'); assert.ok(r.face.at > 0); assert.equal(r.face.wait, false);
  const { q } = await import('../lib/store.js'); assert.equal(q('SELECT count(*) n FROM selfies').get().n, 0); assert.deepEqual(asked.splice(0).sort(), ['CompareFaces', 'CompareFaces', 'DetectFaces', 'DetectFaces', 'DetectModerationLabels', 'DetectModerationLabels']);
  assert.ok(q("SELECT 1 FROM consents WHERE what='amazon'").get()); const id = q("SELECT user_id id FROM desk_log WHERE what='ai_ok'").get().id; assert.deepEqual((await admin('person', { id })).log.map(l => l.what), ['ai_face', 'ai_ok']);
});
test('the moves: always straight first, always a turn, and never the wrong side', async () => {
  const all = new Set(Array.from({ length: 400 }, moves)); assert.equal(all.size, 10); for (const g of all) assert.match(g, /^front,(?=.*(left|right))\w+,\w+$/);
  const wrong = [g => good(g).map((f, i) => (i ? one(i, 3) : f)), g => good(g).slice(0, 2), () => [], g => [...good(g), one(1, 3, { big: .4 })], g => good(g, { FaceOccluded: { Value: true, Confidence: 99 } }), g => good(g, { Confidence: 90 }),
    g => g.split(',').map((m, i) => one(i, 3, DO[{ left: 'right', right: 'left' }[m] ?? m])), g => good(g).map((f, i) => (i ? f : one(0, 3, { turn: .4 })))];
  for (const make of wrong) { answer = {}; const u = await start(); assert.equal((await go(u, make)).error, 'moves', make.toString()); assert.equal((await me(u)).status, 'needs_selfie'); assert.equal((await as(u)('selfie', { image: STRIP })).error, 'challenge'); } // each try has new moves
  const tilted = g => good(g).map(f => { const [a, b, n] = f.Landmarks, m = { x: (a.X + b.X) / 2 * 1440, y: 256 }, turn = p => { const x = p.X * 1440 - m.x, y = p.Y * 640 - m.y, c = Math.cos(.35), s = Math.sin(.35); return { ...p, X: (m.x + x * c - y * s) / 1440, Y: (m.y + x * s + y * c) / 640 }; }; return { ...f, Landmarks: [a, b, n].map(turn) }; });
  answer = {}; assert.equal((await go(await start(), tilted)).status, 'verified'); // a tilted head is no turned head
});
test('the third time the moves are not seen, the team looks', async () => {
  const u = await start(); answer = {}; for (let i = 0; i < 2; i++) assert.equal((await go(u, () => [])).error, 'moves'); assert.equal((await go(u, () => [])).status, 'pending'); const p = await row(u); assert.deepEqual(p.said.why, ['moves']); assert.equal(p.image, STRIP); assert.match(p.gesture, /^front,/);
});
test('whatever is not clear goes to the team, and nobody is refused by a machine', async () => {
  for (const [why, more, extra] of [['young', { age: [16, 24] }], ['young', { age: [18, 28] }], ['sex', { sex: 'Male' }], ['same', {}, { same: 2 }], ['bad', {}, { bad: [{ Name: 'Explicit', Confidence: 90 }] }]]) {
    const u = await start(); answer = { ...extra }; const r = await go(u, g => good(g, more)); assert.equal(r.status, 'pending', why); assert.equal(r.said, undefined); assert.deepEqual((await row(u)).said.why, [why]); // the person is told nothing about it
  }
  const x = await start('x'); answer = {}; assert.equal((await go(x, g => good(g, { sex: 'Male' }))).status, 'verified'); // who gave no answer is not compared
});
test('an answer that does not fit can be taken away by the team, and by nobody else', async () => {
  const u = await start('f'); answer = {}; await go(u, g => good(g, { sex: 'Male' })); const p = await row(u); await admin('decide', { id: p.id, at: p.at, action: 'approve', sex: false }); const r = await me(u); assert.equal(r.status, 'verified'); assert.equal(r.gender, 'x'); assert.equal((await as(u)('profile', { gender: 'f' })).error, 'gender_set');
});
test('a picture that is not surely the same person waits for the team, the person does not', async () => {
  for (const [why, extra] of [['pic_same', { picture: [one(0, 1)], fits: 1 }], ['pic_one', { picture: [] }], ['pic_young', { picture: [one(0, 1, { age: [14, 20] })] }]]) {
    const u = await start('f', FACE); answer = extra; const r = await go(u); assert.equal(r.status, 'verified'); assert.equal(r.face.wait, true); assert.equal(r.face.at, 0); const p = await row(u); assert.equal(p.kind, 'face'); assert.equal(p.image, STRIP); assert.deepEqual(p.said.why, [why]);
  }
});
test('a new picture later, and a selfie that somebody from the team looks at instead of Amazon', async () => {
  const u = await start(); answer = {}; await go(u); answer = { picture: [one(0, 1)] }; const { gesture } = await as(u)('challenge', { photo: true, lang: 'en' }); answer.strip = good(gesture); const r = await as(u)('face', { image: FACE, selfie: STRIP }); assert.ok(r.face.at > 0 && !r.face.wait);
  const v = await start(); asked.length = 0; const c = await as(v)('challenge', { ...AGREE, person: true }); assert.ok(!c.gesture.includes(',')); assert.equal((await as(v)('selfie', { image: PHOTO })).status, 'pending'); assert.equal(asked.length, 0);
});
test('the answer woman or man comes before the selfie, and the photo has to be the joined one', async () => {
  const u = await login(); await as(u)('birth', { dob: '1995-05-05' }); assert.equal((await as(u)('challenge', AGREE)).error, 'step'); await as(u)('profile', { gender: 'm' }); await as(u)('challenge', AGREE); assert.equal((await as(u)('selfie', { image: PHOTO })).error, 'photo');
});
test('when Amazon does not answer, or the day has had enough checks, the team looks', async () => {
  const u = await start(); down = 'AccessDeniedException'; answer = {}; assert.equal((await go(u)).status, 'pending'); assert.deepEqual((await row(u)).said.why, ['off']); down = '';
  const { q, count } = await import('../lib/store.js'); count('faces', 60); asked.length = 0; const v = await start(); assert.equal((await go(v)).status, 'pending'); assert.equal(asked.length, 0); assert.ok((await admin('queue')).amazon >= 60); q("DELETE FROM totals WHERE what='faces'").run(); // a new day for the tests below
});
test('somebody who was paused or reported is always looked at by the team, whatever Amazon says', async () => {
  const { q, setStatus } = await import('../lib/store.js'), id = u => q('SELECT id FROM users WHERE name=?').get(u.name).id, bans = () => q('SELECT count(*) n FROM bans').get().n;
  for (const p of (await admin('queue')).pending) await admin('decide', { id: p.id, action: p.kind === 'face' ? 'face' : 'approve', face: false, faceAt: p.faceAt }); // the desk shows twelve at a time
  const u = await start(); answer = {}; await go(u); setStatus(id(u), 'suspended', 'minor'); const before = bans(); await admin('decide', { id: id(u), action: 'recheck' }); assert.equal((await go(u)).status, 'pending'); assert.equal(bans(), before); assert.ok((await row(u)).said.why.includes('told'));
  await admin('decide', { id: id(u), action: 'retry' }); assert.equal((await me(u)).status, 'needs_selfie'); assert.equal((await go(u)).status, 'pending'); // also after asking for a new photo
  const p = await row(u); await admin('decide', { id: p.id, at: p.at, action: 'approve' }); assert.equal((await me(u)).status, 'verified'); assert.equal(bans(), before - 1);
  const v = await start(); q("INSERT INTO reports(reporter,target,reason,at) VALUES('x',?,'nudity',?)").run(id(v), Date.now()); assert.equal((await go(v)).status, 'pending'); assert.deepEqual((await row(v)).told, ['nudity']);
});
test('a new picture of somebody who was reported waits for the team, even when Amazon says yes', async () => {
  const { q } = await import('../lib/store.js'), id = u => q('SELECT id FROM users WHERE name=?').get(u.name).id, send = async u => { const { gesture } = await as(u)('challenge', { photo: true, lang: 'en' }); answer.strip = good(gesture); return as(u)('face', { image: FACE, selfie: STRIP }); };
  const u = await start(); answer = {}; await go(u); q("INSERT INTO reports(reporter,target,reason,at) VALUES('x',?,'fake',?)").run(id(u), Date.now()); answer = { picture: [one(0, 1)] }; const r = await send(u); assert.ok(r.face.wait && !r.face.at);
  const p = await row(u); assert.equal(p.kind, 'face'); assert.ok(p.image && p.face); assert.deepEqual([p.told, p.said.why], [['fake'], ['told']]);
  await admin('decide', { id: p.id, action: 'face', face: true, faceAt: p.faceAt }); assert.ok((await me(u)).face.at > 0); q('DELETE FROM reports WHERE target=?').run(id(u)); assert.ok(!(await send(u)).face.wait); // without a report it goes by itself
});
test('going back and forth between the two ways of checking does not bring other moves', async () => {
  const u = await start(), ask = person => as(u)('challenge', { ...AGREE, person }).then(r => r.gesture), first = [await ask(false), await ask(true)]; for (let i = 0; i < 30; i++) assert.deepEqual([await ask(false), await ask(true)], first);
  assert.equal((await as(u)('selfie', { image: PHOTO })).status, 'pending'); // the way that was asked for last is the one that counts
});
