// Everyone and everything spooky in Transylvania. The Count comes from Bram Stoker's book of 1897: a tall old man with a long white moustache,
// bushy eyebrows, pointed ears and sharp teeth, dressed in black from head to foot without a single speck of colour. The rest is our own.
import { humanBuilder } from '../player.js';
import { instantiate, makeCreatureMaterial } from '../creatures/voxmodel.js';
import { shade } from '../util.js';
import { bead, lock } from '../creatures/fine.js';
const M = (x, s) => (s < 0 ? x : -x - 1);

// a cloak that hangs from the shoulders and opens at the front, with a tall collar behind the head
function cloak(m, c, cIn, o = {}) {
  const T = m.byName.torso, k = m.part('cape', { parent: 'torso', pivot: [0, 15, -2.5] }); const len = o.len ?? 1; T.box(-5, 15, -3, 4, 15, 1, c); for (const s of [-1, 1]) T.box(M(-5, s), 12, -3, M(-5, s), 15, -2, c);
  for (let y = len; y <= 15; y++) { const w = 4 + Math.round((15 - y) * 0.16), d = Math.round((15 - y) * 0.12); for (let x = -w - 1; x <= w; x++) { k.set(x, y, -4 - d, c); k.set(x, y, -3 - d, cIn); } for (const s of [-1, 1]) k.set(M(-w - 1, s), y, -2 - d, c).set(M(-w - 1, s), y, -3 - d, c); if (y === len) for (let x = -w - 1; x <= w; x++) if (((x + 40) % 4) < 2) k.del(x, y, -4 - d).del(x, y, -3 - d); }
  if (o.collar !== false) for (let x = -5; x <= 4; x++) for (let y = 15; y <= (Math.abs(x + 0.5) > 2.6 ? 20 : 18); y++) { T.set(x, y, -5, c); if (y < 20) T.set(x, y, -4, cIn); if (Math.abs(x + 0.5) > 3.6) T.set(x, y, -3, c); }
}
function vampFace(m, o = {}) {
  const H = m.byName.head; for (const s of [-1, 1]) { H.set(M(-5, s), 19, 0, o.skin).set(M(-5, s), 20, 0, o.skin).set(M(-6, s), 21, -1, o.skin).set(M(-5, s), 21, -1, o.skin); H.set(M(-4, s), 21, 3, o.brow).set(M(-3, s), 21, 3, o.brow).set(M(-2, s), 20, 3, o.brow); }

}
const PALE = 0xd5dbe6;
// the Count's guests: vain rather than frightening, every one in a moth-eaten party suit
const VAMPS = [
  { hair: 0x15131c, jacket: 0x2a2440, jacketD: 0x1c1830, pants: 0x1c1a26, shirt: 0xf4f0ea, scarf: 0xf4f0ea, cape: [0x1b1826, 0x7a1f3a], hairStyle: 'short' },
  { hair: 0x7a1f2a, jacket: 0x3a1f3c, jacketD: 0x28142a, pants: 0x241c2e, shirt: 0xf4f0ea, scarf: 0xb48ad8, cape: [0x241a30, 0x4a2a7a], hairStyle: 'long' },
  { hair: 0xd8d4e4, jacket: 0x1f2c36, jacketD: 0x151e26, pants: 0x1a1e26, shirt: 0xf4f0ea, scarf: 0x7ad0c8, cape: [0x16202a, 0x1f5a5a], hairStyle: 'spiky' },
];
export const vampireBuilder = (k = 0) => { const o = VAMPS[k % VAMPS.length]; return humanBuilder({ ...o, skin: PALE, boot: 0x16141c, pack: false, style: 'none', pin: 0xff4a5a, cheek: 0xc4c4dc, eye: 0x3a0606, iris: 0xff4a36, eyeGlow: 1.3, socket: 0x8a90ac, fangs: true, stern: true, lady: o.hairStyle === 'long', extra: (m) => { cloak(m, o.cape[0], o.cape[1]); vampFace(m, { skin: PALE, brow: shade(o.hair, 0.8), socket: 0x9aa2b8 }); const H = m.byName.head; if (o.hairStyle !== 'long') { H.box(-1, 21, 3, 0, 22, 3, o.hair); H.set(-1, 20, 3, o.hair).set(0, 20, 3, o.hair); } } }); };
// Count Dracula himself. conductor: the day after you beat him, in a ticket collector's cap
export const countBuilder = (conductor = false) => humanBuilder({ skin: 0xb4bbca, hair: 0xc9ccd6, jacket: 0x17161c, jacketD: 0x0e0d12, pants: 0x131218, boot: 0x0c0b10, shirt: 0x24232b, scarf: 0x101016, pin: 0x3a3944, pack: false, style: 'none', cheek: 0xa8adbe, eye: 0x3a0404, iris: 0xff3a26, eyeGlow: 1.6, socket: 0x5c6278, fangs: true, stern: true, brow: 0xf1f2f6, hairStyle: 'none', extra: (m) => {
  const H = m.byName.head, W = 0xf1f2f6; cloak(m, 0x121117, 0x24232c, { len: 0 }); vampFace(m, { skin: 0xb4bbca, brow: W, socket: 0x6d7388 });
  H.paint((x, y, z) => (z > -1 && y >= 21 && Math.abs(x + 0.5) < 3 ? 0xb4bbca : null)); // a high forehead over great bushy eyebrows
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) lock(H, [s * (0.7 + k * 0.75), 21.1 + k * 0.12, 4.0], [s * (1.9 + k * 0.95), 21.9 + k * 0.28, 4.25], [0, 0.35, 0.7], 0.52, 0.1, W, { tip: 0xffffff, k: 5, flat: 0.8 }); for (let k = 0; k < 3; k++) lock(H, [s * (0.15 + k * 0.35), 17.75 - k * 0.12, 4.5], [s * (3.9 - k * 0.5), 14.4 - k * 0.75, 4.4], [s * 0.9, 0.9, 0.7], 0.72, 0.12, W, { tip: 0xffffff, k: 5, flat: 0.75, r: 7 }); } // and the long white moustache
  lock(H, [0, 20.4, 3.9], [0, 18.0, 5.3], [0, 0.35, 0.55], 0.5, 0.62, 0xc3c9d6, { r: 6, k: 7 }); // the nose of an eagle
  H.box(-4, 17, -5, 3, 23, -5, 0xc9ccd6); H.box(-3, 24, -4, 2, 24, -1, 0xc9ccd6); for (const s of [-1, 1]) H.box(M(-5, s), 20, -4, M(-5, s), 23, -1, 0xc9ccd6);
  if (conductor) { H.box(-5, 23, -5, 4, 25, 4, 0x2a2540); H.box(-4, 26, -4, 3, 26, 3, 0x2a2540); H.box(-5, 23, -5, 4, 23, 4, 0xffc23a); H.box(-4, 22, 5, 3, 22, 7, 0x17131f); H.set(-1, 25, 5, 0xffc23a, 0.6).set(0, 25, 5, 0xffc23a, 0.6).set(-1, 24, 5, 0xffc23a, 0.6).set(0, 24, 5, 0xffc23a, 0.6); }
} });

