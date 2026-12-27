// Gems, VIP and orders. An order pays out exactly once, however many times we are told about it.
import { randomUUID } from 'node:crypto';
import { PRODUCTS, COST, SELLER, TERMS_VERSION, WELCOME_GEMS, FAIR_SECONDS, RECENT_DAYS } from './config.js';
import { q, tx, Fail, getUser, isVip, moveGems, events, limit, tunisDay, count, logged } from './store.js';
import { gateway, gatewayNames } from './gateways.js';

export const catalogue = () => ({ products: PRODUCTS, cost: COST, gateways: gatewayNames, seller: SELLER, welcome: WELCOME_GEMS, fair: FAIR_SECONDS, recentDays: RECENT_DAYS });
export const getOrder = id => q('SELECT * FROM orders WHERE id=?').get(String(id ?? ''));
export const publicOrder = o => ({ id: o.id, product: o.product, price: o.price, status: o.status, at: o.paid_at ?? o.made_at });
export const ordersOf = userId => q("SELECT * FROM orders WHERE user_id=? AND status IN ('paid','refunded') ORDER BY paid_at DESC LIMIT 50").all(userId).map(publicOrder);

// Every gem that came or went, so nobody has to wonder where theirs are.
export const gemsOf = userId => q('SELECT delta,why,at FROM gem_moves WHERE user_id=? ORDER BY id DESC LIMIT 50').all(userId);

export async function buy(user, { product, gateway: name, lang, agree, price }, title) {
  if (user.status !== 'verified') throw new Fail(409, 'step'); // no money from anyone who has not passed the 18+ check
  if (!Object.hasOwn(PRODUCTS, product)) throw new Fail(400, 'plan');
  if (price !== undefined && price !== PRODUCTS[product].price) throw new Fail(409, 'price'); // the team changed it while the order was on the screen
  const g = gateway(name); if (!g) throw new Fail(503, 'pay_off');
  if (agree !== true) throw new Fail(400, 'agree'); // asked to start right away and accepted the purchase terms
  limit('buy:' + user.id, 12, 6e5);
  const order = { id: randomUUID(), price: PRODUCTS[product].price, title, lang };
  q('INSERT INTO orders(id,user_id,product,price,gateway,lang,made_at,terms,gems,vip) VALUES(?,?,?,?,?,?,?,?,?,?)').run(order.id, user.id, product, order.price, name, lang, Date.now(), TERMS_VERSION, PRODUCTS[product].gems ?? 0, PRODUCTS[product].vip ?? 0);
  try {
    const { ref, link } = await g.create(order);
    if (!ref || !link) throw new Error('no payment link');
    q('UPDATE orders SET pay_ref=? WHERE id=?').run(ref, order.id);
    return { order: order.id, link };
  } catch (e) {
    console.error('payment could not start:', e.message);
    q("UPDATE orders SET status='failed' WHERE id=?").run(order.id); throw new Fail(502, 'pay_down');
  }
}

// Ask the payment company what became of an order, and hand over what was bought. A waiting page asks often, so it is answered from memory in between.
export async function settle(id, waitingPage = false) {
  const o = getOrder(id); if (!o?.pay_ref || o.status === 'paid' || o.status === 'refunded') return o;
  if (waitingPage && Date.now() - (o.checked_at ?? 0) < 8000) return o; // Flouci blocks those who ask too often
  q('UPDATE orders SET checked_at=? WHERE id=?').run(Date.now(), o.id);
  let r; try { r = await gateway(o.gateway)?.check(o); } catch (e) { console.error('payment check failed:', e.message); return { ...o, silent: true }; }
  if (r?.paid) handOver(o, r.method);
  else if (r?.dead) q("UPDATE orders SET status='failed' WHERE id=? AND status='open'").run(o.id);
  return getOrder(o.id);
}
export const settleByRef = (name, ref, waitingPage) => { const o = q('SELECT id FROM orders WHERE gateway=? AND pay_ref=?').get(name, String(ref ?? '')); return o && settle(o.id, waitingPage); };

function handOver(o, method) {
  const p = o.gems === null ? PRODUCTS[o.product] : o; // what was sold then, not what is sold today
  const first = tx(() => {
    if (!q("UPDATE orders SET status='paid', paid_at=?, method=? WHERE id=? AND status NOT IN ('paid','refunded')").run(Date.now(), method ?? null, o.id).changes) return false;
    if (!o.user_id || !getUser(o.user_id)) { q("UPDATE orders SET method='undelivered' WHERE id=?").run(o.id); return true; } // the account was deleted meanwhile: the desk has to send the money back
    if (p.gems) moveGems(o.user_id, p.gems, 'order', o.id);
    if (p.vip) { /* these days begin after the ones already there */ q('UPDATE orders SET vip_from=? WHERE id=?').run(Math.max(Date.now(), getUser(o.user_id).vip_until), o.id); addVip(o.user_id, p.vip); }
    return true;
  });
  if (first && o.user_id) events.emit('me', o.user_id);
}

