// What you see while you fly: the score and the feed of the tank battle, and on top of that who is in your sights, where the others are when you can not see
// them, a warning when a missile is behind you, and in a free flight the points and the stars.
import * as THREE from 'three';
import { TankHud } from '../tanks/hud.js';
import { SIDES } from '../tanks/battle.js';
import { icon } from '../icons.js';
import { clamp } from '../util.js';

const tv = new THREE.Vector3(), DIAMOND = '<svg viewBox="0 0 60 60"><path d="M30 4 56 30 30 56 4 30Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M30 0v10M30 50v10M0 30h10M50 30h10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>', ARROW = '<svg viewBox="0 0 40 40"><path d="M20 3 35 33 20 26 5 33Z" fill="currentColor" stroke="#0b1020" stroke-width="2.5" stroke-linejoin="round"/></svg>';
export class AirHud extends TankHud {
  make() {
    super.make(); const e = this.el; e.classList.add('air'); const add = (c, h = '') => { const q = document.createElement('div'); q.className = c; q.innerHTML = h; e.appendChild(q); return q; }; this.q.lk = add('lk', DIAMOND + '<b></b>'); this.q.ms = add('ms', `${icon('missile')}<span></span>`); this.q.st = add('st'); this.q.ar = [0, 1, 2, 3].map(() => add('ar', ARROW + '<small></small>'));
  }
  show(v) { super.show(v); document.body.classList.toggle('in-air', !!v); if (v && this.q) { this.q.lk.style.display = this.q.ms.style.display = this.q.st.style.display = 'none'; for (const a of this.q.ar) a.style.display = 'none'; } }
  update(dt) {
    super.update(dt); const T = this.T, q = this.q, g = this.g; if (!q || !this.vis) return; const free = T.mode === 'free', H = T.heat, cam = g.camera, W = innerWidth, S = innerHeight, me = T.crew.find((c) => c.who === 'me'), v = me && me.v;
    if (free) { const p = String(H.points); if (q.a.textContent !== p) q.a.textContent = p; if (q.an.textContent !== 'Points') q.an.textContent = 'Points'; const k = H.stars; if (k !== this.stars) { this.stars = k; q.st.style.display = k ? '' : 'none'; q.st.innerHTML = [0, 1, 2, 3, 4].map((i) => `<i class="${i < k ? 'on' : ''}">★</i>`).join(''); } q.st.classList.toggle('calm', !!(k && H.calm > 9)); } else if (this.stars) { this.stars = 0; q.st.style.display = 'none'; }
    // who is in my sights
    const L = v && g.riding === v && v.lk; if (L && L.s) { tv.set(L.s.p.x, L.s.p.y, L.s.p.z).project(cam); const on = tv.z < 1 && Math.abs(tv.x) < 1 && Math.abs(tv.y) < 1; q.lk.style.display = on ? '' : 'none'; if (on) { const s = clamp(210 / Math.max(6, L.s.d), 0.55, 1.9); q.lk.style.transform = `translate(${((tv.x + 1) / 2) * W}px,${((1 - tv.y) / 2) * S}px) translate(-50%,-50%) scale(${(s * (L.on ? 1 : 1.5 - L.t * 0.9)).toFixed(2)})`; q.lk.classList.toggle('on', L.on); const t = L.on ? `${Math.round(L.s.d)} m` : ''; if (q.lk.lastChild.textContent !== t) q.lk.lastChild.textContent = t; } } else q.lk.style.display = 'none';
    // a missile behind me
    const M = v ? T.after(me) : null; q.ms.style.display = M ? '' : 'none'; if (!!M !== this.wn) { this.wn = !!M; this.el.classList.toggle('warn', this.wn); } if (M) { const t = g.touchUI && g.touchUI.on ? 'Missile! Tap Roll!' : 'Missile! Press Space!'; if (q.ms.lastChild.textContent !== t) q.ms.lastChild.textContent = t; this.bp = (this.bp || 0) - dt; if (this.bp <= 0) { this.bp = clamp(M.d / 150, 0.09, 0.6); g.audio.sfx('beep', 1.7); } }
    // where the others are, when they are not in the picture
    const E = []; if (v) for (const c of T.crew) if (c.side !== me.side && T.up(c)) { const p = T.posOf(c); E.push({ p, d: v.pos.distanceTo(p) }); } E.sort((a, b) => a.d - b.d); let n = 0; const A = []; for (const o of E) { if (n > 3) break; tv.set(o.p.x, o.p.y + 1.5, o.p.z).project(cam); const back = tv.z > 1; if (!back && Math.abs(tv.x) < 0.9 && Math.abs(tv.y) < 0.86) continue; let x = tv.x, y = tv.y; if (back) { x = -x; y = -y; } const l = Math.hypot(x * W, y * S) || 1, ux = (x * W) / l, uy = (y * S) / l, an = Math.atan2(ux, uy); let R = Math.min(W * 0.36, S * 0.36); for (const e of A) if (Math.abs(Math.atan2(Math.sin(an - e), Math.cos(an - e))) < 0.2) R += Math.min(34, S * 0.075); A.push(an); /* (two in the same direction: one arrow behind the other) */ const a = q.ar[n++]; a.style.display = ''; a.style.transform = `translate(${W / 2 + ux * R * 1.25}px,${S / 2 - uy * R}px) translate(-50%,-50%)`; a.firstChild.style.transform = `rotate(${Math.atan2(ux, uy).toFixed(3)}rad)`; a.style.color = SIDES[1 - me.side].css; a.style.opacity = clamp(1.15 - o.d / 260, 0.35, 1).toFixed(2); const t = `${Math.round(o.d)}`; if (a.lastChild.textContent !== t) a.lastChild.textContent = t; } for (; n < 4; n++) q.ar[n].style.display = 'none';
  }
  // names over the other jets, also when they are far away
  plates(out, cam, dir, V3) { const T = this.T; for (const c of T.crew) { if (c.who !== 'ai' || !T.up(c)) continue; const p = T.posOf(c), pos = new V3(p.x, p.y + 4.4, p.z), to = pos.clone().sub(cam.position), d = to.length(); if (d > 210 || to.dot(dir) < 0) continue; const f = Math.max(0, c.hp / c.max); out.push({ pos, html: `<div class="card" style="border-color:${SIDES[c.side].css};font-size:var(--s3)">${c.name}</div><div class="hp${f < 0.35 ? ' low' : ''}" style="width:50px"><div style="width:${f * 100}%;background:${SIDES[c.side].css}"></div></div>`, pr: 1.5 }); } }
  dispose() { super.dispose(); document.body.classList.remove('in-air'); }
}
