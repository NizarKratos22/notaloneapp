/* Orkali: colour. Every language owns a ground, an ink and two ring colours; the values live in style.css.
   A person's screen wears the colour of the first language they speak, and Derja wears Orkali's own blue.
   When two people match, the other person's rings arrive in the colour of THEIR language. */
import '/look/motion.js'; import '/look/water.js';
const E = window.Echo, root = document.documentElement;
export const TONE = { 'Derja': 'derja', 'Français': 'french', 'English': 'english', 'العربية': 'arabic', 'Italiano': 'italian', 'Deutsch': 'german' };
const rgb = h => { h = h.trim().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'); return h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : h.match(/[\d.]+/g).slice(0, 3).map(v => v / 255); }; // --sea is a registered colour, so it is read as rgb(...)
/* reads a tone from the style sheet, so that a colour is only ever changed in one place */
const known = {};
export function tone(name = root.dataset.tone || 'derja') {
  if (known[name]) return known[name];
  const p = document.createElement('i'); p.dataset.tone = name; p.hidden = true; root.append(p); const s = getComputedStyle(p), c = k => rgb(s.getPropertyValue(k)); const v = known[name] = { name, sea: c('--sea'), a: c('--a'), b: c('--b'), c: c('--c'), hex: s.getPropertyValue('--sea').trim() }; p.remove(); return v;
}
/* a water canvas wears the colours of the page. them: the tone of the other person, if there is one */
export function dress(water, name, them) { const v = tone(name); water.sea = water.sea0 = v.sea; water.ink = v.a; water.inkB = them && them !== v.name ? tone(them).sea : v.b; water.inkC = v.c; water.flood.r = 1e5; }
/* Changes the colour of the whole page. from: { x, y } in the canvas: the new colour floods out from that point (your finger). */
let stop = null;
export function setTone(name, { water, from, them, draw = () => water?.draw() } = {}) {
  const now = tone(), next = tone(name); if (next === now) { if (water) { dress(water, name, them); draw(); } return; }
  if (stop) stop(); root.dataset.tone = name; document.querySelector('meta[name=theme-color]')?.setAttribute('content', next.hex);
  if (!water) return; if (!from || E.still() || document.hidden) { dress(water, name, them); return draw(); }
  const old = { a: [...water.ink], b: [...water.inkB], c: [...water.inkC] }; dress(water, name, them); const to = { a: water.ink, b: water.inkB, c: water.inkC }; water.sea0 = now.sea;
  const far = Math.max(...[[0, 0], [water.w, 0], [0, water.h], [water.w, water.h]].map(([x, y]) => Math.hypot(x - from.x, y - from.y))) + 40; let t = 0;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  stop = E.run(dt => { t = Math.min(1, t + dt / .75); const k = E.ease.out(t); Object.assign(water.flood, { x: from.x, y: from.y, r: far * k }); water.ink = mix(old.a, to.a, k); water.inkB = mix(old.b, to.b, k); water.inkC = mix(old.c, to.c, k); draw(); if (t === 1) { dress(water, name, them); draw(); stop = null; return false; } });
}
export default E;