const addVip = (userId, days) => q('UPDATE users SET vip_until=MAX(vip_until,?)+? WHERE id=?').run(Date.now(), days * 864e5, userId);
// A present from the team: gems or VIP days. The page sends its own number with it, so a second press cannot give twice.
export function gift({ id, gems = 0, vip = 0, ref }) {
  const u = getUser(String(id ?? '')); if (!u) throw new Fail(404, 'no_user'); if (u.status === 'underage' || u.status === 'suspended') throw new Fail(409, 'stale');
  if (!/^[\w-]{8,64}$/.test(ref ?? '') || !(gems > 0) === !(vip > 0) || ![gems, vip].every(Number.isInteger) || gems < 0 || vip < 0 || gems > 1000 || vip > 90) throw new Fail(400, 'amount');
  const done = tx(() => { if (!logged(gems ? 'gift_gems' : 'gift_vip', u.id, gems || vip, 'gift:' + ref)) return false; if (gems) moveGems(u.id, gems, 'team', ref); else addVip(u.id, vip); return true; });
  if (done) events.emit('me', u.id); return { ok: true };
}

// For the desk, after the money was sent back on the payment company's own site.
export function markRefunded(id) {
  const o = getOrder(id); if (o?.status !== 'paid') throw new Fail(409, 'stale');
  const p = o.gems === null ? PRODUCTS[o.product] : o; // what was sold then, not what is sold today
  tx(() => {
    q("UPDATE orders SET status='refunded' WHERE id=?").run(o.id); logged('refund', o.user_id, o.price);
    const u = o.user_id && getUser(o.user_id); if (!u) return;
    if (p.gems) moveGems(u.id, -Math.min(u.gems, p.gems), 'refund', o.id);
    if (p.vip) { // only the days of this purchase that are still to come. Days from another purchase or a present stay, and move forward.
      const from = o.vip_from ?? o.paid_at, whole = p.vip * 864e5, left = Math.min(whole, Math.max(0, from + whole - Date.now()));
      q('UPDATE users SET vip_until=MAX(0,vip_until-?) WHERE id=?').run(left, u.id); q("UPDATE orders SET vip_from=vip_from-? WHERE user_id=? AND status='paid' AND vip_from>?").run(left, u.id, from);
    }
  });
  if (o.user_id) events.emit('me', o.user_id);
}
// Every paid order for the books: no name and no email in it.
export const books = () => ({ orders: q("SELECT id,product,price,gateway,pay_ref ref,status,method,paid_at at FROM orders WHERE status IN ('paid','refunded') ORDER BY paid_at").all() });
export function money() {
  const paid = q("SELECT price,paid_at FROM orders WHERE status='paid' AND paid_at>?").all(Date.now() - 31 * 864e5), today = tunisDay();
  const sum = list => list.reduce((n, o) => n + o.price, 0);
  return {
    today: sum(paid.filter(o => tunisDay(o.paid_at) === today)), month: sum(paid.filter(o => o.paid_at > Date.now() - 30 * 864e5)),
    vips: q('SELECT count(*) n FROM users WHERE vip_until>?').get(Date.now()).n,
    orders: q("SELECT o.*, u.name, u.email FROM orders o LEFT JOIN users u ON u.id=o.user_id WHERE o.status IN ('paid','refunded') ORDER BY o.paid_at DESC LIMIT 500").all().map(o => ({ ...publicOrder(o), who: o.user_id, name: o.name, email: o.email, ref: o.pay_ref, gateway: o.gateway, undelivered: o.method === 'undelivered' })),
  };
}

// A message from a payment company can get lost. Look again after 2, 4, 8 ... minutes, and give up after three hours.
const FIRST_LOOK = Number(process.env.FIRST_LOOK_MS ?? 12e4);
async function lookAgain() {
  const now = Date.now();
  for (const o of q("SELECT * FROM orders WHERE status='open' AND pay_ref IS NOT NULL").all()) {
    const age = now - o.made_at, late = (age > 108e5);
    const r = late || now - (o.checked_at ?? o.made_at) >= Math.max(FIRST_LOOK, age / 2) ? await settle(o.id) : null;
    if (late && (!r.silent || age > 3 * 864e5)) q("UPDATE orders SET status='expired' WHERE id=? AND status='open'").run(o.id);
  }
}
let looking = false;
setInterval(async () => { if (looking) return; looking = true; try { await lookAgain(); } catch (e) { console.error(e); } finally { looking = false; } }, Math.min(6e4, FIRST_LOOK)).unref();

/* ---------- spending ---------- */
export const cost = (u, f) => (isVip(u) ? 0 : ['gender', 'lang', 'interest'].reduce((n, k) => n + (f[k] ? COST[k] : 0), 0));
export const pay = (userId, gems, room) => !!gems && tx(() => { const done = moveGems(userId, -gems, 'match', room); if (done) count('spent', gems); return done; });
export const giveBack = (userId, gems, room) => !!gems && tx(() => { const done = moveGems(userId, gems, 'back', room); if (done) count('spent', -gems); return done; });
