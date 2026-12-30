// The screen in a tank battle: how it stands, how long it still goes on, who has got whom, what you have picked up, and names over the other tanks.
import { icon } from '../icons.js';
import { DROPS } from './drops.js';
import { SIDES } from './battle.js';

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export class TankHud {
  constructor(g, T) { this.g = g; this.T = T; this.el = null; this.vis = false; this.key = ''; this.bt = 0; }
  make() { const e = (this.el = document.createElement('div')); e.className = 'tkh'; e.innerHTML = `<div class="top"><div class="s a"><span></span><b>0</b></div><div class="tm">5:00</div><div class="s b"><b>0</b><span></span></div></div><div class="feed"></div><div class="big"><h2></h2><p></p></div><div class="pw"></div><i class="hit"></i><i class="ow"></i>`; document.body.appendChild(e); const q = (s) => e.querySelector(s); this.q = { a: q('.a b'), an: q('.a span'), b: q('.b b'), bn: q('.b span'), A: q('.a'), B: q('.b'), tm: q('.tm'), feed: q('.feed'), big: q('.big'), h: q('.big h2'), p: q('.big p'), pw: q('.pw'), hit: q('.hit'), ow: q('.ow') }; }
  show(v) { if (v && !this.el) this.make(); this.vis = v; if (this.el) this.el.style.display = v ? '' : 'none'; document.body.classList.toggle('in-tank', v); this.key = ''; if (v) { this.q.feed.innerHTML = ''; this.q.big.classList.remove('on'); } }
  big(t, s = '', len = 2.4) { if (!this.el) return; this.q.h.textContent = t; this.q.p.textContent = s; this.q.big.classList.remove('on'); void this.q.big.offsetWidth; this.q.big.classList.add('on'); this.bt = len; }
  feed(by, c) { if (!this.el || this.T.mode === 'free') return; const e = document.createElement('div'), n = (q) => `<b style="color:${SIDES[q.side].css}">${q.who === 'me' ? 'You' : q.name}</b>`; e.innerHTML = by ? `${n(by)} ${icon('boom')} ${n(c)}` : `${icon('boom')} ${n(c)}`; if ((by && by.who === 'me') || c.who === 'me') e.className = 'me'; this.q.feed.prepend(e); while (this.q.feed.children.length > 4) this.q.feed.lastChild.remove(); setTimeout(() => e.remove(), 6500); }
  hit() { if (!this.el) return; const h = this.q.hit; h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); this.g.audio.sfx('hit', 0.8); }
  hurt() { if (!this.el) return; const h = this.q.ow; h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); }
  update(dt) {
    const T = this.T, q = this.q; if (!q) return; this.el.style.visibility = (this.g.state === 'play' || this.g.state === 'pause') && document.body.dataset.menu !== '1' ? '' : 'hidden'; if (this.bt > 0) { this.bt -= dt; if (this.bt <= 0) q.big.classList.remove('on'); } const me = T.crew.find((c) => c.who === 'me'), a = T.mine, free = T.mode === 'free', pw = me ? ['shield', 'triple', 'rapid'].filter((k) => me[k] > 0).map((k) => k + Math.ceil(me[k])).join() : '', key = [T.score, Math.ceil(T.t), free ? T.my : '', pw, me && me.dead > 0 ? Math.ceil(me.dead) : ''].join('|'); if (key === this.key) return; this.key = key;
    q.a.textContent = free ? T.my : T.score[a]; q.b.textContent = T.score[1 - a]; q.an.textContent = free ? 'Tin cans' : SIDES[a].short; q.bn.textContent = SIDES[1 - a].short; q.A.style.setProperty('--c', SIDES[a].css); q.B.style.setProperty('--c', SIDES[1 - a].css); q.B.style.display = q.tm.style.display = free ? 'none' : ''; q.tm.textContent = clock(Math.ceil(T.t)); q.tm.classList.toggle('low', T.t < 31); q.pw.innerHTML = me ? ['shield', 'triple', 'rapid'].filter((k) => me[k] > 0).map((k) => `<span style="--c:${DROPS[k].css}">${icon(DROPS[k].icon)}${Math.ceil(me[k])}</span>`).join('') : '';
  }
  // names and bars over the others (for the list of name plates in main.js)
  plates(out, cam, dir, V3) { const T = this.T; for (const c of T.crew) { if (c.who === 'me' || !T.up(c) || (c.who === 'mate')) continue; const p = T.posOf(c), pos = new V3(p.x, p.y + 3.7, p.z), to = pos.clone().sub(cam.position), d = to.length(); if (d > 95 || to.dot(dir) < 0) continue; const f = Math.max(0, c.hp / c.max); out.push({ pos, html: `<div class="card" style="border-color:${SIDES[c.side].css};font-size:var(--s3)">${c.name}</div><div class="hp${f < 0.35 ? ' low' : ''}" style="width:54px"><div style="width:${f * 100}%;background:${SIDES[c.side].css}"></div></div>`, pr: 1.5 }); } }
  dispose() { if (this.el) this.el.remove(); this.el = null; document.body.classList.remove('in-tank'); }
}
