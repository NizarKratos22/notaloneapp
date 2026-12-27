// Pretend sign-in and payment companies, built from their official documentation. Call before importing helper.js.
import http from 'node:http';
import { createHmac, randomUUID, generateKeyPairSync, verify } from 'node:crypto';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export async function fakes() {
  const f = { person: { sub: 'g-1', email: 'g1@example.test', email_verified: true }, trips: {}, seen: {}, konnect: {}, flouci: {}, down: false, errors: [] };
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const keyFile = path.join(mkdtempSync(path.join(tmpdir(), 'orka-key-')), 'apple.p8'); writeFileSync(keyFile, privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const note = c => ['x', Buffer.from(JSON.stringify(c)).toString('base64url'), 'x'].join('.');
  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), parts = []; for await (const c of req) parts.push(c);
    const raw = Buffer.concat(parts).toString(), send = (v, code = 200) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(v));
    if (f.down) return send({ error: 'down' }, 503);
    const [, who, what, id] = url.pathname.split('/'), b = req.headers['content-type']?.includes('json') && raw ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
    if (what === 'token') {
      f.seen[who] = b; const t = f.trips[b.code]; if (!t) return send({ error: 'invalid_grant' }, 400);
      return send(who === 'facebook' ? { access_token: 'fb-' + f.person.sub } : { id_token: note({ iss: who === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com', aud: who + '-id', exp: Date.now() / 1000 + 600, nonce: t.nonce, ...f.person, ...f.twist }) });
    }
    if (who === 'facebook' && what === 'me') { f.seen.me = Object.fromEntries(url.searchParams); return send({ id: url.searchParams.get('access_token').slice(3) }); }
    // Konnect: POST /konnect/payments/init-payment, GET /konnect/payments/:id, key in x-api-key
    if (who === 'konnect') {
      if (req.headers['x-api-key'] !== 'k-key') return send({ errors: [{ code: 'unauthorized' }] }, 401);
      if (id === 'init-payment') { const ref = 'k' + randomUUID().slice(0, 8); f.konnect[ref] = { id: ref, status: 'pending', amount: b.amount, reachedAmount: 0, token: b.token, orderId: b.orderId, sent: b }; return send({ payUrl: 'https://pay.example.test/' + ref, paymentRef: ref }); }
      const p = f.konnect[id]; return p ? send({ payment: p }) : send({ errors: [] }, 404);
    }
    // Flouci: POST /flouci/generate_payment, GET /flouci/verify_payment/:id, Bearer public:private
    if (who === 'flouci') {
      if (req.headers.authorization !== 'Bearer f-pub:f-priv') return send({ result: { status: 401 } }, 401);
      if (what === 'generate_payment') { const ref = 'f' + randomUUID().slice(0, 8); f.flouci[ref] = { status: 'PENDING', amount: Number(b.amount), type: 'NA', developer_tracking_id: b.developer_tracking_id, sent: b }; return send({ result: { success: true, payment_id: ref, link: 'https://checkout.example.test/' + ref, developer_tracking_id: b.developer_tracking_id }, code: 0 }); }
      const p = f.flouci[id]; return p ? send({ success: true, result: p }) : send({ result: { status: 404 } }, 404);
    }
    send({}, 404);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); srv.unref();
  const at = `http://127.0.0.1:${srv.address().port}`;
  Object.assign(process.env, {
    SIGNIN_TEST_URL: at, GOOGLE_CLIENT_ID: 'google-id', GOOGLE_CLIENT_SECRET: 'google-secret', FACEBOOK_APP_ID: 'facebook-id', FACEBOOK_APP_SECRET: 'facebook-secret',
    APPLE_CLIENT_ID: 'apple-id', APPLE_TEAM_ID: 'TEAM', APPLE_KEY_ID: 'KEY', APPLE_KEY_FILE: keyFile,
    SELLER_NAME: 'Test Seller', SELLER_ADDRESS: '1 rue Test, Tunis', SELLER_PHONE: '+216 00 000 000', SELLER_EMAIL: 'seller@example.test',
    KONNECT_URL: at + '/konnect', KONNECT_API_KEY: 'k-key', KONNECT_WALLET_ID: 'k-wallet', FLOUCI_URL: at + '/flouci', FLOUCI_PUBLIC: 'f-pub', FLOUCI_PRIVATE: 'f-priv',
  });
  f.appleNoteIsReal = jwt => { const [h, c, s] = jwt.split('.'); return verify('sha256', Buffer.from(h + '.' + c), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')) && JSON.parse(Buffer.from(c, 'base64url')); };
  f.flouciEvent = (ref, event = 'payment.succeeded', t = Math.floor(Date.now() / 1000), key = 'f-priv') => { const body = JSON.stringify({ event, event_id: randomUUID(), payment_id: ref, amount: f.flouci[ref]?.amount, currency: 'TND' }); return { body, headers: { 'content-type': 'application/json', 'x-flouci-event': event, 'x-flouci-signature': `t=${t},v1=${createHmac('sha256', key).update(`${t}.${body}`).digest('hex')}` } }; };
  return f;
}
