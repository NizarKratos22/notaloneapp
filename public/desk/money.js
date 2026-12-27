// What was sold, and refunds.
import { t, h, esc, dinars } from '/i18n.js';
import { $, api, act, when, who, list, steady, csv, num } from '/desk/kit.js';
let timer, turn = 0, show, own = false;
const draw = m => `
  <section class="card sums"><dl><div><dt>${h('a_today')}</dt><dd>${dinars(m.today)}</dd></div><div><dt>${h('a_month')}</dt><dd>${dinars(m.month)}</dd></div><div><dt>${h('d_live_vips')}</dt><dd>${num(m.vips)}</dd></div></dl></section>
  <section class="card money"><header><h2>${h('a_orders')}</h2>${m.orders.length ? `<p class="fine">${h('a_refund_p')}</p>` : ''}<button class="btn small line" id="books">${h('a_books')}</button></header>
    ${list(m.orders, o => `<h3>${h('pr_' + o.product)}</h3><b>${dinars(o.price)}</b><p>${o.who === null ? h('a_deleted') : `<a href="#people/${esc(o.who)}">${who(o.name)}</a>`}<span class="gw">${esc(o.gateway)}</span>${o.email ? `<span><bdi>${esc(o.email)}</bdi></span>` : ''}<span><bdi>${esc(o.ref ?? '')}</bdi></span><span>${when(o.at)}</span></p>${o.undelivered && o.status === 'paid' ? `<p class="err">${h('a_undone')}</p>` : ''}<div class="do">${o.status === 'refunded' ? `<p class="done">${h('refunded')}</p>` : act('refund', { id: o.id }, h('a_refund'), { ask: t('a_sure_ref'), cls: 'link' })}</div>`)}</section>`;
async function load() {
  clearTimeout(timer); const mine = ++turn;
  try { const v = await api('money'); if (mine !== turn) return; show(v, own); own = false; } catch { if (mine !== turn) return; }
  timer = setTimeout(load, 8000);
}
async function books() { // for the accountant: every order ever, with no name in it
  const { orders } = await api('books'), day = x => new Date(x + 36e5).toISOString();
  csv(`orkali-${day(Date.now()).slice(0, 10)}.csv`, [['order', 'date', 'time', 'product', 'DT', 'paid with', 'reference', 'status'], ...orders.map(o => [o.id, day(o.at).slice(0, 10), day(o.at).slice(11, 16), t('pr_' + o.product), (o.price / 1000).toFixed(3).replace('.', ','), o.gateway, o.ref, o.status])]);
}
export function open(el) { el.addEventListener('click', e => { if (e.target.closest('#books')) books().catch(() => {}); }); show = steady(el, draw); load(); }
export const done = () => { own = true; load(); };
export const close = () => { clearTimeout(timer); turn++; };
