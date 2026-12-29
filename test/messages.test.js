import { test } from 'node:test';
import assert from 'node:assert/strict';
import { admin, as, me, pair, verified, vip, pause } from './support/helper.js';
const { q } = await import('../lib/store.js'), { tidy } = await import('../lib/met.js');

const talk = (u, room) => as(u)('talk', { room }), write = (u, room, text = 'Salut', pay = 0) => as(u)('message', { room, text, pay }), gems = u => me(u).then(m => m.gems);
const yesterday = u => q("UPDATE users SET msg_day='2020-01-01' WHERE name=?").run(u.name);

test('one message a day is free, the next one costs gems, and nobody pays a price they have not seen', async () => {
  const p = await pair(), room = p.ma.room; p.sa.send({ t: 'stop' }); await p.sb.wait('left'); // the call is over
  assert.equal((await talk(p.a, room)).cost, 0); let r = await write(p.a, room, 'The line dropped'); assert.equal(r.list[0].text, 'The line dropped'); assert.equal(r.list[0].mine, true); assert.equal(r.cost, 5); assert.equal(r.me.gems, 30);
  assert.equal((await write(p.a, room, 'again')).error, 'price'); r = await write(p.a, room, 'again', 5); assert.equal(r.me.gems, 25); assert.equal((await as(p.a)('orders')).gems[0].why, 'message');
  assert.equal((await write(p.b, room, 'Hi')).me.gems, 30); // the other person has a free one of their own
  yesterday(p.a); assert.equal((await talk(p.a, room)).cost, 0); assert.equal((await write(p.a, room, 'new day', 5)).me.gems, 25); // a price that fell meanwhile
  q('UPDATE users SET gems=4 WHERE name=?').run(p.a.name); assert.equal((await write(p.a, room, 'x', 5)).error, 'gems'); assert.equal((await talk(p.a, room)).list.length, 4); p.end();
});
test('with VIP messages cost nothing and leave the free one alone', async () => {
  const p = await pair(), room = p.ma.room; await vip(p.a); for (const x of ['1', '2', '3']) assert.equal((await write(p.a, room, x)).cost, 0); assert.equal(await gems(p.a), 30); assert.equal(q('SELECT msg_day d FROM users WHERE name=?').get(p.a.name).d, null); p.end();
});
test('three messages without an answer are enough', async () => {
  const p = await pair(), room = p.ma.room; await vip(p.a); for (const x of ['1', '2', '3']) await write(p.a, room, x); assert.equal((await write(p.a, room, '4')).error, 'msg_wait'); assert.equal((await talk(p.a, room)).wait, true);
  await write(p.b, room, 'answer'); assert.equal((await write(p.a, room, '4')).list.length, 5); p.end();
});
test('the other person hears about it at once, and it counts as new until it is read', async () => {
  const p = await pair(), room = p.ma.room; await write(p.a, room, 'hello'); const m = await p.sb.wait('message'); assert.equal(m.name, p.a.name); assert.equal(m.me.news, 1); assert.ok(!JSON.stringify(m).includes('hello'));
  assert.equal((await as(p.b)('recent')).calls[0].news, 1); await talk(p.b, room); assert.equal((await me(p.b)).news, 0); assert.equal((await as(p.b)('recent')).calls[0].news, 0); assert.equal((await me(p.a)).news, 0); p.end();
});
test('only the two people who met can read or write', async () => {
  const p = await pair(), c = await verified(), room = p.ma.room; await write(p.a, room); for (const r of [room, 'x', undefined, { a: 1 }]) { assert.equal((await talk(c, r)).error, 'missing'); assert.equal((await write(c, r)).error, 'msg_no'); } p.end();
});
test('a block ends it on both sides, without saying so, and no gems are taken', async () => {
  const p = await pair(), room = p.ma.room; await write(p.a, room, 'one'); p.sb.send({ t: 'block', room }); await p.sb.wait('ended'); assert.equal(q('SELECT count(*) n FROM messages WHERE a=(SELECT id FROM users WHERE name=?)').get(p.a.name).n, 0);
  const r = await talk(p.a, room); assert.equal(r.open, false); assert.equal((await write(p.a, room, 'two', 5)).error, 'msg_no'); assert.equal(await gems(p.a), 30); assert.equal((await talk(p.b, room)).error, 'missing'); p.end();
});
test('what a reported person wrote reaches the team, and nothing else does', async () => {
  const p = await pair(), room = p.ma.room; await write(p.a, room, 'mean words'); await write(p.b, room, 'my own words'); p.sb.send({ t: 'report', room, reason: 'harassment' }); await p.sb.wait('ended');
  const r = (await admin('reports')).reports[0]; assert.equal(r.said, 'mean words'); assert.ok(!q('SELECT said FROM reports ORDER BY id DESC').get().said.includes('mean')); assert.equal(q('SELECT count(*) n FROM messages m JOIN users u ON u.id IN (m.a,m.b) WHERE u.name=?').get(p.a.name).n, 0); p.end();
});
test('messages are unreadable in the database, and go with the meeting or with the account', async () => {
  const p = await pair(), room = p.ma.room; await write(p.a, room, 'secret plan'); const row = q('SELECT * FROM messages ORDER BY id DESC').get(); assert.ok(!JSON.stringify(row).includes('secret'));
  q('UPDATE messages SET at=? WHERE id=?').run(Date.now() - 15 * 864e5, row.id); tidy(); assert.equal((await talk(p.a, room)).list.length, 0);
  await write(p.b, room, 'hey'); await as(p.b)('delete', {}); assert.equal((await talk(p.a, room)).list.length, 0); assert.equal((await talk(p.a, room)).open, false); p.end();
});
test('empty, endless and disguised texts', async () => {
  const p = await pair(), room = p.ma.room; for (const x of ['', '   \n ', null, 'x'.repeat(301)]) assert.equal((await write(p.a, room, x)).error, 'msg'); assert.equal((await talk(p.a, room)).cost, 0); // the free one is still there
  assert.equal((await write(p.a, room, ' a\u202eb\u0007  c\n\n\n\nd ')).list[0].text, 'a b c\n\nd'); assert.equal((await as(p.a)('message', { room, text: { x: 1 }, pay: 5 })).list?.[1].text, '[object Object]'); p.end();
});
test('the same message sent again after a lost answer is not sent or paid twice', async () => {
  const p = await pair(), room = p.ma.room, ref = n => `00000000-0000-4000-8000-00000000000${n}`, w = (text, pay, ref) => as(p.a)('message', { room, text, pay, ref });
  assert.equal((await w('one', 0, ref(1))).list.length, 1); assert.equal((await w('one', 0, ref(1))).list.length, 1); // the free one: no price error either
  assert.equal((await w('two', 5, ref(2))).me.gems, 25); const again = await w('two', 5, ref(2)); assert.equal(again.me.gems, 25); assert.equal(again.list.length, 2); assert.equal((await w('three', 5, ref(3))).me.gems, 20); assert.equal((await w('three', 5, ref(3))).list.length, 3); // also when it was the last one allowed
  await write(p.b, room, 'answer'); for (const bad of ['1', 7, { a: 1 }]) assert.equal((await w('odd', 5, bad)).code, 200, String(bad)); p.end();
});
test('a number from one conversation does not make a message to somebody else free', async () => {
  const p = await pair(), ref = '00000000-0000-4000-8000-0000000000aa', c = await verified(); q("INSERT INTO met VALUES('second',(SELECT id FROM users WHERE name=?),?,?)").run(p.a.name, c.id, Date.now());
  await write(p.a, p.ma.room, 'free'); for (const room of [p.ma.room, 'second']) assert.equal((await as(p.a)('message', { room, text: 'x', pay: 5, ref })).code, 200); assert.equal(await gems(p.a), 20); p.end();
});
test('a message is found again after many newer calls, and never outlives the meeting', async () => {
  const p = await pair(), room = p.ma.room, id = q('SELECT id FROM users WHERE name=?').get(p.b.name).id; await write(p.a, room, 'hello'); for (let i = 0; i < 40; i++) q('INSERT INTO met VALUES(?,?,?,?)').run(`new${i}`, id, `someone${i}`, Date.now() + 1000 + i);
  let { calls } = await as(p.b)('recent'); assert.equal(calls.length, 31); assert.equal(calls.at(-1).room, room); assert.equal(calls.at(-1).news, 1); await talk(p.b, room); ({ calls } = await as(p.b)('recent')); assert.equal(calls.at(-1).room, room); // also once it is read
  await write(p.a, room, 'late', 5); q('UPDATE met SET at=? WHERE room=?').run(Date.now() - 15 * 864e5, room); tidy(); assert.equal((await me(p.b)).news, 0); assert.equal(q('SELECT count(*) n FROM messages WHERE b=?').get(id).n, 0); q("DELETE FROM met WHERE room LIKE 'new%'").run(); p.end();
});
test('what a reported person wrote goes with their account', async () => {
  const p = await pair(), room = p.ma.room; await write(p.a, room, 'my number'); p.sb.send({ t: 'report', room, reason: 'scam' }); await p.sb.wait('ended'); assert.equal((await admin('reports')).reports[0].said, 'my number');
  await as(p.b)('delete', {}); assert.equal((await admin('reports')).reports[0].said, 'my number'); await as(p.a)('delete', {}); const r = (await admin('reports')).reports[0]; assert.equal(r.said, null); assert.equal(r.reason, 'scam'); p.end();
});
test('the clean-up leaves alone what it has already cleaned, so that a start does not save everything again', async () => {
  const { tidy } = await import('../lib/met.js'), old = Date.now() - 40 * 864e5; for (let i = 0; i < 5; i++) q("INSERT INTO gem_moves(user_id,delta,why,ref,at) VALUES('z',-5,'match',?,?)").run('room' + i, old);
  const changed = () => { const a = q('SELECT total_changes() n').get().n; tidy(); return q('SELECT total_changes() n').get().n - a; }; assert.ok(changed() >= 5); assert.ok(q("SELECT ref=id same, at%86400000 h FROM gem_moves WHERE user_id='z'").all().every(m => m.same && !m.h)); assert.equal(changed(), 0);
});
test('writing during a call is free, reaches only the two of them, and is not saved', async () => {
  const p = await pair(), room = p.ma.room; for (let i = 1; i < 8; i++) p.sa.send({ t: 'text', room, text: ` line   ${i}\u202e ` }); p.sa.send({ t: 'text', room: 'wrong', text: 'x' }); p.sb.send({ t: 'text', room, text: 'hi' });
  assert.deepEqual(await p.sb.wait('text'), { t: 'text', room, text: 'line 1' }); assert.deepEqual(await p.sa.wait('text'), { t: 'text', room, text: 'line 1', mine: true }); assert.equal(await gems(p.a), 30); assert.equal((await talk(p.a, room)).list.length, 0); assert.equal((await talk(p.a, room)).cost, 0);
  for (const text of ['', '   ', 'x'.repeat(301), null]) { p.sb.send({ t: 'text', room, text }); assert.equal((await p.sb.wait('unsaid')).room, room); }
  for (let i = 0; i < 20; i++) p.sb.send({ t: 'text', room, text: 'spam' }); await p.sb.wait('unsaid'); // nobody can flood the other person
  p.sa.send({ t: 'stop' }); await p.sb.wait('left'); p.sa.send({ t: 'text', room, text: 'after' }); p.sb.send({ t: 'report', room, reason: 'scam' }); await p.sb.wait('noted');
  assert.equal((await admin('reports')).reports.find(r => r.target === p.a.name).said, 'line 3\nline 4\nline 5\nline 6\nline 7'); p.end();
});