// a bat with folded or beating wings. big: the Count's giant bat; otherwise the little one that hangs from the ceiling
export const batBuilder = (big = false) => (m) => {
  const F = big ? 0x2c2638 : 0x3a3048, F2 = big ? 0x433a56 : 0x55486a, W = big ? 0x4a2a4c : 0x5a3a5e, WD = 0x2a1c30, E = 0xff4a34; m.kind = (x, y, z, c) => (c === W || c === WD ? 8 : c === F || c === F2 ? 1 : 0); const b = m.part('body', { pivot: [0, 6, 0] }); b.ell(0, 6, 0, 3.1, 4, 2.7, F); b.paint((x, y, z) => (z > 0 && y > 3 && y < 8 && Math.abs(x + 0.5) < 2 ? F2 : null)); for (const s of [-1, 1]) b.set(M(-2, s), 1, 0, WD).set(M(-2, s), 2, 0, WD).set(M(-2, s), 1, 1, 0xd8c8a8);
  const h = m.part('head', { parent: 'body', pivot: [0, 9, 1] }); h.ell(0, 11, 1.4, 3, 2.7, 2.7, F); h.box(-1, 9, 4, 0, 10, 4, 0x6a5a78); h.set(-1, 10, 5, 0x1a1218).set(0, 10, 5, 0x1a1218); for (const s of [-1, 1]) { bead(h, s, [1.8, 11.45, 3.05], [0.42, 0, 0.9], big ? 1.0 : 1.1, { iris: E, glow: 0.7, slit: big, wide: 0.6 }); h.set(M(-2, s), 12, 3, WD).set(M(-3, s), 12, 4, WD); h.set(M(-1, s), 8, 4, 0xffffff, 0.3); for (let y = 13; y <= 18; y++) { const w = y < 15 ? 3 : y < 17 ? 2 : 1; for (let k = 0; k < w; k++) { h.set(M(-4 + k - (y > 15 ? 1 : 0), s), y, 0, F); h.set(M(-4 + k - (y > 15 ? 1 : 0), s), y, 1, k === w - 1 || y === 18 ? F : 0xb8848c); } } }
  for (const s of [-1, 1]) { // each wing has two bones, so that it can fold
    const a = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 3, 8, 0] }), c = m.part(s < 0 ? 'tipL' : 'tipR', { parent: s < 0 ? 'wingL' : 'wingR', pivot: [s * 11, 9, 0] }); for (let i = 3; i < 11; i++) { const top = 8 + Math.round(i * 0.12), bot = 2 + Math.round(Math.abs(((i - 3) % 4) - 2) * 0.8); for (let y = bot; y <= top; y++) a.set(M(-i - 1, s), y, 0, y === top ? F : (i % 4 === 3 ? WD : W)); } a.set(M(-11, s), 10, 0, 0xd8c8a8).set(M(-11, s), 11, 1, 0xd8c8a8);
    for (let i = 11; i < 20; i++) { const t = (i - 11) / 8, top = 9 - Math.round(t * 2), bot = 2 + Math.round(t * 3.4 + Math.abs(((i - 11) % 4) - 2) * 0.7); for (let y = bot; y <= top; y++) c.set(M(-i - 1, s), y, 0, y === top ? F : (i % 4 === 3 ? WD : W)); }
  }
};
// a friendly ghost (or one in a ball gown)
export const ghostBuilder = (k = 0) => (m) => { const C = [0xdff4ff, 0xe8dcff, 0xd8ffe8][k % 3], S = shade(C, 0.82); const b = m.part('body', { pivot: [0, 8, 0] }); b.ell(0, 12, 0, 4.2, 4.4, 3.8, C, 0.42); for (let y = 0; y < 12; y++) { const r = 4 + (11 - y) * 0.13; for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d > r || d < r - 1.7) continue; if (y < 2 && (Math.floor((Math.atan2(z + 0.5, x + 0.5) + 3.15) * 2.6) & 1)) continue; b.set(x, y, z, y < 3 ? S : C, 0.36); } } for (const s of [-1, 1]) { bead(b, s, [1.55, 13.0, 3.2], [0.35, 0.02, 0.94], 0.95, { pupil: 0x1c2440 }); b.set(M(-3, s), 11, 3, 0xffb0c8, 0.4); } b.box(-1, 10, 3, 0, 10, 4, 0x3a4664); if (k === 1) { b.box(-2, 16, -1, 1, 17, 1, 0xffd24a, 0.5); b.set(-2, 18, 0, 0xffd24a, 0.6).set(0, 18, 0, 0xffd24a, 0.6).set(1, 18, 1, 0xffd24a, 0.6); }
  for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 4, 11, 1] }); a.box(Math.min(M(-6, s), M(-5, s)), 10, 1, Math.max(M(-6, s), M(-5, s)), 11, 4, C, 0.4); } };
