// The one place where everything happens: the other person behind the water, the water, you, and the white wheel.
// app.js says which screen it is and what was chosen; this file only moves things. Each scene says what the water does.
import E, { setTone, dress, tone, TONE } from '/look/tones.js';
import '/look/calls.js'; import '/look/dial.js'; import '/look/sound.js';
import { camera, showing, isPretend } from '/camera.js';

const { $, $$, Spring, clamp, lerp, ramp } = E, body = document.body, SPRING = getComputedStyle(document.documentElement).getPropertyValue('--spring');
const view = $('#view'), them = $('#them'), mine = $('#mine'), self = $('#self'), sign = $('#sign');
const water = new E.Water($('#water')), [A, , B] = water.voices;
const you = new E.Caller(water, 0), other = new E.Caller(water, 2);                       // your call, and one that answers
const P = { x: new Spring(0, .55, .86), y: new Spring(0, .55, .86), r: new Spring(0, .5, .84) }; // you, wherever you are
const pic = new Spring(0, .45, .8), mark = new Spring(0, .45, .84), lens = new Spring(0, .7, .8); // your picture, your sign, the hole in the water
const form = new Spring(1, .6, .9); let goal = null, old = null; // the opening goes from its old shape to the one that fits their picture
const springs = [P.x, P.y, P.r, pic, mark, lens, form];
const G = { W: 0, H: 0, small: true, gap: 60, mask: 84, reach: 260, rim: 0, seat: null, lens: null, low: false, src: null }; // where things are
let who = { langs: [], likes: [], name: '' }, mate = null, scene = 'rest', after = null, dirty = true, loop = null;

/* ---------- where things are. The page itself decides: .seat is your place, .lens is the opening, .deck is the wheel ---------- */
const rect = e => { const w = e.offsetWidth / 2, h = e.offsetHeight / 2; let x = w, y = h - view.scrollTop; for (let n = e; n && n !== view; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w, h }; }; // where it belongs, also while it is still moving there
function measure() {
  const W = G.W = innerWidth, H = G.H = innerHeight, small = G.small = W < 1000, rtl = E.rtl(); G.low = H <= 480 && W >= 560; // low: a phone on its side, the wheel stands at the side
  Object.assign(G, { gap: W < 700 ? clamp(W * .148, 50, 64) : clamp(W * .05, 60, 88), mask: Math.min(W * .215, H * .125), reach: small ? 260 : 380 * clamp(W / 1280, .85, 1.5) });
  const seat = $('.seat', view), hole = $('.lens', view), deck = $('.deck', view), s = seat && rect(seat), d = deck ? rect(deck) : { x: W / 2, y: H, w: W / 2, h: 0 }; G.rim = d.y - d.h;
  G.src = G.low ? { x: rtl ? d.x + d.w - 10 : d.x - d.w + 10, y: H / 2, r: 0 } : { x: W / 2, y: G.rim + 10, r: 0 };
  G.seat = s && { x: s.x, y: s.y, r: Math.min(s.w, s.h) };
  if (hole) { const l = rect(hole), wide = l.w > l.h; goal = { x: l.x, y: l.y, rx: l.w, ry: l.h, n: wide ? 2.5 : 2.8, tx: wide ? (rtl ? -.1 : .1) : 0, ty: wide ? 0 : .07, lean: wide ? (rtl ? -.03 : .03) : 0 }; shaped(); }
  water.resize(); calm(); frame();
}
function shaped() { G.lens = old && form.v !== 1 ? Object.fromEntries(Object.keys(goal).map(k => [k, lerp(old[k], goal[k], form.v)])) : goal; }
export function refit() { const now = scene === 'call' && !E.still() && G.lens; measure(); if (now) { old = { ...now }; form.jump(0); form.aim(1); shaped(); frame(); } if (scene !== 'match') settle(); run(); }
/* still water under every word */
function calm() {
  const boxes = [], wide = !G.small || G.low;
  if (body.dataset.screen !== 'call') boxes.push(...(G.small ? [{ x: G.W / 2, y: 20, w: G.W, h: 30 }] : [90, G.W - 130].map(x => ({ x: E.rtl() ? G.W - x : x, y: 24, w: 100, h: 30 })))); // the bar on top
  const bar = G.small ? 0 : boxes.length;
  for (const b of $$('.sky > :not(.seat, .lens, .hole)', view).map(rect).filter(b => b.h && b.w)) {
    const last = boxes.at(-1);
    if (boxes.length > bar && b.y - b.h - (last.y + last.h) < 60) { const top = last.y - last.h, end = b.y + b.h; last.y = (top + end) / 2; last.h = (end - top) / 2; last.w = Math.max(last.w, b.w); } else boxes.push({ ...b });
  }
  const end = boxes.at(-1), gap = G.rim - end.y - end.h; if (!wide && gap < 110) { end.y += gap / 2 + 30; end.h += gap / 2 + 30; } // no crumbs between the last line and the wheel
  water.quiet = boxes.slice(0, 4).map(b => ({ ...b, w: wide ? b.w + 16 : G.W })); water.quietEdge = G.small && body.dataset.screen === 'call' ? [0, 14] : wide ? [2, 70] : [0, 44]; water.here = [0, 0];
}
/* you, to where you belong. how: 'aim' glides there, 'jump' is there at once */
const settle = (how = E.still() ? 'jump' : 'aim') => { const s = G.seat ?? G.src; for (const k in P) P[k][how](s[k]); };
/* their picture, or yours for the photo, exactly behind the opening */
function frame() { const L = G.lens; if (!L) return; for (const el of [them, mine]) if (el === them || el.classList.contains('wide')) E.css(el, { left: `${L.x - L.rx * 1.1}px`, top: `${L.y - L.ry * 1.1}px`, width: `${L.rx * 2.2}px`, height: `${L.ry * 2.2}px` }); }

