// Play together: one player opens their island, up to three friends join. A friend on the same Wi-Fi sees the island by itself,
// anyone else scans the code on the screen, opens the link or types five letters.
// The devices talk straight to each other (WebRTC); PeerJS's free service only introduces them. Once they are talking that
// service may come and go without anyone noticing, and if the line between two devices drops it is put back by itself.
// Everyone keeps their own team, bag, pets and coins. Shared: where everyone is, what they ride and who walks with them, every
// block built, mined or blown up, explosions, rockets and fireworks, the time of day, the night monsters, quick chat and voices.
//
// Two lanes per friend: one where everything arrives in order (blocks, chat, the world), and a quick one for positions, where a
// late message is simply skipped. If the quick lane doesn't get through, positions go down the other one.
import * as THREE from 'three';
import { Peer } from 'peerjs';
import { RemotePlayer, cleanName } from './remote.js';
import { Voice } from './voice.js';
import { PLAYER_COLORS } from './player.js';
import { wait } from './util.js';

const PREFIX = 'lje2-', NEAR = 'lje2near-', PROTO = 7, MAX = 3; // (PROTO goes up whenever two different versions would no longer see the same island: then both are asked to update)
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const COLORS = PLAYER_COLORS;
export const PHRASES = ['Hi! 👋', 'Follow me!', 'Look at this!', 'Help me!', 'Wow! 😮', 'Let\'s battle!', 'Come here!', 'Haha 😄', 'Good job! ⭐', 'Bye! 👋'];
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }];
const tv = new THREE.Vector3();
const r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0), r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
const now = () => performance.now();
const err = (type) => ({ type });
export const makeCode = () => { let s = ''; for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; };
export const tidyCode = (c) => { const s = String(c || ''); const m = s.match(/[?&]join=([A-Za-z0-9]{5})/); return (m ? m[1] : s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); };
const keepGet = (S, k) => { try { return JSON.parse(S.getItem(k)); } catch (e) { return null; } }, keepSet = (S, k, v) => { try { if (v === null) S.removeItem(k); else S.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } };
const local = () => { try { return localStorage; } catch (e) { return null; } }, session = () => { try { return sessionStorage; } catch (e) { return null; } };

// one friend's line
class Link {
  constructor(conn) { this.conn = conn; this.fast = null; this.fastOk = false; this.last = now(); this.rec = null; this.slowT = 0; }
  get open() { return !!this.conn.open; }
  lane(onMsg) {
    const pc = this.conn.peerConnection; if (!pc || this.fast) return;
    try { const c = pc.createDataChannel('fast', { negotiated: true, id: 99, ordered: false, maxRetransmits: 0 }); this.fast = c; c.onmessage = (e) => { let m = null; try { m = JSON.parse(e.data); } catch (x) { return; } this.last = now(); onMsg(m); }; const tell = () => this.send({ t: 'lane' }); if (c.readyState === 'open') tell(); else c.onopen = tell; } catch (e) { this.fast = null; }
  }
  send(m) { if (!this.conn.open) return false; try { this.conn.send(m); return true; } catch (e) { return false; } }
  quick(m) {
    const c = this.fast; if (this.fastOk && c && c.readyState === 'open' && now() > this.slowT) { if (c.bufferedAmount < 24000) { try { c.send(JSON.stringify(m)); } catch (e) { this.fastOk = false; } } return; }
    const d = this.conn.dataChannel; if (this.conn.open && (!d || d.bufferedAmount < 60000)) this.send(m);
  }
  close() { try { this.conn.close(); } catch (e) { /* already closed */ } }
}

