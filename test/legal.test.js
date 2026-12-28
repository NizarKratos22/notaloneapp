import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { server } from './support/helper.js';
import { DOCS, FACTS } from '../lib/legal.js';
import { LOCALES, sitemap, render, PAGES, price } from '../lib/pages.js';
import { PRODUCTS, COST, siteUrl } from '../lib/config.js';

const LANGS = Object.keys(LOCALES), NAMES = Object.keys(DOCS), file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const texts = o => (o.en ? [o] : Object.values(o).flatMap(x => (x && typeof x === 'object' ? texts(x) : []))); // every sentence, wherever it sits
const holes = s => (s.match(/\{\w+\}/g) ?? []).sort().join();
const plain = html => html.replace(/<[^>]+>/g, '').replaceAll('\u00a0', ' ').replaceAll('\u2060', '').replace(/&#(\d+);/g, (all, n) => String.fromCharCode(n));
// The settings are read once at the start, so other settings need another process.
function pages(env) {
  const code = `const { render, PAGES } = await import(${JSON.stringify(new URL('../lib/pages.js', import.meta.url).href)}); const o = {}; for (const p of ${JSON.stringify(NAMES)}) for (const l of ${JSON.stringify(LANGS)}) o[p + l] = render(PAGES[p], l); console.log(JSON.stringify(o));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, SITE_URL: 'https://orka.test', ...env }, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}
const SELLER = { SELLER_NAME: 'Test & Fils', SELLER_ADDRESS: '1 rue du Test, Tunis', SELLER_PHONE: '+216 00 000 000', SELLER_EMAIL: 'bonjour@orka.test', SELLER_NUMBER: '0000000A' };

test('every sentence exists in every language, with the same placeholders and no typed numbers', () => {
  for (const [name, d] of Object.entries(DOCS)) for (const t of texts(d)) for (const l of LANGS) {
    assert.ok(t[l]?.trim(), `${name} ${l}: ${t.en}`); assert.equal(holes(t[l]), holes(t.en), `${name} ${l}: ${t.en}`); assert.equal(t[l].match(/\*/g)?.length, t.en.match(/\*/g)?.length, t[l]);
    assert.deepEqual(t[l].replace(/2000-83|2004-63|(83|63) لسنة (2000|2004)|18/g, '').match(/\d+/g), null, t[l]); assert.ok(!/[—–]/.test(t[l]), t[l]);
  }
});
test('the three pages open in every language, complete, and every link leads somewhere', async () => {
  const base = `http://localhost:${server.address().port}`, seen = new Set();
  for (const p of NAMES) for (const [l, v] of Object.entries(LOCALES)) {
    const r = await fetch(`${base}/${l}/${p}`), html = await r.text(), head = html.split('</head>')[0], at = `${siteUrl()}/${l}/${p}`;
    assert.equal(r.status, 200); assert.ok(html.includes(`lang="${v.tag}" dir="${v.dir}"`)); assert.ok(!/[{}]/.test(html), html.match(/.{40}[{}].{20}/)?.[0]); assert.ok(!html.includes('undefined')); assert.ok(!/ style=|<script|<style/.test(html));
    assert.ok(head.includes(`<link rel="canonical" href="${at}">`)); for (const k of LANGS) assert.ok(head.includes(`hreflang="${LOCALES[k].tag}" href="${siteUrl()}/${k}/${p}"`)); assert.ok(head.includes(`hreflang="x-default" href="${siteUrl()}/fr/${p}"`));
    assert.equal(html.match(/<section id=/g).length, DOCS[p].sections.length); for (const k of LANGS) assert.ok(html.includes(`<a href="/${k}/${p}"`)); // the language menu stays on this page
    for (const [, href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)) { if (href[0] === '#') assert.ok(html.includes(`id="${href.slice(1)}"`), href); else if (href[0] === '/') seen.add(href); else assert.match(href, /^(tel:\+?\d+|mailto:.+@.+|https:\/\/report\.iwf\.org\.uk\/tn)$/); }
  }
  for (const href of seen) assert.equal((await fetch(base + href)).status, 200, href);
  for (const p of ['/fr/rule', '/fr/rules/more', '/de/rules', '/rules/fr']) assert.equal((await fetch(base + p)).status, 404, p);
});
test('the site map lists every page in every language, each with its translations', () => {
  const urls = [...sitemap().matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]); assert.equal(new Set(urls).size, 4 * LANGS.length); assert.equal(sitemap().match(/hreflang/g).length, 4 * LANGS.length ** 2);
  for (const p of NAMES) for (const l of LANGS) assert.ok(urls.includes(`${siteUrl()}/${l}/${p}`));
});
test('prices and gems are the ones in the settings', () => {
  for (const l of LANGS) {
    const html = render(PAGES.sales, l), shown = [...html.matchAll(/<li><span>[^<]+<\/span><b>([^<]+)<\/b>/g)].map(m => plain(m[1])); assert.deepEqual(shown, Object.values(PRODUCTS).map(p => plain(price(l, p.price))));
    const gems = plain(html.split('id="products"')[1].match(/<ul>.*?<\/li>.*?<\/li>/s)[0]).match(/\d+/g); assert.deepEqual(gems, Object.values(COST).map(String));
  }
});
test('the draft notice goes away only when a lawyer has read the texts, demo mode is off and the seller is known', () => {
  const ready = { ...SELLER, DEMO: '0', TEXTS_CHECKED: '1', HOSTED_BY: 'Test Host, Tunis', INPDP_NUMBER: 'T-1' }, open = pages(ready), demo = pages({ ...ready, DEMO: '1' }), unnamed = pages({ ...ready, SELLER_NAME: '' }), unread = pages({ ...ready, TEXTS_CHECKED: '' });
  assert.ok(open.privacyfr.includes('hébergé par <bdi>Test Host, Tunis</bdi>') && open.privacyfr.includes('<bdi>T-1</bdi>') && !open.privacyfr.includes('Il manque')); assert.equal(pages(SELLER).privacyfr.match(/Il manque/g).length, 2);
  for (const [k, html] of Object.entries(open)) {
    assert.ok(!html.includes('class="draft"')); assert.ok(demo[k].includes('class="draft"')); assert.ok(unread[k].includes('class="draft"')); assert.ok(unnamed[k].includes('class="draft"')); assert.ok(html.includes('mailto:bonjour@orka.test'), k); assert.ok(!unnamed[k].includes('mailto:'));
    if (!k.startsWith('rules')) { assert.ok(html.includes('<address><bdi>Test &#38; Fils</bdi><br><bdi>1 rue du Test, Tunis</bdi><br><a href="tel:+21600000000">')); assert.ok(html.includes('0000000A')); assert.ok(!unnamed[k].includes('<address>')); }
  }
});
test('a sentence shows only while it is true', () => {
  const relay = pages({ FORCE_RELAY: '1', ICE_SERVERS: '[{"urls":"turn:turn.test","username":"u","credential":"p"}]', WELCOME_GEMS: '0', FREE_MATCHES: '7' }), plainly = pages({ FORCE_RELAY: '0', ICE_SERVERS: '[]', WELCOME_GEMS: '30', FREE_MATCHES: '0' }), closed = pages({ DEMO: '0' });
  const finder = pages({ FORCE_RELAY: '0', ICE_SERVERS: '[{"urls":"stun:stun.test"}]' }), helper = pages({ FORCE_RELAY: '0', ICE_SERVERS: '[{"urls":["stun:stun.test","turns:turn.test"],"username":"u","credential":"p"}]' }), cloudflare = pages({ TURN_KEY_ID: 'k', TURN_KEY_API_TOKEN: 't', TURN_URL: 'http://127.0.0.1:9' }), forced = pages({ FORCE_RELAY: '1', TURN_KEY_ID: 'k', TURN_KEY_API_TOKEN: 't', TURN_URL: 'http://127.0.0.1:9' }), other = { finder: 'Il voit ton adresse IP, mais l’appel ne passe pas par lui.', helper: 'fait passer l’appel quand' };
  for (const [o, seen] of [[finder, 'finder'], [helper, 'helper'], [cloudflare, 'helper'], [relay, ''], [forced, ''], [plainly, '']]) for (const k in other) assert.equal(plain(o.privacyfr).includes(other[k]), k === seen);
  for (const l of LANGS) { assert.ok(cloudflare['privacy' + l].includes('Cloudflare')); for (const o of [finder, helper, relay, plainly]) assert.ok(!o['privacy' + l].includes('Cloudflare')); }
  // every sentence marked with this word, up to its first placeholder, in every language
  const found = (o, name, x) => texts(DOCS[name]).filter(t => t.if === x).flatMap(t => LANGS.map(l => plain(o[name + l]).includes(t[l].split(/[{*]/)[0])));
  const shows = (...a) => found(...a).length > 0 && found(...a).every(Boolean), hides = (...a) => found(...a).length > 0 && !found(...a).some(Boolean);
  assert.ok(shows(relay, 'privacy', 'relay')); assert.ok(hides(relay, 'privacy', '!relay')); assert.ok(shows(plainly, 'privacy', '!relay')); assert.ok(hides(plainly, 'privacy', 'relay'));
  assert.ok(hides(relay, 'sales', 'gift')); assert.ok(shows(relay, 'sales', 'limit')); assert.ok(shows(plainly, 'sales', 'gift')); assert.ok(hides(plainly, 'sales', 'limit')); assert.ok(shows(plainly, 'sales', 'test')); assert.ok(shows(closed, 'sales', 'off')); assert.ok(hides(closed, 'sales', 'test'));
});
test('Amazon stands on the pages only when it looks at the photos, and the other text only when it does not', () => {
  const with_ = pages({ AWS_ACCESS_KEY_ID: 'k', AWS_SECRET_ACCESS_KEY: 's', FACES_URL: 'http://127.0.0.1:9' }), without = pages({ AWS_ACCESS_KEY_ID: '', AWS_SECRET_ACCESS_KEY: '' });
  for (const l of LANGS) for (const p of ['privacy', 'rules']) { assert.ok(with_[p + l].includes('Amazon'), p + l); assert.ok(!without[p + l].includes('Amazon'), p + l); assert.notEqual(with_[p + l], without[p + l]); }
  assert.equal(with_.privacyen.match(/>Your selfies?</g).length, 1); const other = pages({ AWS_ACCESS_KEY_ID: 'k', AWS_SECRET_ACCESS_KEY: 's', AWS_REGION: 'us-east-1', FACES_URL: 'http://127.0.0.1:9' }); assert.ok(with_.privacyen.includes('(Ireland)') && with_.privacyfr.includes('(Irlande)') && other.privacyen.includes('(United States)') && !other.privacyen.includes('(Ireland)')); assert.equal(without.privacyen.match(/>Your selfies?</g).length, 1);
  for (const l of LANGS) assert.match(plain(with_['privacy' + l]), /7\s(days|jours|أيام)/u); assert.ok(with_.rulesen.includes('ask you for a new check') && !without.rulesen.includes('ask you for a new check'));
});
test('the times written on the pages are the ones in the code', () => {
  const seconds = re => Number(file('server.js').match(re)[1]);
  assert.equal(seconds(/lang=[^;]+; Path=\/; Max-Age=(\d+)/), FACTS.langDays * 86400); assert.equal(seconds(/orkali_trip=[^;]+; Path=\/; Max-Age=(\d+)/), FACTS.tripMinutes * 60);
  assert.ok(file('lib/signin.js').includes(`Date.now() + ${FACTS.sessionDays} * 864e5`)); assert.equal(Number(file('lib/shop.js').match(/age > (\w+)\)/)[1]), FACTS.checkHours * 36e5);
  const [, keep, every] = file('lib/store.js').match(/Date\.now\(\) - (\w+);.*hits\.delete.*, (\w+)\)\.unref/); assert.equal((Number(keep) + Number(every)) / 6e4, FACTS.ipMinutes);
});
