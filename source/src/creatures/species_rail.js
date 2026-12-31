// The Voxling of the railway: it lives in the coal of the Island Express and is only ever seen there. The helpers come from species.js.
import { ball, band, bead, disc } from './fine.js';

// the face is the door of the firebox: dark iron with a brass ring, eyes like two lamps, and a smile with the fire behind it
function face(m, b, eye, r) {
  disc(b, 0, 6.15, 6.42, 3.72, 3.72, 0x2b303b, { bend: 0.3, n: 26, top: 0x3a4150, k: 0 }); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ball(b, Math.sin(a) * 4.1, 6.15 + Math.cos(a) * 4.1, 6.1, 0.3, 0.3, 0.3, 0xfff0b8, { n: 6, r: 4 }); }
  for (const q of [-1, 1]) { const e = m.part(q < 0 ? 'eyeL' : 'eyeR', { parent: 'body', pivot: [q * 2.0, 7.1, 6.25], anim: { type: 'blink' } }); bead(e, q, [2.0, 7.1, 6.25], [0.18, 0.05, 0.98], r, { iris: eye, glow: 0.7, wide: 0.5 }); disc(b, q * 2.75, 4.75, 6.5, 0.62, 0.42, 0xff7a3a, { n: 12, g: 0.7 }); }
  band(b, [[-1.9, 4.3], [-1.1, 3.6], [0, 3.32], [1.1, 3.6], [1.9, 4.3]], 6.56, 0.95, 0xff9a2e, { g: 1.5 }); for (const x of [-0.95, 0, 0.95]) band(b, [[x, 4.05 - Math.abs(x) * -0.12], [x, 2.95 + Math.abs(x) * 0.3]], 6.62, 0.24, 0x23262e, { even: 1 });
}
// a real round wheel with spokes. s: which side it looks to (−1 or 1); c: the spokes, rim: the tyre, hub: the middle
function wheel(part, s, x, y, z, r, w, c, rim = 0x8a94a4, hub = 0xe8b84a) {
  const p = [], i = [], col = new Map(), N = 24, put = (a, k, dx, q, n) => { const u = Math.cos(a), v = Math.sin(a), e = [x + dx, y + (s > 0 ? u : v) * k, z + (s > 0 ? v : u) * k, ...(n || [s, 0, 0])]; col.set(e, q); p.push(e); return p.length - 1; }, h = (w / 2) * s;
  const ring = (k0, k1, d0, d1, f) => { for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, b = ((k + 1) / N) * Math.PI * 2, q = f(k), e = [put(a, k0, d0, q), put(a, k1, d1, q), put(b, k1, d1, q), put(b, k0, d0, q)]; i.push(e[0], e[1], e[2], e[0], e[2], e[3]); } };
  ring(0, r * 0.26, h * 1.25, h * 1.2, () => hub); ring(r * 0.26, r * 0.74, h * 0.9, h * 0.8, (k) => (k % 4 < 2 ? c : 0x2a2f3a)); ring(r * 0.74, r, h, h, () => rim); ring(r, r * 0.6, -h, -h, () => 0x4a5260);
  for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, b = ((k + 1) / N) * Math.PI * 2, n = (f) => [0, s > 0 ? Math.cos(f) : Math.sin(f), s > 0 ? Math.sin(f) : Math.cos(f)], e = [put(a, r, h, rim, n(a)), put(a, r, -h, rim, n(a)), put(b, r, -h, rim, n(b)), put(b, r, h, rim, n(b))]; i.push(e[0], e[1], e[2], e[0], e[2], e[3]); }
  (part.fine = part.fine || []).push({ p, i, c, g: 0, k: 0, cc: (q) => col.get(q) }); return part;
}
const LEGS = [['legFL', -6, 3, 0], ['legFR', 5, 3, Math.PI], ['legBL', -6, -4, Math.PI], ['legBR', 5, -4, 0]], wheels = (m, c, rim, hub) => { for (const [n, x, z] of LEGS) { const l = m.byName[n]; if (!l) continue; l.fine = []; wheel(l, x < 0 ? -1 : 1, x + 0.5, 2.5, z + 0.5, 2.75, 1.25, c, rim, hub); } };
export function railSpecies() {
  return [
    {
      id: 'chugling', name: 'Chugling', types: ['ember', 'stone'], rarity: 3, base: { hp: 62, atk: 66, def: 78, spd: 56 }, catchRate: 0.42, ability: 'hot_coals', railOnly: true,
      moves: [['headbonk', 1], ['cinder_spit', 1], ['brace', 5], ['stoke', 9], ['flame_wheel', 14], ['rock_roll', 18], ['heat_haze', 23], ['body_slam', 28]], temperament: 'curious', habitat: 'land', size: 0.92, speed: 2.2,
      spawn: [], xspawn: [], time: 'any', group: [1, 1], cry: { base: 520, mod: 6, len: 0.34, shape: 'squeak' },
      desc: 'A lump of coal that wanted to be a steam engine so much that it became one. It eats embers, says “choo” in its sleep, and never comes late.',
      build(m) {
        const g1 = 0x46505e, g2 = 0x343c49, br = 0xe8b84a, red = 0xd84a32, gl = 0xff8a2a; const b = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
        for (let z = -6; z <= 4; z++) for (let x = -5; x <= 4; x++) for (let y = 1; y <= 11; y++) { const d = Math.hypot(x + 0.5, y + 0.5 - 6.2); if (d < (z === -6 ? 3.9 : 4.7)) b.set(x, y, z, z === -4 || z === 0 || z === 4 ? br : (y + z) % 3 === 0 ? g2 : g1); }
        for (let x = -4; x <= 3; x++) for (let y = 2; y <= 10; y++) { const d = Math.hypot(x + 0.5, y + 0.5 - 6.2); if (d < 4.1) b.set(x, y, 5, br); } face(m, b, 0xffb43a, 1.3); b.box(-4, 1, 5, 3, 1, 6, red); for (const x of [-4, 3]) b.set(x, 1, 7, br).set(x, 2, 6, br);
        const f = m.part('funnel', { parent: 'body', pivot: [0, 10.6, 2], anim: { type: 'sway' } }); f.box(-1, 10, 1, 0, 14, 2, g2); f.box(-2, 11, 1, 1, 13, 2, g2); f.box(-1, 11, 0, 0, 13, 3, g2); f.box(-2, 14, 0, 1, 15, 3, br); f.box(-1, 15, 1, 0, 15, 2, 0x17191f); for (const [x, y, z, q] of [[-0.3, 17.5, 1.5, 1.15], [0.7, 18.6, 1.1, 1.35], [-0.8, 19.3, 1.9, 1.2], [0.4, 20.2, 1.6, 0.85]]) ball(f, x, y, z, q, q * 0.92, q, 0xffffff, { g: 0.12, tip: 0xffffff, n: 12, r: 8 });
        b.box(-1, 11, -3, 0, 12, -2, br); b.box(-2, 10, -3, 1, 11, -2, br); b.box(-1, 11, -5, 0, 11, -5, red, 0.4);
        for (const [n, x, z, ph] of LEGS) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 2.5, z + 0.5], anim: { type: 'leg', phase: ph, amp: 1.1 } }); l.set(x < 0 ? x + 1 : x - 1, 2, z, g2); } wheels(m, red);
        const t = m.part('tail', { parent: 'body', pivot: [0, 5, -6], anim: { type: 'tail', amp: 0.6, speed: 5 } }); t.box(-1, 5, -8, 0, 5, -7, 0x8a94a4); t.box(-2, 4, -10, 1, 7, -9, 0x23262e); t.box(-1, 4, -11, 0, 6, -11, 0x2e323c); t.set(-2, 6, -10, gl, 1.6).set(1, 5, -9, gl, 1.6).set(0, 7, -10, gl, 1.6);
      },
    },
  ];
}
export function railEvolutions({ topY, recolor }) {
  return [
    { from: 'chugling', id: 'boilorn', name: 'Boilorn', level: 22, grow: 1.45,
      moves: [['headbonk', 1], ['cinder_spit', 1], ['brace', 5], ['stoke', 9], ['flame_wheel', 14], ['rock_roll', 18], ['horn_charge', 22], ['heat_haze', 26], ['body_slam', 30], ['inferno_blast', 35]],
      desc: 'Its boiler is so hot that snow melts before it lands. It pulls lost carriages home at night and rings its bell so that nobody is afraid.',
      deco(m) {
        recolor(m, (c) => (c === 0x46505e ? 0x2f6b4c : c === 0x343c49 ? 0x24543b : null), ['body']); const b = m.byName.body; for (let k = 0; k < 4; k++) { b.box(-1, 9 + k, 5 + k, 0, 9 + k, 6 + k, k === 3 ? 0xfff2c8 : 0xe8b84a, k === 3 ? 1.6 : 0.1); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box(s < 0 ? -6 - k : 5 + k, 2 + k, 5, s < 0 ? -6 - k : 5 + k, 3 + k, 7 + (k >> 1), 0xd84a32); const y = topY(b, -1, -5); if (y !== null) { b.box(-2, y, -6, 1, y + 3, -5, 0x24543b); b.box(-3, y + 4, -7, 2, y + 4, -4, 0xe8b84a); b.box(-1, y + 1, -4, 0, y + 2, -4, 0xffd890, 1); }
      } },
    { from: 'boilorn', id: 'expressaur', name: 'Expressaur', level: 38, grow: 1.4,
      moves: [['headbonk', 1], ['cinder_spit', 1], ['brace', 5], ['stoke', 9], ['flame_wheel', 14], ['rock_roll', 18], ['horn_charge', 22], ['roar', 27], ['body_slam', 30], ['inferno_blast', 35], ['meteor_stomp', 42]],
      desc: 'The legend of the line: half dinosaur, half express train. When it thunders over the viaducts, all the clocks on the island run right again.',
      deco(m) {
        recolor(m, (c) => (c === 0x2f6b4c ? 0x23344f : c === 0x24543b ? 0x182439 : c === 0xd84a32 ? 0xf0b43a : null)); const b = m.byName.body, t = m.byName.tail; for (let z = -5; z <= 3; z += 2) for (const s of [-1, 0]) { const y = topY(b, s, z); if (y !== null && y < 14) { b.set(s, y + 1, z, 0xff8a2a, 1.3); b.set(s, y + 2, z, 0xffc84a, 1.6); } } if (t) for (let k = 0; k < 4; k++) t.box(-1, 5 + (k >> 1), -12 - k, 0, 6 + (k >> 1), -12 - k, k === 3 ? 0xffc84a : 0x182439, k === 3 ? 1.5 : 0); wheels(m, 0xf0b43a, 0xb8c2d2, 0xff8a2a); for (const s of [-1, 1]) for (let y = 4; y <= 8; y += 2) b.box(s < 0 ? -6 : 5, y, -3, s < 0 ? -6 : 5, y, 2, 0xffc84a, 0.9);
      } },
  ];
}
