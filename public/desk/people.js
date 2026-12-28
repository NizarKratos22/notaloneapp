// Everybody who has an account: find someone, see how they are doing, help them, or stop them.
import { esc, t, h, dinars, date } from '/i18n.js';
import { $, $$, api, act, num, dayName, when, who, state, list, note } from '/desk/kit.js';
const STATES = ['', 'verified', 'check', 'suspended', 'underage', 'vip'], GIFTS = { gems: [50, 100, 200], vip: [3, 7, 30] };
let root, turn = 0, wait, find = '', filter = '', shown = [], id = '';
const ticket = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- the list ---------- */
const row = p => `<li><a href="#people/${esc(p.id)}"><b>${who(p.name)}</b><span class="mail"><bdi>${esc(p.email ?? t('a_nomail'))}</bdi></span>${state(p.status)}<span class="sum">${p.vip ? `<i class="crown">VIP</i>` : ''}${p.gems ? `<i class="gem"></i>${num(p.gems)}` : ''}${p.told ? `<i class="flag">${h('a_told_n', { n: num(p.told) })}</i>` : ''}</span><span class="day">${p.seen ? h('a_seen', { date: dayName(p.seen) }) : h('a_joined', { date: date(p.joined, { day: 'numeric', month: 'short' }) })}</span></a></li>`;
async function load(more) {
  const mine = ++turn; root.ariaBusy = true; let v;
  try { v = await api('people', { find, state: filter, from: more ? shown.length : 0 }); } catch (e) { if (mine === turn) { root.ariaBusy = false; $('#found').textContent = e.message; } return; }
  if (mine !== turn) return; root.ariaBusy = false; const from = more ? shown.length : 0; shown = more ? [...shown, ...v.people.filter(p => !shown.some(s => s.id === p.id))] : v.people;
  $$('[data-count]', root).forEach(b => { b.textContent = num(v.counts[b.dataset.count]); });
  $('#found').textContent = find || filter ? t('a_found', { n: num(v.total) }) : ''; $('#folk').innerHTML = shown.length ? shown.map(row).join('') : `<li class="none">${h(find ? 'a_nobody' : 'a_empty')}</li>`; $('#more').hidden = shown.length >= v.total;
  if (more) $$('#folk a', root)[from]?.focus();
}
function everyone() {
  root.innerHTML = `<form class="search" role="search"><label for="find" class="sr">${h('a_find')}</label><input id="find" type="search" autocomplete="off" spellcheck="false" maxlength="100" placeholder="${h('a_find')}" value="${esc(find)}"><button class="btn small">${h('a_search')}</button></form>
    <fieldset class="pick"><legend class="sr">${h('a_which')}</legend>${STATES.map(s => `<label><input type="radio" name="state" value="${s}" ${s === filter ? 'checked' : ''}><span>${h('d_state_' + (s || 'all'))} <b data-count="${s || 'all'}"></b></span></label>`).join('')}</fieldset>
    <p id="found" class="fine" role="status"></p><ul id="folk"></ul><button class="btn line small" id="more" hidden>${h('a_more')}</button>`;
  $('.search').onsubmit = e => { e.preventDefault(); clearTimeout(wait); find = $('#find').value.trim(); load(); };
  $('#find').oninput = e => { clearTimeout(wait); wait = setTimeout(() => { find = e.target.value.trim(); load(); }, 300); };
  $$('[name=state]', root).forEach(r => r.onchange = () => { filter = r.value; load(); }); $('#more').onclick = () => load(true); load();
}

