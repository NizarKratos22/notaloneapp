import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.FAIR_SECONDS = '2';
const { me, pair, pause } = await import('./support/helper.js');

test('gems come back when the video never connected', async () => {
  const p = await pair({}, {}, { gender: 'f' }); assert.equal((await me(p.a)).gems, 20); p.sa.send({ t: 'stop' }); await p.sb.wait('left'); assert.equal((await me(p.a)).gems, 30); p.end();
});
test('gems come back when the other person leaves at once', async () => {
  const p = await pair({}, {}, { gender: 'f' }); p.sb.send({ t: 'live', room: p.mb.room }); await pause(100); p.sb.send({ t: 'next' }); const l = await p.sa.wait('left'); assert.equal(l.back, 10); assert.equal(l.me.gems, 30); p.end();
});
test('gems do not come back when I am the one who skips, or after a real conversation', async () => {
  const p = await pair({}, {}, { gender: 'f' }); p.sa.send({ t: 'live', room: p.ma.room }); await pause(100); p.sa.send({ t: 'stop' }); await p.sb.wait('left'); assert.equal((await me(p.a)).gems, 20); p.end();
  const r = await pair({}, {}, { gender: 'f' }); r.sa.send({ t: 'live', room: r.ma.room }); await pause(2200); r.sb.send({ t: 'stop' }); assert.equal((await r.sa.wait('left')).back, 0); assert.equal((await me(r.a)).gems, 20); r.end();
});
