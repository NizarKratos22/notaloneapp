// Languages, page templates and static files.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, siteUrl, PRODUCTS, COST, WELCOME_GEMS, FREE_MATCHES, FAIR_SECONDS, SELLER } from './config.js';
import { DOCS, doc } from './legal.js';

const read = p => readFileSync(path.join(ROOT, 'public', p));
// Address code -> own name, html/hreflang tag, direction. Derja (tn) is tagged ar-TN, which search engines understand.
export const LOCALES = {
  fr: { name: 'Français', tag: 'fr', dir: 'ltr' }, ar: { name: 'العربية', tag: 'ar', dir: 'rtl' },
  tn: { name: 'تونسي', tag: 'ar-TN', dir: 'rtl' }, en: { name: 'English', tag: 'en', dir: 'ltr' },
};
export const TEXT = Object.fromEntries(Object.keys(LOCALES).map(l => [l, JSON.parse(read(`i18n/${l}.json`))]));
export const locale = l => (Object.hasOwn(LOCALES, l) ? l : 'fr');
// Everything in public/ except the page templates. The list is made once, so an address can never point anywhere else.
export const FILES = new Set(readdirSync(path.join(ROOT, 'public'), { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\.(css|js|svg|png|json|woff2|webmanifest)$/.test(f)));
// A template, and after # which of the three texts it shows.
export const PAGES = { '': 'index.html', app: 'app.html', admin: 'admin.html', rules: 'doc.html#rules', privacy: 'doc.html#privacy', sales: 'doc.html#sales' };
const TYPES = { css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
export const file = name => ({ body: read(name), type: TYPES[name.split('.').pop()] + (/\.(png|woff2)$/.test(name) ? '' : '; charset=utf-8') });

export function chooseLocale(cookie = '', accept = '') {
  const saved = /(?:^|;\s*)lang=(\w+)/.exec(cookie)?.[1];
  if (saved && Object.hasOwn(LOCALES, saved)) return saved;
  const wanted = accept.split(',').map(x => { const [tag, q] = x.trim().toLowerCase().split(/;\s*q=/); return { tag, q: q === undefined ? 1 : Number(q) || 0 }; }).sort((a, b) => b.q - a.q);
  for (const { tag, q } of wanted) {
    if (!q) continue;
    if (tag === 'ar-tn' || tag.startsWith('aeb')) return 'tn';
    const base = tag.split('-')[0]; if (base !== 'tn' && Object.hasOwn(LOCALES, base)) return base;
  }
  return 'fr';
}
export const escHtml = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Numbers inside the texts are the ones in use, so a price is only ever changed in one place.
const numbers = () => ({ welcome: WELCOME_GEMS, free: FREE_MATCHES, fair: FAIR_SECONDS, c_gender: COST.gender, c_lang: COST.lang, c_interest: COST.interest, c_message: COST.message });
const fill = s => s.replace(/\{(\w+)\}/g, (x, k) => numbers()[k] ?? x).replace(/(?<!\d)1([ \u00a0]gemm?e?)s\b/g, '1$1');
// "As many as you like" and "you get 30 gems" are only said while they are true.
const freeText = l => [FREE_MATCHES ? 'free_some' : 'free_all', 'free_safe', ...(WELCOME_GEMS ? ['free_gift'] : [])].map(k => escHtml(fill(TEXT[l][k]))).join(' ');
export const price = (l, m) => TEXT[l].dt.replace('{n}', (m / 1000).toLocaleString(l === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 3 }));
export const robots = () => `User-agent: *\nDisallow: /api/\nDisallow: /auth/\nDisallow: /pay/\nSitemap: ${siteUrl()}/sitemap.xml\n`;
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${['', ...Object.keys(DOCS).map(d => '/' + d)].flatMap(p => Object.keys(LOCALES).map(l => `<url><loc>${escHtml(siteUrl())}/${l}${p}</loc>${Object.entries(LOCALES).map(([k, v]) => `<xhtml:link rel="alternate" hreflang="${v.tag}" href="${escHtml(siteUrl())}/${k}${p}"/>`).join('')}</url>`)).join('')}</urlset>\n`;
const sea = tone => new RegExp(`data-tone='${tone}'\\][^}]*?--sea: (#\\w+)`).exec(read('style.css'))[1]; // the ground of a tone, for the browser's own bar
// Fills {{key}} from the language file, and a few names that the server works out itself.
export function render(name, l, extra = {}) {
  const { tag, dir, name: own } = LOCALES[l], site = escHtml(siteUrl()), [template, page] = name.split('#'), here = page ? '/' + page : '';
  const auto = {
    LANG: l, TAG: tag, DIR: dir, SITE: site, ONLINE: '', FREE: freeText(l), ...extra, ...(page && doc(page, l)),
    ...Object.fromEntries(Object.entries(PRODUCTS).flatMap(([id, p]) => [['PRICE_' + id, escHtml(price(l, p.price))], ['SIZE_' + id, p.vip ?? p.gems]])),
    SELLER: SELLER.name ? escHtml(TEXT[l].sold_by).replace(/\{(\w+)\}/g, (_, k) => `<bdi>${escHtml(SELLER[k])}</bdi>`) : '',
    ALTS: `<link rel="canonical" href="${site}/${l}${here}">` + Object.entries(LOCALES).map(([k, v]) => `<link rel="alternate" hreflang="${v.tag}" href="${site}/${k}${here}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${site}/${page ? 'fr' + here : ''}">`,
    HEAD: `<link rel="icon" href="/look/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/look/apple.png"><link rel="manifest" href="/app.webmanifest"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lalezar&family=Readex+Pro:wght@300..700&display=swap"><link rel="stylesheet" href="/style.css"><meta name="theme-color" content="${sea(page ? DOCS[page].tone : 'derja')}">`,
    LOGO: `<a class="brand" id="home" href="/${l}" aria-label="Orkali"><svg class="bm" aria-hidden="true"><use href="/look/orkali.svg#mark"/></svg><svg class="bw latin" aria-hidden="true"><use href="/look/orkali.svg#latin"/></svg><svg class="bw arabic" aria-hidden="true"><use href="/look/orkali.svg#arabic"/></svg></a>`,
    MENU: `<details class="langs"><summary aria-label="${escHtml(TEXT[l].language)}: ${own}">${own}</summary><div>${Object.entries(LOCALES).map(([k, v]) => `<a href="/${k}${here}" lang="${v.tag}" ${k === l ? 'aria-current="page"' : ''}>${v.name}</a>`).join('')}</div></details>`,
  };
  return read(template).toString().replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (Object.hasOwn(auto, k)) return auto[k];
    if (!Object.hasOwn(TEXT[l], k)) throw new Error(`Missing translation ${l}.${k}`);
    return escHtml(fill(TEXT[l][k]));
  });
}
