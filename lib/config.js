// Every setting, price and list in one place. Environment variables win over the defaults.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

for (const k in process.env) if (process.env[k] === '') delete process.env[k]; // a blank line in the settings file is the same as no line
const env = process.env, num = (v, d) => (v === undefined || v === '' ? d : Number(v));
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const PORT = num(env.PORT, 4321);
export const DATA = env.DATA_DIR ?? path.join(ROOT, 'data');
// Demo mode shows login codes on screen and uses pretend payments. Never expose it to the internet.
export const DEMO = env.DEMO !== '0';
// How two phones find each other, see lib/relay.js. A browser refuses the whole call when one address is wrong, so those are left out here.
const right = s => { const u = [s?.urls].flat(); return u.length > 0 && u.every(x => /^(stuns?:[^\s/?#]+|turns?:[^\s/?#]+(\?transport=(udp|tcp))?)$/.test(x)) && (!u.some(x => x.startsWith('turn')) || (typeof s.username === 'string' && typeof s.credential === 'string')); };
export const usable = list => (Array.isArray(list) ? list.filter(right) : []), passes = list => JSON.stringify(list).includes('"turn'); // a finder alone cannot pass a call along
const typed = (() => { try { return JSON.parse(env.ICE_SERVERS ?? '[]'); } catch { return null; } })();
export const ICE = usable(typed); if (ICE.length !== typed?.length) console.error('ICE_SERVERS is not complete: what cannot be used is left out. A turn: address needs a username and a credential.');
const both = env.TURN_KEY_ID?.trim() && env.TURN_KEY_API_TOKEN?.trim(); if (!both && (env.TURN_KEY_ID || env.TURN_KEY_API_TOKEN)) console.error('TURN_KEY_ID and TURN_KEY_API_TOKEN belong together: one of them is missing.');
export const TURN_KEY = both ? env.TURN_KEY_ID.trim() : '', TURN_TOKEN = both ? env.TURN_KEY_API_TOKEN.trim() : '', TURN_URL = env.TURN_URL ?? 'https://rtc.live.cloudflare.com/v1/turn/keys';
export const CAN_RELAY = !!TURN_KEY || passes(ICE);
export const RELAY = env.FORCE_RELAY === '1'; // a promise that callers never see each other's address, so it is kept even when no relay works
if (RELAY && !CAN_RELAY) console.error('FORCE_RELAY needs a TURN server. Without one no call can connect.');
// Amazon Rekognition, see lib/faces.js. Without these keys the team looks at everybody.
const amazon = env.AWS_ACCESS_KEY_ID?.trim() && env.AWS_SECRET_ACCESS_KEY?.trim(); if (!amazon && (env.AWS_ACCESS_KEY_ID || env.AWS_SECRET_ACCESS_KEY)) console.error('AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY belong together: one of them is missing.');
export const AWS_ID = amazon ? env.AWS_ACCESS_KEY_ID.trim() : '', AWS_SECRET = amazon ? env.AWS_SECRET_ACCESS_KEY.trim() : '', AWS_REGION = (env.AWS_REGION ?? 'eu-west-1').trim(), FACES_URL = env.FACES_URL ?? '';
export const FACE_CHECKS = num(env.FACE_CHECKS_A_DAY, 300); // each costs less than one US cent. Above this many a day the team looks, so that nobody can run up a bill.
export const TRUST_PROXY = env.TRUST_PROXY === '1';
export const IP_HEADER = (env.IP_HEADER ?? '').toLowerCase(); // the header in which the host writes the visitor's address, when it has one of its own. Visitors must not be able to set it themselves.

// The public address. Sign-in and payment companies send people back to it. Demo mode stays on this computer.
let site = env.SITE_URL ?? env.RENDER_EXTERNAL_URL ?? (DEMO ? undefined : 'https://orkali.com');
export const setSite = u => { site ??= u; };
export const siteUrl = () => (site ?? `http://localhost:${PORT}`).replace(/\/+$/, '');

export const LANGS = ['Derja', 'Français', 'English', 'العربية', 'Italiano', 'Deutsch'];
export const INTERESTS = ['Football', 'Music', 'Gaming', 'Films', 'Travel', 'Tech', 'Food', 'Studies'];
export const GENDERS = ['f', 'm', 'x']; // x: prefers not to say. Only ever met in open matches.
export const GESTURES = ['three', 'ear', 'thumb', 'head', 'peace']; // text lives in public/i18n as g_*
export const REASONS = ['underage', 'nudity', 'harassment', 'scam', 'fake', 'other'];
export const LINE_MINUTES = 30; // how long the last lines written in a call stay in memory for a report. The privacy page says so
export const TERMS_VERSION = env.TERMS_VERSION ?? '2026-12-29'; // a date, or a date and an hour. Change it whenever the rules, privacy or sales texts change
export const TEXTS_CHECKED = env.TEXTS_CHECKED === '1'; // a lawyer has read those texts. Until then they carry a "draft" note.
export const HOSTED_BY = env.HOSTED_BY ?? '', INPDP_NUMBER = env.INPDP_NUMBER ?? ''; // shown on the privacy page: who runs the server and where, and the number of the data declaration
export const REPORTS_TO_SUSPEND = 3;
export const INSTANT_REPORTS = 5; // a day per person: how many 'looks under 18' reports remove someone before anybody has looked
export const SELFIE_DAYS = 7;     // how long the selfies of somebody Amazon let in stay for a second look. The texts in public/i18n name this number too
export const RECENT_DAYS = 14;    // how long a finished call can still be reported

// Tunisian law 2000-83 (article 25) wants the seller's name, address and phone shown before anyone pays.
// Real payments stay switched off until these are filled in.
export const SELLER = { name: env.SELLER_NAME ?? '', address: env.SELLER_ADDRESS ?? '', phone: env.SELLER_PHONE ?? '', email: env.SELLER_EMAIL ?? '', number: env.SELLER_NUMBER ?? '' };
export const SELLER_READY = !!(SELLER.name && SELLER.address && SELLER.phone && SELLER.email);

/* ---------- business model ---------- */
// Meeting people is free. Choosing who costs gems for each match, or nothing with VIP.
// Prices are in millimes (1 DT = 1000), tax included. These are the first values: what the team saves on the desk wins (settings.js).
export const PRODUCTS = {
  vip_week: { vip: 7, price: 9000 },
  vip_month: { vip: 30, price: 25000 },
  vip_season: { vip: 90, price: 60000 },
  gems_s: { gems: 50, price: 3000 },
  gems_m: { gems: 180, price: 9000 },
  gems_l: { gems: 550, price: 24000 },
};
export const COST = { gender: 10, lang: 5, interest: 5, message: 5 }; // gems for one match with that filter on, and for one message after the free one of the day
export let WELCOME_GEMS = num(env.WELCOME_GEMS, 30);       // given once, when the 18+ check is passed
export let FREE_MATCHES = num(env.FREE_MATCHES, 0);        // open matches a day without VIP, 0 = no limit
export const tune = v => { if ('welcome' in v) WELCOME_GEMS = v.welcome; if ('free' in v) FREE_MATCHES = v.free; };
export const FAIR_SECONDS = num(env.FAIR_SECONDS, 10);     // gems come back if the other person leaves sooner than this
export const LANGUAGE_HOLD = num(env.LANGUAGE_HOLD, 10);    // seconds to hold out for someone with a common language
export const REMATCH_HOLD = num(env.REMATCH_HOLD, 6);      // seconds to hold out for someone new before meeting the same person again
export const SHOW_ONLINE_FROM = num(env.SHOW_ONLINE_FROM, 20); // below this many people the live count stays hidden
