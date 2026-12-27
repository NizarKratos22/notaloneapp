/* Orkali: sound. Off until the person turns it on. Everything is synthesised, nothing is downloaded.
   A call = the same beats you see travelling through the rings, low and long, in deep water.
   A match = two notes a few hertz apart. They beat against each other, the beating slows down, and stops:
   the ear hears the two calls slide into phase at the moment the eye sees it. */
(function () {
  const E = window.Echo = window.Echo || {};
  const ROOT = 73.42; // D2
  const hz = n => ROOT * Math.pow(2, n / 12);

  class Sound {
    constructor(ctx) { this.given = ctx; this.on = false; this.live = new Set(); }
    /* the context may only be created after a touch or a key */
    wake() {
      if (!this.c) {
        const C = window.AudioContext || window.webkitAudioContext; if (!this.given && !C) return false;
        const c = this.c = this.given || new C(); this.out = c.createGain(); this.out.gain.value = .9;
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .28;
        this.dry = c.createGain(); this.wet = c.createGain(); this.wet.gain.value = .85; this.dry.gain.value = .75;
        const water = c.createConvolver(); water.buffer = this.sea(c, 3.6);
        this.dry.connect(this.out); this.wet.connect(water); water.connect(this.out); this.out.connect(lim); lim.connect(c.destination);
      }
      if (this.c.state === 'suspended' && this.c.resume) this.c.resume();
      return true;
    }
    /* an echo with the top taken off, the way sound arrives through water */
    sea(c, s) {
      const n = Math.floor(c.sampleRate * s), b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0, seed = 7 + ch * 31; for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; const t = i / n, w = seed / 1073741823.5 - 1, k = .30 * Math.pow(1 - t, 2.2) + .02; lp += (w - lp) * k; d[i] = lp * Math.pow(1 - t, 2.6) * (i < c.sampleRate * .03 ? i / (c.sampleRate * .03) : 1); } }
      return b;
    }
    toggle(on = !this.on) { this.on = on; if (on && this.wake()) { this.out.gain.cancelScheduledValues(this.c.currentTime); this.out.gain.setTargetAtTime(.9, this.c.currentTime, .05); } else if (this.c) this.out.gain.setTargetAtTime(0, this.c.currentTime, .08); return this.on; }
    get ready() { return this.on && this.c; }
    bus(pan, far, t) { // pan -1..1, far 0..1
      const c = this.c, p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.setValueAtTime(E.clamp ? E.clamp(pan, -1, 1) : pan, t);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500 - 950 * far; lp.Q.value = .4;
      const d = c.createGain(), w = c.createGain(); d.gain.value = 1 - .75 * far; w.gain.value = .35 + .65 * far; lp.connect(p); p.connect(d); p.connect(w); d.connect(this.dry); w.connect(this.wet); return lp;
    }
    /* one note of a call: a sine that leans up into the pitch, with two quiet partials and a breath of vibrato */
    note(t, f, len, vol, to, { slide = .94, fall = .98, vib = 0, trem = 0, step = 0 } = {}) {
      const c = this.c, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .045); g.gain.setTargetAtTime(vol * .55, t + .06, len * .28); g.gain.setTargetAtTime(0, t + len * .72, len * .2); g.connect(to);
      [[1, 1], [2.003, .34], [3.01, .10], [5.02, .025]].forEach(([m, a]) => {
        const o = c.createOscillator(), k = c.createGain(); k.gain.value = a; o.type = 'sine';
        if (step) { for (let i = 0; i < 4; i++) o.frequency.setValueAtTime(f * m * Math.pow(2, [0, 7, 3, 12][i] / 12), t + i * len / 6); }
        else { o.frequency.setValueAtTime(f * m * slide, t); o.frequency.exponentialRampToValueAtTime(f * m, t + .11); o.frequency.exponentialRampToValueAtTime(f * m * fall, t + len); }
        if (vib) { const v = c.createOscillator(), d = c.createGain(); v.frequency.value = 5.2; d.gain.value = f * m * vib; v.connect(d); d.connect(o.frequency); v.start(t); v.stop(t + len * 1.6); }
        o.connect(k); k.connect(g); o.start(t); o.stop(t + len * 1.9);
      });
      if (trem) { const v = c.createOscillator(), d = c.createGain(); v.type = 'sine'; v.frequency.value = trem; d.gain.value = vol * .4; v.connect(d); d.connect(g.gain); v.start(t); v.stop(t + len * .9); }
    }
    /* the call of a word. far: 0 = it is yours, 1 = someone answering from a distance */
    call(word, { pan = 0, far = 0, delay = 0 } = {}) {
      if (!this.ready) return; const p = E.pattern(word), lang = !!E.DIALECT[word], t0 = this.c.currentTime + .01 + delay, to = this.bus(pan, far, t0);
      const base = hz((lang ? p.note : 5) + (far ? 12 : 0)), v = (far ? .30 : .42);
      const how = { Music: { vib: .018, len: .9, up: [0, 7, 12] }, Football: { len: .34, slide: 1.5, fall: .7, up: [0, 0, 0] }, Gaming: { step: 1, len: .5, up: [0, 5, 0] }, Films: { trem: 9, len: .9, up: [0, 3, 0] }, Travel: { len: .7, up: [0, 5, 10], slide: .84 }, Tech: { len: .22, up: [12, 12, 19] }, Food: { len: .5, fall: .76, up: [7, 5, 0] }, Studies: { len: .42, up: [0, 4, 7] } }[word] || { len: .85, up: [0, 0, lang && p.note % 2 ? 5 : 7] };
      p.beats.forEach(([at, loud], i) => this.note(t0 + at, base * Math.pow(2, (how.up[i] || 0) / 12), how.len * (loud > .6 ? 1 : .6), v * loud, to, how));
    }
    /* one click in the dark, then what comes back */
    click({ pan = 0, far = 0, delay = 0 } = {}) {
      if (!this.ready) return; const c = this.c, t = c.currentTime + .01 + delay, to = this.bus(pan, far, t);
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(160, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(far ? .10 : .30, t + .002); g.gain.exponentialRampToValueAtTime(.0005, t + .14); o.connect(g); g.connect(to); o.start(t); o.stop(t + .2);
      this.note(t, hz(-5), .5, far ? .05 : .16, to, { slide: 1.2 });
    }
    /* a word passes under the finger */
    tick() { if (!this.ready) return; const c = this.c, t = c.currentTime + .002, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(140, t + .03); g.gain.setValueAtTime(.10, t); g.gain.exponentialRampToValueAtTime(.0004, t + .06); o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + .08); }
    /* two notes slide into one. slide: seconds until they meet */
    match(slide = 1.6) {
      if (!this.ready) return () => {}; const c = this.c, t = c.currentTime + .01, all = [], g = c.createGain(), lp = c.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(520, t + slide); lp.frequency.exponentialRampToValueAtTime(2600, t + slide + .7); lp.frequency.exponentialRampToValueAtTime(500, t + slide + 3.2);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.20, t + .35); g.gain.setValueAtTime(.20, t + slide); g.gain.linearRampToValueAtTime(.30, t + slide + .25); g.gain.setTargetAtTime(0, t + slide + .7, .85);
      g.connect(lp); lp.connect(this.dry); lp.connect(this.wet);
      [[0, 1, -.7], [12, .5, .7], [19, .22, -.3]].forEach(([n, a, pan]) => { [-1, 1].forEach(s => { const o = c.createOscillator(), k = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; const f = hz(n + 5); o.frequency.setValueAtTime(f + s * 3.4, t); o.frequency.linearRampToValueAtTime(f + s * .9, t + slide * .7); o.frequency.linearRampToValueAtTime(f, t + slide); k.gain.value = a * .5; o.connect(k); if (p) { p.pan.setValueAtTime(s * Math.abs(pan), t); p.pan.linearRampToValueAtTime(0, t + slide); k.connect(p); p.connect(g); } else k.connect(g); o.start(t); o.stop(t + slide + 5); all.push(o); }); });
      // the light comes on
      [[5, .16], [9, .11], [12, .12], [17, .07], [21, .05]].forEach(([n, a], i) => this.note(t + slide + i * .055, hz(n + 12), 2.2, a, this.bus((i - 2) * .22, .35, t), { slide: .985, fall: 1, vib: .003 }));
      return () => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, .08); all.forEach(o => { try { o.stop(n + .5); } catch (e) { /* already stopped */ } }); };
    }
    /* blocked: the same note against itself, upside down. It cancels, and there is silence */
    silence() {
      if (!this.ready) return; const c = this.c, t = c.currentTime + .01, g = c.createGain(); g.connect(this.dry); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .04); g.gain.setValueAtTime(.34, t + .8);
      const a = c.createOscillator(), up = c.createGain(), down = c.createGain(); a.frequency.value = hz(5); up.gain.value = 1; down.gain.setValueAtTime(0, t + .15); down.gain.linearRampToValueAtTime(-1, t + .75); a.connect(up); a.connect(down); up.connect(g); down.connect(g); a.start(t); a.stop(t + .95);
    }
  }
  E.Sound = Sound; E.sound = new Sound();
})();