export const skeletonBuilder = (m) => { const C = 0xf0ead8, D = 0x2a2630; const b = m.part('body', { pivot: [0, 7, 0] }); b.box(-1, 7, -1, 0, 15, 0, C); for (const y of [10, 12, 14]) { b.box(-3, y, -1, 2, y, 1, C); b.carve((x, y2, z) => y2 === y && z === 0 && Math.abs(x + 0.5) < 2 && Math.abs(x + 0.5) > 0.6); } b.box(-2, 7, -1, 1, 7, 1, C); const h = m.part('head', { parent: 'body', pivot: [0, 16, 0] }); h.box(-3, 17, -3, 2, 22, 2, C); h.box(-2, 16, -1, 1, 16, 2, C); for (const s of [-1, 1]) { h.box(M(-2, s), 19, 2, M(-2, s), 20, 2, D); h.set(M(-2, s), 19, 1, 0x7affc8, 1.2); } h.set(-1, 18, 2, D).set(0, 18, 2, D); for (const x of [-2, 0]) h.set(x, 16, 2, D); for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 4, 14, 0] }); a.box(M(-5, s), 8, 0, M(-5, s), 14, 0, C); a.box(Math.min(M(-5, s), M(-4, s)), 7, 0, Math.max(M(-5, s), M(-4, s)), 7, 1, C); } };
export const spiderBuilder = (m) => { const C = 0x2a2433, b = m.part('body', { pivot: [0, 4, 0] }); b.ell(0, 5, -3, 4, 3.6, 4, C); b.paint((x, y, z) => (y > 6 && Math.abs(x + 0.5) < 1.6 && z < -1 && z > -6 ? 0xb46cff : null)); b.ell(0, 4.4, 2.4, 2.6, 2.2, 2.4, 0x3a3246); for (const x of [-2, -1, 0, 1]) b.set(x, 5, 4, x === -2 || x === 1 ? 0xff5a4a : 0xffffff, 0.7); b.set(-1, 3, 5, 0xffffff).set(0, 3, 5, 0xffffff); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = 3 - k * 1.6; for (let i = 0; i < 6; i++) b.set(M(-3 - i, s), i < 3 ? 4 + i : 9 - i * 1.4, z + (k - 1.5) * i * -0.35, C); } };
const mats = {}; export const spook = (key, build, scale = 1, own = false) => { const m = own ? makeCreatureMaterial() : (mats.m = mats.m || makeCreatureMaterial()), i = instantiate('spook_' + key, build, m); i.root.scale.setScalar(scale); { const p = i.parts; if (p.lids) { p.lids.scale.set(1, 0.001, 0.12); if (p.pupils) p.pupils.scale.set(1, 1, 0.07); if (p.mouth) p.mouth.scale.set(1, 0.001, 0.1); } } /* eyes open, mouth shut */ i.mat = m; return i; };
