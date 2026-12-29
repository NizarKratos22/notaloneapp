import { before, after } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';

// A test file may set its own values in process.env before importing this.
const dir = mkdtempSync(path.join(tmpdir(), 'orka-'));
process.env.DATA_DIR = dir;
for (const [k, v] of Object.entries({ PORT: '0', ADMIN_KEY: 'test-key', DEMO: '1', WELCOME_GEMS: '30', LANGUAGE_HOLD: '1', REMATCH_HOLD: '1' })) process.env[k] ??= v;
export const { server } = await import('../../server.js');
export const { ageOn } = await import('../../lib/store.js');
export let base;
before(async () => { if (!server.listening) await new Promise(r => server.once('listening', r)); base = `http://localhost:${server.address().port}`; });
after(() => { server.closeAllConnections(); server.close(); setTimeout(() => { try { rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(); }, 100); });

export const req = async (p, body, h = {}) => { const r = await fetch(base + p, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: h }); return { code: r.status, ...(await r.json()) }; };
export const as = u => (p, b) => req('/api/' + p, b, { authorization: 'Bearer ' + u.token });
export const admin = (p, b) => req('/api/admin/' + p, b, { 'x-admin-key': 'test-key' });
let n = 0, visits = 0;
export async function login(email = `u${++n}@example.test`) { const from = { 'x-forwarded-for': `10.9.${++visits >> 8}.${visits & 255}` }, c = await req('/api/code', { email }, from), r = await req('/api/login', { email, code: c.demoCode, id: c.id }, from); return { email, token: r.token, me: r.me }; }
export const PROFILE = { name: 'Test', gender: 'f', langs: ['Derja'], interests: ['Music'] };
export const AGREE = { photo: true, rules: true, lang: 'fr' };
export const PHOTO = 'data:image/jpeg;base64,' + 'A'.repeat(400);
// Only the part of a JPEG that tells its size, and something that makes each one different.
export const jpeg = (w, h, name = '') => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3]), Buffer.alloc(300), Buffer.from(name)]).toString('base64');
export async function toPending(extra = {}) {
  const u = await login(); u.name = 'N' + n; const me = as(u);
  await me('birth', { dob: '1995-05-05' }); await me('challenge', AGREE); await me('selfie', { image: PHOTO });
  await me('profile', { ...PROFILE, name: u.name, ...extra }); return u;
}
export async function verified(extra) { const u = await toPending(extra); const p = (await admin('queue')).pending.find(x => x.name === u.name); u.id = p.id; await admin('decide', { id: p.id, action: 'approve' }); return u; }
export const me = async u => as(u)('me');
export async function vip(u) { const { order } = await as(u)('buy', { product: 'vip_week', gateway: 'demo', agree: true }); await as(u)('pretend', { id: order, ok: true }); }

export async function sock(u) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/ws'), got = [], waits = [];
  ws.on('message', d => { got.push(JSON.parse(d)); waits.forEach(w => w()); });
  await new Promise(r => ws.on('open', r)); ws.send(JSON.stringify({ t: 'auth', token: u.token }));
  const wait = (t, ms = 9000) => new Promise((ok, no) => { let done = false; const x = setTimeout(() => { done = true; no(new Error('no ' + t)); }, ms); const f = () => { if (done) return; const i = got.findIndex(m => m.t === t); if (i >= 0) { done = true; clearTimeout(x); ok(got.splice(i, 1)[0]); } }; waits.push(f); f(); });
  return { send: m => ws.send(JSON.stringify(m)), raw: s => ws.send(s), wait, got, close: () => ws.close(), freeze: () => ws._socket.pause(), thaw: () => ws._socket.resume(), dead: () => ws.readyState !== 1 || ws._socket.destroyed };
}
export async function online(extra) { const u = await verified(extra), s = await sock(u); await s.wait('ready'); return { u, s }; }
export async function pair(ea, eb, fa = {}, fb = {}) {
  const [A, B] = [await online(ea), await online(eb)]; A.s.send({ t: 'next', ...fa }); B.s.send({ t: 'next', ...fb });
  const ma = await A.s.wait('matched'), mb = await B.s.wait('matched');
  return { a: A.u, b: B.u, sa: A.s, sb: B.s, ma, mb, end() { A.s.close(); B.s.close(); } };
}
export const pause = ms => new Promise(r => setTimeout(r, ms));
