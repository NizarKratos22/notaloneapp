import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { server } from './support/helper.js';
import { LOCALES, PAGES, chooseLocale } from '../lib/pages.js';
import { INTERESTS, PRODUCTS, REASONS, GESTURES, GENDERS } from '../lib/config.js';

const file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const T = Object.fromEntries(Object.keys(LOCALES).map(l => [l, JSON.parse(file(`public/i18n/${l}.json`))]));
const vars = s => (s.match(/\{\w+\}/g) ?? []).sort().join();

test('every language has every text, with the same variables', () => {
  for (const [l, o] of Object.entries(T)) {
    assert.deepEqual(Object.keys(o).sort(), Object.keys(T.en).sort(), l);
    for (const k in o) { assert.ok(o[k].trim(), `${l}.${k}`); assert.equal(vars(o[k]), vars(T.en[k]), `${l}.${k}`); }
  }
});
test('every text used in the code exists', () => {
  const js = ['app', 'admin', 'i18n', 'landing', 'stage', 'camera', 'call', 'net', ...readdirSync(new URL('../public/desk', import.meta.url)).map(f => 'desk/' + f.slice(0, -3))].map(f => file(`public/${f}.js`)).join(''), srv = file('server.js') + readdirSync(new URL('../lib', import.meta.url)).map(f => file('lib/' + f)).join('');
  const used = [...js.matchAll(/\b[th]\('([a-z]\w*)'/g)].map(m => m[1]).filter(k => !k.endsWith('_'));
  used.push(...[...js.matchAll(/problem\('(\w+)'/g), ...srv.matchAll(/new Fail\(\d+, '(\w+)'\)/g)].map(m => 'e_' + m[1]), ...INTERESTS.map(i => 'i_' + i), ...Object.keys(PRODUCTS).map(p => 'pr_' + p), ...REASONS.map(r => 'r_' + r), ...GESTURES.map(g => 'g_' + g), ...GENDERS.map(g => 'sex_' + g));
  assert.ok(used.length > 100); for (const k of used) assert.ok(k in T.en, k);
});
test('every text is used somewhere', () => {
  const list = (dir, re) => readdirSync(new URL('../' + dir, import.meta.url)).filter(f => re.test(f)).map(f => file(dir + '/' + f)), all = [...list('public', /\.(js|html)$/), ...list('public/desk', /\.js$/), ...list('lib', /\.js$/), file('server.js')].join('\n');
  const built = /^(r|i|g|n|e|d|ai|sex|gw|mv|with|a_gift)_|_few$/; // put together from a word in the code, such as 'e_' + the name of the problem
  for (const k of Object.keys(T.en)) assert.ok(built.test(k) || new RegExp(`\\b(ui_)?${k}\\b`).test(all), k);
});
test('language is picked from the saved choice, then the browser, then French', () => {
  assert.equal(chooseLocale('lang=ar', 'en'), 'ar'); assert.equal(chooseLocale('lang=xx', 'en-US,en;q=0.9'), 'en'); assert.equal(chooseLocale('', 'ar-TN,fr;q=0.8'), 'tn');
  assert.equal(chooseLocale('', 'ar-EG'), 'ar'); assert.equal(chooseLocale('', 'de,fr;q=0.5,en;q=0.7'), 'en'); assert.equal(chooseLocale(), 'fr');
});
test('each page is served in its language and direction', async () => {
  const base = `http://localhost:${server.address().port}`;
  for (const [l, v] of Object.entries(LOCALES)) for (const p of ['', '/app', '/admin']) {
    const r = await fetch(`${base}/${l}${p}`), html = await r.text();
    assert.equal(r.status, 200); assert.ok(html.includes(`lang="${v.tag}" dir="${v.dir}"`)); assert.ok(!html.includes('{{'));
    if (!p) { assert.ok(html.includes(T[l].hero_h.replace(/[&'"]/g, c => `&#${c.charCodeAt(0)};`))); assert.equal(html.match(/hreflang/g).length, 5); }
  }
  const r = await fetch(base + '/app', { redirect: 'manual', headers: { 'accept-language': 'ar-TN' } }); assert.equal(r.headers.get('location'), '/tn/app');
  assert.equal((await fetch(base + '/fr/nope')).status, 404);
});
test('a broken page answers with an error at once instead of leaving the visitor waiting', async t => {
  PAGES.broken = 'no-such-page.html'; t.mock.method(console, 'error', () => {}); t.after(() => delete PAGES.broken);
  const r = await fetch(`http://localhost:${server.address().port}/fr/broken`, { signal: AbortSignal.timeout(2000) }); assert.equal(r.status, 500); assert.equal((await r.json()).error, 'server');
});
test('French spaces never let a line start with : ? or !, and the first of a month is "1er"', async () => {
  for (const [k, s] of Object.entries(T.fr)) assert.ok(!/ [:?!;»]|« |\d (DT|ans|minutes|jours|gemmes)/.test(s), k);
  globalThis.document = { documentElement: { dataset: { lang: 'fr' } } }; const { date } = await import('../public/i18n.js'); delete globalThis.document;
  assert.match(date('2027-03-01T12:00:00Z'), /^1er mars/); assert.match(date('2027-03-11T12:00:00Z'), /^11 mars/);
});
