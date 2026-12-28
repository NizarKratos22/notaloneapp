// Short messages between two people who met in a call, for example when the connection was lost.
// One a day is free. More cost gems, or come with VIP. They are kept encrypted, and erased together with the meeting.
import { randomBytes, randomUUID, hkdfSync, createCipheriv, createDecipheriv } from 'node:crypto';
import { COST, RECENT_DAYS } from './config.js';
import { q, tx, ADMIN_KEY, Fail, getUser, isVip, tunisDay, moveGems, count, events, limit, publicMe } from './store.js';
import { partner, blocked, since } from './met.js';

const LONGEST = 300, UNANSWERED = 3; // nobody can be flooded by someone they do not answer
const lock = Buffer.from(hkdfSync('sha256', ADMIN_KEY, '', 'orka messages', 32));
export const hide = text => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', lock, iv); return Buffer.concat([iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]).toString('base64'); };
export const show = text => { try { const b = Buffer.from(text, 'base64'), d = createDecipheriv('aes-256-gcm', lock, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('utf8'); } catch { return '…'; } }; // unreadable: the admin key was changed

export const cost = u => (isVip(u) || u.msg_day !== tunisDay() ? 0 : COST.message);
const between = (a, b) => q('SELECT * FROM messages WHERE ((a=?1 AND b=?2) OR (a=?2 AND b=?1)) AND at>?3 ORDER BY id DESC LIMIT 60').all(a, b, since()).reverse();
const unanswered = (a, b) => { let n = 0; for (const m of between(a, b).reverse()) { if (m.a !== a) break; n++; } return n; };
const reach = (id, them) => them?.status === 'verified' && !blocked(id, them.id);

export function thread(user, { room }) {
  const id = partner(user.id, room), them = id && getUser(id); if (!id || q('SELECT 1 FROM blocks WHERE a=? AND b=?').get(user.id, id)) throw new Fail(404, 'missing');
  if (q('UPDATE messages SET seen=1 WHERE a=? AND b=? AND seen=0').run(id, user.id).changes) events.emit('me', user.id);
  const u = getUser(user.id), price = cost(u); return { me: publicMe(u), name: them?.name ?? null, open: !!reach(u.id, them), wait: unanswered(u.id, id) >= UNANSWERED, cost: price, vip: isVip(u), days: RECENT_DAYS, list: between(u.id, id).map(m => ({ mine: m.a === u.id, text: show(m.text), at: m.at })) };
}
// pay: the price that stood on the button. Nobody pays more than they have seen.
// ref: the page's own number for this message. When an answer is lost, the same message comes again, and must not be sent or paid twice.
export function send(user, { room, text, pay, ref }) {
  const words = String(text ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!words || words.length > LONGEST) throw new Fail(400, 'msg'); const u = getUser(user.id), id = partner(u.id, room); if (u.status !== 'verified') throw new Fail(409, 'step');
  const own = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(ref) ? ref : null; if (own && id && q('SELECT 1 FROM messages WHERE a=? AND b=? AND ref=?').get(u.id, id, own)) return thread(user, { room });
  if (!id || !reach(u.id, getUser(id))) throw new Fail(409, 'msg_no'); if (unanswered(u.id, id) >= UNANSWERED) throw new Fail(409, 'msg_wait');
  const price = cost(u); if (price > (Number.isInteger(pay) ? pay : 0)) throw new Fail(409, 'price'); if (price > u.gems) throw new Fail(409, 'gems'); limit('msg:' + u.id, 60, 36e5);
  tx(() => {
    if (price) { moveGems(u.id, -price, 'message', randomUUID()); count('spent', price); } else if (!isVip(u)) q('UPDATE users SET msg_day=? WHERE id=?').run(tunisDay(), u.id);
    q('INSERT INTO messages(a,b,text,at,ref) VALUES(?,?,?,?,?)').run(u.id, id, hide(words), Date.now(), own);
  });
  events.emit('message', id, u.name); return thread(user, { room });
}
export const wipe = (a, b) => q('DELETE FROM messages WHERE (a=?1 AND b=?2) OR (a=?2 AND b=?1)').run(a, b);
// What someone wrote to the person who reports them, so that the team can judge it. Encrypted as well.
export const quote = (from, to) => { const l = between(from, to).filter(m => m.a === from).slice(-5).map(m => show(m.text)); return l.length ? hide(l.join('\n')) : null; };
events.on('status', (id, status) => { if (status === 'underage') q('DELETE FROM messages WHERE ?1 IN (a,b)').run(id); });
