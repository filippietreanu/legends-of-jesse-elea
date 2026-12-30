// What you see of a race on the screen: your place, the lap, the clock, five lights at the start, the turbo, and a little map of the track with everybody
// on it. After the race: who came in when.
import { icon } from '../icons.js';
import { PAINTS } from '../war/wheels.js';
import { TEAMS } from './cars.js';

export const clock = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };
export const nth = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
const css = (c) => `#${c.toString(16).padStart(6, '0')}`;
export class RaceHud {
  constructor(g) { this.g = g; this.el = null; this.key = ''; this.vis = false; this.mt = 0; this.pop = 0; }
  make() {
    const e = (this.el = document.createElement('div')); e.className = 'race'; e.innerHTML = `<div class="top"><div class="pl"><b>1</b><sup>st</sup><small>/ 8</small></div><div class="mid"><div class="lp"></div><div class="tm">0:00.0</div></div></div><div class="lamps">${'<i></i>'.repeat(5)}</div><div class="tb0"><span>${icon('bolt')}</span><i><u></u></i></div><canvas width="260" height="260"></canvas>`; document.body.appendChild(e);
    const q = (s) => e.querySelector(s); this.q = { pl: q('.pl'), n: q('.pl b'), th: q('.pl sup'), of: q('.pl small'), lp: q('.lp'), tm: q('.tm'), lamps: q('.lamps'), L: [...e.querySelectorAll('.lamps i')], tb: q('.tb0 u'), tw: q('.tb0'), c: q('canvas') };
  }
  show(v, R) { if (v && !this.el) this.make(); if (v && R) this.draw0(R); if (this.vis === v) return; this.vis = v; if (this.el) this.el.style.display = v ? '' : 'none'; document.body.classList.toggle('in-race', v); if (!v) document.body.classList.remove('race-grid'); this.key = ''; }
  // the track, seen from above, turned so that you drive away from the bottom at the start
  draw0(R) {
    const t = R.track, c = (this.base = this.base || document.createElement('canvas')), S = 260; c.width = c.height = S; const g = c.getContext('2d'), w = t.x1 - t.x0, h = t.z1 - t.z0, k = (S - 34) / Math.max(w, h); this.at = (x, z) => [S / 2 + (x - (t.x0 + t.x1) / 2) * k, S / 2 + (z - (t.z0 + t.z1) / 2) * k];
    g.clearRect(0, 0, S, S); g.lineJoin = g.lineCap = 'round'; for (const [lw, col] of [[17, 'rgba(8,12,24,.62)'], [10, '#f2f4fa']]) { g.beginPath(); for (let i = 0; i <= t.n; i += 2) { const p = this.at(t.X[i % t.n], t.Z[i % t.n]); if (i) g.lineTo(...p); else g.moveTo(...p); } g.closePath(); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); } const p = this.at(t.X[0], t.Z[0]); g.save(); g.translate(...p); g.rotate(Math.atan2(t.TZ[0], t.TX[0])); g.fillStyle = '#e8322e'; g.fillRect(-3, -11, 6, 22); g.restore();
  }
  map(R) {
    const c = this.q.c, g = c.getContext('2d'), dot = (x, z, r, col, rim) => { const p = this.at(x, z); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = rim; g.stroke(); }; g.clearRect(0, 0, 260, 260); g.drawImage(this.base, 0, 0); for (const a of R.ai) if (a.at) dot(a.at.x, a.at.z, 8, css((R.kind === 'f1' ? TEAMS[a.k % TEAMS.length] : PAINTS[a.k % PAINTS.length])[0]), '#10141f'); for (const f of R.friends.values()) if (f.at) dot(f.at.x, f.at.z, 9, '#7dffb2', '#10141f'); if (R.v) dot(R.v.pos.x, R.v.pos.z, 12, '#ffd23a', '#ffffff');
  }
  update(dt, R) {
    const q = this.q, on = this.g.state === 'play' || this.g.state === 'pause'; if (!q) return; this.el.style.visibility = on && document.body.dataset.menu !== '1' ? '' : 'hidden'; const race = R.mode === 'race', laps = R.R.laps, lap = Math.min(laps, R.lap + 1), grid = R.state === 'grid', key = [R.place, lap, grid ? R.lit : -1, race, R.over ? 1 : 0, R.count].join();
    if (key !== this.key) { if (this.key && this.last !== R.place && race && !grid) { this.pop = 0.4; } this.last = R.place; this.key = key; document.body.classList.toggle('race-grid', grid); q.pl.style.display = race ? '' : 'none'; q.n.textContent = R.place; q.th.textContent = nth(R.place); q.of.textContent = `/ ${R.count}`; q.lp.textContent = R.over ? 'Finished!' : race ? (lap === laps ? 'Last lap' : `Lap ${lap} of ${laps}`) : `Practice · lap ${R.lap + 1}`; q.lamps.style.display = grid ? '' : 'none'; q.L.forEach((l, i) => l.classList.toggle('on', i < R.lit)); q.pl.classList.toggle('first', R.place === 1); }
    if (this.pop > 0) { this.pop -= dt; q.pl.style.transform = `scale(${1 + Math.max(0, this.pop) * 0.7})`; } q.tm.textContent = clock(R.mode === 'race' ? R.time : R.lapT); q.tb.style.width = `${Math.round(R.turbo * 100)}%`; q.tw.classList.toggle('hot', !!(R.ctl && R.ctl.boost && R.turbo > 0)); this.mt -= dt; if (this.mt <= 0) { this.mt = 0.1; this.map(R); }
  }
  // the table after a race, as part of the panel that asks what you want to do next (club.js)
  table(o, R) { const me = o.L.findIndex((l) => l[2] === -1); return `<div class="rtab">${o.L.slice(0, 8).map(([n, t, k, est], i) => `<div class="${i === me ? 'me' : ''}"><b>${i + 1}</b><i style="background:${k === -1 ? '#ffd23a' : k === -2 ? '#7dffb2' : css((R.kind === 'f1' ? TEAMS[k % TEAMS.length] : PAINTS[k % PAINTS.length])[0])}"></i><span>${n}</span><small>${est ? '' : clock(t)}</small></div>`).join('')}</div>`; }
  dispose() { if (this.el) this.el.remove(); this.el = null; this.vis = false; document.body.classList.remove('in-race', 'race-grid'); }
}
