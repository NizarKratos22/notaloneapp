// The app: sign in, 18+ check, a few questions, then meet people. One function per screen.
import { esc, t, h, use, lang, LOCALE, menu, wireMenu, problem, dinars, date } from '/i18n.js';
import { api, say, connect, hangUpLine, token, remember, onSignedOut } from '/net.js';
import { camera, startCamera, stopCamera, photo, isPretend, onCameraLost } from '/camera.js';
import { startCall } from '/call.js';
import * as stage from '/stage.js';

const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)];
const { E, TONE } = stage, body = document.body, view = $('#view'), nav = $('#nav'), sheet = $('#sheet'), self = $('#self'), remote = $('#remote'), them = $('#them'), mine = $('#mine');
let cfg, me = null, call = null, poll = 0, redraw = null; // redraw repeats the current screen after a language change
const filter = { gender: '', lang: '', interest: '' }, saved = localStorage;
const label = x => (cfg.interests.includes(x) ? h('i_' + x) : x === 'Derja' ? h('land_derja') : esc(x));
const many = (key, n, more) => t(new Intl.PluralRules(LOCALE[lang]).select(n) === 'few' ? key + '_few' : key, { n, ...more }); // Arabic counts 3 to 10 in its own way
const fit = name => (name.length > 18 ? 2 : name.length > 12 ? 1 : 0); // long names are written smaller
const withName = (key, name) => h(key, { name: '§' }).replace('§', () => `<bdi class="cut" data-fit="${fit(name)}">${esc(name)}</bdi>`);

/* ---------- small helpers ---------- */
const seat = '<div class="seat"></div>', mark = '<svg class="mark" aria-hidden="true"><use href="/look/orkali.svg#mark"/></svg>';
const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  skip: line('<path d="M5.5 5a10 10 0 0 1 0 14"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/><path d="M18.5 1a17 17 0 0 1 0 22"/>'),
  end: line('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  mute: line('<rect class="dot" x="8.4" y="2" width="7.2" height="12" rx="3.6"/><path d="M4.8 11.4a7.2 7.2 0 0 0 14.4 0M12 18.6V22"/><path class="no" d="M4 3l16 18"/>'),
  cam: line('<rect class="dot" x="1.5" y="5.5" width="14" height="13" rx="4"/><path class="dot" d="M17 10.6l4.2-3a.9.9 0 0 1 1.4.7v7.4a.9.9 0 0 1-1.4.7l-4.2-3z"/><path class="no" d="M4 3l16 18"/>'),
  sound: line('<path class="dot" d="M2.5 9.2h4L12 4.6v14.8l-5.5-4.6h-4z"/><path class="yes" d="M15.6 8.8a4.7 4.7 0 0 1 0 6.4"/><path class="yes" d="M18.8 5.8a9 9 0 0 1 0 12.4"/><path class="no" d="M16 9.3l5.4 5.4M21.4 9.3L16 14.7"/>'),
  block: line('<circle cx="12" cy="12" r="8.6"/><path d="M6.2 6.2l11.6 11.6"/>'),
  report: line('<path d="M12 4v9.5"/><circle class="dot" cx="12" cy="19.4" r="2"/>'),
  google: line('<path fill="#4285f4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34a853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#fbbc05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#ea4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.2A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"/>'),
  facebook: line('<path fill="#0866ff" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.3l-.5 3.5h-2.8v8.4A12 12 0 0 0 24 12z"/>'),
  apple: line('<path fill="currentColor" d="M12.15 6.9c-.95 0-2.41-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.1 1.01 1.45 2.2 3.08 3.79 3.03 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.67-2.95 1.16-1.69 1.64-3.32 1.66-3.41-.04-.02-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.15-3.68 1.1-4.61 1.1zM15.53 3.83c.84-1.01 1.4-2.43 1.24-3.83-1.2.05-2.66.8-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.72-.68 3.56-1.7"/>'),
  mail: line('<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" d="M2 5.5h20v13H2zM3 7l9 6.5L21 7"/>'),
};
const oops = '<p class="err" role="alert" hidden></p>'; // where a problem is told, next to what caused it
/* Draws a screen: sky is what stands on the coloured water, deck is what the white wheel carries. */
function show(name, sky, deck, again = null, tag = 'div') {
  clearTimeout(poll); redraw = again; const back = body.dataset.screen === name; if (!back) opened = { at: performance.now(), ...tap };
  if (camera() && self.srcObject !== camera()) self.srcObject = camera();
  stage.show(name, `<${tag} ${tag === 'form' ? 'novalidate' : ''} class="page${back ? ' back' : ''}"><div class="sky">${sky}</div><div class="deck panel">${deck}${(sky + deck).includes(oops) ? '' : oops}</div></${tag}>`);
  drawNav(); const h1 = $('h1', view) ?? view; h1.tabIndex = -1; h1.focus({ preventScroll: true });
}
const fail = (e, root = view) => { const p = $$('.err', root).at(-1); if (p) { p.textContent = e.message; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); } };
const clear = root => $$('.err', root).forEach(p => { p.hidden = true; });
for (const root of [view, sheet]) root.addEventListener('input', () => clear(root)); // any answer takes the message away
view.addEventListener('scroll', () => body.classList.toggle('scrolled', view.scrollTop > 8), { passive: true }); // the bar on top makes room for what is read
// Runs work behind a button: no double presses, and problems are shown in words.
const busy = async (b, work, root = view) => { b.disabled = true; clear(root); try { await work(); } catch (e) { fail(e, root); } finally { b.disabled = false; } };
const press = (sel, work, root = view) => { const b = $(sel, root); if (b) b.onclick = () => busy(b, () => work(b), root); };
const onForm = (work, root = view) => { $('form', root).onsubmit = e => { e.preventDefault(); busy(e.submitter ?? $('.btn', root), () => work(new FormData(e.target)), root); }; };
const note = $('#toast');
function toast(text) { raise(text); clearTimeout(toast.t); toast.t = setTimeout(() => { note.hidden = true; }, 2000 + 50 * text.length); }
// The message stands above everything: inside the sheet if one is open, and there beside its round X, or under it if it is long.
function raise(text = note.textContent) {
  (sheet.open ? sheet : body).append(note); note.hidden = false; note.showPopover?.(); note.textContent = text;
  const x = sheet.open && $('#close').getBoundingClientRect(), tall = x && x.top < 90, beside = tall && note.offsetWidth < innerWidth / 2 - 44;
  note.classList.toggle('beside', beside); tall ? note.style.setProperty('--at', (beside ? x.top : x.bottom + 8) + 'px') : note.style.removeProperty('--at');
}
let tap, opened; // the last tap, and the one that opened the sheet
function open(name, html) {
  sheet.dataset.sheet = name; sheet.innerHTML = `<div class="in">${html}${html.includes(oops) ? '' : oops}</div><button class="x" id="close" aria-label="${h('close')}"></button>`; opened = { at: performance.now(), ...tap };
  const title = $('h2', sheet); title.id = 'about'; title.tabIndex = -1; $('#close').onclick = () => sheet.close(); if (!sheet.open) sheet.showModal(); title.focus({ preventScroll: true }); if (!note.hidden) raise();
}
document.addEventListener('click', e => { // the second half of a double tap must not press what has just appeared under the finger
  if (performance.now() - opened?.at < 300 && Math.hypot(e.clientX - opened.x, e.clientY - opened.y) < 24) { e.preventDefault(); e.stopPropagation(); } tap = { x: e.clientX, y: e.clientY };
}, true);
sheet.onclose = () => { if (me && sheet.dataset.sheet === 'account') stage.setYou(me); if (!note.hidden) raise(); }; // also undoes a choice that could not be saved
sheet.onclick = e => { if (e.target === sheet) sheet.close(); };

