// The desk: where the team runs Orkali. This file signs in, draws the frame and opens one page at a time; the pages are in /desk.
import { t, h, esc, use, lang, menu, wireMenu } from '/i18n.js';
import { $, api, press } from '/desk/kit.js';
import * as stats from '/desk/stats.js';
import * as check from '/desk/check.js';
import * as people from '/desk/people.js';
import * as reports from '/desk/reports.js';
import * as money from '/desk/money.js';
import * as prices from '/desk/prices.js';

const PAGES = { stats, check, people, reports, money, prices };
const ICONS = { // drawn for Orkali, on a 24 by 24 sheet
  stats: 'M4 20V11M10 20V4M16 20v-7M22 20H2', check: 'M12 3l8 3v6c0 5-3.5 8-8 9.5C7.500 20 4 17 4 12V6zM8.500 12l2.500 2.500 4.500-5', people: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500M16 3.500a4 4 0 010 7.200M18.500 15c2.200.9 3.500 3 3.500 6',
  reports: 'M5 21V4c4-2.500 8 2.500 14 0v10c-6 2.500-10-2.500-14 0', money: 'M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 7l12-4v4M16 13.500h1', prices: 'M12.500 3H21v8.500L11.500 21 3 12.500zM16.500 7.500h.01',
};
const view = $('#view'), rail = $('#rail'), off = $('#off'), nav = $('#nav');
let now = null, timer, turn = 0, page = '', rest = '';
const route = () => { const [name, ...more] = location.hash.slice(1).split('/'); return Object.hasOwn(PAGES, name) ? [name, more.join('/')] : ['stats', '']; };

function login(msg = '') {
  clearTimeout(timer); turn++; leave(); now = null; rail.innerHTML = ''; document.body.classList.add('out'); $('#fresh').hidden = true; title();
  view.innerHTML = `<form id="in"><h1>${h('a_in')}</h1><label for="key">${h('a_key')}</label><input id="key" type="password" autocomplete="off" required><p class="fine">${h('a_key_p')}</p>${msg ? `<p class="err" role="alert">${esc(msg)}</p>` : ''}<button class="btn">${h('a_open')}</button></form><svg class="mark" aria-hidden="true"><use href="/look/orkali.svg#mark"/></svg>`;
  $('#in').onsubmit = e => { e.preventDefault(); const key = $('#key').value.trim(); if (/[^\x20-\xff]/.test(key)) return login(t('e_admin')); sessionStorage.adminKey = key; look(); }; $('#key').focus();
}
function leave() { if (page) PAGES[page].close?.(); page = ''; }
function open(focus) {
  const [name, more] = route(); if (name === page && more === rest) return; leave(); page = name; rest = more; $('#fresh').hidden = true;
  view.dataset.page = name; view.innerHTML = name === 'check' ? '' : `<h1 id="head" tabindex="-1">${h('d_page_' + name)}</h1>`; const el = document.createElement('div'); el.className = 'sheet'; view.append(el);
  for (const a of rail.children) { const on = a.dataset.page === name; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); } bring();
  title(); PAGES[name].open(el, more); if (now) PAGES[name].tick?.(now); if (focus) { scrollTo(0, 0); $('#head, #wait', view)?.focus({ preventScroll: true }); }
}
const bring = () => $('[aria-current]', rail)?.scrollIntoView({ block: 'nearest', inline: 'center' }); // on a phone the menu is a row that scrolls
function draw() { // the frame, once per language
  document.body.classList.remove('out'); $('#fresh').textContent = t('a_new');
  rail.innerHTML = Object.keys(PAGES).map(k => `<a href="#${k}" data-page="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg><span>${h('d_page_' + k)}</span><b hidden></b></a>`).join('');
  page = ''; open(); badges(); bring(); document.fonts.ready.then(bring); // the badges and the letters change the widths
}
function badges() {
  const n = now.waiting, seen = Number(localStorage.deskReport ?? 0); if (page === 'reports') localStorage.deskReport = now.report;
  const set = (k, on, text, says) => { const b = $(`[data-page=${k}] b`, rail); b.hidden = !on; b.innerHTML = `<span aria-hidden="true">${text}</span><span class="sr">${esc(says)}</span>`; };
  set('check', n > 0, n, t('a_wait', { n })); set('reports', page !== 'reports' && now.report > seen, '', t('a_newreport')); title();
}
const title = () => { document.title = (now?.waiting ? `(${now.waiting}) ` : '') + (page ? `${t('d_page_' + page)} · ` : '') + t('a_title'); };

async function look() { // a small question every 4 seconds: is there something to do?
  clearTimeout(timer); const mine = ++turn;
  try { const v = await api('now'); if (mine !== turn) return; const first = !now; now = v; off.textContent = ''; if (first) draw(); badges(); PAGES[page].tick?.(now); } catch (e) { if (mine !== turn || e.status === 401) return; off.textContent = t('a_off'); if (!now) view.innerHTML ||= `<p class="fine">${h('a_off')}</p>`; }
  timer = setTimeout(look, 4000);
}
function head() { // the bar on top; the language can change at any time
  const [name, more] = route(); document.body.dataset.page = ''; $('#ttl').textContent = t('a_title'); rail.setAttribute('aria-label', t('a_title')); nav.innerHTML = menu() + `<button id="leave" title="${h('out')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4M15 8l4 4-4 4M19 12h-9"/></svg><span>${h('out')}</span></button>`; $('#leave').onclick = () => { delete sessionStorage.adminKey; login(); };
  wireMenu(nav, () => { history.replaceState(null, '', '#' + [page || name, rest || more].filter(Boolean).join('/')); head(); if (now) draw(); else login(); });
}
addEventListener('locked', e => login(e.detail));
for (const e of ['hashchange', 'popstate']) addEventListener(e, () => { if (now) open(true); });
view.addEventListener('click', e => { const b = e.target.closest('button[data-path]'); if (!b) return; const from = `${page}/${rest}`, tell = (what, ...more) => { if (from === `${page}/${rest}`) PAGES[page]?.[what]?.(b.dataset, ...more); }; press(b, () => tell('done'), e => tell('failed', e)); }); // the answer may come when another page is open
await use(lang); head(); if (sessionStorage.adminKey) look(); else login();
