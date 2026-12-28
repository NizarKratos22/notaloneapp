// The session, requests to the server, and the live connection used for matching.
import { problem } from '/i18n.js';

// In demo mode every tab is its own person, so two tabs can call each other. Real people stay signed in.
let store = sessionStorage;
export const remember = demo => { store = demo ? sessionStorage : localStorage; };
export const token = { get: () => store.getItem('token'), set: v => store.setItem('token', v), drop: () => store.removeItem('token') };
let signedOut = () => {};
export const onSignedOut = f => { signedOut = f; };
// Signed out in another tab: this one must not go on showing what belongs to that person. Somebody else signed in there: start again as them.
addEventListener('storage', e => { if (e.key === 'token' && e.storageArea === store && e.oldValue) e.newValue ? location.reload() : signedOut(); });

export async function api(path, body) {
  let r;
  try {
    r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { authorization: 'Bearer ' + (token.get() ?? '') } });
  } catch { throw problem('net'); }
  const v = await r.json().catch(() => ({}));
  if (r.status === 401 && token.get()) { token.drop(); signedOut(); }
  if (!r.ok) throw Object.assign(problem(v.error), { code: v.error });
  return v;
}

/* One connection for matching and calls. `heard` gets every message, `dropped` is called when it ends without us asking. */
let ws = null, ready = null;
export const say = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
setInterval(() => say({ t: 'here' }), 3e5); // a free host sleeps when it hears nothing for 15 minutes, also during a long call
addEventListener('offline', () => ws?.close()); // no network at all: do not wait for minutes to find out
export const hangUpLine = () => { const s = ws; ws = ready = null; s?.close(); };
export function connect({ heard, dropped }) {
  return ready ??= new Promise((ok, no) => {
    const s = ws = new WebSocket(location.origin.replace('http', 'ws') + '/ws');
    s.onopen = () => s.send(JSON.stringify({ t: 'auth', token: token.get() }));
    s.onmessage = e => {
      if (ws !== s) return;
      const m = JSON.parse(e.data);
      if (m.t === 'ready') return ok();
      if (m.t === 'kicked') { ws = ready = null; no(problem('drop')); } // the server ends it on purpose, so this is not a lost connection
      heard(m);
    };
    s.onclose = () => { no(problem('drop')); if (ws === s) { ws = ready = null; dropped(); } };
  });
}
