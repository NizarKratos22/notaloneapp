// Paused accounts, and what people reported.
import { h, esc } from '/i18n.js';
import { api, act, when, who, state, list, steady } from '/desk/kit.js';
let timer, turn = 0, show, own = false;
const link = (id, name) => `<a href="#people/${esc(id)}">${who(name)}</a>`;
const draw = d => `
  <section class="card"><header><h2>${h('a_reports')}</h2><p class="fine">${h('a_reports_p')}</p></header>${list(d.reports, r => `<h3 ${r.reason === 'underage' ? 'class="young"' : ''}>${h('r_' + r.reason)}</h3><p>${r.status === null ? h('a_deleted') : link(r.who, r.target)}<span>${when(r.at)}</span></p>${r.said ? `<blockquote dir="auto">${esc(r.said)}</blockquote>` : ''}${r.status === 'verified' ? `<div class="do">${act('decide', { id: r.who, action: 'pause' }, h('a_pause'))}</div>` : r.status === 'suspended' ? `<div class="do">${state('suspended')}</div>` : ''}`)}</section>
  <section class="card paused"><header><h2>${h('a_paused')}</h2></header>${list(d.suspended, p => `<h3>${link(p.id, p.name)}</h3><p>${h('n_' + (p.note ?? 'many'))}<span><bdi>${esc(p.email ?? '')}</bdi> <bdi>${esc(p.ref)}</bdi></span></p><div class="do">${act('decide', { id: p.id, action: 'recheck' }, h('a_recheck'))}</div>`)}</section>`;
async function load() {
  clearTimeout(timer); const mine = ++turn;
  try { const v = await api('reports'); if (mine !== turn) return; show(v, own); own = false; } catch { if (mine !== turn) return; }
  timer = setTimeout(load, 8000);
}
export function open(el) { el.classList.add('pair'); show = steady(el, draw); load(); }
export const done = () => { own = true; load(); };
export const close = () => { clearTimeout(timer); turn++; };
