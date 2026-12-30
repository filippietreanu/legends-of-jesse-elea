// “Do you want to play?” One player starts something, the others are asked, and as soon as everybody has answered (or after a while) it begins for all.
// o: { key: the letter of its messages, ask(name, info) → { title, say }, busy() → true: not now, me() → what the others need to know about you,
//      go(players, id, data, lead), data(players) → what the one who starts it sends to everybody, icon }
import { icon } from '../icons.js';

export class Lobby {
  constructor(g, o) { this.g = g; this.o = o; this.out = []; this.ask = null; this.id = 0; this.L = null; this.wait = 0; this.joining = 0; this.joinT = 0; this.left = null; }
  mates() { const n = this.g.net; return n && n.active ? [...n.remotes.values()].filter((r) => r.has && !r.away) : []; }
  get myId() { return this.g.net ? this.g.net.myId : 0; }
  nameOf(id) { const n = this.g.net, r = n && n.remotes.get(id); return r ? r.name : 'Your friend'; }
  say(d) { this.out.push(d); }
  get open() { return !!this.L; }
  invite(info) { const g = this.g, m = this.mates(); if (!m.length) return false; this.ask = null; this.id = 1 + Math.floor(Math.random() * 1e6); this.info = info; this.L = [[this.myId, g.heroName || 'Your friend', this.o.me()]]; this.left = new Set(m.map((r) => r.id)); this.wait = 20; this.say({ a: 'i', id: this.id, q: info }); g.ui.toast('Waiting for your friends to join…', 'bonus'); g.audio.sfx('notice'); return true; }
  now() { if (this.L) this.wait = 0.01; }
  show() {
    const A = this.ask, g = this.g, n = this.nameOf(A.from), T = this.o.ask(n, A.info); A.shown = true; if (!g.folk) return; g.folk.panel(null, { word: null, bye: false, title: T.title, say: T.say, tiles: [[icon(this.o.icon), 'Let\'s go!', '', () => { if (this.ask !== A) { g.ui.toast('It has started without you. Ask for the next one!', 'fail'); return; } this.ask = null; this.joining = A.id; this.joinT = 24; this.say({ a: 'j', id: A.id, n: g.heroName || '', p: this.o.me() }); g.ui.toast('You are in! It starts in a moment…', 'good'); }, 1], [icon('hand'), 'Not now', '', () => { if (this.ask === A) { this.ask = null; this.say({ a: 'n', id: A.id }); } }]] });
  }
  // true: the message was for this
  net(from, d) {
    const g = this.g; if (d.a === 'i') { if (this.o.busy()) { this.say({ a: 'n', id: d.id }); return true; } this.ask = { from, id: d.id, info: d.q, t: 18, shown: false }; g.audio.sfx('notice'); if (g.state !== 'play' || g.riding) g.ui.toast(`${this.o.ask(this.nameOf(from), d.q).title}${g.riding ? ' Get out and you can join.' : ''}`, 'bonus'); return true; }
    if (d.a === 'j') { if (this.L && d.id === this.id) { this.left.delete(from); if (!this.L.some((q) => q[0] === from)) this.L.push([from, String(d.n || this.nameOf(from)).slice(0, 14), d.p]); g.ui.toast(`${this.nameOf(from)} is in!`, 'good'); g.audio.sfx('ding'); if (!this.left.size) this.wait = Math.min(this.wait, 1.5); } return true; }
    if (d.a === 'n') { if (this.L && d.id === this.id) { this.left.delete(from); g.ui.toast(`${this.nameOf(from)} says: not now`, 'fail'); if (!this.left.size) this.wait = Math.min(this.wait, 1); } return true; }
    if (d.a === 'g') { if (this.joining && d.id === this.joining && Array.isArray(d.L)) { this.joining = 0; if (g.riding) g.vehicles.dismount(true); if (g.state === 'menu' && g.menuKind === 'folk') { g.ui.closePanels(); g.state = 'play'; g.menuKind = null; } this.o.go(d.L, d.id, d.d, false, from); } else if (this.ask && this.ask.id === d.id) this.ask = null; return true; } return false;
  }
  update(dt) {
    const g = this.g; if (this.ask) { this.ask.t -= dt; if (this.ask.t <= 0) this.ask = null; else if (!this.ask.shown && g.state === 'play' && !g.riding && !this.o.busy()) this.show(); } if (this.joinT > 0) { this.joinT -= dt; if (this.joinT <= 0 && this.joining) { this.joining = 0; g.ui.toast('It has started without you. Ask for the next one!', 'fail'); } }
    if (this.L) { this.wait -= dt; if (this.wait <= 0) { const L = this.L, id = this.id, data = this.o.data(L, this.info); this.L = null; this.say({ a: 'g', id, L, d: data }); this.o.go(L, id, data, true, this.myId); } } this.flush();
  }
  flush() { const n = this.g.net; if (!this.out.length) return; if (!n || !n.active) { this.out.length = 0; this.L = null; return; } if (n.applying) return; for (const m of this.out.splice(0)) this.g.war.tell({ k: this.o.key, ...m }); }
}
