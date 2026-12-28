// What the desk shows besides the 18+ check: how things go, and the people. The numbers are totals; nobody is counted by name.
import { DEMO } from './config.js';
import { q, DAY, Fail, getUser, tunisDay, ageOn, isVip, refOf, bare } from './store.js';
import { live } from './calls.js';
import { canPause, canOpen, waiting } from './check.js';
import * as pictures from './pictures.js';
import { example } from './example.js';

const vips = () => q('SELECT count(*) n FROM users WHERE vip_until>?').get(Date.now()).n;
export const now = () => ({ demo: DEMO, ...live(), waiting: waiting(), vips: vips(), report: q('SELECT max(id) n FROM reports').get().n ?? 0 });

/* ---------- how things go ---------- */
export const plus = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
const RANGES = { 7: 7, 30: 30, 91: 91, 365: 365 }; // days up to today. The page draws 91 as weeks and 365 as months.
const sum = (days, k) => days.reduce((n, d) => n + d[k], 0);
export function totalsOf(days, first = '') { // one line of numbers for a whole period. An average leaves out the days before Orkali counted anything.
  const counted = Math.max(1, days.filter(d => d.day >= first).length), n = k => sum(days, k), calls = n('calls'), checks = n('checks');
  return { money: n('vip') + n('gems'), joined: n('joined'), approved: n('approved'), active: Math.round(10 * n('active') / counted) / 10, calls, reports: n('reports'), paused: n('paused'), spent: n('spent'), peak: Math.max(...days.map(d => d.peak)), length: calls ? Math.round(n('seconds') / calls) : null, wait: checks ? Math.round(n('check_seconds') / checks) : null };
}
// With very many people this takes a moment, and everybody's calls wait meanwhile. So a slow answer is kept for a hundred times as long as it took.
const kept = new Map();
export function stats(range, sample) {
  const size = RANGES[Object.hasOwn(RANGES, range ?? '') ? range : 30], today = tunisDay(), key = today + size; if (sample) return example(size, today);
  if (kept.get(key)?.until > Date.now()) return kept.get(key).value;
  const t = performance.now(), value = work(size, today), took = performance.now() - t; for (const [k, v] of kept) if (v.until < Date.now()) kept.delete(k); if (took > 200) kept.set(key, { value, until: Date.now() + took * 100 });
  return value;
}
function work(size, today) {
  const from = plus(today, 1 - size), before = plus(from, -size);
  const days = new Map(); for (let i = 0; i < size * 2; i++) days.set(plus(before, i), { day: plus(before, i), joined: 0, approved: 0, active: 0, calls: 0, seconds: 0, reports: 0, paused: 0, spent: 0, peak: 0, checks: 0, check_seconds: 0, vip: 0, gems: 0 });
  const hours = Array(24).fill(0);
  for (const { day, what, n } of q('SELECT day,what,n FROM totals WHERE day>=?').all(before)) { const d = days.get(day); if (!d) continue; if (what in d) d[what] = n; else if (/^h\d\d$/.test(what) && day >= from) hours[Number(what.slice(1))] += n; }
  for (const o of q(`SELECT ${DAY('paid_at')} day, sum(CASE WHEN product LIKE 'vip%' THEN price ELSE 0 END) vip, sum(CASE WHEN product LIKE 'vip%' THEN 0 ELSE price END) gems FROM orders WHERE status='paid' AND ${DAY('paid_at')}>=? GROUP BY day`).all(before)) if (days.has(o.day)) Object.assign(days.get(o.day), { vip: o.vip, gems: o.gems });
  const all = [...days.values()], here = all.slice(size), prev = all.slice(0, size), one = (sql, ...a) => q(sql).get(...a), first = one("SELECT min(day) d FROM totals WHERE what='active'").d ?? today; // not the oldest account: an older database gets its first 'active' day with this version
  const buyers = (a, b) => one(`SELECT count(DISTINCT coalesce(user_id,id)) n FROM orders WHERE status='paid' AND ${DAY('paid_at')} BETWEEN ? AND ?`, a, b).n;
  // How far the people who joined in this period have come. Those who deleted their account are not in it.
  const steps = one(`SELECT count(*) joined, sum(dob IS NOT NULL) adult, sum(EXISTS(SELECT 1 FROM consents c WHERE c.user_id=u.id AND c.what='photo')) photo, sum(verified_at IS NOT NULL) approved, sum(match_day IS NOT NULL) met, sum(EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND o.status='paid')) bought FROM users u WHERE ${DAY('made_at')}>=?`, from);
  const group = (column, pick) => q(`SELECT ${column} v, count(*) n FROM users WHERE status='verified' AND seen_day>=? GROUP BY v`).all(from).reduce((o, { v, n }) => { for (const k of [pick(v)].flat()) if (k) o[k] = (o[k] ?? 0) + n; return o; }, {});
  return {
    days: here, hours, total: { ...totalsOf(here, first), buyers: buyers(from, today) }, prev: first <= before ? { // compared only with a whole period, never with a part of one
      ...totalsOf(prev), buyers: buyers(before, plus(from, -1)) } : null,
    steps: Object.entries(steps).map(([step, n]) => ({ step, n: n ?? 0 })), crowd: one("SELECT count(*) n FROM users WHERE status='verified' AND seen_day>=?", from).n,
    gender: group('gender', v => v), langs: group('langs', v => JSON.parse(v)), ages: group('dob', v => { const a = ageOn(v, today); return a < 25 ? '18-24' : a < 35 ? '25-34' : a < 45 ? '35-44' : a >= 45 ? '45+' : null; }),
    reasons: Object.fromEntries(q(`SELECT reason, count(*) n FROM reports WHERE ${DAY('at')}>=? GROUP BY reason ORDER BY n DESC`).all(from).map(r => [r.reason, r.n])),
    sold: q(`SELECT product, count(*) n, sum(price) money FROM orders WHERE status='paid' AND ${DAY('paid_at')}>=? GROUP BY product ORDER BY money DESC`).all(from),
  };
}

