// Mama Liliac's cape: hold Jump in the air and it spreads out like the wings of a bat, red on the back and black below.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { clamp, damp } from '../util.js';

let geo = null;
function wing() {
  if (geo) return geo; const S = new Shape(), INK = 0x1b1724, RED = 0xa3142a, neck = [0.05, 1.3, -0.14], hip = [0.05, 0.2, -0.2], wrist = [0.92, 1.34, -0.06], T = [[1.62, 1.12, -0.12], [1.42, 0.5, -0.2], [0.98, 0.12, -0.24], [0.5, 0.0, -0.24]], mid = [[1.36, 0.86, -0.16], [1.12, 0.4, -0.22], [0.68, 0.16, -0.24]];
  const two = (a, b, c) => { S.tri(a, b, c, RED, 0.12); S.tri([c[0], c[1], c[2] - 0.012], [b[0], b[1], b[2] - 0.012], [a[0], a[1], a[2] - 0.012], INK); }; two(neck, wrist, mid[0]); two(neck, mid[0], mid[1]); two(neck, mid[1], mid[2]); two(neck, mid[2], hip); two(wrist, T[0], mid[0]); two(mid[0], T[1], mid[1]); two(mid[1], T[2], mid[2]); two(mid[2], T[3], hip);
  for (const t of T) S.tube([wrist, [(wrist[0] + t[0]) / 2, (wrist[1] + t[1]) / 2, (wrist[2] + t[2]) / 2 - 0.03], t], (k) => 0.026 * (1 - k * 0.7), INK, { sides: 5 }); S.tube([neck, wrist], 0.034, INK, { sides: 6 }); S.ball(...wrist, 0.05, INK, 0, 1, 6); S.beam(wrist, [wrist[0] + 0.06, wrist[1] + 0.16, wrist[2]], 0.03, 0.03, 0xe8dcc0); return (geo = S.geo());
}
export class Cape {
  constructor(root) { const mat = (Shape.mat = Shape.mat || new Shape().mesh().material); this.L = new THREE.Mesh(wing(), mat); this.R = new THREE.Mesh(wing(), mat); this.L.scale.x = -1; this.G = new THREE.Group(); const c = new Shape(); c.quad([-0.17, 1.42, -0.2], [0.17, 1.42, -0.2], [0.3, 1.24, -0.16], [-0.3, 1.24, -0.16], 0x1b1724); c.quad([-0.3, 1.24, -0.17], [0.3, 1.24, -0.17], [0.17, 1.42, -0.21], [-0.17, 1.42, -0.21], 0x1b1724); c.ball(0, 1.26, 0.19, 0.045, 0xffd24a, 0.5, 1, 8); this.G.add(this.L, this.R, c.mesh()); for (const m of this.G.children) m.castShadow = true; root.add(this.G); this.k = 0; this.G.visible = false; }
  // on: spread it. Returns how far it is open. P: the arms and legs that go with it
  pose(on, P, t, dt, vy = 0) { this.k = damp(this.k, on ? 1 : 0, on ? 9 : 7, dt); const k = this.k; this.G.visible = k > 0.04; if (!this.G.visible) return 0; const f = Math.sin(t * 5.2) * 0.1 + clamp(-vy * 0.03, -0.1, 0.25); this.L.rotation.z = -f * k; this.R.rotation.z = f * k; this.L.scale.set(-(0.18 + 0.82 * k), 1, 1); this.R.scale.set(0.18 + 0.82 * k, 1, 1); if (P) { P.armL.rotation.set(0.1 * k, 0, (-1.42 - f) * k); P.armR.rotation.set(0.1 * k, 0, (1.42 + f) * k); P.legL.rotation.set(0.14 + Math.sin(t * 4) * 0.06, 0, -0.06); P.legR.rotation.set(0.14 - Math.sin(t * 4) * 0.06, 0, 0.06); } return k; }
}
