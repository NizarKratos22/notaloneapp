// Getting in: Google, Facebook, Apple, or a six-digit email code. All of them end in the same session.
import { randomBytes, randomInt, createHash, createHmac, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DEMO, siteUrl } from './config.js';
import { q, sha, Fail, findOrMake, getUser, limit } from './store.js';

const env = process.env, secret = () => randomBytes(32).toString('base64url');
const form = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined));

/* ---------- sessions ---------- */
export function newSession(userId) {
  const token = secret();
  q('DELETE FROM sessions WHERE expires<?').run(Date.now());
  q('INSERT INTO sessions VALUES(?,?,?)').run(sha(token), userId, Date.now() + 30 * 864e5);
  return token;
}
export function sessionUser(token) {
  const s = token && q('SELECT user_id FROM sessions WHERE token=? AND expires>?').get(sha(token), Date.now());
  return s && getUser(s.user_id);
}
export const endSession = token => q('DELETE FROM sessions WHERE token=?').run(sha(token));

/* ---------- email code ---------- */
const codes = new Map(); // id -> {email, hash, expires, tries}. Only the browser that asked knows the id, so nobody else can use up its tries.
export const mailOn = DEMO || !!env.BREVO_API_KEY;
export async function sendCode(raw, texts, ip) {
  const email = String(raw ?? '').trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Fail(400, 'email');
  if (!mailOn) throw new Fail(503, 'mail_off');
  const now = Date.now();
  for (const [k, v] of codes) if (v.expires < now) codes.delete(k);
  limit(`mail:${email} ${ip}`, 5, 6e5); limit('mail:' + email, 15, 6e5);
  const code = String(randomInt(1e6)).padStart(6, '0'), id = secret();
  codes.set(id, { email, hash: sha(code), expires: now + 6e5, tries: 0 });
  if (env.BREVO_API_KEY) { // https://developers.brevo.com/reference/send-transac-email
    const r = await fetch(env.BREVO_URL ?? 'https://api.brevo.com/v3/smtp/email', {
      method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { name: 'Orkali', email: env.MAIL_FROM }, to: [{ email }], subject: texts.mail_s.replace('{code}', code), textContent: texts.mail_b.replace('{code}', code) }),
    }).catch(() => null);
    if (!r?.ok) { console.error('email was not sent:', r?.status ?? 'no answer'); throw new Fail(502, 'mail_fail'); }
    return { id };
  }
  return { id, demoCode: code };
}
export function checkCode(raw, typed, id) {
  const email = String(raw ?? '').trim().toLowerCase(), c = codes.get(id);
  if (c?.email !== email || c.expires < Date.now() || c.tries >= 3) throw new Fail(400, 'expired');
  c.tries++;
  if (sha(String(typed ?? '').trim()) !== c.hash) throw new Fail(400, 'code');
  codes.delete(id);
  return findOrMake('email', email, email);
}
export const forgetCode = email => { for (const [k, v] of codes) if (v.email === email) codes.delete(k); };

