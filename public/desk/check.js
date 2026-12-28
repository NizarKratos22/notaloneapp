// The 18+ check and the profile pictures: one person at a time, and a decision. It asks for news every 3 seconds.
// Whatever the reviewer is about to press stays where it is. Below it stand the people Amazon let in (passed.js).
import { esc, t, h } from '/i18n.js';
import { $, api, ago, CALM, calm } from '/desk/kit.js';
import * as passed from '/desk/passed.js';
let root, d, timer, turn = 0, busy = false; // the latest answer, the next look, which look is the latest, a decision on its way
let here = null, at = 0, left = 0;          // the person on the stage, since when, and when the reviewer last left one
const kept = new Map(), full = p => `${p.id}${p.at}.${p.faceAt}`; // the photos come once, and stay here while they are needed
let noFace = false;                         // the reviewer does not want this profile picture
const key = p => p.id + p.at; // a second photo of the same person is a new question
const now = () => d.pending.find(p => key(p) === here);
const says = p => t('a_says', { name: p.name ?? t('a_noname'), age: p.age });
const keysOn = () => localStorage.deskKeys !== 'off';

function frame() {
  root.innerHTML = `
    <section id="stage">
      <h1 id="wait" tabindex="-1"></h1><div id="line"></div>
      <figure><img id="photo"><img id="face"></figure>
      <div id="who"><div id="asked"><p>${h('a_asked')}</p><h2 id="gesture"></h2></div><div id="ai"><h3>${h('ai_h')}</h3><ul></ul></div><p>${h('a_age')}</p><b id="age"></b><h3 id="name"><bdi></bdi></h3><p class="fine" id="since"></p><p class="err" id="told"></p><div id="sex"><p></p><button class="btn small line" data-do="nosex" aria-pressed="false">${h('a_sex_no')}</button></div><div id="pic"><p>${h('a_pic_q')}</p><button class="btn small line" data-do="nopic" aria-pressed="false">${h('a_pic_no')}</button></div></div>
      <div id="acts">
        <div data-mode="look"><button class="btn" data-do="approve" aria-keyshortcuts="1">${h('a_ok')}<kbd>1</kbd></button><button class="btn line" data-do="retry" aria-keyshortcuts="2">${h('a_retry')}<kbd>2</kbd></button><button class="btn" data-do="underage" aria-keyshortcuts="3">${h('a_under')}<kbd>3</kbd></button></div>
        <div data-mode="face"><button class="btn" data-do="faceyes" aria-keyshortcuts="1">${h('a_pic_ok')}<kbd>1</kbd></button><button class="btn line" data-do="faceno" aria-keyshortcuts="2">${h('a_pic_no')}<kbd>2</kbd></button></div>
        <div data-mode="sure" role="group" aria-labelledby="sure"><p id="sure">${h('a_sure')}</p><button class="btn" data-do="close">${h('a_sure_yes')}</button><button class="btn line" data-do="look">${h('back')}</button></div>
        <div data-mode="gone"><p>${h('a_gone')}</p><button class="btn" data-do="next">${h('next')}</button></div>
        <p class="err" id="wrong" role="alert"></p>
      </div>
      <label id="keys"><input type="checkbox" ${keysOn() ? 'checked' : ''}>${h('a_keys')}</label>
      <svg class="mark" aria-hidden="true"><use href="/look/orkali.svg#mark"/></svg>
    </section><section id="passed" hidden></section>`; passed.open($('#passed'));
  $('#keys input').onchange = e => { localStorage.deskKeys = e.target.checked ? 'on' : 'off'; root.classList.toggle('nokeys', !e.target.checked); };
  root.classList.toggle('nokeys', !keysOn()); here = null;
}

