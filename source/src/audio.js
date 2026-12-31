// Procedural audio: synthesized SFX, creature cries, ambience and generative music
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// engine voices: [base pitch Hz, noise band Hz, noise level] (boats burble and slosh, jet skis whine and spray)
const ENGINES = { kart: [60, 900, 0.3], heli: [38, 320, 0.9], plane: [80, 900, 0.3], boat: [46, 650, 0.55], jetski: [88, 1500, 0.5], jet: [70, 2100, 1.15], tank: [31, 210, 1.1], fighter: [64, 2300, 1.2], racer: [104, 2600, 0.42], crosser: [92, 1500, 0.4], motorbike: [70, 1200, 0.4] };
export class Audio {
  constructor() { this.ctx = null; this.vol = { master: 0.8, music: 0.45, sfx: 0.8 }; this.mode = 'title'; this.beat = 0; this.next = 0; this.started = false; this.ambT = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.vol.master;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; this.master.connect(comp); comp.connect(c.destination);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.vol.sfx; this.sfxBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.vol.music; this.musicBus.connect(this.master);
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(2.8, 2.6); const vg = c.createGain(); vg.gain.value = 0.55; this.verb.connect(vg); vg.connect(this.master);
    this.delay = c.createDelay(1); this.delay.delayTime.value = 0.357; const fb = c.createGain(); fb.gain.value = 0.32; this.delay.connect(fb); fb.connect(this.delay); const dl = c.createGain(); dl.gain.value = 0.5; this.delay.connect(dl); dl.connect(this.verb); dl.connect(this.musicBus);
    const len = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, len, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.next = c.currentTime + 0.1; this.started = true;
    this.timer = setInterval(() => this.schedule(), 30);
    this.startAmbience();
  }
  impulse(sec, decay) { const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; }
  // quieter music while someone is talking
  duck(k) { if (!this.ctx || k === this.ducked) return; this.ducked = k; this.musicBus.gain.setTargetAtTime(this.vol.music * k, this.ctx.currentTime, 0.18); }
  setVolume(k, v) { this.vol[k] = v; if (!this.ctx) return; if (k === 'music') v *= this.ducked ?? 1; ({ master: this.master, music: this.musicBus, sfx: this.sfxBus })[k].gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  tone(f, t, dur, o = {}) {
    const c = this.ctx; if (!c) return; const osc = c.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.glide || dur));
    if (o.detune) osc.detune.value = o.detune;
    const g = c.createGain(); const v = o.vol ?? 0.2, a = o.a ?? 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (o.vib) { const l = c.createOscillator(); l.frequency.value = o.vib; const lg = c.createGain(); lg.gain.value = o.vibAmt || f * 0.02; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
    if (o.fm) { const mo = c.createOscillator(); mo.frequency.value = f * o.fm; const mg = c.createGain(); mg.gain.setValueAtTime(f * (o.fmAmt || 1.5), t); mg.gain.exponentialRampToValueAtTime(f * 0.05 + 1, t + dur); mo.connect(mg); mg.connect(osc.frequency); mo.start(t); mo.stop(t + dur + 0.05); }
    if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 0.7; node.connect(fl); node = fl; }
    node.connect(g);
    g.connect(o.dest || this.sfxBus); if (o.verb) { const s = c.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(this.verb); } if (o.echo) { const s = c.createGain(); s.gain.value = o.echo; g.connect(s); s.connect(this.delay); }
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(t, dur, o = {}) {
    const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + dur); f.Q.value = o.q || 0.8;
    const g = c.createGain(); const v = o.vol ?? 0.2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.dest || this.sfxBus); if (o.verb) { const q = c.createGain(); q.gain.value = o.verb; g.connect(q); q.connect(this.verb); }
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  // any sound somewhere in the world: quieter further away (nothing beyond far), and from the side it comes from
  near(name, at, vol = 1, p = 1, far = 60) {
    if (!this.ctx) return; const c = this.ctx, E = this.ear, dx = E ? at.x - E.x : 0, dz = E ? at.z - E.z : 0, d = Math.hypot(dx, dz), L = Math.pow(Math.max(0, 1 - d / far), 1.5) * vol; if (L < 0.015) return; const g = c.createGain(), v = c.createGain(), bus = this.sfxBus, verb = this.verb; g.gain.value = L; v.gain.value = L; let pan = null; if (c.createStereoPanner && E && d > 1.5) { const y = this.earYaw || 0; pan = c.createStereoPanner(); pan.pan.value = Math.max(-0.75, Math.min(0.75, ((dx * Math.cos(y) - dz * Math.sin(y)) / d) * 0.75)); g.connect(pan); pan.connect(bus); } else g.connect(bus); v.connect(verb);
    this.sfxBus = g; this.verb = v; try { this.sfx(name, p); } finally { this.sfxBus = bus; this.verb = verb; } setTimeout(() => { g.disconnect(); v.disconnect(); if (pan) pan.disconnect(); }, 5000);
  }
  // at: where it happens (then it is quieter further away)
  sfx(name, p = 1, at = null) {
    if (!this.ctx) return; const t = this.now, L = at && this.ear ? Math.max(0, 1 - Math.hypot(at.x - this.ear.x, at.z - this.ear.z) / 62) : 1; if (L <= 0.01) return;
    switch (name) {
      case 'click': this.tone(880, t, 0.06, { vol: 0.08, type: 'triangle' }); break;
      case 'hover': this.tone(1320, t, 0.04, { vol: 0.03 }); break;
      case 'open': this.tone(520, t, 0.12, { vol: 0.07, to: 780 }); this.tone(780, t + 0.05, 0.14, { vol: 0.05, type: 'triangle' }); break;
      case 'close': this.tone(700, t, 0.1, { vol: 0.06, to: 460 }); break;
      case 'throw': this.noise(t, 0.3, { f: 700, fTo: 2600, ft: 'bandpass', q: 1.5, vol: 0.18, a: 0.05 }); this.tone(380, t, 0.2, { vol: 0.05, to: 760 }); break;
      case 'bounce': this.tone(260 * p, t, 0.08, { vol: 0.1, type: 'triangle', to: 180 }); break;
      case 'absorb': this.tone(300, t, 0.9, { vol: 0.12, to: 1400, type: 'sawtooth', lp: 2400, verb: 0.4 }); this.noise(t, 0.8, { f: 400, fTo: 4000, ft: 'bandpass', q: 3, vol: 0.12 }); for (let i = 0; i < 6; i++) this.tone(1200 + i * 220, t + 0.1 + i * 0.09, 0.2, { vol: 0.04, verb: 0.5 }); break;
      case 'wobble': this.tone(190, t, 0.1, { vol: 0.16, type: 'triangle', to: 140 }); this.noise(t, 0.06, { f: 2500, vol: 0.06 }); this.tone(760, t + 0.04, 0.08, { vol: 0.03 }); break;
      case 'captured': [72, 76, 79, 84, 88].forEach((n, i) => { this.tone(NOTE(n), t + i * 0.085, 0.7, { vol: 0.1, type: 'triangle', verb: 0.5, echo: 0.2 }); this.tone(NOTE(n + 12), t + i * 0.085, 0.4, { vol: 0.03, verb: 0.5 }); }); this.noise(t, 0.6, { f: 6000, ft: 'highpass', vol: 0.05, verb: 0.6 }); break;
      case 'breakfree': this.noise(t, 0.25, { f: 3000, fTo: 400, vol: 0.2 }); this.tone(500, t, 0.3, { vol: 0.1, to: 160, type: 'square', lp: 1500 }); break;
      case 'pickup': this.tone(NOTE(84), t, 0.12, { vol: 0.07, type: 'triangle' }); this.tone(NOTE(91), t + 0.06, 0.16, { vol: 0.06, type: 'triangle', verb: 0.3 }); break;
      case 'crate': [67, 71, 74, 79, 83].forEach((n, i) => this.tone(NOTE(n), t + i * 0.06, 0.4, { vol: 0.07, type: 'triangle', verb: 0.4 })); this.noise(t, 0.2, { f: 500, vol: 0.12 }); break;
      case 'dig': this.noise(t, 0.35, { f: 500, vol: 0.18, fTo: 200 }); break;
      case 'jump': this.noise(t, 0.08, { f: 900, vol: 0.04 }); break;
      case 'land': this.noise(t, 0.12, { f: 400, vol: 0.12 }); break;
      case 'levelup': [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this.tone(NOTE(n), t + i * 0.07, 0.5, { vol: 0.08, type: 'square', lp: 2200, verb: 0.4 })); break;
      case 'hit': this.noise(t, 0.18, { f: 1800, fTo: 300, vol: 0.22 }); this.tone(150, t, 0.18, { vol: 0.2, to: 60 }); break;
      case 'crit': this.noise(t, 0.3, { f: 4000, fTo: 300, vol: 0.28 }); this.tone(220, t, 0.3, { vol: 0.22, to: 50, type: 'square', lp: 900 }); break;
      case 'heal': [72, 76, 79, 84].forEach((n, i) => this.tone(NOTE(n), t + i * 0.1, 0.6, { vol: 0.06, verb: 0.6 })); break;
      case 'buff': this.tone(300, t, 0.5, { vol: 0.08, to: 900, type: 'sawtooth', lp: 1800, verb: 0.3 }); break;
      case 'faint': this.tone(400, t, 0.9, { vol: 0.12, to: 90, type: 'triangle', verb: 0.4 }); break;
      case 'miss': this.noise(t, 0.25, { f: 1200, fTo: 3000, ft: 'bandpass', vol: 0.1 }); break;
      case 'notice': this.tone(NOTE(84), t, 0.09, { vol: 0.08, type: 'square', lp: 3000 }); this.tone(NOTE(91), t + 0.08, 0.12, { vol: 0.08, type: 'square', lp: 3000 }); break;
      case 'battle': [57, 60, 64, 69].forEach((n, i) => this.tone(NOTE(n), t + i * 0.06, 0.5, { vol: 0.09, type: 'sawtooth', lp: 2500, verb: 0.3 })); this.noise(t, 0.5, { f: 200, vol: 0.2 }); break;
      case 'fanfare': [[67, 0], [72, 0.14], [76, 0.28], [79, 0.42], [84, 0.62]].forEach(([n, d]) => { this.tone(NOTE(n), t + d, 0.9, { vol: 0.1, type: 'square', lp: 2600, verb: 0.5 }); this.tone(NOTE(n - 12), t + d, 0.9, { vol: 0.06, type: 'sawtooth', lp: 1400 }); }); [72, 76, 79, 84].forEach((n) => this.tone(NOTE(n), t + 0.9, 1.6, { vol: 0.06, type: 'triangle', verb: 0.7 })); this.noise(t + 0.9, 1.2, { f: 7000, ft: 'highpass', vol: 0.05, verb: 0.6 }); break;
      case 'place': this.noise(t, 0.08, { f: 800, vol: 0.14 }); this.tone(180, t, 0.07, { vol: 0.08 }); break;
      case 'bark': for (const d of [0, 0.17]) { this.tone(540 * p, t + d, 0.09, { vol: 0.13, type: 'sawtooth', to: 300 * p, lp: 1900 }); this.noise(t + d, 0.08, { f: 950, ft: 'bandpass', q: 1.2, vol: 0.11 }); } break;
      case 'toot': this.tone(112, t, 0.5, { vol: 0.15, type: 'sawtooth', to: 72, lp: 520 }); this.tone(119, t + 0.02, 0.45, { vol: 0.09, type: 'square', to: 78, lp: 420 }); this.noise(t, 0.42, { f: 190, ft: 'bandpass', q: 2, vol: 0.12 }); break;
      case 'ouch': this.noise(t, 0.35, { f: 2400, fTo: 700, ft: 'bandpass', q: 1.2, vol: 0.16 }); this.tone(620, t, 0.18, { vol: 0.08, type: 'square', to: 380, lp: 1800 }); break;
      case 'bubbles': for (let i = 0; i < 7; i++) { const f = 520 + Math.random() * 760; this.tone(f, t + i * 0.075 + Math.random() * 0.03, 0.07, { vol: 0.05, to: f * 1.9 }); } break;
      case 'boing': this.tone(170, t, 0.38, { vol: 0.14, type: 'triangle', to: 760 }); this.tone(340, t + 0.05, 0.3, { vol: 0.05, to: 1300, verb: 0.3 }); break;
      case 'evolve': [60, 64, 67, 72, 76, 79, 84, 88, 91, 96].forEach((n, i) => { this.tone(NOTE(n), t + i * 0.22, 0.5, { vol: 0.04 + i * 0.008, type: 'triangle', verb: 0.6 }); this.tone(NOTE(n + 7), t + i * 0.22 + 0.11, 0.3, { vol: 0.03, verb: 0.6 }); }); this.noise(t, 2.4, { f: 800, fTo: 9000, ft: 'bandpass', q: 2, vol: 0.06, verb: 0.6 }); break;
      case 'shrine': [76, 79, 83, 88].forEach((n, i) => this.tone(NOTE(n), t + i * 0.08, 0.6, { vol: 0.07, type: 'triangle', verb: 0.6 })); this.noise(t, 0.5, { f: 5000, ft: 'highpass', vol: 0.05, verb: 0.5 }); break;
      case 'toast': this.tone(NOTE(88), t, 0.15, { vol: 0.04, verb: 0.3 }); break;
      case 'swing': this.noise(t, 0.18, { f: 900, fTo: 3200, ft: 'bandpass', q: 1.4, vol: 0.15, a: 0.02 }); break;
      case 'gun': this.noise(t, 0.07, { f: 2600, fTo: 500, vol: 0.12 }); this.tone(180, t, 0.06, { vol: 0.08, type: 'square', to: 90, lp: 1400 }); break;
      case 'laser': this.tone(1500 * p, t, 0.15, { vol: 0.07, type: 'sawtooth', to: 360, lp: 4200 }); this.tone(2200, t, 0.08, { vol: 0.035, type: 'square', to: 900, lp: 5000 }); break;
      case 'freeze': this.tone(2400 * p, t, 0.3, { vol: 0.05, type: 'triangle', to: 900, verb: 0.4 }); for (let i = 0; i < 4; i++) this.tone(2800 + Math.random() * 1500, t + i * 0.04, 0.12, { vol: 0.025, verb: 0.4 }); this.noise(t, 0.3, { f: 6000, ft: 'highpass', vol: 0.05 }); break;
      case 'rocket': this.noise(t, 0.7, { f: 400, fTo: 1600, ft: 'bandpass', q: 0.7, vol: 0.25, a: 0.02 }); this.tone(160, t, 0.3, { vol: 0.12, to: 60 }); break;
      case 'whoosh': this.noise(t, 0.8, { f: 600, fTo: 3200, ft: 'bandpass', q: 1, vol: 0.12, a: 0.05 }); break;
      // ---- boats and fishing
      case 'splash': this.noise(t, 0.5, { f: 1800, fTo: 500, ft: 'bandpass', q: 0.7, vol: 0.16 * p, a: 0.01 }); this.noise(t + 0.05, 0.3, { f: 4200, ft: 'highpass', vol: 0.05 * p }); break;
      case 'horn': [0, 0.34].forEach((d) => { this.tone(330, t + d, 0.26, { vol: 0.1, type: 'square', lp: 1400 }); this.tone(415, t + d, 0.26, { vol: 0.07, type: 'square', lp: 1400 }); }); break;
      case 'cast': this.noise(t, 0.35, { f: 900, fTo: 3800, ft: 'bandpass', q: 1.4, vol: 0.1, a: 0.02 }); for (let i = 0; i < 6; i++) this.tone(2200 + i * 90, t + 0.02 + i * 0.04, 0.03, { vol: 0.025, type: 'square' }); break;
      case 'plop': this.tone(520, t, 0.14, { vol: 0.12, type: 'sine', to: 180 }); this.noise(t + 0.02, 0.22, { f: 1500, ft: 'bandpass', q: 1, vol: 0.06 }); break;
      case 'bite': this.tone(NOTE(84), t, 0.08, { vol: 0.09, type: 'triangle' }); this.tone(NOTE(88), t + 0.09, 0.12, { vol: 0.09, type: 'triangle' }); this.tone(300, t, 0.2, { vol: 0.08, to: 120 }); break;
      case 'reel': for (let i = 0; i < 10; i++) this.tone(1600 + (i % 2) * 300, t + i * 0.045, 0.025, { vol: 0.035, type: 'square' }); break;
      case 'catch': [72, 76, 79, 84].forEach((n, i) => this.tone(NOTE(n), t + i * 0.07, 0.16, { vol: 0.07, type: 'triangle', verb: 0.3 })); this.noise(t, 0.3, { f: 2000, ft: 'bandpass', vol: 0.06 }); break;
      case 'pop': this.noise(t, 0.45, { f: 2500, fTo: 300, vol: 0.22, verb: 0.4 }); this.tone(220, t, 0.25, { vol: 0.12, to: 60 }); for (let i = 0; i < 8; i++) this.noise(t + 0.15 + Math.random() * 0.6, 0.05, { f: 5000, ft: 'highpass', vol: 0.05 }); break;
      case 'nuke': this.noise(t, 4.5, { f: 900, fTo: 40, vol: 0.62 * p, a: 0.01, verb: 0.6 }); this.tone(70, t, 3.2, { vol: 0.5 * p, to: 22, glide: 2.6 }); this.tone(40, t, 4.2, { vol: 0.4 * p, to: 18, type: 'triangle' }); this.noise(t + 0.08, 0.6, { f: 4000, fTo: 500, vol: 0.25 * p }); this.noise(t + 1.2, 3.5, { f: 300, fTo: 60, vol: 0.3 * p, a: 0.4, verb: 0.5 }); break;
      case 'siren': for (let k = 0; k < 2; k++) { this.tone(520, t + k * 0.5, 0.48, { vol: 0.07 * p, type: 'square', lp: 1800, to: 880, glide: 0.45 }); } break;
      case 'boom': this.noise(t, 1.7, { f: 1400, fTo: 70, vol: 0.5 * p, a: 0.004, verb: 0.35 }); this.tone(95, t, 1.0, { vol: 0.42 * p, to: 30, glide: 0.7 }); this.tone(52, t, 1.3, { vol: 0.28 * p, to: 24, type: 'triangle' }); this.noise(t + 0.05, 0.25, { f: 3500, fTo: 600, vol: 0.18 * p }); break;
      // ---- the big guns: a bang you feel in your tummy, and what comes after it
      case 'heartbeat': this.tone(58, t, 0.16, { vol: 0.3 * p, to: 38 }); this.tone(52, t + 0.17, 0.2, { vol: 0.22 * p, to: 34 }); break;
      // ---- the battlefield
      case 'wardrum': this.tone(105 * p, t, 0.42, { vol: 0.42, to: 46 * p, glide: 0.09 }); this.noise(t, 0.12, { f: 700, fTo: 140, vol: 0.26, verb: 0.25 }); break;
      case 'warhorn': for (const [f, v, d] of [[146.8, 0.13, 0], [220, 0.075, 0.04], [293.7, 0.04, 0.09]]) this.tone(f * p, t + d, 1.9, { vol: v, type: 'sawtooth', lp: 820 * p, q: 1.6, a: 0.16, vib: 5, vibAmt: 2.4, to: f * p * 1.01, verb: 0.55 }); this.noise(t, 1.5, { f: 420, ft: 'bandpass', q: 1.2, vol: 0.05, a: 0.1, verb: 0.3 }); break;
      case 'cheer': for (let i = 0; i < 8; i++) { const f = (150 + Math.random() * 130) * p, d = Math.random() * 0.22; this.tone(f, t + d, 1.15 + Math.random() * 0.5, { vol: 0.032, type: 'sawtooth', to: f * (1.12 + Math.random() * 0.2), glide: 0.35, lp: 950 + Math.random() * 700, q: 2.6, vib: 5 + Math.random() * 3, vibAmt: 9, a: 0.09, verb: 0.35 }); } this.noise(t, 1.5, { f: 950, fTo: 620, ft: 'bandpass', q: 0.8, vol: 0.12, a: 0.16, verb: 0.4 }); break;
      case 'trumpet': this.tone(330 * p, t, 0.34, { vol: 0.13, type: 'sawtooth', to: 620 * p, glide: 0.2, lp: 2300, q: 2 }); this.tone(610 * p, t + 0.26, 0.85, { vol: 0.16, type: 'sawtooth', to: 540 * p, lp: 2500, q: 2.4, vib: 17, vibAmt: 46 * p, a: 0.03, verb: 0.5 }); this.tone(1215 * p, t + 0.27, 0.7, { vol: 0.05, type: 'square', to: 1090 * p, lp: 3400, vib: 19, vibAmt: 70 * p, a: 0.03, verb: 0.4 }); this.noise(t + 0.24, 0.8, { f: 1500 * p, ft: 'bandpass', q: 1.4, vol: 0.09, a: 0.05 }); break;
      case 'cannon': this.noise(t, 0.09, { f: 6500, fTo: 1200, vol: 0.4 * p, a: 0.001 }); this.noise(t, 1.5, { f: 900, fTo: 55, vol: 0.52 * p, a: 0.003, verb: 0.5 }); this.tone(130, t, 0.55, { vol: 0.5 * p, to: 34, glide: 0.4 }); this.tone(58, t, 1.1, { vol: 0.34 * p, to: 24, type: 'triangle' }); this.noise(t + 0.3, 1.8, { f: 260, fTo: 50, vol: 0.16 * p, a: 0.2, verb: 0.6 }); break;
      case 'tankgun': this.noise(t, 0.06, { f: 8000, fTo: 2000, vol: 0.42 * p, a: 0.001 }); this.noise(t, 0.9, { f: 1500, fTo: 80, vol: 0.46 * p, a: 0.002, verb: 0.4 }); this.tone(170, t, 0.35, { vol: 0.46 * p, to: 42, glide: 0.26 }); this.tone(66, t, 0.8, { vol: 0.3 * p, to: 28, type: 'triangle' }); this.tone(900, t + 0.42, 0.06, { vol: 0.03 * p, type: 'square', to: 500, lp: 2600 }); this.tone(620, t + 0.55, 0.08, { vol: 0.03 * p, type: 'square', to: 400, lp: 2200 }); break;
      case 'mgun': this.noise(t, 0.055, { f: 3800, fTo: 500, vol: 0.2 * p, a: 0.001 }); this.tone(210, t, 0.06, { vol: 0.13 * p, type: 'square', to: 80, lp: 1500 }); break;
      case 'missile': this.noise(t, 1.3, { f: 700, fTo: 3400, ft: 'bandpass', q: 0.7, vol: 0.3 * p, a: 0.02 }); this.noise(t, 0.12, { f: 5000, fTo: 900, vol: 0.22 * p }); this.tone(120, t, 0.9, { vol: 0.08 * p, type: 'sawtooth', to: 420, lp: 1400 }); break;
      case 'boomfar': this.noise(t + 0.12, 2.4, { f: 320, fTo: 45, vol: 0.42 * p, a: 0.05, verb: 0.5 }); this.tone(60, t + 0.12, 1.5, { vol: 0.26 * p, to: 26, a: 0.03 }); break;
      case 'whistledown': this.tone(1750, t, 1.05, { vol: 0.045 * p, to: 520, a: 0.08, vib: 9, vibAmt: 16 }); break;
      case 'rockfall': for (let i = 0; i < 3; i++) { const q = t + i * 0.05 * Math.random(); this.noise(q, 0.11, { f: 700 + Math.random() * 700, fTo: 160, vol: 0.13 * p }); } this.tone(130 + Math.random() * 60, t, 0.09, { vol: 0.07 * p, type: 'triangle', to: 70 }); break;
      case 'rumble': this.noise(t, 2.2, { f: 160, fTo: 70, vol: 0.4 * p, a: 0.35 }); this.tone(43, t, 2, { vol: 0.16 * p, type: 'sawtooth', lp: 130, vib: 13, vibAmt: 7, a: 0.3 }); for (let i = 0; i < 5; i++) this.noise(t + 0.2 + i * 0.28, 0.12, { f: 900, fTo: 200, vol: 0.07 * p }); break;
      case 'crash': this.noise(t, 0.14, { f: 4200, fTo: 700, vol: 0.34 * p, a: 0.002 }); this.noise(t, 2.1, { f: 800, fTo: 60, vol: 0.5 * p, a: 0.006, verb: 0.35 }); this.tone(74, t, 0.9, { vol: 0.32 * p, to: 27 }); for (let i = 0; i < 9; i++) this.noise(t + 0.12 + Math.random() * 1.1, 0.1, { f: 500 + Math.random() * 1500, fTo: 180, vol: 0.15 * p }); break;
      case 'crunch': this.noise(t, 0.2, { f: 1500, fTo: 260, vol: 0.26 * p, a: 0.003 }); this.noise(t + 0.06, 0.14, { f: 2600, fTo: 700, vol: 0.13 * p }); this.tone(110, t, 0.16, { vol: 0.13 * p, type: 'triangle', to: 56 }); break;
      case 'crackle': for (let i = 0; i < 3; i++) this.noise(t + Math.random() * 0.16, 0.018 + Math.random() * 0.03, { f: 2200 + Math.random() * 3600, ft: 'bandpass', q: 1.4, vol: 0.1 * p, a: 0.001 }); break;
      case 'fizz': this.noise(t, 0.22, { f: 5600, ft: 'highpass', vol: 0.1, a: 0.01 }); this.noise(t, 0.2, { f: 2600, ft: 'bandpass', q: 2, vol: 0.05, a: 0.01 }); break;
      case 'ping': this.tone(2300 * p, t, 0.16, { vol: 0.035, type: 'triangle', to: 1300 * p }); this.noise(t, 0.04, { f: 5200, ft: 'highpass', vol: 0.05 }); break;
      case 'turret': this.tone(118, t, 0.2, { vol: 0.022, type: 'sawtooth', to: 126, lp: 700, a: 0.03 }); this.tone(236, t, 0.2, { vol: 0.01, type: 'square', lp: 900, a: 0.03 }); break;
      case 'hammer': this.noise(t, 0.05, { f: 2400, fTo: 500, vol: 0.2 * p }); this.tone(560 + Math.random() * 160, t, 0.09, { vol: 0.09 * p, type: 'triangle', to: 380 }); break;
      case 'yelp': { const v = 0.09 * L, q = p * (0.94 + Math.random() * 0.12); this.tone(420 * q, t, 0.42, { vol: v, type: 'sawtooth', to: 760 * q, glide: 0.12, lp: 1900, q: 3, vib: 8, vibAmt: 26, a: 0.02, verb: 0.25 }); this.tone(630 * q, t + 0.02, 0.36, { vol: v * 0.4, type: 'triangle', to: 1050 * q, glide: 0.12, vib: 8, vibAmt: 30, a: 0.02 }); break; }
      case 'fuse': this.noise(t, 2.9, { f: 5200, ft: 'highpass', vol: 0.06, a: 0.05 }); this.noise(t, 2.9, { f: 2200, ft: 'bandpass', q: 2, vol: 0.035, a: 0.05 }); break;
      case 'hurt': this.tone(330, t, 0.16, { vol: 0.13, type: 'square', to: 180, lp: 1600 }); this.noise(t, 0.12, { f: 1200, vol: 0.12 }); break;
      case 'poof': this.noise(t, 0.35, { f: 2500, fTo: 400, ft: 'bandpass', q: 0.8, vol: 0.16 }); [76, 83].forEach((n, i) => this.tone(NOTE(n), t + i * 0.06, 0.2, { vol: 0.045, type: 'triangle' })); break;
      case 'grump': this.tone(170 * p, t, 0.18, { vol: 0.09, type: 'sawtooth', to: 110 * p, lp: 900 }); break;
      case 'squish': this.tone(260 * p, t, 0.1, { vol: 0.035, type: 'triangle', to: 420 * p }); break;
      case 'meow': this.tone(560 * p, t, 0.2, { vol: 0.07, type: 'sawtooth', to: 860 * p, lp: 1800, q: 4, vib: 6, vibAmt: 8 }); this.tone(860 * p, t + 0.17, 0.32, { vol: 0.065, type: 'sawtooth', to: 470 * p, lp: 1600, q: 4, vib: 6, vibAmt: 8 }); break;
      case 'purr': for (let i = 0; i < 16; i++) this.noise(t + i * 0.08, 0.07, { f: 170, ft: 'lowpass', vol: 0.08, a: 0.02 }); this.tone(46, t, 1.3, { vol: 0.05, type: 'sawtooth', lp: 200 }); break;
      case 'hiss': this.noise(t, 0.25, { f: 4200, ft: 'highpass', vol: 0.08, a: 0.02 }); break;
      case 'whimper': this.tone(900, t, 0.35, { vol: 0.05, to: 600, type: 'triangle', vib: 8, vibAmt: 20 }); break;
      case 'zap': for (let i = 0; i < 5; i++) this.tone(300 + Math.random() * 2000, t + i * 0.025, 0.05, { vol: 0.06, type: 'sawtooth', lp: 5000 }); this.noise(t, 0.2, { f: 6000, ft: 'highpass', vol: 0.1 }); break;
      case 'shield': this.tone(600, t, 0.4, { vol: 0.07, to: 1200, type: 'triangle', verb: 0.5 }); this.tone(900, t + 0.05, 0.35, { vol: 0.045, to: 1800, verb: 0.5 }); break;
      case 'door': this.noise(t, 0.12, { f: 700, vol: 0.1 }); this.tone(200, t, 0.08, { vol: 0.07, to: 140 }); break;
      case 'bump': this.noise(t, 0.2, { f: 500, vol: 0.18 }); this.tone(110, t, 0.2, { vol: 0.14, to: 60 }); break;
      case 'drink': for (let i = 0; i < 3; i++) this.tone(320 + i * 40, t + i * 0.13, 0.1, { vol: 0.07, type: 'triangle', to: 520 + i * 40 }); break;
      case 'fx_ember': this.noise(t, 0.6, { f: 300, fTo: 2400, ft: 'bandpass', q: 0.8, vol: 0.25, a: 0.08 }); break;
      case 'fx_tide': this.noise(t, 0.7, { f: 2000, fTo: 500, vol: 0.2, a: 0.05 }); this.noise(t + 0.2, 0.5, { f: 900, vol: 0.12 }); break;
      case 'fx_bloom': this.noise(t, 0.5, { f: 3000, ft: 'bandpass', q: 0.6, vol: 0.12 }); for (let i = 0; i < 4; i++) this.tone(600 + i * 150, t + i * 0.06, 0.12, { vol: 0.03 }); break;
      case 'fx_volt': for (let i = 0; i < 6; i++) this.tone(200 + Math.random() * 1200, t + i * 0.03, 0.06, { vol: 0.09, type: 'sawtooth', lp: 4000 }); this.noise(t, 0.3, { f: 5000, ft: 'highpass', vol: 0.15 }); break;
      case 'fx_stone': this.tone(90, t, 0.4, { vol: 0.3, to: 40 }); this.noise(t, 0.35, { f: 600, vol: 0.25 }); break;
      case 'fx_frost': for (let i = 0; i < 5; i++) this.tone(1800 + Math.random() * 1600, t + i * 0.05, 0.25, { vol: 0.04, verb: 0.5 }); this.noise(t, 0.5, { f: 6000, ft: 'highpass', vol: 0.08 }); break;
      case 'fx_gale': this.noise(t, 0.8, { f: 400, fTo: 1800, ft: 'bandpass', q: 2, vol: 0.2, a: 0.15 }); break;
      case 'fx_shade': this.tone(110, t, 0.8, { vol: 0.12, to: 70, type: 'sawtooth', lp: 600, verb: 0.5 }); this.tone(116, t, 0.8, { vol: 0.1, to: 74, type: 'sawtooth', lp: 600 }); break;
      case 'fx_lumen': [84, 88, 91, 96].forEach((n, i) => this.tone(NOTE(n), t + i * 0.04, 0.6, { vol: 0.05, verb: 0.6 })); this.tone(400, t, 0.5, { vol: 0.08, to: 1600, type: 'triangle' }); break;
      case 'fx_neutral': this.noise(t, 0.15, { f: 1000, vol: 0.15 }); break;
      // dragons: a roar (p > 1 is a squeaky baby roar), wing flaps, egg cracks and a hatching tune
      case 'roar': this.tone(150 * p, t, 0.9, { vol: 0.15, type: 'sawtooth', to: 88 * p, lp: 900 * p, vib: 9, vibAmt: 12 * p, verb: 0.4 }); this.tone(157 * p, t + 0.02, 0.85, { vol: 0.09, type: 'square', to: 93 * p, lp: 700 * p }); this.noise(t, 0.9, { f: 520 * p, fTo: 240 * p, ft: 'bandpass', q: 0.9, vol: 0.2, a: 0.08, verb: 0.3 }); break;
      case 'chirp': this.tone(900 * p, t, 0.12, { vol: 0.07, type: 'triangle', to: 1500 * p }); this.tone(1300 * p, t + 0.1, 0.16, { vol: 0.05, type: 'triangle', to: 800 * p }); break;
      case 'flap': this.noise(t, 0.22, { f: 300 * p, fTo: 110 * p, ft: 'lowpass', vol: 0.16, a: 0.04 }); break;
      case 'crack': this.noise(t, 0.07, { f: 3800, ft: 'highpass', vol: 0.18 }); this.tone(950, t, 0.06, { vol: 0.05, type: 'square', to: 480, lp: 3000 }); this.noise(t + 0.07, 0.06, { f: 2600, vol: 0.12 }); break;
      case 'gull': [0, 0.24, 0.48].forEach((d, i) => this.tone((1650 - i * 120) * p, t + d, 0.2, { vol: 0.04, type: 'sawtooth', to: (1050 - i * 80) * p, lp: 2600, q: 3, vib: 11, vibAmt: 26, verb: 0.35 })); break;
      case 'snip': [0, 0.09].forEach((d) => { this.noise(t + d, 0.035, { f: 5200 * p, ft: 'bandpass', q: 3, vol: 0.08 }); this.tone(2400 * p, t + d, 0.03, { vol: 0.022, type: 'square', lp: 5000 }); }); break;
      // farm animals (soft, so a field full of them is cosy rather than noisy)
      case 'neigh': this.tone(700 * p, t, 0.18, { vol: 0.045, type: 'sawtooth', to: 1150 * p, lp: 2600 }); this.tone(1150 * p, t + 0.16, 0.7, { vol: 0.045, type: 'sawtooth', to: 520 * p, lp: 2200, vib: 13, vibAmt: 70, verb: 0.3 }); this.noise(t + 0.84, 0.2, { f: 600 * p, ft: 'bandpass', q: 0.8, vol: 0.07 }); break;
      case 'moo': this.tone(180 * p, t, 0.9, { vol: 0.06, type: 'sawtooth', to: 135 * p, lp: 700, vib: 4, vibAmt: 4, verb: 0.3 }); break;
      case 'baa': this.tone(420 * p, t, 0.55, { vol: 0.04, type: 'sawtooth', to: 380 * p, lp: 1800, vib: 16, vibAmt: 25 }); break;
      case 'oink': [0, 0.16].forEach((d) => { this.tone(260 * p, t + d, 0.1, { vol: 0.05, type: 'square', to: 200 * p, lp: 900 }); this.noise(t + d, 0.1, { f: 500, ft: 'bandpass', q: 2, vol: 0.04 }); }); break;
      case 'cluck': [0, 0.12, 0.2].forEach((d) => this.tone(900 * p, t + d, 0.05, { vol: 0.04, type: 'square', to: 600 * p, lp: 2400 })); break;
      case 'moan': this.tone(150 * p, t, 1.0, { vol: 0.05, type: 'sawtooth', to: 110 * p, lp: 600, vib: 6, vibAmt: 8 }); break;
      case 'squeak': this.tone(1800 * p, t, 0.08, { vol: 0.025, to: 2400 * p }); break;
      case 'portal': this.noise(t, 0.9, { f: 300, fTo: 3200, ft: 'bandpass', q: 1.5, vol: 0.2, a: 0.1, verb: 0.6 }); [72, 79, 84, 91, 96].forEach((n, i) => this.tone(NOTE(n), t + 0.1 + i * 0.06, 0.7, { vol: 0.06, type: 'triangle', verb: 0.7 })); break;
      // ---- Dracula's castle: doors, clocks, bats and the Count
      // a plane that is shot down: the howl gets lower and lower
      case 'fall': this.tone(640 * p, t, 2.3, { vol: 0.07, type: 'sawtooth', to: 170 * p, lp: 1500 * p, a: 0.15, vib: 7, vibAmt: 12 * p, verb: 0.35 }); this.noise(t, 2.2, { f: 1500 * p, fTo: 300 * p, ft: 'bandpass', q: 0.8, vol: 0.12, a: 0.2, verb: 0.3 }); break;
      // the railway: one puff of the engine, steam, the joints of the rails, the brake and the great whistle
      case 'chuff': this.noise(t, 0.13, { f: 620 * p, fTo: 240 * p, ft: 'lowpass', q: 0.8, vol: 0.26, a: 0.012 }); this.tone(74 * p, t, 0.11, { vol: 0.11, type: 'triangle', to: 48 * p }); break;
      case 'steam': this.noise(t, 1.5, { f: 3600 * p, fTo: 1900 * p, ft: 'highpass', q: 0.5, vol: 0.1, a: 0.05 }); this.noise(t, 1.1, { f: 900 * p, ft: 'bandpass', q: 0.7, vol: 0.08, a: 0.03 }); break;
      case 'railclack': for (const d of [0, 0.11, 0.3, 0.41]) { this.noise(t + d, 0.035, { f: 1500, fTo: 500, ft: 'bandpass', q: 1.2, vol: 0.09 }); this.tone(118, t + d, 0.045, { vol: 0.045, type: 'triangle' }); } break;
      case 'brake': this.noise(t, 2.1, { f: 2700, fTo: 1500, ft: 'bandpass', q: 7, vol: 0.13, a: 0.15 }); this.tone(1720, t + 0.05, 1.9, { vol: 0.045, type: 'sawtooth', to: 1180, lp: 3200, vib: 13, vibAmt: 30, a: 0.2 }); break;
      case 'trainwhistle': for (const [f, v] of [[392, 0.085], [494, 0.07], [587, 0.06], [740, 0.04]]) { this.tone(f * p, t, 0.34, { vol: v, type: 'triangle', to: f * p * 1.015, a: 0.05, vib: 5.5, vibAmt: 3, verb: 0.5 }); this.tone(f * p, t + 0.42, 1.15, { vol: v * 1.15, type: 'triangle', to: f * p * 0.965, a: 0.06, vib: 5.5, vibAmt: 4, verb: 0.6 }); } this.noise(t, 0.34, { f: 2300, ft: 'bandpass', q: 0.8, vol: 0.05, a: 0.03 }); this.noise(t + 0.42, 1.1, { f: 2300, fTo: 1700, ft: 'bandpass', q: 0.8, vol: 0.055, a: 0.04 }); break;
      case 'spooky': this.tone(330, t, 1.6, { vol: 0.07, type: 'sine', to: 247, a: 0.3, vib: 5, vibAmt: 9, verb: 0.9 }); this.tone(392, t + 0.5, 1.6, { vol: 0.055, type: 'sine', to: 294, a: 0.3, vib: 5.5, vibAmt: 10, verb: 0.9 }); break;
      case 'fail': this.tone(300 * p, t, 0.14, { vol: 0.08, type: 'triangle', to: 230 * p }); this.tone(220 * p, t + 0.15, 0.24, { vol: 0.08, type: 'triangle', to: 150 * p }); break;
      // a whale: a long low song that climbs and falls again
      case 'whale': this.tone(92 * p, t, 1.5, { vol: 0.17, type: 'sine', to: 210 * p, a: 0.3, vib: 3.2, vibAmt: 5 * p, verb: 0.8 }); this.tone(208 * p, t + 1.3, 1.7, { vol: 0.15, type: 'sine', to: 118 * p, a: 0.12, vib: 4, vibAmt: 7 * p, verb: 0.85 }); this.tone(276 * p, t + 0.5, 1.6, { vol: 0.045, type: 'triangle', to: 420 * p, a: 0.35, vib: 5, vibAmt: 9 * p, verb: 0.9 }); break;
      case 'bighorn': [[98, 0.02], [147, 0.02], [196, 0.05]].forEach(([f, a], i) => this.tone(f, t, 2.1, { vol: 0.17 - i * 0.045, type: 'sawtooth', lp: 620 + i * 180, a: 0.16 + a, vib: 4.4, vibAmt: f * 0.012, verb: 0.6 })); this.tone(131, t + 1.0, 1.5, { vol: 0.13, type: 'sawtooth', lp: 700, a: 0.1, verb: 0.6 }); break;
      case 'keys': for (let i = 0; i < 5; i++) this.tone((2300 + Math.random() * 1400) * p, t + i * 0.055, 0.12, { vol: 0.045, type: 'triangle', verb: 0.2 }); this.noise(t + 0.3, 0.05, { f: 1500, ft: 'bandpass', q: 2, vol: 0.2 }); this.tone(330 * p, t + 0.31, 0.08, { vol: 0.12, type: 'square', lp: 1200 }); break;
      case 'locked': for (const d of [0, 0.13]) { this.noise(t + d, 0.05, { f: 900, ft: 'bandpass', q: 2.4, vol: 0.24 }); this.tone(170, t + d, 0.07, { vol: 0.14, type: 'square', lp: 700, to: 120 }); } break;
      case 'gate': this.noise(t, 1.5, { f: 500, fTo: 900, ft: 'bandpass', q: 1.4, vol: 0.11, a: 0.08, verb: 0.35 }); for (let i = 0; i < 11; i++) { this.noise(t + i * 0.125, 0.04, { f: 2100 + (i % 3) * 320, ft: 'bandpass', q: 5, vol: 0.12 }); this.tone(240 * p + (i & 1) * 40, t + i * 0.125, 0.06, { vol: 0.05, type: 'square', lp: 1500 }); } this.tone(90 * p, t + 1.45, 0.3, { vol: 0.26, to: 50 }); break;
      case 'stone': this.noise(t, 2.0, { f: 260 * p, fTo: 170 * p, vol: 0.5, a: 0.12, verb: 0.35 }); this.noise(t, 1.9, { f: 900, fTo: 500, ft: 'bandpass', q: 0.8, vol: 0.09, a: 0.1 }); this.tone(58 * p, t + 1.9, 0.5, { vol: 0.36, to: 34 }); break;
      case 'puzzle': [62, 65, 69, 74, 77, 81].forEach((n, i) => this.tone(NOTE(n), t + i * 0.09, 0.7, { vol: 0.075, type: 'triangle', fm: 3.5, fmAmt: 0.25, verb: 0.6, echo: 0.25 })); break;
      case 'bong': [65.4, 131, 196, 262, 392].forEach((f, i) => this.tone(f * p, t, 2.4 - i * 0.3, { vol: 0.19 / (1 + i * 0.7), verb: 0.7, detune: i * 4 })); this.noise(t, 0.05, { f: 2200, ft: 'bandpass', vol: 0.12 }); break;
      case 'cuckoo': this.tone(740, t, 0.2, { vol: 0.12, type: 'triangle', a: 0.02, verb: 0.35 }); this.tone(588, t + 0.24, 0.32, { vol: 0.12, type: 'triangle', a: 0.02, verb: 0.35 }); this.noise(t + 0.02, 0.1, { f: 5200, ft: 'bandpass', q: 3, vol: 0.04 }); break;
      case 'gears': for (let i = 0; i < 9; i++) { this.noise(t + i * 0.1, 0.035, { f: 1300 + (i % 2) * 700, ft: 'bandpass', q: 3.5, vol: 0.2 }); this.tone(150 + (i % 2) * 50, t + i * 0.1, 0.05, { vol: 0.09, type: 'square', lp: 900 }); } break;
      case 'chime': [84, 88, 91, 96].forEach((n, i) => this.tone(NOTE(n), t + i * 0.06, 0.9, { vol: 0.06, fm: 2.8, fmAmt: 0.2, verb: 0.6 })); break;
      case 'sunray': [74, 78, 81, 86, 90].forEach((n, i) => this.tone(NOTE(n), t + i * 0.05, 1.5, { vol: 0.045, a: 0.12, verb: 0.7 })); this.noise(t, 1.2, { f: 3000, fTo: 8000, ft: 'bandpass', q: 0.8, vol: 0.06, a: 0.25 }); break;
      case 'flame': this.noise(t, 0.4, { f: 700, fTo: 2400, ft: 'bandpass', q: 0.8, vol: 0.2, a: 0.03 }); break;
      case 'climb': for (let i = 0; i < 5; i++) this.noise(t + i * 0.13, 0.06, { f: 900 + (i % 2) * 260, ft: 'bandpass', q: 1.8, vol: 0.16 }); break;
      case 'weaponget': [62, 66, 69, 74, 78].forEach((n, i) => { this.tone(NOTE(n), t + i * 0.1, i === 4 ? 1.3 : 0.3, { vol: 0.09, type: 'sawtooth', lp: 2300, a: 0.012, verb: 0.45 }); this.tone(NOTE(n - 12), t + i * 0.1, i === 4 ? 1.3 : 0.3, { vol: 0.07, type: 'triangle' }); }); this.tone(2100, t + 0.4, 0.9, { vol: 0.035, type: 'triangle', to: 3200, verb: 0.6 }); break;
      case 'flapoff': for (let i = 0; i < 6; i++) this.noise(t + i * 0.055 + Math.random() * 0.02, 0.05, { f: 900 + Math.random() * 700, ft: 'bandpass', q: 1, vol: 0.12 * p }); this.tone(3300, t + 0.05, 0.1, { vol: 0.02, type: 'square', to: 4300, lp: 7000 }); break;
      case 'swish': this.noise(t, 0.35, { f: 500 * p, fTo: 2600 * p, ft: 'bandpass', q: 0.9, vol: 0.2, a: 0.08 }); break;
      case 'screech': this.tone(2300 * p, t, 0.75, { vol: 0.085, type: 'sawtooth', to: 1350 * p, lp: 6500, vib: 42, vibAmt: 260, a: 0.03, verb: 0.4 }); this.tone(3500 * p, t + 0.05, 0.6, { vol: 0.05, type: 'square', to: 2100 * p, lp: 7500, vib: 37, vibAmt: 300, a: 0.04 }); this.noise(t, 0.7, { f: 5200, fTo: 3000, ft: 'bandpass', q: 1.3, vol: 0.12, a: 0.04 }); break;
      case 'countvoice': { const f = 98; for (let i = 0; i < 6; i++) this.tone(f * [1, 1.12, 0.94, 1.19, 1, 0.84][i], t + i * 0.12, 0.13, { vol: 0.1, type: 'sawtooth', lp: 760 + (i % 3) * 260, q: 5, a: 0.018, vib: 6, vibAmt: 3 }); break; }
      case 'countoof': this.tone(210 * p, t, 0.34, { vol: 0.17, type: 'sawtooth', to: 95 * p, lp: 1000, q: 5, a: 0.012 }); this.noise(t, 0.16, { f: 700, vol: 0.14 }); break;
      case 'countbye': for (let i = 0; i < 5; i++) this.tone(900 + i * 170, t + i * 0.1, 0.12, { vol: 0.06, type: 'triangle', to: 1300 + i * 220 }); this.tone(1700, t + 0.6, 0.35, { vol: 0.05, type: 'triangle', to: 900, vib: 14, vibAmt: 120 }); break;
      case 'thunder': this.noise(t, 0.12, { f: 6000, fTo: 900, vol: 0.4, a: 0.002 }); this.noise(t + 0.05, 2.6, { f: 420, fTo: 60, vol: 0.55 * p, a: 0.03, verb: 0.6 }); this.tone(52, t + 0.06, 1.8, { vol: 0.3 * p, to: 27 }); break;
      case 'sonarping': this.tone(1480, t, 0.9, { vol: 0.07, to: 1420, verb: 0.8, echo: 0.4 }); this.tone(2960, t, 0.3, { vol: 0.018, verb: 0.6 }); break;
      case 'victory': [62, 66, 69, 74, 69, 74, 78, 81].forEach((n, i) => { const d = [0, 0.15, 0.3, 0.45, 0.72, 0.87, 1.02, 1.17][i]; for (const o of [0, 12]) this.tone(NOTE(n - o), t + d, i > 6 ? 1.6 : 0.26, { vol: o ? 0.07 : 0.085, type: 'sawtooth', lp: 2600, a: 0.012, verb: 0.4 }); }); break;
      case 'howl': this.tone(330 * p, t, 2.3, { vol: 0.09, type: 'sawtooth', to: 505 * p, glide: 0.7, lp: 1150, q: 3, a: 0.25, vib: 5, vibAmt: 7, verb: 0.75 }); this.tone(332 * p, t + 0.02, 2.2, { vol: 0.05, to: 500 * p, glide: 0.7, a: 0.3, verb: 0.75 }); break;
      case 'bear': this.tone(105 * p, t, 0.9, { vol: 0.2, type: 'sawtooth', to: 72 * p, lp: 620, q: 3, a: 0.06, vib: 19, vibAmt: 14 }); this.noise(t, 0.8, { f: 420, vol: 0.13, a: 0.07 }); break;
      case 'snoring': this.noise(t, 0.9, { f: 240, fTo: 420, ft: 'bandpass', q: 2.4, vol: 0.32, a: 0.25 }); this.tone(74, t, 0.85, { vol: 0.1, type: 'sawtooth', lp: 340, vib: 23, vibAmt: 11, a: 0.2 }); this.noise(t + 1.05, 0.7, { f: 1500, fTo: 800, ft: 'bandpass', q: 1.2, vol: 0.07, a: 0.15 }); break;
      case 'stork': for (let i = 0; i < 12; i++) this.noise(t + i * 0.052, 0.025, { f: 1700 + (i % 3) * 180, ft: 'bandpass', q: 5, vol: 0.2 }); break;
      case 'churchbell': [196, 392, 588, 784, 1175].forEach((f, i) => this.tone(f, t, 3 - i * 0.4, { vol: 0.13 / (1 + i * 0.8), verb: 0.8, detune: i * 6 })); break;
      // ---- the weapons of the castle
      case 'clang': this.tone(740 * p, t, 0.5, { vol: 0.1, type: 'triangle', verb: 0.35 }); this.tone(1180 * p, t, 0.38, { vol: 0.07, type: 'square', lp: 4200, verb: 0.3 }); this.tone(1965 * p, t, 0.3, { vol: 0.045, verb: 0.3 }); this.noise(t, 0.05, { f: 5200, ft: 'highpass', vol: 0.16 }); break;
      case 'slam': this.noise(t, 0.7, { f: 700, fTo: 60, vol: 0.5 * p, a: 0.003, verb: 0.3 }); this.tone(110, t, 0.55, { vol: 0.42 * p, to: 32 }); this.noise(t + 0.08, 0.5, { f: 2200, fTo: 400, ft: 'bandpass', q: 0.6, vol: 0.13 * p }); break;
      case 'xbow': this.noise(t, 0.05, { f: 3200, ft: 'bandpass', q: 1, vol: 0.24 }); this.tone(320, t, 0.12, { vol: 0.13, type: 'square', to: 120, lp: 1800 }); this.noise(t + 0.02, 0.3, { f: 2400, fTo: 5200, ft: 'bandpass', q: 1.4, vol: 0.1 }); break;
      case 'ratchet': for (let i = 0; i < 4; i++) { this.noise(t + i * 0.09, 0.03, { f: 3000 + i * 250, ft: 'bandpass', q: 3, vol: 0.1 }); this.tone(500 + i * 60, t + i * 0.09, 0.03, { vol: 0.03, type: 'square', lp: 2600 }); } break;
      case 'bowdraw': this.tone(150, t, 0.6, { vol: 0.045, type: 'sawtooth', to: 280, lp: 900, q: 6, vib: 22, vibAmt: 14, a: 0.1 }); break;
      case 'bowshot': this.tone(210 * p, t, 0.28, { vol: 0.16, type: 'triangle', to: 95 * p, vib: 34, vibAmt: 28 }); this.noise(t, 0.26, { f: 1800, fTo: 5200, ft: 'bandpass', q: 1.6, vol: 0.12, a: 0.01 }); break;
      case 'chainy': for (let i = 0; i < 6; i++) this.tone(1500 + Math.random() * 900, t + i * 0.045, 0.05, { vol: 0.03, type: 'square', lp: 5000 }); break;
      case 'thunk': this.noise(t, 0.07, { f: 1100, fTo: 300, vol: 0.2 }); this.tone(190, t, 0.12, { vol: 0.13, type: 'triangle', to: 120, vib: 40, vibAmt: 18 }); break;
      case 'starwave': [88, 93, 100].forEach((n, i) => this.tone(NOTE(n), t + i * 0.03, 0.45, { vol: 0.05, verb: 0.6 })); this.noise(t, 0.4, { f: 1500, fTo: 7000, ft: 'bandpass', q: 1.2, vol: 0.11, a: 0.02 }); break;
      case 'splat': this.noise(t, 0.16, { f: 900, fTo: 250, vol: 0.24 }); this.tone(320, t, 0.12, { vol: 0.09, to: 130 }); break;
      // ---- rides: the chain, the wheels, happy screams, the train
      case 'clunk': this.noise(t, 0.12, { f: 1500, fTo: 300, vol: 0.2 }); this.tone(170, t, 0.13, { vol: 0.16, type: 'square', to: 80, lp: 900 }); this.tone(240, t + 0.11, 0.09, { vol: 0.09, type: 'square', to: 150, lp: 1200 }); break;
      case 'clank': this.tone(310, t, 0.05, { vol: 0.055 * p, type: 'square', to: 190, lp: 1700 }); this.noise(t, 0.045, { f: 2600, ft: 'bandpass', q: 2, vol: 0.075 * p }); this.tone(1150, t + 0.004, 0.05, { vol: 0.012 * p }); break;
      case 'rattle': this.noise(t, 0.07, { f: 620, fTo: 260, vol: 0.13 * p }); this.tone(130, t, 0.05, { vol: 0.05 * p, type: 'triangle', to: 85 }); this.noise(t + 0.045, 0.05, { f: 900, fTo: 300, vol: 0.08 * p }); break;
      case 'wheels': this.noise(t, 0.12, { f: 300 + 500 * p, ft: 'bandpass', q: 0.7, vol: 0.08 * p, a: 0.02 }); this.tone(210 + 160 * p, t, 0.1, { vol: 0.012 * p, type: 'sawtooth', lp: 1200 }); break;
      case 'launch': this.noise(t, 1.5, { f: 260, fTo: 3600, ft: 'bandpass', q: 0.9, vol: 0.32, a: 0.12 }); this.tone(70, t, 1.4, { vol: 0.13, type: 'sawtooth', to: 560, lp: 1500, a: 0.05 }); break;
      // children on a drop: a long, happy "wheee!"
      case 'whee': for (const [f, d] of [[760, 0], [930, 0.07], [620, 0.12]]) { const k = f * (0.95 + Math.random() * 0.12); this.tone(k * 0.86, t + d, 1.1, { vol: 0.026 * p, type: 'sawtooth', to: k * 1.42, glide: 0.5, lp: 2700, q: 2.2, vib: 6.4, vibAmt: 24, a: 0.08, verb: 0.35 }); this.tone(k * 1.72, t + d, 1.0, { vol: 0.012 * p, to: k * 2.84, glide: 0.5, vib: 6.4, vibAmt: 40, a: 0.08 }); } break;
      case 'whee2': for (const [f, d] of [[1040, 0], [820, 0.1]]) { const k = f * (0.92 + Math.random() * 0.16); this.tone(k * 1.25, t + d, 0.8, { vol: 0.02 * p, type: 'sawtooth', to: k * 0.92, lp: 3000, q: 2, vib: 7.2, vibAmt: 30, a: 0.05, verb: 0.35 }); } break;
      case 'giggle': for (let i = 0; i < 5; i++) this.tone((640 - i * 34) * p, t + i * 0.1, 0.075, { vol: 0.045, type: 'triangle', to: (820 - i * 40) * p, lp: 2600 }); break;
      case 'clack': this.noise(t, 0.05, { f: 900, fTo: 300, vol: 0.13 * p }); this.tone(150, t, 0.05, { vol: 0.07 * p, type: 'triangle', to: 90 }); break;
      case 'traintoot': for (const [f, d, L] of [[466, 0, 0.28], [466, 0.36, 0.75]]) for (const m of [1, 1.26, 1.5]) this.tone(f * m, t + d, L, { vol: 0.036 * p, type: 'square', lp: 1900, a: 0.03, verb: 0.35 }); break;
      case 'hissing': this.noise(t, 1.1, { f: 4600, fTo: 1500, ft: 'bandpass', q: 0.7, vol: 0.09 * p, a: 0.03 }); break;
      case 'falls': this.noise(t, 1.5, { f: 900, fTo: 700, vol: 0.09 * p, q: 0.4 }); this.noise(t, 1.5, { f: 260, fTo: 220, vol: 0.12 * p, q: 0.3 }); break;
      case 'knock': for (let i = 0; i < 3; i++) { this.noise(t + i * 0.15, 0.05, { f: 900, fTo: 240, vol: 0.22 }); this.tone(190 - i * 8, t + i * 0.15, 0.08, { vol: 0.16, type: 'triangle', to: 120 }); } break;
      case 'stamp': this.noise(t, 0.09, { f: 700, fTo: 120, vol: 0.3 }); this.tone(120, t, 0.12, { vol: 0.2, type: 'square', to: 60, lp: 500 }); [76, 83, 88].forEach((n, i) => this.tone(NOTE(n), t + 0.12 + i * 0.07, 0.4, { vol: 0.05, fm: 2.4, fmAmt: 0.2, verb: 0.4 })); break;
      case 'photo': this.noise(t, 0.035, { f: 5200, ft: 'highpass', vol: 0.2 }); this.noise(t + 0.075, 0.05, { f: 3400, ft: 'highpass', vol: 0.15 }); this.tone(1900, t + 0.02, 0.05, { vol: 0.03, type: 'square', lp: 4000 }); break;
      case 'bumpcar': this.noise(t, 0.16, { f: 900, fTo: 200, vol: 0.24 * p }); this.tone(150, t, 0.2, { vol: 0.2 * p, type: 'triangle', to: 70 }); this.tone(420, t + 0.02, 0.12, { vol: 0.05 * p, type: 'triangle', to: 260 }); break;
      case 'creak': this.tone(190 * p, t, 0.55, { vol: 0.045, type: 'sawtooth', to: 260 * p, lp: 1500, q: 7, vib: 17, vibAmt: 34, a: 0.06, verb: 0.3 }); break;
      case 'chute': this.noise(t, 0.32, { f: 500, fTo: 2300, ft: 'bandpass', q: 0.8, vol: 0.32, a: 0.03 }); this.noise(t + 0.24, 0.24, { f: 1500, fTo: 240, vol: 0.34 }); this.tone(120, t + 0.24, 0.22, { vol: 0.16, to: 58 }); break;
      case 'ding': this.tone(1318, t, 1.1, { vol: 0.09, type: 'triangle', verb: 0.4 }); this.tone(2637, t, 0.6, { vol: 0.03 }); break;
      case 'zip': this.tone(300, t, 0.5, { vol: 0.04 * p, type: 'sawtooth', to: 900, lp: 2200, q: 3 }); this.noise(t, 0.5, { f: 1800, fTo: 4200, ft: 'bandpass', q: 2, vol: 0.07 * p, a: 0.06 }); break;
      case 'boo': this.tone(230 * p, t, 1.5, { vol: 0.07, to: 420 * p, glide: 0.8, vib: 5.5, vibAmt: 26, a: 0.2, verb: 0.8 }); this.tone(233 * p, t + 0.02, 1.5, { vol: 0.05, type: 'triangle', to: 430 * p, glide: 0.8, vib: 6.1, vibAmt: 24, a: 0.2, verb: 0.8 }); break;
      case 'thrill': this.tone(196, t, 0.5, { vol: 0.07, type: 'sawtooth', lp: 1500, verb: 0.6 }); this.tone(233, t, 0.5, { vol: 0.06, type: 'sawtooth', lp: 1500, verb: 0.6 }); this.tone(277, t, 0.5, { vol: 0.06, type: 'sawtooth', lp: 1500, verb: 0.6 }); break;
      // ---- pets and dragons with a character
      case 'growl': this.tone(92 * p, t, 0.85, { vol: 0.13, type: 'sawtooth', to: 78 * p, lp: 520, q: 3, vib: 27, vibAmt: 22, a: 0.08 }); this.tone(138 * p, t, 0.8, { vol: 0.06, type: 'square', lp: 420, vib: 31, vibAmt: 26, a: 0.1 }); this.noise(t, 0.8, { f: 420, ft: 'bandpass', q: 1.2, vol: 0.06, a: 0.1 }); break;
      case 'sniff': for (const d of [0, 0.16, 0.32, 0.6, 0.76]) this.noise(t + d, 0.09, { f: 1900 * p, fTo: 900 * p, ft: 'bandpass', q: 1.6, vol: 0.075, a: 0.02 }); break;
      case 'shakeoff': for (let i = 0; i < 9; i++) this.noise(t + i * 0.085, 0.07, { f: (i % 2 ? 1500 : 1050) * p, ft: 'bandpass', q: 1, vol: 0.075 }); break;
      case 'yawn': this.tone(260 * p, t, 0.95, { vol: 0.075, type: 'sawtooth', to: 150 * p, lp: 1100, q: 2, vib: 5, vibAmt: 7, a: 0.22 }); this.tone(330 * p, t + 0.1, 0.4, { vol: 0.03, to: 420 * p, a: 0.1 }); this.noise(t, 1, { f: 900 * p, fTo: 500, ft: 'bandpass', q: 1, vol: 0.05, a: 0.3 }); break;
      case 'sneeze': this.noise(t, 0.22, { f: 700 * p, fTo: 2200 * p, ft: 'bandpass', q: 1.4, vol: 0.06, a: 0.15 }); this.noise(t + 0.28, 0.28, { f: 3600, fTo: 600, vol: 0.22 }); this.tone(420 * p, t + 0.28, 0.16, { vol: 0.1, type: 'square', to: 190 * p, lp: 1800 }); break;
      case 'nibble': for (const d of [0, 0.11, 0.21]) { this.noise(t + d, 0.06, { f: 2400 * p, fTo: 1000 * p, ft: 'bandpass', q: 1.2, vol: 0.11 }); this.tone(230 * p, t + d, 0.04, { vol: 0.04, type: 'square', lp: 900 }); } break;
      case 'burp': this.tone(105 * p, t, 0.55, { vol: 0.16, type: 'sawtooth', to: 62 * p, lp: 560, q: 4, vib: 18, vibAmt: 14 }); break;
      case 'trill': for (let i = 0; i < 5; i++) this.tone((620 + (i % 2) * 240 + i * 40) * p, t + i * 0.07, 0.085, { vol: 0.065, type: 'triangle', to: (760 + (i % 2) * 260) * p }); break;
      case 'lion': this.tone(130 * p, t, 1.05, { vol: 0.2, type: 'sawtooth', to: 74 * p, lp: 1000, q: 2.4, vib: 22, vibAmt: 20, a: 0.05, verb: 0.35 }); this.tone(196 * p, t + 0.02, 0.8, { vol: 0.09, type: 'square', to: 110 * p, lp: 900, vib: 25, vibAmt: 24, a: 0.05 }); this.noise(t, 0.95, { f: 900, fTo: 320, ft: 'bandpass', q: 0.8, vol: 0.14, a: 0.06, verb: 0.3 }); break;
      case 'whistle': this.tone(1480, t, 0.17, { vol: 0.1, to: 2350, a: 0.02, verb: 0.4 }); this.tone(2350, t + 0.2, 0.5, { vol: 0.12, to: 1650, glide: 0.42, a: 0.02, vib: 7, vibAmt: 22, verb: 0.6 }); this.noise(t, 0.6, { f: 2600, ft: 'bandpass', q: 6, vol: 0.03 }); break;
      case 'sonic': this.noise(t, 0.16, { f: 7000, fTo: 900, vol: 0.5, a: 0.002 }); this.noise(t + 0.03, 1.5, { f: 900, fTo: 60, vol: 0.5, a: 0.004, verb: 0.6 }); this.tone(120, t, 0.9, { vol: 0.42, to: 30 }); this.noise(t + 0.24, 1, { f: 1600, fTo: 120, vol: 0.2, a: 0.004, verb: 0.5 }); break;
      case 'hatch': [72, 76, 79, 84, 88, 91].forEach((n, i) => this.tone(NOTE(n), t + i * 0.09, 0.6, { vol: 0.08, type: 'triangle', verb: 0.6 })); this.noise(t, 0.5, { f: 3000, ft: 'bandpass', q: 0.7, vol: 0.14 }); break;
    }
  }
  breakSound(mat) { if (!this.ctx) return; const t = this.now; const f = { stone: 1400, wood: 700, grass: 500, sand: 1800, snow: 2200, glass: 5000, leaves: 2600 }[mat] || 1000; this.noise(t, 0.16, { f, vol: 0.2, fTo: f * 0.4 }); if (mat === 'glass') this.tone(2400, t, 0.3, { vol: 0.05, to: 1800 }); if (mat === 'wood') this.tone(160, t, 0.1, { vol: 0.12 }); }
  hitBlock(mat) { if (!this.ctx) return; const f = { stone: 1600, wood: 800, grass: 600, sand: 2000, snow: 2400, glass: 4000, leaves: 3000 }[mat] || 1200; this.noise(this.now, 0.05, { f, vol: 0.07 }); }
  step(mat) { if (!this.ctx) return; const f = { stone: 1300, wood: 700, grass: 520, sand: 1700, snow: 2100, glass: 3000, leaves: 2200 }[mat] || 900; this.noise(this.now, 0.07, { f: f * (0.85 + Math.random() * 0.3), vol: 0.05 }); }
  cry(sp, vol = 1) {
    if (!this.ctx || !sp.cry) return; const t = this.now; const c = sp.cry; const b = c.base * (0.94 + Math.random() * 0.12), L = c.len, v = 0.11 * vol;
    switch (c.shape) {
      case 'hum': this.tone(b, t, L, { vol: v, to: b * 1.2, fm: c.mod, fmAmt: 0.6, vib: 7, vibAmt: 6, verb: 0.2 }); break;
      case 'chirp': this.tone(b, t, L * 0.5, { vol: v, to: b * 1.8, fm: c.mod, fmAmt: 1 }); this.tone(b * 1.6, t + L * 0.45, L * 0.5, { vol: v * 0.8, to: b, fm: c.mod }); break;
      case 'quack': this.tone(b, t, L, { vol: v, type: 'square', lp: 1600, q: 4, to: b * 0.8 }); this.tone(b * 1.05, t + L, L * 0.8, { vol: v * 0.7, type: 'square', lp: 1400, q: 4, to: b * 0.75 }); break;
      case 'buzz': this.tone(b, t, L * 1.5, { vol: v * 0.7, type: 'sawtooth', lp: 3000, vib: 40, vibAmt: 40, to: b * 1.3 }); break;
      case 'call': this.tone(b, t, L, { vol: v, to: b * 2.2, glide: L * 0.7, vib: 5, vibAmt: 8, verb: 0.4, type: 'triangle' }); break;
      case 'squeak': this.tone(b, t, L, { vol: v, to: b * 1.6 }); this.tone(b * 1.4, t + L, L, { vol: v * 0.8, to: b * 2 }); break;
      case 'whirr': this.tone(b, t, L, { vol: v, type: 'sawtooth', lp: 2000, vib: 30, vibAmt: 60, to: b * 1.5 }); break;
      case 'moan': this.tone(b * 1.5, t, L, { vol: v, to: b * 0.8, vib: 4, vibAmt: 10, verb: 0.6, type: 'triangle' }); this.tone(b * 1.51, t, L, { vol: v * 0.5, to: b * 0.81, verb: 0.6 }); break;
      case 'chime': [0, 4, 7, 12].forEach((s, i) => this.tone(b * Math.pow(2, s / 12), t + i * 0.07, 0.6, { vol: v * 0.7, verb: 0.7, fm: 3.5, fmAmt: 0.4 })); break;
      case 'song': this.tone(b, t, L, { vol: v, to: b * 1.9, glide: L, vib: 3, vibAmt: 12, verb: 0.7 }); this.tone(b * 1.9, t + L * 0.9, L * 0.8, { vol: v * 0.7, to: b * 1.3, verb: 0.7 }); break;
      case 'pop': this.tone(b, t, L, { vol: v, to: b * 2.5, glide: 0.06 }); this.tone(b * 1.5, t + 0.12, L, { vol: v * 0.7, to: b * 3, glide: 0.05 }); break;
      case 'hoot': this.tone(b, t, L * 0.4, { vol: v * 1.2, to: b * 1.1, verb: 0.7, a: 0.05 }); this.tone(b * 0.84, t + L * 0.5, L * 0.6, { vol: v * 1.2, to: b * 0.8, verb: 0.7, a: 0.05 }); break;
      // dinosaurs: a rumbling roar that drops in pitch; mammoths trumpet
      case 'roar': this.tone(b, t, L, { vol: v * 1.3, type: 'sawtooth', lp: 900, q: 2, to: b * 0.62, vib: 9, vibAmt: 14, verb: 0.5 }); this.tone(b * 0.5, t + 0.04, L, { vol: v * 0.9, type: 'square', lp: 500, to: b * 0.36, verb: 0.4 }); break;
      case 'trumpet': this.tone(b, t, L * 0.35, { vol: v, type: 'sawtooth', lp: 2400, to: b * 1.5, glide: L * 0.3 }); this.tone(b * 1.5, t + L * 0.3, L * 0.7, { vol: v * 1.1, type: 'sawtooth', lp: 2600, vib: 6, vibAmt: 12, to: b * 1.35, verb: 0.4 }); break;
      default: this.tone(b, t, L, { vol: v });
    }
  }
  // ---------------- engines and the flame thrower (looping sounds) ----------------
  engine(type, on) {
    if (!this.ctx) return; const c = this.ctx;
    if (this.eng) { const e = this.eng; e.g.gain.setTargetAtTime(0.0001, this.now, 0.12); setTimeout(() => { try { e.o.stop(); e.n.stop(); if (e.lfo) e.lfo.stop(); } catch (er) { /* already stopped */ } }, 700); this.eng = null; }
    if (!on) return;
    const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.sfxBus); const chop = c.createGain(); chop.connect(g); const mix = c.createGain(); mix.connect(chop);
    const E = ENGINES[type] || ENGINES.kart;
    const o = c.createOscillator(); o.type = type === 'heli' ? 'triangle' : 'sawtooth'; o.frequency.value = E[0];
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; o.connect(lp); lp.connect(mix);
    const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = E[1]; nf.Q.value = 0.8; const ng = c.createGain(); ng.gain.value = E[2]; n.connect(nf); nf.connect(ng); ng.connect(mix);
    let lfo = null; if (type === 'heli' || type === 'boat') { const deep = type === 'heli' ? 0.5 : 0.22; chop.gain.value = 1 - deep; lfo = c.createOscillator(); lfo.frequency.value = type === 'heli' ? 8 : 13; const lg = c.createGain(); lg.gain.value = deep; lfo.connect(lg); lg.connect(chop.gain); lfo.start(); } else chop.gain.value = 1;
    o.start(); n.start(); this.eng = { type, o, n, g, lp, nf, lfo }; g.gain.setTargetAtTime(0.06, this.now, 0.3);
  }
  engineUpdate(k) {
    const e = this.eng; if (!e) return; k = Math.max(0, Math.min(1.5, k)); const t = this.now; const E = ENGINES[e.type] || ENGINES.kart; const base = E[0];
    e.o.frequency.setTargetAtTime(base * (1 + k * 1.5), t, 0.12); e.lp.frequency.setTargetAtTime(350 + k * 1300, t, 0.12); e.nf.frequency.setTargetAtTime(E[1] * 0.78 + k * 900, t, 0.12);
    if (e.lfo) e.lfo.frequency.setTargetAtTime(e.type === 'boat' ? 11 + k * 14 : 5 + k * 9, t, 0.25);
    e.g.gain.setTargetAtTime(0.045 + Math.min(1, k) * 0.085, t, 0.15);
  }
  flame(on) {
    if (!this.ctx) return; const c = this.ctx;
    if (!on) { if (this.fl) { const f = this.fl; f.g.gain.setTargetAtTime(0.0001, this.now, 0.06); setTimeout(() => { try { f.n.stop(); } catch (er) { /* stopped */ } }, 400); this.fl = null; } return; }
    if (this.fl) return; const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.sfxBus);
    const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 700; f1.Q.value = 0.5; n.connect(f1); f1.connect(g); n.start();
    g.gain.setTargetAtTime(0.22, this.now, 0.05); this.fl = { n, g };
  }
  // ---------------- ambience ----------------
  startAmbience() {
    const c = this.ctx; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.value = 0.02;
    s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(); this.wind = { f, g };
  }
  // the sound of rain: k from 0 (none) to 1 (pouring); softer under a roof
  rain(k) {
    if (!this.ctx) return; const c = this.ctx; if (!this.rn) { if (k < 0.02) return; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; const g = c.createGain(); g.gain.value = 0.0001; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.sfxBus); s.start(); this.rn = { s, g, lp, k: 0 }; }
    const r = this.rn; if (Math.abs(k - r.k) > 0.015) { r.k = k; r.g.gain.setTargetAtTime(Math.max(0.0001, k * 0.075), this.now, 0.4); r.lp.frequency.setTargetAtTime(1500 + k * 4200, this.now, 0.4); } else if (k <= 0 && r.k <= 0) { this.rn = null; r.g.gain.setTargetAtTime(0.0001, this.now, 0.3); setTimeout(() => { try { r.s.stop(); } catch (e) { /* stopped */ } }, 1500); }
  }
  // wind rushing past your ears: k from 0 to 1 (flat out). Call it every frame while you are fast; it dies away by itself
  rush(k) {
    if (!this.ctx) return; const c = this.ctx; this.rushAt = performance.now(); if (!this.ru) { if (k < 0.03) return; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.55; bp.frequency.value = 400; const g = c.createGain(); g.gain.value = 0.0001; s.connect(bp); bp.connect(g); g.connect(this.sfxBus); s.start(); this.ru = { s, g, bp, k: 0 }; }
    const r = this.ru; if (Math.abs(k - r.k) > 0.012) { r.k = k; r.g.gain.setTargetAtTime(Math.max(0.0001, k * k * 0.2 + k * 0.05), this.now, 0.12); r.bp.frequency.setTargetAtTime(320 + k * 1900, this.now, 0.15); r.s.playbackRate.setTargetAtTime(0.8 + k * 0.7, this.now, 0.2); }
  }
  rushEnd() { const r = this.ru; if (!r || performance.now() - (this.rushAt || 0) < 160) return; this.ru = null; r.g.gain.setTargetAtTime(0.0001, this.now, 0.15); setTimeout(() => { try { r.s.stop(); } catch (e) { /* stopped */ } }, 900); }
  // thunder rolling in from far away
  thunder(delay = 0.5, v = 1) { if (!this.ctx) return; const t = this.now + delay; this.noise(t, 0.5, { f: 900, fTo: 160, vol: 0.16 * v, a: 0.01 }); this.noise(t + 0.12, 3.2, { f: 210, fTo: 60, vol: 0.34 * v, a: 0.15 }); this.noise(t + 0.9, 2.6, { f: 130, fTo: 50, vol: 0.2 * v, a: 0.5 }); }
  ambience(dt, o) {
    if (!this.ctx) return; this.rushEnd(); this.ambT -= dt; this.windT = (this.windT || 0) - dt;
    if (this.windT <= 0) { this.windT = 0.3; const w = this.wind; const tgt = (o.high ? 0.055 : 0.022) + (o.ocean ? 0.02 : 0);
      w.g.gain.setTargetAtTime(tgt * (0.7 + 0.3 * Math.sin(this.now * 0.3)), this.now, 0.5); w.f.frequency.setTargetAtTime(o.high ? 900 : 450 + Math.sin(this.now * 0.21) * 120, this.now, 0.5); }
    if (this.ambT > 0) return; this.ambT = 0.4 + Math.random() * 1.6; const t = this.now;
    if (o.night) { if (Math.random() < 0.7) for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 300, t + i * 0.07, 0.04, { vol: 0.012 }); }
    else if (o.birds && Math.random() < 0.5) { const b = 2200 + Math.random() * 1800; const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) this.tone(b * (1 + (Math.random() - 0.5) * 0.3), t + i * 0.11, 0.08, { vol: 0.015, to: b * 1.3, verb: 0.3 }); }
    if (o.ocean && Math.random() < 0.4) this.noise(t, 2.5, { f: 300, fTo: 900, vol: 0.03, a: 1.0 });
  }
  // the pipe organ in the castle: a chord that hangs in the air
  organ(notes, k = 0) { if (!this.ctx) return; const t = this.now; notes.forEach((n, i) => { for (const [h, v] of [[1, 0.055], [2, 0.035], [3, 0.016], [4, 0.02], [0.5, 0.04]]) this.tone(NOTE(n) * h, t + i * 0.09, 1.9 + (k === 4 ? 1.2 : 0), { vol: v, a: 0.03, vib: 5.6, vibAmt: NOTE(n) * h * 0.004, verb: 0.75 }); }); }
  // ---------------- music ----------------
  // tunes that are written down (Transylvania has them): each instrument plays one note
  lead(kind, n, t, len, dest) {
    const f = NOTE(n); if (kind === 'nai') { this.tone(f, t, len, { vol: 0.055, a: 0.035, vib: 5.4, vibAmt: f * 0.008, dest, verb: 0.45, echo: 0.12 }); this.tone(f * 2, t, len * 0.8, { vol: 0.012, a: 0.03, dest }); this.noise(t, Math.min(0.12, len), { f: f * 2, ft: 'bandpass', q: 3, vol: 0.02, dest }); }
    else if (kind === 'tambal') { this.tone(f, t, Math.max(0.5, len), { vol: 0.05, type: 'triangle', fm: 2.01, fmAmt: 0.5, dest, verb: 0.35 }); this.tone(f * 2, t + 0.012, 0.3, { vol: 0.018, type: 'triangle', dest }); }
    else if (kind === 'organ') { for (const [h, v] of [[1, 0.034], [2, 0.02], [3, 0.009], [4, 0.01]]) this.tone(f * h, t, len * 1.02, { vol: v, a: 0.02, vib: 5.5, vibAmt: f * h * 0.004, dest, verb: 0.55 }); }
    else if (kind === 'fair') { this.tone(f, t, len * 0.92, { vol: 0.03, type: 'square', lp: 2100, a: 0.012, vib: 6.5, vibAmt: f * 0.009, dest, verb: 0.2 }); this.tone(f * 2, t, len * 0.85, { vol: 0.016, type: 'triangle', a: 0.012, dest }); }
    else this.tone(f, t, Math.max(1, len), { vol: 0.04, fm: 3.5, fmAmt: 0.3, dest, verb: 0.6, echo: 0.3 });
  }
  setMode(m) { if (this.mode === m) return; this.mode = m; this.beat = 0; if (this.ctx) this.next = Math.max(this.next, this.now + 0.05); }
  schedule() {
    const c = this.ctx; if (!c || this.vol.music <= 0.001) return;
    const modes = {
      title: { bpm: 76, chords: [[53, 57, 60, 64], [48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60]], bass: [41, 36, 33, 38], scale: [60, 62, 64, 67, 69, 72, 74, 76], arp: 0.45, mel: 0.12, drums: 0 },
      explore: { bpm: 84, chords: [[53, 57, 60, 64], [48, 52, 55, 62], [45, 52, 55, 60], [43, 50, 55, 59]], bass: [41, 36, 33, 31], scale: [60, 62, 64, 67, 69, 72, 74, 76, 79], arp: 0.62, mel: 0.22, drums: 0 },
      night: { bpm: 68, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 52, 55, 59], [40, 47, 52, 55]], bass: [33, 29, 36, 28], scale: [69, 71, 72, 76, 79, 81, 84], arp: 0.4, mel: 0.16, drums: 0, bell: true },
      xmas: { bpm: 112, chords: [[55, 59, 62, 67], [52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 60]], bass: [43, 40, 36, 38], scale: [67, 69, 71, 74, 76, 79, 81, 83], arp: 0.85, mel: 0.38, drums: 0, bell: true, sleigh: true },
      lava: { bpm: 104, chords: [[45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55], [40, 44, 47, 52]], bass: [33, 29, 31, 28], scale: [57, 59, 60, 62, 64, 65, 68, 69], arp: 0.6, mel: 0.3, drums: 1 },
      lavanight: { bpm: 78, chords: [[45, 48, 52, 57], [41, 45, 48, 53], [40, 44, 47, 52], [45, 48, 52, 57]], bass: [33, 29, 28, 33], scale: [57, 60, 62, 64, 65, 68, 69], arp: 0.45, mel: 0.18, drums: 0 },
      // Runeheim: a Nordic-flavoured dorian tune by day, a slow aurora drone by night
      norse: { bpm: 92, chords: [[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [48, 55, 60, 64]], bass: [38, 36, 34, 36], scale: [62, 64, 65, 67, 69, 71, 72, 74, 76], arp: 0.55, mel: 0.3, drums: 0, bell: true },
      norsenight: { bpm: 64, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 59], [45, 52, 57, 60]], bass: [38, 34, 31, 33], scale: [62, 65, 67, 69, 72, 74, 77], arp: 0.38, mel: 0.16, drums: 0, bell: true },
      // Sunsand Egypt: a hijaz-flavoured tune with a bouncy beat by day, a slow starry drone by night
      egypt: { bpm: 96, chords: [[50, 54, 57, 62], [51, 55, 58, 63], [48, 51, 55, 60], [50, 54, 57, 62]], bass: [38, 39, 36, 38], scale: [62, 63, 66, 67, 69, 70, 72, 74, 75], arp: 0.6, mel: 0.34, drums: 1 },
      egyptnight: { bpm: 66, chords: [[50, 54, 57, 62], [48, 51, 55, 60], [51, 55, 58, 63], [50, 57, 62, 66]], bass: [38, 36, 39, 38], scale: [62, 63, 66, 67, 69, 70, 74], arp: 0.4, mel: 0.18, drums: 0, bell: true },
      // Dino Island: a stomping, adventurous tune by day; a slow, mysterious jungle night
      dino: { bpm: 100, chords: [[48, 55, 60, 64], [46, 53, 58, 62], [44, 51, 56, 60], [46, 53, 58, 62]], bass: [36, 34, 32, 34], scale: [60, 62, 63, 65, 67, 68, 70, 72, 74], arp: 0.55, mel: 0.32, drums: 1 },
      dinonight: { bpm: 70, chords: [[45, 52, 57, 60], [44, 51, 56, 60], [41, 48, 53, 57], [43, 50, 55, 59]], bass: [33, 32, 29, 31], scale: [57, 60, 62, 64, 65, 67, 69, 72], arp: 0.4, mel: 0.16, drums: 0, bell: true },
      xmasnight: { bpm: 72, chords: [[55, 59, 62, 67], [47, 50, 54, 59], [48, 52, 55, 60], [50, 54, 57, 62]], bass: [43, 35, 36, 38], scale: [71, 74, 76, 79, 81, 83, 86], arp: 0.5, mel: 0.2, drums: 0, bell: true },
      // Transylvania: a round dance for the pan flute by day, bells and mist by night, a crooked waltz for the organ in the castle, a barrel organ in the park
      dracula: { bpm: 108, lead: 'nai', chords: [[50, 57, 62, 65], [48, 55, 60, 64], [45, 52, 57, 61], [50, 57, 62, 65]], bass: [38, 36, 33, 38], scale: [62, 64, 65, 68, 69, 71, 72, 74], arp: 0.5, mel: 0, drums: 0, pluck: true, tune: [74, 0, 77, 76, 74, 0, 69, 0, 71, 72, 74, 71, 69, 0, 0, 0, 72, 0, 76, 74, 72, 0, 67, 0, 69, 71, 72, 69, 67, 0, 0, 0, 69, 0, 73, 74, 76, 0, 81, 0, 80, 77, 76, 74, 73, 0, 69, 0, 74, 76, 77, 76, 74, 72, 69, 68, 69, 0, 74, 0, 74, 0, 0, 0] },
      draculanight: { bpm: 66, lead: 'bell', chords: [[50, 57, 62, 65], [46, 53, 58, 62], [45, 52, 57, 61], [50, 57, 62, 65]], bass: [38, 34, 33, 38], scale: [62, 65, 68, 69, 74, 77], arp: 0.3, mel: 0, drums: 0, bell: true, tune: [74, 0, 0, 0, 77, 0, 76, 0, 73, 0, 0, 0, 0, 0, 0, 0, 70, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 0, 0, 0, 0, 0, 69, 0, 0, 0, 73, 0, 76, 0, 80, 0, 0, 0, 77, 0, 0, 0, 74, 0, 0, 0, 0, 0, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0] },
      castle: { bpm: 96, bar: 6, lead: 'organ', chords: [[50, 57, 62, 65], [45, 52, 57, 61], [43, 50, 55, 58], [45, 52, 57, 61]], bass: [38, 33, 31, 33], scale: [62, 65, 69], arp: 0, mel: 0, drums: 0, waltz: true, tune: [74, 0, 73, 0, 74, 0, 77, 0, 0, 0, 76, 0, 73, 0, 72, 0, 73, 0, 69, 0, 0, 0, 0, 0, 70, 0, 69, 0, 70, 0, 74, 0, 0, 0, 72, 0, 70, 0, 69, 0, 67, 0, 69, 0, 0, 0, 0, 0, 74, 0, 73, 0, 74, 0, 81, 0, 0, 0, 80, 0, 79, 0, 78, 0, 77, 0, 76, 0, 0, 0, 0, 0, 70, 0, 74, 0, 79, 0, 77, 0, 76, 0, 73, 0, 69, 0, 73, 0, 76, 0, 74, 0, 0, 0, 0, 0] },
      park: { bpm: 132, lead: 'fair', chords: [[48, 55, 60, 64], [47, 55, 59, 62], [45, 52, 57, 60], [43, 50, 55, 59]], bass: [36, 43, 41, 43], scale: [72, 74, 76, 79], arp: 0, mel: 0, drums: 0, oompah: true, tune: [72, 0, 76, 0, 79, 0, 76, 0, 77, 76, 74, 72, 71, 0, 67, 0, 71, 0, 74, 0, 77, 0, 74, 0, 76, 74, 72, 71, 72, 0, 0, 0, 69, 0, 72, 0, 76, 0, 72, 0, 74, 72, 71, 69, 76, 0, 0, 0, 71, 74, 79, 77, 76, 74, 71, 67, 72, 0, 67, 0, 72, 0, 0, 0] },
      count: { bpm: 152, lead: 'organ', chords: [[50, 53, 57, 62], [46, 50, 53, 58], [43, 46, 50, 55], [45, 49, 52, 57]], bass: [38, 34, 31, 33], scale: [62, 64, 65, 67, 69, 70, 73, 74], arp: 0.5, mel: 0, drums: 1, tune: [74, 0, 74, 73, 74, 0, 77, 0, 76, 0, 74, 0, 73, 0, 69, 0, 70, 0, 70, 69, 70, 0, 74, 0, 72, 0, 70, 0, 69, 0, 65, 0, 67, 0, 70, 0, 74, 0, 79, 0, 77, 76, 74, 72, 70, 0, 67, 0, 69, 0, 73, 0, 76, 0, 79, 0, 81, 0, 80, 0, 81, 0, 0, 0] },
      battle: { bpm: 136, chords: [[50, 53, 57, 62], [46, 50, 53, 58], [48, 52, 55, 60], [45, 49, 52, 57]], bass: [38, 34, 36, 33], scale: [62, 64, 65, 67, 69, 70, 72, 74], arp: 0.9, mel: 0.3, drums: 1 },
      gym: { bpm: 148, chords: [[52, 55, 59, 64], [48, 52, 55, 60], [50, 53, 57, 62], [47, 50, 55, 59]], bass: [40, 36, 38, 35], scale: [64, 66, 67, 69, 71, 72, 74, 76], arp: 0.95, mel: 0.38, drums: 1 },
      champion: { bpm: 156, chords: [[50, 54, 57, 62], [55, 59, 62, 67], [52, 55, 59, 64], [57, 61, 64, 69]], bass: [38, 43, 40, 45], scale: [62, 64, 66, 67, 69, 71, 73, 74], arp: 1, mel: 0.45, drums: 1 },
    };
    const M = modes[this.mode] || modes.explore; const spb = 60 / M.bpm / 2; // 8th notes
    while (this.next < c.currentTime + 0.2) {
      const t = this.next, b = this.beat; const L8 = M.bar || 8, bar = Math.floor(b / L8), ci = Math.floor(bar / 2) % 4, chord = M.chords[ci];
      const dest = this.musicBus;
      if (M.tune) { const T = M.tune, n = T[b % T.length], turn = Math.floor(b / T.length) % 3; if (n && turn < 2) { let l = 1; while (l < 8 && !T[(b + l) % T.length]) l++; this.lead(M.lead, n, t, spb * l * 0.96, dest); } }
      if (M.waltz) { const q = b % 6; if (q === 0) this.tone(NOTE(M.bass[ci]), t, spb * 1.8, { vol: 0.075, type: 'triangle', dest }); else if (q === 2 || q === 4) for (const n of chord.slice(1)) this.tone(NOTE(n), t, spb * 0.9, { vol: 0.018, type: 'triangle', dest, verb: 0.3 }); }
      if (M.oompah) { const q = b % 4; if (q === 0) this.tone(NOTE(M.bass[ci] + (b % 8 ? 7 : 0)), t, spb * 0.9, { vol: 0.08, type: 'triangle', dest }); else if (q === 2) for (const n of chord.slice(1)) this.tone(NOTE(n + 12), t, spb * 0.6, { vol: 0.016, type: 'square', lp: 1700, dest }); if (b % 2 === 0) this.noise(t, 0.03, { f: 6500, ft: 'highpass', vol: b % 4 ? 0.02 : 0.01, dest }); }
      if (M.pluck) { const q = b % 8; if (q === 0 || q === 3 || q === 6) this.lead('tambal', chord[q ? 2 : 1] + (q === 6 ? 12 : 0), t, 0.5, dest); if (q % 2 === 1) this.noise(t, 0.03, { f: 5200, ft: 'highpass', vol: 0.012, dest }); }
      if (b % (L8 * 2) === 0) { for (const n of chord) { this.tone(NOTE(n), t, spb * L8 * 2, { vol: 0.022, type: 'sawtooth', lp: M.drums ? 1400 : 900, a: 0.6, dest, verb: 0.5, detune: -6 }); this.tone(NOTE(n), t, spb * L8 * 2, { vol: 0.018, type: 'sawtooth', lp: 800, a: 0.7, dest, detune: 7 }); } }
      if (M.drums) { if (b % 2 === 0) this.tone(NOTE(M.bass[ci]), t, spb * 0.9, { vol: 0.09, type: 'square', lp: 420, dest }); }
      else if (b % L8 === 0 && !M.waltz && !M.oompah) this.tone(NOTE(M.bass[ci]), t, spb * 7.5, { vol: 0.07, a: 0.05, dest });
      if (Math.random() < M.arp && (M.drums || b % 1 === 0)) { const n = chord[(b * 3 + bar) % 4] + 12 + (b % 8 > 5 ? 12 : 0); this.tone(NOTE(n), t, M.bell ? 1.2 : 0.35, { vol: M.bell ? 0.03 : 0.035, type: M.drums ? 'sawtooth' : 'triangle', lp: 2600, dest, echo: M.drums ? 0.1 : 0.35, fm: M.bell ? 3.5 : 0, fmAmt: 0.3 }); }
      if (b % 4 === 0 && Math.random() < M.mel) { const n = M.scale[Math.floor(Math.random() * M.scale.length)] + (M.bell ? 0 : 0); this.tone(NOTE(n), t, spb * 3.5, { vol: 0.03, vib: 5, vibAmt: 3, dest, echo: 0.3, verb: 0.4, a: 0.03 }); }
      if (M.sleigh) { this.noise(t, 0.06, { f: 8500, ft: 'highpass', vol: b % 2 ? 0.012 : 0.022, dest }); if (b % 4 === 2) this.noise(t, 0.12, { f: 7000, ft: 'highpass', vol: 0.03, dest }); }
      if (M.drums) {
        if (b % 4 === 0) this.tone(120, t, 0.25, { vol: 0.22, to: 40, glide: 0.12, dest });
        if (b % 4 === 2) this.noise(t, 0.14, { f: 1800, ft: 'bandpass', q: 0.7, vol: 0.12, dest });
        this.noise(t, 0.04, { f: 7000, ft: 'highpass', vol: b % 2 ? 0.025 : 0.04, dest });
      }
      this.next += spb; this.beat++;
    }
  }
}
