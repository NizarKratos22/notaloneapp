import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// A pretend Amazon, with answers shaped like the ones in its documentation.
const asked = [], seen = {}; let answer = {}, down = '', cut = 0;
const amazon = http.createServer(async (rq, res) => {
  const parts = []; for await (const c of rq) parts.push(c); const body = Buffer.concat(parts).toString(), what = rq.headers['x-amz-target']?.split('.')[1], b = JSON.parse(body), send = (v, code = 200) => res.writeHead(code).end(JSON.stringify(v));
  const { sign } = await import('../lib/faces.js'), { authorization, ...h } = sign({ id: 'AKID', secret: 'secret', region: 'eu-west-1', service: 'rekognition', body, at: new Date(rq.headers['x-amz-date'].replace(/(....)(..)(..)T(..)(..)(..)Z/, '$1-$2-$3T$4:$5:$6Z')), headers: { host: rq.headers.host, 'content-type': rq.headers['content-type'], 'x-amz-target': rq.headers['x-amz-target'] } });
  if (authorization !== rq.headers.authorization) return send({ __type: 'InvalidSignatureException', message: 'no' }, 400);
  if (b.Image?.Bytes === 'AAAA') return send({ __type: 'com.amazonaws.rekognition#InvalidImageFormatException', message: 'no' }, 400);
  if (cut-- > 0) return rq.socket.destroy(); asked.push(what); if (down) return send({ __type: down }, 400); const strip = Buffer.from(b.Image?.Bytes ?? b.SourceImage.Bytes, 'base64').includes('strip');
  if (what === 'DetectFaces') return send({ FaceDetails: strip ? answer.strip : answer.picture ?? [] }); if (what === 'DetectModerationLabels') return send({ ModerationLabels: answer.bad ?? [] });
  if (what === 'CompareFaces') return send({ FaceMatches: Array(strip ? answer.same ?? 3 : answer.fits ?? 3).fill({ Similarity: 99.5 }) });
});
await new Promise(r => amazon.listen(0, '127.0.0.1', r)); amazon.unref();
Object.assign(process.env, { FACES_URL: `http://127.0.0.1:${amazon.address().port}/`, AWS_ACCESS_KEY_ID: ' AKID\n', AWS_SECRET_ACCESS_KEY: 'secret', FACE_CHECKS_A_DAY: '100', TRUST_PROXY: '1' });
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
test('a clear adult who follows the moves comes in at once, and waits for nobody', async () => {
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
test('a clear adult does not wait because of a turned head, a summer top or one photo that looks younger', async () => {
  const aged = (...ages) => g => good(g).map((f, i) => ({ ...f, AgeRange: { Low: ages[i][0], High: ages[i][1] } })), top = [{ Name: 'Swimwear or Underwear', ParentName: '', TaxonomyLevel: 1 }, { Name: 'Female Swimwear or Underwear', ParentName: 'Swimwear or Underwear', TaxonomyLevel: 2 }];
  const covered = g => good(g).map((f, i) => (/left|right/.test(g.split(',')[i]) ? { ...f, Confidence: 96, FaceOccluded: { Value: true, Confidence: 97 } } : f)), little = g => good(g).map((f, i) => { const m = g.split(',')[i]; return /left|right/.test(m) ? one(i, 3, { turn: m === 'left' ? .17 : -.17, yaw: 22 }) : f; });
  for (const [what, make, extra] of [['turned faces called covered', covered], ['turned a little', little], ['one younger photo', aged([24, 32], [20, 28], [24, 34])], ['a summer top', good, { bad: top }]]) { const u = await start(); answer = { ...extra }; assert.equal((await go(u, make)).status, 'verified', what); }
  const nude = [{ Name: 'Explicit', ParentName: '' }, { Name: 'Explicit Nudity', ParentName: 'Explicit' }];
  for (const [why, make, extra] of [['young', aged([20, 28], [26, 36], [26, 36])], ['young', aged([22, 29], [19, 27], [19, 27])], ['young', aged([30, 38], [30, 38], [17, 25])], ['young', aged([18, 26], [18, 26], [18, 26])], ['bad', good, { bad: [...top, ...nude] }], ['bad', good, { bad: [{ Name: 'Something new', ParentName: '' }] }]]) { const u = await start(); answer = { ...extra }; assert.equal((await go(u, make)).status, 'pending', make + why); const p = await row(u); assert.deepEqual(p.said.why, [why]); await admin('decide', { id: p.id, at: p.at, action: 'approve' }); }
});
test('a line to Amazon that breaks once is tried again, and nobody waits for that', async () => {
  const u = await start(); answer = {}; cut = 1; assert.equal((await go(u)).status, 'verified'); const v = await start(); cut = 2; assert.equal((await go(v)).status, 'pending'); cut = 0; const p = await row(v); assert.deepEqual(p.said.why, ['off']); await admin('decide', { id: p.id, at: p.at, action: 'approve' });
});
test('an answer that does not fit can be taken away by the team, and by nobody else', async () => {
  const u = await start('f'); answer = {}; await go(u, g => good(g, { sex: 'Male' })); const p = await row(u); await admin('decide', { id: p.id, at: p.at, action: 'approve', sex: false }); const r = await me(u); assert.equal(r.status, 'verified'); assert.equal(r.gender, 'x'); assert.equal((await as(u)('profile', { gender: 'f' })).error, 'gender_set');
});
test('a picture that is not surely the same person waits for the team, the person does not', async () => {
  for (const [why, extra] of [['pic_same', { picture: [one(0, 1)], fits: 1 }], ['pic_one', { picture: [] }], ['pic_young', { picture: [one(0, 1, { age: [14, 20] })] }], ['pic_young', { picture: [one(0, 1, { age: [17, 27] })] }], ['pic_bad', { picture: [one(0, 1)], bad: [{ Name: 'Swimwear or Underwear', ParentName: '' }] }]]) {
    const u = await start('f', FACE); answer = extra; const r = await go(u); assert.equal(r.status, 'verified'); assert.equal(r.face.wait, true); assert.equal(r.face.at, 0); const p = await row(u); assert.equal(p.kind, 'face'); assert.equal(p.image, STRIP); assert.deepEqual(p.said.why, [why]); if (/bad|young/.test(why)) await admin('decide', { id: p.id, action: 'face', face: true, faceAt: p.faceAt });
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
  const { q, count } = await import('../lib/store.js'); count('faces', 100); asked.length = 0; const v = await start(); assert.equal((await go(v)).status, 'pending'); assert.equal(asked.length, 0); assert.ok((await admin('queue')).amazon >= 60); q("DELETE FROM totals WHERE what='faces'").run(); // a new day for the tests below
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

/* ---------- the people Amazon let in ---------- */
const db = async () => { const { q } = await import('../lib/store.js'); return { q, id: u => q('SELECT id FROM users WHERE name=?').get(u.name).id }; }, seenBy = async u => { const { id } = await db(); return (await admin('passed')).people.find(p => p.id === id(u)); };
test('the team sees whom Amazon let in, with the selfie, the picture and the guess, and nobody can read the selfie in the database', async () => {
  const { q, id } = await db(), u = await start('f', FACE); answer = { picture: [one(0, 1)] }; await go(u); const { people, days, last, total } = await admin('passed'), p = people[0]; assert.equal(p.id, id(u)); assert.equal(p.image, STRIP); assert.equal(p.face, FACE); assert.ok(p.faceAt > 0); assert.deepEqual([p.name, p.gender, p.said.age, p.lost, days], [u.name, 'f', [26, 34], false, 7]); assert.ok(p.age >= 31 && total >= 1 && last >= p.at);
  assert.equal(JSON.stringify(people).includes('example.test'), false); assert.equal((await admin('queue')).last, last); const kept = q('SELECT image FROM passed WHERE user_id=?').get(id(u)).image; assert.ok(!Buffer.from(kept, 'base64').includes('strip')); assert.equal((await req('/api/admin/passed')).code, 401);
  await admin('decide', { id: p.id, at: p.at, action: 'ai_fine' }); assert.equal(await seenBy(u), undefined); assert.equal(q('SELECT count(*) n FROM passed WHERE user_id=?').get(id(u)).n, 0); assert.equal((await me(u)).status, 'verified'); assert.ok((await me(u)).face.at > 0); assert.equal((await admin('person', { id: p.id })).log[0].what, 'ai_fine');
  assert.equal((await admin('decide', { id: p.id, at: p.at, action: 'ai_fine' })).error, 'stale'); // pressed twice
});
test('a selfie of somebody Amazon let in is gone after some days, with the account, and when the account stops', async () => {
  const { q, id } = await db(), { tidy } = await import('../lib/passed.js'), { setStatus } = await import('../lib/store.js'), rows = u => q('SELECT count(*) n FROM passed WHERE user_id=?').get(u).n, make = async picture => { const u = await start('f', picture); answer = { picture: [one(0, 1)] }; await go(u); u.id = id(u); assert.equal(rows(u.id), 1); return u; };
  const [a, b, c, d] = [await make(), await make(), await make(), await make(FACE)], back = (u, days) => q('UPDATE passed SET at=at-? WHERE user_id=?').run(days * 864e5, u.id);
  back(a, 5.9); back(d, 6.1); tidy(); /* a day before the promised seven, because a free host sleeps */ assert.equal(rows(a.id), 1); assert.equal(rows(d.id), 0); const p = await seenBy(d); assert.equal(p.image, null); assert.equal(p.face, FACE); // the picture is still there to look at
  assert.equal((await admin('decide', { id: d.id, faceAt: p.faceAt + 1, action: 'ai_fine' })).error, 'stale'); await admin('decide', { id: d.id, faceAt: p.faceAt, action: 'ai_fine' }); assert.equal(await seenBy(d), undefined);
  await as(b)('delete', {}); assert.equal(rows(b.id), 0); setStatus(c.id, 'suspended', 'team'); assert.equal(rows(c.id), 0);
});
test('the team can ask for a new check, and then decides itself until it says yes', async () => {
  const { q, id } = await db(), u = await start(); answer = {}; await go(u); const p = await seenBy(u); assert.equal((await admin('decide', { id: p.id, action: 'recheck' })).error, 'stale'); // only from what was looked at
  await admin('decide', { id: p.id, at: p.at, action: 'recheck' }); let m = await me(u); assert.deepEqual([m.status, m.note], ['needs_selfie', 'recheck']); assert.equal(await seenBy(u), undefined);
  assert.equal((await go(u)).status, 'pending'); await admin('decide', { id: p.id, action: 'retry' }); assert.equal((await me(u)).note, 'unclear'); assert.equal((await go(u)).status, 'pending'); // Amazon would say yes, also after asking for a better photo
  await admin('decide', { id: p.id, action: 'approve' }); assert.equal((await me(u)).status, 'verified'); answer = { picture: [one(0, 1)] }; const { gesture } = await as(u)('challenge', { photo: true, lang: 'en' }); answer.strip = good(gesture); assert.ok((await as(u)('face', { image: FACE, selfie: STRIP })).face.at > 0); assert.equal((await seenBy(u)).face, FACE);
  assert.equal(q("SELECT count(*) n FROM gem_moves WHERE user_id=? AND why='welcome'").get(id(u)).n <= 1, true);
});
test('somebody who looks under 18 is closed from the list, and only from what was looked at', async () => {
  const { q, id } = await db(), u = await start('f', FACE); answer = { picture: [one(0, 1)] }; await go(u); const p = await seenBy(u); for (const more of [{}, { at: p.at - 1 }, { faceAt: 5 }]) assert.equal((await admin('decide', { id: p.id, action: 'underage', ...more })).error, 'stale'); assert.equal((await me(u)).status, 'verified');
  await admin('decide', { id: p.id, at: p.at, faceAt: p.faceAt, action: 'underage' }); assert.equal((await me(u)).status, 'underage'); assert.equal(q('SELECT (SELECT count(*) FROM passed WHERE user_id=?1)+(SELECT count(*) FROM pictures WHERE user_id=?1) n').get(id(u)).n, 0); assert.equal(await seenBy(u), undefined);
  const v = await start('f', FACE); await go(v); const w = await seenBy(v); await admin('decide', { id: w.id, action: 'face', face: false, faceAt: w.faceAt }); const left = await seenBy(v); assert.deepEqual([left.face, left.faceAt, left.image], [null, 0, STRIP]); // the picture alone was not right
});
test('the list comes in parts, and holds only the last selfies', async () => {
  const { q } = await db(), { keep } = await import('../lib/passed.js'), now = Date.now(); q('DELETE FROM passed').run(); q("DELETE FROM desk_log WHERE what='ai_face'").run();
  for (let i = 0; i < 305; i++) { q("INSERT INTO users(id,name,dob,status,made_at) VALUES(?,?,'1990-01-01','verified',1)").run('many' + i, 'Many ' + i); keep('many' + i, { image: PHOTO, gesture: 'front', at: now + i }, null); if (i % 20 === 0) await new Promise(r => setImmediate(r)); } // on a busy computer this takes seconds, and an open connection must not time out meanwhile
  assert.equal(q('SELECT count(*) n FROM passed').get().n, 300); let v = await admin('passed'); assert.equal(v.total, 300); const all = []; for (let i = 0; i < 50; i++) { all.push(...v.people.map(p => p.name)); if (!v.more) break; v = await admin('passed?before=' + v.people.at(-1).sort); }
  assert.equal(new Set(all).size, 300); assert.equal(all.length, 300); assert.deepEqual([all[0], all[299]], ['Many 304', 'Many 5']);
});
test('what people agree to names the days that are true', async () => {
  const { SELFIE_DAYS } = await import('../lib/config.js'), { readFileSync } = await import('node:fs'); for (const l of ['en', 'fr', 'ar', 'tn']) { const x = JSON.parse(readFileSync(new URL(`../public/i18n/${l}.json`, import.meta.url), 'utf8')); for (const k of ['s3_p', 'selfie_ai', 'agree_ai', 'agree_pic_ai']) assert.deepEqual(x[k].match(/\d+/g), [String(SELFIE_DAYS)], l + k); }
});
test('who deletes the account after "a new check" and comes back still waits for the team, until it says yes', async () => {
  const { q, id } = await db(), bans = () => q("SELECT count(*) n FROM bans WHERE reason='new'").get().n, u = await start(); answer = {}; await go(u); const p = await seenBy(u), before = bans(); await admin('decide', { id: p.id, at: p.at, action: 'recheck' }); assert.ok(bans() > before); await as(u)('delete', {});
  const back = await login(u.email), it = as(back); assert.equal((await it('me')).status, 'new'); back.name = u.name; await it('birth', { dob: '1985-01-01' }); await it('profile', { gender: 'f', name: u.name }); assert.equal((await go(back)).status, 'pending'); assert.ok((await row(back)).said.why.includes('told'));
  await admin('decide', { id: id(back), action: 'approve' }); assert.equal(bans(), before); assert.equal((await me(back)).status, 'verified');
});
test('a selfie does not stay longer because the picture still waits, and taking the picture back does not hide anybody', async () => {
  const { q, id } = await db(), C = await import('../lib/check.js'), n = (t, u) => q(`SELECT count(*) n FROM ${t} WHERE user_id=?`).get(id(u)).n, wait = async () => { const u = await start('f', FACE); answer = { picture: [one(0, 1)], fits: 1 }; assert.equal((await go(u)).face.wait, true); assert.deepEqual([n('selfies', u), n('passed', u)], [1, 0]); return u; };
  const u = await wait(); await as(u)('face', { remove: true }); assert.deepEqual([n('selfies', u), n('passed', u)], [0, 1]); const p = await seenBy(u); assert.equal(p.image, STRIP); await admin('decide', { id: p.id, at: p.at, action: 'ai_fine' }); // once it was looked at, a later one is only erased
  const again = async () => { const { gesture } = await as(u)('challenge', { photo: true, lang: 'en' }); answer.strip = good(gesture); return as(u)('face', { image: FACE, selfie: STRIP }); }; assert.equal((await again()).face.wait, true); await as(u)('face', { remove: true }); assert.deepEqual([n('selfies', u), n('passed', u)], [0, 0]);
  const v = await wait(), now = Date.now; Date.now = () => now() + 6.1 * 864e5; try { C.tidy(); } finally { Date.now = now; } assert.equal(n('selfies', v), 0); const w = await row(v); assert.equal(w.kind, 'face'); assert.equal(w.image, undefined); assert.equal(w.face, FACE); // the picture is judged alone
});
test('only the selfie Amazon said yes to moves to the list: not a later one, and it does not get lost when it is replaced', async () => {
  const { q, id } = await db(), C = await import('../lib/check.js'), n = u => ['selfies', 'passed'].map(t => q(`SELECT count(*) n FROM ${t} WHERE user_id=?`).get(id(u)).n), ago = u => { q('UPDATE desk_log SET at=at-? WHERE user_id=?').run(20 * 864e5, id(u)); q('DELETE FROM passed WHERE user_id=?').run(id(u)); };
  const u = await start(); answer = {}; await go(u); ago(u); const byTeam = async () => { await as(u)('challenge', { photo: true, lang: 'en', person: true }); return as(u)('face', { image: FACE, selfie: PHOTO }); }; // they chose somebody from the team
  assert.equal((await byTeam()).face.wait, true); assert.deepEqual(n(u), [1, 0]); await as(u)('face', { remove: true }); assert.deepEqual(n(u), [0, 0]);
  await byTeam(); const now = Date.now; Date.now = () => now() + 6.1 * 864e5; try { C.tidy(); } finally { Date.now = now; } assert.deepEqual(n(u), [1, 0]); // the team still needs it to compare
  const v = await start('f', FACE); answer = { picture: [one(0, 1)], fits: 1 }; assert.equal((await go(v)).face.wait, true); assert.deepEqual(n(v), [1, 0]); const first = q('SELECT at FROM selfies WHERE user_id=?').get(id(v)).at;
  const { gesture } = await as(v)('challenge', { photo: true, lang: 'en' }); answer.strip = good(gesture); assert.equal((await as(v)('face', { image: FACE, selfie: STRIP })).face.wait, true); assert.deepEqual(n(v), [1, 1]); await as(v)('face', { remove: true }); assert.deepEqual(n(v), [0, 1]); assert.equal((await seenBy(v)).at, first);
});
test('after "a new check" the team also sees the picture Amazon had accepted', async () => {
  const again = async face => { const u = await start('f', FACE); answer = { picture: [one(0, 1)] }; await go(u); const old = await seenBy(u); assert.equal(old.face, FACE); await admin('decide', { id: old.id, at: old.at, action: 'recheck' }); assert.equal((await go(u)).status, 'pending'); const p = await row(u); assert.deepEqual([p.kind, p.face, p.faceAt], ['age', FACE, old.faceAt]); await admin('decide', { id: p.id, at: p.at, action: 'approve', face, faceAt: p.faceAt }); const m = await me(u); assert.equal(m.status, 'verified'); return m.face; };
  assert.ok((await again(true)).at > 0); assert.equal((await again(false)).at, 0);
});
test('whom the team approved itself does not come back into the list, and an old card closes nobody unseen', async () => {
  const { q, id } = await db(), { tidy } = await import('../lib/passed.js'), u = await start('f', FACE); answer = { picture: [one(0, 1)] }; await go(u); q('UPDATE passed SET at=at-? WHERE user_id=?').run(7 * 864e5, id(u)); tidy(); const old = await seenBy(u); assert.equal(old.at, null); assert.ok(old.faceAt);
  await admin('decide', { id: old.id, faceAt: old.faceAt, action: 'recheck' }); assert.equal((await go(u)).status, 'pending'); assert.equal((await admin('decide', { id: old.id, faceAt: old.faceAt, action: 'underage' })).error, 'stale'); assert.equal((await me(u)).status, 'pending');
  const p = await row(u); await admin('decide', { id: p.id, at: p.at, action: 'approve' }); assert.equal(await seenBy(u), undefined);
});
test('the number that tells about somebody new always grows, also when Amazon answers in another order', async () => {
  const { last, keep } = await import('../lib/passed.js'), a = last(); keep('many9', { image: PHOTO, gesture: 'front', at: 5e12 }, null); const b = last(); keep('many10', { image: PHOTO, gesture: 'front', at: Date.now() - 9e6 }, null); assert.ok(b > a && last() > b);
});
test('without the Amazon keys the kept selfies are erased, and with another admin key they are not kept for nothing', async () => {
  const { q } = await db(), { spawnSync } = await import('node:child_process'), count = () => q('SELECT count(*) n FROM passed').get().n, again = env => spawnSync(process.execPath, ['--no-warnings', '-e', "import('./lib/passed.js').then(async p => { const v = await p.list(); console.log(v.people.length, v.people.filter(x => x.image).length, v.people.filter(x => x.at).length); process.exit(); })"], { cwd: new URL('..', import.meta.url), env: { ...process.env, ...env }, encoding: 'utf8' }).stdout.trim();
  assert.ok(count() > 8); assert.equal(again({}), '8 8 8'); const before = count(); assert.equal(again({ ADMIN_KEY: 'another-key-of-twenty-signs' }), '8 0 0'); assert.equal(count(), before - 8); again({ AWS_ACCESS_KEY_ID: '', AWS_SECRET_ACCESS_KEY: '' }); assert.equal(count(), 0);
});