/* ---------- the person being checked ---------- */
function mode(name) {
  const box = $('#acts'), inside = box.contains(document.activeElement); $('#stage').dataset.mode = name; at = performance.now();
  for (const el of box.querySelectorAll('[data-mode]')) el.hidden = el.dataset.mode !== name;
  if (inside && document.activeElement.closest('[hidden]')) (box.querySelector({ look: '[data-do=approve]', face: '[data-do=faceyes]', sure: '[data-do=look]', gone: '[data-do=next]' }[name]) ?? $('#wait')).focus();
}
function show(p, own) { // puts one person on the stage, or nobody. own: the reviewer asked for it. Otherwise the page stays where they read
  if (p || own) { $('#stage').style.minHeight = p ? '' : $('#stage').offsetHeight + 'px'; left = performance.now(); } // the list below does not slide under a finger that taps twice
  here = p ? key(p) : null; $('#wrong').textContent = ''; const img = $('#photo'), say = $('#say');
  if (p) { img.onload = () => img.style.setProperty('--shape', img.naturalWidth / img.naturalHeight); img.hidden = !p.image; img.src = p.image ?? ''; img.alt = says(p); picture(p); $('#asked').hidden = !p.gesture; $('#gesture').textContent = asked(p); $('#gesture').classList.toggle('many', asked(p).length > 34); amazon(p.said); answer(p); $('#age').textContent = p.age; $('#told').textContent = p.told.map(r => t('r_' + r)).join(', '); say.textContent = `${says(p)}. ${p.gesture ? `${t('a_asked')} ${asked(p)}` : t('a_nophoto')}`; } else { img.removeAttribute('src'); picture(null); say.textContent = ''; }
  mode(p ? (p.kind === 'face' ? 'face' : 'look') : 'empty'); if (p && own && $('figure').getBoundingClientRect().top < 100) scrollTo(0, 0);
}
const asked = p => (p.gesture ?? '').split(',').filter(Boolean).map(g => t('g_' + g)).join(' · '); // one gesture, or the three moves
function amazon(said) { // why Amazon did not decide by itself
  $('#ai').hidden = !said; if (said) $('#ai ul').innerHTML = [...(said.age ? [t('ai_age', { a: said.age[0], b: said.age[1] })] : []), ...said.why.map(w => t('ai_' + w))].map(x => `<li>${esc(x)}</li>`).join('');
}
let noSex = false; const drop = on => { noSex = on; $('[data-do=nosex]').setAttribute('aria-pressed', on); };
const answer = p => { $('#sex').hidden = p.kind === 'face' || !['f', 'm'].includes(p.gender); $('#sex p').textContent = p.gender ? `${t('a_sex')}: ${t('sex_' + p.gender)}` : ''; drop(false); };
function picture(p) { // the profile picture stands next to the selfie, so that both faces can be compared
  const face = $('#face'); face.hidden = !p?.face; p?.face ? face.src = p.face : face.removeAttribute('src'); face.alt = p?.face ? t('a_pic') : ''; face.dataset.at = p?.faceAt ?? 0;
  $('figure').classList.toggle('two', !!(p?.face && p.image)); $('figure').classList.toggle('strip', !!p?.gesture?.includes(',')); $('#pic').hidden = !p?.face; $('#pic button').hidden = p?.kind === 'face'; $('#pic p').textContent = t(p?.image ? 'a_pic_q' : 'a_nophoto'); refuse(false);
}
const refuse = on => { noFace = on; $('#face').classList.toggle('no', on); $('[data-do=nopic]').setAttribute('aria-pressed', on); };
function stage(own) {
  const n = d.pending.length, p = now(); $('#wait').textContent = n || d.waiting ? t('a_wait', { n: Math.max(n, d.waiting) }) : t('a_none'); // more may wait than can be shown: the line has twelve places, and a picture that cannot be loaded just now comes later
  if (d.amazon !== null) $('#wait').textContent += ' · ' + t('a_ai_today', { n: d.amazon });
  if (here && !p) { if ($('#stage').dataset.mode !== 'gone') { mode('gone'); $('#photo').removeAttribute('src'); $('#photo').alt = ''; picture(null); } } else if (!here) show(d.pending[0], own);
  const q = now(); if (q) { $('#name bdi').textContent = q.name ?? t('a_noname'); $('#since').textContent = ago(q.at); if (String(q.faceAt) !== $('#face').dataset.at) { picture(q); at = performance.now(); } } // the name may arrive after the photo
  const line = $('#line'), keys = d.pending.map(key); // people join at the end, so nobody in the line moves
  for (const b of [...line.children]) if (!keys.includes(b.dataset.see)) b.remove();
  for (const p of d.pending) {
    let b = [...line.children].find(b => b.dataset.see === key(p));
    if (!b) { b = document.createElement('button'); b.dataset.see = key(p); b.innerHTML = `<img alt="" src="${esc(p.image ?? p.face ?? '')}"><b><bdi></bdi></b><span>${p.age}</span>`; line.append(b); }
    b.querySelector('bdi').textContent = p.name ?? t('a_noname'); b.setAttribute('aria-current', key(p) === here);
  }
}
async function decide(action) {
  const p = now(); if (busy || !p || performance.now() - at < CALM) return;
  if (action === 'underage') return mode('sure');
  busy = true; $('#acts').ariaBusy = true; let wrong = '';
  const face = p.faceAt && p.face ? { faceAt: p.faceAt, face: p.kind === 'face' ? action === 'faceyes' : !noFace } : {}; // the picture that was on the screen, and no other
  try { await api('decide', { id: p.id, at: p.kind === 'face' ? undefined : p.at, action: { close: 'underage', faceyes: 'face', faceno: 'face' }[action] ?? action, ...(['approve', 'faceyes', 'faceno'].includes(action) && face), ...(action === 'approve' && noSex && { sex: false }) }); d.pending = d.pending.filter(x => x !== p); d.waiting--; if (root.isConnected) { here = null; stage(true); } } catch (e) { wrong = e.message; }
  busy = false; if (!root.isConnected || !$('#acts')) return; $('#acts').ariaBusy = false; $('#wrong').textContent = wrong; load();
}

