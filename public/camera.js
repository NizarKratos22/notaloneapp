// The person's own voice and picture. With the camera off the browser never opens it, and an almost empty picture is sent in its place,
// so that the camera can be switched on later in the same call. In demo mode a drawn stand-in replaces the camera.
import { problem } from '/i18n.js';

let cam = null, pretend = false, seen = false, drawing = null; // cam: voice and picture together. seen: the picture comes from the camera. drawing: the clock of a drawn picture
const live = k => cam?.getTracks().find(t => t.kind === k)?.readyState === 'live';
export const camera = () => (cam && (seen ? live('video') : pretend || live('audio')) ? cam : null);
export const showing = () => !!camera() && seen;
let turn = 0, lost = () => {}; // turn: which start is the latest one
export const onCameraLost = f => { lost = f; };
export const isPretend = () => pretend;

// A phone's camera sees most in 4 to 3. Asked for a long narrow picture it cuts off the sides, and the face looks closer than it is.
const PHONE = matchMedia('(pointer: coarse)').matches, PICTURE = { facingMode: 'user', width: { ideal: PHONE ? 800 : 960 }, height: { ideal: PHONE ? 600 : 540 }, frameRate: { ideal: 24 } }, VOICE = { echoCancellation: true, noiseSuppression: true };
async function ask(video, audio) {
  if (!navigator.mediaDevices?.getUserMedia) throw problem('cam_none');
  const mine = turn; let s; try { s = await navigator.mediaDevices.getUserMedia({ video: video && PICTURE, audio: audio && VOICE }); }
  catch (e) { throw problem((video ? { NotAllowedError: 'cam_deny', NotFoundError: 'cam_missing', NotReadableError: 'cam_busy' } : { NotAllowedError: 'mic_deny', NotFoundError: 'mic_missing' })[e.name] ?? (video ? 'cam' : 'mic')); }
  if (mine !== turn) { s.getTracks().forEach(t => t.stop()); throw problem('cam'); } // signed out or left while the browser was asking
  for (const t of s.getTracks()) t.onended = () => { if (cam?.getTracks().includes(t)) lost(); };
  return s.getTracks();
}
export async function startCamera({ test = pretend, name = '', video = true } = {}) {
  if (camera() && test === pretend) return seen === video ? cam : change(video, name);
  stopCamera(); pretend = test;
  const got = test ? [] : await ask(video, true); if (test || !video) got.push(draw(video, name));
  seen = video; return cam = new MediaStream(got);
}
async function change(video, name) { // only the picture: the voice goes on
  const old = cam.getVideoTracks(), clock = drawing, next = pretend || !video ? draw(video, name) : (await ask(true, false))[0]; if (clock) clearInterval(clock); if (drawing === clock) drawing = null;
  const voice = cam.getAudioTracks(); seen = video; cam = new MediaStream([...voice, next]); old.forEach(t => t.stop()); return cam;
}
export function stopCamera() {
  turn++; if (!cam) return;
  clearInterval(drawing); drawing = null; const all = cam.getTracks(); cam = null; seen = false; all.forEach(t => t.stop());
}
export function photo(video) { // one still for the 18+ check
  if (!video.videoWidth) throw problem('cam_wait');
  const c = Object.assign(document.createElement('canvas'), { width: 640, height: Math.round(640 * video.videoHeight / video.videoWidth) });
  c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}
export function strip(shots) { // three photos of three moves, cut to the same upright size and joined into one picture
  const c = Object.assign(document.createElement('canvas'), { width: 480 * shots.length, height: 640 }), x = c.getContext('2d'); shots.forEach((s, i) => x.drawImage(s, 480 * i, 0)); return c.toDataURL('image/jpeg', .82);
}
export function still(video) { // one of them, from the middle of what the camera sees
  const { videoWidth: w, videoHeight: h } = video; if (!w) throw problem('cam_wait');
  const c = Object.assign(document.createElement('canvas'), { width: 480, height: 640 }), k = Math.min(w / 3, h / 4); c.getContext('2d').drawImage(video, (w - 3 * k) / 2, (h - 4 * k) / 2, 3 * k, 4 * k, 0, 0, 480, 640); return c;
}
function draw(person, name) { // a drawn person for trying Orkali, or the empty picture of a camera that is off
  const [w, h] = person ? [720, 960] : [160, 160], c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), hue = Math.random() * 360; let n = 0;
  const paint = person ? () => {
    const sway = Math.sin(n++ / 14) * 40;
    x.fillStyle = `hsl(${hue} 45% 30%)`; x.fillRect(0, 0, w, h);
    x.fillStyle = `hsl(${hue + 30} 60% 74%)`;
    x.beginPath(); x.arc(360 + sway, 400, 130, 0, 7); x.fill(); x.beginPath(); x.ellipse(360 + sway, 800, 260, 230, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = '600 44px sans-serif'; x.textAlign = 'center'; x.fillText(name, 360, 130);
  } : () => { x.fillStyle = n++ % 2 ? '#141a7a' : '#151b7b'; x.fillRect(0, 0, w, h); };
  paint(); drawing = setInterval(paint, person ? 66 : 500); return c.captureStream(person ? 15 : 2).getVideoTracks()[0];
}
