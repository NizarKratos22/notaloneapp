/* Orkali: the first page.
   Touch a word on the white wheel: a call goes out from the finger, its language floods the page, and somebody answers. */
import E, { setTone, dress, TONE } from '/look/tones.js';
import '/look/calls.js'; import '/look/dial.js'; import '/look/room.js';
const { $, $$ } = E, small = () => innerWidth < 700;

/* ---------- the first screen ---------- */
const hero = $('#hero'), h1 = $('#h1'), eye = $('#eye'), drop = $('#drop'), water = new E.Water($('#water')), room = new E.Room($('#room'), { size: 200, zoom: 1.12 });
document.body.classList.add(water.ok ? 'live' : 'dry');
h1.replaceChildren(...h1.textContent.split(' ').flatMap((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; return i ? [' ', s] : [s]; }));
const you = new E.Caller(water, 0), them = new E.Caller(water, 2), light = new E.Spring(0, .8, .8), here = new E.Spring(0, .7), ax = new E.Spring(0, .55), ay = new E.Spring(0, .55), G = {};
const inked = [$('.nav .brand'), ...$$('.nav nav > *'), ...$$('.w', h1), ...$$('.more > p'), $('.online'), $('#who'), $('#start')].filter(Boolean);   // what changes colour when a flood passes
const box = (el, dx = 0, dy = 0) => { const h = hero.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2, w: r.width / 2 + dx, h: r.height / 2 + dy }; };
function layout() {
  eye.style.removeProperty('transform'); water.resize(); room.fit();
  const W = water.w, b = box(eye), rim = box($('#horizon')), k = small() ? 1 : E.clamp(W / 1280, .8, 1.5), gap = small() ? E.clamp(Math.min(W * .15, $('.sky').offsetHeight * .28), 44, 66) : E.clamp(W * .054, 62, 92), words = $$('.w', h1).map(w => [w, box(w)]);
  Object.assign(G, { gap, rim: rim.y - rim.h, eye: { x: b.x, y: b.y, r: b.w }, apex: { x: W / 2, y: rim.y - rim.h + 4 }, R: $('#disc').offsetWidth / 2, words, inked: inked.map(el => [el, box(el)]) });
  Object.assign(you, { gap, reach: small() ? 350 : 430 * k, loud: 2.3, speed: small() ? 620 : 900 * k, rate: gap * .45, phase: gap * .42 });
  Object.assign(them, { gap: gap * .94, reach: small() ? 200 : 390 * k, loud: 2.3, speed: small() ? 560 : 820 * k, rate: gap * .42, phase: gap * .42, x: b.x, y: b.y, mouth: b.w + 3 });
  ax.jump(G.apex.x); ay.jump(G.apex.y); you.x = ax.v; you.y = ay.v;
  // the rings keep away from the letters themselves; above, both sides are as quiet as the wider one, so that the picture stays even
  const bar = box($('.nav')), menu = box($('.nav nav'), 6, -6), h = box(h1), half = Math.max(...words.map(([, w]) => Math.abs(w.x - h.x) + w.w));
  water.quiet = [{ ...h, w: half + (small() ? 0 : 10), h: h.h - 8 }, box($('#more'), 6, -2), ...(small() ? [{ ...bar, y: bar.y - 12, w: bar.w + 90, h: bar.h - 14 }] : [menu, { ...menu, x: W - menu.x }])]; water.quietEdge = small() ? [2, 34] : [4, 70];
}
let running = null, seen = true, awake = 0, met = 0, answer = null, dial;
function paint() {
  you.x = ax.v; you.y = ay.v; water.here = [1, here.v]; water.pure = [[ax.v, ay.v, G.gap * .8, G.gap * 3], [G.eye.x, G.eye.y, G.eye.r + G.gap * .9, G.eye.r + G.gap * 3.2]];
  eye.style.setProperty('transform', `scale(${.7 + .3 * light.v})`); room.c.style.setProperty('opacity', E.clamp(light.v, 0, 1)); water.draw();
}
function frame(dt) {
  let live = you.step(dt); live = them.step(dt) || live;
  for (const s of [light, here, ax, ay]) { s.step(dt); live ||= !s.still; }
  awake = Math.max(0, awake - dt); if (awake > 0) { room.draw(dt); live = true; }
  paint(); if (!live || !seen) { running = null; return false; }
}
const run = () => { if (!running && seen && G.apex) running = E.run(frame); };
/* the other person speaks the same language, and every time it is somebody else, who likes something else */
const LIKES = Object.keys(E.MARK), someone = id => { met++; room.who = met; return E.person({ langs: [id], likes: [LIKES[met * 3 % LIKES.length]] }); };

