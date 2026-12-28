// Who met whom in the last days. It lets people report, block or write to someone after a call.
import { RECENT_DAYS } from './config.js';
import { q } from './store.js';

export const since = () => Date.now() - RECENT_DAYS * 864e5;
export const blocked = (a, b) => !!q('SELECT 1 FROM blocks WHERE (a=? AND b=?) OR (a=? AND b=?)').get(a, b, b, a);
export const partner = (id, room) => { const r = q('SELECT a,b FROM met WHERE room=? AND (a=? OR b=?) AND at>?').get(String(room ?? ''), id, id, since()); return r && (r.a === id ? r.b : r.a); };
// The last 30 calls, and the last one with everybody there are messages with. news: how many of theirs were not read yet, told once for each person.
export function recent(id) {
  const seen = new Set(), news = new Map(q('SELECT a, count(*) n FROM messages WHERE b=? AND seen=0 GROUP BY a').all(id).map(m => [m.a, m.n]));
  const talked = new Set(q('SELECT CASE WHEN a=?1 THEN b ELSE a END who FROM messages WHERE a=?1 OR b=?1').all(id).map(m => m.who));
  const list = q(`SELECT m.room, m.at, u.name, CASE WHEN m.a=?1 THEN m.b ELSE m.a END who FROM met m LEFT JOIN users u ON u.id = CASE WHEN m.a=?1 THEN m.b ELSE m.a END
    WHERE (m.a=?1 OR m.b=?1) AND m.at>?2 AND NOT EXISTS (SELECT 1 FROM blocks WHERE a=?1 AND b=CASE WHEN m.a=?1 THEN m.b ELSE m.a END) ORDER BY m.at DESC`).all(id, since());
  return list.map(({ who, ...c }, i) => { const again = seen.has(who); seen.add(who); return (i < 30 || (!again && talked.has(who))) && { ...c, news: again ? 0 : news.get(who) ?? 0 }; }).filter(Boolean);
}
// The gems paid for a match lose its number and its hour, so that they cannot tell who met whom either. Messages go together with the meeting.
export const tidy = () => {
  q('DELETE FROM met WHERE at<?').run(since()); q('DELETE FROM messages WHERE at<? OR NOT EXISTS (SELECT 1 FROM met m WHERE (m.a=messages.a AND m.b=messages.b) OR (m.a=messages.b AND m.b=messages.a))').run(since()); q("UPDATE gem_moves SET ref=id, at=at-at%86400000 WHERE why IN ('match','back','message') AND at<? AND ref IS NOT id").run(since());
  q("DELETE FROM gone WHERE user_id NOT IN (SELECT a FROM met UNION SELECT b FROM met UNION SELECT b FROM blocks UNION SELECT target FROM reports)").run(); q('DELETE FROM desk_log WHERE at<?').run(Date.now() - 365 * 864e5);
};
tidy(); setInterval(tidy, 36e5).unref(); // also at the start: a free host seldom runs for a whole hour