/* ---------- presses and keys ---------- */
function pressed(e) {
  const b = e.target.closest('button'); if (!b || !d) return; const { see } = b.dataset, what = b.dataset.do;
  if (see) { const p = d.pending.find(p => key(p) === see); if (p) { show(p, true); stage(); } }
  else if (what === 'look') { mode('look'); $('[data-do=underage]').focus(); }
  else if (what === 'nopic') refuse(!noFace);
  else if (what === 'nosex') drop(!noSex);
  else if (what === 'next') { here = null; stage(true); }
  else if (what) decide(what);
}
addEventListener('keydown', e => {
  const state = $('#stage')?.dataset.mode; if (e.key === 'Escape' && state === 'sure') return $('[data-do=look]').click();
  const action = (state === 'face' ? { 1: 'faceyes', 2: 'faceno' } : { 1: 'approve', 2: 'retry', 3: 'underage' })[/^(?:Digit|Numpad)([123])$/.exec(e.code)?.[1]]; // the same three keys on French, Arabic and English keyboards
  if (!action || !['look', 'face'].includes(state) || $('#passed').contains(e.target) || !keysOn() || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  const r = $('figure').getBoundingClientRect(); if (r.bottom < 120 || r.top > innerHeight - 120) return $('#stage').scrollIntoView(); // never decide about someone who is not on the screen
  $('#acts').contains(document.activeElement) || $('#wait').focus({ preventScroll: true }); decide(action); if ($('#stage').dataset.mode === 'sure') $('[data-do=look]').focus();
});

async function load() {
  clearTimeout(timer); const mine = ++turn; let news;
  try { news = await api('queue?have=' + [...kept.keys()].join(',')); } catch { if (mine === turn) timer = setTimeout(load, 5000); return; }
  for (const p of news.pending) { if ('image' in p) kept.set(full(p), { image: p.image, face: p.face }); Object.assign(p, kept.get(full(p))); } for (const k of kept.keys()) if (!news.pending.some(p => full(p) === k)) kept.delete(k);
  if (mine !== turn) return; // something was decided meanwhile, and a newer look is on its way
  timer = setTimeout(load, 3000); if (busy) return; d = news;
  const top = () => $('#passed').getBoundingClientRect().top, was = top(); stage(); if (!here && was >= innerHeight && performance.now() - left > 2500) { $('#stage').style.minHeight = ''; calm(); } // the empty place goes once nobody taps any more and the list is out of sight
  if ((was < innerHeight / 2 && scrollY > 0) || $('#passed .sure')) scrollBy({ top: top() - was, behavior: 'instant' }); passed.tick(d); // whoever reads the list below stays at the same card
}
export function open(el) { root = el; d = null; frame(); mode('empty'); el.onclick = pressed; el.onkeydown = e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }; load(); } // a key held down is one press
export const { done, failed } = passed;
export const close = () => { clearTimeout(timer); turn++; passed.close(); $('#say').textContent = ''; };
