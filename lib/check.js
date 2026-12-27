// The 18+ check and the profile. The check comes first: new -> needs_selfie -> pending -> verified.
import { randomInt } from 'node:crypto';
import { LANGS, INTERESTS, GENDERS, GESTURES, TERMS_VERSION } from './config.js';
import { q, Fail, getUser, setStatus, ageOn, events, publicMe, agreed, refOf, count, logged } from './store.js';

const challenges = new Map(); // user id -> gesture
const selfies = new Map();    // user id -> {image, gesture, at}, in memory only
events.on('status', (id, status) => { if (status !== 'pending') selfies.delete(id); }); // erased as soon as there is a decision
export const forget = id => { challenges.delete(id); selfies.delete(id); };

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
export function challenge(user, { photo, rules, lang }) { // two separate, unticked boxes: the photo, and the rules
  need(user, 'needs_selfie'); if (photo !== true || rules !== true) throw new Fail(400, 'terms');
  agreed(user.id, 'photo', TERMS_VERSION, lang); agreed(user.id, 'rules', TERMS_VERSION, lang); agreed(user.id, 'privacy', TERMS_VERSION, lang);
  if (!challenges.has(user.id)) challenges.set(user.id, GESTURES[randomInt(GESTURES.length)]);
  return { gesture: challenges.get(user.id) };
}
export function selfie(user, body) {
  need(user, 'needs_selfie');
  const gesture = challenges.get(user.id), image = String(body.image ?? '');
  if (!gesture) throw new Fail(409, 'challenge');
  if (image.length < 200 || image.length > 7e5 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(image)) throw new Fail(400, 'photo');
  challenges.delete(user.id); selfies.set(user.id, { image, gesture, at: Date.now() });
  setStatus(user.id, 'pending');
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
export const queue = () => ({
  waiting: q("SELECT count(*) n FROM users WHERE status='pending'").get().n,
  pending: q("SELECT id,name,dob FROM users WHERE status='pending'").all().map(u => ({ id: u.id, name: u.name, age: ageOn(u.dob), told: q('SELECT DISTINCT reason FROM reports WHERE target=?').all(u.id).map(r => r.reason), ...selfies.get(u.id) }))
    .sort((a, b) => a.at - b.at).slice(0, 12), // the photos are heavy and the desk asks every 3 seconds
});
export const reports = () => ({
  suspended: q("SELECT id,name,email,note FROM users WHERE status='suspended'").all().map(u => ({ ...u, ref: refOf(u) })),
  reports: q('SELECT r.id,r.reason,r.at,u.name target,u.id who,u.status FROM reports r LEFT JOIN users u ON u.id=r.target ORDER BY r.id DESC LIMIT 50').all(),
});
// How long people wait for the team, and what it decided.
const checked = (u, what) => { const s = selfies.get(u.id); if (s) { count('checks'); count('check_seconds', (Date.now() - s.at) / 1000); } if (what) count(what); };
export const canPause = u => !['suspended', 'underage'].includes(u.status);
export const canOpen = u => u.status === 'suspended' && !!u.verified_at && ['team', 'many'].includes(u.note); // someone who may be under 18 always does the check again
export function decide({ id, action, at }) {
  const u = getUser(String(id ?? '')); if (!u) throw new Fail(404, 'no_user');
  if (at && selfies.get(u.id)?.at !== at) throw new Fail(409, 'stale'); // another photo than the one that was looked at
  if (action === 'approve' && u.status === 'pending') { checked(u, 'approved'); setStatus(u.id, 'verified'); }
  else if (action === 'retry' && u.status === 'pending') { checked(u, 'retried'); setStatus(u.id, 'needs_selfie', 'unclear'); }
  else if (action === 'underage' && u.status === 'pending') { checked(u); setStatus(u.id, 'underage'); }
  else if (action === 'recheck' && u.status === 'suspended') setStatus(u.id, u.dob ? 'needs_selfie' : 'new', 'recheck');
  else if (action === 'pause' && canPause(u)) setStatus(u.id, 'suspended', 'team');
  else if (action === 'open' && canOpen(u)) setStatus(u.id, 'verified');
  else throw new Fail(409, 'stale');
  logged(action, u.id);
  return { ok: true };
}
