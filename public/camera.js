// The person's own camera, or a drawn stand-in for trying Orkali without one (demo mode only).
import { problem } from '/i18n.js';

let cam = null, pretend = false;
export const camera = () => (cam?.active && cam.getVideoTracks()[0]?.readyState !== 'ended' ? cam : null); // sound alone is not enough
let turn = 0, lost = () => {}; // turn: which start is the latest one
export const onCameraLost = f => { lost = f; };
export const isPretend = () => pretend;

export async function startCamera({ test = pretend, name = '' } = {}) {
  if (camera() && test === pretend) return cam;
  stopCamera(); pretend = test; const mine = turn;
  if (test) return cam = drawn(name);
  if (!navigator.mediaDevices?.getUserMedia) throw problem('cam_none');
  let s; try {
    s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 24 } }, audio: { echoCancellation: true, noiseSuppression: true },
    });
  } catch (e) { throw problem({ NotAllowedError: 'cam_deny', NotFoundError: 'cam_missing', NotReadableError: 'cam_busy' }[e.name] ?? 'cam'); }
  if (mine !== turn) { s.getTracks().forEach(t => t.stop()); throw problem('cam'); } // signed out or left while the browser was asking
  s.getVideoTracks()[0].onended = () => cam === s && lost(); return cam = s;
}
export function stopCamera() {
  turn++; if (!cam) return;
  clearInterval(cam.stopDraw); cam.getTracks().forEach(t => t.stop()); cam = null;
}
export function photo(video) { // one still for the 18+ check
  if (!video.videoWidth) throw problem('cam_wait');
  const c = Object.assign(document.createElement('canvas'), { width: 640, height: Math.round(640 * video.videoHeight / video.videoWidth) });
  c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}
function drawn(name) {
  const c = Object.assign(document.createElement('canvas'), { width: 720, height: 960 }), x = c.getContext('2d'), hue = Math.random() * 360;
  let n = 0;
  const draw = () => {
    const sway = Math.sin(n++ / 14) * 40;
    x.fillStyle = `hsl(${hue} 45% 30%)`; x.fillRect(0, 0, 720, 960);
    x.fillStyle = `hsl(${hue + 30} 60% 74%)`;
    x.beginPath(); x.arc(360 + sway, 400, 130, 0, 7); x.fill(); x.beginPath(); x.ellipse(360 + sway, 800, 260, 230, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = '600 44px sans-serif'; x.textAlign = 'center'; x.fillText(name, 360, 130);
  };
  draw();
  const s = c.captureStream(15); s.stopDraw = setInterval(draw, 66); return s;
}