/* ---------- people ---------- */
const STATES = { verified: "status='verified'", check: "status IN ('new','needs_selfie','pending')", suspended: "status='suspended'", underage: "status='underage'", vip: 'vip_until>:now' };
const line = u => ({ id: u.id, ref: refOf(u), name: u.name, email: u.email, status: u.status, note: u.note, joined: u.made_at, seen: u.seen_day, gems: u.gems, vip: isVip(u) ? u.vip_until : 0, told: u.told });
export function people({ find = '', state = '', from = 0 }) {
  const words = bare(String(find).trim()).slice(0, 100), like = '%' + words.replace(/[\\%_]/g, '\\$&') + '%', start = Number.isInteger(from) && from > 0 ? from : 0;
  const where = [Object.hasOwn(STATES, state) ? STATES[state] : '1', words ? "(bare(name) LIKE :like ESCAPE '\\' OR email LIKE :like ESCAPE '\\' OR substr(id,1,8)=:words)" : '1'].join(' AND ');
  const args = { ...(state === 'vip' && { now: Date.now() }), ...(words && { like, words }) };
  const counts = { all: q('SELECT count(*) n FROM users').get().n, ...Object.fromEntries(Object.entries(STATES).map(([k, w]) => [k, q('SELECT count(*) n FROM users WHERE ' + w).get(k === 'vip' ? { now: Date.now() } : {}).n])) };
  return { total: q('SELECT count(*) n FROM users WHERE ' + where).get(args).n, counts, people: q(`SELECT u.*, (SELECT count(DISTINCT reporter) FROM reports WHERE target=u.id) told FROM users u WHERE ${where} ORDER BY made_at DESC, id LIMIT 50 OFFSET :start`).all({ ...args, start }).map(line) };
}
export async function person(id) { // everything the team needs to answer someone. Not whom they met, and not who reported them.
  const u = getUser(String(id ?? '')); if (!u) throw new Fail(404, 'no_user');
  const told = q('SELECT reason,at FROM reports WHERE target=? ORDER BY id DESC').all(u.id), one = sql => q(sql).get(u.id).n;
  return {
    ...line({ ...u, told: one('SELECT count(DISTINCT reporter) n FROM reports WHERE target=?') }), age: u.dob ? ageOn(u.dob) : null, gender: u.gender, langs: JSON.parse(u.langs), interests: JSON.parse(u.interests), approved: u.verified_at, face: await pictures.read(u.id, 'ok'), faceAt: pictures.at(u.id, 'ok'),
    ways: [...new Set([...(u.email ? ['email'] : []), ...q('SELECT DISTINCT provider FROM identities WHERE user_id=?').all(u.id).map(i => i.provider)])],
    calls: q('SELECT count(*) n FROM met WHERE a=?1 OR b=?1').get(u.id).n, blocked: one('SELECT count(*) n FROM blocks WHERE b=?'), said: one('SELECT count(*) n FROM reports WHERE reporter=?'), reports: told,
    orders: q("SELECT id,product,price,status,paid_at at FROM orders WHERE user_id=? AND status IN ('paid','refunded') ORDER BY paid_at DESC LIMIT 50").all(u.id), moves: q('SELECT delta,why,at FROM gem_moves WHERE user_id=? ORDER BY id DESC LIMIT 30').all(u.id),
    log: q('SELECT at,what,detail FROM desk_log WHERE user_id=? ORDER BY id DESC LIMIT 30').all(u.id), can: { pause: canPause(u), open: canOpen(u), recheck: u.status === 'suspended', gift: !['suspended', 'underage'].includes(u.status) },
  };
}
