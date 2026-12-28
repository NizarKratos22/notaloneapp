// Prices and gifts. A change is live for everyone at once, and people who already paid keep what they bought.
import { t, h, esc, dinars } from '/i18n.js';
import { $, $$, api, when, note, CALM } from '/desk/kit.js';
const GROUPS = { vip_h: ['price_vip_week', 'price_vip_month', 'price_vip_season'], gems_h: ['price_gems_s', 'price_gems_m', 'price_gems_l'], a_costs: ['cost_gender', 'cost_lang', 'cost_interest', 'cost_message'], a_free: ['welcome', 'free'] };
const money = k => k.startsWith('price_'), name = k => (money(k) ? h('pr_' + k.slice(6)) : h('d_set_' + k)), write = (k, v) => (money(k) ? dinars(v) : esc(String(v))), field = (k, v) => (money(k) ? String(v / 1000).replace('.', ',') : String(v));
let root, now, since = 0, alive = 0;
const read = (k, s) => { const n = Number(s.trim().replace(',', '.')); return s.trim() === '' || !Number.isFinite(n) ? NaN : money(k) ? Math.round(n * 1000) : n; };
const fits = (k, v) => Number.isInteger(v) && v >= now[k].min && v <= now[k].max && v % now[k].step === 0;
const inputs = () => $$('input[name]', root), changed = () => inputs().map(i => [i.name, read(i.name, i.value)]).filter(([k, v]) => v !== now[k].value);

function draw(v) {
  now = v.now;
  root.innerHTML = `<p class="fine lead">${h('a_prices_p')}</p><form id="set" novalidate>${Object.entries(GROUPS).map(([title, keys]) => `<fieldset class="card"><legend>${h(title)}</legend>${title === 'a_costs' ? `<p class="fine">${h('a_costs_p')}</p>` : ''}${keys.map(k => `<div class="set"><label for="${k}">${name(k)}</label><span class="unit"><input id="${k}" name="${k}" inputmode="${money(k) ? 'decimal' : 'numeric'}" autocomplete="off" value="${field(k, now[k].value)}" aria-describedby="${k}_p"><i>${money(k) ? h('dt', { n: '' }) : ''}</i></span>${k === 'free' ? `<small>${h('a_free0')}</small>` : ''}<small id="${k}_p" class="limits">${h('a_between', { a: '§', b: '¤' }).replace('§', write(k, now[k].min)).replace('¤', write(k, now[k].max))}</small></div>`).join('')}</fieldset>`).join('')}
    <div class="bar" hidden><div class="do"><button class="btn" id="save">${h('a_save')}</button></div></div></form>
    <section class="card"><header><h2>${h('a_changes')}</h2></header>${v.log.length ? `<ul class="list">${v.log.map(l => `<li><h3>${name(l.key)}</h3><b>${write(l.key, l.from)} <span class="to">${h('a_to')}</span> ${write(l.key, l.to)}</b><p>${when(l.at)}</p></li>`).join('')}</ul>` : `<p class="fine">${h('a_empty')}</p>`}</section>`;
  const form = $('#set'); form.oninput = () => { for (const i of inputs()) { const ok = fits(i.name, read(i.name, i.value)); i.setAttribute('aria-invalid', !ok); i.closest('.set').classList.toggle('new', ok && read(i.name, i.value) !== now[i.name].value); } $('.bar', root).hidden = !changed().length; };
  form.onsubmit = e => { e.preventDefault(); const bad = inputs().find(i => !fits(i.name, read(i.name, i.value))); if (bad) return bad.focus(); if (changed().length) sure(); };
}
function sure() { // the whole list once more, before it is live
  const list = changed(), box = $('.bar .do', root); inputs().forEach(i => { i.disabled = true; }); since = performance.now();
  box.innerHTML = `<div role="group" aria-label="${h('a_save_sure')}"><p>${h('a_save_sure')}</p><ul>${list.map(([k, v]) => `<li>${name(k)}<b>${write(k, now[k].value)} <span class="to">${h('a_to')}</span> ${write(k, v)}</b></li>`).join('')}</ul><p class="err" role="alert"></p></div><button type="button" class="btn small line" id="no">${h('back')}</button><button type="button" class="btn small sure" id="yes">${h('a_save_yes')}</button>`; $('#no').focus();
  const back = () => { inputs().forEach(i => { i.disabled = false; }); box.innerHTML = `<button class="btn" id="save">${h('a_save')}</button>`; $('#save').focus(); };
  $('#no').onclick = back; $('#yes').onclick = async e => {
    if (performance.now() - since < CALM) return; e.target.disabled = true; const mine = alive;
    try { const v = await api('settings', Object.fromEntries(list)); if (mine !== alive) return; draw(v); note(t('a_saved')); $('#head').focus(); } catch (x) { e.target.disabled = false; $('.err', box).textContent = x.message; }
  };
}
export async function open(el) { root = el; const mine = ++alive; try { const v = await api('settings'); if (mine === alive) draw(v); } catch (e) { if (mine === alive) el.innerHTML = `<p class="none">${esc(e.message)}</p>`; } }
export const close = () => { alive++; };