function drawNav() {
  const inside = me?.status === 'verified' && me.done;
  nav.innerHTML = call ? '' : (inside ? '' : menu()) + soundButton() + (inside ? `<button class="gems" id="shop" aria-label="${me.vip ? h('vip_h') + ', ' : ''}${h('gems_n', { n: me.gems })}">${me.vip ? `<b>VIP</b>` : ''}<i class="gem"></i><span>${me.gems}</span></button>` : '') + (me ? `<button class="acct" id="acct" aria-label="${h('account')}"></button>` : '');
  wireMenu(nav, renamed); wireSound(nav);
  if ($('#shop')) $('#shop').onclick = () => shopSheet();
  if ($('#acct')) { $('#acct').append(E.glyph(asCall(me))); $('#acct').onclick = accountSheet; }
}
function renamed() { document.title = t('title'); $('#home').href = '/' + lang;
  const typed = $$('input[id], select[id]', view).map(i => [i.id, i.value, i.checked]); (redraw ?? route)(); // what was typed or ticked stays
  for (const [id, value, checked] of typed) { const i = $('#' + id, view); if (i) { Object.assign(i, { value, checked }); i.dispatchEvent(new Event('input', { bubbles: true })); } }
}
const asCall = u => ({ name: u.name ?? '', langs: u.langs, likes: u.interests });
const soundButton = () => `<button class="sound" id="sound" aria-pressed="${stage.sound.on}" aria-label="${h('app_sound')}">${ICON.sound}</button>`;
const wireSound = root => { const b = $('#sound', root); if (b) b.onclick = () => { stage.sound.toggle(); b.setAttribute('aria-pressed', stage.sound.on); }; };
function route() {
  stage.setYou(me);
  if (me?.status !== 'verified') { endCall(); hangUpLine(); }
  if (!['needs_selfie', 'verified'].includes(me?.status)) { stopCamera(); off.audio = off.video = false; mine.classList.remove('dark'); }
  if (me?.status === 'verified' || me?.status === 'pending') return questions();
  ({ new: birth, needs_selfie: selfie, underage: closed, suspended: closed }[me?.status] ?? door)();
}

/* ---------- sign in ---------- */
// The browsers inside these apps block the camera, and Google refuses to sign people in there.
const inApp = /FBAN|FBAV|Instagram|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//.test(navigator.userAgent);
function door(problemKey) {
  const enter = r => { token.set(r.token); me = r.me; route(); };
  show('door', inApp ? `<div class="notice"><h2>${h('inapp_h')}</h2><p>${h('inapp_p')}</p><button class="btn small" id="copy">${h('copy')}</button></div>` : `<div class="seat" data-empty data-pair>${mark}</div>`,
    `<h1>${h('in_h')}</h1><div class="ways">${cfg.signin.map(p => `<${p.real ? `a href="/auth/${p.name}?lang=${lang}"` : 'button type="button"'} class="btn way ${p.name}" data-way="${p.name}">${ICON[p.name] ?? ''}${h('with_' + p.name)}</${p.real ? 'a' : 'button'}>`).join('')}
    ${cfg.mail ? `<button class="btn way" id="by-mail">${ICON.mail}${h('with_email')}</button>` : ''}</div>
    <p class="fine">${h('in_terms', { rules: '§1', privacy: '§2' }).replace('§1', `<a href="/${lang}/rules" target="_blank">${h('rules')}</a>`).replace('§2', `<a href="/${lang}/privacy" target="_blank">${h('privacy')}</a>`)}</p>`, () => door());
  if (problemKey) fail(problem(problemKey));
  press('#copy', async b => { await navigator.clipboard.writeText(`${location.origin}/${lang}`); b.textContent = t('copied'); });
  $$('button[data-way]').forEach(b => b.onclick = () => { // demo mode: this company is not connected yet
    open('test', `<h2>${esc(b.textContent)}</h2><p>${h('in_demo', { name: b.dataset.way[0].toUpperCase() + b.dataset.way.slice(1) })}</p><button class="btn" id="go">${h('continue')}</button>`);
    press('#go', async () => { const r = await api('demo', {}); sheet.close(); enter(r); }, sheet);
  });
  press('#by-mail', () => mail());
  function mail() {
    show('mail', `<h1>${h('with_email')}</h1><label class="field" for="email">${h('email')}<input class="big text" id="email" name="email" type="email" autocomplete="email" dir="ltr" required></label>${oops}`, `<button class="btn">${h('send_code')}</button><button class="link" type="button" id="back">${h('back')}</button>`, mail, 'form');
    $('#email').focus(); press('#back', () => door());
    onForm(async f => { if (!$('#email').checkValidity()) throw problem('email'); const address = f.get('email'), r = await api('code', { email: address, lang }); code(address, r.id, r.demoCode); });
  }
  function code(address, id, demo) {
    show('code', `<h1>${h('code_h')}</h1><p>${h('code_for')} <bdi>${esc(address)}</bdi></p><div class="six"><div aria-hidden="true">${'<i></i>'.repeat(6)}</div><input id="code" name="code" aria-label="${h('code')}" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>${oops}${demo ? `<p class="demo">${h('demo_code')} <b>${esc(demo)}</b></p>` : ''}`,
      `<button class="btn">${h('continue')}</button><button class="link" type="button" id="back">${h('other_email')}</button>`, () => code(address, id, demo), 'form');
    const typed = $('#code'), draw = typed.oninput = () => $$('.six i').forEach((i, n) => { i.textContent = typed.value[n] ?? ''; i.classList.toggle('on', !!typed.value[n]); });
    const wrong = e => { if (e.code) { typed.value = ''; draw(); } typed.focus({ preventScroll: true }); if (!E.still()) $('.six').animate({ translate: ['0', '-9px', '8px', '-5px', '0'] }, 340); throw e; }; // the circles shake their head, and are empty for the next try
    typed.focus(); press('#back', mail);
    onForm(async f => { const code = f.get('code').trim(); enter(code.length < 6 ? wrong(problem('code')) : await api('login', { email: address, code, id }).catch(wrong)); });
  }
}

