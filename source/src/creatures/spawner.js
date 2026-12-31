import { Creature } from './creature.js';
import { SPECIES } from './species.js';
import { BIOME, SEA } from '../world.js';
import { B } from '../blocks.js';
import { rand, randInt, clamp, pickWeighted } from '../util.js';
import * as THREE from 'three';

export class Spawner {
  constructor(game) { this.g = game; this.list = []; this.timer = 0; this.max = 18; this.enabled = true; this.sparkT = 0; this.shadowT = 0; }
  get wild() { return this.list.filter((c) => c.wild); }
  timeTag() { const s = this.g.sky; const t = s.time; if (s.isNight) return 'night'; if ((t > 0.69 && t < 0.8) || (t > 0.2 && t < 0.27)) return 'dusk'; return 'day'; }
  update(dt) {
    const g = this.g, P = g.player.pos;
    this.timer -= dt;
    if (this.enabled && this.timer < 0) { this.timer = 0.35; if (this.list.filter((c) => c.wild).length < this.max) this.trySpawn(); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i]; if (c.held || c.falls) continue;
      if (c.wild && !c.busy) {
        const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z);
        const daySpecies = c.sp.time === 'night' && !g.sky.isNight && d > 30;
        if (d > 78 || daySpecies) { c.dispose(); this.list.splice(i, 1); continue; }
        if (c.state === 'scared') { c.scareT = (c.scareT || 0) + dt; if (c.scareT > 4.5) { g.vfx.burst('smoke', c.center(new THREE.Vector3()), 10); c.dispose(); this.list.splice(i, 1); continue; } } // (gone home; more of them turn up when the armies have left)
      }
      if (!c.alive) { this.list.splice(i, 1); continue; }
      c.update(dt);
    }
    if (g.world.dino) this.rexTick(dt); if (g.world.dracula) this.maiaTick(dt);
    this.shadowT -= dt;
    if (this.shadowT < 0) { this.shadowT = 0.5; const cam = g.camera.position; for (const c of this.list) { const d = Math.hypot(c.pos.x - cam.x, c.pos.z - cam.z); c.setShadow(d < 32); } }
    this.sparkT -= dt;
    if (this.sparkT < 0) { this.sparkT = 0.25; for (const c of this.list) if (c.radiant && c.root.visible && c.distToPlayer < 40) g.vfx?.burst('sparkle', c.center(new THREE.Vector3()), 2); }
  }
  trySpawn() {
    const g = this.g, w = g.world, P = g.player.pos;
    const a = rand(0, Math.PI * 2), d = this._lureD || rand(20, 56);
    const x = Math.floor(P.x + Math.cos(a) * d), z = Math.floor(P.z + Math.sin(a) * d);
    if (x < 4 || z < 4 || x > 379 || z > 379) return;
    if (w.arenaAt(x, z, 4)) return; // keep gym floors clear
    const biome = w.biomeAt(x, z); const tag = this.timeTag(); const gy = w.groundAt(x, z);
    const cands = [];
    const xmas = w.xmas;
    const camp0 = w.camp; const lvl0 = 2 + Math.floor(Math.hypot(x - camp0.x, z - camp0.z) / 22) + (g.badges ? Math.floor(g.badges.size * 1.5) : 0);
    for (const sp of SPECIES) {
      if (sp.xmasOnly && !xmas) continue;
      if (sp.lavaOnly && !w.lava) continue;
      if (sp.norseOnly && !w.norse) continue;
      if (sp.egyptOnly && !w.egypt) continue;
      if (sp.dinoOnly && !w.dino) continue; if (sp.draculaOnly && !w.dracula) continue; if (sp.dawnOnly || sp.railOnly) continue; // (the golden bird has a time and a place of its own: see maiaTick)
      if (sp.rexOnly) continue; // Tyrannox only ever appears in Rex Valley (see rexTick)
      if (sp.needsStaff && !g.staffTaken) continue;
      if (sp.needsHero && !g.lavaHero) continue;
      if (sp.time === 'night' && tag !== 'night') continue;
      if (sp.time === 'day' && tag === 'night') continue;
      if (sp.time === 'dusk' && tag === 'day') continue;
      if (sp.legendary && (this.list.some((c) => c.sp.legendary) || gy < SEA + (w.egypt ? 18 : 26))) continue;
      if (sp.minLevel && lvl0 + 2 < sp.minLevel) continue; // evolved Voxlings live where the wilds are tougher
      const e = (w.lava ? sp.lspawn || [] : xmas ? sp.xspawn || [] : w.norse ? (sp.nspawn || sp.spawn) : w.egypt ? sp.espawn || [] : w.dino ? sp.dspawn || [] : w.dracula ? sp.vspawn || [] : sp.spawn).find((s) => s[0] === biome); if (e) cands.push({ w: e[1] * (sp.time === 'dusk' && tag === 'night' ? 0.6 : 1), sp });
    }
    if (!cands.length) return;
    const sp = pickWeighted(cands).sp;
    const n = randInt(sp.group[0], sp.group[1]);
    const camp = w.camp; const dc = Math.hypot(x - camp.x, z - camp.z);
    for (let k = 0; k < n; k++) {
      const px = x + rand(-3, 3), pz = z + rand(-3, 3); if (g.army && g.army.scares({ x: px, z: pz })) continue; const gyy = w.groundAt(px, pz);
      const waterTop = w.get(Math.floor(px), SEA, Math.floor(pz)) === B.WATER;
      let y;
      if (sp.habitat === 'water') { if (!waterTop) continue; y = SEA + 0.7; }
      else if (sp.habitat === 'air') { y = Math.max(gyy + 1, SEA + 1) + sp.hover; }
      else if (sp.habitat === 'amphibious') { y = waterTop ? SEA + 0.35 : gyy + 1; }
      else { if (waterTop || w.get(Math.floor(px), gyy + 1, Math.floor(pz)) === B.WATER) continue; y = gyy + 1; }
      const bb = g.badges ? Math.floor(g.badges.size * 1.5) : 0; // the wilds grow a little tougher as you earn badges
      let level = clamp(2 + Math.floor(dc / 22) + randInt(-1, 2) + bb, 2, 40); if (sp.legendary) level = randInt(34, 40); if (sp.minLevel) level = Math.max(level, sp.minLevel);
      const c = new Creature(g, sp.id, { level, radiant: Math.random() < 1 / 90, pos: new THREE.Vector3(px, y, pz) });
      this.list.push(c);
    }
  }
  // Tyrannox, the king of Dino Island, waits in Rex Valley once Dr. Digby has woken it (and until it is caught)
  rexTick(dt) {
    const g = this.g, w = g.world, RV = w.rexValley; this.rexT = (this.rexT || 0) - dt; if (this.rexT > 0) return; this.rexT = 2;
    if (!RV || !RV.spot || !g.dino || !g.dino.rex || g.state !== 'play') return;
    if (g.journal && g.journal.caught.has('tyrannox')) return;
    if ((g.dino.rexBack || 0) > (g.playTime || 0)) return; // it went back to sleep for a little while
    if (this.list.some((c) => c.sp.id === 'tyrannox')) return;
    const P = g.player.pos; const d = Math.hypot(P.x - RV.spot.x, P.z - RV.spot.z); if (d > 70 || d < 12) return;
    const lv = Math.max(34, Math.min(42, 30 + (g.badges ? g.badges.size : 0)));
    // it stands guard beside its nest, on the valley floor towards the way in
    const L = Math.hypot(RV.ex, RV.ez) || 1; const x = RV.spot.x + (RV.ex / L) * 8, z = RV.spot.z + (RV.ez / L) * 8; const f = w.floorBelow(x, RV.spot.y + 6, z, 14);
    const c = new Creature(g, 'tyrannox', { level: lv, pos: new THREE.Vector3(x, (f > 0 ? f : RV.spot.y) + 0.1, z) }); c.heading = c.targetHeading = Math.atan2(RV.ex, RV.ez); this.list.push(c);
  }
  // Maiastra, the golden bird: at Moon Lake, at dawn, once the village has its bell back
  maiaTick(dt) {
    const g = this.g, w = g.world, L = w.moonLake; this.maiaT = (this.maiaT || 0) - dt; if (this.maiaT > 0) return; this.maiaT = 1.5; if (!L || !g.dracS || !g.dracS.me.q.bell || g.state !== 'play') return; const have = this.list.find((c) => c.sp.id === 'maiastra' && c.wild), t = g.sky.time, dawn = t > 0.2 && t < 0.36;
    if (have) { if (!dawn && !have.busy && have.distToPlayer > 14) { g.vfx.burst('success', have.center(new THREE.Vector3()), 40, { speed: 1 }); this.remove(have); } return; } if (!dawn || g.journal.caught.has('maiastra')) return; const P = g.player.pos, d = Math.hypot(P.x - L.x, P.z - L.z); if (d > 85) return;
    const c = new Creature(g, 'maiastra', { level: randInt(34, 40), pos: new THREE.Vector3(L.x + 0.5, L.y + 3.4, L.z + 0.5) }); this.list.push(c); g.vfx.burst('success', c.center(new THREE.Vector3()), 60, { speed: 1.2 }); g.audio.cry(c.sp); g.ui.toast('Somebody is singing over the lake…', 'bonus');
  }
  lure(P, n) {
    let made = 0;
    for (let tries = 0; tries < 30 && made < n; tries++) {
      const before = this.list.length; const save = this.g.player.pos.clone();
      const a = rand(0, Math.PI * 2), d = rand(7, 12); this.g.player.pos.set(P.x + Math.cos(a) * 0.01, P.y, P.z + Math.sin(a) * 0.01);
      this._lureD = d; this.trySpawn(); this._lureD = 0; this.g.player.pos.copy(save);
      for (let i = before; i < this.list.length; i++) { const c = this.list[i]; c.calm = 25; c.state = 'approach'; c.timer = 10; c.happyT = 1.5; made++; }
    }
    return made;
  }
  spawnAt(id, pos, opts = {}) { const c = new Creature(this.g, id, Object.assign({ pos }, opts)); this.list.push(c); return c; }
  remove(c) { const i = this.list.indexOf(c); if (i >= 0) this.list.splice(i, 1); c.dispose(); }
  clearWild() { for (const c of [...this.list]) if (c.wild && !c.busy) this.remove(c); }
}
