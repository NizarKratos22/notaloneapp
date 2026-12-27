import { test } from 'node:test';
import assert from 'node:assert/strict';
import { as, me, verified, sock, pair, online, pause, admin } from './support/helper.js';

test('one underage report removes the person at once', async () => {
  const p = await pair(); p.sa.send({ t: 'report', room: p.ma.room, reason: 'underage' });
  assert.equal((await p.sb.wait('kicked')).reason, 'suspended'); assert.equal((await me(p.b)).status, 'suspended'); p.end();
});
test('other reasons need three different reporters', async () => {
  const bad = await verified(), sb = await sock(bad); await sb.wait('ready');
  for (const reason of ['harassment', 'fake', 'scam']) {
    assert.equal((await me(bad)).status, 'verified');
    const u = await verified(), s = await sock(u); await s.wait('ready'); sb.send({ t: 'next' }); s.send({ t: 'next' });
    const m = await s.wait('matched'); s.send({ t: 'report', room: m.room, reason }); await s.wait('ended'); s.close();
  }
  assert.equal((await me(bad)).status, 'suspended');
});
test('someone who leaves at once can still be reported, without disturbing what goes on now', async () => {
  const p = await pair(), before = (await as(p.a)('recent')).calls; assert.equal(before.length, 1); assert.equal(before[0].name, p.b.name); assert.equal(before[0].room, p.ma.room);
  p.sb.send({ t: 'stop' }); await p.sa.wait('left'); p.sa.send({ t: 'next' }); await p.sa.wait('waiting');
  p.sa.send({ t: 'report', room: p.ma.room, reason: 'underage' }); assert.equal((await p.sa.wait('noted')).why, 'reported'); assert.equal((await p.sb.wait('kicked')).reason, 'suspended');
  assert.equal((await as(p.a)('recent')).calls.length, 0); // gone from the list, and blocked
  const c = await online(); c.s.send({ t: 'next' }); assert.equal((await p.sa.wait('matched')).name, c.u.name); c.s.close(); p.end(); // still in the queue
});
test('a call can only be reported or blocked by the two people who were in it', async () => {
  const p = await pair(), x = await online(); x.s.send({ t: 'report', room: p.ma.room, reason: 'underage' }); x.s.send({ t: 'block', room: p.ma.room }); await pause(150);
  assert.equal((await me(p.b)).status, 'verified'); assert.equal((await me(p.a)).status, 'verified'); assert.ok(!x.s.got.length); assert.equal((await as(x.u)('recent')).calls.length, 0); x.s.close(); p.end();
});
test('one person cannot empty the room by calling everyone a minor', async () => {
  const bad = await online(); let last;
  for (let i = 0; i < 6; i++) {
    const c = await online(); bad.s.send({ t: 'next' }); c.s.send({ t: 'next' }); const m = await bad.s.wait('matched');
    bad.s.send({ t: 'report', room: m.room, reason: 'underage' }); bad.s.send({ t: 'report', room: m.room, reason: 'underage' }); await bad.s.wait('ended'); await pause(50); last = c; if (i < 5) assert.equal((await me(c.u)).status, 'suspended', 'nr ' + i); c.s.close();
  }
  assert.equal((await me(last.u)).status, 'verified'); assert.equal((await admin('reports')).reports.filter(r => r.target === last.u.name).length, 1); bad.s.close(); // the desk still sees it, once
});