/* ---------- the 18+ check, always first ---------- */
function birth() {
  const months = [...Array(12)].map((_, i) => new Date(Date.UTC(2000, i, 1)).toLocaleDateString(LOCALE[lang], { month: 'long', timeZone: 'UTC' }));
  show('birth', `<h1>${h('birth_h')}</h1><div class="date">
    <label for="day">${h('day')}<input class="big" id="day" name="d" inputmode="numeric" autocomplete="bday-day" pattern="[0-9]{1,2}" maxlength="2" required></label>
    <label for="month">${h('month')}<select class="big" id="month" name="m" autocomplete="bday-month" required><option value=""></option>${months.map((m, i) => `<option value="${i + 1}">${esc(m)}</option>`).join('')}</select></label>
    <label for="year">${h('year')}<input class="big" id="year" name="y" inputmode="numeric" autocomplete="bday-year" pattern="[0-9]{4}" maxlength="4" required></label></div>${oops}`,
    `<p class="fine">${h('dob_p')}</p><button class="btn">${h('continue')}</button>`, birth, 'form');
  onForm(async f => {
    const dob = `${f.get('y')}-${f.get('m').padStart(2, '0')}-${f.get('d').padStart(2, '0')}`, day = new Date(dob + 'T00:00:00Z');
    if (Number.isNaN(+day) || day.toISOString().slice(0, 10) !== dob || day > Date.now() || +f.get('y') < 1910) throw problem('dob');
    open('sure', `<h2>${h('birth_sure', { date: date(day, { dateStyle: 'long', timeZone: 'UTC' }).replaceAll(' ', '\u00a0') })}</h2><p>${h('birth_once')}</p><button class="btn" id="yes">${h('yes')}</button><button class="btn line" id="no">${h('change')}</button>`);
    $('#no').onclick = () => sheet.close(); press('#yes', async () => { me = await api('birth', { dob }); sheet.close(); route(); }, sheet);
  });
}
function selfie() {
  show('selfie', `<h1>${h('selfie_h')}</h1>${me.note ? `<p class="note">${h('n_' + me.note)}</p>` : ''}<p>${h('selfie_p')}</p>`,
    `<label class="tick"><input type="checkbox" id="ok-photo"><span>${h('agree_photo')}</span></label><label class="tick"><input type="checkbox" id="ok-rules"><span>${h('agree_rules')}</span></label>${oops}
    <button class="btn" id="go">${h('cam_on')}</button>${cfg.demo ? `<button class="link" id="fake">${h('test_pic')}</button>` : ''}`, selfie);
  const start = async test => {
    const agree = { photo: $('#ok-photo').checked, rules: $('#ok-rules').checked, lang }; if (!agree.photo || !agree.rules) throw problem('agree');
    await startCamera({ test, name: 'Orkali' }); pose((await api('challenge', agree)).gesture);
  };
  press('#go', () => start(false)); press('#fake', () => start(true));
}
function pose(gesture) {
  show('pose', `<h1>${h('g_' + gesture)}</h1><div class="lens"></div>`, `<button class="btn" id="snap">${h('snap')}</button>`, () => pose(gesture));
  press('#snap', async () => { const image = photo(self); self.pause(); try { me = await api('selfie', { image }); } catch (e) { self.play(); throw e; } stopCamera(); route(); }); // the picture stands still: that is the one being sent
}
function closed() { // the number helps the team to find the account, also when it has no email
  const number = `<p class="fine">${h('acct_ref')} <bdi>${esc(me.ref)}</bdi></p>`;
  me.status === 'underage' ? show('closed', `${seat}<h1>${h('under_h')}</h1>`, `<p>${h('under_p')}</p>${number}`, closed) : show('closed', `${seat}<h1>${h('pause_h')}</h1><p>${h('n_' + (me.note ?? 'many'))}</p>`, `<p>${h('pause_p')}</p>${number}`, closed);
}

