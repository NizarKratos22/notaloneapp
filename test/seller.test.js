import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakes } from './support/fakes.js';
const f = await fakes(); process.env.SELLER_PHONE = ''; process.env.DEMO = '1';
const { as, req, verified } = await import('./support/helper.js');

test('payment keys alone sell nothing: the seller has to be named first', async () => {
  const c = await req('/api/config'); assert.deepEqual(c.gateways, ['demo']); const u = await verified();
  assert.equal((await as(u)('buy', { product: 'vip_week', gateway: 'konnect', agree: true })).code, 503); assert.equal((await as(u)('buy', { product: 'vip_week', gateway: 'flouci', agree: true })).code, 503); assert.deepEqual(f.konnect, {});
});