export class Net {
  constructor(g) {
    this.g = g; this.role = null; this.peer = null; this.recs = new Map(); this.link = null; this.remotes = new Map(); this.myId = 0; this.nextId = 1; this.code = null; this.hostName = ''; this.busy = false; this.msg = ''; this.step = ''; this.load = 0; this.job = null; this.bad = false;
    this.sendT = 0; this.seq = 0; this.blockQ = []; this.applying = false; this.monT = 0; this.monN = 0; this.monSeen = 0; this.timeT = 0; this.whoKey = ''; this.whoT = 0; this.petV = 0; this.myPets = []; this.lost = 0; this.inc = null; this.lateB = []; this.gone = new Map();
    const S = session(); this.pid = (S && keepGet(S, 'lje_pid')) || makeCode() + makeCode() + makeCode(); if (S) keepSet(S, 'lje_pid', this.pid);
    this.voice = new Voice(g, this); setInterval(() => this.beat(), 1000);
    document.addEventListener('visibilitychange', () => { this.send({ t: 'away', i: this.myId, on: document.hidden ? 1 : 0 }); if (!document.hidden) { for (const p of [this.peer, this.nearPeer]) this.wake(p); for (const r of this.recs.values()) if (r.link) r.link.last = now(); if (this.link) this.link.last = now(); } });
    window.addEventListener('online', () => { this.wake(this.peer); this.wake(this.nearPeer); }); window.addEventListener('pagehide', (e) => { if (!e.persisted) this.send(this.isHost ? { t: 'away', i: 0, on: 1, shut: 1 } : { t: 'bye', i: this.myId }); });
  }
  get ice() { return (window.__peerOpts && window.__peerOpts.config && window.__peerOpts.config.iceServers) || ICE; }
  get active() { return !!this.role; }
  get isHost() { return this.role === 'host'; }
  get isGuest() { return this.role === 'guest'; }
  get count() { return this.remotes.size + (this.role ? 1 : 0); }
  myName() { return cleanName(this.g.settings.name || (this.g.myHeroName && this.g.myHeroName()) || 'Explorer').slice(0, 12); }
  myColor() { return (this.g.netColor ?? this.g.settings.color ?? 0) % COLORS.length; }
  url() { const base = location.protocol.startsWith('http') && !/claude/.test(location.hostname) ? location.href.split('?')[0].split('#')[0] : 'https://filippietreanu.github.io/legends-of-jesse-elea/'; return `${base}?join=${this.code}`; }
  tell(t, step, load) { this.msg = t; if (step !== undefined) this.step = step; if (load !== undefined) this.load = load; if (this.onStatus) this.onStatus(); }
  // ---------------------------------------------------------------- the introducing service
  signIn(id, ms = 12000) {
    return new Promise((ok, no) => {
      const o = Object.assign({ debug: 0, config: { iceServers: ICE, sdpSemantics: 'unified-plan' } }, window.__peerOpts || {}); let p, done = false; try { p = id ? new Peer(id, o) : new Peer(o); } catch (e) { no(err('browser')); return; }
      const t = setTimeout(() => { if (!done) { done = true; p.destroy(); no(err('server-error')); } }, ms);
      p.on('open', () => { p._tries = 0; if (!done) { done = true; clearTimeout(t); ok(p); } });
      p.on('error', (e) => { if (done || e.type === 'peer-unavailable') return; done = true; clearTimeout(t); try { p.destroy(); } catch (x) { /* fine */ } no(e); });
      // signed out (a phone going to sleep does that): quietly sign in again
      p.on('disconnected', () => { if (!p.destroyed) { p._tries = (p._tries || 0) + 1; clearTimeout(p._re); p._re = setTimeout(() => this.wake(p), Math.min(10000, 500 * 2 ** Math.min(5, p._tries))); } });
    });
  }
  wake(p) { if (p && !p.destroyed && p.disconnected) { try { p.reconnect(); } catch (e) { /* the next try will do it */ } } }
  async ready(ms = 9000) { if (!this.peer || this.peer.destroyed) this.peer = await this.signIn(null); if (this.peer.open) return this.peer; this.wake(this.peer); const t0 = now(); while (now() - t0 < ms) { if (this.peer && this.peer.open) return this.peer; await wait(150); } try { this.peer.destroy(); } catch (e) { /* fine */ } this.peer = await this.signIn(null); return this.peer; }
  dial(id, ms) {
    return new Promise((ok, no) => {
      const peer = this.peer; let over = false; const conn = peer.connect(id, { reliable: true }); if (!conn) { no(err('network')); return; } const link = new Link(conn);
      const end = (f, v) => { if (over) return; over = true; clearTimeout(t); peer.off('error', bad); f(v); }; const bad = (e) => { if (e.type === 'peer-unavailable' && String(e.message).includes(id)) { end(no, err('peer-unavailable')); link.close(); } };
      const t = setTimeout(() => { end(no, err('timeout')); link.close(); }, ms); peer.on('error', bad); conn.on('open', () => end(ok, link)); conn.on('error', () => end(no, err('webrtc'))); conn.on('close', () => end(no, err('webrtc')));
    });
  }
  // ---------------------------------------------------------------- opening my island
  async host() {
    if (this.role || this.busy) return; this.busy = true; this.bad = false; this.tell('Opening your island…', 'open'); const job = (this.job = {}); const L = local(), old = L && keepGet(L, 'lje_code'); // the same code all day, so a link your friend already has keeps working
    const saved = old && Date.now() - old.at < 20 * 3600e3 ? old.code : null; let why = null;
    for (let k = 0; k < 7 && this.job === job; k++) {
      const code = saved && k < 3 ? saved : makeCode();
      try { const p = await this.signIn(PREFIX + code); if (this.job !== job) { p.destroy(); return; } this.dropPeer(); if (L) keepSet(L, 'lje_code', { code, at: Date.now() }); this.opened(p, code); return; } catch (e) { why = e; if (e.type === 'browser' || e.type === 'browser-incompatible') break; if (e.type === 'unavailable-id') { await wait(saved && k < 2 ? 2200 : 50); continue; } this.tell('Still knocking at the connection service…', 'open'); await wait(1200 + k * 900); }
    }
    if (this.job === job) this.fail(why || err('network'));
  }
  opened(p, code) {
    const g = this.g; this.peer = p; this.role = 'host'; this.code = code; this.myId = 0; this.busy = false; this.job = null; g.netColor = undefined; this.hookWorld(); this.tell('', 'hosting'); p.on('connection', (c) => this.accept(c));
    g.ui.toast('Your island is open! Friends on your Wi-Fi can see it already.', 'bonus'); g.audio.sfx('shrine'); this.changed(); this.openNear().catch(() => {}); const S = session(); if (S) keepSet(S, 'lje_hosting', { at: Date.now() });
  }
  // the page was reloaded while friends were here: open the island again (same code), and they come back by themselves
  resume() { const S = session(), h = S && keepGet(S, 'lje_hosting'); if (h && Date.now() - h.at < 6 * 3600e3 && !this.role && !this.busy) this.host(); }
  accept(conn) {
    const link = new Link(conn); const late = setTimeout(() => { if (!link.rec) link.close(); }, 30000); const take = (m) => { link.last = now(); if (m && m.t === 'lane') { link.fastOk = true; return; } try { this.fromGuest(link, m); } catch (e) { console.error('play together', e); } };
    conn.on('open', () => link.lane(take)); conn.on('data', take); const gone = () => { clearTimeout(late); if (link.rec && link.rec.link === link) this.guestLost(link.rec); }; conn.on('close', gone); conn.on('error', gone);
  }
  // colours are kept different, so everyone can tell who is who
  freeColor(want, me) { const used = new Set([this.myColor()]); for (const r of this.recs.values()) if (r !== me) used.add(r.who.color); if (!used.has(want)) return want; for (let i = 1; i < COLORS.length; i++) { const c = (want + i) % COLORS.length; if (!used.has(c)) return c; } return want; }
  fromGuest(link, m) {
    const g = this.g; if (!m || typeof m !== 'object') return; let rec = link.rec;
    if (m.t === 'hello') {
      if (!link.open) { link.conn.once('open', () => this.fromGuest(link, m)); return; }
      if (m.v !== PROTO) { link.send({ t: 'old' }); return; } const pid = String(m.pid || ''); rec = [...this.recs.values()].find((r) => r.pid === pid && pid); const back = !!rec;
      if (!rec) { if (this.recs.size >= MAX) { const idle = [...this.recs.values()].find((r) => !r.link); if (idle) this.dropGuest(idle, true); else { link.send({ t: 'full' }); setTimeout(() => link.close(), 1200); return; } } rec = { id: this.nextId++, pid, who: {}, blind: 0 }; this.recs.set(rec.id, rec); }
      const was = rec.link; rec.link = link; link.rec = rec; rec.lostAt = 0; rec.blind = 0; if (was && was !== link) was.close(); rec.who = Object.assign({}, m.who, { name: cleanName(m.who && m.who.name).slice(0, 12), color: this.freeColor(Math.abs((m.who && m.who.color) | 0) % COLORS.length, rec) });
      const inside = back && m.re && m.seed === g.world.seed && m.theme === g.world.theme; this.sendWorld(rec, inside ? 're' : 'new'); const R = this.addRemote(rec.id, rec.who); R.away = false; R.buf = []; R.lastN = -1; R.off = undefined; this.broadcast({ t: 'who', i: rec.id, w: rec.who, new: back ? 0 : 1 }, rec.id);
      if (!back) { g.ui.banner(`${rec.who.name} joined your island!`, 'Playing together', 2600); g.audio.sfx('fanfare'); if (g.pvp) g.pvp.joined(); } this.changed(); return;
    }
    if (!rec || rec.link !== link) return; const R = this.remotes.get(rec.id);
    switch (m.t) {
      case 's': m.i = rec.id; if (R) R.push(m); this.quickAll(m, rec.id); break;
      case 'who': { const w = Object.assign({}, m.w); w.name = cleanName(w.name).slice(0, 12); w.color = this.freeColor(Math.abs(w.color | 0) % COLORS.length, rec); rec.who = Object.assign(rec.who, w); if (R) R.setWho(rec.who); this.broadcast({ t: 'who', i: rec.id, w: rec.who }, rec.id); this.changed(); break; }
      case 'hb': this.sees(rec, m); break;
      case 'b': this.applyBlocks(m.e); this.broadcast({ t: 'b', e: this.settle(m.e) }); break;
      case 'fx': m.i = rec.id; this.playFx(m); this.broadcast(m, rec.id); break;
      case 'say': m.i = rec.id; this.showSay(m); this.broadcast(m, rec.id); break;
      case 'mic': m.i = rec.id; rec.who.mic = m.on ? 1 : 0; this.setMic(rec.id, m.on); this.broadcast(m, rec.id); break;
      case 'v': m.i = rec.id; if (m.to === 0) this.voice.onSignal(rec.id, m.d); else this.sendTo(m.to, m); break;
      case 'pvb': m.from = rec.id; if (m.to === 0) { if (g.pvp) g.pvp.onMsg(m); } else this.sendTo(m.to, m); break;
      case 'mh': { const mon = g.monsters.list.find((x) => x.nid === m.id && x.alive); if (mon) mon.hurt(m.n, { from: m.f ? tv.set(m.f[0], m.f[1], m.f[2]).clone() : null, by: 'remote', who: rec.id, fire: m.fire, freeze: m.frz, knock: m.k, soft: m.soft }); break; }
      case 'away': if (R) R.away = !!m.on; m.i = rec.id; this.broadcast(m, rec.id); break;
      case 'loaded': rec.inside = true; rec.insideAt = now(); if (g.drac) g.drac.greet(rec.id); if (g.war) g.war.greet(); if (g.warIsle) g.warIsle.greet(); if (g.coasterKit) g.coasterKit.tell(); if (this.voice.on) this.voice.connect(rec.id); break;
      case 'bye': this.dropGuest(rec); break;
    }
  }
  guestLost(rec) { rec.link = null; rec.lostAt = now(); const R = this.remotes.get(rec.id); if (R) R.away = true; this.voice.close(rec.id); this.broadcast({ t: 'away', i: rec.id, on: 1 }); this.changed(); }
  dropGuest(rec, quiet) {
    if (!this.recs.has(rec.id)) return; this.recs.delete(rec.id); if (rec.link) { const l = rec.link; rec.link = null; l.rec = null; setTimeout(() => l.close(), 200); } if (this.g.pvp) this.g.pvp.left(rec.id); this.voice.close(rec.id); this.removeRemote(rec.id); this.broadcast({ t: 'pl', i: rec.id }); if (!quiet) this.g.ui.toast(`${rec.who.name || 'Your friend'} left your island`, ''); this.changed();
  }
  // the whole island for a friend: the recipe (seed), and every block that is different from it
  sendWorld(rec, how) {
    const g = this.g, w = g.world, P = g.player.pos, l = rec.link; const a = new Uint32Array(w.edits.size); let k = 0; for (const [i, b] of w.edits) a[k++] = i * 256 + b; const step = 15000, parts = Math.ceil(a.length / step); rec.inside = how === 're';
    l.send({ t: 'welcome', v: PROTO, how, id: rec.id, color: rec.who.color, seed: w.seed, theme: w.theme, extras: w.extras || null, time: g.sky.time, day: g.dayCount, host: this.myName(), at: [r2(P.x), r2(P.y), r2(P.z)], parts, players: [{ i: 0, w: this.who() }, ...[...this.recs.values()].filter((r) => r !== rec && r.who.name).map((r) => ({ i: r.id, w: r.who }))] });
    for (let i = 0; i < parts; i++) l.send({ t: 'w', k: i, d: a.slice(i * step, (i + 1) * step).buffer });
  }
  setSail(name, portal) { if (!this.isHost) return; this.broadcast({ t: 'sail', name, portal: portal ? 1 : 0 }); for (const r of this.recs.values()) r.inside = false; }
  landed() { if (!this.isHost) return; this.hookWorld(); this.blockQ = []; for (const r of this.recs.values()) if (r.link) this.sendWorld(r, 'new'); }
  broadcast(m, except) { if (this.isHost) for (const r of this.recs.values()) if (r.id !== except && r.link) r.link.send(m); }
  quickAll(m, except) { if (this.isHost) for (const r of this.recs.values()) if (r.id !== except && r.link && r.inside) r.link.quick(m); }
  sendTo(id, m) { const r = this.recs.get(id); if (r && r.link) r.link.send(m); }
  send(m) { if (this.isHost) this.broadcast(m); else if (this.link) this.link.send(m); }
  quick(m) { if (this.isHost) this.quickAll(m); else if (this.link) this.link.quick(m); }
  sendPvb(to, m) { m.t = 'pvb'; m.to = to; m.from = this.myId; if (this.isHost) this.sendTo(to, m); else if (this.link) this.link.send(m); }
  sendVoice(to, d) { const m = { t: 'v', to, i: this.myId, d }; if (this.isHost) this.sendTo(to, m); else if (this.link) this.link.send(m); }
  sayMic(on) { this.send({ t: 'mic', i: this.myId, on: on ? 1 : 0 }); }
  setMic(id, on) { const r = this.remotes.get(id); if (!r) return; if (!!on !== r.mic && on) this.g.ui.toast(`${r.name} turned the microphone on. You can hear each other now!`, 'bonus'); r.mic = !!on; if (on) this.voice.connect(id); this.changed(); }
  stop() {
    const g = this.g, S = session(); if (S) keepSet(S, 'lje_hosting', null); this.job = null; this.busy = false; if (!this.role && !this.peer) return; if (this.role) this.send({ t: 'bye', i: this.myId }); if (g.pvp) g.pvp.left(-1); this.voice.stop(); const links = [...this.recs.values()].map((r) => r.link).filter(Boolean); if (this.link) links.push(this.link); this.recs.clear(); this.link = null; for (const id of [...this.remotes.keys()]) this.removeRemote(id);
    const peers = [this.peer, this.nearPeer]; this.peer = this.nearPeer = null; setTimeout(() => { for (const l of links) l.close(); for (const p of peers) try { if (p) p.destroy(); } catch (e) { /* fine */ } }, 350); this.role = null; this.code = null; this.lost = 0; if (g.monsters) g.monsters.net = false; if (g.netColor !== undefined) { g.netColor = undefined; g.player && g.player.rebuild(); } this.tell('', ''); this.changed();
  }
  dropPeer() { const p = this.peer; this.peer = null; if (p) try { p.destroy(); } catch (e) { /* fine */ } }
  cancel() { this.job = null; this.busy = false; if (this.link && !this.role) { this.link.close(); this.link = null; } this.inc = null; this.tell('', ''); }
  // ---------------------------------------------------------------- friends on the same Wi-Fi: devices at home share one public address,
  // and a scrambled version of it is where an open island leaves a note
  async wifi() {
    if (this.wifiKey && now() - this.wifiAt < 300e3) return this.wifiKey; if (window.__wifi) return window.__wifi; if (!window.RTCPeerConnection || !(window.crypto && crypto.subtle)) return null; const pc = new RTCPeerConnection({ iceServers: [ICE[0]] }); let v4 = null, v6 = null;
    try { pc.createDataChannel('x'); const done = new Promise((ok) => { const t = setTimeout(ok, 3500); pc.onicecandidate = (e) => { if (!e.candidate) { clearTimeout(t); ok(); return; } const c = e.candidate.candidate || ''; if (!/ typ srflx/.test(c)) return; const ip = c.split(' ')[4] || ''; if (ip.includes('.')) { v4 = ip; clearTimeout(t); ok(); } else if (ip.includes(':')) v6 = ip.split(':').slice(0, 4).join(':'); }; }); await pc.setLocalDescription(await pc.createOffer()); await done; } catch (e) { /* no luck */ } finally { pc.close(); }
    const ip = v4 || v6; if (!ip) return null; const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jesse-elea|' + ip))); let s = ''; for (let i = 0; i < 12; i++) s += CODE_CHARS[h[i] % CODE_CHARS.length]; this.wifiKey = s; this.wifiAt = now(); return s;
  }
  async openNear() {
    const key = await this.wifi(); if (!key || !this.isHost) return;
    for (let k = 1; k <= 3 && this.isHost; k++) { let p = null; try { p = await this.signIn(NEAR + key + '-' + k); } catch (e) { if (e.type !== 'unavailable-id') await wait(1500); continue; } if (!this.isHost) { p.destroy(); return; } this.nearPeer = p; p.on('connection', (c) => c.on('open', () => { try { c.send({ t: 'near', code: this.code, name: this.myName(), color: this.myColor(), theme: this.g.world.theme, n: this.count }); } catch (e) { /* they'll ask again */ } setTimeout(() => { try { c.close(); } catch (e) { /* fine */ } }, 3000); })); return; }
  }
  // the open islands around: [{ code, name, theme, n }]
  async look() {
    if (this.role || this.busy || this.looking) return this.found || []; this.looking = true; const got = [];
    try { const key = await this.wifi(); if (key) { await this.ready(); await Promise.all([1, 2, 3].map(async (k) => { try { const l = await this.dial(NEAR + key + '-' + k, 7000); await new Promise((ok) => { const t = setTimeout(ok, 3000); l.conn.on('data', (m) => { if (m && m.t === 'near' && tidyCode(m.code).length === 5) { got.push({ code: tidyCode(m.code), name: cleanName(m.name), color: (m.color | 0) % COLORS.length, theme: String(m.theme), n: m.n | 0 }); clearTimeout(t); ok(); } }); }); l.close(); } catch (e) { /* nobody there */ } })); } } catch (e) { /* try again in a moment */ }
    this.looking = false; this.found = got.filter((x, i) => got.findIndex((y) => y.code === x.code) === i); this.lookedAt = now(); if (!this.role && this.onStatus) this.onStatus(); return this.found;
  }
  // ---------------------------------------------------------------- joining a friend: keeps trying for a while (their device may be asleep)
  async join(raw) {
    const code = tidyCode(raw); if (code.length !== 5) { this.bad = true; this.tell('Codes have 5 letters and numbers. Check it and try again.', ''); return; } if (this.role || this.busy) return; this.busy = true; this.bad = false; this.code = code; const job = (this.job = { t0: now() }); let why = err('timeout'), n = 0;
    while (this.job === job && now() - job.t0 < 80000) {
      n++; this.tell(n === 1 ? 'Looking for the island…' : why.type === 'peer-unavailable' ? 'The island isn\'t open yet. Is your friend\'s game open? Still looking…' : 'Trying another way in…', 'find', 0);
      try { await this.ready(); if (this.job !== job) return; const link = await this.dial(PREFIX + code, 12000); if (this.job !== job) { link.close(); return; } this.tell('Found it! Shaking hands…', 'connect', 0); const m = await this.knock(link, false); if (m.t === 'full' || m.t === 'old') { link.close(); this.fail(err(m.t)); return; } return; } catch (e) { why = e && e.type ? e : err('network'); if (why.type === 'browser' || why.type === 'browser-incompatible') break; await wait(why.type === 'peer-unavailable' ? 2200 : 900); }
    }
    if (this.job === job) this.fail(why);
  }
  knock(link, re) {
    return new Promise((ok, no) => {
      const g = this.g; let done = false; const t = setTimeout(() => { if (!done) { done = true; link.close(); no(err('timeout')); } }, 12000);
      const take = (m) => { link.last = now(); if (m && m.t === 'lane') { link.fastOk = true; return; } if (!done && m && (m.t === 'welcome' || m.t === 'full' || m.t === 'old')) { done = true; clearTimeout(t); if (m.t === 'welcome') this.link = link; ok(m); } if (this.link === link) this.fromHost(m).catch((e) => console.error('play together', e)); };
      link.lane(take); link.conn.on('data', take); link.conn.on('close', () => { if (!done) { done = true; clearTimeout(t); no(err('webrtc')); } else if (this.role === 'guest') this.hostLost(link); else if (this.link === link) { this.link = null; this.inc = null; this.busy = false; this.join(this.code); } }); link.send({ t: 'hello', v: PROTO, pid: this.pid, re: re ? 1 : 0, seed: g.world && g.world.seed, theme: g.world && g.world.theme, who: this.who() });
    });
  }
  async fromHost(m) {
    const g = this.g; if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'welcome': this.lateB = []; this.inc = { m, got: [], need: m.parts | 0, n: 0 }; if (!this.inc.need) await this.arrive(); else if (m.how !== 're') this.tell('Unpacking the island…', 'load', 0.02); break;
      case 'w': { const I = this.inc; if (!I) break; const d = m.d instanceof ArrayBuffer ? m.d : m.d.buffer.slice(m.d.byteOffset, m.d.byteOffset + m.d.byteLength); I.got[m.k] = new Uint32Array(d); I.n++; if (I.m.how !== 're') this.tell('Unpacking the island…', 'load', I.n / I.need); if (I.n >= I.need) await this.arrive(); break; }
      case 'who': { const isNew = !this.remotes.has(m.i); const R = this.addRemote(m.i, m.w); if (R && isNew && m.new) { g.ui.toast(`${R.name} joined the island!`, 'bonus'); if (g.pvp) g.pvp.joined(); if (this.voice.on) this.voice.connect(m.i); } this.changed(); break; }
      case 'pl': { const r = this.remotes.get(m.i); if (r) g.ui.toast(`${r.name} left the island`, ''); if (g.pvp) g.pvp.left(m.i); this.voice.close(m.i); this.removeRemote(m.i); this.changed(); break; }
      case 's': { const r = this.remotes.get(m.i); if (r) r.push(m); break; }
      case 'hb': this.time(m); break;
      case 'again': if (this.link) this.link.slowT = now() + 8000; this.whoKey = ''; break; // someone can't see me: say it all again, the sure way
      case 'b': if (this.inc || !this.role || g.state === 'loading') this.lateB.push(m.e); else this.applyBlocks(m.e); break;
      case 'fx': if (g.state !== 'loading') this.playFx(m); break;
      case 'say': this.showSay(m); break;
      case 'mic': this.setMic(m.i, m.on); break;
      case 'v': if (m.to === this.myId) this.voice.onSignal(m.i, m.d); break;
      case 'pvb': if (g.pvp) g.pvp.onMsg(m); break;
      case 'm': if (m.n > this.monSeen && g.monsters && g.state !== 'loading') { this.monSeen = m.n; const t = now(); for (const [k, v] of this.gone) if (t - v > 2500) this.gone.delete(k); g.monsters.applyNet(m.l.filter((e) => !this.gone.has(e[0]))); } break;
      case 'mx': this.gone.set(m.id, now()); if (g.monsters) g.monsters.netGone(m.id, m.die); break;
      case 'kill': g.monsters.netKill(m.type); break;
      case 'dmg': if (g.settings.peaceful || g.state !== 'play') break; g.health.damage(m.n, { from: m.f ? new THREE.Vector3(m.f[0], m.f[1], m.f[2]) : null, kind: m.k }); if (m.slow) g.player.slowT = 1.6; break;
      case 'away': { const r = this.remotes.get(m.i); if (r) r.away = !!m.on; if (m.shut) this.shut = true; break; }
      case 'sail': if (g.guestSail) g.guestSail(m.name, m.portal); break;
      case 'bye': this.over = true; this.goHome(); break;
    }
  }
  time(m) { const g = this.g; if (m.time === undefined || !g.started) return; let d = Math.abs(g.sky.time - m.time); if (d > 0.5) d = 1 - d; if (d > 0.004) g.sky.time = m.time; g.dayCount = m.day; }
  // the island is here: step in, or (after a hiccup) just catch up on what changed
  async arrive() {
    const g = this.g, I = this.inc; if (!I) return; const m = I.m; let n = 0; for (const a of I.got) if (a) n += a.length; const edits = new Array(n * 2); let k = 0; for (const a of I.got) if (a) for (const v of a) { edits[k++] = Math.floor(v / 256); edits[k++] = v & 255; }
    this.myId = m.id; this.hostName = cleanName(m.host); this.lost = 0; this.shut = false; this.monSeen = 0; g.netColor = m.color; const keep = new Set((m.players || []).map((p) => p.i)); for (const id of [...this.remotes.keys()]) if (!keep.has(id)) this.removeRemote(id);
    for (const p of m.players || []) { const R = this.addRemote(p.i, p.w); if (R) { R.away = false; R.buf = []; R.lastN = -1; R.off = undefined; } }
    if (m.how === 're' && this.role === 'guest') { this.inc = null; this.applyEdits(edits); this.flushLate(); this.send({ t: 'loaded' }); this.whoKey = ''; g.ui.toast('Back together again!', 'good'); if (this.voice.anyone) for (const id of this.remotes.keys()) this.voice.connect(id); this.changed(); return; }
    const first = this.role !== 'guest'; this.role = 'guest'; this.busy = false; this.job = null; this.over = false; const S = session(); if (S) keepSet(S, 'lje_join', { code: this.code, name: this.hostName, at: Date.now() }); this.tell('', 'visiting', 1);
    await g.enterGuestWorld(Object.assign({}, m, { edits, again: !first })); this.inc = null; this.hookWorld(); g.monsters.net = true; this.flushLate(); this.whoKey = ''; this.send({ t: 'loaded' }); if (g.player) g.player.rebuild(); this.changed(); if (first) { g.ui.banner(`Welcome to ${this.hostName}'s island!`, 'Playing together', 3200); g.audio.sfx('fanfare'); if (g.pvp) g.pvp.joined(); } if (this.voice.anyone) for (const id of this.remotes.keys()) this.voice.connect(id);
  }
  applyEdits(e) { const w = this.g.world; this.applying = true; try { for (let i = 0; i + 1 < e.length; i += 2) { const idx = e[i], b = e[i + 1]; if (w.data[idx] === b) continue; const y = idx % 96, c = (idx - y) / 96, z = c % 384, x = (c - z) / 384; if (w.setBlock(x, y, z, b)) this.g.updateMapPixel(x, z); } } finally { this.applying = false; } }
  flushLate() { for (const e of this.lateB.splice(0)) this.applyBlocks(e); }
  // ---- the line to the host went quiet: carry on playing and keep trying to get back
  hostLost(link) { if (this.role !== 'guest' || this.link !== link || this.over) return; this.link = null; link.close(); this.voice.close(0); const h = this.remotes.get(0); if (h) h.away = true; this.lost = now(); this.changed(); this.rejoin(); }
  async rejoin() {
    if (this.rejoining) return; this.rejoining = true; const t0 = now(); let told = false;
    try { while (this.role === 'guest' && !this.link && !this.over) { const gone = now() - t0; if (gone > (this.shut ? 180000 : 240000)) { this.goHome(); return; } if (gone > 5000 && !told) { told = true; this.g.ui.toast(`Lost ${this.hostName} for a moment. Getting you back together…`, ''); } try { await this.ready(); const l = await this.dial(PREFIX + this.code, 10000); const m = await this.knock(l, true); if (m.t !== 'welcome') { this.goHome(); return; } return; } catch (e) { await wait(document.hidden ? 5000 : 1500); } } } finally { this.rejoining = false; }
  }
  goHome() {
    if (this.role !== 'guest' || this._home) return; this._home = true; const g = this.g; g.ui.banner(`${this.hostName}'s island closed`, 'Taking you back to your own island…', 3500); if (g.save) g.save(); const S = session(); if (S && this.over) keepSet(S, 'lje_join', null); setTimeout(() => location.replace(location.href.split('?')[0].split('#')[0]), 3400);
  }
  leave() { const S = session(); if (S) keepSet(S, 'lje_join', null); this.send({ t: 'bye', i: this.myId }); if (this.g.save) this.g.save(); setTimeout(() => location.replace(location.href.split('?')[0].split('#')[0]), 250); }
  // the page was reloaded in the middle of a visit: offer to go straight back
  lastVisit() { const S = session(), v = S && keepGet(S, 'lje_join'); return v && Date.now() - v.at < 3600e3 && tidyCode(v.code).length === 5 ? { code: v.code, name: cleanName(v.name) } : null; }
  fail(e) {
    const type = e && e.type; const why = { 'peer-unavailable': 'Couldn\'t find that island. Check the code, and make sure your friend\'s game is open on their screen.', timeout: 'Couldn\'t get through. Are you both on the same Wi-Fi? Some Wi-Fi networks (guest Wi-Fi, schools) keep devices apart.', webrtc: 'Couldn\'t get through. Are you both on the same Wi-Fi? Some Wi-Fi networks (guest Wi-Fi, schools) keep devices apart.', browser: 'This browser can\'t play together. Try Chrome or Safari.', 'browser-incompatible': 'This browser can\'t play together. Try Chrome or Safari.', full: 'That island is full (4 players at most).', old: 'One of you has an older version of the game. Close it and open it again on both devices, then try once more.' }[type] || 'Can\'t reach the connection service. Check the internet and try again in a minute.';
    this.busy = false; this.job = null; this.bad = true; if (!this.role && this.link) { this.link.close(); this.link = null; } this.tell(why, ''); this.g.audio.sfx('miss'); if (this.onFail) this.onFail(type);
  }
  changed() { this.g.ui.mpKey = ''; this.g.ui._ck = ''; document.body.classList.toggle('mp-on', !!this.role); if (this.onChange) this.onChange(); }
  // ---------------------------------------------------------------- the others
  addRemote(id, who) { if (id === this.myId && this.role) return null; let r = this.remotes.get(id); if (r) { r.setWho(who || {}); return r; } r = new RemotePlayer(this.g, id, who || {}); this.remotes.set(id, r); return r; }
  removeRemote(id) { const r = this.remotes.get(id); if (r) { r.dispose(); this.remotes.delete(id); if (this.g.rides) this.g.rides.net(id, { k: '' }); } }
  nearest(pos, maxD = 1e9) { let best = null, bd = maxD; for (const r of this.remotes.values()) { if (r.ride || r.battle || !r.has || r.away) continue; const d = Math.hypot(r.pos.x - pos.x, r.pos.z - pos.z); if (d < bd) { bd = d; best = r; } } return best ? { r: best, d: bd } : null; }
  hurtRemote(r, n, from, kind) { this.sendTo(r.id, { t: 'dmg', n, f: from ? [r2(from.x), r2(from.y), r2(from.z)] : null, k: kind, slow: kind === 'snowball' }); r.mat.userData.u.uFlashColor.value.setRGB(2, 0.4, 0.4); r.mat.userData.u.uFlash.value = 1; }
  // hop over to a friend: next to them, or on the ground below if they are flying
  goTo(id) {
    const r = this.remotes.get(id), g = this.g, P = g.player; if (!r || !r.has || g.state === 'battle') return false; if (g.riding) g.vehicles.dismount(true); const w = g.world, up = (g.games || []).map((q) => q.home(r.pos, true)).find((q) => q); if (up) { P.pos.set(up.x, up.y, up.z); P.vel.set(0, 0, 0); P.camInit = false; if (g.pets) g.pets.placeAll(); g.audio.sfx('fanfare'); return true; } /* (they are on the race track: you meet at the stand) */
    for (let k = 0; k < 14; k++) { const a = r.yaw + Math.PI + k * 1.1, d = 2.2 + (k % 3) * 0.7, x = r.pos.x + Math.sin(a) * d, z = r.pos.z + Math.cos(a) * d; const f = w.floorBelow(x, r.pos.y + 2.2, z, 80); if (f > 0 && !P.colliding(x, f + 0.05, z)) { g.vfx.burst('sparkle', tv.set(P.pos.x, P.pos.y + 1, P.pos.z), 20); P.pos.set(x, f + 0.05, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-(r.pos.x - x), -(r.pos.z - z)); P.camInit = false; if (g.pets) g.pets.placeAll(); g.vfx.burst('success', tv.set(x, f + 1, z), 24, { speed: 0.6 }); g.audio.sfx('fanfare'); return true; } }
    return false;
  }
  // ---------------------------------------------------------------- blocks, effects, chat
  hookWorld() { const w = this.g.world; if (w._netHooked) return; w._netHooked = true; const orig = w.setBlock.bind(w); w.setBlock = (x, y, z, b) => { const ok = orig(x, y, z, b); if (ok && this.role && !this.applying) this.blockQ.push(x, y, z, b); return ok; }; }
  applyBlocks(e) { if (!Array.isArray(e)) return; this.applying = true; try { for (let i = 0; i + 3 < e.length; i += 4) if (this.g.world.setBlock(e[i], e[i + 1], e[i + 2], e[i + 3])) this.g.updateMapPixel(e[i], e[i + 2]); } finally { this.applying = false; } }
  // when two people change the same block at once, the island's owner has the last word
  settle(e) { const w = this.g.world, o = []; for (let i = 0; i + 3 < e.length; i += 4) o.push(e[i], e[i + 1], e[i + 2], w.get(e[i], e[i + 1], e[i + 2])); return o; }
  // a clock that everybody on the island shares, in seconds (the owner's)
  clock() { const t = performance.now(); if (this.isHost) return t / 1000; const h = this.remotes.get(0); return h && h.off !== undefined ? (t - h.off) / 1000 : null; }
  fx(k, d) { if (!this.role || this.applying) return; this.send({ t: 'fx', i: this.myId, k, d }); }
  playFx(m) {
    const c = this.g.combat, d = m.d; this.applying = true;
    try {
      if (m.k === 'boom') { const at = new THREE.Vector3(+d.p[0], +d.p[1], +d.p[2]); c.explodeFx(at, Math.min(6, +d.big || 1)); if (d.r) this.g.war.soot.burn(this.g.world, at.x, at.y, at.z, Math.min(9, +d.r * 1.3)); }
      else if (m.k === 'war' && this.g.war) this.g.war.net(m.i, d);
      else if (m.k === 'proj') c.spawn(d.kind, new THREE.Vector3(d.f[0], d.f[1], d.f[2]), new THREE.Vector3(d.v[0], d.v[1], d.v[2]), { owner: 'ghost', tracer: d.tr, col: d.col });
      else if (m.k === 'tnt') c.prime(d.p[0], d.p[1], d.p[2], d.fuse, true);
      else if (m.k === 'nuke') this.g.nuke && this.g.nuke.netStart(d);
      else if (m.k === 'arm' && this.g.arms) this.g.arms.show(d, this.remotes.get(m.i));
      else if (m.k === 'ride' && this.g.rides) this.g.rides.net(m.i, d);
      else if (m.k === 'drac' && this.g.drac) this.g.drac.net(m.i, d);
      else if (m.k === 'kit' && this.g.coasterKit) this.g.coasterKit.net(d);
      else if (m.k === 'folk' && this.g.folk) this.g.folk.net(m.i, d);
      else if (m.k === 'trick' && this.g.tricks && d && Array.isArray(d.p)) this.g.tricks.show(d, this.remotes.get(m.i));
    } finally { this.applying = false; }
  }
  say(text) { if (!this.role) return; const m = { t: 'say', i: this.myId, text }; this.send(m); this.showSay(m, true); }
  showSay(m, mine) { const text = PHRASES.includes(m.text) ? m.text : cleanName(m.text); const g = this.g; if (mine) { g.ui.toast(`You: ${text}`, 'good'); this.mySay = text; this.mySayT = 4; return; } const r = this.remotes.get(m.i); if (!r) return; r.say = text; r.sayT = 4.5; g.ui.toast(`${r.name}: ${text}`, 'bonus'); g.audio.sfx('notice'); }
  // ---------------------------------------------------------------- what I look like and who is with me
  who() {
    const g = this.g, pets = [], mine = [];
    if (g.pets && g.started) for (const p of g.pets.list) { if (!p.with || !p.root) continue; const d = p.isDragon ? { k: 'dragon', n: p.name, c: p.color, s: p.stage, r: p.runes, p: p.pers } : p.isDog ? { k: 'hera', r: p.runes } : { k: p.id }; pets.push(d); mine.push(p); if (pets.length >= 5) break; }
    if (g.companion && g.companion.sp && g.companion.alive) { pets.push({ k: 'mon', id: g.companion.sp.id, x: g.companion.radiant ? 1 : 0 }); mine.push(g.companion); }
    const key = JSON.stringify(pets); if (key !== this.petK) { this.petK = key; this.petV++; } this.myPets = mine; const sel = g.inv && g.inv.selected ? g.inv.selected() : null; return { name: this.myName(), color: this.myColor(), look: g.armor ? g.armor.look() : null, held: sel && g.inv.count(sel) > 0 && !g.riding ? sel : null, pets, pv: this.petV, mic: this.voice.on ? 1 : 0 };
  }
  state() {
    const g = this.g, P = g.player, v = g.riding; const f = (P.crouch ? 1 : 0) | (P.throwT > 0.2 ? 2 : 0) | (g.state === 'battle' ? 4 : 0) | (g.armor && g.armor.flying ? 8 : 0) | (g.health && g.health.down > 0 ? 32 : 0) | (P.capeT > 0 ? 16 : 0) | (P.heldSwing > 0.6 ? 128 : 0) | (g.chute && g.chute.open ? 64 : 0);
    const m = { t: 's', i: this.myId, n: ++this.seq, T: Math.round(now()), p: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z)], y: r2(P.yaw), q: r2(P.pitch), v: [r1(P.vel.x), r1(P.vel.y), r1(P.vel.z)], f };
    { const h = v && v.ship ? v.ship.hull : v ? null : P.hull; if (h && h.key) { const q = h.into(P.pos, { x: 0, y: 0, z: 0 }); m.hb = [h.key, r2(q.x), r2(q.y), r2(q.z), r2(P.yaw - h.h)]; } } /* (on a ship or a train: where on it) */
    if (v && v.pos && !(v.def && v.def.own)) { m.r = String(v.type); if (v.color !== undefined) m.rc = typeof v.color === 'number' ? v.color : 0; else if (v.k) m.rc = v.k; m.vp = v.netPose ? v.netPose() : [r2(v.pos.x), r2(v.pos.y), r2(v.pos.z), r2(v.h), r2(v.pitch), r2(v.roll), r2(v.spin), (v.onGround ? 1 : 0) | (v.breathing ? 2 : 0) | (v.vy > 2 ? 4 : 0) | (v.tuck > 0.4 ? 8 : 0)]; if (v.def && v.def.net && !v.netPose) m.vp.push(...v.def.net(v).map(r2)); }
    if (this.myPets.length && this.seq % 2 === 0) m.pt = [this.petV, ...this.myPets.map((p) => [r1(p.pos.x), r2(p.pos.y), r1(p.pos.z), r2(p.heading !== undefined && p.sp ? p.heading : p.yaw), (p.air ? 1 : 0) | (p.sitT > 2 || p.mode === 'stay' ? 2 : 0) | (p.napT > 1.5 ? 4 : 0) | (!p.root.visible ? 8 : 0) | (p.happyT > 0 ? 16 : 0) | ((p.poseCode || 0) << 5)])];
    return m;
  }
  // ---------------------------------------------------------------- every frame
  tick(dt) {
    if (!this.role) return; const g = this.g; for (const r of this.remotes.values()) { try { r.update(dt); } catch (e) { if (!r._bad) { r._bad = true; console.error('friend', e); } } } this.voice.tick(dt); if (this.mySayT > 0) this.mySayT -= dt; if (!g.started || g.state === 'loading') return;
    this.whoT -= dt; if (this.whoT <= 0) { this.whoT = 0.35; const w = this.who(), k = JSON.stringify(w); if (k !== this.whoKey) { this.whoKey = k; this.send({ t: 'who', i: this.myId, w }); } }
    this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 0.08; this.quick(this.state()); }
    if (this.blockQ.length && (this.isHost || this.link)) { const e = this.isHost ? this.settle(this.blockQ) : this.blockQ; this.blockQ = []; for (let i = 0; i < e.length; i += 4000) this.send({ t: 'b', e: e.slice(i, i + 4000) }); }
    if (this.isHost && this.recs.size) { this.monT -= dt; if (this.monT <= 0) { this.monT = 0.12; this.quickAll({ t: 'm', n: ++this.monN, l: g.monsters.netList() }); } }
  }
  // once a second, even while the page is in the background: "I'm still here", and a check that everyone can see everyone
  beat() {
    if (!this.role && this.inc && this.link && now() - this.link.last > 15000) { this.link.close(); return; }
    if (!this.role) { this.beatT = 0; return; } const g = this.g, t = now(), up = !document.hidden;
    /* this page stood still for a while itself (a slow phone drawing a new island for the first time): that was no silence of the others */
    const gap = this.beatT ? t - this.beatT - 1000 : 0; this.beatT = t; if (gap > 1500) { const later = (v) => Math.min(t, v + gap); if (this.link) this.link.last = later(this.link.last); for (const r of this.recs.values()) if (r.link) r.link.last = later(r.link.last); for (const r of this.remotes.values()) if (r.seen) r.seen = later(r.seen); }
    const seen = [...this.remotes.values()].filter((r) => r.has && t - r.seen < 3500).map((r) => r.id);
    if (this.isHost) {
      for (const r of [...this.recs.values()]) { if (r.link) { r.link.quick({ t: 'hb', time: Math.round(g.sky.time * 1e5) / 1e5, day: g.dayCount, s: seen }); if (up && t - r.link.last > (r.inside && t - (r.insideAt || 0) > 40000 ? 9000 : 20000)) { /* (somebody who has only just arrived may be busy drawing the island) */ const l = r.link; this.guestLost(r); l.close(); } } else if (t - r.lostAt > 240000) this.dropGuest(r); }
      // I can't see a friend whose line is fine: ask them to say everything again
      for (const r of this.recs.values()) { const R = this.remotes.get(r.id); if (r.link && r.inside && up && R && !R.away && t - R.seen > 4000 && t - (r.askT || 0) > 4000) { r.askT = t; r.link.send({ t: 'again' }); } }
    } else if (this.link) { this.link.quick({ t: 'hb', s: seen, on: g.started && g.state !== 'loading' && up ? 1 : 0 }); if (up && t - this.link.last > 9000 && g.state !== 'loading' && !this.inc) this.hostLost(this.link); }
  }
  // a friend tells me who they can see: if someone is missing (me too), send that person again down the sure lane
  sees(rec, m) {
    if (!m.on || !Array.isArray(m.s) || document.hidden || this.g.state === 'loading') { rec.blind = 0; return; } const miss = [0, ...[...this.recs.values()].filter((r) => r !== rec && r.link && r.inside && !(this.remotes.get(r.id) || {}).away).map((r) => r.id)].filter((id) => !m.s.includes(id)); if (!miss.length) { rec.blind = 0; return; }
    if (++rec.blind >= 3) { rec.blind = 0; this.mended = (this.mended || 0) + 1; rec.link.slowT = now() + 15000; for (const id of miss) rec.link.send({ t: 'who', i: id, w: id ? this.recs.get(id).who : this.who() }); rec.link.send(this.state()); }
  }
}