/* ---------- Google, Facebook, Apple ---------- */
// The browser goes to the provider and comes back with a one-time code, which only this server can exchange. No outside script runs on our pages.
// Orkali asks for as little as possible: the address from Google, and only an account number from Facebook and Apple.
const at = (name, url) => (env.SIGNIN_TEST_URL ? `${env.SIGNIN_TEST_URL}/${name}` : url); // tests point this at a pretend provider
const PROVIDERS = {
  google: {
    on: env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET, id: env.GOOGLE_CLIENT_ID, secret: () => env.GOOGLE_CLIENT_SECRET, scope: 'openid email',
    auth: at('google/auth', 'https://accounts.google.com/o/oauth2/v2/auth'), token: at('google/token', 'https://oauth2.googleapis.com/token'), iss: ['https://accounts.google.com', 'accounts.google.com'],
  },
  facebook: { // https://developers.facebook.com/documentation/facebook-login/guides/advanced/manual-flow
    on: env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET, id: env.FACEBOOK_APP_ID, secret: () => env.FACEBOOK_APP_SECRET, scope: 'public_profile',
    auth: at('facebook/auth', 'https://www.facebook.com/v27.0/dialog/oauth'), token: at('facebook/token', 'https://graph.facebook.com/v27.0/oauth/access_token'), me: at('facebook/me', 'https://graph.facebook.com/v27.0/me'),
  },
  apple: {
    on: env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_KEY_FILE, id: env.APPLE_CLIENT_ID, secret: appleSecret,
    auth: at('apple/auth', 'https://appleid.apple.com/auth/authorize'), token: at('apple/token', 'https://appleid.apple.com/auth/token'), iss: ['https://appleid.apple.com'],
  },
};
function appleSecret() { // Apple wants a short signed note instead of a fixed password
  const now = Math.floor(Date.now() / 1000), part = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const note = part({ alg: 'ES256', kid: env.APPLE_KEY_ID }) + '.' + part({ iss: env.APPLE_TEAM_ID, iat: now, exp: now + 600, aud: 'https://appleid.apple.com', sub: env.APPLE_CLIENT_ID });
  return note + '.' + sign('sha256', Buffer.from(note), { key: readFileSync(env.APPLE_KEY_FILE), dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
// In demo mode the buttons are shown even without keys, and lead to a clearly marked test account.
export const providers = () => Object.entries(PROVIDERS).filter(([, p]) => p.on || DEMO).map(([name, p]) => ({ name, real: !!p.on }));

const trips = new Map(); // state -> {name, verifier, nonce, lang, expires}, one per press of a button
const tickets = new Map(); // ticket -> {userId, state, expires}, handed to the page once
const sweep = m => { for (const [k, v] of m) if (v.expires < Date.now()) m.delete(k); };
const back = name => `${siteUrl()}/auth/${name}/back`;

export function startTrip(name, lang) {
  const p = Object.hasOwn(PROVIDERS, name) && PROVIDERS[name]; if (!p?.on) throw new Fail(404, 'missing');
  sweep(trips); if (trips.size > 5000) trips.delete(trips.keys().next().value); // the oldest makes room
  const state = secret(), nonce = secret(), verifier = secret();
  trips.set(state, { name, nonce, verifier, lang, expires: Date.now() + 6e5 });
  const pkce = name === 'google' ? { code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' } : {};
  return { state, url: p.auth + '?' + form({ client_id: p.id, redirect_uri: back(name), response_type: 'code', scope: p.scope, state, nonce: p.iss && nonce, ...pkce, ...(name === 'google' ? { prompt: 'select_account' } : {}) }) };
}
async function ask(url, init) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000), ...init }).catch(() => null);
  const v = await r?.json().catch(() => null);
  if (!r?.ok || !v) { console.error('sign-in provider answered', r?.status ?? 'nothing'); throw new Fail(502, 'provider'); }
  return v;
}
// Returns {lang, ticket} or {lang, problem}. The cookie proves that this browser started the trip.
export async function endTrip(name, query, cookieState) {
  const state = query.get('state') ?? '', trip = trips.get(state), code = query.get('code');
  trips.delete(state);
  if (!trip || trip.name !== name || trip.expires < Date.now() || state !== cookieState) return { problem: 'provider' };
  if (!code) return { lang: trip.lang, problem: 'cancelled' };
  const p = PROVIDERS[name];
  try {
    const t = await ask(p.token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: form({ grant_type: 'authorization_code', client_id: p.id, client_secret: p.secret(), code, redirect_uri: back(name), code_verifier: name === 'google' ? trip.verifier : undefined }) });
    let subject, email = null;
    if (p.iss) { // the note comes straight from the provider over a secure line, so its contents only need to be about us
      const c = JSON.parse(Buffer.from(String(t.id_token).split('.')[1], 'base64url').toString());
      if (!p.iss.includes(c.iss) || c.aud !== p.id || !(c.exp * 1000 > Date.now()) || c.nonce !== trip.nonce) throw new Fail(502, 'provider');
      subject = c.sub; if (name === 'google' && c.email_verified === true) email = String(c.email).toLowerCase();
    } else {
      const proof = createHmac('sha256', p.secret()).update(String(t.access_token)).digest('hex');
      subject = (await ask(`${p.me}?${form({ fields: 'id', access_token: t.access_token, appsecret_proof: proof })}`)).id;
    }
    if (!subject) throw new Fail(502, 'provider');
    const u = findOrMake(name, String(subject), email), ticket = secret();
    sweep(tickets); tickets.set(ticket, { userId: u.id, state, expires: Date.now() + 12e4 });
    return { lang: trip.lang, ticket };
  } catch (e) { if (!(e instanceof Fail)) console.error(e); return { lang: trip.lang, problem: 'provider' }; }
}
export function useTicket(ticket, cookieState) {
  const t = tickets.get(ticket); tickets.delete(ticket);
  const u = t && t.expires > Date.now() && t.state === cookieState && getUser(t.userId);
  if (!u) throw new Fail(400, 'provider');
  return u;
}
export function demoPerson() { if (!DEMO) throw new Fail(404, 'missing'); return findOrMake('demo', secret()); }
