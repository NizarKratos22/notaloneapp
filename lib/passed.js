// The people Amazon let in by itself. Their last selfie stays for some days, encrypted, so that somebody from the team can look again.
// It is gone after that time, as soon as somebody has looked, or when the account is no longer open.
import { SELFIE_DAYS, AWS_ID } from './config.js';
import { q, events, ageOn } from './store.js';
import { hide, show } from './sealed.js';
import { oneImage } from './remote.js';
import * as pictures from './pictures.js';

const MOST = 300, PAGE = 8; // the free database holds 500 MB, and a selfie takes up to 0.7
export const at = id => q('SELECT at FROM passed WHERE user_id=?').get(id)?.at ?? 0;
export const erase = id => { q('DELETE FROM passed WHERE user_id=?').run(id); };
const KEEP = (SELFIE_DAYS - 1) * 864e5; // one day less than people are told: the clean-up runs once an hour, and not at all while a free host sleeps
export const old = () => Date.now() - KEEP;
let arrived = 0; // grows with everybody who comes in
export const last = () => arrived; // tells the desk that there is somebody new
export function keep(id, { image, gesture, at }, said) {
  arrived = Math.max(arrived + 1, Date.now());
  q('INSERT OR REPLACE INTO passed(user_id,gesture,at,said,image) VALUES(?,?,?,?,?)').run(id, gesture, at, said ? JSON.stringify(said) : null, hide(image));
  q('DELETE FROM passed WHERE user_id IN (SELECT user_id FROM passed ORDER BY at DESC LIMIT -1 OFFSET ?)').run(MOST);
}
export const tidy = () => { q('DELETE FROM passed WHERE at<?').run(old()); };
if (!AWS_ID) q('DELETE FROM passed').run(); // without Amazon nobody is told that selfies stay
arrived = q('SELECT max(at) at FROM passed').get().at ?? 0; tidy(); setInterval(tidy, 36e5).unref(); // also at the start: a free host seldom runs for a whole hour
events.on('status', (id, status) => { if (status !== 'verified') erase(id); });

const twice = async look => await look().catch(() => null) ?? await look().catch(() => null); // a line that was cut opens again
async function selfie(id, at) { // null: it cannot be read just now, or not any more
  const row = q('SELECT image FROM passed WHERE user_id=? AND at=?').get(id, at), text = row && (row.image || await twice(() => oneImage('passed', id))); if (!text) return null;
  try { return show(text); } catch { q('DELETE FROM passed WHERE user_id=? AND at=?').run(id, at); return null; } // locked with another admin key
}
// Everybody the team has not looked at yet: with the selfie, or with only the picture that Amazon accepted.
const FROM = `FROM users u LEFT JOIN passed s ON s.user_id=u.id LEFT JOIN pictures p ON p.user_id=u.id AND p.state='ok'
    AND EXISTS (SELECT 1 FROM desk_log l WHERE l.user_id=u.id AND l.what='ai_face' AND l.at>=p.at AND l.id>coalesce((SELECT max(id) FROM desk_log WHERE user_id=u.id AND what IN ('ai_fine','approve','open')),0))
  WHERE u.status='verified' AND (s.user_id IS NOT NULL OR p.user_id IS NOT NULL)`, SORT = 'max(coalesce(s.at,0),coalesce(p.at,0))';
export async function list(before) { // the newest first. before: the last one the page already shows
  const rows = q(`SELECT u.id,u.name,u.dob,u.gender,s.gesture,s.at,s.said,${SORT} sort ${FROM} AND ${SORT}<? ORDER BY sort DESC LIMIT ?`).all(before > 0 ? before : 9e15, PAGE + 1);
  return { days: SELFIE_DAYS, last: last(), more: rows.length > PAGE, total: q(`SELECT count(*) n ${FROM}`).get().n, people: await Promise.all(rows.slice(0, PAGE).map(async ({ dob, said, ...p }) => {
    const [image, face] = await Promise.all([p.at ? selfie(p.id, p.at) : null, twice(() => pictures.read(p.id, 'ok'))]), faceAt = pictures.at(p.id, 'ok');
    return { ...p, at: p.at && at(p.id) === p.at ? p.at : null, age: ageOn(dob), said: said ? JSON.parse(said) : null, image, face, faceAt: face ? faceAt : 0, lost: !face && faceAt > 0 }; // lost: there is a picture, but it cannot be read just now
  })) };
}
