import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// A pretend Cloudflare, with the answer from its documentation.
let down = false; const asked = [], ANSWER = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:443'] }, { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:3478?transport=tcp', 'turns:turn.cloudflare.com:5349?transport=tcp', 'turn:turn.cloudflare.com:443?transport=udp', 'turn:turn.cloudflare.com:80?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'made-name', credential: 'made-word' }] };
const cloud = http.createServer(async (req, res) => { const parts = []; for await (const c of req) parts.push(c); asked.push({ at: req.method + ' ' + req.url, key: req.headers.authorization, body: JSON.parse(Buffer.concat(parts)) }); const ok = !down && req.headers.authorization === 'Bearer t-secret'; res.writeHead(ok ? 201 : 401, { 'content-type': 'application/json' }).end(JSON.stringify(ok ? ANSWER : {})); });
await new Promise(r => cloud.listen(0, '127.0.0.1', r)); cloud.unref(); const TURN_URL = `http://127.0.0.1:${cloud.address().port}`;
Object.assign(process.env, { TURN_URL, TURN_KEY_ID: 'k-id', TURN_KEY_API_TOKEN: ' t-secret\n', ICE_SERVERS: '[{"urls":"stun:stun.test"}]' });
const { pair, online, as, req, pause } = await import('./support/helper.js');
const start = async (env, until) => { const p = spawn(process.execPath, ['--no-warnings', 'server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT: '0', DATA_DIR: mkdtempSync(path.join(tmpdir(), 'orka-relay-')), TURN_KEY_ID: '', TURN_KEY_API_TOKEN: '', ICE_SERVERS: '', ...env } }); let log = ''; for (const s of [p.stdout, p.stderr]) s.on('data', d => { log += d; }); for (let i = 0; i < 160 && !until.test(log); i++) await pause(50); p.kill(); return log; };

test('two people who are matched get the relay, with a password made for a few hours', async () => {
  const p = await pair(); assert.deepEqual(asked[0], { at: 'POST /k-id/credentials/generate-ice-servers', key: 'Bearer t-secret', body: { ttl: 10800 } });
  for (const m of [p.ma, p.mb]) { assert.deepEqual(m.ice, [{ urls: ['stun:stun.cloudflare.com:3478'] }, { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:80?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'made-name', credential: 'made-word' }]); assert.equal(m.relay, false); }
  assert.equal(asked.length, 1); p.end(); // not once for each call
});
test('nobody else can read the password, also not while they are waiting', async () => {
  const a = await online(); a.s.send({ t: 'next' }); await pause(300); assert.ok(a.s.got.some(m => m.t === 'waiting'));
  const all = JSON.stringify([await req('/api/config'), await as(a.u)('me'), a.s.got]); assert.ok(!/turn:|made-|secret/.test(all), all); a.s.close(); await pause(100);
});
test('when the video could not connect, both people read that, and not that the other one left', async () => {
  const p = await pair(); p.sa.send({ t: 'stop', failed: true }); assert.equal((await p.sb.wait('left')).failed, true); p.end();
  const o = await pair(); o.sa.send({ t: 'stop' }); assert.equal((await o.sb.wait('left')).failed, false); o.end();
  const l = await pair(); l.sa.send({ t: 'live', room: l.ma.room }); l.sa.send({ t: 'stop', failed: true }); assert.equal((await l.sb.wait('left')).failed, false); l.end(); // it had connected before
});
test('an address that a browser would refuse is left out', async () => {
  const { usable } = await import('../lib/config.js'), one = (urls, more) => usable([{ urls, ...more }]).length, u = { username: 'u', credential: 'c' };
  for (const x of ['stun:a.test', 'stun:a.test:3478', 'stuns:a.test:5349', ['stun:a.test', 'stun:[::1]:3478']]) assert.equal(one(x), 1, String(x)); for (const x of ['turn:a.test:80?transport=tcp', 'turns:a.test:443']) { assert.equal(one(x, u), 1, x); assert.equal(one(x), 0, x); }
  for (const x of ['stun://a.test', 'turn://a.test:3478', 'https://a.test', 'stun:a.test?transport=udp', 'turn:a.test?transport=tls', 'turn:', '', undefined, []]) assert.equal(one(x, u), 0, String(x));
});
test('a wrong key, half a key or a broken address is told in the log, without the key, and Orkali still starts', async () => {
  const [wrong, half, broken, forced] = await Promise.all([
    start({ TURN_KEY_ID: 'k-id', TURN_KEY_API_TOKEN: 'not-the-one' }, /Video relay: [^]*http/), start({ TURN_KEY_ID: 'k-id' }, /belong together[^]*http/),
    start({ ICE_SERVERS: '[{"urls":"turn:turn.test"}' }, /not complete[^]*http/), start({ ICE_SERVERS: '[{"urls":"turn:turn.test"},{"urls":"stun:stun.test"}]', FORCE_RELAY: '1' }, /FORCE_RELAY needs[^]*http/)]), real = await start({ DEMO: '0', ADMIN_KEY: 'a-long-key-for-this-test-only' }, /running[^]*relay/); assert.match(real, /Video relay: off/);
  assert.match(wrong, /does not know this key/); assert.ok(!wrong.includes('not-the-one')); assert.match(half, /belong together/); assert.match(broken, /ICE_SERVERS is not complete/); assert.match(forced, /FORCE_RELAY needs a TURN server/); for (const l of [wrong, half, broken, forced]) assert.match(l, /http:\/\/localhost/);
});
test('a password is made anew every hour, and an old one is not given out any more', async () => {
  const now = asked.length, flush = async () => { const real = process.hrtime.bigint(); while (process.hrtime.bigint() - real < 150_000_000n) await new Promise(r => setImmediate(r)); };
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() }); try {
    const { roads } = await import('../lib/relay.js?again'), can = () => JSON.stringify(roads()).includes('made-word'); await flush(); assert.equal(asked.length, now + 1); assert.ok(can());
    mock.timers.tick(36e5); await flush(); assert.equal(asked.length, now + 2); down = true; mock.timers.tick(36e5); await flush(); assert.equal(asked.length, now + 3); assert.ok(can()); // Cloudflare is down, and the last one still works
    mock.timers.tick(61 * 6e4); await flush(); assert.ok(asked.length > now + 3); assert.ok(!can()); assert.deepEqual(roads(), [{ urls: 'stun:stun.test' }]);
    down = false; mock.timers.tick(6e4); await flush(); assert.ok(can());
  } finally { mock.timers.reset(); }
});