/* ---------- who you are: colour, sign and rings, all from the same three facts ---------- */
const bands = new Map();
function drawSign() {
  const g = E.glyphParts(who, 100), keep = new Set(), box = $('g', sign), move = !E.still();
  for (const p of g.parts) {
    keep.add(p.key); let el = bands.get(p.key); const fresh = !el; if (fresh) { el = document.createElementNS(sign.namespaceURI, 'path'); el.setAttribute('fill-rule', 'evenodd'); box.append(el); bands.set(p.key, el); }
    const was = el.r1; el.r1 = p.r1; el.setAttribute('d', p.key === 'core' ? E.corePath(p.r1, g.h) : E.bandPath(p.key, p.r0, g.u, g.h));
    if (move && was !== p.r1) el.animate([{ transform: `scale(${fresh ? .55 : was / p.r1})`, opacity: fresh ? 0 : 1 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: SPRING });
  }
  sign.classList.toggle('blank', bands.size === 1);
  for (const [k, el] of bands) if (!keep.has(k)) { bands.delete(k); el.remove(); }
  if (!myFace) wearFace(mine, E.glyph(who));
}
/* the picture for when a camera is off, or the sign of someone who has none. Behind it wait three discs that grow with the voice */
let myFace = null; const ownScreens = ['name', 'sex', 'langs', 'likes']; // there your sign grows with every answer
const portrait = url => { const i = new Image(); i.src = url; i.alt = ''; i.className = 'pic'; return i; };
const wearFace = (box, what) => $('.face', box).replaceChildren(...[3, 2, 1].map(n => Object.assign(document.createElement('i'), { className: 'say s' + n })), what);
export function setFace(url) { if (url === myFace) return; myFace = url; wearFace(mine, url ? portrait(url) : E.glyph(who)); mine.classList.toggle('has', !!url); appear(); run(); }
export function theirFace(url) { if (!mate) return; wearFace(them, portrait(url)); them.classList.add('has'); $$('.their', view).forEach(e => { e.replaceChildren(portrait(url)); e.classList.add('has'); }); }
const quiet = { a: 0, b: 0 }; // each one falls slowly, so that the discs do not flicker between two words
export function voice(theirs, yours) {
  for (const [k, box, level] of [['a', them, theirs], ['b', mine, yours]]) { const v = level < .006 ? 0 : Math.min(1, .16 + Math.sqrt(level) * 1.7), was = quiet[k]; quiet[k] = v > was ? v : Math.max(0, was * .72 - .02); if (quiet[k] !== was) box.style.setProperty('--v', quiet[k].toFixed(2)); }
}
const appear = () => { const here = camera() || (myFace && !ownScreens.includes(body.dataset.screen)); mark.aim(G.seat && !here && !$('.seat[data-empty]', view) ? 1 : 0); pic.aim(G.seat && here ? 1 : 0); }; // your picture once there is one, your sign before that
export const look = () => { mine.classList.toggle('dark', !showing()); };
const call = () => ({ ...E.person(who), depth: .8 });
/* me: { name, langs, interests }. from: the finger, when a choice was just made; word: what was chosen */
export function setYou(me, { word, from } = {}) {
  who = { name: me?.name ?? '', langs: me?.langs ?? [], likes: me?.interests ?? [] }; drawSign();
  const t = TONE[who.langs[0]] ?? 'derja'; if (t !== document.documentElement.dataset.tone) setTone(t, { water, from, draw: () => { dirty = true; run(); } });
  if (word) { ping(word, from); E.after(.25, () => { if (scene === 'me') you.call(call(), { quietly: E.still() }); run(); }); }
  dirty = true; run();
}
/* a word that was touched calls once from under the finger */
function ping(word, from = G.src) {
  play('call', word); E.buzz(8); if (E.still() || scene !== 'me') return;
  Object.assign(other, { gap: G.gap * .85, reach: G.reach * .7, loud: 2.1, speed: 760, mouth: 0, phase: G.gap * .3 }); other.call(E.pattern(word), { x: from.x, y: G.low ? from.y : Math.min(from.y, G.rim + 20) }); E.after(.9, () => other.hush()); run();
}
/* the two people have two colours: theirs is the colour of their language, yours steps aside if it is too close */
function wear() {
  const t = tone(), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])); dress(water, t.name, mate && TONE[mate.langs[0]]);
  if (mate && far(water.ink, water.inkB) < .45) water.ink = far(t.b, water.inkB) > .45 ? t.b : t.c;
}