/* ---------- a few questions while the photo is checked, one at a time ---------- */
let likesAsked = false;
function questions() {
  const next = !me.name ? askName : !me.gender ? askSex : !me.langs.length ? askLangs : !me.interests.length && !likesAsked && !me.vip && me.status === 'pending' ? askLikes : me.status === 'pending' ? waiting : lobby;
  stage.setYou(me); next(); watch();
}
const over = () => (me.status === 'pending' ? `<p class="over">${h('mean')}</p>` : '');
const save = async v => { me = await api('profile', v); route(); };
function askName(typed = '') {
  show('name', `${over()}${seat}<h1>${h('name_h')}</h1><label class="field" for="name"><span class="sr">${h('name')}</span><input class="big" id="name" name="name" data-fit="${fit(typed)}" value="${esc(typed)}" minlength="2" maxlength="24" autocomplete="nickname" required></label>${oops}`, `<p>${h('name_p')}</p><button class="btn">${h('continue')}</button>`, () => askName($('#name').value), 'form');
  $('#name').oninput = e => { e.target.dataset.fit = fit(e.target.value); stage.setYou({ ...me, name: e.target.value.trim() }); }; // the heart of your sign turns with every letter
  onForm(f => save({ name: f.get('name') }));
}
function askSex() {
  show('sex', `${over()}${seat}<h1>${h('sex_h')}</h1>`, `<div class="sexes">${cfg.genders.map(g => `<button data-g="${g}">${h('sex_' + g)}</button>`).join('')}</div><p class="fine">${h('sex_p')}</p>`, askSex);
  $$('[data-g]').forEach(b => b.onclick = () => busy(b, () => save({ gender: b.dataset.g })));
}
// Large words, each with its own ring. The order counts: the first language gives Orkali its colour.
const SPOKEN = { 'Français': 'fr', 'English': 'en', 'العربية': 'ar', 'Italiano': 'it', 'Deutsch': 'de' };
const words = (name, list, chosen) => `<div class="words">${list.map(x => `<label><input type="checkbox" name="${name}" value="${esc(x)}" ${chosen.includes(x) ? 'checked' : ''}><i class="drop" data-word="${esc(x)}" ${TONE[x] ? `data-tone="${TONE[x]}"` : ''}></i><span ${SPOKEN[x] ? `lang="${SPOKEN[x]}"` : ''}>${label(x)}</span></label>`).join('')}</div>`;
function wireWords(root, name, chosen, changed, last) { // last: what to do instead of taking the last one away
  $$('.drop', root).forEach(d => d.childElementCount || d.append(E.swatch(d.dataset.word)));
  const all = $$(`[name=${name}]`, root), first = () => all.forEach(i => i.parentElement.classList.toggle('first', name === 'langs' && i.value === chosen[0])); first();
  all.forEach(i => {
    let from; i.parentElement.onpointerdown = e => { from = { x: e.clientX, y: e.clientY }; };
    i.onchange = () => {
      if (last && !i.checked && chosen.length === 1) { i.checked = true; return last(); }
      const r = i.parentElement.getBoundingClientRect(), n = chosen.indexOf(i.value); i.checked ? chosen.push(i.value) : chosen.splice(n, 1); first(); changed({ word: i.checked && i.value, from: from ?? { x: r.left + 24, y: r.top + 27 } }); from = null;
    };
  });
}
function askLangs(langs = []) {
  show('langs', `${over()}<h1>${h('speak')}</h1>${seat}`, `${words('langs', cfg.langs, langs)}${oops}<p class="fine">${h('app_first')}</p><button class="btn">${h('continue')}</button>`, () => askLangs(langs), 'form');
  wireWords(view, 'langs', langs, how => stage.setYou({ ...me, langs }, how)); onForm(() => save({ langs }));
}
function askLikes(interests = []) {
  show('likes', `${over()}<h1>${h('like')}</h1>${seat}`, `${words('interests', cfg.interests, interests)}${oops}<button class="btn">${h('continue')}</button>`, () => askLikes(interests), 'form');
  wireWords(view, 'interests', interests, how => stage.setYou({ ...me, interests }, how)); onForm(() => { likesAsked = true; return save({ interests }); });
}
function waiting() {
  show('pending', `${seat}<h1>${h('pend_h')}</h1><p>${h('pend_p')}</p>`, cfg.demo ? `<p class="demo">${h('pend_demo')}</p>` : me.gift ? `<p><b>${h('in_gems', { welcome: cfg.welcome })}</b></p>` : '', questions);
}
// Looks for the decision without wiping what someone is typing.
function watch() {
  clearTimeout(poll); if (me?.status !== 'pending') return;
  poll = setTimeout(async () => {
    const m = await api('me').catch(() => null);
    if (m && m.status !== 'pending') { me = m; if (m.status !== 'verified' || body.dataset.screen === 'pending') return route(); }
    watch();
  }, 2500);
}

