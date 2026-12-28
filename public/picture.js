// Cutting a round picture out of any photo: move it with a finger, make it larger with two fingers, the wheel or the slider.
import { problem } from '/i18n.js';
const SIDE = 512, MOST = 6, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const load = file => new Promise((ok, no) => { // as an image element, because that also turns photos the right way round
  const bad = () => no(problem('picture')); if (!file || file.size > 4e7) return bad();
  const r = new FileReader(); r.onerror = bad; r.onload = () => { const i = new Image(); i.onerror = bad; i.onload = () => (i.naturalWidth > 1 && i.naturalHeight > 1 ? ok(i) : bad()); i.src = r.result; }; r.readAsDataURL(file);
});
// Returns the function that hands over the cut picture. Everything else that hides in a photo file, such as the place, stays behind.
export function cutter(canvas, slider, img) {
  const w = img.naturalWidth, h = img.naturalHeight, x = canvas.getContext('2d'), least = SIDE / Math.min(w, h); canvas.width = canvas.height = SIDE; x.imageSmoothingQuality = 'high';
  let k = least, left = (SIDE - w * k) / 2, top = (SIDE - h * k) * .3; // in a tall photo the face is usually above the middle
  const draw = () => { left = clamp(left, SIDE - w * k, 0); top = clamp(top, SIDE - h * k, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, SIDE, SIDE); x.drawImage(img, left, top, w * k, h * k); slider.value = Math.log2(k / least); };
  const zoom = (to, cx = SIDE / 2, cy = SIDE / 2) => { const n = clamp(to, least, least * MOST); left = cx - (cx - left) * n / k; top = cy - (cy - top) * n / k; k = n; draw(); };
  slider.min = 0; slider.max = Math.log2(MOST); slider.step = .01; slider.oninput = () => zoom(least * 2 ** slider.value);
  const at = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * SIDE / r.width, y: (e.clientY - r.top) * SIDE / r.height }; }, hands = new Map();
  const grip = () => { const [a, b] = hands.values(); return { x: b ? (a.x + b.x) / 2 : a.x, y: b ? (a.y + b.y) / 2 : a.y, d: b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 0 }; };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); if (hands.size < 2) hands.set(e.pointerId, at(e)); };
  canvas.onpointermove = e => { if (!hands.has(e.pointerId)) return; const a = grip(); hands.set(e.pointerId, at(e)); const b = grip(); left += b.x - a.x; top += b.y - a.y; b.d ? zoom(k * b.d / a.d, b.x, b.y) : draw(); };
  canvas.onpointerup = canvas.onpointercancel = e => hands.delete(e.pointerId);
  canvas.onwheel = e => { e.preventDefault(); const p = at(e); zoom(k * Math.exp(-e.deltaY / 400), p.x, p.y); };
  canvas.onkeydown = e => { const [dx, dy] = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key] ?? []; if (dx === undefined) return; e.preventDefault(); left += dx; top += dy; draw(); };
  draw(); return () => canvas.toDataURL('image/jpeg', .82);
}
