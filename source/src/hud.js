// The clean game screen. Walking about you only see hearts, hotbar, crosshair and the small map; everything else (team, pets, coins, clock,
// badges, quests, the name of the place) turns up on its own when something about it changes, and fades again.
//  - note(zone, secs): "this matters right now"        - say(html, o): one small message at a time, top centre, never over the crosshair
//  - pickup(img, n): things you pick up fly into the hotbar or the bag instead of filling the screen with text
//  - tags(list, cam, W, H): name tags that never sit on top of each other, the crosshair, the map or a message
// Settings → Game → Screen: Clean (normal), Full (everything stays on) or Hidden (for a film or a photo).
import * as THREE from 'three';
import { icon, dress } from './icons.js';
import { itemIcon, petIcon } from './textures.js';
import { input } from './input.js';

const $ = (id) => document.getElementById(id);
const ZONES = [['team', 'team'], ['pets', 'pets-hud'], ['coins', 'coins'], ['clock', 'clock'], ['badges', 'badges-hud'], ['quests', 'quests-hud'], ['area', 'biome-label']];
const v3 = new THREE.Vector3(); const hit = (a, b, m = 2) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
// a picture for messages about someone, so a child who can't read yet knows who it is about
const WHO = [[/\bHera\b/, () => petIcon('hera')], [/\bMaisie\b/, () => petIcon('maisie')], [/\bDora\b/, () => petIcon('dora')]];
export class Hud {
  constructor(g) { this.g = g; this.t = {}; this.on = {}; this.q = []; this.cur = null; this.gap = 0; this.known = new Set(); this.flyAt = 0; this.sig = {}; this.slowT = 0; this.quest = new Set(); this.rects = []; this.rectT = 0; this.pool = []; this.now = 0; this.dirty = true; addEventListener('resize', () => { this.dirty = true; this.rectT = 0; for (const p of this.pool) p.key = ''; }); }
  get mode() { const s = this.g.settings; return (s && s.hud) || 'clean'; }
  reset() { this.sig = {}; this.t = {}; this.quest.clear(); this.q.length = 0; this.dirty = true; }
  note(id, secs = 4) { this.t[id] = Math.max(this.t[id] || 0, secs); }
  // ---------------------------------------------------------------- what matters right now
  changed(k, v) { const o = this.sig[k]; this.sig[k] = v; return o !== undefined && o !== v; }
  watch() {
    const g = this.g; if (!g.started || !g.player || !g.world) return;
    if (this.changed('team', g.team.map((m) => `${m.uid}:${m.hp}:${m.level}`).join('|'))) this.note('team', 5); if (this.changed('xp', g.team.map((m) => m.xp).join('|'))) this.note('team', 3.5);
    if (this.changed('coins', g.coins | 0)) { this.note('coins', 3.6); const c = $('coins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    if (this.changed('badges', g.badges.size + (g.champion ? 'c' : ''))) this.note('badges', 8); if (this.changed('night', g.sky.isNight)) this.note('clock', 6); if (this.changed('day', g.dayCount)) { this.note('clock', 6); this.quest.clear(); }
    if (g.health) { const o = this.sig.hp, h = g.health.hp; this.sig.hp = h; if (o !== undefined && h < o) this.hurtT = 3.5; }
    if (g.quests && g.quests.list) for (const q of g.quests.list) if (this.changed('q:' + q.id, `${q.have}:${q.done}`)) { this.quest.add(q.id); this.note('quests', q.done ? 6 : 4); g.ui.questsKey = ''; }
    if (g.pets) { let low = false; if (this.changed('pets', g.pets.list.map((p) => `${p.id}:${p.mode}:${p.with ? 1 : 0}:${p.injured ? 1 : 0}:${Math.ceil(p.hp / 3)}`).join('|'))) this.note('pets', 4.5); for (const p of g.pets.list) if (p.with && (p.injured || p.hp < p.maxHp * 0.3)) low = true; if (low) this.note('pets', 1); }
  }
  slow() { // twice a second: are you standing at a gym?
    const g = this.g; if (!g.started || !g.world || !g.player) return; const P = g.player.pos; if (g.world.gyms) for (const A of g.world.gyms) if (Math.hypot(A.cx - P.x, A.cz - P.z) < 26) { this.note('badges', 1.2); break; }
  }
  tick(dt) {
    this.now += dt; const g = this.g, b = document.body.classList, st = g.state; const menu = st === 'menu', play = st === 'play' || st === 'battle';
    if (menu !== this._menu) { this._menu = menu; b.toggle('in-menu', menu); } const mode = this.mode; if (mode !== this._mode) { this._mode = mode; b.toggle('hud-hidden', mode === 'hidden'); b.toggle('hud-full', mode === 'full'); this.dirty = true; g.ui.questsKey = ''; }
    this.slowT -= dt; if (this.slowT <= 0) { this.slowT = 0.5; if (play) this.slow(); } if (play) this.watch(); if (this.hurtT > 0) this.hurtT -= dt; const jh = this.hurtT > 0; if (jh !== this._jh) { this._jh = jh; b.toggle('just-hurt', jh); }
    let ch = false; for (const [k, id] of ZONES) {
      if (this.t[k] > 0) this.t[k] -= dt; const want = mode === 'full' ? !(input.touch && (k === 'quests' || k === 'pets' && this.t.pets <= 0)) : this.t[k] > 0; const el = $(id);
      if (want && !this.on[k]) { this.on[k] = 1; el.classList.remove('out'); el.classList.add('on'); ch = true; } else if (!want && this.on[k] === 1) { this.on[k] = 0.32; el.classList.add('out'); } else if (!want && this.on[k] > 0) { this.on[k] -= dt; if (this.on[k] <= 0) { this.on[k] = 0; el.classList.remove('on', 'out'); ch = true; } } else if (want && this.on[k] < 1) { this.on[k] = 1; el.classList.remove('out'); }
    }
    if (ch || this.dirty) { this.dirty = false; this.fit(); } this.speak(dt);
  }
  // the column on the left never reaches the thumb stick: what doesn't fit waits its turn
  fit() {
    const H = innerHeight, W = innerWidth, tall = W < 561, top = $('top').getBoundingClientRect().top || 8; let max = H * 0.72;
    if (tall) max = H / 2 - 122 - top - ($('gamechip').classList.contains('hidden') ? 0 : 41); // held upright: the messages sit under this column and above the crosshair
    else if (input.touch) max = H - 158 - top; const d = $('dock'); if (!tall && d) { let y = H; for (const e of [$('prompt'), $('hearts'), $('veh-hud'), $('hotbar')]) { const r = e.getBoundingClientRect(); if (r.height > 1 && r.left < 236 + top) y = Math.min(y, r.top); } if (y < H) max = Math.min(max, y - top - 6); }
    let y = 0; for (const [k, id] of ZONES) { if (k === 'area') continue; const el = $(id); el.classList.remove('full'); if (!this.on[k]) continue; const h = el.offsetHeight + 7; if (y > 0 && y + h > max) el.classList.add('full'); else y += h; }
  }
  // ---------------------------------------------------------------- one message at a time
  say(html, o = {}) {
    const pr = o.pr ?? 1, key = o.key || html; if (this.cur && this.cur.key === key) { this.cur.t = Math.min(this.cur.t, this.cur.ms - 1.2); return; } if (this.q.some((x) => x.key === key)) return;
    const len = html.replace(/<[^>]*>/g, '').length; const ms = o.ms ? o.ms / 1000 : Math.max(2.2, Math.min(7, 1.3 + len * 0.055)); this.q.push({ st: this.g.state, key, html, o, pr, ms, min: Math.max(1.1, ms * (pr > 1 ? 0.75 : 0.55)), at: this.now });
    const norm = this.q.filter((x) => x.pr <= 1); if (norm.length > 4) this.q.splice(this.q.indexOf(norm.find((x) => x.pr === 0) || norm[0]), 1);
  }
  speak(dt) {
    const el = $('say'); if (!el) return; const g = this.g; const lay = !(g.state === 'play' || g.state === 'battle') || $('hud').classList.contains('hidden'); const home = $(lay ? 'toastlay' : 'tc'); if (el.parentNode !== home) home.appendChild(el);
    let c = this.cur; const wait = (m) => lay && (m.pr !== 1 || m.st !== g.state); if (c && wait(c)) { this.q.unshift(c); this.cur = c = null; el.classList.remove('show'); this.gap = 0.2; } // while a window is open only its own messages show; the rest waits until it is closed
    if (c) { c.t += dt; const more = this.q.some((x) => x.pr > 0 || c.pr === 0); if (c.t >= (more ? c.min : c.ms)) { el.classList.remove('show'); this.cur = null; this.gap = 0.2; this.rectT = 0; } return; }
    if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0 && !this.q.length) el.innerHTML = ''; return; } const now = this.now; if (!lay) this.q = this.q.filter((x) => x.pr > 1 || now - x.at < (x.pr ? 14 : 20)); if (!this.q.length) return;
    if (g.state === 'loading') return; let k = -1; for (let i = 0; i < this.q.length; i++) if (!wait(this.q[i]) && (k < 0 || this.q[i].pr > this.q[k].pr)) k = i; if (k < 0) return; const m = this.q.splice(k, 1)[0]; this.cur = m; m.t = 0; const o = m.o;
    el.className = o.kind || ''; el.innerHTML = m.html; void el.offsetWidth; el.classList.add('show'); this.rectT = 0;
  }
  clearTips() { this.q = this.q.filter((x) => x.pr > 0); if (this.cur && this.cur.pr === 0) this.cur.t = this.cur.ms; }
  toast(text, kind = '', img = null) {
    const m = img && /^\+(\d+) ([^.!]+)$/.exec(text); if (m && (this.g.state === 'play' || this.g.state === 'battle')) { this.pickup(img, +m[1], m[2]); return; }
    if (!img) for (const [rx, f] of WHO) if (rx.test(text)) { img = f(); break; } const pic = img ? `<img src="${img}" alt="">` : kind === 'fail' ? icon('alert') : kind === 'bonus' ? icon('star') : '';
    this.say(`${pic}<span class="tx">${dress(text)}</span>`, { kind: kind === 'fail' ? 'fail' : kind === 'good' ? 'good' : '', key: text });
  }
  banner(a, b = '', ms = 2800) { this.say(`<span class="tx"><b>${dress(a)}</b>${b ? `<small>${dress(b)}</small>` : ''}</span>`, { kind: 'title', pr: 2, ms: Math.max(1700, Math.min(4600, ms)), key: a + b }); }
  hint(text, ms = 6000) { if (this.g.settings && this.g.settings.hints === false) return; this.say(`${icon('tip')}<span class="tx">${dress(text)}</span>`, { pr: 0, ms: Math.min(8000, ms), key: text }); }
  card(img, k, title, sub, o = {}) { this.say(`<img class="${o.px ? 'px' : ''}" src="${img}" alt=""><span class="tx"><span class="k">${dress(k)}</span><b>${dress(title)}</b>${o.tags || ''}${sub ? `<div class="d ${o.long ? 'long' : ''}">${dress(sub)}</div>` : ''}</span>`, { kind: 'card', pr: 3, ms: o.ms || 4800, key: k + title }); }
  // ---------------------------------------------------------------- things you pick up
  pickup(img, n, name) {
    const g = this.g; if (this.mode === 'hidden') return; const bar = [...document.querySelectorAll('#hotbar .slot')]; const i = g.inv.slots.findIndex((k) => k && itemIcon(k) === img); let to = i >= 0 ? bar[i] : null; if (!to) to = document.querySelector('#tbtns [data-hub="items"]'); if (!to) return;
    if (name && name !== 'coins' && !this.known.has(name)) { this.known.add(name); if (this.known.size > 1 || !this.cur) this.say(`<img src="${img}" alt=""><span class="tx"><b>${name}</b></span>`, { key: 'new:' + name, ms: 2000 }); }
    const now = performance.now(); this.flyAt = Math.max(now, Math.min(this.flyAt + 110, now + 900)); const wait = this.flyAt - now;
    setTimeout(() => {
      const r = to.getBoundingClientRect(); if (!r.width) return; const e = document.createElement('div'); e.className = 'fly'; e.innerHTML = `<img src="${img}" alt="">${n > 1 ? `×${n}` : ''}`; document.body.appendChild(e);
      const x0 = innerWidth / 2 - 15 + (Math.random() - 0.5) * 60, y0 = innerHeight * 0.62, x1 = r.left + r.width / 2 - 15, y1 = r.top + r.height / 2 - 15; const T = (x, y, s) => `translate(${x}px, ${y}px) scale(${s})`;
      const a = e.animate ? e.animate([{ transform: T(x0, y0, 0.4), opacity: 0 }, { transform: T(x0, y0 - 26, 1.25), opacity: 1, offset: 0.28 }, { transform: T(x0, y0 - 26, 1.15), opacity: 1, offset: 0.5 }, { transform: T(x1, y1, 0.75), opacity: 0.9 }], { duration: 820, easing: 'ease-in-out' }) : null;
      const end = () => { e.remove(); to.classList.remove('bump'); void to.offsetWidth; to.classList.add('bump'); }; if (a) { a.onfinish = end; a.oncancel = end; } else setTimeout(end, 600);
    }, wait);
  }
  // ---------------------------------------------------------------- name tags
  keepOff(W, H) { // the parts of the screen name tags stay away from, measured a few times a second
    const out = [[W / 2 - 30, H / 2 - 26, W / 2 + 30, H / 2 + 36]]; for (const id of ['tr', 'say', 'hotbar', 'hearts', 'prompt', 'gamechip', 'veh-hud', 'team', 'pets-hud', 'coins', 'clock', 'badges-hud', 'quests-hud', ...(input.touch ? ['t-act', 't-mine', 't-jump', 't-sneak', 't-joyhint'] : [])]) { const e = $(id); if (!e || !e.offsetWidth || (id === 'say' && !this.cur)) continue; const r = e.getBoundingClientRect(); if (r.width) out.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } for (const e of document.querySelectorAll('.tkh .top, .tkh .feed, .tkh .st, .race .top, .army .bars, .army .goal, .railhud.on')) { const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4) out.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } return out;
  }
  tags(list, cam, W, H, dt = 0.016) {
    const root = $('nameplates'), pool = this.pool; while (pool.length < list.length) { const d = document.createElement('div'); d.className = 'np'; d.style.display = 'none'; root.appendChild(d); pool.push({ el: d, key: '', w: 0, h: 0, show: false }); }
    this.rectT -= dt; if (this.rectT <= 0) { this.rectT = 0.25; this.rects = this.keepOff(W, H); }
    const todo = []; for (let i = 0; i < pool.length; i++) {
      const p = pool[i], it = list[i]; p.go = false; if (!it) continue; v3.copy(it.pos).project(cam); if (v3.z > 1 || v3.z < -1) continue; p.x = (v3.x * 0.5 + 0.5) * W; p.y = (-v3.y * 0.5 + 0.5) * H; if (p.x < -60 || p.x > W + 60 || p.y < -20 || p.y > H + 40) continue;
      if (p.key !== it.html) { p.key = it.html; p.el.innerHTML = dress(it.html); p.el.style.display = 'flex'; p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; if (!p.show) p.el.style.display = 'none'; } p.pr = it.pr ?? 3; p.z = v3.z; todo.push(p);
    }
    todo.sort((a, b) => a.pr - b.pr || a.z - b.z); const used = [], max = this.mode === 'full' ? 14 : 7;
    for (const p of todo) {
      if (used.length >= max) break; let y = Math.max(p.h + 3, Math.min(p.y, H - 4)), ok = false; /* (never cut off at the top) */ const w = p.w / 2; const x = Math.max(w + 4, Math.min(W - w - 4, p.x)); if (Math.abs(x - p.x) > w + 20) continue;
      for (let k = 0; k < 4 && !ok; k++) { const r = [x - w, y - p.h, x + w, y]; let up = null; for (const o of this.rects) if (hit(r, o)) { up = o; break; } if (!up) for (const o of used) if (hit(r, o)) { up = o; break; } if (!up) { ok = true; break; } y = up[1] - 3; if (p.y - y > 92 || y - p.h < 2) break; }
      if (!ok) continue; used.push([x - w, y - p.h, x + w, y]); p.go = true; p.tx = x; p.ty = y;
    }
    for (const p of pool) { if (p.go) { if (!p.show) { p.show = true; p.el.style.display = 'flex'; p.sy = p.ty; } p.sy += (p.ty - p.sy) * Math.min(1, Math.abs(p.ty - p.sy) > 60 ? 1 : 0.35); p.el.style.transform = `translate(${p.tx.toFixed(1)}px, ${p.sy.toFixed(1)}px) translate(-50%, -100%)`; } else if (p.show) { p.show = false; p.el.style.display = 'none'; } }
  }
}
