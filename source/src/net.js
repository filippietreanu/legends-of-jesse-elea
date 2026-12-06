// Play together: one player hosts their island and shares a link (or a 5-letter code); up to three friends join.
// Peer-to-peer over WebRTC (PeerJS's free service only introduces the players). Everyone keeps their own team,
// bag, pets and coins. Shared: where everyone is (and what they're riding), every block that is built, mined or
// blown up, explosions, rockets and fireworks, the time of day, the night monsters and quick chat.
import * as THREE from 'three';
import { Peer } from 'peerjs';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { humanBuilder, PLAYER_COLORS } from './player.js';
import { VDEF } from './vehicles.js';
import { angleDiff, clamp, shade } from './util.js';

const PREFIX = 'lje-v1-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const COLORS = PLAYER_COLORS;
export const PHRASES = ['Hi! 👋', 'Follow me!', 'Look at this!', 'Help me!', 'Wow! 😮', 'Let\'s battle!', 'Come here!', 'Haha 😄', 'Good job! ⭐', 'Bye! 👋'];
const tv = new THREE.Vector3();
const clean = (s) => String(s || '').replace(/[<>&"]/g, '').trim().slice(0, 12) || 'Friend';
const r2 = (v) => Math.round(v * 100) / 100;
export const makeCode = () => { let s = ''; for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; };

class RemotePlayer {
  constructor(g, id, name, color) {
    this.g = g; this.id = id; this.name = name; this.color = color | 0; const c = COLORS[this.color % COLORS.length];
    this.mat = makeCreatureMaterial();
    const inst = instantiate('remote2_' + (this.color % COLORS.length), humanBuilder({ jacket: c, jacketD: shade(c, 0.75), scarf: 0xffffff, pin: c, style: 'none', hairStyle: 'hero' }), this.mat);
    this.root = inst.root; this.parts = inst.parts; this.root.scale.setScalar(0.93); this.root.rotation.order = 'YXZ'; g.scene.add(this.root);
    this.pos = this.root.position; this.target = new THREE.Vector3(); this.has = false; this.yaw = 0; this.tyaw = 0; this.pitch = 0; this.mv = 0; this.walk = 0; this.cr = 0; this.th = 0;
    this.ride = null; this.veh = null; this.vt = null; this.vs = null; this.say = ''; this.sayT = 0; this.battle = false; this.seen = performance.now();
  }
  state(s) {
    this.seen = performance.now();
    this.target.set(s.p[0], s.p[1], s.p[2]); if (!this.has || this.target.distanceTo(this.pos) > 30) { this.pos.copy(this.target); this.has = true; }
    this.tyaw = s.y; this.pitch = s.pi || 0; this.mv = s.mv || 0; this.cr = s.cr || 0; if (s.th) this.th = 0.45; this.battle = !!s.st;
    if (s.r) { if (this.ride !== s.r) this.setRide(s.r); this.vs = s.vp; } else if (this.ride) this.setRide(null);
  }
  setRide(type) {
    if (this.veh) { this.g.scene.remove(this.veh.root); this.veh = null; }
    this.ride = type; this.root.rotation.set(0, this.root.rotation.y, 0);
    if (type && VDEF[type]) { const inst = instantiate('veh_' + type, VDEF[type].build, this.mat); inst.root.rotation.order = 'YXZ'; inst.root.scale.setScalar(VDEF[type].scale || 1); this.g.scene.add(inst.root); this.veh = { root: inst.root, parts: inst.parts, def: VDEF[type], pos: inst.root.position, has: false }; }
  }
  update(dt) {
    const k = 1 - Math.exp(-12 * dt); const P = this.parts;
    if (this.veh && this.vs) {
      const v = this.veh, s = this.vs; tv.set(s[0], s[1], s[2]); if (!v.has || tv.distanceTo(v.pos) > 30) { v.pos.copy(tv); v.has = true; } else v.pos.lerp(tv, k);
      v.root.rotation.set(-(s[4] || 0), s[3], s[5] || 0);
      if (v.parts.rotor) { v.parts.rotor.rotation.y += (s[6] || 0) * dt; v.parts.trotor.rotation.x += (s[6] || 0) * 1.6 * dt; } if (v.parts.prop) v.parts.prop.rotation.z += (s[6] || 0) * dt;
      v.root.updateMatrixWorld(); const seat = tv.set(v.def.seat[0], v.def.seat[1], v.def.seat[2]).applyMatrix4(v.root.matrixWorld);
      this.pos.set(seat.x, seat.y - 0.5, seat.z); this.root.rotation.set(-(s[4] || 0), s[3], s[5] || 0);
      P.legL.rotation.x = -1.45; P.legR.rotation.x = -1.45; P.armL.rotation.x = -1.0; P.armR.rotation.x = -1.0;
    } else {
      this.pos.lerp(this.target, k); this.yaw += angleDiff(this.yaw, this.tyaw) * Math.min(1, dt * 12);
      const a = clamp(this.mv / 5, 0, 1.4); this.walk += dt * this.mv * 1.9;
      P.legL.rotation.x = Math.sin(this.walk) * 0.8 * a; P.legR.rotation.x = -Math.sin(this.walk) * 0.8 * a; P.armL.rotation.x = -Math.sin(this.walk) * 0.7 * a; P.armR.rotation.x = Math.sin(this.walk) * 0.7 * a;
      if (this.th > 0) { this.th -= dt; const q = this.th / 0.45; P.armR.rotation.x = q > 0.5 ? -2.6 * (1 - q) * 2 : -2.6 + (0.5 - q) * 4; }
      P.torso.position.y = P.torso.userData.base.y - (this.cr ? 0.18 : 0); P.torso.rotation.x = this.cr ? 0.35 : a * 0.08;
      this.root.rotation.set(0, this.yaw + Math.PI, 0);
    }
    P.head.rotation.x = clamp(-this.pitch * 0.6, -0.5, 0.5);
    if (this.sayT > 0) this.sayT -= dt;
    const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
  }
  dispose() { this.setRide(null); this.g.scene.remove(this.root); this.mat.dispose(); }
}

export class Net {
  constructor(g) {
    this.g = g; this.role = null; this.peer = null; this.conns = new Map(); this.hostConn = null; this.remotes = new Map();
    this.myId = 0; this.nextId = 1; this.code = null; this.sendT = 0; this.blockQ = []; this.applying = false; this.hostName = ''; this.monT = 0; this.timeT = 0; this.msg = ''; this.busy = false;
  }
  get active() { return !!this.role; }
  get isHost() { return this.role === 'host'; }
  get isGuest() { return this.role === 'guest'; }
  get count() { return this.remotes.size + (this.role ? 1 : 0); }
  myName() { return clean(this.g.settings.name || (this.g.myHeroName && this.g.myHeroName()) || 'Explorer'); }
  myColor() { return (this.g.settings.color | 0) % COLORS.length; }
  link() { const base = location.href.split('?')[0].split('#')[0]; return `${base}?join=${this.code}`; }
  status(t) { this.msg = t; if (this.onStatus) this.onStatus(); }
  // ---------------------------------------------------------------- hosting
  host() {
    if (this.role || this.busy) return; this.busy = true; this.status('Opening your island to friends…');
    const attempt = (n) => {
      const code = makeCode(); let peer;
      try { peer = new Peer(PREFIX + code, Object.assign({ debug: 0 }, window.__peerOpts || {})); } catch (e) { this.busy = false; return this.fail({ type: 'browser' }); }
      peer.on('open', () => { this.peer = peer; this.role = 'host'; this.code = code; this.myId = 0; this.busy = false; this.hookWorld(); this.status(''); this.g.ui.toast('Your island is open! Send your friend the link.', 'bonus'); this.g.audio.sfx('shrine'); this.changed(); });
      peer.on('connection', (conn) => this.accept(conn));
      peer.on('disconnected', () => { if (this.role === 'host') { try { peer.reconnect(); } catch (e) { /* ignore */ } } });
      peer.on('error', (e) => { if (e.type === 'unavailable-id' && n < 4) { peer.destroy(); attempt(n + 1); } else if (this.role === 'host' && (e.type === 'peer-unavailable' || e.type === 'webrtc')) { /* a guest's problem, not ours */ } else { this.busy = false; this.fail(e); } });
    };
    attempt(0);
  }
  accept(conn) {
    if (this.conns.size >= 3) { conn.on('open', () => { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 800); }); return; }
    const rec = { conn, id: this.nextId++, name: 'Friend', color: 1, ready: false };
    conn.on('data', (m) => { try { this.onHostData(rec, m); } catch (e) { console.error(e); } });
    const drop = () => this.dropGuest(rec); conn.on('close', drop); conn.on('error', drop);
    this.conns.set(rec.id, rec);
  }
  dropGuest(rec) {
    if (!this.conns.has(rec.id)) return; this.conns.delete(rec.id);
    if (rec.ready) { if (this.g.pvp) this.g.pvp.left(rec.id); this.removeRemote(rec.id); this.broadcast({ t: 'pl', id: rec.id }); this.g.ui.toast(`${rec.name} left your island`, ''); }
    this.changed();
  }
  snapshot(rec) {
    const g = this.g, P = g.player.pos;
    const players = [{ id: 0, name: this.myName(), color: this.myColor() }, ...[...this.conns.values()].filter((r) => r.ready && r !== rec).map((r) => ({ id: r.id, name: r.name, color: r.color }))];
    return { t: 'welcome', v: 1, id: rec.id, seed: g.world.seed, theme: g.world.theme, edits: g.world.serializeEdits(), extras: g.world.extras || null, time: g.sky.time, day: g.dayCount, host: this.myName(), at: [r2(P.x), r2(P.y), r2(P.z)], players };
  }
  onHostData(rec, m) {
    const g = this.g;
    if (m.t === 'hello') {
      rec.name = clean(m.name); rec.color = (m.color | 0) % COLORS.length; rec.ready = true;
      rec.conn.send(this.snapshot(rec));
      this.broadcast({ t: 'pj', id: rec.id, name: rec.name, color: rec.color }, rec.id);
      this.addRemote(rec.id, rec.name, rec.color); g.ui.banner(`${rec.name} joined your island!`, 'Playing together', 2600); g.audio.sfx('fanfare'); this.changed(); if (g.pvp) g.pvp.joined();
      return;
    }
    if (!rec.ready) return;
    if (m.t === 's') { m.id = rec.id; const r = this.remotes.get(rec.id); if (r) r.state(m); this.broadcast(m, rec.id); }
    else if (m.t === 'b') { this.applyBlocks(m.e); this.broadcast(m, rec.id); }
    else if (m.t === 'fx') { this.playFx(m); this.broadcast(m, rec.id); }
    else if (m.t === 'say') { m.id = rec.id; this.showSay(m); this.broadcast(m, rec.id); }
    else if (m.t === 'pvb') { m.from = rec.id; if (m.to === 0) { if (g.pvp) g.pvp.onMsg(m); } else if (this.conns.has(m.to)) this.sendTo(m.to, m); }
    else if (m.t === 'mh') { const mon = g.monsters.list.find((x) => x.nid === m.id && x.alive); if (mon) mon.hurt(m.n, { from: m.f ? tv.set(m.f[0], m.f[1], m.f[2]).clone() : null, by: 'remote', who: rec.id, fire: m.fire, freeze: m.frz, knock: m.k, soft: m.soft }); }
  }
  broadcast(m, except) { if (!this.isHost) return; for (const r of this.conns.values()) if (r.ready && r.id !== except && r.conn.open) r.conn.send(m); }
  sendTo(id, m) { const r = this.conns.get(id); if (r && r.ready && r.conn.open) r.conn.send(m); }
  send(m) { if (this.isHost) this.broadcast(m); else if (this.hostConn && this.hostConn.open) this.hostConn.send(m); }
  // friend battles: a message for one player (the host passes guests' messages on)
  sendPvb(to, m) { m.t = 'pvb'; m.to = to; m.from = this.myId; if (this.isHost) this.sendTo(to, m); else if (this.hostConn && this.hostConn.open) this.hostConn.send(m); }
  stop() {
    const g = this.g; if (!this.role && !this.peer) return; if (g.pvp) g.pvp.left(-1);
    for (const r of this.conns.values()) { try { r.conn.close(); } catch (e) { /* ignore */ } }
    this.conns.clear(); for (const id of [...this.remotes.keys()]) this.removeRemote(id);
    try { this.peer && this.peer.destroy(); } catch (e) { /* ignore */ }
    this.peer = null; this.role = null; this.code = null; this.busy = false; g.monsters && (g.monsters.net = false); this.changed();
  }
  // ---------------------------------------------------------------- joining
  join(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (code.length !== 5) { this.status('Codes have 5 letters and numbers. Check the code and try again.'); return; }
    if (this.role || this.busy) return; this.busy = true; this.status('Looking for your friend\'s island…');
    let peer; try { peer = new Peer(Object.assign({ debug: 0 }, window.__peerOpts || {})); } catch (e) { this.busy = false; return this.fail({ type: 'browser' }); }
    this.peer = peer; this.code = code; let opened = false;
    const timer = setTimeout(() => { if (!opened) { this.busy = false; this.fail({ type: 'timeout' }); this.cleanupPeer(); } }, 25000);
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true }); this.hostConn = conn;
      conn.on('open', () => { opened = true; clearTimeout(timer); this.status('Connected! Loading the island…'); conn.send({ t: 'hello', v: 1, name: this.myName(), color: this.myColor() }); });
      conn.on('data', (m) => { this.onGuestData(m).catch((e) => console.error(e)); });
      conn.on('close', () => this.hostGone());
      conn.on('error', () => this.hostGone());
    });
    peer.on('error', (e) => { clearTimeout(timer); if (!opened) { this.busy = false; this.fail(e); this.cleanupPeer(); } else if (e.type === 'peer-unavailable') this.hostGone(); });
  }
  cleanupPeer() { try { this.peer && this.peer.destroy(); } catch (e) { /* ignore */ } this.peer = null; this.hostConn = null; }
  hostGone() {
    if (this.role !== 'guest' || this._gone) return; this._gone = true; const g = this.g;
    g.ui.banner('Your friend\'s island closed', 'Taking you back to your own island…', 3500); g.save && g.save();
    setTimeout(() => location.replace(location.href.split('?')[0].split('#')[0]), 3600);
  }
  async onGuestData(m) {
    const g = this.g;
    switch (m.t) {
      case 'welcome':
        this.role = 'guest'; this.myId = m.id; this.hostName = clean(m.host); this.busy = false; this.status('');
        for (const p of m.players) this.addRemote(p.id, p.name, p.color);
        await g.enterGuestWorld(m); this.hookWorld(); g.monsters.net = true; this.changed();
        g.ui.banner(`Welcome to ${this.hostName}'s island!`, 'Playing together', 3200); g.audio.sfx('fanfare'); if (g.pvp) g.pvp.joined();
        break;
      case 'full': this.busy = false; this.fail({ type: 'full' }); this.cleanupPeer(); break;
      case 'pj': this.addRemote(m.id, m.name, m.color); g.ui.toast(`${clean(m.name)} joined the island!`, 'bonus'); this.changed(); if (g.pvp) g.pvp.joined(); break;
      case 'pl': { const r = this.remotes.get(m.id); if (r) g.ui.toast(`${r.name} left the island`, ''); if (g.pvp) g.pvp.left(m.id); this.removeRemote(m.id); this.changed(); break; }
      case 'pvb': if (g.pvp) g.pvp.onMsg(m); break;
      case 's': { const r = this.remotes.get(m.id); if (r) r.state(m); break; }
      case 'b': this.applyBlocks(m.e); break;
      case 'fx': this.playFx(m); break;
      case 'say': this.showSay(m); break;
      case 'm': g.monsters.applyNet(m.l); break;
      case 'mx': g.monsters.netGone(m.id, m.die); break;
      case 'kill': g.monsters.netKill(m.type); break;
      case 'dmg': if (g.settings.peaceful || g.state !== 'play') break; g.health.damage(m.n, { from: m.f ? new THREE.Vector3(m.f[0], m.f[1], m.f[2]) : null, kind: m.k }); if (m.slow) g.player.slowT = 1.6; break;
      case 'time': if (Math.abs(g.sky.time - m.time) > 0.004) g.sky.time = m.time; g.dayCount = m.day; break;
    }
  }
  fail(e) {
    const why = { 'peer-unavailable': 'Couldn\'t find that island. Check the code, and make sure your friend\'s game is still open.', timeout: 'Couldn\'t connect. Make sure your friend\'s game is open. Being on the same Wi-Fi helps.', network: 'Can\'t reach the internet connection service right now. Try again in a minute.', 'server-error': 'The connection service is busy. Try again in a minute.', 'socket-error': 'Can\'t reach the internet connection service right now. Try again in a minute.', browser: 'This browser can\'t play together. Try Chrome or Safari.', 'browser-incompatible': 'This browser can\'t play together. Try Chrome or Safari.', full: 'That island is full (4 players max).', webrtc: 'Couldn\'t connect to your friend\'s device. Try another Wi-Fi network.' }[e && e.type] || 'Something went wrong connecting. Try again.';
    this.status(why); this.g.audio.sfx('miss'); if (this.role === 'host') this.stop();
  }
  changed() { this.g.ui.mpKey = ''; this.g.ui._ck = ''; document.body.classList.toggle('mp-on', !!this.role); if (this.onChange) this.onChange(); }
  // ---------------------------------------------------------------- remote players
  addRemote(id, name, color) { if (id === this.myId || this.remotes.has(id)) return; this.remotes.set(id, new RemotePlayer(this.g, id, clean(name), color)); }
  removeRemote(id) { const r = this.remotes.get(id); if (r) { r.dispose(); this.remotes.delete(id); } }
  nearest(pos, maxD = 1e9) {
    let best = null, bd = maxD; for (const r of this.remotes.values()) { if (r.ride || r.battle || !r.has) continue; const d = Math.hypot(r.pos.x - pos.x, r.pos.z - pos.z); if (d < bd) { bd = d; best = r; } }
    return best ? { r: best, d: bd } : null;
  }
  hurtRemote(r, n, from, kind) { this.sendTo(r.id, { t: 'dmg', n, f: from ? [r2(from.x), r2(from.y), r2(from.z)] : null, k: kind, slow: kind === 'snowball' }); r.mat.userData.u.uFlashColor.value.setRGB(2, 0.4, 0.4); r.mat.userData.u.uFlash.value = 1; }
  // ---------------------------------------------------------------- blocks, effects, chat
  hookWorld() {
    const w = this.g.world; if (w._netHooked) return; w._netHooked = true; const orig = w.setBlock.bind(w);
    w.setBlock = (x, y, z, b) => { const ok = orig(x, y, z, b); if (ok && this.role && !this.applying) this.blockQ.push(x, y, z, b); return ok; };
  }
  applyBlocks(e) {
    if (!Array.isArray(e)) return; this.applying = true;
    try { for (let i = 0; i + 3 < e.length; i += 4) { if (this.g.world.setBlock(e[i], e[i + 1], e[i + 2], e[i + 3])) this.g.updateMapPixel(e[i], e[i + 2]); } } finally { this.applying = false; }
  }
  fx(k, d) { if (!this.role || this.applying) return; this.send({ t: 'fx', k, d }); }
  playFx(m) {
    const c = this.g.combat, d = m.d; this.applying = true;
    try {
      if (m.k === 'boom') c.explodeFx(new THREE.Vector3(d.p[0], d.p[1], d.p[2]), d.big || 1);
      else if (m.k === 'proj') c.spawn(d.kind, new THREE.Vector3(d.f[0], d.f[1], d.f[2]), new THREE.Vector3(d.v[0], d.v[1], d.v[2]), { owner: 'ghost', tracer: d.tr, col: d.col });
      else if (m.k === 'tnt') c.prime(d.p[0], d.p[1], d.p[2], d.fuse, true);
      else if (m.k === 'nuke') this.g.nuke && this.g.nuke.netStart(d);
    } finally { this.applying = false; }
  }
  say(text) { if (!this.role) return; const m = { t: 'say', id: this.myId, text }; this.send(m); this.showSay(m, true); }
  showSay(m, mine) {
    const text = PHRASES.includes(m.text) ? m.text : clean(m.text); const g = this.g;
    if (mine) { g.ui.toast(`You: ${text}`, 'good'); this.mySay = text; this.mySayT = 4; return; }
    const r = this.remotes.get(m.id); if (!r) return; r.say = text; r.sayT = 4.5; g.ui.toast(`${r.name}: ${text}`, 'bonus'); g.audio.sfx('notice');
  }
  // ---------------------------------------------------------------- every frame
  tick(dt) {
    if (!this.role) return; const g = this.g;
    for (const r of this.remotes.values()) r.update(dt);
    if (this.mySayT > 0) this.mySayT -= dt;
    if (!g.started || (this.isGuest && g.state === 'loading')) return;
    this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 0.1; this.sendState(); }
    if (this.blockQ.length) { const e = this.blockQ; this.blockQ = []; for (let i = 0; i < e.length; i += 4000) this.send({ t: 'b', e: e.slice(i, i + 4000) }); }
    if (this.isHost) {
      this.timeT -= dt; if (this.timeT <= 0) { this.timeT = 2; this.send({ t: 'time', time: g.sky.time, day: g.dayCount }); }
      this.monT -= dt; if (this.monT <= 0 && this.conns.size) { this.monT = 0.12; this.send({ t: 'm', l: g.monsters.netList() }); }
    }
  }
  sendState() {
    const g = this.g, P = g.player, v = g.riding;
    this.send({ t: 's', id: this.myId, p: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z)], y: r2(P.yaw), pi: r2(P.pitch), mv: r2(Math.hypot(P.vel.x, P.vel.z)), cr: P.crouch ? 1 : 0, th: P.throwT > 0.3 ? 1 : 0, st: g.state === 'battle' ? 1 : 0, r: v ? v.type : 0, vp: v ? [r2(v.pos.x), r2(v.pos.y), r2(v.pos.z), r2(v.h), r2(v.pitch), r2(v.roll), r2(v.spin)] : 0 });
  }
}
