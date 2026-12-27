// The companies that take the money. People always pay on the company's own page, so card numbers never touch Orkali.
// create() opens a payment and check() asks the company what became of it. Only check() is ever believed.
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import { DEMO, SELLER_READY, siteUrl } from './config.js';

const env = process.env;
const konnectKeys = env.KONNECT_API_KEY && env.KONNECT_WALLET_ID, flouciKeys = env.FLOUCI_PUBLIC && env.FLOUCI_PRIVATE;
export const waitingForSeller = !!(konnectKeys || flouciKeys) && !SELLER_READY;
async function call(url, headers, body) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(15000), headers: { accept: 'application/json', 'content-type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  const v = await r.json().catch(() => null);
  if (!r.ok || !v) throw new Error(`payment company answered ${r.status}`);
  return v;
}

/* ---------- Konnect: Tunisian and foreign cards, e-DINAR ---------- */
// https://docs.konnect.network/docs/en/api-integration/endpoints/initiate-payment
const konnectUrl = env.KONNECT_URL ?? (env.KONNECT_SANDBOX === '1' ? 'https://api.sandbox.konnect.network/api/v2' : 'https://api.konnect.network/api/v2');
const konnect = {
  on: SELLER_READY && konnectKeys,
  async create({ id, price, title }) {
    const r = await call(`${konnectUrl}/payments/init-payment`, { 'x-api-key': env.KONNECT_API_KEY }, {
      receiverWalletId: env.KONNECT_WALLET_ID, token: 'TND', amount: price, type: 'immediate', description: title, orderId: id,
      acceptedPaymentMethods: ['wallet', 'bank_card', 'e-DINAR'], lifespan: 30, checkoutForm: false, addPaymentFeesToAmount: false, webhook: `${siteUrl()}/pay/konnect`, theme: 'light',
    });
    return { ref: r.paymentRef, link: r.payUrl };
  },
  async check(order) {
    const { payment: p } = await call(`${konnectUrl}/payments/${encodeURIComponent(order.pay_ref)}`, { 'x-api-key': env.KONNECT_API_KEY });
    // Messages from Konnect carry no signature and anyone can open a payment there, so everything has to match this order.
    const ours = p.token === 'TND' && p.orderId === order.id && p.amount >= order.price;
    return { paid: ours && p.status === 'completed' && (p.reachedAmount ?? p.amount) >= order.price, dead: p.status === 'expired', method: 'konnect' };
  },
};

/* ---------- Flouci: Flouci wallet and Tunisian cards ---------- */
// https://docs.flouci.com/api-reference/generate-transaction
const flouciUrl = env.FLOUCI_URL ?? 'https://developers.flouci.com/api/v2';
const flouciAuth = () => ({ authorization: `Bearer ${env.FLOUCI_PUBLIC}:${env.FLOUCI_PRIVATE}` });
const flouci = {
  on: SELLER_READY && flouciKeys,
  async create({ id, price }) {
    const { result: r } = await call(`${flouciUrl}/generate_payment`, flouciAuth(), {
      amount: String(price), developer_tracking_id: id, accept_card: true, session_timeout_secs: 1800,
      success_link: `${siteUrl()}/pay/back/${id}`, fail_link: `${siteUrl()}/pay/back/${id}`, webhook: `${siteUrl()}/pay/flouci`, webhook_version: 2,
    });
    if (!r?.success) throw new Error('Flouci refused the payment');
    return { ref: r.payment_id, link: r.link };
  },
  async check(order) {
    const { success, result: r } = await call(`${flouciUrl}/verify_payment/${encodeURIComponent(order.pay_ref)}`, flouciAuth());
    const ours = !r?.developer_tracking_id || r.developer_tracking_id === order.id;
    return { paid: ours && success === true && r.status === 'SUCCESS' && Number(r.amount) >= order.price, dead: ['FAILURE', 'EXPIRED', 'SYSTEM_FAILURE'].includes(r?.status), method: r?.type };
  },
};
// https://docs.flouci.com/api-reference/payment-webhooks : HMAC-SHA256(private key, "<t>.<exact body>")
export function flouciSigned(raw, header, now = Date.now()) {
  const part = Object.fromEntries(String(header ?? '').split(',').map(x => x.split('=')));
  if (!flouci.on || !/^\d+$/.test(part.t ?? '') || !/^[0-9a-f]{64}$/i.test(part.v1 ?? '') || Math.abs(now / 1000 - part.t) > 300) return false;
  return timingSafeEqual(createHmac('sha256', env.FLOUCI_PRIVATE).update(`${part.t}.`).update(raw).digest(), Buffer.from(part.v1, 'hex'));
}

/* ---------- pretend payments, demo mode only ---------- */
const pretend = new Map();
const demo = {
  on: DEMO,
  async create({ id, lang }) { const ref = randomUUID(); pretend.set(ref, 'open'); return { ref, link: `/${lang}/app#pay=${id}` }; },
  async check(order) { const s = pretend.get(order.pay_ref); return { paid: s === 'paid', dead: s === 'failed', method: 'demo' }; },
};
export const pretendPay = (ref, ok) => { if (DEMO && pretend.get(ref) === 'open') pretend.set(ref, ok ? 'paid' : 'failed'); };

const all = { konnect, flouci, demo };
export const gateway = name => (Object.hasOwn(all, name) && all[name].on ? all[name] : null);
const real = ['flouci', 'konnect'].filter(gateway); // the first one is offered first
export const gatewayNames = real.length ? real : DEMO ? ['demo'] : [];