function send(id, from) {
  const call = E.pattern(id); answer?.(); answer = null; awake = 7;
  if (E.still() || document.hidden) return rest(id, call);
  if (from) { ax.v = from.x; ay.v = from.y; ax.vel = ay.vel = 0; } ax.to = G.apex.x; ay.to = G.apex.y;
  you.call(call, { x: ax.v, y: ay.v }); them.hush(); light.aim(0, { response: .4 }); here.aim(0, { response: .5 });
  wear(id, { x: ax.v, y: ay.v }); E.sound?.call(id); E.buzz(call.beats.flatMap(([t, l], i, a) => [Math.round(26 * l), a[i + 1] ? Math.max(10, Math.round((a[i + 1][0] - t) * 1000 - 26 * l)) : 0]).slice(0, -1));
  bob(ax.v, ay.v, you.speed, 7);
  answer = E.after(Math.hypot(G.eye.x - ax.v, G.eye.y - ay.v) / you.speed + .18, () => { answer = null; them.call(someone(id)); light.aim(1, { response: .7 }); here.aim(1, { response: .7 }); E.sound?.call(id, { far: 1 }); bob(G.eye.x, G.eye.y, them.speed, 4); });
  run();
}
/* both calls are already there and nothing moves: for reduced motion, and for a tab nobody is looking at yet */
function rest(id, call) {
  ax.jump(G.apex.x); ay.jump(G.apex.y); you.call(call, { ...G.apex, quietly: true }); them.call(someone(id), { x: G.eye.x, y: G.eye.y, quietly: true });
  you.t = them.t = 99; you.old.loud = them.old.loud = 0; light.jump(1); here.jump(1); room.draw(0); you.step(0); them.step(0); wear(id); paint(); E.sound?.call(id); E.sound?.call(id, { far: 1, delay: 1 });
}
/* the colour of a language spreads from the finger: through the water, through the letters when its edge reaches them, and as one ring across the white wheel */
function wear(id, from) {
  const far = from && Math.hypot(Math.max(from.x, water.w - from.x), Math.max(from.y, water.h - from.y)) + 40;   // as in look/tones.js
  if (from) {
    for (const el of inked) for (const a of el.getAnimations()) if (a.transitionProperty) a.finish();
    getComputedStyle(h1).color;   // letters still on their way from an earlier flood arrive now, or they would miss this one
    for (const [el, b] of G.inked) el.style.setProperty('--wait', Math.round(750 * (1 - Math.cbrt(Math.max(0, 1 - Math.hypot(b.x - from.x, b.y - from.y) / far)))) + 'ms');
  }
  setTone(TONE[id], { water, from, draw: from ? run : undefined }); if (two) { dress(two); shown = -1; meet(); }
  if (!from) return; E.css(drop, { left: from.x - G.apex.x + G.R + 'px', top: from.y - G.rim + 'px' });
  drop.animate([{ transform: 'scale(0)', opacity: 1 }, { opacity: 1, offset: .7 }, { transform: `scale(${far / 60})`, opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.33, 1, .68, 1)' });
}
/* the words of the headline move like buoys when a call goes by */
function bob(x, y, speed, lift) {
  for (const [w, b] of G.words) { const d = Math.hypot(b.x - x, b.y - y) || 1, ux = (b.x - x) / d * lift, uy = (b.y - y) / d * lift;
    w.animate([{ transform: 'none' }, { transform: `translate(${ux}px, ${uy}px)`, offset: .22, easing: 'ease-in-out' }, { transform: `translate(${-ux * .35}px, ${-uy * .35}px)`, offset: .55, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 1150, delay: d / speed * 1000, easing: 'ease-out' }); }
}

/* the wheel: the words are in the page, so they are there without this script too */
let demo = null, lent = false, busy = false;
const words = $('.words'), items = $$('span', words).map(s => ({ id: s.dataset.id, text: s.textContent, lang: s.lang, dir: s.dir })), size = () => (innerWidth < 700 ? 24 : innerWidth < 1500 ? 36 : 54); words.remove();
/* here a word is a button that shows something, not a choice that is kept */
class Words extends E.Dial {
  mark() { super.mark(); this.el.setAttribute('role', 'toolbar'); for (const b of this.btn) { b.setAttribute('aria-current', b.getAttribute('aria-checked')); b.removeAttribute('aria-checked'); b.removeAttribute('role'); } }
}
function makeDial() {
  const old = $('#dial'), el = old.cloneNode(false), wheel = document.createElement('div'); wheel.className = 'wheel'; el.append(wheel); old.replaceWith(el);
  dial = new Words(el, { items, slots: size(), value: dial ? dial.slot % items.length : 0, label: el.dataset.label, onTick: () => { E.sound?.tick(); E.buzz(4); },
    onPick: (it, { changed, key, x, y }) => { const r = hero.getBoundingClientRect(); if (!key && !changed && x === undefined) return; lent = false; send(it.id, key ? undefined : { x: x - r.left, y: y - r.top }); } });
  for (const b of dial.btn) b.dataset.tone = TONE[items[b.dataset.slot % items.length].id];
}
makeDial();
/* once, by itself, so that people discover it: the reader's own language, then back to Derja.
   The first touch, key or scroll stops it, and a colour that nobody chose (lent) goes back to Orkali's own blue. */
const near = id => dial.btn.map((_, s) => s).filter(s => items[s % items.length].id === id).sort((a, b) => dist(a) - dist(b))[0];
const dist = s => { const d = Math.abs(s - dial.slot); return Math.min(d, dial.slots - d); };
function touch(id) { const s = near(id), r = dial.btn[s].getBoundingClientRect(); dial.goto(s, { x: E.clamp(r.left + r.width / 2, 0, innerWidth), y: r.top + r.height / 2 }); }
function play(...steps) { if (!steps.length || busy) return; demo = E.after(3.4, () => { touch(steps[0]); lent = steps[0] !== 'Derja'; play(...steps.slice(1)); }); }
function enough(e) { busy = true; demo?.(); demo = null; if (lent && !e?.target.closest?.('#dial')) { lent = false; touch('Derja'); } }
for (const n of ['pointerdown', 'keydown', 'click', 'scroll']) addEventListener(n, enough, { passive: true });

$('#under').hidden = false;
addEventListener('load', () => setTimeout(() => import('/look/sound.js'), 1500)); // it is here before somebody asks for it
$('#sound').onclick = async e => { const b = e.currentTarget; if (!E.sound) await import('/look/sound.js'); // no waiting when it is here: an iPhone starts sound only inside the touch itself
  const on = E.sound.toggle(); b.setAttribute('aria-pressed', on); if (on) send(dial.value.id); };

/* someone who is signed in finds their own sign and name where "Sign in" stood, and gets to their account with it */
const door = $('#door'), signIn = door.textContent;
async function whoIsHere() {
  let me = null;
  try {
    const key = sessionStorage.getItem('token') ?? localStorage.getItem('token'); // where the app keeps it
    if (key) { door.classList.add('asking'); const r = await fetch('/api/me', { headers: { authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(8000) }); if (r.ok) me = await r.json(); }
  } catch {} // no network, or a browser that keeps nothing: "Sign in" stays
  const name = document.createElement('bdi'); name.textContent = me?.name || door.dataset.account;
  door.replaceChildren(...(me ? [E.glyph({ name: me.name ?? '', langs: me.langs, likes: me.interests }), name] : [signIn]));
  door.href = door.pathname + (me ? '#account' : ''); door.classList.remove('asking'); door.classList.toggle('me', !!me);
  me ? door.setAttribute('aria-label', `${door.dataset.account}: ${name.textContent}`) : door.removeAttribute('aria-label'); if (G.apex) again();
}
whoIsHere(); addEventListener('pageshow', e => { if (e.persisted) whoIsHere(); }); // back from the app, where they may have signed in or out

/* who, then start: picking somebody only changes where Start leads */
const who = $('#who'), picks = $$('a', who);
function choose(i) { picks.forEach((a, k) => { a.setAttribute('aria-checked', k === i); a.tabIndex = k === i ? 0 : -1; }); who.style.removeProperty('--wait'); $('#start').href = picks[i].href; }
who.setAttribute('role', 'radiogroup'); choose(0);
picks.forEach((a, i) => {
  a.setAttribute('role', 'radio'); a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); choose(i); };
  a.onkeydown = e => { const d = { ArrowRight: E.rtl() ? -1 : 1, ArrowLeft: E.rtl() ? 1 : -1, ArrowDown: 1, ArrowUp: -1, ' ': 0 }[e.key]; if (d === undefined) return; e.preventDefault(); const n = (i + d + picks.length) % picks.length; choose(n); picks[n].focus(); };
});

/* ---------- further down: everything is in place before it is seen, and settles as it arrives ---------- */
if (!E.still()) for (const [el, ring] of [['.b1', '.r1'], ['.b2', '.r2'], ['.b3', '.r3'], ['.bull'], ['.d3'], ['.d2'], ['.d1'], ['.gems'], ['.vip']].map(p => p.map(s => $(s)))) {
  if (el.getBoundingClientRect().top < innerHeight) continue;
  const all = [el, ring].filter(Boolean), off = on => all.forEach(x => x.classList.toggle('off', on)); off(true);
  const o = E.watch(el, on => { if (on) { off(false); o.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
}
/* the call in the middle of the rings */
const mid = new E.Room($('#room2'), { who: 1, size: 220, zoom: 1.1 }); let midOn = false, wait = 0; mid.draw(0);
E.watch($('#bull'), on => { if (on && !midOn && !E.still()) { mid.fit(); E.run(dt => { if ((wait += dt) > 1 / 26) { mid.draw(wait); wait = 0; } return midOn; }); } midOn = on; });

/* ---------- the saying: how far you have scrolled is how far apart the two calls are ---------- */
const clap = $('#clap'), scene = $('#scene'), mark = $('#mark'), halves = [$('#say1'), $('#say2')]; let two = null, at = null, shown = -1, asked = false, joined = null;
const place = el => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, w: el.offsetWidth / 2 - 4, h: el.offsetHeight / 2 - 10 });
/* everything is measured here, once per size, so scrolling never has to ask the page for its layout */
function fit() {
  if (!two) return;
  two.resize(); const H = scene.offsetHeight, top = clap.offsetTop, tall = clap.offsetHeight, foot = place($('#second'));
  foot.h += (H - foot.y - foot.h) / 2 + 10; foot.y = H + 20 - foot.h;
  at = { W: two.w, H, top, tall, view: innerHeight, side: E.rtl() ? -1 : 1, mark: place(mark), r: mark.offsetWidth / 2, halves: halves.map(place), foot };
  shown = -1; meet();
}
function meet() {
  asked = false; if (!two?.ok || !at || E.still()) return;
  const { W, H, top, tall, view, mark: c, r } = at, k = E.clamp((scrollY - top + view * .5) / ((tall - H) * .86 + view * .5), 0, 1);
  if (scrollY < top - view || scrollY > top + tall || Math.abs(k - shown) < .0005) return;
  const m = r / 1.7, s = E.ease.inOut(k), focus = E.ramp(.5, .93, k), far = Math.hypot(W * .55, H * .4), D = far * Math.pow(1.2 * m / far, s), th = E.lerp(-.05, -.43, s), g = E.lerp(m * .82, m, s);
  [0, 2].forEach((i, n) => Object.assign(two.voices[i], { x: c.x + (n ? 1 : -1) * Math.cos(th) * D / 2, y: c.y + (n ? 1 : -1) * Math.sin(th) * D / 2, mouth: -g, gap: g, loud: E.lerp(2.2, 1.72, focus), reach: E.lerp(W < 1000 ? 240 : 420, 2.1 * g, focus), drift: ((n ? .18 : .30) - (1 - s) * 1.4) * g, front: E.lerp(W / g + 2, 2.2, focus) * g }));
  Object.assign(two.sign, { x: c.x, y: c.y, r, a: E.ramp(.74, .95, k) });
  const calm = at.halves.map((h, i) => { const way = (i ? 1 : -1) * (1 - s), x = W < 1000 ? way * at.side * Math.max(0, W / 2 - h.w - 16) : 0, y = W < 1000 ? 0 : way * H * .16; halves[i].style.setProperty('transform', `translate(${x}px, ${y}px)`); return { ...h, x: h.x + x, y: h.y + y }; });
  two.quiet = [...calm, at.foot, { x: W / 2, y: -20, w: W, h: 20 }]; two.draw();
  // the rings have become the mark: from here it is the drawing, swapped in one short step that scrolling cannot stop halfway
  const now = k > (joined ? .93 : .95); if (now !== joined) { scene.classList.toggle('apart', !now); if (now && joined === false) hands(); joined = now; } shown = k;
}
/* they meet: one clap, two rings */
function hands() {
  mark.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .25, easing: 'ease-out' }, { transform: 'scale(1)' }], { duration: 620 });
  $$('i', mark).forEach((r, i) => r.animate([{ transform: 'scale(.9)', opacity: 1 }, { transform: 'scale(2.1)', opacity: 0 }], { duration: 1000, delay: i * 170, easing: 'cubic-bezier(.2, .7, .3, 1)' }));
}
(window.requestIdleCallback ?? (f => setTimeout(f, 900)))(() => { two = new E.Water($('#two'), { dpr: 1.5 }); dress(two); addEventListener('scroll', () => { if (!asked) { asked = true; requestAnimationFrame(meet); } }, { passive: true }); new ResizeObserver(fit).observe(scene); });   // the first screen comes first

/* ---------- begin ---------- */
E.onQuality(() => { water.resize(); fit(); });
E.watch(hero, on => { seen = on; if (on) run(); });
let late = 0; const again = () => { clearTimeout(late); late = setTimeout(() => { if (size() !== dial.slots) makeDial(); layout(); for (const c of [you, them]) if (c.last) { c.voice.gap = c.gap * c.last.gap; c.step(0); } paint(); fit(); }, 60); };
for (const n of ['pointermove', 'touchstart']) addEventListener(n, () => { awake = Math.max(awake, 5); run(); }, { passive: true });
await Promise.race([document.fonts.ready, new Promise(ok => setTimeout(ok, 900))]);   // slow letters do not hold the page back: it is measured again when they arrive
layout(); new ResizeObserver(again).observe(hero); document.fonts.addEventListener('loadingdone', again); dress(water); send('Derja');
if (document.hidden) document.addEventListener('visibilitychange', () => send(dial.value.id), { once: true });
else if (!E.still() && !scrollY) play({ fr: 'Français', en: 'English', ar: 'العربية', tn: 'Français' }[document.documentElement.dataset.lang], 'Derja');
