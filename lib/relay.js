// The roads a call can take. A finder (STUN) tells a phone its own address. A relay (TURN) passes the call along when two phones
// cannot reach each other, which is common on mobile networks. Cloudflare's relay wants a password that Orkali makes anew every few hours.
import { ICE, TURN_KEY, TURN_TOKEN, TURN_URL, usable, passes } from './config.js';

const HOUR = 36e5, LASTS = 3 * HOUR, RENEW = HOUR; // short, because it can be copied and used at your cost. A call that goes through the relay can last two hours.
const SPARE = /:(53|5349)\b|:3478\?transport=tcp$|:443(\?transport=udp)?$/; // Cloudflare offers eight addresses. Four do the same work, and a phone finds its way sooner.
let made = null, trouble = '';
async function renew() {
  let next = RENEW;
  try {
    const r = await fetch(`${TURN_URL}/${encodeURIComponent(TURN_KEY)}/credentials/generate-ice-servers`, {
      method: 'POST', signal: AbortSignal.timeout(10000), headers: { authorization: 'Bearer ' + TURN_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: LASTS / 1000 }),
    });
    const all = r.ok ? usable((await r.json()).iceServers) : [], few = all.map(s => ({ ...s, urls: [s.urls].flat().filter(u => !SPARE.test(u)) })).filter(s => s.urls.length);
    const list = passes(few) ? few : all; if (!passes(list)) throw { status: r.status };
    if (!made || trouble) console.log('Video relay: ready.');
    made = { list, until: Date.now() + LASTS - HOUR }; trouble = '';
  } catch (e) { // never the error itself: it could hold the token
    const what = [401, 403, 404].includes(e?.status) ? 'Cloudflare does not know this key. Check TURN_KEY_ID and TURN_KEY_API_TOKEN' : e?.status ? `Cloudflare answered ${e.status}` : 'Cloudflare cannot be reached';
    if (what !== trouble) console.error(`Video relay: ${what}. Until this works, calls between some networks do not connect.`); trouble = what; next = 6e4;
  }
  setTimeout(renew, next).unref();
}
if (TURN_KEY) renew();
// Only for two people who have just been matched: whoever holds the password can send traffic at your cost.
export const roads = () => (made && made.until > Date.now() ? made.list : ICE);
