// The faces and the hair of all people: round eyes with a shine in them, eyelids that close, eyebrows, a nose, a smile that opens when they talk,
// soft cheeks, and hair in real locks. A head is eight cubes wide (x -4 to 4, y 16 to 24, the face looks along z at z = 4).
import { disc, band, ball, lock, mixHex } from './fine.js';
import { shade, mulberry32 } from '../util.js';

const LADY = new Set(['long', 'bun', 'braids', 'wig', 'pony', 'bob']);
export function fineFace(m, P) {
  const head = m.byName.head, { skin } = P, iris = P.iris || 0x4a7ac8, dark = shade(mixHex(P.hair || 0x3a2a20, 0x140c10, 0.55), 0.9), brow = P.brow || shade(P.hair || 0x3a2a20, 0.78), lady = P.lady ?? LADY.has(P.hairStyle), warm = P.cheek || mixHex(skin, 0xff6a5a, 0.42), ey = 19.55;
  const pu = m.part('pupils', { parent: 'head', pivot: [0, 19.6, 4] }), li = m.part('lids', { parent: 'head', pivot: [0, 20.95, 4] }), mo = m.part('mouth', { parent: 'head', pivot: [0, 17.42, 4] }); const H = { on: head };
  for (const s of [-1, 1]) {
    const x = s * 1.92, w = P.small ? 0.86 : 1.02, h = P.small ? 1.02 : lady ? 1.36 : 1.24;
    if (P.socket) disc(head, x, ey - 0.08, 0.02, w * 1.42, h * 1.36, P.socket, { mid: P.socket, rim: skin, n: 18, shade: true, ...H });
    disc(head, x, ey, 0.03, w, h, P.eyeGlow ? 0xe8dcdc : 0xfdfbf8, { top: P.eyeGlow ? 0x9a8a98 : 0xc6cede, n: 18, ...H });
    band(head, [[x - w * 1.06, ey + h * 0.38], [x - w * 0.72, ey + h * 0.8], [x, ey + h * 1.06], [x + w * 0.72, ey + h * 0.8], [x + w * 1.06, ey + h * 0.38]], 0.07, lady ? 0.42 : 0.32, dark, H);
    if (lady) for (const k of [0, 1]) band(head, [[x + s * w * (0.86 + k * 0.12), ey + h * (0.66 - k * 0.3)], [x + s * w * (1.24 + k * 0.12), ey + h * (0.92 - k * 0.3)]], 0.08, 0.26, dark, { ...H, lead: true });
    disc(pu, x - s * 0.12, ey - 0.06, 0.06, w * 0.74, h * 0.76, shade(iris, 0.62), { n: 16, g: (P.eyeGlow || 0) * 0.5, ...H }); disc(pu, x - s * 0.12, ey - 0.06, 0.075, w * 0.64, h * 0.67, mixHex(iris, 0xffffff, P.eyeGlow ? 0.1 : 0.28), { top: shade(iris, 0.6), n: 16, g: P.eyeGlow || 0, ...H });
    disc(pu, x - s * 0.12, ey + 0.02, 0.09, w * 0.36, h * 0.4, P.eye || 0x0e0a14, { n: 12, ...H }); disc(pu, x + 0.24, ey + h * 0.36, 0.105, 0.27, 0.29, 0xffffff, { n: 10, g: 0.35, ...H }); disc(pu, x - 0.34, ey - h * 0.34, 0.105, 0.13, 0.14, 0xffffff, { n: 8, g: 0.25, ...H });
    disc(li, x, ey + 0.02, 0.13, w * 1.1, h * 1.1, shade(skin, 0.93), { n: 18, ...H }); band(li, [[x - w * 0.95, ey - h * 0.5], [x - w * 0.5, ey - h * 0.86], [x, ey - h * 1.0], [x + w * 0.5, ey - h * 0.86], [x + w * 0.95, ey - h * 0.5]], 0.15, 0.3, dark, H);
    const by = ey + h + (lady ? 0.42 : 0.34), up = P.stern ? -0.34 : 0.1; band(head, [[x - s * 1.05, by + (P.stern ? -0.3 : -0.02)], [x - s * 0.35, by + 0.24 + up * 0.3], [x + s * 0.45, by + 0.3 + up], [x + s * 1.2, by - 0.02 + up]], 0.05, lady ? 0.3 : P.beard ? 0.56 : 0.42, brow, { ...H, lead: true });
    disc(head, s * 2.82, 17.98, 0.02, 1.0, 0.72, skin, { mid: warm, n: 14, shade: true, ...H });
    if (P.freckles) for (const [a, b] of [[2.2, 18.3], [2.7, 18.05], [3.1, 18.42]]) disc(head, s * a, b, 0.035, 0.11, 0.1, shade(mixHex(skin, 0x8a4a2a, 0.5), 1), { n: 6, ...H });
    if (P.ears !== 'pointy') { ball(head, s * 4.12, 19.0, 0.1, 0.52, 1.0, 0.8, skin, { n: 8, r: 5 }); ball(head, s * 4.5, 19.0, 0.28, 0.22, 0.56, 0.42, mixHex(skin, 0xd06a50, 0.3), { n: 6, r: 4 }); }
  }
  ball(head, 0, 18.35, 0.02, P.beard ? 0.72 : 0.48, P.beard ? 0.6 : 0.42, P.beard ? 0.85 : 0.52, mixHex(skin, warm, 0.24), { n: 9, r: 6, ...H });
  const grin = P.stern ? -0.12 : 0.34; band(head, [[-1.12, 17.42], [-0.6, 17.42 - grin * 0.8], [0, 17.42 - grin], [0.6, 17.42 - grin * 0.8], [1.12, 17.42]], 0.05, 0.26, mixHex(skin, 0x7a2430, 0.72), H); if (!P.beard) disc(head, 0, 16.72, 0.02, 0.5, 0.16, skin, { mid: shade(skin, 0.9), n: 8, shade: true, ...H });
  if (P.fangs) for (const s of [-1, 1]) lock(head, [s * 0.72, 17.3, 4.02], [s * 0.7, 16.35, 4.12], [0, 0, 0.05], 0.2, 0.03, 0xffffff, { r: 3, n: 5, g: 0.15 });
  disc(mo, 0, 16.98, 0.07, 0.82, 0.62, 0x5a1a24, { n: 14, ...H }); disc(mo, 0, 16.68, 0.09, 0.5, 0.28, 0xe8808a, { n: 10, ...H }); band(mo, [[-0.6, 17.4], [0, 17.36], [0.6, 17.4]], 0.095, 0.24, 0xffffff, { even: true, ...H });
}
// what makes clothes look like clothes: lapels, buttons, pocket flaps, and laces on the shoes
export function fineWear(m, P) {
  const T = m.byName.torso, j = P.jacket, H = { on: T }; if (!P.apron && !P.collar && !P.armor && !P.trim) {
    for (const s of [-1, 1]) { band(T, [[s * 0.75, 15.6], [s * 1.75, 14.3], [s * 1.12, 13.1]], 0.07, 0.62, shade(j, 1.16), H); band(T, [[s * 2.15, 11.05], [s * 2.9, 11.0], [s * 3.65, 11.05]], 0.06, 0.44, shade(P.jacketD || j, 1.06), { even: true, ...H }); }
    if (!P.belt) for (let k = 0; k < 3; k++) ball(T, 1.42, 12.5 - k * 1.45, 0.02, 0.2, 0.2, 0.12, P.button || mixHex(j, 0xfff2c8, 0.75), { n: 7, r: 4, k: 6, ...H });
  }
  for (const n of ['legL', 'legR']) { const L = m.byName[n]; if (!L) continue; const x = n === 'legL' ? -2 : 2; for (const y of [1.55, 2.15]) band(L, [[x - 0.95, y - 0.1], [x, y + 0.12], [x + 0.95, y - 0.1]], 0.07, 0.2, 0xf6f2ea, { on: L, even: true }); }
}
// a ribbon in the hair
export function bow(head, c, x = 2.7, y = 23.1, z = 3.7) { for (const s of [-1, 1]) { ball(head, x + s * 0.72, y + 0.05, z, 0.72, 0.5, 0.3, c, { n: 9, r: 6, k: 4 }); ball(head, x + s * 0.42, y - 0.62, z - 0.05, 0.24, 0.5, 0.16, shade(c, 0.88), { n: 7, r: 5, k: 4 }); } ball(head, x, y, z + 0.16, 0.27, 0.3, 0.24, shade(c, 1.12), { n: 8, r: 5, k: 4 }); }
// hair. `hat`: something covers the top, so nothing may stick up
export function fineHair(m, P, hat) {
  const head = m.byName.head, c = P.hair, hs = P.hairStyle || 'short', R = mulberry32(hs.length * 97 + (c & 0xffff)), r = (a, b) => a + (b - a) * R(), tone = () => shade(c, r(0.88, 1.12)), tip = shade(mixHex(c, 0xffffff, 0.1), 1.12), k = 5; if (hs === 'none') return;
  const L = (a, b, bow, w, w2 = 0.1, o = {}) => lock(head, a, b, bow, w, w2, tone(), { tip, k, r: 5, n: 6, flat: 0.62, belly: true, side: [0, 0, 1], ...o });
  // the cap: a second layer over the skull, a little fuller at the back
  const cap = (low, sides = 19) => { if (!hat) head.box(-4, 24, -4, 3, 24, 2, c); head.box(-4, low, -5, 3, 23, -5, c); for (const x of [-5, 4]) head.box(x, sides, -4, x, 23, 0, c); if (!hat) head.box(-3, 25, -3, 2, 25, 1, c); };
  const fy = hat ? 21.9 : 23.7, fringe = (from, to, sweep, len = 2.1, w = 0.86) => { if (hat) { len = 1.15; w *= 0.8; } for (let x = from; x <= to + 0.01; x += 0.92) L([x, fy, hat ? 3.7 : 3.5], [x + sweep * r(0.8, 1.25), fy - len * r(0.86, 1.12), 4.55], [0, hat ? 0.05 : 0.35, hat ? 0.35 : 0.75], w); };
  const temples = (low) => { for (const s of [-1, 1]) { L([s * 4.3, 22.6, 1.4], [s * 4.45, low + r(-0.3, 0.3), 2.2], [s * 0.35, 0, 0.3], 0.72); L([s * 4.4, 22.4, 0.2], [s * 4.6, low - 0.5 + r(-0.3, 0.3), 0.6], [s * 0.35, 0, 0], 0.8); } };
  const nape = (low, n = 5, w = 1.1) => { for (let q = 0; q < n; q++) { const x = -3.4 + (q * 6.8) / (n - 1); L([x, 20.5, -5], [x * 1.04 + r(-0.3, 0.3), low + r(-0.5, 0.5), -5.1], [0, 0, -0.55], w); } };
  if (hs === 'hero') { cap(17); if (!hat) { for (let q = 0; q < 7; q++) { const x = -3.3 + q * 1.05; L([x, 23.2, 3.4], [x + 1.5 + r(-0.3, 0.4), 26.6 + r(-0.5, 0.7) - Math.abs(x) * 0.18, 1.6 + r(-0.4, 0.4)], [-0.5, 0.5, 1.5], 1.05, 0.12); } for (let q = 0; q < 6; q++) { const x = -3 + q * 1.1; L([x, 24.4, 0.6], [x + 1.6, 26 + r(-0.4, 0.5), -1.6], [-0.3, 0.7, 0], 1.05, 0.12); } for (let q = 0; q < 5; q++) { const x = -2.8 + q * 1.3; L([x, 24.2, -2], [x + 1.1, 24.6 + r(-0.2, 0.5), -5], [0, 1.1, 0], 1.1, 0.12); } } else fringe(-3.2, 1.6, 0.9, 1.9); temples(19.2); nape(16.6); }
  else if (hs === 'short') { cap(17); if (!hat) for (let q = 0; q < 6; q++) { const z = 2.6 - q * 1.25; L([-2.6, 24.6, z], [3.7, 23.9 + r(-0.3, 0.4), z + r(-0.3, 0.3)], [0, 1.25, 0.2], 1.05, 0.2, { side: [0, 1, 0] }); } if (hat) fringe(-3.2, 3.0, 0.3); else for (let q = 0; q < 6; q++) { const x = -2.6 + q * 1.15; L([-2.4 + q * 0.5, 24.1, 3.2], [x + 0.9, 21.9 + (q < 2 ? 0.5 : 0) + r(-0.15, 0.2), 4.5], [0, 0.6, 0.8], 0.9); } temples(19.4); nape(16.6); }
  else if (hs === 'messy') { cap(17); if (!hat) for (let q = 0; q < 16; q++) { const a = q * 2.4, d = 0.9 + (q % 4) * 0.8, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d - 0.6; L([x, 24.3, z], [x * 1.55 + r(-0.7, 0.7), 26.1 + r(-0.6, 0.6) - d * 0.28, z * 1.55 + r(-0.7, 0.7)], [0, 0.5, 0], 0.98, 0.1); } fringe(-3.5, 3.1, 0.35, 2.3); temples(18.9); nape(16.2, 6); }
  else if (hs === 'spiky') { cap(17); if (!hat) for (const [x, z, h, u, v] of [[-3, 2, 3, -1, 1], [-1, 2.8, 3.8, -0.2, 1.4], [1.2, 2.8, 3.8, 0.5, 1.3], [3, 1.8, 3, 1.3, 0.8], [-3.2, -0.6, 3.2, -1.6, -0.3], [-1, 0.2, 4.8, -0.3, 0.2], [1.2, 0, 4.6, 0.6, 0], [3.2, -0.8, 3, 1.7, -0.4], [-2.4, -3, 3, -1.2, -1.9], [0, -3, 3.8, 0, -2], [2.4, -3, 3, 1.3, -1.8]]) L([x, 23.8, z], [x + u, 24 + h, z + v], [u * 0.2, 0, v * 0.3], 1.25, 0.06, { flat: 0.8 }); fringe(-3, 2.6, 0.2, 1.7); temples(19.6); nape(16.8); }
  else if (hs === 'long' || hs === 'bun' || hs === 'braids') {
    cap(hs === 'long' ? 13 : 17, hs === 'long' ? 17 : 18); if (!hat) for (const s of [-1, 1]) for (let q = 0; q < 5; q++) { const z = 2.4 - q * 1.5; L([-0.9 + s * 0.2, 24.9, z], [s * 4.4 - (s > 0 ? 0 : 0.2), 22.4 + r(-0.2, 0.2), z + 0.2], [s * 0.8, 1.0, 0], 1.02, 0.4, { side: [0, 1, 0] }); }
    // a side parting: one long wave across the forehead, a short one on the other side
    if (hat) { for (let q = 0; q < 4; q++) L([-0.6 + q * 0.5, 22.1, 3.7], [1.4 + q * 0.85, 20.9 - q * 0.3, 4.3 - q * 0.1], [0.1, 0.1, 0.4], 0.72, 0.14); for (let q = 0; q < 3; q++) L([-1.1, 22.1, 3.7], [-2.2 - q * 0.75, 20.9 - q * 0.35, 4.25 - q * 0.15], [-0.1, 0.1, 0.35], 0.7, 0.14); } else { for (let q = 0; q < 5; q++) L([-1.1 + q * 0.12, 24.2 - q * 0.1, 3.0], [1.2 + q * 0.85, 22.2 - q * 0.42, 4.35 - q * 0.12], [0.2, 0.7, 0.9], 0.86, 0.16); for (let q = 0; q < 3; q++) L([-1.3, 24.1, 3.1], [-2.4 - q * 0.75, 22 - q * 0.5, 4.3 - q * 0.15], [-0.2, 0.5, 0.75], 0.82, 0.16); }
    if (hs === 'long') { for (const s of [-1, 1]) for (let q = 0; q < 4; q++) L([s * 4.35, 21.6, 2.1 - q * 1.4], [s * (4.75 + (q % 2) * 0.25), 12.6 + q * 0.5 + r(-0.6, 0.6), 2.6 - q * 1.5], [s * 0.75, 0, 0.45], 0.98, 0.16); for (let q = 0; q < 7; q++) { const x = -3.9 + q * 1.3; L([x, 21.5, -4.9], [x * 1.06 + r(-0.3, 0.3), 10.4 + r(-0.7, 0.7), -5.2], [0, 0, -0.9], 1.15, 0.18); } }
    if (hs === 'bun') { temples(18.8); nape(17.2, 5); ball(head, -0.1, 25.4, -2.6, 2.1, 1.9, 2.0, c, { n: 12, r: 8, k, tip }); for (let q = 0; q < 6; q++) { const a = q * 1.05; L([-0.1 + Math.cos(a) * 1.7, 25.2 + Math.sin(a) * 1.3, -1.3], [-0.1 + Math.cos(a + 1.3) * 1.5, 25.4 + Math.sin(a + 1.3) * 1.4, -4.1], [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0], 0.6, 0.3); } }
    if (hs === 'braids') { nape(17, 5); for (const s of [-1, 1]) { L([s * 4.3, 22.2, 1.6], [s * 4.7, 18.6, 1.6], [s * 0.4, 0, 0.3], 0.95, 0.7); for (let q = 0; q < 8; q++) ball(head, s * (4.75 + (q % 2 ? 0.22 : -0.18)), 18.2 - q * 1.12, 1.4 + (q % 2 ? 0.28 : -0.2), 0.86 - q * 0.03, 0.78, 0.84 - q * 0.03, tone(), { n: 8, r: 5, k, tip }); ball(head, s * 4.75, 9.3, 1.4, 0.72, 0.42, 0.72, P.clip || 0xffd24a, { n: 8, r: 5, g: 0.15 }); L([s * 4.75, 9.1, 1.4], [s * 4.85, 7.4, 1.5], [0, 0, 0], 0.62, 0.08); } }
  } else if (hs === 'wig') { /* cut level at the shoulders: the cubes already say it all */ }
  if (P.beard) { const b = P.beard, B = (a, e, bow, w, w2 = 0.12) => lock(head, a, e, bow, w, w2, shade(b, r(0.9, 1.1)), { tip: shade(mixHex(b, 0xffffff, 0.12), 1.08), k, r: 5, n: 6, flat: 0.7, belly: true }); for (let q = 0; q < 5; q++) { const x = -2.6 + q * 1.3; B([x, 16.9, 4], [x * 0.62, 13.6 - (2 - Math.abs(q - 2)) * 0.75 + r(-0.2, 0.2), 4.8], [0, 0, 0.85], 1.12); } for (const s of [-1, 1]) { B([s * 0.15, 17.95, 4.55], [s * 2.35, 17.35, 4.5], [0, 0.42, 0.55], 0.62); B([s * 4.1, 19, 1.6], [s * 3.2, 16, 3.6], [s * 0.35, 0, 0.3], 0.8, 0.5); } }
}
