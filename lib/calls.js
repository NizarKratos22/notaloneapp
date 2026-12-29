// Who is here, who meets whom, and the messages that set up a call. Video and sound go directly between the two people.
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { LANGS, INTERESTS, GENDERS, REASONS, REPORTS_TO_SUSPEND, INSTANT_REPORTS, FAIR_SECONDS, LANGUAGE_HOLD, REMATCH_HOLD, SHOW_ONLINE_FROM, RELAY } from './config.js';
import { q, getUser, isVip, setStatus, banGone, profileDone, usedToday, freeLeft, tunisDay, publicMe, events, count, peak, seen, limit } from './store.js';
import { at } from './pictures.js';
import { blocked, partner } from './met.js';
import { wipe, quote, speak } from './messages.js';
import { cost, pay, giveBack } from './shop.js';
import { sessionUser } from './signin.js';
import { whenStopping, close } from './remote.js';
import { roads } from './relay.js';

const online = new Map(); // user id -> {ws, room, waiting, filter, me, last}
const tell = (id, m) => { const s = online.get(id)?.ws; if (s?.readyState !== 1) return; if (s.bufferedAmount > 1e6) return s.terminate(); s.send(JSON.stringify(m)); };
// The real number of people here. Never a made-up one. Before the first call a page has no line yet: it says every few seconds that it is still open.
const nearby = new Map(), STAY = Number(process.env.STAY_MS ?? 35e3); let top = { day: '', n: 0 }; // nearby: user id -> when the page last said so
export function here() { const old = Date.now() - STAY; let n = online.size; for (const [id, at] of nearby) if (at < old) nearby.delete(id); else if (!online.has(id)) n++; return n; }
function busiest() { const n = here(), day = tunisDay(); if (day !== top.day || n > top.n) { top = { day, n }; peak('peak', n); } return n; }
export const near = u => { if (u.status !== 'verified') return null; nearby.set(u.id, Date.now()); return busiest(); };
// The same for the first page, or nothing while it is small.
export const onlineCount = () => { const n = here(); return n >= SHOW_ONLINE_FROM ? n : null; };
// For the desk only: how things stand this second.
export const live = () => { const s = [...online.values()]; return { online: here(), looking: s.filter(x => x.waiting).length, calls: new Set(s.map(x => x.room).filter(r => r?.live)).size }; };
events.on('config', () => { for (const id of online.keys()) tell(id, { t: 'config' }); }); // prices changed: open pages ask for the new ones
events.on('me', id => { const u = getUser(id); if (u) tell(id, { t: 'me', me: publicMe(u) }); });
events.on('message', (id, name) => { const u = getUser(id); if (u) tell(id, { t: 'message', name, me: publicMe(u) }); });
events.on('status', (id, status) => { if (status !== 'verified') kick(id, status); });

// Ends the room a person is in. Gems paid for it come back if the video never connected,
// or, for the one left behind, if the other person left within the first seconds.
function leave(id, failed = false) { // failed: nobody left, the two networks did not let the video through
  const s = online.get(id); if (!s) return;
  s.waiting = 0;
  const r = s.room; if (!r) return;
  const other = r.a === id ? r.b : r.a, o = online.get(other);
  s.room = null; if (o?.room === r) o.room = null; if (r.live) count('seconds', (Date.now() - r.live) / 1000);
  const refund = r.live ? (Date.now() - r.live < FAIR_SECONDS * 1000 ? [other] : []) : [id, other];
  const back = {};
  for (const p of refund) if (r.paid[p] && giveBack(p, r.paid[p], r.id)) back[p] = r.paid[p];
  if (o) tell(other, { t: 'left', failed: failed && !r.live, back: back[other] ?? 0, me: publicMe(getUser(other)) });
  if (back[id]) events.emit('me', id);
}
export function kick(id, reason, token) { // with a token: only the line opened with that sign-in
  if (reason !== 'other_tab') nearby.delete(id);
  const s = online.get(id); if (!s || (token && s.token !== token)) return;
  leave(id); tell(id, { t: 'kicked', reason }); online.delete(id); s.ws.close();
}

// A planned restart: gems for calls that never connected go back first, and everything is saved.
export let resting = false; // nobody is served here any more
function rest() { resting = true; for (const id of online.keys()) leave(id); const all = [...online.values()]; online.clear(); for (const s of all) s.ws.close(); }
whenStopping(rest); for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, async () => { rest(); await close(); process.exit(); });

