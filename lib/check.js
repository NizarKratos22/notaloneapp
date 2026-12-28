// The 18+ check and the profile. The check comes first: new -> needs_selfie -> pending -> verified.
import { randomInt } from 'node:crypto';
import { LANGS, INTERESTS, GENDERS, GESTURES, TERMS_VERSION } from './config.js';
import { q, Fail, getUser, setStatus, paused, watch, ageOn, events, publicMe, agreed, refOf, count, logged, limit } from './store.js';
import * as pictures from './pictures.js';
import * as faces from './faces.js';
import * as passed from './passed.js';
import { hide, show } from './sealed.js';
import { show as unlock } from './messages.js';

const challenges = new Map(), tries = new Map(); // user id -> the gesture for each way of checking and which one was asked for last, and how often Amazon did not see the moves
// The photos that wait for the team: user id -> {image, gesture, at, said}. The database holds them too, encrypted, so that a restart does not lose them.
const selfies = new Map();
const erase = id => { selfies.delete(id); q('DELETE FROM selfies WHERE user_id=?').run(id); };
for (const { user_id, image, gesture, at, said } of q("SELECT s.* FROM selfies s JOIN users u ON u.id=s.user_id WHERE u.status='pending' OR (u.status='verified' AND EXISTS(SELECT 1 FROM pictures p WHERE p.user_id=u.id AND p.state='wait'))").all()) try { selfies.set(user_id, { image: show(image), gesture, at, said: said ? JSON.parse(said) : undefined }); } catch {} // unreadable: the admin key was changed
for (const { user_id } of q('SELECT user_id FROM selfies').all()) if (!selfies.has(user_id)) erase(user_id);
for (const { id } of q("SELECT id FROM users WHERE status='pending'").all()) if (!selfies.has(id)) q("UPDATE users SET status='needs_selfie', note='retake' WHERE id=?").run(id);
// Moves that Amazon looked at stay only as long as people were told, also when a picture still waits. The picture is then judged alone.
export const tidy = () => { for (const [id, s] of selfies) if (s.gesture.includes(',') && s.at < passed.old() && getUser(id)?.status === 'verified') erase(id); };
tidy(); setInterval(tidy, 36e5).unref();
events.on('status', (id, status) => { if (status !== 'pending') erase(id); }); // erased as soon as the team has decided
export const forget = id => { challenges.delete(id); tries.delete(id); erase(id); passed.erase(id); };

const need = (u, ...statuses) => { if (!statuses.includes(u.status)) throw new Fail(409, 'step'); };
const pick = (v, allowed) => [...new Set(Array.isArray(v) ? v : [])].filter(x => allowed.includes(x));
const fresh = u => publicMe(getUser(u.id));

