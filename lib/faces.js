// Amazon Rekognition looks at the photos first, so that clear cases do not wait for the team: https://docs.aws.amazon.com/rekognition
// It can only say yes. Whatever is not clear goes to the team, and no machine ever refuses or closes anybody.
// It makes cheating harder and is no proof: a good fake video can still follow the moves.
import { createHash, createHmac, randomInt } from 'node:crypto';
import { AWS_ID, AWS_SECRET, AWS_REGION, FACES_URL, FACE_CHECKS } from './config.js';
import { q, count, tunisDay } from './store.js';
import { HEAD, bytes, size } from './pictures.js';

export const on = !!AWS_ID;
export const WIDE = 1440, TALL = 640; // three photos of 480 x 640 next to each other in one picture: one look costs less than three
// First straight, then two moves in an order nobody knows beforehand. At least one of them is a turn, so that one photo can never be enough.
const PAIRS = ['left,right', 'right,left', ...['left', 'right'].flatMap(a => ['mouth', 'smile'].flatMap(b => [`${a},${b}`, `${b},${a}`]))];
export const moves = () => 'front,' + PAIRS[randomInt(PAIRS.length)];
export const isStrip = image => { const s = size(bytes(image)); return s?.w === WIDE && s.h === TALL; };

/* ---------- asking Amazon ---------- */
const sha = x => createHash('sha256').update(x).digest('hex'), mac = (key, x) => createHmac('sha256', key).update(x).digest();
// Amazon's signature, version 4: https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_sigv-create-signed-request.html
export function sign({ id, secret, region, service, headers, body, at = new Date() }) {
  const time = at.toISOString().replace(/[-:]|\.\d+/g, ''), day = time.slice(0, 8), all = { ...headers, 'x-amz-date': time }, names = Object.keys(all).sort(), scope = `${day}/${region}/${service}/aws4_request`;
  const asked = ['POST', '/', '', ...names.map(n => `${n}:${all[n]}`), '', names.join(';'), sha(body)].join('\n');
  const key = [day, region, service, 'aws4_request'].reduce(mac, 'AWS4' + secret), signature = mac(key, ['AWS4-HMAC-SHA256', time, scope, sha(asked)].join('\n')).toString('hex');
  return { ...all, authorization: `AWS4-HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}` };
}
const url = new URL(FACES_URL || `https://rekognition.${AWS_REGION}.amazonaws.com/`);
async function ask(what, input, again = 1) {
  const body = JSON.stringify(input), { host, ...headers } = sign({ id: AWS_ID, secret: AWS_SECRET, region: AWS_REGION, service: 'rekognition', body, headers: { host: url.host, 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': 'RekognitionService.' + what } });
  let r, v; try { r = await fetch(url, { method: 'POST', headers, body, signal: AbortSignal.timeout(7000) }); v = await r.json().catch(() => ({})); } catch (e) { if (again) return ask(what, input, again - 1); throw e; } // a slow line gets a second chance
  if (r.ok) return v;
  const kind = String(v.__type ?? r.status).split(':')[0].split('#').at(-1); // Amazon's pages and its answers do not agree on the numbers, so the name counts
  if (again && /^(Throttling|ProvisionedThroughput|InternalServer)/.test(kind)) { await new Promise(ok => setTimeout(ok, 500)); return ask(what, input, again - 1); }
  throw Object.assign(new Error(kind), { kind });
}
let trouble = null;
function state(e) { // told once in the log, and again when it changes. Never the error itself.
  const what = !e ? '' : /UnrecognizedClient|InvalidClientToken|Signature|MissingAuthentication|ExpiredToken/.test(e.kind) ? 'Amazon does not accept these keys. Check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY'
    : /AccessDenied|NotAuthorized|OptInRequired|SubscriptionRequired/.test(e.kind) ? 'this Amazon user may not use Rekognition. Add the policy from README.md' : e.kind ? `Amazon answered ${e.kind}` : 'Amazon cannot be reached';
  if (what !== trouble) what ? console.error(`Face check: ${what}. Until this works, the team checks everybody.`) : console.log('Face check: ready.'); trouble = what;
}
// Something that is no picture: Amazon only says so when it knows the keys, and it costs nothing.
if (on) ask('DetectFaces', { Image: { Bytes: 'AAAA' } }).then(() => state(), e => state(/^(InvalidImageFormat|InvalidParameter|ImageTooLarge)/.test(e.kind) ? null : e));

/* ---------- what it has to find ---------- */
const img = image => ({ Bytes: image.slice(HEAD.length) }), yes = (x, sure = 80) => x?.Value === true && x.Confidence >= sure;
const area = f => f.BoundingBox.Width * f.BoundingBox.Height;
const main = faces => { const [a, b] = [...faces].sort((x, y) => area(y) - area(x)); return a && !(b && area(b) > area(a) / 4) ? a : null; }; // one person. Small faces far behind do not count.
// aside: the head is turned. Amazon also calls a face covered when it only sees a part of it, and is a little less sure of it. The photo from the front has to show everything.
const clear = (f, { share = 1, least = .15, aside = false } = {}) => f.Confidence >= (aside ? 95 : 99) && f.BoundingBox.Width * share >= least && (aside || !yes(f.FaceOccluded, 90)) && !yes(f.Sunglasses, 90) && !(f.Quality?.Brightness < 20);
// How far the nose stands beside the middle of the eyes, along the line of the eyes, so that a tilted head does not count as a turned one.
// More than 0: towards the right side of the photo, and that is the person's own left. Amazon does not say what the sign of its angle means.
function turned(f, w, h) {
  const [a, b, nose] = ['eyeLeft', 'eyeRight', 'nose'].map(k => { const p = f.Landmarks?.find(l => l.Type === k); return p && { x: p.X * w, y: p.Y * h }; }); if (!a || !b || !nose) return 0;
  const [l, r] = a.x < b.x ? [a, b] : [b, a], far = Math.hypot(r.x - l.x, r.y - l.y) || 1; return ((nose.x - (l.x + r.x) / 2) * (r.x - l.x) + (nose.y - (l.y + r.y) / 2) * (r.y - l.y)) / far ** 2;
}
const DID = {
  front: (f, turn, all) => Math.abs(turn) < .2 && Math.abs(f.Pose.Yaw) < 20 && !(all.includes('mouth') && yes(f.MouthOpen)) && !(all.includes('smile') && yes(f.Smile)),
  left: (f, turn) => turn > .15 && Math.abs(f.Pose.Yaw) > 15, right: (f, turn) => turn < -.15 && Math.abs(f.Pose.Yaw) > 15, mouth: f => yes(f.MouthOpen, 70), smile: f => yes(f.Smile, 70),
};
// Some people of 17 are taken for 25, so nobody near 18 passes without the team: no photo may allow less than 18, and the one from the front and all of them together have to say 25 or more.
// One single photo of a turned or laughing face may say a little less: it is the least exact of them.
const age = f => (f.AgeRange.Low + f.AgeRange.High) / 2, over = f => f.AgeRange.Low >= 18, adult = shown => shown.every(over) && age(shown[0]) >= 25 && shown.reduce((n, f) => n + age(f), 0) / shown.length >= 25;
const OTHER = { f: 'Male', m: 'Female' }; // a guess from looks alone. When it does not fit the answer, a person looks. It never decides.
const LOOK = ['AGE_RANGE', 'GENDER', 'FACE_OCCLUDED', 'MOUTH_OPEN', 'SMILE', 'SUNGLASSES'];
const faces = async image => (await ask('DetectFaces', { Image: img(image), Attributes: LOOK })).FaceDetails ?? [];
// Only the team ever sees the selfies, so a summer top or a cigarette in them is no reason to wait. In a picture that everybody sees, all of it counts. A name that is not known here counts as well.
const FINE = ['Swimwear or Underwear', 'Alcohol', 'Drugs & Tobacco', 'Gambling'];
const decent = async (image, fine = []) => { const all = (await ask('DetectModerationLabels', { Image: img(image), MinConfidence: 60 })).ModerationLabels ?? [], root = (n, i = 0) => { const up = all.find(l => l.Name === n)?.ParentName; return up && i < 5 ? root(up, i + 1) : n; }; return all.every(l => fine.includes(root(l.Name))); };
const alike = async (a, b, least) => (await ask('CompareFaces', { SourceImage: img(a), TargetImage: img(b), SimilarityThreshold: least }).catch(e => { if (/^InvalidParameter/.test(e.kind)) return {}; throw e; })).FaceMatches ?? []; // that is its answer when it finds no face

async function portrait(picture, strip) { // the profile picture: one person, seen well, who does not look under 18, and the person of the selfie. Whether they are an adult is decided by the selfie
  const [found, fine, same] = await Promise.all([faces(picture), decent(picture), alike(picture, strip, 80)]), f = main(found), why = [];
  if (!f || !clear(f, { least: .1 })) why.push('pic_one'); else if (!over(f)) why.push('pic_young');
  if (!fine) why.push('pic_bad'); if (same.length < 2 || same[0].Similarity < 97) why.push('pic_same'); return why;
}

const mine = new Map(); // how many checks each person had today
export const today = () => q('SELECT n FROM totals WHERE day=? AND what=?').get(tunisDay(), 'faces')?.n ?? 0;
function allowed(id) {
  const day = tunisDay(); if (mine.day !== day) { mine.clear(); mine.day = day; }
  const n = mine.get(id) ?? 0; if (n >= 8 || today() >= FACE_CHECKS) return false; mine.set(id, n + 1); count('faces'); return true;
}
// ok: the person may pass. again: the moves were not seen. picture: the profile picture may be shown. said: what the team reads when it has to decide.
export async function look({ id, strip, gesture, gender, picture }) {
  if (!allowed(id)) return { ok: false, said: { why: ['off'] } };
  try {
    const all = gesture.split(','), found = await faces(strip), shown = all.map((_, i) => main(found.filter(f => Math.floor((f.BoundingBox.Left + f.BoundingBox.Width / 2) * all.length) === i))); state();
    if (!shown.every((f, i) => f && clear(f, { share: all.length, aside: /left|right/.test(all[i]) })) || !all.every((m, i) => DID[m](shown[i], turned(shown[i], WIDE, TALL), all))) return { ok: false, again: true, said: { why: ['moves'] } };
    const [same, fine, pic] = await Promise.all([alike(strip, strip, 80), decent(strip, FINE), picture ? portrait(picture, strip) : []]), why = [];
    if (!adult(shown)) why.push('young'); if (same.length < all.length) why.push('same'); if (!fine) why.push('bad');
    if (OTHER[gender] && shown.every(f => f.Gender?.Value === OTHER[gender]) && shown[0].Gender.Confidence >= 95) why.push('sex');
    return { ok: !why.length, picture: !!picture && !why.length && !pic.length, said: { age: [Math.min(...shown.map(f => f.AgeRange.Low)), Math.max(...shown.map(f => f.AgeRange.High))], why: [...why, ...pic] } };
  } catch (e) { state(e); return { ok: false, said: { why: ['off'] } }; }
}
