// Dragon portals: five glowing rings float in a circle high above the camp of every island, one for each of the other
// islands. Fly your grown-up dragon through a ring and you swoop straight out of the matching ring over that island;
// turn round and fly back through it and you are home again. Only dragons can pass: the magic is in their wings.
// Nothing here changes the world's blocks: the rings are just lights in the sky, placed the same way every time.
import * as THREE from 'three';
import { W, D, H, SEA } from './world.js';
import { clamp } from './util.js';

export const PORTAL_ISLES = ['classic', 'xmas', 'lava', 'norse', 'egypt', 'dino', 'dracula'];
export const ISLE_TITLE = { classic: 'Wild Isles', xmas: 'Christmas Isle', lava: 'Lava Kingdom', norse: 'Runeheim', egypt: 'Sunsand Egypt', dino: 'Dino Island', dracula: 'Transylvania' };
const COL = { classic: [0.35, 1, 0.55], xmas: [1, 0.35, 0.45], lava: [1, 0.55, 0.18], norse: [0.42, 0.85, 1], egypt: [1, 0.82, 0.3], dino: [0.72, 1, 0.3], dracula: [0.78, 0.35, 1] };
const ICON = { classic: '🌳', xmas: '🎄', lava: '🌋', norse: '❄️', egypt: '🏺', dino: '🦖', dracula: '🏰' };
export const RING_R = 4.4;
const CIRCLE_R = 17;
const tv = new THREE.Vector3();

// where the circle of rings floats: over open ground near camp, comfortably above the hills and trees
export function portalPlan(w) {
  if (w._portalPlan) return w._portalPlan;
  const c = w.camp; let best = null;
  for (const [ox, oz] of [[0, 0], [34, 0], [-34, 0], [0, 34], [0, -34], [26, 26], [-26, 26], [26, -26], [-26, -26]]) {
    const cx = clamp(c.x + ox, 44, W - 44), cz = clamp(c.z + oz, 44, D - 44); let top = SEA;
    for (let a = 0; a < 20; a++) for (const r of [0, 9, 17, 24]) top = Math.max(top, w.groundAt(cx + Math.cos(a * 0.314) * r, cz + Math.sin(a * 0.314) * r));
    const y = top + 18; const sc = y + Math.hypot(ox, oz) * 0.35;
    if (y <= H - 8 && (!best || sc < best.sc)) best = { cx, cz, y, sc };
  }
  if (!best) best = { cx: c.x, cz: c.z, y: H - 8 };
  const others = PORTAL_ISLES.filter((t) => t !== w.theme); const rings = [];
  others.forEach((to, i) => {
    const a = (i / others.length) * Math.PI * 2 + 0.4; const n = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    rings.push({ to, n, c: new THREE.Vector3(best.cx + 0.5 + n.x * CIRCLE_R, best.y + (i % 2) * 2.5, best.cz + 0.5 + n.z * CIRCLE_R) });
  });
  return (w._portalPlan = { cx: best.cx + 0.5, cz: best.cz + 0.5, y: best.y, rings });
}
// where you pop out after flying through: just past the ring that leads back, still flying the same way
export function portalArrival(w, from, side) {
  const r = portalPlan(w).rings.find((q) => q.to === from); if (!r) return null; const s = side < 0 ? -1 : 1;
  return { pos: r.c.clone().addScaledVector(r.n, s * 6).setY(r.c.y - 1.2), yaw: Math.atan2(r.n.x * s, r.n.z * s), dir: r.n.clone().multiplyScalar(s) };
}

function labelTexture(to) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); const c = COL[to];
  x.font = '900 62px system-ui, -apple-system, Segoe UI, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 12; x.strokeStyle = 'rgba(10,14,30,0.85)'; const txt = `${ICON[to]} ${ISLE_TITLE[to]}`; x.strokeText(txt, 256, 66);
  x.fillStyle = `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`; x.fillText(txt, 256, 66);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SWIRL_V = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SWIRL_F = `uniform float uT; uniform vec3 uCol; varying vec2 vUv;
void main() { vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
  float sw = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0 - uT * 3.2); float k = smoothstep(1.0, 0.55, r);
  vec3 col = mix(uCol * 1.1, vec3(1.4), 0.25 * (1.0 - r) * sw);
  gl_FragColor = vec4(col, k * (0.1 + 0.3 * sw)); }`;

