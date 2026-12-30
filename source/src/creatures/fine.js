// Finer than cubes: little round shapes that can be put on any part of a figure (eyes with a shine in them, eyebrows, noses, smiles, locks of hair,
// buttons, horns). All sizes are in cubes, like everything else in a figure. They are added to part.fine and drawn together with the cubes.
export const mixHex = (a, b, k) => { let o = 0; for (const h of [16, 8, 0]) { const p = (a >> h) & 255, q = (b >> h) & 255; o |= Math.max(0, Math.min(255, Math.round(p + (q - p) * k))) << h; } return o; };
const add = (part, s) => { (part.fine = part.fine || []).push(s); return part; };
// a flat oval that looks forward (o.top: another colour towards the top, o.rim: another colour at the edge, o.bend: how far the edge falls back)
export function disc(part, x, y, z, rx, ry, c, o = {}) {
  const n = o.n || 14, p = [[x, y, z, 0, 0, 1]], i = [], b = o.bend || 0, col = [o.mid || c]; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + (o.turn || 0), u = Math.cos(a), v = Math.sin(a), l = Math.hypot(u * b, v * b, 1); p.push([x + u * rx, y + v * ry, z - b * 0.5, (u * b) / l, (v * b) / l, 1 / l]); col.push(o.rim || (o.top ? mixHex(c, o.top, v * 0.5 + 0.5) : c)); i.push(0, k + 1, ((k + 1) % n) + 1); }
  const by = new Map(p.map((q, k) => [q, col[k]])); return add(part, { p, i, c, g: o.g || 0, k: o.k || 0, on: o.on, shade: o.shade, cc: (q) => by.get(q) });
}
// a band along a line, thin at both ends (eyebrows, lashes, smiles): pts = [[x, y], …]
export function band(part, pts, z, w, c, o = {}) {
  const p = [], i = [], m = pts.length; pts.forEach(([x, y, dz = 0], k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(m - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = k / (m - 1), h = (w / 2) * (o.even ? 1 : 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, Math.max(0, o.lead ? t * 0.8 + 0.1 : t)))); p.push([x + nx * h, y + ny * h, z + dz], [x - nx * h, y - ny * h, z + dz]); if (k) { const q = k * 2; i.push(q - 2, q - 1, q, q - 1, q + 1, q); } }); return add(part, { p, i, c, g: o.g || 0, k: o.k || 0, on: o.on });
}
// a round bump (noses, buttons, beads, pom-poms): a ball, squashed as you like. o.half leaves out the back
export function ball(part, x, y, z, rx, ry, rz, c, o = {}) {
  const N = o.n || 10, R = o.r || 6, p = [], i = [], cols = new Map(); for (let a = 0; a <= R; a++) { const t = (a / R) * Math.PI, st = Math.sin(t), ct = Math.cos(t); for (let k = 0; k <= N; k++) { const f = (k / N) * Math.PI * 2, u = st * Math.sin(f), v = ct, w = st * Math.cos(f), nx = u / rx, ny = v / ry, nz = w / rz, l = Math.hypot(nx, ny, nz) || 1, q = [x + u * rx, y + v * ry, z + w * rz, nx / l, ny / l, nz / l]; if (o.tip) cols.set(q, mixHex(c, o.tip, v * 0.5 + 0.5)); p.push(q); if (a < R && k < N) { const s = a * (N + 1) + k; i.push(s, s + N + 1, s + 1, s + 1, s + N + 1, s + N + 2); } } }
  return add(part, { p, i, c, g: o.g || 0, k: o.k || 0, on: o.on, solid: true, cc: o.tip ? (q) => cols.get(q) : undefined });
}
// a tapered, curved strand from a to b (locks of hair, horns, claws, tusks): it bows by `bow` on the way. w: how thick at the start, w2 at the end
export function lock(part, a, b, bow, w, w2, c, o = {}) {
  const R = o.r || 5, N = o.n || 6, p = [], i = [], cols = new Map(), flat = o.flat || 1; const at = (t) => { const s = Math.sin(Math.PI * t) ; return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + bow[k] * s); };
  for (let r = 0; r <= R; r++) { const t = r / R, q = at(t), e = at(Math.min(1, t + 0.02)), d = at(Math.max(0, t - 0.02)); let dx = e[0] - d[0], dy = e[1] - d[1], dz = e[2] - d[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const h = o.side || (Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0]); let ux = dy * h[2] - dz * h[1], uy = dz * h[0] - dx * h[2], uz = dx * h[1] - dy * h[0]; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, wd = (o.belly ? (w + (w2 - w) * t) * (0.72 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.15))) : w + (w2 - w) * t);
    for (let k = 0; k <= N; k++) { const f = (k / N) * Math.PI * 2, cu = Math.cos(f), sv = Math.sin(f), gx = ux * cu + (vx * sv), gy = uy * cu + (vy * sv), gz = uz * cu + (vz * sv); const g = [q[0] + (ux * cu + vx * sv * flat) * wd, q[1] + (uy * cu + vy * sv * flat) * wd, q[2] + (uz * cu + vz * sv * flat) * wd, gx, gy, gz]; if (o.tip) cols.set(g, mixHex(c, o.tip, t)); p.push(g); if (r < R && k < N) { const s = r * (N + 1) + k; i.push(s, s + 1, s + N + 1, s + 1, s + N + 2, s + N + 1); } } }
  return add(part, { p, i, c, g: o.g || 0, k: o.k || 0, cc: o.tip ? (q) => cols.get(q) : undefined });
}
// an eyeball that looks along d: a black pupil (o.slit: an upright one, like a cat's), the coloured ring round it, darker at its edge, and a dark rim
export function eyeball(part, X, Y, Z, r, d, iris, o = {}) {
  const N = o.n || 16, l = Math.hypot(d[0], d[2]) || 1, u = [d[2] / l, 0, -d[0] / l], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], P = o.pupil ?? 0x120c10, a0 = o.wide || 0.52, dark = mixHex(iris, 0x000000, 0.45), rim = o.rim ?? 0x1c1418, white = o.white;
  const rings = [[a0, P, 1], [a0 + 0.03, mixHex(iris, 0xffffff, 0.18), 1], [0.86, iris, 0], [1.02, dark, 0], [1.05, white ?? rim, 0], [1.42, white ?? rim, 0], [2.3, white ?? rim, 0]], p = [[X + d[0] * r, Y + d[1] * r, Z + d[2] * r, d[0], d[1], d[2]]], c = [P], idx = [], sx = o.slit ? 0.46 : 1, sy = o.slit ? 1.3 : 1;
  rings.forEach(([t, col, el], k) => { for (let q = 0; q < N; q++) { const f = (q / N) * Math.PI * 2, cu = Math.cos(f), sv = Math.sin(f), w = el ? t / Math.hypot(cu / sx, sv / sy) : t, st = Math.sin(w), ct = Math.cos(w), n = [0, 1, 2].map((j) => d[j] * ct + (u[j] * cu + v[j] * sv) * st); p.push([X + n[0] * r, Y + n[1] * r, Z + n[2] * r, ...n]); c.push(k > 0 && k < 3 && sv > 0.3 ? mixHex(col, 0x000000, 0.22) : col); const a = 1 + k * N + q, b = 1 + k * N + ((q + 1) % N); if (!k) idx.push(0, a, b); else { const e = a - N, g = b - N; idx.push(e, a, g, g, a, b); } } });
  const by = new Map(p.map((q, k) => [q, c[k]])); return add(part, { p, i: idx, c: iris, g: o.g || 0, k: 11, solid: true, cc: (q) => by.get(q) });
}
// one round eye. s: which side (−1 or 1)
export function bead(part, s, at, dir, r, o = {}) {
  const l0 = Math.hypot(...dir) || 1, X = at[0] * s, Y = at[1], Z = at[2], d = [(dir[0] / l0) * s, dir[1] / l0, dir[2] / l0];
  const dark = o.pupil ?? 0x140d10, c = (k, up = 0, f = 0, len = 0.86) => { const u = [d[0] * k, d[1] * k + up, d[2] * k + f], n = Math.hypot(...u) || 1; return [X + (u[0] / n) * r * len, Y + (u[1] / n) * r * len, Z + (u[2] / n) * r * len]; };
  if (o.iris) eyeball(part, X, Y, Z, r, d, o.iris, { slit: o.slit, wide: o.wide, pupil: o.pupil, g: o.glow || 0, white: o.white }); else ball(part, X, Y, Z, r, r * 1.06, r, dark, { n: 10, r: 6, k: 11 });
  ball(part, ...c(o.iris ? 0.74 : 0.7, 0.46, 0.3), r * 0.24, r * 0.24, r * 0.24, o.spark ?? 0xffffff, { n: 6, r: 4, g: 0.5 }); ball(part, ...c(o.iris ? 0.92 : 0.8, -0.34, -0.1), r * 0.14, r * 0.14, r * 0.14, 0xffffff, { n: 5, r: 3, g: 0.3 });
  if (o.lid !== undefined) { const t = [-d[2] * s, 0, d[0] * s], n = Math.hypot(t[0], t[2]) || 1, e = (k, up, out) => [X + (t[0] / n) * k * r * s + d[0] * out * r, Y + up * r, Z + (t[2] / n) * k * r * s + d[2] * out * r]; lock(part, e(-1.02, 0.3, 0.5), e(1.08, 0.42, 0.42), [d[0] * r * 0.55, r * 0.55, d[2] * r * 0.55], r * 0.24, r * 0.2, o.lid, { r: 5, n: 5 }); }
  return part;
}
// the eyes of an animal, both sides at once: shiny round beads with a spark of light in them. at: where the right one sits, dir: where it looks,
// r: how big. o.iris: a coloured ring, o.lid: a lid in this colour, o.old: the colours of the old square eyes, which get the colour of the fur beside them,
// o.del: cubes that stuck out of the head and are not needed any more
export function beady(part, at, dir, r, o = {}) {
  const old = new Set(o.old || [0x1a1420, 0xffffff, 0xf4f4f0]), V = [...part.vox.values()]; for (const [x, y, z] of o.del || []) for (const X of [x, -x - 1]) part.del(X, y, z);
  for (const s of [-1, 1]) {
    const X = at[0] * s, Y = at[1], Z = at[2], dist = (v) => Math.hypot(v[0] + 0.5 - X, v[1] + 0.5 - Y, v[2] + 0.5 - Z);
    for (const v of V) if (old.has(v[3]) && dist(v) < (o.reach || 1.9)) { let b = null, bd = 9; for (const q of V) if (!old.has(q[3]) && q[3] !== o.not) { const e = Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) + (q[1] < v[1] ? 0.2 : 0); if (e < bd) { bd = e; b = q; } } if (b && part.has(v[0], v[1], v[2])) part.set(v[0], v[1], v[2], b[3]); }
    bead(part, s, at, dir, r, o);
  }
  return part;
}