/* ---------- a new screen ---------- */
const SCENE = { search: 'look', pose: 'pose', call: 'match', closed: 'hush', dead: 'hush' };
export function show(name, html) {
  const old = $('.deck', view)?.getBoundingClientRect(), same = body.dataset.screen === name, first = body.dataset.screen === 'boot';
  body.dataset.screen = name; view.innerHTML = html; view.scrollTop = 0; measure();
  const deck = $('.deck', view), now = deck?.getBoundingClientRect(); // the wheel is the same wheel: it moves from where it was
  if (old && now && !same && !E.still()) deck.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }], { duration: 750, easing: SPRING, pseudoElement: '::before' });
  if (same && name !== 'search') { dirty = true; return run(); }
  const next = SCENE[name] ?? 'me'; if (next === 'match') return run(); // match() takes over from here
  appear(); look(); self.classList.toggle('plain', isPretend());
  settle(first ? 'jump' : undefined); shape.disconnect(); $$('.seat, .deck, .err', view).forEach(e => shape.observe(e));
  if (scene === 'leave' || (scene === 'match' && M.dir < 0)) after = next; else enter(next);
  run();
}
function enter(next) {
  after = null; const opened = scene === 'pose' && next !== 'pose'; if (opened) return leave(), after = next;
  scene = next; if (next === 'look') return startLook(); if (next === 'pose') return pose();
  if (next === 'hush') { you.hush(); other.hush(); return; }
  you.call(call(), { x: P.x.v, y: P.y.v, quietly: E.still() }); other.hush();
  if ($('.seat[data-pair]', view)) { Object.assign(other, { gap: G.gap, reach: G.reach * 1.2, loud: 2.2, speed: 620, mouth: 0, phase: 0 }); E.after(.5, () => scene === 'me' && other.call(E.pattern('Music'), { x: E.rtl() ? 0 : G.W, y: G.small ? 40 : G.H * .2, quietly: E.still() })); }
}

