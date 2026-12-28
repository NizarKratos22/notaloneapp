// Orkali: pages, sign-in, 18+ check, shop and calls. Each part lives in its own file in lib/.
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { PORT, DEMO, CAN_RELAY, TRUST_PROXY, IP_HEADER, LANGS, INTERESTS, GENDERS, setSite, siteUrl } from './lib/config.js';
import { q, ADMIN_KEY, keyFile, sha, Fail, getUser, publicMe, deleteUser, limit, seen } from './lib/store.js';
import { settings, change } from './lib/settings.js';
import { sendCode, checkCode, forgetCode, newSession, sessionUser, endSession, providers, startTrip, endTrip, useTicket, demoPerson, mailOn } from './lib/signin.js';
import { birth, challenge, selfie, face, profile, queue, reports, decide, forget } from './lib/check.js';
import * as pictures from './lib/pictures.js';
import { list as passed } from './lib/passed.js';
import { on as amazon } from './lib/faces.js';
import { catalogue, buy, settle, settleByRef, getOrder, publicOrder, ordersOf, gemsOf, money, books, gift, markRefunded } from './lib/shop.js';
import { flouciSigned, pretendPay, waitingForSeller } from './lib/gateways.js';
import { attach, kick, near as nearby, onlineCount, facing, resting } from './lib/calls.js';
import { recent } from './lib/met.js';
import { thread, send as write } from './lib/messages.js';
import { saved } from './lib/remote.js';
import { now, stats, people, person } from './lib/desk.js';
import { LOCALES, TEXT, FILES, PAGES, file, render, chooseLocale, locale, robots, sitemap, escHtml } from './lib/pages.js';

if (!DEMO && ADMIN_KEY.length < 20) { console.error('ADMIN_KEY is too short: use at least 20 random characters, or leave it out and Orkali makes one.'); process.exit(1); }
const isAdmin = key => timingSafeEqual(Buffer.from(sha(String(key ?? ''))), Buffer.from(sha(ADMIN_KEY)));

// Nobody hears 'done' before the separate database has it.
const safe = () => saved().catch(() => { throw new Fail(503, 'server'); });

/* ---------- what the pages can ask for ---------- */
const enter = u => ({ token: newSession(u.id), me: publicMe(u) });
const mine = (user, id) => { const o = getOrder(id); if (!o || o.user_id !== user.id) throw new Fail(404, 'missing'); return o; };
const open = { // no session needed
  'GET /api/config': () => ({ demo: DEMO, langs: LANGS, interests: INTERESTS, genders: GENDERS, faces: amazon, signin: providers(), mail: mailOn, online: onlineCount(), ...catalogue() }),
  'POST /api/code': ({ body, ip }) => { limit('code:' + ip, 30, 6e5); return sendCode(body.email, TEXT[locale(body.lang)], ip); },
  'POST /api/login': ({ body, ip }) => { limit('login:' + ip, 60, 6e5); return enter(checkCode(body.email, body.code, body.id)); },
  'POST /api/ticket': ({ body, cookie }) => enter(useTicket(body.ticket, cookie('orkali_trip'))),
  'POST /api/demo': () => enter(demoPerson()),
};
const member = {
  'GET /api/me': ({ user }) => publicMe(user),
  'GET /api/here': ({ user }) => ({ n: nearby(user) }), // I am here; how many are we?
  'POST /api/birth': ({ user, body }) => birth(user, body),
  'POST /api/challenge': ({ user, body }) => challenge(user, { ...body, lang: locale(body.lang) }),
  'POST /api/selfie': ({ user, body }) => selfie(user, body),
  'GET /api/face': async ({ user, query }) => { // your own picture, or the one of the person you are in a call with
    const room = query.get('room'), id = room === null ? user.id : facing(user.id, room); return { image: id && (room === null && await pictures.read(id, 'wait') || await pictures.read(id, 'ok')) || null };
  },
  'POST /api/face': ({ user, body }) => face(user, body),
  'POST /api/profile': ({ user, body }) => profile(user, body),
  'POST /api/buy': ({ user, body }) => { const lang = locale(body.lang); return buy(user, { ...body, lang }, TEXT[lang]['pr_' + body.product]); },
  'POST /api/order': async ({ user, body }) => { await settle(mine(user, body.id).id, true); return { ...publicOrder(getOrder(body.id)), me: publicMe(getUser(user.id)) }; },
  'POST /api/pretend': async ({ user, body }) => { if (!DEMO) throw new Fail(404, 'missing'); const o = mine(user, body.id); pretendPay(o.pay_ref, body.ok === true); return publicOrder(await settle(o.id)); },
  'GET /api/recent': ({ user }) => ({ calls: recent(user.id) }),
  'POST /api/talk': ({ user, body }) => thread(user, body),
  'POST /api/message': ({ user, body }) => write(user, body),
  'GET /api/orders': ({ user }) => ({ orders: ordersOf(user.id), gems: gemsOf(user.id) }),
  'POST /api/out': ({ user, token }) => { endSession(token); kick(user.id, 'signed_out', token); return { ok: true }; },
  'POST /api/delete': ({ user }) => { kick(user.id, 'deleted'); forget(user.id); if (user.email) forgetCode(user.email); deleteUser(user); return { ok: true }; },
};
const desk = {
  'GET /api/admin/queue': ({ query }) => queue(query.get('have') ?? ''),
  'GET /api/admin/passed': ({ query }) => passed(Number(query.get('before'))),
  'GET /api/admin/reports': reports,
  'POST /api/admin/decide': ({ body }) => decide(body),
  'GET /api/admin/money': money,
  'POST /api/admin/refund': ({ body }) => { markRefunded(body.id); return { ok: true }; },
  'GET /api/admin/books': books,
  'GET /api/admin/now': now,
  'GET /api/admin/stats': ({ query }) => stats(query.get('range'), DEMO && query.get('example') === '1'),
  'POST /api/admin/people': ({ body }) => people(body), // POST, so that a name or an email never stands in an address
  'POST /api/admin/person': ({ body }) => person(body.id),
  'POST /api/admin/gift': ({ body }) => gift(body),
  'GET /api/admin/settings': settings,
  'POST /api/admin/settings': ({ body }) => change(body),
};

