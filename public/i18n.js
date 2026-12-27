// Shared by the app and the review desk. The server sets the first language from the address (/fr/app).
export const NAMES = { fr: 'Français', ar: 'العربية', tn: 'تونسي', en: 'English' };
export const LOCALE = { fr: 'fr-TN', ar: 'ar-TN', tn: 'ar-TN', en: 'en-GB' };
export let lang = document.documentElement.dataset.lang;
let T = {};
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const t = (key, v = {}) => (T[key] ?? key).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
export const h = (key, v) => esc(t(key, v)); // safe inside markup
// 25000 millimes -> "25 DT". Western digits everywhere, as on Tunisian price tags.
export const dinars = m => h('dt', { n: (m / 1000).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { minimumFractionDigits: m % 1000 ? (m % 100 ? 3 : 1) : 0, maximumFractionDigits: 3 }) });
// "1er mars 2027": French says the first of a month in its own way, and browsers forget it.
export const date = (d, how = { dateStyle: 'long' }) => { const s = new Date(d).toLocaleDateString(LOCALE[lang], how); return lang === 'fr' ? s.replace(/^1 /, '1er ') : s; };
export const problem = key => new Error(t(Object.hasOwn(T, 'e_' + key) ? 'e_' + key : 'e_server'));

export async function use(l) {
  const r = await fetch(`/i18n/${l}.json`); if (!r.ok) throw new Error('language');
  T = await r.json(); lang = l;
  const el = document.documentElement;
  el.dataset.lang = l; el.lang = { tn: 'ar-TN' }[l] ?? l; el.dir = ['ar', 'tn'].includes(l) ? 'rtl' : 'ltr';
}
export const menu = () => `<details class="langs"><summary aria-label="${h('language')}: ${NAMES[lang]}">${NAMES[lang]}</summary><div>${Object.entries(NAMES).map(([k, n]) => `<button data-lang="${k}" ${k === lang ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</div></details>`;
export function wireMenu(root, done) {
  root.querySelectorAll('[data-lang]').forEach(b => b.onclick = async () => {
    try { await use(b.dataset.lang); } catch { return; }
    document.cookie = `lang=${lang};path=/;max-age=31536000;samesite=lax`;
    history.replaceState(null, '', location.pathname.replace(/^\/\w+/, '/' + lang)); done();
  });
}