/* ---------- scenes ---------- */
/* you call from your place; without a place the rings rise from behind the wheel */
function rest(dt) {
  const r = P.r.v * Math.max(pic.v, mark.v, $('.seat[data-empty]', view) ? 1 : 0);
  Object.assign(you, { x: P.x.v, y: P.y.v, mouth: r > 2 ? r + G.gap * .3 : 0, gap: G.gap, reach: G.reach, loud: 2.2, speed: G.small ? 620 : 820, rate: G.gap * .42, phase: G.gap * (r > 2 ? .45 : .3) });
  const a = you.step(dt), b = other.step(dt); return a || b;
}
/* looking: your calls go out one after the other, and soft echoes come back from different sides */
const bare = (v, o) => Object.assign(v, E.voice(), o), K = {};
function startLook() {
  water.voices.forEach(v => bare(v)); you.on = other.on = false; dress(water); const speed = Math.max(400, Math.hypot(G.W, G.H) * .46), every = 2.1;
  Object.assign(K, { t: 0, r: [], next: .2, speed, every, gap: speed * every / Math.round(speed * every / G.gap), n: 0, back: -1e4 });
}
function looking(dt) {
  if (E.still()) { bare(A, { x: P.x.v, y: P.y.v, mouth: P.r.v + 5, gap: K.gap, loud: 2, reach: 200, drift: P.r.v + K.gap * .6 }); return false; }
  K.t += dt; if (K.t > K.next) { K.next += K.every; K.r = [P.r.v, ...K.r].slice(0, 3); play('click'); }
  const beat = Math.floor((K.t - 1.15) / K.every); if (beat >= 0 && beat !== K.n - 1) { K.n = beat + 1; K.back = 0; const a = [-.75, -2.4, -1.4, .15, -3.3][beat % 5], d = Math.hypot(G.W, G.H) * .62; K.x = P.x.v + Math.cos(a) * d; K.y = P.y.v + Math.sin(a) * d; play('click', { far: 1, pan: Math.cos(a) * .7 }); }
  K.r = K.r.map(r => r + K.speed * dt); K.back += K.speed * .8 * dt; const b = i => K.r[i] ?? -1e4;
  Object.assign(A, { x: P.x.v, y: P.y.v, mouth: P.r.v + 5, gap: K.gap, loud: .41, reach: 1150, drift: b(0), beats: [b(0), b(1), b(2)], beat: 2.5 });
  Object.assign(B, { x: K.x ?? 0, y: K.y ?? 0, gap: K.gap, loud: .34, reach: 900, drift: K.back, beats: [K.back, -1e4, -1e4], beat: K.back > 0 ? 2.1 * (1 - ramp(.35, .8, K.back / Math.hypot(G.W, G.H))) : 0 });
  return true;
}
/* your own picture, large, for the one photo */
function pose() {
  hushAll(); mine.removeAttribute('style'); mine.classList.add('wide'); pic.jump(1); frame(); if (E.still()) return lens.jump(1); lens.jump(0); E.after(.15, () => { lens.aim(1, { response: .7, damping: .8 }); run(); });
}
const hushAll = () => { water.voices.forEach(v => bare(v)); you.on = other.on = false; water.sign.a = 0; };