/* ---------- lobby ---------- */
const price = () => (me.vip ? 0 : ['gender', 'lang', 'interest'].reduce((n, k) => n + (filter[k] ? cfg.cost[k] : 0), 0));
let greeted = saved.greeted === '1', told = 0; // told: the price that stands on the lobby
function lobby(title, text) {
  endCall(); say({ t: 'stop' }); // the lobby always means: not looking
  const first = !greeted && me.gems === cfg.welcome; greeted = true; saved.greeted = '1';
  title ??= t(first ? 'in_now' : 'ready_h', { name: me.name }); text ??= first && cfg.welcome ? t('in_gems', { welcome: cfg.welcome }) : '';
  const soon = me.vip && me.vip - Date.now() < 3 * 864e5 ? t('app_vip_soon', { date: date(me.vip, { day: 'numeric', month: 'long' }) }) : '';
  show('lobby', `<h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}${seat}${soon ? `<p>${esc(soon)}</p>` : ''}`,
    `<fieldset class="who"><legend class="sr">${h('who')}</legend>${[['f', 'who_f'], ['', 'any_who'], ['m', 'who_m']].map(([v, k]) => `<label><input type="radio" name="gender" value="${v}" ${filter.gender === v ? 'checked' : ''}><span>${h(k)}</span></label>`).join('')}</fieldset><p class="fine">${h('who_note')}</p>
    <div class="dial" id="lang"><div class="wheel"></div></div><div class="dial" id="interest"><div class="wheel"></div></div>
    <button class="btn start" id="start">${h('hero_cta')}</button><p class="cost" id="cost" aria-live="polite"></p>
    <div class="links">${cfg.demo && !camera() ? `<button class="link" id="fake">${h('test_pic')}</button>` : ''}<button class="link" id="recent">${h('recent')}</button></div>`, () => lobby());
  const tell = () => { const n = told = price(), any = filter.gender || filter.lang || filter.interest; $('#cost').textContent = [any ? (me.vip ? t('cost_vip') : many('cost_n', n)) : t('cost_free'), me.left === null ? '' : t('left', { n: me.left })].filter(Boolean).join('\n'); };
  $$('[name=gender]').forEach(r => r.onchange = () => { filter.gender = r.value; tell(); });
  const turn = (k, list, any, name) => stage.dial('#' + k, [{ id: '', text: t(any) }, ...list.map(id => ({ id, text: TONE[id] ? id === 'Derja' ? t('land_derja') : id : t('i_' + id), lang: SPOKEN[id] }))], filter[k], t(name), v => { filter[k] = v; tell(); });
  turn('lang', cfg.langs, 'any_lang', 'language'); turn('interest', cfg.interests, 'any_int', 'interest');
  tell();
  const go = async test => { if (price() > me.gems) return shopSheet(price()); await startCamera({ test, name: me.name }); find(); };
  press('#start', () => go(isPretend())); press('#fake', () => go(true)); press('#recent', recentSheet);
}
const online = () => connect({ heard, dropped: () => { if (me?.status === 'verified') lobby(t('off_h'), t('off_p')); } });
const ALONE = 12000; // a little longer than the server holds out for a common language
let search = 0, asked = false; // the search that counts is the last one; asked: the server has not answered it yet
async function find() {
  if (me.vip && me.vip <= Date.now()) { me = await api('me').catch(() => me); if (!me.vip && price()) return lobby(); } // VIP ended meanwhile: the price is shown first
  if (!camera()) return lobby(undefined, t('e_cam'));
  if (history.state?.orka !== 1) history.pushState({ orka: 1 }, ''); // the phone's back button must find something to close
  endCall(); const turn = ++search, choosy = (filter.gender || filter.lang || filter.interest) && me.left !== 0; // a choice nobody fits would wait for ever: after a while there is a way out
  show('search', `<h1>${h('look_h')}</h1>${seat}<p id="none" role="status">${h('look_p')}</p>`, `${choosy ? `<button class="btn" id="all" hidden>${h('look_all')}</button>` : ''}<button class="btn line" id="stop">${h('look_stop')}</button>`, find);
  press('#stop', stop); press('#all', () => { for (const k in filter) filter[k] = ''; told = price(); return find(); });
  const none = $('#none'), all = $('#all');
  try { await online(); } catch { return; } // a lost line already leads to the lobby
  if (turn !== search || body.dataset.screen !== 'search') return;
  asked = true; say({ t: 'next', gender: filter.gender, lang: filter.lang, interest: filter.interest, max: told });
  if (choosy) setTimeout(() => { if (all.isConnected) { none.textContent = t('look_none'); all.hidden = false; } }, ALONE);
}
function stop() { say({ t: 'stop' }); lobby(); }

