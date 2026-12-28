// Profile pictures: what the other person sees while a camera is off. Nobody else sees one before it has been checked.
// Each person has at most three rows: 'ok' (shown in calls), 'wait' (still to be checked) and 'no' (the last one was refused, without the picture).
import { q, Fail, getUser, events } from './store.js';
import { oneImage } from './remote.js';

export const HEAD = 'data:image/jpeg;base64,';
export const isJpeg = (text, max) => typeof text === 'string' && text.length >= 200 && text.length <= max && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(text);
export const bytes = text => Buffer.from(text.slice(HEAD.length), 'base64');
// Width and height as the file itself says. A small file can claim to be huge, and would then freeze the other person's phone.
export function size(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] === 0xff) return null; /* a filler, which could hide the real size */ else if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
  return null;
}
export function checked(image) { // the page cuts every picture to a square of 512
  const s = isJpeg(image, 3e5) && size(bytes(image)); if (!s || s.w !== s.h || s.w < 200 || s.w > 1024) throw new Fail(400, 'picture');
  return image;
}

const row = (id, state) => q('SELECT image,at FROM pictures WHERE user_id=? AND state=?').get(id, state);
export const at = (id, state) => row(id, state)?.at ?? 0;
export function put(id, state, image, when = Date.now()) { q('INSERT OR REPLACE INTO pictures VALUES(?,?,?,?)').run(id, state, image, when); }
export function drop(id, ...states) { for (const s of states) q('DELETE FROM pictures WHERE user_id=? AND state=?').run(id, s); }
const recent = new Map(); // the quick copy starts without the pictures, so they are fetched when somebody needs one, and the last ones are kept
export async function read(id, state) {
  const r = row(id, state); if (!r) return null; if (r.image) return r.image;
  const key = `${id} ${state} ${r.at}`, had = recent.get(key), image = had ?? await oneImage('pictures', id, state).catch(() => null); if (!image) return null;
  recent.delete(key); recent.set(key, image); if (recent.size > 200) recent.delete(recent.keys().next().value);
  return at(id, state) === r.at ? image : null; // it may have been taken away meanwhile
}

export async function accept(id, when) { // the waiting one becomes the one people see
  const image = await read(id, 'wait'); if (!image || at(id, 'wait') !== when) return false;
  put(id, 'ok', image, when); drop(id, 'wait', 'no'); events.emit('me', id); return true;
}
export function refuse(id, when) { // the waiting one, or the one people see now
  const state = ['wait', 'ok'].find(s => at(id, s) === when); if (!state || !when) return false;
  drop(id, state); put(id, 'no', '', when); events.emit('me', id); return true;
}
events.on('status', (id, status) => { if (status === 'underage') drop(id, 'ok', 'wait', 'no'); });
export const waiting = () => q("SELECT p.user_id id, p.at FROM pictures p JOIN users u ON u.id=p.user_id WHERE p.state='wait' AND u.status='verified'").all(); // of people whose 18+ check is done. The others are looked at together with it.
export const has = id => !!getUser(id) && at(id, 'ok') > 0;