/* ---------- the match: two calls slide into phase, are the mark for a moment, and open into the call ---------- */
const TIME = 1.6, M = {}; let hushMatch = () => {}; // runs by the real clock, so a slow phone never waits longer
export function match(m) {
  mate = { name: m.name, langs: [m.call.lang], likes: [m.call.like] }; them.dataset.tone = TONE[m.call.lang] ?? 'derja'; wearFace(them, E.glyph(mate)); them.classList.remove('has'); them.hidden = false; $$('.their', view).forEach(e => { e.replaceChildren(E.glyph(mate)); e.dataset.tone = them.dataset.tone; e.classList.toggle('same', them.dataset.tone === tone().name); });
  scene = 'match'; after = null; hushAll(); wear(); lens.jump(0); mine.classList.remove('wide'); mark.aim(0); pic.aim(1);
  M.both = E.person({ langs: m.shared.langs, likes: m.shared.interests }); if (E.still() || !water.ok) return land();
  const a = { x: P.x.v || G.W / 2, y: P.y.v || G.H / 2 }, b = { x: G.W * (E.rtl() ? .2 : .8), y: -G.H * .06 };
  Object.assign(M, { t: 0, at: performance.now(), dir: 1, a, b, r0: P.r.v, D0: Math.hypot(b.x - a.x, b.y - a.y), th0: Math.atan2(b.y - a.y, b.x - a.x), p: E.person(who), q: E.person(mate) });
  body.classList.add('meeting'); const chord = play('match', TIME), answer = play('call', mate.langs[0], { far: 1 }); hushMatch = () => { chord?.(); answer?.end(); }; run();
}
function matching(dt) {
  const L = G.lens; if (M.dir > 0) M.t = (performance.now() - M.at) / 1000 / TIME; else M.t -= dt * 3; const t = M.t;
  if (M.dir < 0 && t <= 0) return left();
  if (t >= 1) return land(), true;
  if (M.dir > 0 && t > .82) body.classList.remove('meeting'); // the name and "touch to see" are there as soon as the shape opens
  const s = E.ease.inOut(clamp(t / .66, 0, 1)), spin = E.ease.inOut(clamp((t - .06) / .58, 0, 1)), focus = ramp(.34, .64, t), hold = ramp(.56, .68, t), open = ramp(.86, .95, t), join = E.ease.inOut(clamp((t - .87) / .13, 0, 1)), plain = 1 - ramp(.05, .3, t);
  const gap = lerp(G.gap, G.mask, s), D = M.D0 * Math.pow(1.2 * G.mask / M.D0, s) * (1 - join), th = lerp(M.th0, -.43, spin), cx = lerp((M.a.x + M.b.x) / 2, L.x, s), cy = lerp((M.a.y + M.b.y) / 2, L.y, s), c = Math.cos(th) * D / 2, n = Math.sin(th) * D / 2;
  const front = t < .4 ? 60 + t * TIME * Math.max(1500, G.H * 2.2) : lerp(9, 2.2, focus) * gap, slide = (1 - s) * -1.2, r = M.r0 * (1 - ramp(.08, .42, t)), still = hold * (1 - open); // still: one half of the mark is yours, one half is theirs
  Object.assign(water.sign, { x: cx, y: cy, r: gap * 1.7 * (1 - .22 * join), a: hold * (1 - open) });
  const v = (o, p, x, y, mouth, phase) => Object.assign(o, { x, y, mouth: mouth - still * 3 * gap, gap: gap * lerp(1, p.gap, plain) * lerp(1, 3.8, still), loud: lerp(2.4, 1.72, focus), reach: lerp(lerp(G.reach * 1.25, 2.1 * gap, focus), gap, open), drift: (phase * (1 - open) * (1 - still) + slide) * gap, front: front + still * 99 * gap, two: p.two * plain, three: p.three * plain, swing: p.swing * plain, mark: p.mark, count: p.count, depth: p.depth * plain, first: .5, beat: 0 });
  v(A, M.p, cx - c, cy - n, r > 2 ? r + 5 : -gap * ramp(.44, .55, t), .30); v(B, M.q, cx + c, cy + n, -gap, .18);
  P.x.jump(A.x); P.y.jump(A.y); P.r.jump(r); Object.assign(water.lens, { x: cx, y: cy, open: 0, metric: 0, window: ramp(.76, .88, t) }); water.quiet = [];
  return true;
}
/* the shape opens: from here it is a spring, and the call has begun */
function land() {
  hushAll(); scene = 'call'; body.classList.remove('meeting'); calm(); lens.jump(0); E.still() ? lens.jump(1) : lens.aim(1, { response: .7, damping: .78 });
  P.x.jump(lerp(G.lens.x, G.seat.x, .55)); P.y.jump(lerp(G.lens.y, G.seat.y, .55)); P.r.jump(0); settle(); pic.jump(1); E.buzz([18, 60, 40]); run();
}