export function birth(user, { dob }) { // the birth date can be given once, so nobody can retry with an older one
  need(user, 'new');
  const age = ageOn(dob); if (!(age >= 0 && age <= 110)) throw new Fail(400, 'dob');
  if (age >= 18) q('UPDATE users SET dob=? WHERE id=?').run(dob, user.id);
  setStatus(user.id, age < 18 ? 'underage' : 'needs_selfie');
  return fresh(user);
}
// Two separate, unticked boxes: the photo, and the rules. Later, for a new profile picture, only the photo. person: they want somebody from the team to look, and not Amazon.
export function challenge(user, { photo, rules, lang, person }) {
  need(user, 'needs_selfie', 'verified'); const later = user.status === 'verified'; if (photo !== true || (rules !== true && !later)) throw new Fail(400, 'terms');
  const amazon = faces.on && person !== true; if (amazon && !later && !user.gender) throw new Fail(409, 'step'); // the answer comes first, because the selfie is compared with it
  for (const what of later ? ['photo'] : ['photo', 'rules', 'privacy']) agreed(user.id, what, TERMS_VERSION, lang); if (amazon) agreed(user.id, 'amazon', TERMS_VERSION, lang);
  const c = challenges.get(user.id) ?? {}, way = amazon ? 'amazon' : 'team'; c.now = way; c[way] ??= amazon ? faces.moves() : GESTURES[randomInt(GESTURES.length)]; challenges.set(user.id, c); // going back and forth does not bring other moves
  return { gesture: c[way] };
}
// Someone who was paused or reported, or whom the team wants to see again, is always looked at by the team, whatever Amazon says.
const known = u => u.note === 'recheck' || paused(u) || !!q('SELECT 1 FROM reports WHERE target=? AND at>?').get(u.id, u.cleared_at ?? 0);
const told = (v, back) => (v && back ? { ...v.said, why: [...v.said?.why ?? [], 'told'] } : v?.said); // the desk says why it did not go by itself
export async function selfie(user, body) {
  need(user, 'needs_selfie'); const s = live(user, body.image), faceAt = pictures.at(user.id, 'wait'), v = await amazon(user, s, faceAt && await pictures.read(user.id, 'wait'), user.gender);
  const back = known(still(user, 'needs_selfie')); if (!v?.ok || back) { keep(user.id, s, told(v, back)); setStatus(user.id, 'pending'); return fresh(user); }
  count('checks'); count('approved'); logged('ai_ok', user.id); setStatus(user.id, 'verified');
  if (faceAt && v.picture && await pictures.accept(user.id, faceAt)) logged('ai_face', user.id); else if (pictures.at(user.id, 'wait')) keep(user.id, s, v.said); // the team still has to compare them
  if (!selfies.has(user.id)) passed.keep(user.id, s, v.said);
  return fresh(user);
}
function live(user, image) { // a photo that was just taken, with the gesture we asked for
  const c = challenges.get(user.id), gesture = c?.[c.now]; if (!gesture) throw new Fail(409, 'challenge');
  if (!pictures.isJpeg(image, 7e5) || (gesture.includes(',') && !faces.isStrip(image))) throw new Fail(400, 'photo');
  delete c[c.now]; return { image, gesture, at: Date.now() };
}
function keep(id, { image, gesture, at }, said) { selfies.set(id, { image, gesture, at, said }); q('INSERT OR REPLACE INTO selfies(user_id,image,gesture,at,said) VALUES(?,?,?,?,?)').run(id, hide(image), gesture, at, said ? JSON.stringify(said) : null); }
async function amazon(user, { image, gesture }, picture, gender) { // null: this photo is for the team
  if (!gesture.includes(',')) return null;
  const v = await faces.look({ id: user.id, strip: image, gesture, gender, picture }), n = (tries.get(user.id) ?? 0) + 1;
  if (v.again && n <= 2) { tries.set(user.id, n); throw new Fail(409, 'moves'); } // the third time somebody looks at it
  tries.delete(user.id); return v;
}
const still = (user, status) => { const u = getUser(user.id); if (!u) throw new Fail(401, 'signin'); need(u, status); return u; }; // a lot can happen while Amazon looks
// Before the selfie Amazon said yes to goes away or is replaced: when nobody from the team has seen it yet, it moves to the list on the desk.
const unseen = id => { const s = selfies.get(id), l = q("SELECT what,at FROM desk_log WHERE user_id=? AND what IN ('ai_ok','ai_fine','approve','open') ORDER BY id DESC").get(id); if (s && !passed.at(id) && l?.what === 'ai_ok' && l.at >= s.at) passed.keep(id, s, s.said); };
// The profile picture. While the 18+ check waits, it is looked at together with that selfie. Later the selfie is gone, so a new one shows that this is the same person.
export async function face(user, { image, selfie, remove }) {
  if (remove === true) {
    if (user.status === 'verified') unseen(user.id); pictures.drop(user.id, 'ok', 'wait', 'no'); if (user.status === 'verified') erase(user.id); return fresh(user);
  } // always possible, also while the account is paused
  need(user, ...(faces.on ? ['needs_selfie'] : []), 'pending', 'verified'); // Amazon looks at it together with the selfie, so it is asked for before
  limit('face:' + user.id, 12, 36e5); pictures.checked(image); let s, v, back, at = Date.now();
  if (user.status === 'verified') { s = live(user, selfie); v = await amazon(user, s, image); back = known(still(user, 'verified')); at = s.at; unseen(user.id); }
  pictures.drop(user.id, 'no'); pictures.put(user.id, 'wait', image, at);
  if (v?.picture && !back && await pictures.accept(user.id, at)) { erase(user.id); passed.keep(user.id, s, v.said); logged('ai_face', user.id); } else if (s) keep(user.id, s, told(v, back));
  return fresh(user);
}
// One question at a time: whatever is sent is saved. Gender is set once, because other people pay to filter by it.
export function profile(user, b) {
  need(user, 'needs_selfie', 'pending', 'verified');
  const set = {};
  if ('name' in b) { set.name = String(b.name ?? '').replace(/\s+/g, ' ').trim(); if (set.name.length < 2 || set.name.length > 24) throw new Fail(400, 'name'); }
  if ('gender' in b) { if (!GENDERS.includes(b.gender)) throw new Fail(400, 'gender'); if (user.gender && user.gender !== b.gender) throw new Fail(409, 'gender_set'); set.gender = b.gender; }
  if ('langs' in b) { const v = pick(b.langs, LANGS); if (!v.length) throw new Fail(400, 'lang'); set.langs = JSON.stringify(v); }
  if ('interests' in b) set.interests = JSON.stringify(pick(b.interests, INTERESTS));
  for (const [k, v] of Object.entries(set)) q(`UPDATE users SET ${k}=? WHERE id=?`).run(v, user.id); // k is one of the four names above
  return fresh(user);
}

