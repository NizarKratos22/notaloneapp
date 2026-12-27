/* Orkali: the dial. One very large wheel under the thumb; only its top edge shows.
   The same object carries the words on the first page, the filters before a call and the buttons in a call.
   Drag it 1:1, flick it, or tap a word, or use the arrow keys. Tapping is always enough. */
(function () {
  const E = window.Echo = window.Echo || {};
  const TAU = Math.PI * 2;

  class Dial {
    /* items: [{ id, text, lang }]. slots: how many places around the wheel (items repeat to fill it) */
    constructor(el, { items, slots, label, value = 0, onPick = () => {}, onTick = () => {}, onGrab = () => {}, onTurn = () => {} }) {
      Object.assign(this, { el, items, onPick, onTick, onGrab, onTurn });
      this.n = items.length; this.slots = slots || this.n; this.step = TAU / this.slots; this.dir = E.rtl() ? -1 : 1;
      this.wheel = el.querySelector('.wheel'); this.i = value; // i counts slots and may leave 0..n
      this.rot = new E.Spring(this.angle(value), .5, .86); this.drag = null; this.shown = value;
      el.setAttribute('role', 'radiogroup'); if (label) el.setAttribute('aria-label', label);
      this.btn = [];
      for (let s = 0; s < this.slots; s++) {
        const it = items[s % this.n], b = document.createElement('button'); b.type = 'button'; b.className = 'word';
        const t = document.createElement('span'); t.textContent = it.text; b.append(t); if (it.lang) { b.lang = it.lang; } if (it.dir) b.dir = it.dir;
        b.style.setProperty('--a', (this.dir * s * this.step) + 'rad'); b.setAttribute('role', 'radio'); b.dataset.slot = s; b.tabIndex = -1;
        if (s >= this.n) b.setAttribute('aria-hidden', 'true');
        this.wheel.append(b); this.btn.push(b);
      }
      this.paint(); this.mark();
      el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.move(e));
      for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => this.up(e));
      el.addEventListener('click', e => { const b = e.target.closest('.word'); if (!b || this.moved) return; this.goto(+b.dataset.slot, { x: e.clientX, y: e.clientY, key: e.detail === 0 }); });
      el.addEventListener('keydown', e => { const d = { ArrowRight: this.dir, ArrowLeft: -this.dir, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); this.turn(d, true); } });
      el.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); this.sum = (this.sum || 0) + e.deltaX; if (Math.abs(this.sum) > 60) { this.turn(this.sum > 0 ? this.dir : -this.dir); this.sum = 0; } }, { passive: false });
    }
    angle(i) { return -this.dir * i * this.step; }
    get value() { return this.items[this.slot % this.n]; }
    get slot() { return ((this.i % this.slots) + this.slots) % this.slots; }
    centre() { const r = this.wheel.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    size() { this.c = null; }
    paint() { this.wheel.style.setProperty('transform', `rotate(${this.rot.v}rad)`); this.onTurn(this.rot.v); const at = Math.round(-this.rot.v * this.dir / this.step); if (at !== this.shown) { this.shown = at; this.onTick(at); } }
    mark() { const s = this.slot; this.btn.forEach((b, k) => { const on = k === s; b.classList.toggle('on', k % this.n === s % this.n); b.setAttribute('aria-checked', String(k % this.n === s % this.n)); b.tabIndex = on ? 0 : -1; if (k >= this.n) { on ? b.removeAttribute('aria-hidden') : b.setAttribute('aria-hidden', 'true'); } }); }
    animate() { if (this.stop) return; this.stop = E.run(dt => { if (this.drag) return true; this.rot.step(dt); this.paint(); if (this.rot.still) { this.stop = null; return false; } }); }
    settle(i, vel = 0, from) {
      const changed = i !== this.i; this.i = i; this.mark();
      if (E.still()) { this.rot.jump(this.angle(i)); this.paint(); } else { this.rot.aim(this.angle(i), { vel }); this.animate(); }
      this.onPick(this.value, { changed, ...from });
    }
    /* shortest way to a slot */
    goto(slot, from) { const now = this.slot; let d = slot - now; if (d > this.slots / 2) d -= this.slots; if (d < -this.slots / 2) d += this.slots; this.settle(this.i + d, 0, from); }
    turn(d, focus) { this.settle(this.i + d, 0, { key: true }); if (focus) this.btn[this.slot].focus({ preventScroll: true }); }
    down(e) {
      if (e.button) return; const c = this.centre(); this.moved = false;
      this.drag = { id: e.pointerId, c, a: Math.atan2(e.clientY - c.y, e.clientX - c.x), rot: this.rot.v, x: e.clientX, y: e.clientY, hist: [], held: false };
      this.onGrab({ x: e.clientX, y: e.clientY });
    }
    move(e) {
      const d = this.drag; if (!d || d.id !== e.pointerId) return;
      if (!d.held) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; if (Math.abs(e.clientY - d.y) > Math.abs(e.clientX - d.x) * 1.2) { this.drag = null; this.settle(this.i); return; } d.held = true; this.moved = true; this.el.setPointerCapture(e.pointerId); this.el.classList.add('held'); d.a = Math.atan2(e.clientY - d.c.y, e.clientX - d.c.x); }
      const a = Math.atan2(e.clientY - d.c.y, e.clientX - d.c.x); this.rot.v = d.rot + (a - d.a); this.rot.vel = 0; this.paint();
      d.hist.push([performance.now(), this.rot.v, e.clientX, e.clientY]); if (d.hist.length > 6) d.hist.shift();
    }
    up(e) {
      const d = this.drag; if (!d || d.id !== e.pointerId) return; this.drag = null; this.el.classList.remove('held');
      if (!d.held) { if (!this.rot.still) this.animate(); return; }
      const h = d.hist, a = h[0], b = h[h.length - 1]; let vel = 0; if (h.length > 1 && performance.now() - b[0] < 60) vel = (b[1] - a[1]) / Math.max(.001, (b[0] - a[0]) / 1000);
      const end = this.rot.v + E.project(vel * 1000, .9965) / 1000; const i = Math.round(-end * this.dir / this.step);
      this.stop = this.stop || null; this.settle(i, vel, { x: b[2], y: b[3] }); setTimeout(() => { this.moved = false; }, 0);
    }
  }
  E.Dial = Dial;
})();