export class Portals {
  constructor(g) {
    this.g = g; this.t = 0; this.cool = 2.5; this.prev = []; this.msgT = 0; this.busy = false;
    const plan = portalPlan(g.world); this.plan = plan; this.group = new THREE.Group(); g.scene.add(this.group); this.items = [];
    this.geo = new THREE.TorusGeometry(RING_R, 0.45, 10, 44); this.disc = new THREE.CircleGeometry(RING_R - 0.2, 40);
    for (const r of plan.rings) {
      const c = COL[r.to]; const holder = new THREE.Group(); holder.position.copy(r.c); holder.rotation.y = Math.atan2(r.n.x, r.n.z);
      const ring = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0] * 1.45, c[1] * 1.45, c[2] * 1.45) }));
      const sw = new THREE.Mesh(this.disc, new THREE.ShaderMaterial({ vertexShader: SWIRL_V, fragmentShader: SWIRL_F, uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Vector3(c[0], c[1], c[2]) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      const tex = labelTexture(r.to); const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); lab.scale.set(8, 2, 1); lab.position.set(0, RING_R + 1.9, 0);
      holder.add(ring); holder.add(sw); holder.add(lab); this.group.add(holder); this.items.push({ r, holder, ring, sw, lab, tex });
    }
  }
  ringTo(theme) { return this.plan.rings.find((q) => q.to === theme) || null; }
  get usable() { const g = this.g; return !(g.net && g.net.isGuest); }
  update(dt) {
    const g = this.g; this.t += dt; if (this.cool > 0) this.cool -= dt; if (this.msgT > 0) this.msgT -= dt;
    const show = this.usable; this.group.visible = show; if (!show) return;
    for (const it of this.items) { it.sw.material.uniforms.uT.value = this.t; it.ring.rotation.z = this.t * 0.4; const s = 1 + Math.sin(this.t * 2.2 + it.r.c.x) * 0.03; it.ring.scale.setScalar(s); }
    if (Math.random() < dt * 6) { const it = this.items[Math.floor(Math.random() * this.items.length)]; const a = Math.random() * Math.PI * 2; const c = it.r.c, n = it.r.n; tv.set(c.x + Math.cos(a) * RING_R * -n.z, c.y + Math.sin(a) * RING_R, c.z + Math.cos(a) * RING_R * n.x); g.vfx.burst('sparkle', tv, 1, { speed: 0.4 }); }
    // what is flying: a ridden dragon goes through; anything else just gets a friendly hint
    const R = g.riding; const dragon = R && R.isDragon; const flyer = dragon || (R && (R.type === 'plane' || R.type === 'heli' || R.type === 'jet' || R.type === 'balloon')) || (g.armor && g.armor.flying);
    const P = dragon ? tv.copy(R.pos).setY(R.pos.y + 1.2) : tv.copy(g.player.pos).setY(g.player.pos.y + 0.9);
    this.items.forEach((it, i) => {
      const c = it.r.c, n = it.r.n; const d = (P.x - c.x) * n.x + (P.z - c.z) * n.z; const was = this.prev[i]; this.prev[i] = d;
      if (was === undefined || Math.sign(was) === Math.sign(d) || !flyer || this.cool > 0 || this.busy) return;
      const lx = P.x - c.x - n.x * d, lz = P.z - c.z - n.z * d; const rr = Math.hypot(Math.hypot(lx, lz), P.y - c.y); if (rr > RING_R + 0.9) return;
      if (!dragon) { if (this.msgT <= 0) { this.msgT = 8; g.ui.toast('Only dragons can fly through a portal! Ride your grown-up dragon through it.', 'fail'); g.audio.sfx('bump'); } return; }
      this.busy = true; g.audio.sfx('portal'); g.post && g.post.flash && g.post.flash(0.8);
      g.portalTravel(it.r.to, d > 0 ? 1 : -1);
    });
  }
  clear() {
    this.g.scene.remove(this.group);
    for (const it of this.items) { it.ring.material.dispose(); it.sw.material.dispose(); it.lab.material.dispose(); it.tex.dispose(); }
    this.geo.dispose(); this.disc.dispose(); this.items = [];
  }
}