/* ---------- review desk ---------- */
export const waiting = () => q("SELECT count(*) n FROM users WHERE status='pending'").get().n + pictures.waiting().length;
// kind 'age' is the 18+ check, with the profile picture if there is one already, also one that Amazon accepted before a new check. kind 'face' is a profile picture that came later.
export async function queue(have = '') { // have: what the desk already shows. The photos are heavy and it asks every 3 seconds, so they are sent once.
  const seen = new Set(String(have).split(',')), list = [...q("SELECT id FROM users WHERE status='pending'").all().map(({ id }) => ({ id, kind: 'age', at: selfies.get(id)?.at })), ...pictures.waiting().map(p => ({ ...p, kind: 'face' }))].sort((a, b) => a.at - b.at).slice(0, 12);
  return { waiting: waiting(), amazon: faces.on ? faces.today() : null, last: passed.last(), pending: (await Promise.all(list.map(async p => {
    const state = p.kind === 'age' && !pictures.at(p.id, 'wait') ? 'ok' : 'wait'; let faceAt = pictures.at(p.id, state); const old = seen.has(`${p.id}${p.at}.${faceAt}`), face = !old && faceAt ? await pictures.read(p.id, state) : null, u = getUser(p.id), s = selfies.get(p.id);
    if (faceAt && !old && !face) { if (p.kind === 'face') return null; faceAt = 0; } // it could not be read just now: nobody may decide about a picture they do not see. The next look asks again
    return u && { ...p, name: u.name, age: ageOn(u.dob), gender: u.gender, told: q('SELECT DISTINCT reason FROM reports WHERE target=?').all(u.id).map(r => r.reason), gesture: s?.gesture, said: s?.said, faceAt, ...(!old && { image: s?.image, face }) };
  }))).filter(Boolean) };
}
export const reports = () => ({
  suspended: q("SELECT id,name,email,note FROM users WHERE status='suspended'").all().map(u => ({ ...u, ref: refOf(u) })),
  reports: q('SELECT r.id,r.reason,r.at,r.said,u.name target,u.id who,u.status FROM reports r LEFT JOIN users u ON u.id=r.target ORDER BY r.id DESC LIMIT 50').all().map(r => ({ ...r, said: r.said ? unlock(r.said) : null })),
});
// How long people wait for the team, and what it decided.
const checked = (u, what) => { const s = selfies.get(u.id); if (s) { count('checks'); count('check_seconds', (Date.now() - s.at) / 1000); } if (what) count(what); };
export const canPause = u => !['suspended', 'underage'].includes(u.status);
export const canOpen = u => u.status === 'suspended' && !!u.verified_at && ['team', 'many'].includes(u.note); // someone who may be under 18 always does the check again
const again = (u, at, faceAt) => u.status === 'verified' && (at ? passed.at(u.id) === at : faceAt > 0 && pictures.at(u.id, 'ok') === faceAt); // the team looks at someone Amazon let in, and this is what it saw
export async function decide({ id, action, at, face, faceAt, sex }) { // face: what was decided about the picture faceAt, true or false. sex false: the answer woman or man does not fit the photo
  const u = getUser(String(id ?? '')); if (!u) throw new Fail(404, 'no_user');
  if (action === 'face') { // the profile picture alone, now or when someone looks at the account later
    if (!(face === true ? await pictures.accept(u.id, faceAt) : pictures.refuse(u.id, faceAt))) throw new Fail(409, 'stale');
    if (u.status !== 'pending' && !pictures.at(u.id, 'wait')) erase(u.id); logged(face === true ? 'face_ok' : 'face_no', u.id); return { ok: true };
  }
  if (at && selfies.get(u.id)?.at !== at && passed.at(u.id) !== at) throw new Fail(409, 'stale'); // another photo than the one that was looked at
  if (action === 'approve' && u.status === 'pending') { checked(u, 'approved'); if (sex === false && u.gender && u.gender !== 'x') { q("UPDATE users SET gender='x' WHERE id=?").run(u.id); logged('sex_off', u.id); } setStatus(u.id, 'verified'); if (face !== undefined && faceAt) await decide({ id, action: 'face', face, faceAt }).catch(() => {}); } // a picture that was changed meanwhile waits for its own look
  else if (action === 'retry' && u.status === 'pending') { checked(u, 'retried'); setStatus(u.id, 'needs_selfie', 'unclear'); }
  else if (action === 'ai_fine' && again(u, at, faceAt)) passed.erase(u.id);
  else if (action === 'underage' && (u.status === 'pending' ? !faceAt : again(u, at, faceAt))) { checked(u); setStatus(u.id, 'underage'); }
  else if (action === 'recheck' && (u.status === 'suspended' || again(u, at, faceAt))) { if (u.status === 'verified') watch(u); setStatus(u.id, u.dob ? 'needs_selfie' : 'new', 'recheck'); }
  else if (action === 'pause' && canPause(u)) setStatus(u.id, 'suspended', 'team');
  else if (action === 'open' && canOpen(u)) setStatus(u.id, 'verified');
  else throw new Fail(409, 'stale');
  logged(action, u.id);
  return { ok: true };
}