/* ---------- http ---------- */
const HEADERS = {
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(self), microphone=(self)', 'cache-control': 'no-store',
};
async function rawBody(req, max = 2e4) {
  let size = 0; const parts = [];
  for await (const c of req) { if ((size += c.length) > max) throw new Fail(413, 'large'); parts.push(c); }
  return Buffer.concat(parts);
}
const parse = raw => { try { const v = JSON.parse(raw.toString() || '{}'); if (v && typeof v === 'object') return v; } catch {} throw new Fail(400, 'bad'); };
const cookies = req => name => new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(req.headers.cookie ?? '')?.[1];

// One home has a whole IPv6 network (/64), so its first four groups count as one visitor.
const near = ip => { if (!ip?.includes(':') || ip.includes('.')) return ip; const [a, b] = ip.split('::'); return [...a.split(':').filter(Boolean), ...(b === undefined ? [] : Array(8).fill('0'))].slice(0, 4).join(':'); };

export const server = http.createServer(async (req, res) => {
  const asked = URL.parse(req.url, 'http://x'); if (!asked) return res.writeHead(400).end();
  const { pathname: url, searchParams: query } = asked, ip = near(req.headers[IP_HEADER] || (TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress);
  const send = (code, v) => res.writeHead(code, { ...HEADERS, 'content-type': 'application/json' }).end(JSON.stringify(v));
  const go = (to, extra) => res.writeHead(302, { ...HEADERS, ...extra, location: to }).end();
  const cookie = cookies(req), GET = req.method === 'GET', LOOK = GET || req.method === 'HEAD', secure = siteUrl().startsWith('https:') ? '; Secure' : '';
  try {
    if (LOOK && FILES.has(url.slice(1))) { const f = file(url.slice(1)); return res.writeHead(200, { ...HEADERS, 'content-type': f.type }).end(f.body); }
    if (LOOK && url === '/robots.txt') return res.writeHead(200, { ...HEADERS, 'content-type': 'text/plain' }).end(robots());
    if (resting) return url.startsWith('/api/') ? send(503, { error: 'server' }) : res.writeHead(503, { ...HEADERS, 'content-type': 'text/plain', 'retry-after': 5, refresh: 5 }).end('Orkali...'); // the next Orkali is starting
    if (LOOK && url === '/sitemap.xml') return res.writeHead(200, { ...HEADERS, 'content-type': 'application/xml' }).end(sitemap());
    if (LOOK && ['/', '/app', '/admin'].includes(url)) return go(`/${chooseLocale(req.headers.cookie, req.headers['accept-language'])}${url === '/' ? '' : url}`, { vary: 'cookie, accept-language' });
    const [, first, second = '', third, ...rest] = url.split('/');
    if (LOOK && Object.hasOwn(LOCALES, first) && Object.hasOwn(PAGES, second) && third === undefined) {
      const n = onlineCount(), html = render(PAGES[second], first, { ONLINE: n === null ? '' : `<p class="online">${escHtml(TEXT[first].online.replace('{n}', n))}</p>` }); // before the reply starts, so that a mistake in a page becomes an error and not an endless wait
      return res.writeHead(200, { ...HEADERS, 'content-type': 'text/html; charset=utf-8', 'set-cookie': `lang=${first}; Path=/; Max-Age=31536000; SameSite=Lax` }).end(html);
    }

    // Sign-in companies: /auth/google starts, /auth/google/back returns
    if (GET && first === 'auth' && second && !rest.length) {
      if (third === undefined) { limit('trip:' + ip, 100, 6e5); const t = startTrip(second, locale(query.get('lang'))); return go(t.url, { 'set-cookie': `orkali_trip=${t.state}; Path=/; Max-Age=900; HttpOnly; SameSite=Lax${secure}` }); }
      if (third === 'back') { const r = await endTrip(second, query, cookie('orkali_trip')); await safe(); return go(`/${locale(r.lang ?? cookie('lang'))}/app#${r.ticket ? 'in=' + r.ticket : 'no=' + r.problem}`); }
    }
    // Payment companies: a person coming back, or a message from the company itself
    if (first === 'pay' && !rest.length) {
      if (GET && second === 'back' && third) { const o = await settle(third, true); await safe(); return go(`/${locale(o?.lang)}/app#order=${o?.id ?? ''}`); }
      if (GET && second === 'konnect') { // Konnect sends its own message here, and the person's browser too
        const o = await settleByRef('konnect', query.get('payment_ref'), true); await safe();
        return (req.headers.accept ?? '').includes('text/html') ? go(`/${locale(o?.lang)}/app#order=${o?.id ?? ''}`) : send(200, { ok: true });
      }
      if (req.method === 'POST' && second === 'flouci') {
        const raw = await rawBody(req); if (!flouciSigned(raw, req.headers['x-flouci-signature'])) throw new Fail(400, 'bad');
        await settleByRef('flouci', parse(raw).payment_id); await safe(); return send(200, { ok: true });
      }
    }

    const key = `${req.method} ${url}`, token = req.headers.authorization?.replace('Bearer ', '');
    const list = [open, member, desk].find(x => Object.hasOwn(x, key)); if (!list) throw new Fail(404, 'missing');
    if (list === desk && !isAdmin(req.headers['x-admin-key'])) { limit('desk:' + ip, 20, 6e5); throw new Fail(401, 'admin'); } // the right key always opens: many phones share one address, and a stranger's guesses must not shut the team out
    if (list === member && !sessionUser(token)) throw new Fail(401, 'signin');
    const body = GET ? {} : parse(await rawBody(req, { 'POST /api/selfie': 1e6, 'POST /api/face': 1.2e6 }[key]));
    const user = list === member ? sessionUser(token) : null; if (list === member && !user) throw new Fail(401, 'signin'); // it may have ended while the body arrived
    if (user) seen(user);
    const answer = await list[key]({ user, body, token, cookie, ip, query }); if (!GET) await safe();
    send(200, answer);
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e);
    if (res.headersSent) return res.destroy(); // never leave anyone waiting
    send(e instanceof Fail ? e.code : 500, { error: e instanceof Fail ? e.message : 'server' });
  }
});
attach(server);

server.listen(PORT, process.env.HOST ?? '127.0.0.1', () => {
  setSite(`http://localhost:${server.address().port}`);
  console.log(`Orkali running: ${siteUrl()}\nAdmin page:    ${siteUrl()}/admin  (key: ${process.env.ADMIN_KEY ? 'the ADMIN_KEY setting' : keyFile})${DEMO ? '\nDEMO MODE: login codes show on screen and payments are pretend.' : ''}`);
  if (waitingForSeller) console.warn('Payments are off: fill in SELLER_NAME, SELLER_ADDRESS, SELLER_PHONE and SELLER_EMAIL. The law wants buyers to see them before paying.');
  if (!DEMO && !CAN_RELAY) console.warn('Video relay: off. Calls between some mobile networks do not connect. See "A TURN server" in README.md.');
  if (!DEMO && !siteUrl().startsWith('https:')) console.warn('Set SITE_URL to the public https address, or sign-in and payments cannot come back.');
});
