// Whoever comes along with you on a ship or in a train: pets, the partner Voxling. On a moving deck they walk in the ship's own metres, stay
// beside you, use the stairs and never go over the rail. e: { pos, … } and e.deck, which is kept here.
import * as THREE from 'three';
import { angleDiff, clamp, damp } from '../util.js';

const A = new THREE.Vector3(), G = new THREE.Vector3();
// the deck you are on, also when you stand at the wheel
export const deckOf = (g) => { const P = g.player, v = g.riding; if (v) return v.deck && v.deck.on ? v.deck : null; return P.hull && P.hull.on ? P.hull : null; };
export function onDeck(e, dt, g, o = {}) {
  const H = deckOf(g); if (!H || (g.state !== 'play' && g.state !== 'menu')) { e.deck = null; return null; } const P = g.player, me = H.into(P.pos, A), f = P.yaw + Math.PI - H.h, c = Math.cos(f), s = Math.sin(f), side = o.side ?? 1, out = o.out ?? 1.3, back = o.back ?? 0.7; if (g.riding) me.y = Math.max(me.y, H.deck0 ?? me.y); G.set(me.x + c * side * out - s * back, me.y, me.z - s * side * out - c * back);
  const here = () => { D.x = me.x; D.y = me.y + 0.06; D.z = me.z; D.vy = 0; D.v = 0; D.st = 0; D.go = true; }; let D = e.deck; if (!D || D.h !== H) { D = e.deck = { h: H, yaw: f, st: 0, v: 0 }; here(); }
  const far = Math.hypot(me.x - D.x, me.z - D.z); if (far > 13 || Math.abs(me.y - D.y) > 3.6) here(); let dx = G.x - D.x, dz = G.z - D.z, d = Math.hypot(dx, dz); if (D.go) { if (d < 0.35) D.go = false; } else if (far > 3.4 || far < 0.8) D.go = true;
  D.v = damp(D.v, D.go ? clamp(d * 2.4 + 0.9, 0, o.max ?? 6.4) : 0, 8, dt); if (D.go) D.yaw += angleDiff(D.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 9); else D.yaw += angleDiff(D.yaw, Math.atan2(me.x - D.x, me.z - D.z)) * Math.min(1, dt * 2.5);
  const x0 = D.x, z0 = D.z, step = D.v * dt; if (D.go) { D.x += Math.sin(D.yaw) * step; D.z += Math.cos(D.yaw) * step; } D.vy -= 22 * dt; D.y += D.vy * dt; const fl = H.hold(D, o.r ?? 0.3, o.tall ?? 0.9, x0, z0); if (D.go && Math.hypot(D.x - x0, D.z - z0) < step * 0.35) { D.st += dt; if (D.st > 1) { D.st = 0; if (far > 3.4) here(); else D.go = false; } } else D.st = 0; if (fl < -1e8 && D.y < me.y - 2) here();
  H.out(D, e.pos); D.head = H.h + D.yaw; return D;
}