/* ---------- matching ---------- */
const shared = (a, b, k) => a[k].filter(x => b[k].includes(x));
// Two people who both turned the wheel to the same interest have it in common, also when their profiles do not say so.
const asked = (sa, sb) => (sa.filter.interest && sa.filter.interest === sb.filter.interest ? [sa.filter.interest] : []);
const likes = (sa, sb) => [...new Set([...shared(sa.me, sb.me, 'interests'), ...asked(sa, sb)])];
const fits = ({ filter: f }, them) => (!f.gender || them.me.gender === f.gender) && (!f.lang || them.me.langs.includes(f.lang)) && (!f.interest || them.me.interests.includes(f.interest) || them.filter.interest === f.interest);

function tryMatch() {
  const now = Date.now(), wait = [...online].filter(([, s]) => s.waiting).sort((a, b) => a[1].waiting - b[1].waiting);
  for (const [a, sa] of wait) {
    if (!sa.waiting) continue;
    let best = null, top = -1;
    for (const [b, sb] of wait) {
      if (a === b || !sb.waiting || !fits(sa, sb) || !fits(sb, sa)) continue;
      const waited = now - Math.max(sa.waiting, sb.waiting);
      if (waited < REMATCH_HOLD * 1000 && (sa.last === b || sb.last === a)) continue; // someone new before a rematch
      const langs = shared(sa.me, sb.me, 'langs').length;
      if (!langs && !sa.filter.lang && !sb.filter.lang && waited < LANGUAGE_HOLD * 1000) continue;
      const score = (langs ? 100 : 0) + 10 * likes(sa, sb).length + (now - sb.waiting) / 1000;
      if (score > top && !blocked(a, b)) { best = b; top = score; }
    }
    if (best) meet(a, best);
  }
}
function meet(a, b) {
  const side = [a, b].map(id => { const u = getUser(id), s = online.get(id); return { id, u, s, price: Math.min(s.price, cost(u, s.filter)) }; }); // never more than when the search began
  const short = side.filter(p => p.price > p.u.gems);
  if (short.length) { for (const p of short) { p.s.waiting = 0; tell(p.id, { t: 'gems', need: p.price }); } return; }
  const room = { id: randomUUID(), a, b, live: 0, paid: {} };
  const both = { langs: shared(side[0].s.me, side[1].s.me, 'langs'), interests: likes(side[0].s, side[1].s) };
  side.forEach((p, i) => {
    p.s.waiting = 0; p.s.last = side[1 - i].id; p.s.room = room;
    if (p.price && pay(p.id, p.price, room.id)) room.paid[p.id] = p.price;
    q('UPDATE users SET match_day=?, matches=? WHERE id=?').run(tunisDay(), usedToday(p.u) + (p.price || isVip(p.u) ? 0 : 1), p.id);
  });
  q('INSERT INTO met VALUES(?,?,?,?)').run(room.id, a, b, Date.now());
  const rings = u => ({ lang: u.langs[0], like: u.interests[0] ?? '' }); // the other person's call is drawn with these two, nothing more is told
  side.forEach((p, i) => tell(p.id, { t: 'matched', room: room.id, caller: !i, ice: roads(), relay: RELAY, name: side[1 - i].u.name, face: at(side[1 - i].id, 'ok') > 0, call: rings(side[1 - i].s.me), shared: both, paid: room.paid[p.id] ?? 0, me: publicMe(getUser(p.id)) }));
}
setInterval(() => { try { tryMatch(); } catch (e) { console.error(e); } }, Math.min(1500, LANGUAGE_HOLD * 500)).unref();

export const facing = (id, room) => { const r = online.get(id)?.room; return r && r.id === room ? (r.a === id ? r.b : r.a) : null; }; // whom someone is with right now: only then may they see the picture

const tunisHour = () => new Date(Date.now() + 36e5).toISOString().slice(11, 13);

