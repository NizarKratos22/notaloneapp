// The 18+ check: one photo at a time, and a decision. It asks for news every 3 seconds.
// Whatever the reviewer is about to press stays where it is.
import { esc, t, h } from '/i18n.js';
import { $, api, ago, CALM } from '/desk/kit.js';
let root, d, timer, turn = 0, busy = false; // the latest answer, the next look, which look is the latest, a decision on its way
let here = null, at = 0;                    // the person on the stage, and since when
const key = p => p.id + p.at; // a second photo of the same person is a new question
const now = () => d.pending.find(p => key(p) === here);
const says = p => t('a_says', { name: p.name ?? t('a_noname'), age: p.age });
const keysOn = () => localStorage.deskKeys !== 'off';

function frame() {
  root.innerHTML = `
    <section id="stage">
      <h1 id="wait" tabindex="-1"></h1><div id="line"></div>
      <figure><img id="photo"></figure>
      <div id="who"><p>${h('a_asked')}</p><h2 id="gesture"></h2><p>${h('a_age')}</p><b id="age"></b><h3 id="name"><bdi></bdi></h3><p class="fine" id="since"></p><p class="err" id="told"></p></div>
      <div id="acts">
        <div data-mode="look"><button class="btn" data-do="approve" aria-keyshortcuts="1">${h('a_ok')}<kbd>1</kbd></button><button class="btn line" data-do="retry" aria-keyshortcuts="2">${h('a_retry')}<kbd>2</kbd></button><button class="btn" data-do="underage" aria-keyshortcuts="3">${h('a_under')}<kbd>3</kbd></button></div>
        <div data-mode="sure" role="group" aria-labelledby="sure"><p id="sure">${h('a_sure')}</p><button class="btn" data-do="close">${h('a_sure_yes')}</button><button class="btn line" data-do="look">${h('back')}</button></div>
        <div data-mode="gone"><p>${h('a_gone')}</p><button class="btn" data-do="next">${h('next')}</button></div>
        <p class="err" id="wrong" role="alert"></p>
      </div>
      <label id="keys"><input type="checkbox" ${keysOn() ? 'checked' : ''}>${h('a_keys')}</label>
      <svg class="mark" aria-hidden="true"><use href="/look/orkali.svg#mark"/></svg>
    </section>`;
  $('#keys input').onchange = e => { localStorage.deskKeys = e.target.checked ? 'on' : 'off'; root.classList.toggle('nokeys', !e.target.checked); };
  root.classList.toggle('nokeys', !keysOn()); here = null;
}

/* ---------- the person being checked ---------- */
function mode(name) {
  const box = $('#acts'), inside = box.contains(document.activeElement); $('#stage').dataset.mode = name; at = performance.now();
  for (const el of box.querySelectorAll('[data-mode]')) el.hidden = el.dataset.mode !== name;
  if (inside && document.activeElement.closest('[hidden]')) (box.querySelector({ look: '[data-do=approve]', sure: '[data-do=look]', gone: '[data-do=next]' }[name]) ?? $('#wait')).focus();
}
function show(p) { // puts one person on the stage, or nobody
  here = p ? key(p) : null; $('#wrong').textContent = ''; const img = $('#photo'), say = $('#say');
  if (p) { img.onload = () => img.style.setProperty('--shape', img.naturalWidth / img.naturalHeight); img.src = p.image ?? ''; img.alt = says(p); $('#gesture').textContent = t('g_' + p.gesture); $('#age').textContent = p.age; $('#told').textContent = p.told.map(r => t('r_' + r)).join(', '); say.textContent = `${says(p)}. ${t('a_asked')} ${t('g_' + p.gesture)}`; } else { img.removeAttribute('src'); say.textContent = ''; }
  mode(p ? 'look' : 'empty'); if (p && $('figure').getBoundingClientRect().top < 100) scrollTo(0, 0);
}
function stage() {
  const n = d.pending.length, p = now(); $('#wait').textContent = n ? t('a_wait', { n: Math.max(n, d.waiting) }) : t('a_none');
  if (here && !p) { if ($('#stage').dataset.mode !== 'gone') { mode('gone'); $('#photo').removeAttribute('src'); $('#photo').alt = ''; } } else if (!here) show(d.pending[0]);
  const q = now(); if (q) { $('#name bdi').textContent = q.name ?? t('a_noname'); $('#since').textContent = ago(q.at); } // the name may arrive after the photo
  const line = $('#line'), keys = d.pending.map(key); // people join at the end, so nobody in the line moves
  for (const b of [...line.children]) if (!keys.includes(b.dataset.see)) b.remove();
  for (const p of d.pending) {
    let b = [...line.children].find(b => b.dataset.see === key(p));
    if (!b) { b = document.createElement('button'); b.dataset.see = key(p); b.innerHTML = `<img alt="" src="${esc(p.image)}"><b><bdi></bdi></b><span>${p.age}</span>`; line.append(b); }
    b.querySelector('bdi').textContent = p.name ?? t('a_noname'); b.setAttribute('aria-current', key(p) === here);
  }
}
async function decide(action) {
  const p = now(); if (busy || !p || performance.now() - at < CALM) return;
  if (action === 'underage') return mode('sure');
  busy = true; $('#acts').ariaBusy = true; let wrong = '';
  try { await api('decide', { id: p.id, at: p.at, action: action === 'close' ? 'underage' : action }); d.pending = d.pending.filter(x => x !== p); if (root.isConnected) { here = null; stage(); } } catch (e) { wrong = e.message; }
  busy = false; if (!root.isConnected || !$('#acts')) return; $('#acts').ariaBusy = false; $('#wrong').textContent = wrong; load();
}

/* ---------- presses and keys ---------- */
function pressed(e) {
  const b = e.target.closest('button'); if (!b || !d) return; const { see } = b.dataset, what = b.dataset.do;
  if (see) { const p = d.pending.find(p => key(p) === see); if (p) { show(p); stage(); } }
  else if (what === 'look') { mode('look'); $('[data-do=underage]').focus(); }
  else if (what === 'next') { here = null; stage(); }
  else if (what) decide(what);
}
addEventListener('keydown', e => {
  const state = $('#stage')?.dataset.mode; if (e.key === 'Escape' && state === 'sure') return $('[data-do=look]').click();
  const action = { 1: 'approve', 2: 'retry', 3: 'underage' }[/^(?:Digit|Numpad)([123])$/.exec(e.code)?.[1]]; // the same three keys on French, Arabic and English keyboards
  if (!action || state !== 'look' || !keysOn() || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  const r = $('#photo').getBoundingClientRect(); if (r.bottom < 120 || r.top > innerHeight - 120) return $('#stage').scrollIntoView(); // never decide about someone who is not on the screen
  $('#acts').contains(document.activeElement) || $('#wait').focus({ preventScroll: true }); decide(action); if ($('#stage').dataset.mode === 'sure') $('[data-do=look]').focus();
});

async function load() {
  clearTimeout(timer); const mine = ++turn; let news;
  try { news = await api('queue'); } catch { if (mine === turn) timer = setTimeout(load, 5000); return; }
  if (mine !== turn) return; // something was decided meanwhile, and a newer look is on its way
  timer = setTimeout(load, 3000); if (busy) return; d = news; stage();
}
export function open(el) { root = el; d = null; frame(); mode('empty'); el.onclick = pressed; el.onkeydown = e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }; load(); } // a key held down is one press
export const close = () => { clearTimeout(timer); turn++; $('#say').textContent = ''; };