/* ---------- calls ---------- */
function endCall(cut) {
  if (call) { call.close(); call = null; stage.sound.quiet(false); stage.leave(cut); obey(); } // between calls you see what the next person would see
  remote.srcObject = null; body.classList.remove('live');
}
const off = { audio: false, video: false }; // what someone switched off stays off, also in the next call and with a new camera
function obey() { camera()?.getTracks().forEach(t => { t.enabled = !off[t.kind]; }); mine.classList.toggle('dark', off.video); }
async function heard(m) {
  if (m.me) { me = m.me; if (!call) drawNav(); }
  if (m.t === 'waiting') asked = false;
  if (m.t === 'matched' && asked) return; // it belongs to the search before this one, which the server has ended by now
  if (m.t === 'matched') return ['search', 'call'].includes(body.dataset.screen) ? begin(m) : say({ t: 'stop' }); // it crossed a Stop on the way
  if (m.t === 'signal') { if (call?.room === m.room) { if (m.data?.cam !== undefined) theirCamera(m.data.cam); else call.signal(m.data); } return; }
  if (m.t === 'left') return call && after(t(m.failed ? 'fail_h' : 'gone_h'), m.back ? many('gems_back', m.back) : t(m.failed ? 'fail_p' : 'gone_p'), last);
  if (m.t === 'ended') { endCall(true); return after(m.why === 'reported' ? t('rep_h') : t('block_h'), t('never'), m.why === 'blocked' ? last : undefined); }
  if (m.t === 'noted') return toast(t(m.why === 'reported' ? 'noted_rep' : 'noted_block'));
  if (m.t === 'limit') { lobby(t('lim_h'), t('lim_p')); return shopSheet(); }
  if (m.t === 'gems') { lobby(); return shopSheet(m.need); }
  if (m.t === 'config' || m.t === 'price') { cfg = await api('config').catch(() => cfg); if (m.t === 'price') lobby(t('e_price')); else if (body.dataset.screen === 'lobby' && !sheet.open) lobby(); return; } // the team changed a price: what is on the screen has to be true
  if (m.t === 'profile') { me = await api('me').catch(() => me); return questions(); }
  if (m.t === 'kicked') {
    endCall(); sheet.close(); if (m.reason === 'other_tab') return stopCamera(), lobby(t('tab_h'), t('tab_p'));
    me = await api('me').catch(() => null); route();
  }
}
let last = null; // the person just met, so they can still be reported from the next screen
function after(title, text, person) {
  endCall();
  show('after', `${seat}<h1>${esc(title)}</h1><p>${esc(text)}</p>`, `<button class="btn" id="next">${h('next')}</button><button class="btn line" id="stop">${h('stop_now')}</button>
    ${person ? `<button class="link" id="report">${h('report_them', { name: person.name })}</button>` : ''}`, () => after(title, text, person));
  press('#next', find); press('#stop', () => lobby()); press('#report', () => reportSheet(person.room));
}
const veiled = () => saved.veil !== 'off';
function begin(m) {
  endCall(); if (sheet.open) sheet.close(); last = { room: m.room, name: m.name };
  const both = [...m.shared.langs, ...m.shared.interests].map(label).join(E.rtl() ? '، ' : ', '), room = m.room, cam = camera();
  if (!cam) return stop();
  call = startCall({
    room, caller: m.caller, ice: m.ice, relay: m.relay, stream: cam,
    onVideo: s => { remote.srcObject = s; },
    onLive: () => { const s = $('#state'); if (s) s.textContent = t('live'); body.classList.add('live'); stage.sound.quiet(true); }, // from here on they hear each other, and nothing else
    onLost: () => { say({ t: 'stop', failed: true }); after(t('fail_h'), t('fail_p')); },
  });
  body.classList.remove('live'); them.classList.toggle('veiled', veiled()); them.classList.remove('dark');
  const tool = (id, text, name, isOff) => `<button class="tool" id="${id}" ${name ? `aria-pressed="${isOff}" aria-label="${h(name)}"` : ''}><i>${ICON[id]}</i><span>${h(text)}</span></button>`;
  show('call', `<div class="person"><i class="their"></i><div><div class="name"><h1 data-fit="${fit(m.name)}"><bdi>${esc(m.name)}</bdi></h1><p id="state" role="status">${h('connecting')}</p></div>${both ? `<p class="both">${h('both')} <b>${both}</b></p>` : ''}</div></div>
    <div class="hole"><div class="lens"></div><p class="their-off" id="their" role="status" data-tone="${TONE[m.call.lang] ?? 'derja'}" hidden>${withName('their_cam', m.name)}</p>${veiled() ? `<button class="reveal" id="reveal"><span><b>${withName('reveal', m.name)}</b><small>${h('reveal_p')}</small></span></button>` : ''}<div class="seat"></div></div>`,
    `<button class="btn" id="skip">${ICON.skip}${h('skip')}</button><div class="tools">${tool('end', 'end')}${tool('mute', 'mic', 'mute', off.audio)}${tool('cam', 'cam_s', 'cam_hide', off.video)}${tool('block', 'block')}${tool('report', 'report')}</div>`);
  stage.match(m);
  $('#skip').title = t('keys');
  $('#skip').onclick = find; $('#end').onclick = stop; $('#block').onclick = () => say({ t: 'block', room }); $('#report').onclick = () => reportSheet(room);
  if ($('#reveal')) $('#reveal').onclick = e => { them.classList.remove('veiled'); e.currentTarget.remove(); $('#skip').focus({ preventScroll: true }); stage.ripple(); };
  const showing = () => say({ t: 'signal', room, data: { cam: !off.video } });
  const flip = (b, kind, then) => { b.onclick = () => { off[kind] = !off[kind]; obey(); b.setAttribute('aria-pressed', off[kind]); then?.(); }; };
  if (!cam.getAudioTracks().length) $('#mute').hidden = true;
  flip($('#mute'), 'audio'); flip($('#cam'), 'video', showing); obey(); if (off.video) showing();
}
function theirCamera(on) { them.classList.toggle('dark', on !== true); const p = $('#their'); if (p) p.hidden = on === true; }
addEventListener('keydown', e => {
  if (sheet.open || !['call', 'search', 'after'].includes(body.dataset.screen) || e.target.matches?.('input,select')) return;
  if (e.key === 'Escape') { e.preventDefault(); stop(); }
  if (e.key === (document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight') && body.dataset.screen !== 'search') find();
});
// Phones may switch the camera off while the page is in the background.
document.addEventListener('visibilitychange', wake); onCameraLost(wake);
async function wake() {
  if (document.hidden || !call || camera()) return;
  try { const s = await startCamera({ name: me.name }); obey(); self.srcObject = s; call?.swap(s); } catch (e) { if (call) lobby(undefined, e.message); }
}
// The phone's back button closes what is open, or ends the call, before it leaves Orkali.
history.scrollRestoration = 'manual';
addEventListener('popstate', () => {
  if (sheet.open) sheet.close(); else if (['call', 'search', 'after'].includes(body.dataset.screen)) stop(); else return;
  history.pushState({ orka: 1 }, '');
});

/* ---------- reports and recent calls ---------- */
async function reportSheet(room) {
  open('report', `<h2>${h('wrong')}</h2><p>${h('wrong_p')}</p><div class="reasons">${['underage', 'nudity', 'harassment', 'fake', 'scam', 'other'].map(k => `<button data-r="${k}">${h('r_' + k)}</button>`).join('')}</div>`);
  $$('[data-r]', sheet).forEach(b => b.onclick = () => busy(b, async () => { await online(); say({ t: 'report', room, reason: b.dataset.r }); sheet.close(); }, sheet));
}
async function recentSheet() {
  const { calls } = await api('recent'); if (call) return;
  open('recent', `<h2>${h('recent')}</h2><p>${calls.length ? h('recent_p', { days: cfg.recentDays }) : h('recent_none')}</p><ul class="list">${calls.map(c => `<li><span><b><bdi>${esc(c.name ?? t('a_deleted'))}</bdi></b> ${when(c.at)}</span><button class="tool" data-rep="${esc(c.room)}">${h('report')}</button><button class="tool" data-blo="${esc(c.room)}">${h('block')}</button></li>`).join('')}</ul>`);
  $$('[data-rep]', sheet).forEach(b => b.onclick = () => reportSheet(b.dataset.rep));
  $$('[data-blo]', sheet).forEach(b => b.onclick = () => busy(b, async () => { await online(); say({ t: 'block', room: b.dataset.blo }); b.closest('li').remove(); }, sheet));
}
const when = at => esc(new Date(at).toLocaleString(LOCALE[lang], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));

/* ---------- shop ---------- */
const sizes = () => { const p = Object.entries(cfg.products); return [p.filter(([, x]) => x.vip), p.filter(([, x]) => x.gems)]; };
function shopSheet(need = 0) {
  const [vip, gems] = sizes(), chosen = need ? gems.find(([, p]) => p.gems + me.gems >= need)?.[0] ?? gems.at(-1)[0] : vip[1][0];
  const one = ([id, p], n, unit) => `<label class="ware"><input type="radio" name="product" value="${id}" ${id === chosen ? 'checked' : ''}><span><b>${n}</b><small>${unit}</small><i class="price">${dinars(p.price)}</i></span></label>`;
  open('shop', `<h2>${h('shop_h')}</h2>${need ? `<p class="note">${esc(many('gems_need', need, { need, n: me.gems }))}</p>` : ''}<form>
    <fieldset class="shelf"><legend>${h('vip_h')}</legend><p>${me.vip ? h('vip_until', { date: date(me.vip) }) : h('vip_p')}</p><div class="set">${vip.map(x => one(x, x[1].vip, esc(many('days', x[1].vip, { n: '' }).trim()))).join('')}</div></fieldset>
    <fieldset class="shelf"><legend>${h('gems_h')}</legend><p>${h('gems_n', { n: me.gems })}. ${h('gems_keep')}</p><div class="set">${gems.map(x => one(x, x[1].gems, `<i class="gem"></i><span class="sr">${h('gems_h')}</span>`)).join('')}</div></fieldset>
    <p class="more" id="more" aria-live="polite"></p>
    ${cfg.gateways.length > 1 ? `<fieldset class="with"><legend>${h('pay_with')}</legend>${cfg.gateways.map((g, i) => `<label><input type="radio" name="gateway" value="${g}" ${i ? '' : 'checked'}><span>${h('gw_' + g)}</span></label>`).join('')}</fieldset>` : ''}
    <div class="pay"><button class="btn" id="pay"></button></div>${cfg.gateways.length === 1 ? `<p class="${cfg.demo ? 'demo' : 'fine'}">${h('gw_' + cfg.gateways[0])}</p>` : ''}<p class="fine">${h('shop_fine')} <a href="/${lang}/sales" target="_blank">${h('sales')}</a></p>${cfg.seller.name ? `<p class="fine">${h('sold_by', cfg.seller)}</p>` : ''}</form>`);
  const total = () => {
    const p = cfg.products[$('[name=product]:checked', sheet).value]; $('#pay').innerHTML = h('pay_go', { p: '§' }).replace('§', dinars(p.price));
    $('#more').innerHTML = p.vip ? h('per_day', { p: '§' }).replace('§', dinars(Math.round(p.price / p.vip / 10) * 10)) : esc(many('matches_n', Math.floor(p.gems / cfg.cost.gender)));
  };
  $$('[name=product]', sheet).forEach(r => r.onchange = total); total();
  onForm(f => recap(f.get('product'), f.get('gateway') ?? cfg.gateways[0]), sheet);
}
// Law 2000-83: a last look at the order, with the chance to change it, before paying.
async function recap(product, gateway) {
  cfg = await api('config').catch(() => cfg); if (!cfg.gateways.includes(gateway)) throw problem('pay_off'); // the page may be days old
  const ware = cfg.products[product], price = dinars(ware.price);
  open('recap', `<h2>${h('recap_h')}</h2><div class="order"><b>${h('pr_' + product)}</b><strong>${price}</strong><span>${h('gw_' + gateway)}</span></div><p>${h('recap_once')}</p>${cfg.seller.name ? `<p class="fine">${h('sold_by', cfg.seller)}</p>` : ''}
    <label class="tick"><input type="checkbox" id="ok-now"><span>${h('start_now')}</span></label>${oops}<button class="btn" id="confirm">${h('pay_go', { p: '§' }).replace('§', price)}</button><button class="btn line" id="no">${h('change')}</button>`);
  $('#no').onclick = () => shopSheet();
  press('#confirm', async () => { if (!$('#ok-now').checked) throw problem('agree'); try { const { link } = await api('buy', { product, gateway, lang, agree: true, price: ware.price }); sheet.close(); location.href = link; } catch (e) { if (e.code !== 'price') throw e; await recap(product, gateway); toast(e.message); } }, sheet);
}
function pretend(id) { // demo mode's stand-in for the payment company's page
  show('pretend', `<h1>${h('pretend_h')}</h1><p class="demo">${h('pretend_p')}</p>`, `<button class="btn" id="yes">${h('pretend_yes')}</button><button class="btn line" id="no">${h('pretend_no')}</button>`, () => pretend(id));
  press('#yes', async () => { await api('pretend', { id, ok: true }); bought(id); }); press('#no', async () => { await api('pretend', { id, ok: false }); bought(id); });
}
async function bought(id) {
  const ask = async () => { const o = await api('order', { id }); me = o.me ?? me; return o; };
  const draw = o => {
    const p = cfg.products[o.product], done = o.status === 'paid', dead = ['failed', 'expired', 'refunded'].includes(o.status);
    show('order', `${done ? `<p class="sum" aria-hidden="true">${p.vip ? 'VIP' : '+' + p.gems}</p>` : seat}<h1>${h(done ? 'paid_h' : dead ? 'nope_h' : 'wait_h')}</h1><p>${done ? (p.vip ? h('vip_until', { date: date(me.vip) }) : h('paid_gems', { n: p.gems })) : h(dead ? 'nope_p' : 'wait_p')}</p>`,
      `${dead ? `<button class="btn" id="again">${h('shop')}</button>` : ''}<button class="btn ${done ? '' : 'line'}" id="on">${h('continue')}</button>`, () => draw(o));
    press('#on', () => route()); press('#again', () => { route(); shopSheet(); });
    if (!done && !dead) poll = setTimeout(async () => { const n = await ask().catch(() => o); if (body.dataset.screen === 'order') draw(n); }, 4500);
  };
  try { draw(await ask()); } catch (e) { route(); toast(e.message); }
}

/* ---------- account ---------- */
async function accountSheet() {
  const verified = me.status === 'verified'; let wrong = ''; const { orders, gems } = await api('orders').catch(e => { wrong = e.message; return { orders: [], gems: [] }; }); if (!me || call) return;
  open('account', `<div class="me"><span id="glyph"></span><div><h2><span class="sr">${h('account')}: </span>${esc(me.name || t('acct_h'))}</h2>${me.email ? `<p><bdi>${esc(me.email)}</bdi></p>` : ''}${me.vip ? `<p><b>${h('vip_until', { date: date(me.vip) })}</b></p>` : ''}</div></div>
    ${verified && me.done ? `<section class="part" id="speaks"><h3>${h('speak')}</h3><p class="fine">${h('app_first')}</p>${words('langs', cfg.langs, me.langs)}${oops}</section><section class="part"><h3>${h('like')}</h3>${words('interests', cfg.interests, me.interests)}</section>` : ''}
    <div class="part"><div class="switch"><span>${h('language')}</span>${menu()}</div><label class="switch"><span>${h('app_sound')}</span><input type="checkbox" role="switch" id="hear" ${stage.sound.on ? 'checked' : ''}></label>
    ${verified ? `<label class="switch"><span>${h('blur_set')}</span><input type="checkbox" role="switch" id="veil" ${veiled() ? 'checked' : ''}></label>` : ''}</div>
    ${wrong ? `<p class="err" role="alert">${esc(wrong)}</p>` : verified || orders.length || gems.length ? `<details><summary>${h('bought')}</summary><ul class="list">${orders.map(o => `<li><span><b>${h('pr_' + o.product)}</b> ${when(o.at)}</span><span>${o.status === 'refunded' ? h('refunded') : dinars(o.price)}</span></li>`).join('') || `<li>${h('bought_none')}</li>`}</ul></details>
    <details><summary>${h('gems_moves')}</summary><ul class="list">${gems.map(g => `<li><span><b>${h('mv_' + g.why)}</b> ${when(g.at)}</span><span dir="ltr">${g.delta > 0 ? '+' : '−'}${Math.abs(g.delta)}</span></li>`).join('')}</ul></details>` : ''}
    <button class="btn line" id="out">${h('out')}</button><button class="link" id="del">${h('del')}</button>${oops}`);
  const draft = { ...me, langs: [...me.langs], interests: [...me.interests] }, sign = () => $('#glyph').replaceChildren(E.glyph(asCall(draft))); sign();
  let queue = Promise.resolve(); // one request after the other, so that the last choice is the one that stays
  const change = how => { stage.setYou(draft, how); sign(); const v = { langs: [...draft.langs], interests: [...draft.interests] }; queue = queue.then(async () => { me = await api('profile', v); drawNav(); toast(t('app_saved')); }).catch(e => fail(e, sheet)); };
  wireWords(sheet, 'langs', draft.langs, change, () => fail(problem('lang'), $('#speaks'))); wireWords(sheet, 'interests', draft.interests, change);
  $('#hear').onchange = () => { stage.sound.toggle(); drawNav(); }; wireMenu(sheet, () => { renamed(); accountSheet(); });
  if ($('#veil')) $('#veil').onchange = e => { saved.veil = e.target.checked ? 'on' : 'off'; };
  const bye = () => { sheet.close(); token.drop(); me = null; endCall(); hangUpLine(); route(); };
  press('#out', async () => { await api('out', {}).catch(() => {}); bye(); }, sheet);
  $('#del').onclick = () => { // what is lost, and the way back is where the finger already is
    const vip = me.vip ? `<b>${h('vip_until', { date: date(me.vip) })}</b>` : '';
    open('delete', `<h2>${h('del_h')}</h2><p>${h('del_p')}</p>${me.gems || vip ? `<div class="order"><span>${h('del_lose')}</span>${me.gems ? `<b>${h('gems_n', { n: me.gems })}</b>` : ''}${vip}</div>` : ''}<button class="btn line" id="yes">${h('del_yes')}</button><button class="btn" id="no">${h('del_no')}</button>`);
    $('#no', sheet).onclick = accountSheet; press('#yes', async () => { await api('delete', {}); bye(); }, sheet);
  };
}

/* ---------- arriving ---------- */
// #in=ticket from Google and co, #no=problem, #order=id after paying, #pay=id for a pretend payment, #who=f and #account from the first page
async function arrive() {
  const [key, value = ''] = location.hash.slice(1).split('='); if (location.hash) history.replaceState(null, '', location.pathname);
  if (key === 'in') { try { const r = await api('ticket', { ticket: value }); token.set(r.token); me = r.me; } catch { return door('provider'); } }
  if (key === 'no') return door(value === 'cancelled' ? 'cancelled' : 'provider');
  if (key === 'who' && ['f', 'm'].includes(value)) filter.gender = value;
  if (me && key === 'pay' && cfg.demo) return pretend(value);
  if (me && key === 'order' && value) return bought(value);
  if (key === 'account' && me) { route(); return accountSheet(); }
  if (key === 'shop' && me?.status === 'verified' && me.done) { route(); return shopSheet(); }
  route();
}
onSignedOut(() => { me = null; route(); });
for (let n = 0; ; n++) try { await use(lang); break; } catch { // without its words the page would stay empty
  if (n < 2) { await new Promise(r => setTimeout(r, 800)); continue; }
  view.innerHTML = '<div class="page"><div class="deck panel"><button class="btn">Orkali ↻</button></div></div>'; $('.btn').onclick = () => location.reload(); await new Promise(() => {});
}
cfg = await api('config').catch(() => null);
if (!cfg) { show('dead', `<div class="seat" data-empty>${mark}</div><h1>${h('dead_h')}</h1><p>${h('dead_p')}</p>`, `<button class="btn" id="reload">${h('app_reload')}</button>`); $('#reload').onclick = () => location.reload(); }
else {
  remember(cfg.demo); if (token.get()) me = await api('me').catch(() => null);
  history.pushState({ orka: 1 }, ''); addEventListener('hashchange', arrive); await arrive();
}
