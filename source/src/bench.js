// How strong is this device? A small stopwatch for the graphics card (where the browser allows it), and "Test my graphics": a
// half-minute flight round the island at every graphics level, which then picks the best one that stays smooth.
import { shared } from './look.js';
import { W, D, SEA } from './world.js';

export class GpuTimer {
  constructor(renderer) { const gl = renderer.getContext(); this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = []; this.on = null; this.ms = 0; this.n = 0; this.skip = 0; }
  reset() { this.ms = 0; this.n = 0; }
  begin() { if (!this.ext || this.on || this.q.length > 4 || (this.skip = (this.skip + 1) % 3)) return; const q = this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.on = q; }
  end() { if (this.on) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.q.push(this.on); this.on = null; } while (this.q.length) { const q = this.q[0], gl = this.gl; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break; this.q.shift(); if (!gl.getParameter(this.ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 500) { this.n++; this.ms = this.n < 3 ? ms : this.ms + (ms - this.ms) * 0.12; } } gl.deleteQuery(q); } }
}
export function gpuName(renderer) { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); const n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); const m = n.match(/ANGLE \([^,]*, ([^,(]+)/); return ((m ? m[1] : n).replace(/ANGLE|Direct3D.*|OpenGL.*|Vulkan.*/g, '').trim() || n).slice(0, 60); } catch (e) { return 'unknown'; } }
const device = () => { const u = navigator.userAgent; const os = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : 'device'; const br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'browser'; return `${os}, ${br}`; };

const NAME = { low: 'Low', medium: 'Medium', high: 'High', ray: 'Ray Traced' }, ORDER = ['low', 'medium', 'high', 'ray'];
export class Bench {
  constructor(g) { this.g = g; this.on = false; this.R = []; }
  // o.levels: which levels can run here; o.set(level): switch to it; o.done(): give the game back
  start(o) {
    const g = this.g; if (this.on) return; this.o = o; this.on = true; this.R = []; this.i = -1; this.back = { q: g.settings.quality, auto: g.settings.autoQuality, scale: g.renderScale, state: g.state, time: g.sky.time, cam: g.camera.position.clone(), quat: g.camera.quaternion.clone(), wx: g.weather.forced, fov: g.camera.fov }; g.settings.autoQuality = false; g.sky.time = 0.36; g.weather.force('clear'); g.state = 'bench'; document.body.classList.add('bench'); this.secs = o.secs || 6.2;
    let el = document.getElementById('bench'); if (!el) { el = document.createElement('div'); el.id = 'bench'; document.body.appendChild(el); } el.innerHTML = '<div class="bn-bar"><b></b><i><u></u></i><button class="btn small">Stop</button></div>'; el.className = 'run'; this.el = el; el.querySelector('button').onclick = () => this.finish(true); this.next();
  }
  next() { this.i++; const L = this.o.levels; if (this.i >= L.length) { this.finish(false); return; } this.g.renderScale = 1; this.o.set(L[this.i]); this.t = 0; this.fr = []; this.last = 0; if (this.g.gpu) this.g.gpu.reset(); this.el.querySelector('b').textContent = `Testing ${NAME[L[this.i]]}…`; }
  // called every frame instead of the game: fly round the island and note how long each picture took
  update(raw, cam) {
    const T = this.secs, a = (this.t / T) * Math.PI * 1.1 + 0.6, r = 104 - 40 * Math.sin((this.t / T) * Math.PI), y = SEA + 30 + 12 * Math.sin(a * 2); const w = this.g.world, x = W / 2 + Math.cos(a) * r, z = D / 2 + Math.sin(a) * r, gy = w.groundAt(Math.floor(x), Math.floor(z)); cam.position.set(x, Math.max(y, gy + 9), z); cam.lookAt(W / 2 + Math.cos(a + 0.9) * r * 0.5, SEA + 8, D / 2 + Math.sin(a + 0.9) * r * 0.5); cam.updateMatrixWorld();
    this.t += Math.min(raw, 0.25); if (this.t > 0.9 && !document.hidden) this.fr.push(raw); this.el.querySelector('u').style.width = Math.round(((this.i + Math.min(1, this.t / T)) / this.o.levels.length) * 100) + '%';
    if (this.t >= T) { const f = this.fr.slice().sort((p, q) => p - q), n = f.length || 1, avg = n / (f.reduce((s, v) => s + v, 0) || 1), low = 1 / (f[Math.min(n - 1, Math.floor(n * 0.98))] || 1); this.R.push({ q: this.o.levels[this.i], fps: Math.round(avg), low: Math.round(low), gpu: this.g.gpu && this.g.gpu.n > 3 ? +this.g.gpu.ms.toFixed(1) : null }); this.next(); }
  }
  finish(stopped) {
    const g = this.g, B = this.back; this.on = false; document.body.classList.remove('bench'); g.sky.time = B.time; g.weather.force(B.wx); g.state = B.state; g.camera.position.copy(B.cam); g.camera.quaternion.copy(B.quat); g.renderScale = B.scale; g.settings.autoQuality = B.auto;
    if (stopped || !this.R.length) { this.o.set(B.q); this.el.className = ''; this.el.innerHTML = ''; this.o.done(null); return; }
    const goal = g.touchCapable ? 42 : 55; let pick = this.R[0].q; for (const r of this.R) if (r.fps >= goal && r.low >= goal * 0.55) pick = r.q; this.pick = pick; this.o.set(pick); const s = g.renderer.getSize(this._v || (this._v = new g.THREE.Vector2()));
    const text = `Legends of Jesse & Elea ${g.version || ''} graphics test\n${device()}, ${gpuName(g.renderer)}\n${s.x} × ${s.y}, pixel ratio ${(window.devicePixelRatio || 1).toFixed(2)}\n` + this.R.map((r) => `${NAME[r.q]}: ${r.fps} fps, slowest ${r.low}${r.gpu !== null ? `, card ${r.gpu} ms` : ''}`).join('\n') + `\nBest for this device: ${NAME[pick]}`; this.text = text;
    const star = (q) => (q === pick ? ' class="best"' : ''); this.el.className = 'done'; this.el.innerHTML = `<div class="bn-card"><h2>Your graphics</h2><p>${NAME[pick]} is the best look that stays smooth here, so it is switched on.</p><table>${this.R.map((r) => `<tr${star(r.q)}><td>${NAME[r.q]}</td><td><i><u style="width:${Math.min(100, Math.round((r.fps / 60) * 100))}%"></u></i></td><td>${r.fps} fps</td></tr>`).join('')}</table><div class="bn-btns"><button class="btn primary" data-a="ok">Great!</button><button class="btn" data-a="copy">Copy results</button></div></div>`;
    this.el.querySelector('[data-a=ok]').onclick = () => { this.el.className = ''; this.el.innerHTML = ''; this.o.done(pick); }; const c = this.el.querySelector('[data-a=copy]'); c.onclick = async () => { try { await navigator.clipboard.writeText(text); c.textContent = 'Copied! Paste it to send it'; } catch (e) { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'width:100%;height:110px;margin-top:10px'; c.replaceWith(t); t.select(); } };
  }
}
export { ORDER, NAME };
void shared;