/* ---------- the opening: a hole in the water, with rings that follow its edge in both colours by turns, theirs first.
   A small screen has room for one band beside the picture, so there the rings are narrow and start right at its edge ---------- */
let pulse = -1e4;
function opening(k, loud = 1, anti = 0) {
  const L = G.lens, u = clamp(k, 0, 1), slim = G.small, turn = mate ? 1 : 0, g = lerp(G.mask, slim ? 30 : G.gap * .92, u), rx = Math.max(1, lerp(.2 * G.mask, L.rx, k)), ry = Math.max(1, lerp(.2 * G.mask, L.ry, k)), min = Math.min(rx, ry), reach = g * lerp(1.2, slim ? 5 : 3.4, u), p = scene === 'pose' || !mate ? E.person(who) : M.both;
  Object.assign(water.lens, { x: L.x, y: L.y, rx, ry, n: lerp(2, L.n, u), tx: L.tx * u, ty: L.ty * u, lean: L.lean * u, open: 1, metric: 1, window: mate ? 1 - ramp(.5, .95, k) : 0 });
  for (const v of [A, B]) bare(v, { x: L.x, y: L.y, mouth: slim ? min - g * .3 * u : min + 3, gap: g, loud: lerp(2.9, (slim ? .8 : 1.5) * loud, u) * Math.exp(min / reach) * .5, reach, drift: min + g * (lerp(.8, slim ? .35 : .56, u) - turn + (v === B ? anti : 0)), mark: p.mark, count: Math.round(p.count * (slim ? 1.6 : 2)), depth: p.depth * ramp(.6, 1, k) * .8, first: min / g - turn, beats: [pulse > 0 ? min + pulse : -1e4, -1e4, -1e4], beat: 1.1 });
}
function inCall(dt, moving) { if (pulse >= 0) { pulse += G.gap * 7 * dt; if (pulse > G.gap * 9) pulse = -1e4; } const live = moving || pulse >= 0; if (live) opening(lens.v); return live; }
export const ripple = () => { if (!E.still()) { pulse = 0; run(); } }; // the picture was opened: one ring leaves it
/* it closes again. cut: blocked or reported, so the two calls cancel each other out */
const bye = { t: 0, cut: false };
export function snap() { play('click'); E.buzz(12); if (!E.still()) mine.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 420, easing: 'ease-out' }); } // one of the three photos was taken
export function leave(cut = false) {
  hushMatch(); if (scene === 'match') { M.dir = -1; body.classList.remove('meeting'); return; }
  if (scene !== 'call' && scene !== 'pose') return; scene = 'leave'; Object.assign(bye, { t: 0, cut }); lens.aim(0, { response: .38, damping: 1 }); play(cut ? 'silence' : 'click'); run();
}
function leaving(dt) {
  const t = bye.t += dt; if (E.still() || t > .55) return left();
  opening(Math.max(0, lens.v), bye.cut ? 1 : 1 - ramp(.05, .42, t), bye.cut ? .5 * ramp(0, .28, t) : 0); if (bye.cut) for (const v of [A, B]) v.loud *= 1 - ramp(.25, .5, t); return true;
}
function left() { hushAll(); Object.assign(water.lens, { open: 0, window: 0, metric: 0 }); lens.jump(0); them.hidden = true; mine.classList.remove('wide'); mine.removeAttribute('style'); mate = null; dress(water); calm(); settle(); scene = 'rest'; enter(after ?? 'me'); return true; }

