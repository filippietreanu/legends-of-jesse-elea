// Talking to each other while you play together. The sound goes straight from one device to the other: nothing is recorded or
// kept. Your microphone is off until you turn it on. Tap the button (or N) to keep it on, or hold it and talk like a walkie-talkie.
import { input } from './input.js';

const MIC = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } };
const level = (an, buf) => { an.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; } return Math.sqrt(s / buf.length); };

export class Voice {
  constructor(g, net) { this.g = g; this.net = net; this.on = false; this.busy = false; this.links = new Map(); this.stream = null; this.track = null; this.els = []; this.buf = new Uint8Array(256); this.meT = 0; this.t = 0; this.held = false; this.downAt = 0; this.wasOn = false; this.offT = null; this.seq = Math.floor(Math.random() * 1e6); this.nKey = false; }
  get supported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.RTCPeerConnection); }
  get anyone() { if (this.on) return true; for (const r of this.net.remotes.values()) if (r.mic) return true; return false; }
  changed() { this.g.voiceKey = (this.g.voiceKey || 0) + 1; if (this.net.onChange) this.net.onChange(); this.paint(); }
  paint() { const st = this.on ? (this.meT > 0 ? 'talk' : 'on') : 'off'; if (st === this._st) return; this._st = st; document.body.dataset.mic = st; document.querySelectorAll('[data-mic-label]').forEach((e) => { e.textContent = st === 'off' ? 'Talk' : 'Mic on'; }); }
  // phones only let a page make sound that began inside a tap: the players for our friends' voices are started here, silently
  unlock() {
    this.g.audio.init(); if (this.els.length) return; const c = this.g.audio.ctx;
    for (let i = 0; i < 3; i++) { const a = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.setAttribute('playsinline', ''); a.style.display = 'none'; document.body.appendChild(a); this.els.push(a); try { if (c) { a.srcObject = c.createMediaStreamDestination().stream; const p = a.play(); if (p) p.catch(() => {}); } } catch (e) { /* it will start with the next tap */ } }
  }
  // ---------------------------------------------------------------- the button
  press() { if (this.held) return; this.held = true; this.downAt = performance.now(); this.wasOn = this.on; this.unlock(); if (!this.on) this.turn(true); }
  release() { if (!this.held) return; this.held = false; const long = performance.now() - this.downAt > 420; if (this.wasOn || long) this.turn(false, long); }
  async turn(on, soon) {
    const g = this.g, net = this.net; if (!net.role || this.busy) { this.want = on; return; } if (on === this.on) return; if (on && !this.supported) { g.ui.toast('This browser can\'t use the microphone. Try Chrome or Safari.', 'fail'); return; }
    clearTimeout(this.offT);
    if (on) {
      if (!this.stream || !this.stream.active) {
        const t0 = performance.now(); this.busy = true; let asks = true; try { asks = (await navigator.permissions.query({ name: 'microphone' })).state !== 'granted'; } catch (e) { /* some browsers won't say */ } try { this.stream = await navigator.mediaDevices.getUserMedia(MIC); } catch (e) { this.busy = false; this.stream = null; const no = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError'); g.ui.toast(no ? 'The microphone is blocked. Allow it for this page in your browser settings, then try again.' : e && e.name === 'NotFoundError' ? 'No microphone found on this device.' : 'The microphone didn\'t start. Is another app using it?', 'fail'); this.changed(); return; }
        this.busy = false; if (asks && performance.now() - t0 > 700) this.want = undefined; /* you let go to answer the browser's question: that still means on */ this.track = this.stream.getAudioTracks()[0]; const tk = this.track; tk.onended = () => { if (this.track === tk && this.on) this.turn(false); }; this.meter();
      }
      if (this.want === false) { this.want = undefined; if (!this.held) { this.stopMic(); return; } } this.want = undefined; this.on = true; this.track.enabled = true; g.audio.sfx('open');
    } else { this.on = false; if (this.track) this.track.enabled = false; this.offT = setTimeout(() => { if (!this.on) this.stopMic(); }, soon ? 15000 : 400); g.audio.sfx('close'); }
    if (g.audio.ctx && g.audio.ctx.state !== 'running') g.audio.ctx.resume().catch(() => {});
    for (const L of this.links.values()) this.give(L); if (this.on) for (const id of net.remotes.keys()) this.connect(id); net.sayMic(this.on); this.changed();
  }
  stopMic() { if (this.stream) for (const t of this.stream.getTracks()) t.stop(); this.stream = null; this.track = null; if (this.src) { try { this.src.disconnect(); } catch (e) { /* gone already */ } this.src = null; } this.an = null; }
  meter() { const c = this.g.audio.ctx; this.an = null; if (!c || !this.stream) return; try { this.src = c.createMediaStreamSource(this.stream); this.an = c.createAnalyser(); this.an.fftSize = 256; this.src.connect(this.an); } catch (e) { this.an = null; } }
  give(L) { if (L.tx) L.tx.sender.replaceTrack(this.on ? this.track : null).catch(() => {}); }
  // ---------------------------------------------------------------- a line to each friend: the player with the lowest number always makes the call
  connect(id) { const L = this.links.get(id); if (L && !['failed', 'closed', 'disconnected'].includes(L.pc.connectionState)) return; if (this.net.myId < id) this.call(id); else this.net.sendVoice(id, { want: 1 }); }
  make(id, a) {
    this.close(id); const pc = new RTCPeerConnection({ iceServers: this.net.ice, bundlePolicy: 'max-bundle' }); const L = { id, a, pc, q: [], ready: false, tx: null, an: null, talkT: 0 };
    pc.onicecandidate = (e) => { if (e.candidate) this.net.sendVoice(id, { a, c: e.candidate.toJSON ? e.candidate.toJSON() : { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); };
    pc.ontrack = (e) => this.play(L, e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]));
    pc.onconnectionstatechange = () => { if (this.links.get(id) !== L) return; if (pc.connectionState === 'failed') { this.close(id); setTimeout(() => { if (this.anyone && this.net.remotes.has(id)) this.connect(id); }, 1200); } this.changed(); };
    this.links.set(id, L); return L;
  }
  async call(id) { try { const a = ++this.seq, L = this.make(id, a); L.tx = L.pc.addTransceiver('audio', { direction: 'sendrecv' }); this.give(L); await L.pc.setLocalDescription(await L.pc.createOffer()); if (this.links.get(id) === L) this.net.sendVoice(id, { a, s: { type: 'offer', sdp: L.pc.localDescription.sdp } }); } catch (e) { console.warn('voice', e); } }
  async onSignal(id, d) {
    if (!d || !this.net.remotes.has(id) || !this.supported) return; let L = this.links.get(id);
    try {
      if (d.want) { if (this.net.myId < id && (!L || L.pc.connectionState !== 'connected')) await this.call(id); return; }
      if (d.s && d.s.type === 'offer') { L = this.make(id, d.a); await L.pc.setRemoteDescription(d.s); L.tx = L.pc.getTransceivers()[0]; if (L.tx) L.tx.direction = 'sendrecv'; this.give(L); await L.pc.setLocalDescription(await L.pc.createAnswer()); this.net.sendVoice(id, { a: d.a, s: { type: 'answer', sdp: L.pc.localDescription.sdp } }); }
      else if (!L || L.a !== d.a) return; else if (d.s) await L.pc.setRemoteDescription(d.s); else if (d.c) { if (L.ready) await L.pc.addIceCandidate(d.c).catch(() => {}); else L.q.push(d.c); return; }
      L.ready = true; for (const c of L.q.splice(0)) await L.pc.addIceCandidate(c).catch(() => {});
    } catch (e) { console.warn('voice', e); }
  }
  play(L, stream) {
    this.unlock(); let el = L.el || this.els.find((a) => !a.dataset.used); if (!el) { el = document.createElement('audio'); el.autoplay = true; el.playsInline = true; el.style.display = 'none'; document.body.appendChild(el); this.els.push(el); } el.dataset.used = '1'; L.el = el; el.srcObject = stream; el.muted = false; el.volume = Math.min(1, this.g.settings.voice ?? 1);
    const c = this.g.audio.ctx; let gain = null; try { if (c) { const src = c.createMediaStreamSource(stream); L.an = c.createAnalyser(); L.an.fftSize = 256; src.connect(L.an); gain = c.createGain(); gain.gain.value = 0; src.connect(gain); gain.connect(c.destination); L.src = src; L.gain = gain; } } catch (e) { L.an = null; }
    // if the browser won't start the player by itself, the voice goes out through the game's own sound instead
    const p = el.play(); if (p) p.catch(() => { if (gain) { el.muted = true; gain.gain.value = this.g.settings.voice ?? 1; el.play().catch(() => {}); } });
  }
  setVolume(v) { for (const L of this.links.values()) { if (L.el) L.el.volume = Math.min(1, v); if (L.gain && L.gain.gain.value > 0) L.gain.gain.value = v; } }
  close(id) { const L = this.links.get(id); if (!L) return; this.links.delete(id); try { L.pc.onconnectionstatechange = L.pc.ontrack = L.pc.onicecandidate = null; L.pc.close(); } catch (e) { /* already closed */ } try { if (L.src) L.src.disconnect(); if (L.gain) L.gain.disconnect(); } catch (e) { /* gone already */ } if (L.el) { L.el.srcObject = null; delete L.el.dataset.used; } const r = this.net.remotes.get(id); if (r) r.talk = 0; }
  stop() { for (const id of [...this.links.keys()]) this.close(id); clearTimeout(this.offT); this.on = false; this.held = false; this.stopMic(); this.g.audio.duck && this.g.audio.duck(1); this.changed(); }
  // ---------------------------------------------------------------- who is talking (for the little signs), and quieter music meanwhile
  tick(dt) {
    const k = input.keys.has('KeyN'); if (k !== this.nKey) { this.nKey = k; if (k) this.press(); else this.release(); }
    this.t -= dt; if (this.t > 0) return; this.t = 0.1; let any = false;
    for (const [id, L] of this.links) { const r = this.net.remotes.get(id); if (!r) { this.close(id); continue; } if (L.an && r.mic && level(L.an, this.buf) > 0.025) L.talkT = 4; else if (L.talkT > 0) L.talkT--; r.talk = r.mic && L.talkT > 0 ? 1 : 0; if (r.talk) any = true; }
    const me = this.on && this.an && level(this.an, this.buf) > 0.03; this.meT = me ? 4 : Math.max(0, this.meT - 1); this.paint(); if (this.g.audio.duck) this.g.audio.duck(any ? 0.3 : this.on && this.meT > 0 ? 0.55 : 1);
  }
}
