/* Orkali: the water.
   One equation draws everything. Each call is a wave: amplitude x rings. The waves are added,
   and colour appears only where the sum is louder than a threshold (the "threshold of hearing").
   - A call alone gets thinner with distance and dies in the dark.
   - Where two calls overlap they are heard again: the patches between two people exist
     only because both are calling.
   Safety for people who are sensitive to stripes: rings are broad (under 1 cycle per degree of vision),
   the rings themselves drift slowly, and what travels fast is only the front that reveals them.
   After a call the water comes to rest and the loop stops. */
(function () {
  const E = window.Echo = window.Echo || {};
  const N = 4;

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#extension GL_OES_standard_derivatives : enable
precision highp float;
#define TAU 6.2831853
#define PI 3.14159265
uniform vec2 uRes; uniform float uPx, uT, uSoft;
uniform vec4 uP[${N}];   // x, y, mouth radius, ring spacing
uniform vec4 uA[${N}];   // loudness, reach, drift, front
uniform vec4 uB[${N}];   // three beats travelling out (radius), their strength
uniform vec4 uD[${N}];   // rhythm: every 2nd, every 3rd, swing, ring number at the mouth
uniform vec4 uM[${N}];   // mark: type, count, turn, depth
uniform vec4 uQ[4];      // quiet boxes: centre, half size
uniform vec2 uQs;        // quiet: from, to
uniform vec4 uN[2];      // around each person (voices 0-1, then 2-3): x, y, pure up to, mixed from
uniform vec2 uHere;      // how present each of them is: a silent person lets the other's call through
uniform vec4 uLens; uniform vec4 uLensS;  // the opening: centre, half size | squareness, open, window, lens metric
uniform vec3 uInk, uInkB, uInkC, uSea, uSea0; uniform vec3 uFlood;   // your rings, theirs, both at once, the ground, the ground before, and how far the new one has spread

float tri(float x){ return abs(fract(x) - .5) * 4. - 1.; }

uniform vec4 uLean;                       // the opening is a patch, not a box: taper along x, taper along y, sine and cosine of its lean
float lensD(vec2 p){
  vec2 o = p - uLens.xy; o = vec2(o.x * uLean.w + o.y * uLean.z, o.y * uLean.w - o.x * uLean.z) / max(uLens.zw, vec2(1.));
  vec2 q = abs(o * vec2(1. + uLean.y * clamp(o.y, -1.6, 1.6), 1. + uLean.x * clamp(o.x, -1.6, 1.6)));
  float n = uLensS.x;
  float f = max(pow(pow(q.x, n) + pow(q.y, n), 1. / n), .15);
  vec2 g = pow(max(q, vec2(1e-4)), vec2(n - 1.)) * pow(f, 1. - n) / max(uLens.zw, vec2(1.));   // slope, so that rings keep an even distance on every side
  return (f - 1.) / max(length(g), 1e-5);
}

uniform vec4 uSign;                       // the mark of Orkali: centre, radius, how much of it (0 water, 1 mark)
/* a patch is where two circles overlap, with round tips. a, b: the circles, u, v: the tips, t: tip radius */
float patchD(vec2 p, vec3 a, vec3 b, vec2 u, vec2 v, float t){
  vec2 da = p - a.xy, db = p - b.xy; float la = length(da), lb = length(db), ra = a.z - t, rb = b.z - t;
  if (distance(a.xy + da / la * ra, b.xy) <= rb && la - ra >= lb - rb) return la - a.z;
  if (distance(b.xy + db / lb * rb, a.xy) <= ra) return lb - b.z;
  return max(la - ra, lb - rb) < 0. ? max(la - a.z, lb - b.z) : min(distance(p, u), distance(p, v)) - t;
}
float signD(vec2 p){
  float r = length(p);
  return min(abs(r - .93) - .07, min(patchD(p, vec3(-0.1366, 0.0421, 0.5043), vec3(-0.5952, 0.2368, 0.6040), vec2(-0.4192, -0.2033), vec2(-0.1564, 0.4159), 0.130), patchD(p, vec3(0.2318, -0.1490, 0.3817), vec3(0.6023, -0.2766, 0.4601), vec2(0.2753, -0.4273), vec2(0.4375, 0.0436), 0.100)));
}

vec2 wave(vec4 P, vec4 A, vec4 B, vec4 D, vec4 M, vec2 p, float ld){
  vec2 v = p - P.xy;
  float r = mix(length(v), ld + min(uLens.z, uLens.w), uLensS.w);
  float u = (r - A.z) / P.w, m = 1., t = M.x;
  float a = A.x * exp(-r / A.y) * smoothstep(P.z - 1., P.z + P.w * .3, r) * smoothstep(A.w, A.w - P.w * 1.5, r);
  vec3 z = (vec3(r) - B.xyz) / (P.w * 1.1);
  a *= 1. + B.w * dot(exp(-z * z), vec3(1.));
  if (t > .5) {
    float near = M.w * (1. - smoothstep(P.w * 2.4, P.w * 5.2, r - P.z));          // you read a person's marks close to them; in the space between two people only the rhythm is left
    float th = atan(v.y, v.x) + M.z, deep = M.w * smoothstep(P.w * .2, P.w * 1.6, r);
    float q = th * M.y;                                                         // marks that bend a ring: same count on every ring, so they line up
    float row = floor(u + .5), len = TAU * max(row + D.w, .6), cu = cos(TAU * u), on = .5 + .5 * cu;   // marks that break a ring: every ring carries as many as fit, and nothing jumps between rings
    if (t < 1.5)      { float n = floor(len + .5); return vec2(a * mix(cu, (cu + mix(-1., cos(th * n + mod(row, 2.) * PI), on)) * .62, near), a); } // football: balls
    else if (t < 2.5) { u += deep * .20 * sin(q); }                             // music: a string that vibrates
    else if (t < 3.5) { u += min(deep, near) * .25 * clamp(sin(q) * r / M.y * .55, -1., 1.); } // gaming: steps
    else if (t < 4.5) { q = th * floor(len * .62 + .5); m = 1. - on * near * smoothstep(.60, .92, cos(q)) * 1.3; }   // films: perforations
    else if (t < 5.5) { q = th * floor(len * .30 + .5); m = 1. - on * near * smoothstep(-.10, .45, cos(q) * .5 + cos(q * 2.) * .7) * 1.25; } // travel: long, short
    else if (t < 6.5) { q = th * floor(len * 1.9 + .5); m = 1. - on * near * smoothstep(-.35, .5, cos(q)) * 1.1; }   // tech: ticks
    else if (t < 7.5) { u += deep * .34 * (abs(sin(q * .5)) - .6); }            // food: bites
    else              { u += deep * .26 * tri(q / TAU); }                       // studies: pages
  }
  u += D.z * sin(PI * u);
  float c = (cos(TAU * u) + D.x * cos(PI * u) + D.y * cos(TAU * u / 3.)) / (1. + .35 * (abs(D.x) + abs(D.y)));
  return vec2(a * c * m, a);
}

float quiet(vec2 p){
  float k = 1.;
  for (int i = 0; i < 4; i++) {
    if (uQ[i].z <= 0.) continue;
    vec2 q = abs(p - uQ[i].xy) - uQ[i].zw;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
    k *= smoothstep(uQs.x, uQs.y, d);
  }
  return k;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPx;
  float ld = uLensS.y > 0. ? lensD(p) : 1e4;
  vec2 s = vec2(0.), sa = vec2(0.), sb = vec2(0.);   // x: the sum of the waves, y: how loud it could be here
  float nearA = mix(1., smoothstep(uN[0].z, uN[0].w, distance(p, uN[0].xy)), uHere.x), nearB = mix(1., smoothstep(uN[1].z, uN[1].w, distance(p, uN[1].xy)), uHere.y);
  for (int i = 0; i < ${N}; i++) {
    if (uA[i].x > .001) { vec2 w = wave(uP[i], uA[i], uB[i], uD[i], uM[i], p, ld) * (i < 2 ? nearB : nearA); if (i < 2) sa += w; else sb += w; }
  }
  s = sa + sb; float who = sb.x - sa.x, both = min(sa.x, sb.x) - uT * .30;
  float isB = clamp(who / max(fwidth(who), 1e-5) + .5, 0., 1.), isC = clamp(both / max(fwidth(both), 1e-5) + .5, 0., 1.);
  if (uLensS.w > .5) { float ring = (ld + min(uLens.z, uLens.w) - uA[0].z) / uP[0].w + .5; isB = mod(floor(ring), 2.); isC = 0.; }   // in a call the rings take turns: yours, theirs
  s *= quiet(p); float f = s.x - uT, heard = smoothstep(1.06, 1.11, s.y / uT);   // no crumbs: what is barely audible stays dark
  if (uSign.w > 0.) { f = mix(f, clamp(-signD((p - uSign.xy) / uSign.z) * 9., -1.4, 1.2), uSign.w); heard = max(heard, smoothstep(.0, .35, uSign.w)); }   // both are level sets, so one melts into the other
  float e = f / clamp(fwidth(f), 1e-5, uSoft);
  float ink = clamp(e + .5, 0., 1.) * heard;
  float open = uLensS.y > 0. ? clamp(.5 - ld * uPx, 0., 1.) : 0.;
  vec3 white = mix(mix(uInk, uInkB, isB), uInkC, isC);
  float fd = uFlood.z - distance(p, uFlood.xy);
  vec3 col = mix(mix(uSea0, uSea, clamp(fd * uPx + .5, 0., 1.)), white, ink);
  float hole = max(open, ink * uLensS.z);
  gl_FragColor = vec4(col * (1. - hole), 1. - hole);
}`;

  function shader(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  /* A voice is one source of rings. Plain numbers, so anything can animate them. */
  function voice() {
    return { x: 0, y: 0, mouth: 0, gap: 100, loud: 0, reach: 500, drift: 0, front: 1e5, beats: [-1e4, -1e4, -1e4], beat: 0, two: 0, three: 0, swing: 0, mark: 0, count: 20, turn: 0, depth: 1 };
  }

  class Water {
    constructor(canvas, { dpr = 2, sea = [.020, .024, .028], ink = [.957, .961, .945] } = {}) {
      this.canvas = canvas; this.maxDpr = dpr; this.scale = 1;
      this.threshold = .45;
      this.voices = Array.from({ length: N }, voice);
      this.quiet = []; this.quietEdge = [6, 120]; this.pure = [[-9e4, -9e4, 0, 1], [-9e4, -9e4, 0, 1]]; this.here = [1, 1];
      this.lens = { x: 0, y: 0, rx: 1, ry: 1, n: 2.4, open: 0, window: 0, metric: 0, tx: 0, ty: 0, lean: 0 };
      this.sign = { x: 0, y: 0, r: 100, a: 0 };
      this.sea = sea; this.ink = ink; this.inkB = ink; this.inkC = ink; this.sea0 = sea; this.flood = { x: 0, y: 0, r: 1e5 }; this.w = 0; this.h = 0;
      const gl = this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
      this.ok = !!(gl && gl.getExtension('OES_standard_derivatives'));
      if (this.ok) this.setup();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; });
      canvas.addEventListener('webglcontextrestored', () => { this.gl.getExtension('OES_standard_derivatives'); this.setup(); this.ok = true; this.draw(); });
    }
    setup() {
      const gl = this.gl, p = this.prog = gl.createProgram();
      gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
      this.u = {}; for (const n of ['uRes', 'uPx', 'uT', 'uSoft', 'uHere', 'uP', 'uA', 'uB', 'uD', 'uM', 'uQ', 'uQs', 'uN', 'uLens', 'uLensS', 'uLean', 'uSign', 'uInk', 'uInkB', 'uInkC', 'uSea', 'uSea0', 'uFlood']) this.u[n] = gl.getUniformLocation(p, n);
      this.buf = { P: new Float32Array(N * 4), A: new Float32Array(N * 4), B: new Float32Array(N * 4), D: new Float32Array(N * 4), M: new Float32Array(N * 4), Q: new Float32Array(16) };
    }
    resize(w = this.canvas.clientWidth, h = this.canvas.clientHeight) {
      this.w = w; this.h = h;
      const px = this.px = Math.min(window.devicePixelRatio || 1, this.maxDpr) * this.scale * (E.quality || 1);
      const W = Math.max(1, Math.round(w * px)), H = Math.max(1, Math.round(h * px));
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    }
    draw() {
      if (!this.ok) return;
      const gl = this.gl, u = this.u, b = this.buf;
      this.voices.forEach((v, i) => {
        const k = i * 4;
        b.P[k] = v.x; b.P[k + 1] = v.y; b.P[k + 2] = v.mouth; b.P[k + 3] = v.gap;
        b.A[k] = v.loud; b.A[k + 1] = v.reach; b.A[k + 2] = v.drift; b.A[k + 3] = v.front;
        b.B[k] = v.beats[0]; b.B[k + 1] = v.beats[1]; b.B[k + 2] = v.beats[2]; b.B[k + 3] = v.beat;
        b.D[k] = v.two; b.D[k + 1] = v.three; b.D[k + 2] = v.swing; b.D[k + 3] = v.first;
        b.M[k] = v.mark; b.M[k + 1] = v.count; b.M[k + 2] = v.turn; b.M[k + 3] = v.depth;
      });
      b.Q.fill(0);
      this.quiet.slice(0, 4).forEach((q, i) => { b.Q[i * 4] = q.x; b.Q[i * 4 + 1] = q.y; b.Q[i * 4 + 2] = q.w; b.Q[i * 4 + 3] = q.h; });
      const L = this.lens;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height); gl.uniform1f(u.uPx, this.px); gl.uniform1f(u.uT, this.threshold); gl.uniform2f(u.uHere, this.here[0], this.here[1]);
      gl.uniform1f(u.uSoft, 14 / (Math.min(...this.voices.map(v => v.loud > 0 ? v.gap : 1e3)) * this.px)); // edges never softer than a pixel or so, even where a pattern jumps
      gl.uniform4fv(u.uP, b.P); gl.uniform4fv(u.uA, b.A); gl.uniform4fv(u.uB, b.B); gl.uniform4fv(u.uD, b.D); gl.uniform4fv(u.uM, b.M);
      gl.uniform4fv(u.uQ, b.Q); gl.uniform2f(u.uQs, this.quietEdge[0], this.quietEdge[1]); gl.uniform4fv(u.uN, new Float32Array(this.pure.flat()));
      gl.uniform4f(u.uLens, L.x, L.y, L.rx, L.ry); gl.uniform4f(u.uLensS, L.n, L.open, L.window, L.metric); gl.uniform4f(u.uLean, L.tx, L.ty, Math.sin(L.lean), Math.cos(L.lean)); const M = this.sign; gl.uniform4f(u.uSign, M.x, M.y, M.r, M.a);
      gl.uniform3fv(u.uInk, this.ink); gl.uniform3fv(u.uInkB, this.inkB); gl.uniform3fv(u.uInkC, this.inkC); gl.uniform3fv(u.uSea, this.sea); gl.uniform3fv(u.uSea0, this.sea0); gl.uniform3f(u.uFlood, this.flood.x, this.flood.y, this.flood.r);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  E.Water = Water; E.voice = voice;
})();
