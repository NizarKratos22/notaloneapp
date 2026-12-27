/* Orkali: time.
   One clock for everything that moves, springs that can be redirected at any instant,
   and Apple's momentum projection. Nothing here runs when nothing moves. */
(function () {
  const E = window.Echo = window.Echo || {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  E.still = () => mq.matches || document.documentElement.hasAttribute('data-still');
  E.onStill = fn => mq.addEventListener('change', fn);
  E.rtl = () => document.documentElement.dir === 'rtl';

  /* ---- clock ---- */
  const jobs = new Set();
  let last = 0, raf = 0;
  const clock = E.clock = {
    t: 0, manual: false,
    step(ms) { // used by the frame loop, and by hand when testing frame by frame
      const dt = Math.min(ms, 50) / 1000; clock.t += dt;
      for (const j of [...jobs]) if (j(dt, clock.t) === false) jobs.delete(j);
    },
    get busy() { return jobs.size; },
  };
  /* a phone that cannot keep up draws fewer pixels, never fewer frames: E.quality goes 1, .75, .56, .42 */
  E.quality = 1; let slow = 0; const helpers = new Set(); E.onQuality = fn => helpers.add(fn);
  function pace(ms) { slow = E.clamp(slow + (ms > 24 ? 1 : -.5), 0, 40); if (slow > 24 && E.quality > .45) { E.quality *= .75; slow = 0; helpers.forEach(f => f()); } }
  function frame(now) {
    raf = 0; const ms = last ? now - last : 16; if (last) pace(ms); last = now;
    clock.step(ms);
    if (jobs.size && !clock.manual) raf = requestAnimationFrame(frame); else last = 0;
  }
  function wake() { if (!raf && !clock.manual && !document.hidden && jobs.size) { last = 0; raf = requestAnimationFrame(frame); } }
  /* run(fn) calls fn(dt, t) every frame until it returns false */
  E.run = fn => { jobs.add(fn); wake(); return () => jobs.delete(fn); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  E.after = (s, fn) => { let left = s; return E.run(dt => { left -= dt; if (left <= 0) { fn(); return false; } }); };

  /* ---- springs: response in seconds, damping 1 = no overshoot ---- */
  class Spring {
    constructor(v = 0, response = .4, damping = 1) { this.v = v; this.to = v; this.vel = 0; this.response = response; this.damping = damping; }
    aim(to, { vel, response, damping } = {}) { this.to = to; if (vel !== undefined) this.vel = vel; if (response) this.response = response; if (damping) this.damping = damping; return this; }
    jump(v) { this.v = this.to = v; this.vel = 0; return this; }
    step(dt) {
      const w = 2 * Math.PI / this.response, z = this.damping, x = this.v - this.to;
      if (z < 1) {
        const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt), b = (this.vel + z * w * x) / wd;
        this.v = this.to + e * (x * c + b * s); this.vel = e * ((b * wd - z * w * x) * c - (x * wd + z * w * b) * s);
      } else {
        const e = Math.exp(-w * dt), b = this.vel + w * x;
        this.v = this.to + (x + b * dt) * e; this.vel = (b - w * (x + b * dt)) * e;
      }
      if (this.still) { this.v = this.to; this.vel = 0; }
      return this.v;
    }
    get still() { const s = Math.max(1, Math.abs(this.to)) * 1e-4; return Math.abs(this.v - this.to) < s && Math.abs(this.vel) < s * 10; }
  }
  E.Spring = Spring;

  /* where a flick is going (Designing Fluid Interfaces) */
  E.project = (v, rate = .998) => (v / 1000) * rate / (1 - rate);

  E.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  E.lerp = (a, b, t) => a + (b - a) * t;
  E.ramp = (a, b, v) => { const t = E.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  E.ease = { inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), sine: t => .5 - Math.cos(Math.PI * t) / 2 };

  /* ---- tiny helpers ---- */
  E.$ = (s, r = document) => r.querySelector(s);
  E.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  E.css = (el, map) => { for (const k in map) el.style.setProperty(k, map[k]); };
  E.buzz = p => { if (!navigator.vibrate || E.still() || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; navigator.vibrate(p); };
  E.watch = (el, fn, opt) => { const o = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting, e)), opt); o.observe(el); return o; };
})();
