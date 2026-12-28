// What every page of the desk uses: asking the server, dates and numbers, and buttons that ask once more before they act.
import { esc, t, h, lang, LOCALE, problem } from '/i18n.js';
export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const CALM = 600; // ms after something new appeared during which a press is not counted, so a double click never decides twice

export async function api(path, body) {
  const r = await fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { 'x-admin-key': sessionStorage.adminKey ?? '' } }).catch(() => { throw problem('net'); });
  const v = await r.json().catch(() => ({})); if (r.ok) return v;
  if (r.status === 401) dispatchEvent(new CustomEvent('locked', { detail: sessionStorage.adminKey ? t('e_' + v.error) : '' }));
  throw Object.assign(problem(v.error), { status: r.status });
}

export const num = (n, digits = 0) => n.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: digits });
export const dt = m => t('dt', { n: num(m / 1000, 1) });
export const when = x => esc(new Date(x).toLocaleString(LOCALE[lang], { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' }));
// "1er mars": French says the first of a month in its own way, and browsers forget it.
export const dayName = (day, how = { day: 'numeric', month: 'short' }) => { const s = new Date(day + 'T12:00:00Z').toLocaleDateString(LOCALE[lang], { ...how, timeZone: 'UTC' }); return lang === 'fr' ? s.replace(/(^| )1 (?=\p{L})/u, '$11er ') : s; };
export const ago = x => { const n = Math.floor((Date.now() - x) / 6e4); return new Intl.RelativeTimeFormat(LOCALE[lang], { numeric: 'auto' }).format(-Math.max(0, n), n < 1 ? 'second' : 'minute'); };
export const who = name => `<bdi>${esc(name ?? t('a_noname'))}</bdi>`;
export const state = s => `<span class="state ${s}">${h('d_is_' + s)}</span>`;
export const list = (items, one) => (items.length ? `<ul class="list">${items.map(x => `<li>${one(x)}</li>`).join('')}</ul>` : `<p class="fine">${h('a_empty')}</p>`);

/* ---------- buttons that change something ---------- */
// ask: a question that has to be answered first. The button stands inside a .do box, which also shows the answer.
export const act = (path, body, label, { ask = '', cls = 'btn small line' } = {}) => `<button class="${cls}" data-path="${path}" data-body="${esc(JSON.stringify(body))}" ${ask ? `data-ask="${esc(ask)}"` : ''}>${label}</button>`;
let busy = false, at = 0;
export const calm = () => { at = performance.now(); }; // something new stands where a finger may be
export async function press(b, after, failed) {
  const box = b.closest('.do'), { path, ask } = b.dataset;
  if (ask && !b.dataset.sure) {
    const before = [...box.childNodes], q = document.createElement('p'), no = document.createElement('button'), yes = b.cloneNode(); q.textContent = ask;
    no.className = 'btn small line'; no.textContent = t('back'); no.onclick = e => { e.stopPropagation(); box.replaceChildren(...before); calm(); b.focus(); };
    yes.className = 'btn small sure'; yes.textContent = b.textContent; yes.dataset.sure = 1; box.replaceChildren(q, no, yes); at = performance.now(); return no.focus();
  }
  if (busy || performance.now() - at < CALM) return; busy = true; b.disabled = true;
  try { await api(path, JSON.parse(b.dataset.body)); box.innerHTML = `<p class="done" role="status" tabindex="-1">${h('a_done')}</p>`; box.firstChild.focus({ preventScroll: true }); after?.(); }
  catch (e) { b.disabled = false; $('.err', box)?.remove(); box.insertAdjacentHTML('beforeend', `<p class="err" role="alert">${esc(e.message)}</p>`); failed?.(e); }
  busy = false;
}

// A list that keeps itself up to date without moving under the reader's finger: news waits behind a button while someone points at it.
export function steady(box, draw) {
  let shown = null, next = null; const fresh = $('#fresh'), held = () => box.matches(':focus-within, :hover') || (matchMedia('(hover: none)').matches && scrollY > 60);
  const show = () => { shown = next; box.innerHTML = draw(JSON.parse(next)); fresh.hidden = true; };
  return (data, own) => { next = JSON.stringify(data); if (next === shown) return; if (shown === null || (!own && !held())) return show(); if (own) return; fresh.hidden = false; fresh.onclick = () => { show(); box.tabIndex = -1; box.focus(); }; };
}

export function csv(name, rows) { // opens in Excel. A text that starts like a formula is made harmless.
  const cell = v => { const s = String(v ?? ''); return `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`; };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
let gone; export function note(text) { const el = $('#note'); el.textContent = text; el.hidden = false; clearTimeout(gone); gone = setTimeout(() => { el.hidden = true; }, 3500); }
