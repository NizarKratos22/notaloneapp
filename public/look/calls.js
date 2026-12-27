/* Orkali: what a call is made of.
   LANGUAGE = the dialect: spacing and rhythm of the rings.
   INTEREST = the mark: how a ring is broken, beaded, notched or bent.
   The same table feeds the water (moving rings), the glyph (a person's sign) and the sound (notes and rests),
   so what you see, what you hear and what other people see is one thing. */
(function () {
  const E = window.Echo = window.Echo || {};

  /* beats: [time in seconds, loudness]. gap: ring spacing. two / three: every 2nd / 3rd ring heavier. swing: rings pair up */
  E.DIALECT = {
    'Derja':    { gap: 1.14, two: 0,   three: 0,    swing: 0,   beats: [[0, 1], [.30, .85], [.60, .7]],  note: 0 },
    'Français': { gap: 1,    two: .6,  three: 0,    swing: 0,   beats: [[0, 1], [.20, .45], [.52, 1]],   note: 3 },
    'English':  { gap: .96,  two: 0,   three: .75,  swing: 0,   beats: [[0, 1], [.24, .4], [.42, .4]],   note: 5 },
    'العربية':  { gap: 1.06, two: 0,   three: 0,    swing: .2,  beats: [[0, 1], [.14, .8], [.62, 1]],    note: 1 },
    'Italiano': { gap: .84,  two: 0,   three: 0,    swing: 0,   beats: [[0, .8], [.15, .8], [.30, 1]],   note: 7 },
    'Deutsch':  { gap: 1,    two: 0,   three: -.7,  swing: 0,   beats: [[0, .4], [.26, 1], [.50, 1]],    note: -2 },
  };
  /* mark: number used by the shader. count: how many times it repeats around a ring */
  E.MARK = {
    Football: { mark: 1, count: 22, depth: 1 },
    Music:    { mark: 2, count: 18, depth: 1 },
    Gaming:   { mark: 3, count: 14, depth: 1 },
    Films:    { mark: 4, count: 20, depth: 1 },
    Travel:   { mark: 5, count: 9,  depth: 1 },
    Tech:     { mark: 6, count: 16, depth: 1 },
    Food:     { mark: 7, count: 20, depth: 1 },
    Studies:  { mark: 8, count: 18, depth: 1 },
  };
  const PLAIN = { mark: 0, count: 1, depth: 0 };
  E.pattern = (word) => {
    const d = E.DIALECT[word], m = E.MARK[word];
    return { ...(d || { gap: 1, two: 0, three: 0, swing: 0, beats: [[0, 1], [.26, .7], [.52, .9]], note: 0 }), ...(m || PLAIN) };
  };

  /* a person's own call: the rhythm of the first language they speak, the mark of the first thing they like */
  E.person = ({ langs = [], likes = [] }) => {
    const d = E.DIALECT[langs[0]] || E.pattern(''), m = E.MARK[likes[0]] || PLAIN; const { gap, two, three, swing, beats, note = 0 } = d; return { gap, two, three, swing, beats, note, ...m };
  };
  E.shared = (a, b) => ({ langs: a.langs.filter(k => b.langs.includes(k)), likes: a.likes.filter(k => b.likes.includes(k)) });

  /* ---- a person calling: one owner, two voices, so a new call can start while the last one fades ---- */
  class Caller {
    constructor(water, i, opt) {
      this.voices = [water.voices[i], water.voices[i + 1]]; this.k = 0; this.x = 0; this.y = 0; this.mouth = 0; this.t = 99;
      Object.assign(this, { gap: 70, loud: 2.2, reach: 440, speed: 760, rate: 34, rest: 0, beat: .55, phase: 0 }, opt);
      this.on = false; this.last = null;
    }
    get voice() { return this.voices[this.k]; }
    get old() { return this.voices[1 - this.k]; }
    /* starts at x, y (the finger), then the source can be moved */
    call(p, { x = this.x, y = this.y, quietly = false } = {}) {
      const o = this.voice; this.k = 1 - this.k;
      const v = this.voice; this.x = x; this.y = y; this.last = p; this.t = 0; this.on = true;
      Object.assign(v, { x, y, mouth: this.mouth, gap: this.gap * p.gap, reach: this.reach, two: p.two, three: p.three, swing: p.swing, mark: p.mark, count: p.count, depth: p.depth, turn: 0, loud: this.loud, front: quietly ? 1e5 : 0, drift: this.mouth + this.phase, first: (this.mouth + this.phase) / (this.gap * p.gap) + .35 });
      this.beatAt = quietly ? [] : p.beats; this.travel = quietly ? 1e5 : 0;
      return this;
    }
    hush() { this.on = false; }
    step(dt) {
      this.t += dt; const v = this.voice, o = this.old;
      // the last call thins out until it is under the threshold
      if (o.loud > 0) { o.loud = Math.max(0, o.loud - dt * this.loud * 2.6); }
      if (!this.on && v.loud > 0) v.loud = Math.max(0, v.loud - dt * this.loud * 1.6);
      if (this.on) {
        v.x = this.x; v.y = this.y; v.mouth = this.mouth; v.reach = this.reach; v.loud = this.loud;
        this.travel += this.speed * dt; v.front = this.travel + v.gap * .6;
        for (let i = 0; i < 3; i++) { const b = this.beatAt[i]; v.beats[i] = b ? Math.max(-1e4, this.travel - b[0] * this.speed) - v.gap * .2 : -1e4; if (b && this.t < b[0]) v.beats[i] = -1e4; }
        const far = this.travel / (this.reach * 3.2); v.beat = this.beat * Math.max(0, 1 - far);
      }
      // rings drift fast at first, then the water comes to rest
      const flow = this.rest + (this.rate - this.rest) * Math.exp(-Math.max(0, this.t - 1.2) / 1.5);
      v.drift += flow * dt; o.drift += flow * dt;
      return this.t < 9 || o.loud > 0 || (!this.on && v.loud > 0) || this.rest > 0;
    }
  }
  E.Caller = Caller;

  /* ---- the glyph: a person's sign, drawn from the same table ---- */
  const T = Math.PI * 2, f = n => (Math.round(n * 100) / 100);
  const circle = r => `M${f(-r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0Z`;
  const hole = r => `M${f(-r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(-r)} 0Z`;
  const at = (r, a) => `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
  const ring = (r, w) => circle(r + w) + hole(r);
  /* piece of a ring between two angles, with corners rounded by c */
  function arc(r0, r1, a0, a1, c = 0) {
    const big = a1 - a0 > Math.PI ? 1 : 0;
    if (!c) return `M${at(r1, a0)}A${f(r1)} ${f(r1)} 0 ${big} 1 ${at(r1, a1)}L${at(r0, a1)}A${f(r0)} ${f(r0)} 0 ${big} 0 ${at(r0, a0)}Z`;
    const d1 = c / r1, d0 = c / r0;
    return `M${at(r1, a0 + d1)}A${f(r1)} ${f(r1)} 0 ${big} 1 ${at(r1, a1 - d1)}Q${at(r1, a1)} ${at(r1 - c, a1)}L${at(r0 + c, a1)}Q${at(r0, a1)} ${at(r0, a1 - d0)}A${f(r0)} ${f(r0)} 0 ${big} 0 ${at(r0, a0 + d0)}Q${at(r0, a0)} ${at(r0 + c, a0)}L${at(r1 - c, a0)}Q${at(r1, a0)} ${at(r1, a0 + d1)}Z`;
  }
  /* a smooth closed band whose middle line is r + bend(angle) */
  function band(r, w, n, bend, steps = 8) {
    const N = n * steps, out = [], inn = [];
    for (let i = 0; i < N; i++) { const a = T * i / N, b = bend(i / steps); out.push([a, r + b + w / 2]); inn.push([a, r + b - w / 2]); }
    const smooth = pts => { // Catmull-Rom through polar points, as cubic curves
      const P = pts.map(([a, q]) => [Math.cos(a) * q, Math.sin(a) * q]), L = P.length; let d = `M${f(P[0][0])} ${f(P[0][1])}`;
      for (let i = 0; i < L; i++) { const p0 = P[(i - 1 + L) % L], p1 = P[i], p2 = P[(i + 1) % L], p3 = P[(i + 2) % L]; d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }
      return d + 'Z';
    };
    return smooth(out) + smooth(inn.reverse());
  }
  const dotAt = (r, a, s) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; return `M${f(x - s)} ${f(y)}A${f(s)} ${f(s)} 0 1 0 ${f(x + s)} ${f(y)}A${f(s)} ${f(s)} 0 1 0 ${f(x - s)} ${f(y)}Z`; };
  const fit = (r, u, step, min = 8) => Math.max(min, Math.round(T * r / (u * step)));

  /* each band: size in units, and its path for an inner radius r and unit u. h is the person's own number (from the name) */
  const BANDS = {
    'Derja':    [3.4, (r, u) => ring(r, 3.4 * u)],
    'Français': [4.1, (r, u) => ring(r, 1.6 * u) + ring(r + 2.5 * u, 1.6 * u)],
    'English':  [4.5, (r, u) => ring(r, 2.6 * u) + ring(r + 3.6 * u, .9 * u)],
    'العربية':  [4,   (r, u, h) => { const c = 1.25 * u, a = -T / 8, R = r + 2 * u; // a crescent: one side heavy, like a pen turning
      const o = R + 2 * u, i = R - .75 * u, x = Math.cos(a) * c, y = Math.sin(a) * c; return circle(o) + `M${f(x - i)} ${f(y)}A${f(i)} ${f(i)} 0 1 1 ${f(x + i)} ${f(y)}A${f(i)} ${f(i)} 0 1 1 ${f(x - i)} ${f(y)}Z`; }],
    'Italiano': [4.5, (r, u) => ring(r, .95 * u) + ring(r + 1.77 * u, .95 * u) + ring(r + 3.55 * u, .95 * u)],
    'Deutsch':  [4.5, (r, u) => ring(r, .9 * u) + ring(r + 1.9 * u, 2.6 * u)],
    Football:   [3,   (r, u, h) => { const R = r + 1.5 * u, n = fit(R, u, 3.7), s = 1.42 * u; let d = ''; for (let i = 0; i < n; i++) d += dotAt(R, T * i / n + h, s); return d; }],
    Music:      [3.4, (r, u) => { const R = r + 1.7 * u, n = fit(R, u, 6.4); return band(R, 1.25 * u, n, i => Math.sin(T * i) * 1.05 * u, 8); }],
    Gaming:     [3.2, (r, u, h) => { const R = r, n = fit(R + 1.6 * u, u, 3.1) * 2 / 2 | 0, m = n - n % 2; let d = ''; for (let i = 0; i < m; i++) { const a = T * i / m + h, e = T / m, up = i % 2 ? 1.6 * u : 0; d += arc(R + up, R + up + 1.6 * u, a, a + e); } return d; }],
    Films:      [3.2, (r, u, h) => { const n = fit(r + 1.6 * u, u, 3.4); let d = ring(r, 3.2 * u); for (let i = 0; i < n; i++) { const a = T * i / n + h, e = .72 * u / (r + 1.6 * u); d += arc(r + .95 * u, r + 2.25 * u, a + e, a - e); } return d; }],
    Travel:     [1.7, (r, u, h) => { const n = fit(r + .85 * u, u, 9.2, 4); let d = ''; const g = .85 * u / r; for (let i = 0; i < n; i++) { const a = T * i / n + h, e = T / n; d += arc(r, r + 1.7 * u, a, a + e * .6 - g, .7 * u) + dotAt(r + .85 * u, a + e * .8 - g * .5, .85 * u); } return d; }],
    Tech:       [2.8, (r, u, h) => { const n = fit(r + 1.4 * u, u, 2); let d = ''; for (let i = 0; i < n; i++) { const a = T * i / n + h, e = .5 * u; d += arc(r, r + 2.8 * u, a - e / (r + 1.4 * u), a + e / (r + 1.4 * u)); } return d; }],
    Food:       [2.7, (r, u, h) => { const R = r, n = fit(R + u, u, 3.6); let d = ''; const e = T / n; d += `M${at(R + u, h)}`; for (let i = 0; i < n; i++) { const a = h + e * i, q = (R + u) * Math.sin(e / 2) * 1.02; d += `A${f(q)} ${f(q)} 0 0 1 ${at(R + u, a + e)}`; } return d + 'Z' + hole(R); }],
    Studies:    [2.9, (r, u, h) => { const n = fit(r + 1.45 * u, u, 3.3); let d = ''; const e = T / n; for (let i = 0; i < n; i++) { const a = h + e * i, k = .24 * u / r; d += `M${at(r, a + k)}L${at(r + 2.9 * u, a + e / 2)}L${at(r, a + e - k)}Z`; } return d; }],
  };
  const ORDER = Object.keys(BANDS), GAP = 1.2, CORE = 2.5;
  const hash = s => { let h = 2166136261; for (const c of s || '') { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

  /* returns the bands of a sign, scaled so that it always fills radius R */
  E.glyphParts = ({ langs = [], likes = [], name = '' }, R = 100) => {
    const picks = ORDER.filter(k => langs.includes(k) || likes.includes(k));
    const total = CORE + picks.reduce((s, k) => s + GAP + BANDS[k][0], 0) || CORE;
    const u = R / Math.max(total, 9.5), h = hash(name);
    let r = CORE * u; const parts = [{ key: 'core', r0: 0, r1: r }];
    for (const k of picks) { const r0 = r + GAP * u; r = r0 + BANDS[k][0] * u; parts.push({ key: k, r0, r1: r }); }
    return { parts, u, h, size: r };
  };
  E.bandPath = (key, r, u, h) => BANDS[key][1](r, u, h * T);
  E.bandSize = key => BANDS[key][0];
  /* the centre leans in a direction that comes from the name, so two people with the same picks still differ */
  E.corePath = (r, h) => { const a = h * T, rx = r, ry = r * .66, c = Math.cos(a), s = Math.sin(a), k = .5523; const p = (x, y) => `${f(x * c - y * s)} ${f(x * s + y * c)}`;
    return `M${p(-rx, 0)}C${p(-rx, -ry * k)} ${p(-rx * k, -ry)} ${p(0, -ry)}C${p(rx * k, -ry)} ${p(rx, -ry * k)} ${p(rx, 0)}C${p(rx, ry * k)} ${p(rx * k, ry)} ${p(0, ry)}C${p(-rx * k, ry)} ${p(-rx, ry * k)} ${p(-rx, 0)}Z`; };
  E.glyphPath = (who, R = 100) => { const g = E.glyphParts(who, R); return g.parts.map(p => p.key === 'core' ? E.corePath(p.r1, g.h) : E.bandPath(p.key, p.r0, g.u, g.h)).join(''); };
  const NS = 'http://www.w3.org/2000/svg';
  E.glyph = (who, { label, cls = 'glyph' } = {}) => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-100 -100 200 200'); s.setAttribute('class', cls);
    if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', E.glyphPath(who)); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
  };
  /* one ring alone, cut to a small arc: the key that sits next to each word */
  E.swatch = key => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-17 -46 34 22'); s.setAttribute('class', 'swatch'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path'), w = BANDS[key][0], u = 4; p.setAttribute('d', E.bandPath(key, 35 - w * u / 2, u, .25)); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
  };
})();
