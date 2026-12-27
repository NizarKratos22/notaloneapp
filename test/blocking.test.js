import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pair } from './support/helper.js';

test('blocked people never meet again', async () => {
  const p = await pair(); p.sa.send({ t: 'block', room: p.ma.room }); await p.sa.wait('ended'); await p.sb.wait('left');
  p.sa.send({ t: 'next' }); p.sb.send({ t: 'next' }); await assert.rejects(p.sa.wait('matched', 3000)); p.end();
});
