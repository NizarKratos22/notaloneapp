import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakes } from './support/fakes.js';
process.env.FIRST_LOOK_MS = '300'; process.env.WELCOME_GEMS = '0';
const f = await fakes();
const H = await import('./support/helper.js');
const { as, admin, me, verified, sock, pause, req } = H, { q } = await import('../lib/store.js'), { PRODUCTS } = await import('../lib/config.js');
const konnectSays = (ref, h = {}) => fetch(`${H.base}/pay/konnect?payment_ref=${ref}`, { redirect: 'manual', headers: h });
const flouciSays = e => fetch(`${H.base}/pay/flouci`, { method: 'POST', ...e });
const start = async (u, product, gateway) => { const r = await as(u)('buy', { product, gateway, lang: 'fr', agree: true }); return { ...r, ref: r.link?.split('/').pop() }; };
const settleK = ref => Object.assign(f.konnect[ref], { status: 'completed', reachedAmount: f.konnect[ref].amount });

test('Konnect: the right request, and gems once however often it is announced', async () => {
  const u = await verified(), o = await start(u, 'gems_s', 'konnect'), sent = f.konnect[o.ref].sent;
  assert.equal(sent.amount, 3000); assert.equal(sent.token, 'TND'); assert.equal(sent.receiverWalletId, 'k-wallet'); assert.equal(sent.orderId, o.order); assert.equal(sent.webhook, H.base + '/pay/konnect'); assert.deepEqual(sent.acceptedPaymentMethods, ['wallet', 'bank_card', 'e-DINAR']);
  settleK(o.ref); await Promise.all([konnectSays(o.ref), konnectSays(o.ref), konnectSays(o.ref)]); await konnectSays(o.ref);
  assert.equal((await me(u)).gems, 50); assert.equal((await as(u)('orders')).orders.length, 1);
});
test('a message alone is never believed', async () => {
  const u = await verified(), o = await start(u, 'gems_l', 'konnect'); assert.equal((await konnectSays(o.ref)).status, 200); assert.equal((await me(u)).gems, 0);
  Object.assign(f.konnect[o.ref], { status: 'completed', reachedAmount: 100 }); q('UPDATE orders SET checked_at=0 WHERE id=?').run(o.order); await konnectSays(o.ref); assert.ok(q('SELECT checked_at c FROM orders WHERE id=?').get(o.order).c); assert.equal((await me(u)).gems, 0); // paid too little
  assert.equal((await konnectSays('made-up')).status, 200);
});
test('a finished Konnect payment for another order, or without one, gives nothing here', async () => {
  const u = await verified(); for (const twist of [{ orderId: 'someone-elses' }, { orderId: undefined }, { token: 'EUR' }, { amount: 10, reachedAmount: 3000 }]) { const o = await start(u, 'gems_s', 'konnect'); settleK(o.ref); Object.assign(f.konnect[o.ref], twist); await konnectSays(o.ref); }
  assert.equal((await me(u)).gems, 0);
});
test('nothing is sold without the explicit yes to start right away', async () => {
  const u = await verified(), r = await as(u)('buy', { product: 'gems_s', gateway: 'konnect', lang: 'fr' }); assert.equal(r.code, 400); assert.equal(r.error, 'agree');
});
test('the browser that comes back from Konnect lands in the app in its language', async () => {
  const u = await verified(), o = await start(u, 'gems_s', 'konnect'), r = await konnectSays(o.ref, { accept: 'text/html,application/xhtml+xml' }); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/fr/app#order=' + o.order);
});
test('Flouci: signed message gives VIP, and a second purchase adds to it', async () => {
  const u = await verified(), o = await start(u, 'vip_month', 'flouci'), sent = f.flouci[o.ref].sent;
  assert.equal(sent.amount, '25000'); assert.equal(sent.webhook_version, 2); assert.equal(sent.accept_card, true); assert.ok(sent.developer_tracking_id.length <= 50); assert.equal(sent.success_link, `${H.base}/pay/back/${o.order}`);
  Object.assign(f.flouci[o.ref], { status: 'SUCCESS', type: 'wallet' }); assert.equal((await flouciSays(f.flouciEvent(o.ref))).status, 200); await flouciSays(f.flouciEvent(o.ref));
  const days = async () => Math.round(((await me(u)).vip - Date.now()) / 864e5); assert.equal(await days(), 30);
  const p = await start(u, 'vip_week', 'flouci'); f.flouci[p.ref].status = 'SUCCESS'; await flouciSays(f.flouciEvent(p.ref)); assert.equal(await days(), 37);
});
test('Flouci: forged, old or altered messages are refused', async () => {
  const u = await verified(), o = await start(u, 'vip_week', 'flouci'), now = Math.floor(Date.now() / 1000), good = f.flouciEvent(o.ref);
  for (const e of [f.flouciEvent(o.ref, 'payment.succeeded', now, 'wrong'), f.flouciEvent(o.ref, 'payment.succeeded', now - 900), { ...good, body: good.body + ' ' }, { ...good, headers: { 'content-type': 'application/json' } }]) assert.equal((await flouciSays(e)).status, 400);
  assert.equal((await me(u)).vip, 0);
});
test('coming back before the message works too, and counts once', async () => {
  const u = await verified(), s = await sock(u); await s.wait('ready'); const o = await start(u, 'gems_m', 'flouci'); Object.assign(f.flouci[o.ref], { status: 'SUCCESS', type: 'card' });
  const r = await fetch(`${H.base}/pay/back/${o.order}?payment_id=${o.ref}`, { redirect: 'manual' }); assert.equal(r.headers.get('location'), '/fr/app#order=' + o.order);
  await flouciSays(f.flouciEvent(o.ref)); const v = await as(u)('order', { id: o.order }); assert.equal(v.status, 'paid'); assert.equal(v.me.gems, 180); assert.equal((await s.wait('me')).me.gems, 180); s.close();
});
test('a refused payment is shown as failed and gives nothing', async () => {
  const u = await verified(), o = await start(u, 'vip_week', 'flouci'); f.flouci[o.ref].status = 'FAILURE'; await flouciSays(f.flouciEvent(o.ref, 'payment.failed'));
  assert.equal((await as(u)('order', { id: o.order })).status, 'failed'); assert.equal((await me(u)).vip, 0); assert.equal((await as(u)('orders')).orders.length, 0);
});
test('a lost message is found again without anyone asking', async () => {
  const u = await verified(), o = await start(u, 'gems_s', 'konnect'); settleK(o.ref); await pause(900); assert.equal((await me(u)).gems, 50);
});
test('when the company is down nothing is sold', async () => {
  const u = await verified(); f.down = true; const r = await start(u, 'gems_s', 'konnect'); f.down = false; assert.equal(r.code, 502); assert.equal(r.error, 'pay_down'); assert.equal((await me(u)).gems, 0);
});
test('unknown goods and unknown companies are refused, and orders are private', async () => {
  const u = await verified(), v = await verified(); assert.equal((await start(u, 'gems_free', 'konnect')).code, 400); assert.equal((await start(u, 'toString', 'konnect')).code, 400); assert.equal((await start(u, 'gems_s', 'cash')).code, 503);
  const o = await start(u, 'gems_s', 'konnect'); assert.equal((await as(v)('order', { id: o.order })).code, 404);
  assert.deepEqual((await req('/api/config')).gateways, ['flouci', 'konnect']); // pretend payments disappear once a real company is connected
});
test('buyers see who is selling, and where every gem went', async () => {
  assert.deepEqual((await req('/api/config')).seller, { name: 'Test Seller', address: '1 rue Test, Tunis', phone: '+216 00 000 000', email: 'seller@example.test', number: '' });
  const u = await verified(), o = await start(u, 'gems_s', 'konnect'); settleK(o.ref); await konnectSays(o.ref); const { gems } = await as(u)('orders'); assert.equal(gems.length, 1); assert.equal(gems[0].delta, 50); assert.equal(gems[0].why, 'order');
});
test('the desk sees the money, and a refund takes back what was bought', async () => {
  const u = await verified(), a = await start(u, 'gems_s', 'konnect'), b = await start(u, 'vip_week', 'konnect'); for (const o of [a, b]) { settleK(o.ref); await konnectSays(o.ref); }
  const m = await admin('money'); assert.ok(m.today >= 12000); assert.ok(m.vips >= 1); assert.ok(m.orders.some(o => o.id === a.order && o.name === u.name));
  await admin('refund', { id: a.order }); await admin('refund', { id: b.order }); const x = await me(u); assert.equal(x.gems, 0); assert.equal(x.vip, 0); assert.equal((await admin('refund', { id: a.order })).code, 409);
});
test('a payment for a deleted account stays on the desk', async () => {
  const u = await verified(), o = await start(u, 'gems_s', 'konnect'); await as(u)('delete', {}); settleK(o.ref); await konnectSays(o.ref);
  const kept = (await admin('money')).orders.find(x => x.id === o.order); assert.equal(kept.status, 'paid'); assert.equal(kept.name, null); assert.equal(kept.undelivered, true);
});
test('the desk can tell two buyers apart: it sees the email and the number of the payment company', async () => {
  const u = await verified(), o = await start(u, 'gems_s', 'konnect'); settleK(o.ref); await konnectSays(o.ref); const row = (await admin('money')).orders.find(x => x.id === o.order); assert.equal(row.email, u.email); assert.equal(row.ref, o.ref); assert.equal(row.undelivered, false);
});
test('nobody can make Orkali ask the payment company again and again', async () => {
  const u = await verified(), a = await start(u, 'gems_s', 'flouci'), b = await start(u, 'gems_s', 'konnect'), asked = () => [a, b].map(o => q('SELECT checked_at c FROM orders WHERE id=?').get(o.order).c); // every question to a company leaves its time here
  await fetch(`${H.base}/pay/back/${a.order}`, { redirect: 'manual' });
  q('UPDATE orders SET checked_at=? WHERE id IN (?,?)').run(Date.now() + 5000, a.order, b.order); const before = asked();
  for (let i = 0; i < 20; i++) { await fetch(`${H.base}/pay/back/${a.order}`, { redirect: 'manual' }); await konnectSays(b.ref); } assert.deepEqual(asked(), before);
});
test('a paid order is not dropped because the company was silent for hours', async t => {
  t.mock.method(console, 'error', () => {}); const u = await verified(), o = await start(u, 'gems_s', 'konnect'), p = await start(u, 'gems_s', 'konnect'); settleK(o.ref); f.down = true;
  q("UPDATE orders SET made_at=made_at-11000000, checked_at=NULL WHERE id IN (?,?)").run(o.order, p.order); await pause(800); assert.equal(q('SELECT status s FROM orders WHERE id=?').get(o.order).s, 'open');
  f.down = false; await pause(800); assert.equal((await me(u)).gems, 50); assert.equal(q('SELECT status s FROM orders WHERE id=?').get(p.order).s, 'expired'); // the other one was never paid
});
test('a refund takes back what was sold, also when the product has changed since', async () => {
  const u = await verified(), a = await start(u, 'gems_s', 'konnect'), b = await start(u, 'gems_s', 'konnect'), was = PRODUCTS.gems_s; settleK(a.ref); await konnectSays(a.ref);
  try { PRODUCTS.gems_s = { gems: 80, price: 3000 }; settleK(b.ref); await konnectSays(b.ref); await pause(700); assert.equal((await me(u)).gems, 100); await admin('refund', { id: a.order }); assert.equal((await me(u)).gems, 50); delete PRODUCTS.gems_s; assert.equal((await admin('refund', { id: b.order })).code, 200); assert.equal((await me(u)).gems, 0); } finally { PRODUCTS.gems_s = was; }
});
