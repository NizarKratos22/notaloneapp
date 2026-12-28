// One video call between two people. The server only passes the first messages along; picture and sound go directly.
import { say } from '/net.js';

const GIVE_UP = 20000; // a call that has not connected by then is not going to
export function startCall({ room, caller, ice, relay, stream, onVideo, onLive, onLost }) {
  const pc = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: relay ? 'relay' : 'all' });
  const early = []; // routes that arrive before the description they belong to
  let queue = Promise.resolve(), over = false;
  const out = data => say({ t: 'signal', room, data });
  const lost = () => { if (over) return; close(); onLost(); };
  const timer = setTimeout(lost, GIVE_UP);
  function close() { if (over) return; over = true; clearTimeout(timer); pc.close(); }

  pc.onicecandidate = e => e.candidate && out({ ice: e.candidate });
  pc.ontrack = e => { if (!over) onVideo(e.streams[0]); };
  pc.onconnectionstatechange = () => {
    if (over) return;
    if (pc.connectionState === 'connected') { clearTimeout(timer); say({ t: 'live', room }); onLive(); voiceFirst(); }
    if (pc.connectionState === 'failed') lost();
  };
  stream.getTracks().forEach(t => pc.addTrack(t, stream));
  // The voice comes first. A heavy picture keeps a phone and its line busy, and the voice then waits behind it.
  function voiceFirst() {
    for (const s of pc.getSenders()) {
      const p = s.getParameters(), e = p.encodings?.[0]; if (!e || !s.track) continue;
      const voice = s.track.kind === 'audio'; e.priority = e.networkPriority = voice ? 'high' : 'low'; if (!voice) e.maxBitrate = 1e6;
      s.setParameters(p).catch(() => {}); // a browser that cannot do this calls as before
    }
  }

  async function take(d) {
    if (over || !d) return;
    if (d.sdp) {
      await pc.setRemoteDescription(d.sdp);
      for (const i of early.splice(0)) await pc.addIceCandidate(i).catch(() => {}); // one bad road does not close the others
      if (d.sdp.type === 'offer') { await pc.setLocalDescription(); out({ sdp: pc.localDescription }); }
    } else if (d.ice) pc.remoteDescription ? await pc.addIceCandidate(d.ice) : early.push(d.ice);
  }
  const inOrder = f => { queue = queue.then(f).catch(e => { if (!over) console.error(e); }); };
  if (caller) inOrder(async () => { await pc.setLocalDescription(); out({ sdp: pc.localDescription }); });
  const swap = s => s.getTracks().forEach(t => pc.getSenders().find(x => x.track?.kind === t.kind)?.replaceTrack(t)); // after the camera had to be restarted
  // How loud each of the two is right now, from 0 to 1. Only asked while a camera is off.
  async function loud(end, type) {
    if (!end) return 0; const now = end.getSynchronizationSources?.()[0]?.audioLevel; if (now !== undefined) return now;
    for (const r of (await end.getStats()).values()) if (r.type === type && r.audioLevel !== undefined) return r.audioLevel; return 0;
  }
  const levels = () => { const voice = x => x.track?.kind === 'audio'; return over ? [0, 0] : Promise.all([loud(pc.getReceivers().find(voice), 'inbound-rtp'), loud(pc.getSenders().find(voice), 'media-source')]).catch(() => [0, 0]); };
  return { room, close, swap, levels, signal: d => inOrder(() => take(d)) };
}
