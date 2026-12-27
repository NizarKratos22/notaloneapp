/* Orkali: a stand-in for a live video: a lamp-lit room at night, completely out of focus, someone moving a little.
   One small WebGL canvas paints every room and is copied into plain 2D canvases.
   Only the first page uses it: in the app this is a real video. */
(function () {
  const E = window.Echo = window.Echo || {};
  const FS = `precision highp float;
uniform vec2 R, O; uniform float T, L, G; uniform vec3 wallA, wallB, lamp, cloth, hair, skin, night; uniform vec4 K; // K: lamp side, hair length, seed, zoom
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float blob(vec2 p, vec2 c, vec2 r, float s){ return smoothstep(1. + s, 1. - s, length((p - c) / r)); }
float disc(vec2 p, vec2 c, float r){ float d = length(p - c) / r; return smoothstep(1.12, .86, d) * (.72 + .5 * smoothstep(.45, .98, d)); }
float shoulder(float x){ return -.245 - .105 * smoothstep(.0, .44, x) - 1.05 * smoothstep(.27, .86, x); }   // neck, slope, shoulder, arm
void main(){
  vec2 p = (gl_FragCoord.xy - O - .5 * R) / min(R.x, R.y * .82) * K.w;
  float side = K.x, t = T;
  vec2 lp = vec2(.50 * side, .30);
  float dl = length((p - lp) * vec2(1., 1.1));
  // wall, washed by the lamp
  vec3 c = mix(wallB, wallA, smoothstep(-.9, .8, p.y + p.x * side * .35));
  c *= .30 + .35 * smoothstep(1.5, .1, dl);
  c += lamp * (.62 * exp(-dl * dl * 5.) + .16 * exp(-dl * 1.7));
  // a window with the night in it
  vec2 w = p - vec2(-.56 * side, .34); float win = smoothstep(.30, .20, abs(w.x)) * smoothstep(.44, .32, abs(w.y));
  vec3 n = night * (.45 + .4 * smoothstep(-.4, .4, w.y));
  c = mix(c, n, win * .92);
  c *= 1. - .5 * win * (smoothstep(.035, .0, abs(w.x)) + smoothstep(.04, .0, abs(w.y - .02)));
  // lights far away, out of focus
  for (int i = 0; i < 9; i++) {
    float f = float(i), s = f + K.z * 13.;
    vec2 q = vec2(mix(-.95, .95, h1(s + .3)), .62 - .30 * h1(s + 1.7) + .05 * sin(f * 1.3));
    if (i > 5) q = vec2(-.56 * side + (h1(s + 5.) - .5) * .36, .12 + h1(s + 6.) * .34);
    float r = mix(.045, .125, h1(s + 2.1));
    vec3 k = mix(lamp, mix(vec3(.98, .35, .34), vec3(.35, .82, .78), h1(s + 4.4)), .25 + .6 * h1(s + 3.3));
    c += k * disc(p, q, r) * (.20 + .22 * h1(s + 7.7)) * (.9 + .1 * sin(t * .7 + f * 2.));
  }
  // lamp: a shade that glows, brighter at the bottom
  vec2 q = p - lp; float shade = smoothstep(.22, .12, abs(q.x) / (1.18 - q.y * 1.5)) * smoothstep(.20, .12, abs(q.y));
  c = mix(c, lamp * (1.12 - q.y * 1.1) + .10, shade * .93);
  // the person, never still, never sharp
  vec2 sway = vec2(.016 * sin(t * .53) + .010 * sin(t * 1.07 + 1.), .007 * sin(t * .81));
  vec2 hd = vec2(-.04 * side, .045) + sway;
  float lean = .05 * sin(t * .37 + 2.);
  float lit = smoothstep(-.20, .20, (p.x - hd.x) * side);
  vec2 b = p - vec2(sway.x * .45, .006 * sin(t * 1.4)); float bx = abs(b.x);
  float line = shoulder(bx), fall = (shoulder(bx + .02) - shoulder(max(bx - .02, 0.))) / .04;
  float edge = (line - b.y) / sqrt(1. + fall * fall);
  float body = smoothstep(-.036, .044, edge);
  float neck = blob(p, hd + vec2(0., -.20), vec2(.092, .15), .3);
  vec3 coat = cloth * (.20 + .90 * smoothstep(-.34, .36, b.x * side) * smoothstep(-1.05, -.26, p.y)); coat *= 1. - .35 * smoothstep(.10, .0, abs(b.x)) * smoothstep(-.36, -.24, b.y);
  vec3 sk = skin * (.26 + .92 * lit);
  float longer = K.y;
  float back = max(blob(p, hd + vec2(0., .035), vec2(.205, .245), .20), longer * blob(p, hd + vec2(0., -.15), vec2(.215, .30), .22));
  vec3 hc = hair * (.45 + 1.1 * lit) + lamp * .10 * lit;
  c = mix(c, hc, back);
  c = mix(c, sk * .66, neck);
  c = mix(c, coat, body);
  vec2 fp = p - hd; fp.x += fp.y * lean;
  float face = blob(fp, vec2(.012 * side, -.03), vec2(.138, .182), .24);
  vec3 fc = sk;
  fc *= 1. - .20 * smoothstep(.10, .0, abs(fp.y - .005)) * smoothstep(.15, .03, abs(fp.x));   // brow, far out of focus
  fc *= 1. - .13 * smoothstep(.05, .0, abs(fp.y + .105)) * smoothstep(.08, .0, abs(fp.x));    // mouth, far out of focus
  fc += lamp * .13 * smoothstep(.02, .15, fp.x * side) * smoothstep(.2, 0., abs(fp.y + .02));
  c = mix(c, fc, face);
  c = mix(c, hc, blob(fp, vec2(-.02 * side, .155), vec2(.155, .085), .42) * .92);
  // room light on the shoulder edge
  c += lamp * .30 * body * smoothstep(.085, .0, edge) * smoothstep(-.05, .32, b.x * side);
  c *= 1. - .35 * smoothstep(.5, 1.25, length(p));
  c = c / (1. + max(max(c.r, c.g), c.b) * .32) * 1.22;
  c = mix(c, vec3(pow(dot(c, vec3(.30, .59, .11)), .92)) * vec3(1.0, 1.0, .985), G);   // your own view has no colour: colour is the other person
  c = mix(vec3(.018, .020, .024), c, L);
  c += (h2(gl_FragCoord.xy + fract(t) * 61.) - .5) * .028 * L;
  gl_FragColor = vec4(c, 1.);
}`;
  const ROOMS = [ // wall top, wall bottom, lamp, cloth, hair, skin, night; lamp side, long hair
    { a: [.20, .43, .38], b: [.05, .15, .17], lamp: [1, .66, .36], cloth: [.80, .30, .24], hair: [.07, .045, .04], skin: [.82, .55, .41], night: [.10, .16, .42], side: 1, long: 1 },
    { a: [.55, .26, .30], b: [.20, .07, .13], lamp: [1, .74, .46], cloth: [.18, .36, .42], hair: [.05, .04, .045], skin: [.74, .49, .36], night: [.07, .20, .38], side: -1, long: 0 },
    { a: [.30, .34, .56], b: [.08, .08, .20], lamp: [1, .62, .42], cloth: [.86, .72, .46], hair: [.10, .06, .04], skin: [.86, .60, .47], night: [.05, .14, .30], side: 1, long: 0 },
    { a: [.60, .42, .22], b: [.22, .10, .08], lamp: [1, .80, .52], cloth: [.26, .30, .50], hair: [.06, .04, .05], skin: [.78, .52, .38], night: [.12, .12, .36], side: -1, long: 1 },
  ];
  let gl, prog, u, pad, bad = false;
  function setup() {
    pad = document.createElement('canvas'); gl = pad.getContext('webgl', { antialias: false, depth: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    if (!gl) { bad = true; return; }
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ["R", "O", "T", "L", "G", 'wallA', 'wallB', 'lamp', 'cloth', 'hair', 'skin', 'night', 'K']) u[n] = gl.getUniformLocation(prog, n);
  }
  /* small on purpose: it is out of focus, so 1 pixel here covers several on screen */
  class Room {
    constructor(canvas, { who = 0, size = 220, zoom = 1.25, grey = 0 } = {}) { this.grey = grey; this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.size = size; this.zoom = zoom; this.light = 1; this.t = who * 7.3; this.who = who; this.seen = true; this.awake = 0; if (!gl && !bad) setup(); this.fit(); }
    get look() { return ROOMS[((this.who % ROOMS.length) + ROOMS.length) % ROOMS.length]; }
    get rgb() { return this.look.lamp; }
    fit() { const w = this.c.clientWidth || 1, h = this.c.clientHeight || 1, k = this.size / Math.min(w, h); const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } }
    draw(dt = 0) {
      this.t += dt; const { width: W, height: H } = this.c, k = this.look;
      if (bad) { this.x.fillStyle = `rgb(${k.a.map(v => v * 160 * this.light | 0)})`; this.x.fillRect(0, 0, W, H); return; }
      if (pad.width < W || pad.height < H) { pad.width = Math.max(pad.width, W); pad.height = Math.max(pad.height, H); }
      gl.viewport(0, pad.height - H, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, pad.height - H, W, H);
      gl.uniform2f(u.R, W, H); gl.uniform2f(u.O, 0, pad.height - H); gl.uniform1f(u.T, this.t); gl.uniform1f(u.L, this.light); gl.uniform1f(u.G, this.grey); gl.uniform3fv(u.wallA, k.a); gl.uniform3fv(u.wallB, k.b); gl.uniform3fv(u.lamp, k.lamp); gl.uniform3fv(u.cloth, k.cloth); gl.uniform3fv(u.hair, k.hair); gl.uniform3fv(u.skin, k.skin); gl.uniform3fv(u.night, k.night); gl.uniform4f(u.K, k.side, k.long, this.who % 97, this.zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3); this.x.drawImage(pad, 0, 0, W, H, 0, 0, W, H);
    }
  }
  E.Room = Room;
})();