/* ---------- one loop for everything; it stops when nothing moves ---------- */
const PLAY = { me: rest, hush: rest, rest, look: looking, pose: inCall, match: matching, call: inCall, leave: leaving };
function put() {
  if (!mine.classList.contains('wide')) mine.style.setProperty('transform', `translate3d(${P.x.v}px,${P.y.v}px,0) scale(${Math.max(0, P.r.v * pic.v) / 120})`);
  sign.style.setProperty('transform', `translate3d(${P.x.v}px,${P.y.v}px,0) scale(${Math.max(0, P.r.v * mark.v) / 100})`);
  mine.classList.toggle('none', pic.v < .01 || P.r.v < 1 && !mine.classList.contains('wide')); body.classList.toggle('open', lens.v > .6); // open: first the picture is seen, then the words on it
}
function tick(dt) {
  let moving = dirty; dirty = false; const bend = !form.still; for (const s of springs) if (!s.still) { moving = true; s.step(dt); } if (bend) { shaped(); frame(); }
  const wet = PLAY[scene](dt, moving); if (wet || moving) { water.draw(); put(); return true; }
  loop = null; return false;
}
function run() { dirty = true; loop ??= E.run(tick); }
let rz = 0; const again = how => { clearTimeout(rz); rz = setTimeout(() => { measure(); if (scene !== 'match') settle(how); run(); }, 60); }, jump = () => again('jump');
addEventListener('resize', jump); view.addEventListener('scroll', jump, { passive: true }); document.fonts.ready.then(jump);
const shape = new ResizeObserver(() => again()); // a message appears and things move for it: you glide along, and the water is still under it
E.onQuality(() => { water.resize(); run(); });
const flat = () => body.classList.toggle('flat', !water.ok); flat(); for (const e of ['webglcontextlost', 'webglcontextrestored']) water.canvas.addEventListener(e, () => setTimeout(flat)); // no water: plain bright ground, and the pictures cut their own shape
dress(water);

/* ---------- the turning words on the wheel ---------- */
export function dial(id, words, value, label, pick) {
  const el = $(id), R = G.low ? 700 : parseFloat(getComputedStyle(body).getPropertyValue('--R')) * innerWidth / 100, room = clamp($('.deck', view).clientWidth * .35, 126, 190); // px between two words
  el.style.setProperty('--wr', `${R}px`);
  const once = at => d.btn.forEach((b, k) => { const n = Math.abs(k - at) % d.slots; b.classList.toggle('far', Math.min(n, d.slots - n) > (words.length - 1) / 2); }); // on a wide screen every word is seen once
  const d = new E.Dial(el, { items: words, slots: words.length * Math.max(1, Math.round(Math.PI * 2 * R / room / words.length)), value: Math.max(0, words.findIndex(w => w.id === value)), label, onTick: at => { once(at); play('tick'); E.buzz(4); }, onPick: (w, from) => { if (from.changed) { if (w.id) ping(w.id, from.x === undefined ? undefined : from); pick(w.id); } } }); once(d.i);
}

/* ---------- sound: off until someone asks, and never while two people talk ---------- */
let wanted = false, talking = false;
const play = (what, ...how) => { if (wanted && !talking) return E.sound[what](...how); };
export const sound = {
  get on() { return wanted; },
  toggle() { wanted = !wanted; E.sound.toggle(wanted); play('call', who.langs[0] ?? 'Derja'); },
  quiet(yes) { if (talking === yes) return; talking = yes; if (yes) hushMatch(); if (wanted) E.sound.toggle(!yes); },
};
export { E, TONE };