/* ---------- what a person's page may ask for ---------- */
// Someone can do harm and leave in the same second, so a call can still be reported after it ended.
const one = (v, list) => (list.includes(v) ? v : '');
// During the call this ends it; from the list of recent calls, whatever is going on now carries on.
const finish = (id, m, why) => { const now = !!inRoom(id, m); if (now) leave(id); tell(id, { t: now ? 'ended' : 'noted', why, room: m.room }); };
const inRoom = (id, m) => { const r = online.get(id).room; return r && r.id === m.room ? r : null; };
const on = {
  next(id, m) {
    leave(id);
    const u = getUser(id), s = online.get(id);
    if (u.status !== 'verified') return kick(id, u.status);
    if (!profileDone(u)) return tell(id, { t: 'profile' });
    seen(u); // someone who stays past midnight is here on the new day too
    s.filter = { gender: one(m.gender, GENDERS.filter(g => g !== 'x')), lang: one(m.lang, LANGS), interest: one(m.interest, INTERESTS) };
    s.price = cost(u, s.filter); if (Number.isInteger(m.max) && s.price > m.max) return tell(id, { t: 'price' }); // the page still shows an older, lower price
    if (!s.price && freeLeft(u) === 0) return tell(id, { t: 'limit' });
    if (s.price > u.gems) return tell(id, { t: 'gems', need: s.price });
    s.me = publicMe(u); s.waiting = Date.now(); tell(id, { t: 'waiting' }); tryMatch();
  },
  stop(id, m) { leave(id, m.failed === true); },
  live(id, m) { const r = inRoom(id, m); if (r && !r.live) { r.live = Date.now(); count('calls'); count('h' + tunisHour()); } }, // the video connected
  signal(id, m) { const r = inRoom(id, m); if (r) tell(r.a === id ? r.b : r.a, { t: 'signal', room: r.id, data: m.data }); },
  text(id, m) { // written during the call
    const r = inRoom(id, m); if (!r) return; const to = r.a === id ? r.b : r.a; let text = null; try { limit('line:' + id, 20, 3e4); text = speak(id, to, m.text); } catch {}
    if (!text) return tell(id, { t: 'unsaid', room: r.id }); tell(id, { t: 'text', room: r.id, text, mine: true }); tell(to, { t: 'text', room: r.id, text });
  },
  block(id, m) {
    const target = partner(id, m.room); if (!target) return;
    q('INSERT OR IGNORE INTO blocks VALUES(?,?)').run(id, target); wipe(id, target); finish(id, m, 'blocked');
  },
  report(id, m) {
    const target = partner(id, m.room); if (!target || !REASONS.includes(m.reason)) return;
    const known = q('SELECT 1 FROM reports WHERE reporter=? AND target=? AND reason=?').get(id, target, m.reason);
    if (!known) { q('INSERT INTO reports(reporter,target,reason,at,said) VALUES(?,?,?,?,?)').run(id, target, m.reason, Date.now(), quote(target, id)); count('reports'); }
    q('INSERT OR IGNORE INTO blocks VALUES(?,?)').run(id, target); wipe(id, target); finish(id, m, 'reported');
    const them = getUser(target); if (known || (them && them.status !== 'verified')) return;
    const pause = note => (them ? setStatus(target, 'suspended', note) : banGone(target)); // deleted already: the pause waits for them
    // A possible minor is removed at once, unless one person keeps saying it; other reasons need several different people.
    const said = q("SELECT count(DISTINCT target) n FROM reports WHERE reporter=? AND reason='underage' AND at>?").get(id, Date.now() - 864e5).n;
    const people = q('SELECT count(DISTINCT reporter) n FROM reports WHERE target=? AND at>?').get(target, them?.cleared_at ?? 0).n; // those before the team cleared a paused account are settled
    if (m.reason === 'underage' && said <= INSTANT_REPORTS) pause('minor');
    else if (people >= REPORTS_TO_SUSPEND) pause('many');
  },
};

export function attach(server) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536, verifyClient: ({ req }) => {
    try { return !req.headers.origin || new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
  } });
  // A phone that lost its signal never says goodbye. Whoever does not answer is taken out of the line.
  setInterval(() => { for (const ws of wss.clients) { if (ws.silent) ws.terminate(); else { ws.silent = true; ws.ping(); } } }, Number(process.env.PING_MS ?? 1e4)).unref();
  wss.on('connection', ws => {
    if (resting) return ws.close();
    let id = null; ws.on('pong', () => { ws.silent = false; });
    const timer = setTimeout(() => id || ws.close(), 5000);
    ws.on('error', () => {});
    let from = 0, count = 0;
    ws.on('message', raw => { try { // a strange message ends this line, never the server
      if (Date.now() - from > 1e4) { from = Date.now(); count = 0; } if (++count > 200) return ws.terminate();
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (!id) {
        const u = m.t === 'auth' && sessionUser(m.token);
        if (!u || u.status !== 'verified') { ws.send(JSON.stringify({ t: 'kicked', reason: u?.status ?? 'signed_out' })); return ws.close(); }
        if (online.has(u.id)) kick(u.id, 'other_tab');
        id = u.id; online.set(id, { ws, token: m.token, room: null, waiting: 0, filter: {}, me: null, last: null }); busiest();
        return ws.send(JSON.stringify({ t: 'ready' }));
      }
      if (online.get(id)?.ws === ws && Object.hasOwn(on, m.t)) on[m.t](id, m);
    } catch (e) { console.error(e); ws.close(); } });
    ws.on('close', () => { clearTimeout(timer); if (id && online.get(id)?.ws === ws) { leave(id); online.delete(id); nearby.delete(id); } });
  });
}
