// The people Amazon let in by itself, below the checks: their photos, what Amazon said, and what the team can still do.
// Nothing moves by itself while there is something to press: a decided card leaves an empty place, and news waits behind the button on top.
import { esc, t, h } from '/i18n.js';
import { $, $$, api, act, num, when, who, note, calm } from '/desk/kit.js';
let root, turn = 0, known = null, busy = false, more = false, left = 0; // known: the last arrival when the list was read. more: there are older ones. left: how many still wait for a look
const folk = new Map(), fresh = $('#fresh'); // the people on the page who still wait for a look
const card = id => $$('li.one', root).find(li => li.dataset.id === id);

function one(p) {
  const photo = p.image ? `<img class="moves" src="${esc(p.image)}" alt="${h('a_let_photo')}">` : `<p class="moves">${h(p.at ? 'a_noshow' : 'a_gone_self')}</p>`, seen = !p.lost && (p.image || (!p.at && p.face)); // nobody decides about a photo they do not see
  const facts = [`${t('a_age')} ${p.age}`, ...(p.gender ? [t('sex_' + p.gender)] : []), ...(p.said?.age ? [t('ai_age', { a: p.said.age[0], b: p.said.age[1] })] : [])], body = { id: p.id, at: p.at || undefined, faceAt: p.faceAt || undefined };
  const can = [seen && act('decide', { ...body, action: 'ai_fine' }, h('a_fine'), { cls: 'btn small' }), (p.at || p.faceAt) && act('decide', { ...body, action: 'recheck' }, h('a_again'), { ask: t('a_again_sure') }), seen && act('decide', { ...body, action: 'underage' }, h('a_under'), { ask: t('a_sure') }), p.face && act('decide', { id: p.id, action: 'face', face: false, faceAt: p.faceAt }, h('a_pic_off'), { ask: t('a_pic_off_sure') })];
  return `${photo}<div class="about">${p.face ? `<img src="${esc(p.face)}" alt="${h('a_pic')}">` : ''}<div><h3><a class="link" href="#people/${esc(p.id)}">${who(p.name)}</a></h3><ul>${facts.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${p.lost ? `<p class="fine">${h('a_pic')} · ${h('a_noshow')}</p>` : ''}<p class="fine">${when(p.sort)}</p></div></div><div class="do">${can.filter(Boolean).join('')}</div>`;
}
function count() { $('h2 b', root).textContent = num(left); $('.none', root).hidden = left > 0 || folk.size > 0; $('.more', root).hidden = !more; }
async function load(next, asked = next) { // the list from its start, or the part after the last card. asked: somebody pressed for it
  if (busy) return; busy = true; const mine = turn, last = next && $('li.one:last-child', root)?.dataset.sort; let v, wrong;
  try { v = await api('passed?before=' + (last || 0)); } catch (e) { wrong = e.message; }
  if (mine !== turn) return; busy = false; if (!v) { if (asked) note(wrong); return; } // otherwise the next look asks again
  if (!last) {
    root.innerHTML = `<header><h2 tabindex="-1">${h('a_let_h')} <b></b></h2><p class="fine">${h('a_let_p', { n: v.days, ok: t('a_fine') })}</p></header><p class="none">${h('a_let_none')}</p><ul class="cards"></ul><button class="btn line small more">${h('a_more')}</button>`;
    folk.clear(); known = v.last; fresh.hidden = true; $('.more', root).onclick = () => load(true);
  }
  const people = v.people.filter(p => !card(p.id)); for (const p of people) { const li = document.createElement('li'); li.className = 'one'; li.dataset.id = p.id; li.dataset.sort = p.sort; li.innerHTML = one(p); $('.cards', root).append(li); folk.set(p.id, p); }
  more = v.more; left = v.total; count(); root.hidden = false; calm(); if (last && people.length) $('a', card(people[0].id)).focus({ preventScroll: true });
  return true;
}
async function renew() { turn++; busy = false; if (await load(false, true) && root.isConnected) { root.scrollIntoView(); $('h2', root)?.focus({ preventScroll: true }); } }
export function open(el) { // a card keeps its height while its buttons change, so that the ones below stay where they are
  root = el; turn++; known = null; busy = false; more = false; left = 0; folk.clear(); el.onclick = e => { const li = e.target.closest('button') && e.target.closest('li.one'); if (li) li.style.minHeight = li.offsetHeight + 'px'; };
}
export function tick(d) {
  if (known === null) { if (d.amazon !== null || d.last) load(); }
  else if (!folk.size && (d.last > known || (left > 0 && !more))) load();
  else if (d.last > known) { fresh.hidden = false; fresh.onclick = renew; }
}
function leave(id, text) { // the place stays empty until the list is read again
  const li = card(id), mine = turn; folk.delete(id); left = Math.max(folk.size, left - 1); li.classList.add('gone'); li.innerHTML = text; li.firstChild.focus({ preventScroll: true }); count();
  if (!folk.size && !more) setTimeout(() => { if (mine === turn && !folk.size) load(); }, 1500);
}
export function done({ body }) {
  const { id, action } = JSON.parse(body), p = folk.get(id); if (!p) return;
  if (action === 'face' && p.at) { Object.assign(p, { face: null, faceAt: 0 }); const li = card(id); li.innerHTML = one(p); calm(); note(t('a_done')); $('a', li).focus({ preventScroll: true }); } else leave(id, `<p class="done" role="status" tabindex="-1">${h('a_done')}</p>`);
}
export function failed({ body }, e) {
  const { id, action } = JSON.parse(body), p = folk.get(id); if (!p || ![404, 409].includes(e.status)) return;
  if (action === 'face' && p.at && e.status === 409) { done({ body }); note(e.message); } // only the picture is gone
  else leave(id, `<p class="err" role="alert" tabindex="-1">${esc(e.message)}</p>`); // somebody else was faster, or the account is gone
}
export const close = () => { turn++; folk.clear(); };