/* ---------- one person ---------- */
const fact = (name, value) => `<div><dt>${h(name)}</dt><dd>${value}</dd></div>`, told = l => ({ gift_gems: () => t('a_log_gems', { n: l.detail }), gift_vip: () => t('a_log_vip', { n: l.detail }), refund: () => t('a_log_refund', { p: '§' }) })[l.what]?.() ?? t('d_log_' + l.what);
function draw(p) {
  const names = list => list.map(x => `<bdi>${esc(x)}</bdi>`).join(', ') || '–', can = [];
  if (p.can.pause) can.push(act('decide', { id: p.id, action: 'pause' }, h('a_pause'), { ask: t('a_pause_sure') })); if (p.can.recheck) can.push(act('decide', { id: p.id, action: 'recheck' }, h('a_recheck'))); if (p.can.open) can.push(act('decide', { id: p.id, action: 'open' }, h('a_reopen'), { ask: t('a_reopen_sure') }));
  root.innerHTML = `<a class="link up" href="#people">${h('a_allpeople')}</a>
    <header class="person"><h2 tabindex="-1">${who(p.name)}</h2>${state(p.status)}${p.vip ? `<i class="crown">VIP</i>` : ''}<p><bdi>${esc(p.email ?? t('a_nomail'))}</bdi></p><p>${h('a_ref')} <bdi><b>${esc(p.ref)}</b></bdi></p></header>
    ${p.status === 'suspended' && p.note ? `<p class="why">${h('n_' + p.note)}</p>` : ''}
    <div class="two"><div>
      ${p.face ? `<section class="card face"><header><h2>${h('a_pic')}</h2></header><img src="${esc(p.face)}" alt="${h('a_pic')}"><div class="do">${act('decide', { id: p.id, action: 'face', face: false, faceAt: p.faceAt }, h('a_pic_off'), { ask: t('a_pic_off_sure') })}</div></section>` : ''}
      <section class="card"><header><h2>${h('a_about')}</h2></header><dl class="facts">${fact('a_age', p.age ?? '–')}${fact('a_gender', p.gender ? h('sex_' + p.gender) : '–')}${fact('a_speaks', names(p.langs))}${fact('a_likes', p.interests.map(i => h('i_' + i)).join(', ') || '–')}${fact('a_joinday', date(p.joined))}${fact('a_seenday', p.seen ? dayName(p.seen, { dateStyle: 'long' }) : '–')}${fact('a_okday', p.approved ? date(p.approved) : '–')}${fact('a_ways', p.ways.map(w => h('d_way_' + w)).join(', ') || '–')}</dl></section>
      <section class="card"><header><h2>${h('a_safety')}</h2><p class="fine">${h('a_safety_p')}</p></header><dl class="facts four">${fact('a_calls14', num(p.calls))}${fact('a_toldn', num(p.told))}${fact('a_blockedn', num(p.blocked))}${fact('a_saidn', num(p.said))}</dl>${p.reports.length ? list(p.reports, r => `<h3>${h('r_' + r.reason)}</h3><p>${when(r.at)}</p>`) : ''}</section>
      <section class="card"><header><h2>${h('a_moves')}</h2></header>${list(p.moves, m => `<h3>${h('mv_' + m.why)}</h3><b class="${m.delta > 0 ? 'plus' : ''}" dir="ltr">${m.delta > 0 ? '+' : '−'}${num(Math.abs(m.delta))}</b><p>${when(m.at)}</p>`)}</section>
    </div><div>
      ${can.length ? `<section class="card"><header><h2>${h('a_account')}</h2></header><div class="do">${can.join('')}</div></section>` : ''}
      <section class="card wallet"><header><h2>${h('a_wallet')}</h2></header><dl class="facts">${fact('gems_h', num(p.gems))}${fact('a_vipuntil', p.vip ? date(p.vip, { dateStyle: 'medium' }) : '–')}</dl>
        ${p.can.gift ? `<form id="gift"><h3>${h('a_gift')}</h3><fieldset class="pick"><legend class="sr">${h('a_gift')}</legend>${['gems', 'vip'].map((k, i) => `<label><input type="radio" name="what" value="${k}" ${i ? '' : 'checked'}><span>${h(k === 'gems' ? 'gems_h' : 'a_vipdays')}</span></label>`).join('')}</fieldset><div class="amount"><label for="n" class="sr">${h('a_howmany')}</label><input id="n" type="number" inputmode="numeric" min="1" step="1" required><span id="quick"></span></div><div class="do"><button class="btn small" type="submit">${h('a_give')}</button></div></form>` : ''}</section>
      <section class="card"><header><h2>${h('a_bought')}</h2></header>${list(p.orders, o => `<h3>${h('pr_' + o.product)}</h3><b>${dinars(o.price)}</b><p>${when(o.at)}${o.status === 'refunded' ? `<span>${h('refunded')}</span>` : ''}</p>`)}</section>
      <section class="card"><header><h2>${h('a_done_by')}</h2></header>${list(p.log, l => `<h3>${l.what === 'refund' ? esc(told(l)).replace('§', dinars(Number(l.detail))) : esc(told(l))}</h3><p>${when(l.at)}</p>`)}</section>
    </div></div>`;
  const form = $('#gift'); if (!form) return; let pass = ticket();
  const kind = () => $('[name=what]:checked', form).value, quick = () => { const k = kind(), n = $('#n'); n.max = k === 'gems' ? 1000 : 90; n.value = GIFTS[k][0]; $('#quick').innerHTML = GIFTS[k].map(x => `<button type="button" class="btn small line" data-n="${x}">${x}</button>`).join(''); };
  quick(); $$('[name=what]', form).forEach(r => r.onchange = quick); $('#quick').onclick = e => { const b = e.target.closest('[data-n]'); if (b) $('#n').value = b.dataset.n; };
  form.onsubmit = e => { // the question names the present and the person, and the ticket makes a second press harmless
    e.preventDefault(); const k = kind(), n = Number($('#n').value), box = $('.do', form); box.innerHTML = act('gift', { id: p.id, [k]: n, ref: pass }, h('a_give'), { cls: 'btn small', ask: t('a_gift_' + k, { n, name: p.name ?? t('a_noname') }) });
    const lock = on => $$('input, #quick button', form).forEach(i => { i.disabled = on; }); lock(true); box.firstChild.click(); $('button', box).addEventListener('click', () => { lock(false); box.innerHTML = `<button class="btn small" type="submit">${h('a_give')}</button>`; pass = ticket(); $('#n').focus(); });
  };
}
async function one() {
  const mine = ++turn; root.ariaBusy = true;
  try { const p = await api('person', { id }); if (mine === turn) draw(p); } catch (e) { if (mine === turn) root.innerHTML = `<a class="link" href="#people">${h('a_allpeople')}</a><p class="none">${esc(e.message)}</p>`; } root.ariaBusy = false;
}
export function open(el, rest) { root = el; id = rest; shown = []; if (id) one(); else everyone(); }
export async function done() { note(t('a_done')); await one(); $('.person h2')?.focus(); }
export const close = () => { turn++; clearTimeout(wait); };
