// The Voxlings of Transylvania, out of its kitchens, forests, towers and old stories. All original.
// (Pasărea Măiastră, the golden bird, comes from old Romanian fairy tales.) The helpers come from species.js.
export function dracSpecies({ BI, M, hsh, eyes, eyesFront, frontZ, topY, spikes, shag, mbox }) {
  const leg4 = (m, L, amp, fn) => { for (const [n, x, z, ph] of L) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 3, z + 0.5], anim: { type: 'leg', phase: ph, amp } }); fn(l, x, z, n); } };
  const nose = (h, x, y, c) => { const z = frontZ(h, x, y); if (z !== null) h.set(-1, y, z, c).set(0, y, z, c); };
  return [
    {
      id: 'covrigel', name: 'Covrigel', types: ['ember'], rarity: 1, base: { hp: 58, atk: 54, def: 52, spd: 58 }, catchRate: 0.64, ability: 'hot_coals', draculaOnly: true,
      moves: [['pounce', 1], ['cinder_spit', 1], ['brace', 6], ['quick_dash', 9], ['flame_wheel', 14], ['heat_haze', 18], ['body_slam', 23], ['inferno_blast', 30]], temperament: 'curious', habitat: 'land', size: 0.95, speed: 1.9,
      spawn: [], vspawn: [[BI.MEADOW, 22], [BI.DESERT, 14], [BI.FOREST, 6]], time: 'any', group: [1, 3], cry: { base: 640, mod: 4, len: 0.22, shape: 'squeak' },
      desc: 'A puppy twisted out of warm pretzel dough, with salt on its back. The whole village smells of fresh bread when it comes running, and it never, ever gets stale.',
      build(m) {
        const d1 = 0xd68a3c, d2 = 0xb2662a, d3 = 0xeeb060, salt = 0xfff8ea, seed = 0x5a3418; const b = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
        for (let z = -6; z <= 4; z++) for (const p of [0, Math.PI]) { const a = z * 0.62 + p, cx = Math.cos(a) * 1.5 - 0.5, cy = 5.4 + Math.sin(a) * 1.25; for (let x = -4; x <= 3; x++) for (let y = 2; y <= 9; y++) if (Math.hypot(x - cx, y - cy) < 1.95) b.set(x, y, z, p ? d1 : d2); }
        b.paint((x, y, z) => (b.surface(x, y, z) && y >= 6 ? (hsh(x, y, z, 5) < 0.14 ? [salt, 0.15] : hsh(x, y, z, 6) < 0.1 ? seed : hsh(x, y, z, 7) < 0.3 ? d3 : null) : null));
        const h = m.part('head', { parent: 'body', pivot: [0, 7, 4], anim: { type: 'head' } }); h.ell(0, 8.8, 6, 3.1, 2.8, 2.7, d1); h.box(-2, 6, 7, 1, 7, 9, d3); h.paint((x, y, z) => (y >= 10 && (x === z - 6 || x === -z + 5) ? d3 : y >= 10 && hsh(x, y, z, 3) < 0.2 ? salt : null)); h.box(-1, 7, 10, 0, 7, 10, 0x3a2214); eyesFront(m, 'head', h, -3, [9, 10], 0x2a1a12, 0xffffff);
        for (const s of [-1, 1]) { const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2.6, 10.6, 5.6], anim: { type: 'ear', amp: 0.5 } }); mbox(e, s, -5, 7, 5, -4, 10, 6, d2); mbox(e, s, -5, 6, 5, -4, 6, 6, d1); mbox(e, s, -4, 10, 5, -3, 11, 6, d2); }
        leg4(m, [['legFL', -3, 2, 0], ['legFR', 1, 2, Math.PI], ['legBL', -3, -5, Math.PI], ['legBR', 1, -5, 0]], 0.8, (l, x, z) => { l.box(x, 1, z, x + 1, 3, z + 1, d2); l.box(x, 0, z, x + 1, 0, z + 2, d3); });
        const t = m.part('tail', { parent: 'body', pivot: [0, 7, -6], anim: { type: 'tail', amp: 0.7, speed: 6 } }); for (let k = 0; k < 13; k++) { const a = -1.3 + k * 0.5, r = 2.4 - k * 0.07; const y = Math.round(9 + Math.sin(a) * r), z = Math.round(-8 + Math.cos(a) * -r * 0.9); t.box(-1, y, z, 0, y, z, k % 3 ? d1 : d3); }
      },
    },
    {
      id: 'usturel', name: 'Usturel', types: ['bloom', 'lumen'], rarity: 2, base: { hp: 60, atk: 58, def: 72, spd: 42 }, catchRate: 0.5, ability: 'spore_skin', draculaOnly: true,
      moves: [['pounce', 1], ['thorn_lash', 1], ['brace', 5], ['rootbind', 10], ['prism_ray', 15], ['seed_bomb', 19], ['stone_wall', 23], ['solar_lance', 29]], temperament: 'bold', habitat: 'land', size: 0.9, speed: 1.3,
      spawn: [], vspawn: [[BI.FOREST, 16], [BI.AUTUMN, 14], [BI.MEADOW, 8]], time: 'any', group: [1, 2], cry: { base: 420, mod: 3, len: 0.26, shape: 'pop' },
      desc: 'A brave little knight made of garlic, with a pot lid for a shield and a wooden spoon for a sword. Vampires cross the road when they see it coming.',
      build(m) {
        const w = 0xfaf6ff, l = 0xdccbe8, v = 0xb89ad0, g = 0x7fb04a, g2 = 0x5a8a36, st = 0xaab6cc, st2 = 0x7e8aa2, wood = 0xa8713f, gold = 0xe8b84a; const b = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
        b.ell(0, 6, 0, 4.4, 4.6, 4.2, w); b.ell(0, 10.4, 0, 2.2, 1.6, 2.1, w); b.paint((x, y, z) => { const a = Math.atan2(z + 0.5, x + 0.5), k = Math.floor((a + 3.2) * 1.6); return y < 3 ? l : Math.abs(((a + 3.2) * 1.6) - k - 0.5) > 0.4 && z < 3 ? (y > 8 ? v : l) : null; });
        const h = m.part('head', { parent: 'body', pivot: [0, 9.6, 0], anim: { type: 'head' } }); for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d < 4 && d > 2.2) h.set(x, 9, z, st2); if (d < 3.5) h.set(x, 10, z, st); if (d < 2.8) h.set(x, 11, z, st); if (d < 1.9) h.set(x, 12, z, st); } h.box(-1, 7, 4, 0, 9, 4, gold); h.box(-1, 10, 3, 0, 12, 3, gold);
        const pl = m.part('plume', { parent: 'head', pivot: [0, 12.6, 0], anim: { type: 'sway' } }); pl.box(-1, 13, -1, 0, 15, 0, g); for (const [x, y, z, c] of [[-2, 15, -1, g], [1, 15, 0, g], [-2, 16, -1, g2], [-3, 17, -1, g2], [1, 16, 0, g2], [2, 17, 0, g2], [-1, 16, -1, g], [0, 16, 0, g], [-1, 17, -2, g], [0, 18, -2, g2], [-1, 18, -3, g2]]) pl.set(x, y, z, c);
        eyesFront(m, 'body', b, -2, [6, 7], 0x2a2038, 0xffffff); for (const s of [-1, 1]) { const z = frontZ(b, M(-3, s), 5); if (z !== null) b.set(M(-3, s), 5, z, 0xffa8b8); } { const z = frontZ(b, -1, 4); if (z !== null) b.set(-1, 4, z, 0x8a5a70).set(0, 4, z, 0x8a5a70); }
        const L = m.part('armL', { parent: 'body', pivot: [-4.2, 6, 1], anim: { type: 'leg', phase: Math.PI, amp: 0.4 } }); L.box(-5, 5, 1, -5, 6, 2, w); for (let y = 2; y <= 8; y++) for (let z = -1; z <= 5; z++) { const d = Math.hypot(y - 5, z - 2); if (d < 3.4) L.set(-6, y, z, d > 2.5 ? st2 : st); } L.box(-7, 5, 2, -7, 5, 2, gold);
        const R = m.part('armR', { parent: 'body', pivot: [4.2, 6, 1], anim: { type: 'leg', phase: 0, amp: 0.5 } }); R.box(4, 5, 1, 4, 6, 2, w); R.box(5, 3, 2, 5, 12, 2, wood); R.box(5, 13, 1, 5, 15, 3, wood); R.set(5, 16, 2, wood).set(5, 14, 2, 0x8a5a34);
        for (const [n, x, ph] of [['legL', -3, 0], ['legR', 1, Math.PI]]) { const q = m.part(n, { parent: 'body', pivot: [x + 1, 2, 0], anim: { type: 'leg', phase: ph, amp: 0.7 } }); q.box(x, 0, -1, x + 1, 2, 0, l); q.box(x, 0, 1, x + 1, 0, 1, st2); }
      },
    },
    {
      id: 'lupling', name: 'Lupling', types: ['shade', 'frost'], rarity: 2, base: { hp: 54, atk: 68, def: 48, spd: 72 }, catchRate: 0.48, ability: 'night_veil', draculaOnly: true,
      moves: [['pounce', 1], ['gloom_pulse', 1], ['quick_dash', 6], ['shadow_bite', 11], ['roar', 15], ['ice_fang', 19], ['fade_out', 22]], temperament: 'shy', habitat: 'land', size: 0.95, speed: 2.4,
      spawn: [], vspawn: [[BI.AUTUMN, 20], [BI.CHERRY, 14], [BI.FOREST, 7], [BI.TUNDRA, 6]], time: 'dusk', group: [1, 3], cry: { base: 480, mod: 2, len: 0.7, shape: 'hoot' },
      desc: 'A wolf cub with a little moon on its forehead that grows and shrinks with the real one. It practises howling every evening. So far it mostly sounds like “Awoo?”',
      build(m) {
        const f1 = 0x48557e, f2 = 0x343e62, bl = 0xc9d6f2, moon = 0xfff2b8, nz = 0x171a2a; const b = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } }); b.ell(0, 6, -0.5, 2.9, 2.8, 4.8, f1); b.ell(0, 6.6, 2.8, 3, 3.1, 2.4, bl); b.paint((x, y, z) => (y < 4 ? bl : y >= 7 && z < 2 ? f2 : null)); shag(b, 0, 2.4, 0.3, bl, 4, (x, y, z) => z > 1 && y < 8);
        const h = m.part('head', { parent: 'body', pivot: [0, 8, 4], anim: { type: 'head' } }); h.ell(0, 9.6, 5.4, 3.1, 2.8, 2.6, f1); h.box(-2, 7, 7, 1, 8, 10, bl); h.box(-1, 9, 8, 0, 9, 9, f1); h.box(-1, 8, 10, 0, 8, 10, nz); h.paint((x, y, z) => (y <= 8 && z > 3 ? bl : null)); for (const [x, y] of [[-1, 11], [-2, 11], [-2, 12], [-1, 12]]) { const z = frontZ(h, x, y); if (z !== null) h.set(x, y, z, moon, 1.1); } { const z = frontZ(h, 0, 11); if (z !== null) h.set(0, 11, z, moon, 1.1); }
        eyesFront(m, 'head', h, -3, [9, 10], 0xffc93a, 0xffffff, 0.5, 0.2); for (const s of [-1, 1]) { const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2, 12, 5], anim: { type: 'ear', amp: 0.3 } }); mbox(e, s, -3, 12, 4, -2, 13, 5, f1); mbox(e, s, -3, 14, 4, -3, 15, 4, f2); e.set(M(-2, s), 14, 4, f1).set(M(-2, s), 13, 5, 0xe8a8c0).set(M(-3, s), 12, 5, f1); }
        leg4(m, [['legFL', -3, 2, 0], ['legFR', 1, 2, Math.PI], ['legBL', -3, -4, Math.PI], ['legBR', 1, -4, 0]], 0.85, (l, x, z) => { l.box(x, 1, z, x + 1, 4, z + 1, f2); l.box(x, 0, z, x + 1, 0, z + 2, bl); });
        const t = m.part('tail', { parent: 'body', pivot: [0, 7, -5], anim: { type: 'tail', amp: 0.6, speed: 4 } }); t.ell(0, 8.4, -8, 1.9, 1.9, 3.2, f1); t.box(-1, 7, -6, 0, 8, -5, f1); t.paint((x, y, z) => (z < -9 ? bl : null));
      },
    },
    {
      id: 'gargolet', name: 'Gargolet', types: ['stone', 'shade'], rarity: 2, base: { hp: 58, atk: 62, def: 80, spd: 36 }, catchRate: 0.46, ability: 'crystal_hide', draculaOnly: true,
      moves: [['headbonk', 1], ['shard_volley', 1], ['brace', 5], ['rock_roll', 10], ['shadow_bite', 15], ['stone_wall', 19], ['boulder_drop', 24]], temperament: 'calm', habitat: 'land', size: 0.95, speed: 1.2,
      spawn: [], vspawn: [[BI.MOUNTAIN, 20], [BI.AUTUMN, 7], [BI.SNOWPEAK, 9]], time: 'any', group: [1, 1], cry: { base: 190, mod: 2, len: 0.4, shape: 'moan' },
      desc: 'A stone imp that fell asleep on a church roof two hundred years ago. It holds perfectly still when you look at it. When you look away, it has moved.',
      build(m) {
        const s1 = 0x8d93a2, s2 = 0x747a8a, s3 = 0xa8aebc, mo = 0x6f9a4a, ey = 0x8affd0; const b = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } }); b.ell(0, 6, -0.5, 3.6, 4.2, 3.4, s1); b.paint((x, y, z) => (hsh(x, y, z, 8) < 0.2 ? s2 : hsh(x, y, z, 9) > 0.84 ? s3 : z > 1 && y < 8 && Math.abs(x + 0.5) < 2 ? s3 : y >= 8 && hsh(x, y, z, 4) < 0.45 && z < 1 ? mo : null));
        const h = m.part('head', { parent: 'body', pivot: [0, 9, 1.5], anim: { type: 'head' } }); h.ell(0, 11.4, 2.4, 3.6, 3, 3, s1); h.box(-2, 9, 5, 1, 10, 6, s3); h.box(-3, 13, 4, 2, 13, 5, s2); h.paint((x, y, z) => (hsh(x, y, z, 2) < 0.18 ? s2 : y >= 13 && hsh(x, y, z, 6) < 0.4 ? mo : null)); h.set(-2, 8, 6, 0xf4f4f0).set(1, 8, 6, 0xf4f4f0); h.set(-1, 11, 5, s3).set(0, 11, 5, s3);
        eyesFront(m, 'head', h, -3, [11, 12], ey, 0xffffff, 1, 0.5); for (const s of [-1, 1]) { mbox(h, s, -4, 14, 1, -3, 15, 2, s2); h.set(M(-4, s), 16, 1, s2).set(M(-5, s), 17, 1, s3); h.set(M(-5, s), 12, 2, s1).set(M(-6, s), 13, 2, s1).set(M(-5, s), 13, 2, s3); const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 3, 9, -2], anim: { type: 'wing', side: s, amp: 0.16, speed: 1.6 } }); for (let i = 0; i < 6; i++) { const top = 11 + Math.min(i, 3) - Math.max(0, i - 4), bot = 7 + (i % 2) - (i < 2 ? 1 : 0); for (let y = bot; y <= top; y++) w.set(M(-4 - i, s), y, -3 - (i > 2 ? 1 : 0), y === top || i % 2 === 0 ? s2 : s3); } w.set(M(-7, s), 15, -4, s3); const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 3.4, 6, 2], anim: { type: 'leg', phase: s < 0 ? 0 : Math.PI, amp: 0.4 } }); mbox(a, s, -4, 1, 2, -3, 6, 3, s1); mbox(a, s, -4, 0, 2, -3, 0, 4, s2); const l = m.part(s < 0 ? 'legL' : 'legR', { parent: 'body', pivot: [s * 2.5, 3, -1], anim: { type: 'leg', phase: s < 0 ? Math.PI : 0, amp: 0.5 } }); mbox(l, s, -5, 0, -2, -3, 4, 0, s2); mbox(l, s, -5, 0, 1, -3, 0, 2, s1); }
        const t = m.part('tail', { parent: 'body', pivot: [0, 4, -3.5], anim: { type: 'tail', amp: 0.5, speed: 2 } }); for (let k = 0; k < 7; k++) t.box(-1, 3 + Math.floor(k * k * 0.12), -4 - k, 0, 3 + Math.floor(k * k * 0.12), -4 - k, s1); t.box(-2, 9, -11, 1, 9, -11, s3); t.box(-1, 10, -11, 0, 11, -11, s3);
      },
    },
    {
      id: 'wispwick', name: 'Wispwick', types: ['ember', 'shade'], rarity: 2, base: { hp: 50, atk: 70, def: 44, spd: 62 }, catchRate: 0.5, ability: 'glow_aura', draculaOnly: true,
      moves: [['cinder_spit', 1], ['gloom_pulse', 1], ['heat_haze', 7], ['flame_wheel', 12], ['fade_out', 16], ['dazzle', 20], ['phantom_grip', 24]], temperament: 'curious', habitat: 'air', hover: 0.9, size: 0.95, speed: 1.3,
      spawn: [], vspawn: [[BI.AUTUMN, 22], [BI.FOREST, 8], [BI.CHERRY, 8]], time: 'night', group: [1, 3], cry: { base: 720, mod: 6, len: 0.4, shape: 'hum' },
      desc: 'The ghost of a candle that was blown out in the middle of a good story. It floats along the corridors at night, looking for somebody who will read it the end.',
      build(m) {
        const w = 0xfbf3df, w2 = 0xe6d8b8, bl = 0xffc8b0, fl = 0xffb02e, fl2 = 0xfff2a8, gh = 0xd4e6ff; const b = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } }); for (let y = 2; y <= 11; y++) for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d < 3.4) b.set(x, y, z, y > 9 ? w : hsh(x, y, z, 2) < 0.2 ? w2 : w, 0.12); } for (const [x, z, n] of [[-4, 0, 5], [3, -1, 4], [0, -4, 6], [-3, 2, 3], [2, 2, 5], [-2, -4, 3]]) for (let k = 0; k < n; k++) b.set(x, 11 - k, z, w, 0.12);
        for (let y = -5; y < 2; y++) { const r = 3.2 + y * 0.42; for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) if (Math.hypot(x + 0.5 - Math.sin(y * 0.8) * 0.8, z + 0.5) < r) b.set(x, y, z, gh, 0.45); }
        eyesFront(m, 'body', b, -2, [7, 8], 0x3a2440, 0xffffff); { const z = frontZ(b, -1, 5); if (z !== null) b.set(-1, 5, z, 0x7a3a44).set(0, 5, z, 0x7a3a44).set(-1, 4, z, 0x7a3a44).set(0, 4, z, 0x7a3a44); } for (const s of [-1, 1]) { const z = frontZ(b, M(-3, s), 6); if (z !== null) b.set(M(-3, s), 6, z, bl, 0.2); const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 3.4, 6, 0], anim: { type: 'wing', side: s, amp: 0.4, speed: 3 } }); mbox(a, s, -5, 5, 0, -4, 6, 1, w); mbox(a, s, -7, 5, 0, -6, 5, 1, gh, 0.4); a.set(M(-7, s), 6, 0, gh, 0.4); }
        const f = m.part('flame', { parent: 'body', pivot: [0, 12, 0], anim: { type: 'wobble' } }); f.box(-1, 12, -1, 0, 12, 0, 0x3a2a24); f.ell(0, 15, 0, 1.9, 2.8, 1.9, fl, 2); f.box(-1, 18, -1, 0, 19, 0, fl, 2); f.set(-1, 20, 0, 0xff7a2a, 2); f.ell(0, 14.4, 0, 1.1, 1.6, 1.1, fl2, 2.6);
      },
    },
    {
      id: 'weavelet', name: 'Weavelet', types: ['shade', 'bloom'], rarity: 1, base: { hp: 52, atk: 56, def: 54, spd: 60 }, catchRate: 0.58, ability: 'slick_skin', draculaOnly: true,
      moves: [['pounce', 1], ['rootbind', 1], ['gloom_pulse', 6], ['thorn_lash', 10], ['shadow_bite', 15], ['spore_cloud', 19], ['phantom_grip', 25]], temperament: 'shy', habitat: 'land', size: 0.9, speed: 2.1,
      spawn: [], vspawn: [[BI.AUTUMN, 16], [BI.CHERRY, 10], [BI.FOREST, 9]], time: 'any', group: [1, 2], cry: { base: 900, mod: 7, len: 0.16, shape: 'chirp' },
      desc: 'A fluffy spider that knits lace all night long. It made its own bonnet. If you are kind to it, you may wake up with a pair of very small socks.',
      build(m) {
        const p1 = 0x5b4a86, p2 = 0x7462a4, la = 0xfff4fa, bow = 0xff6a94, lg = 0x3f3462; const b = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } }); b.ell(0, 6.4, -3.4, 4.3, 4, 4.2, p1); b.paint((x, y, z) => { const a = Math.atan2(x + 0.5, y - 6), r = Math.hypot(x + 0.5, y - 6.4); return z < -5 && (Math.abs(r - 2.4) < 0.6 || Math.abs(((a * 3) / Math.PI) % 1) < 0.16) ? la : y > 8 && (x + z + 60) % 3 === 0 ? p2 : null; }); shag(b, 0, -3.4, 0.2, p2, 5);
        const h = m.part('head', { parent: 'body', pivot: [0, 6, 0.6], anim: { type: 'head' } }); h.ell(0, 6.6, 2.4, 3.3, 3, 2.7, p2); for (let x = -4; x <= 3; x++) for (let y = 4; y <= 11; y++) { const d = Math.hypot(x + 0.5, y - 7); if (d < 4.4 && d > 3 && y > 5) { h.set(x, y, 2, la); if ((x + y + 20) % 2) h.set(x, y, 3, la); } } h.box(-2, 10, 0, 1, 10, 3, la); h.box(-3, 10, 3, -2, 11, 3, bow); h.box(0, 10, 3, 1, 11, 3, bow); h.set(-1, 10, 4, 0xffd0dc).set(-1, 11, 3, bow);
        eyesFront(m, 'head', h, -2, [6, 7], 0x1a1024, 0xffffff); for (const s of [-1, 1]) { const z = frontZ(h, M(-3, s), 8); if (z !== null) h.set(M(-3, s), 8, z, 0x1a1024); const z2 = frontZ(h, M(-3, s), 5); if (z2 !== null) h.set(M(-3, s), 5, z2, 0xff9ab8); h.set(M(-1, s), 3, 4, la);
          for (let k = 0; k < 4; k++) { const z0 = 1.6 - k * 1.7, l = m.part(`leg${s < 0 ? 'L' : 'R'}${k}`, { parent: 'body', pivot: [s * 2.6, 5, z0], anim: { type: 'leg', phase: k * 1.6 + (s < 0 ? 0 : Math.PI), amp: 0.35 } }), zz = Math.round(z0 + (1.5 - k) * 0.9); l.set(M(-4, s), 6, Math.round(z0), lg).set(M(-5, s), 7, zz, lg).set(M(-6, s), 7, zz, lg).set(M(-7, s), 6, zz, lg); for (let y = 1; y <= 5; y++) l.set(M(-8, s), y, zz, y === 3 ? p2 : lg); mbox(l, s, -9, 0, zz, -8, 0, zz + 1, la); } }
      },
    },
    {
      id: 'cloudewe', name: 'Cloudewe', types: ['gale'], rarity: 1, base: { hp: 70, atk: 44, def: 58, spd: 48 }, catchRate: 0.6, ability: 'swift_wings', draculaOnly: true,
      moves: [['pounce', 1], ['wind_slice', 1], ['tailwind', 7], ['feather_dance', 12], ['gust_wing', 16], ['tempest_spin', 21], ['hurricane', 29]], temperament: 'calm', habitat: 'air', hover: 1.3, size: 1.05, speed: 1.1,
      spawn: [], vspawn: [[BI.TUNDRA, 28], [BI.MEADOW, 12], [BI.MOUNTAIN, 6]], time: 'day', group: [2, 4], cry: { base: 330, mod: 5, len: 0.45, shape: 'call' },
      desc: 'Its wool is so fluffy that the wind picks it up. Shepherds tie a long string to each one, and on very windy days they simply go indoors and wait.',
      build(m) {
        const c1 = 0xfdfdff, c2 = 0xe4eaf6, f = 0x4a4252, f2 = 0x5e5568, pk = 0xffa8b8; const b = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } }); for (const [x, y, z, r] of [[0, 7, 0, 4.4], [-3, 6.4, -2, 3], [3, 6.4, -2, 3], [-3, 6.6, 2, 3], [3, 6.6, 2, 3], [0, 9.6, -1, 3.4], [0, 6.6, -4.4, 3], [-2, 9, 2, 2.6], [2, 9, 2, 2.6]]) b.ell(x, y, z, r, r * 0.9, r, c1); b.paint((x, y, z) => (y < 5 ? c2 : hsh(x, y, z, 5) < 0.14 ? c2 : null));
        const h = m.part('head', { parent: 'body', pivot: [0, 8, 4], anim: { type: 'head' } }); h.ell(0, 8.4, 6.6, 2.4, 2.7, 2.3, f); h.box(-2, 6, 7, 1, 7, 9, f2); h.set(-1, 7, 9, pk).set(0, 7, 9, pk); h.ell(0, 11.2, 5.4, 2.5, 1.7, 2.2, c1); eyesFront(m, 'head', h, -2, [8, 9], 0xffffff, 0x1a1424); for (const s of [-1, 1]) { const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2.4, 9.4, 6], anim: { type: 'ear', amp: 0.5 } }); mbox(e, s, -5, 8, 6, -3, 9, 6, f); e.set(M(-5, s), 8, 6, pk); }
        for (const [n, x, z, p] of [['lFL', -3, 2, 0], ['lFR', 1, 2, 1.6], ['lBL', -3, -4, 2.4], ['lBR', 1, -4, 4]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 4, z + 0.5], anim: { type: 'dangle', phase: p } }); l.box(x, 0, z, x + 1, 4, z + 1, f); l.box(x, -1, z, x + 1, -1, z + 1, 0x2a2432); }
        const t = m.part('tail', { parent: 'body', pivot: [0, 7, -7], anim: { type: 'tail', amp: 0.6, speed: 7 } }); t.ell(0, 7, -8.4, 1.4, 1.4, 1.5, c1); const st = m.part('string', { parent: 'body', pivot: [0, 3, 0], anim: { type: 'dangle', phase: 1 } }); for (let k = 0; k < 9; k++) st.set(k % 4 === 2 ? 0 : -1, 2 - k, 0, 0xd8453a); st.box(-2, -8, -1, 1, -7, 1, 0xffc83a);
      },
    },
    {
      id: 'tufflynx', name: 'Tufflynx', types: ['gale', 'stone'], rarity: 2, base: { hp: 58, atk: 72, def: 50, spd: 80 }, catchRate: 0.44, ability: 'quick_paws', draculaOnly: true,
      moves: [['pounce', 1], ['wind_slice', 1], ['quick_dash', 7], ['shard_volley', 12], ['gust_wing', 17], ['fade_out', 20], ['jaw_crunch', 24], ['tempest_spin', 29]], temperament: 'shy', habitat: 'land', size: 1.05, speed: 2.7,
      spawn: [], vspawn: [[BI.CHERRY, 14], [BI.MOUNTAIN, 11], [BI.FOREST, 7]], time: 'any', group: [1, 1], cry: { base: 540, mod: 3, len: 0.35, shape: 'squeak' },
      desc: 'With the long black tufts on its ears it can hear a mouse yawn three hills away. It has seen you long before you see it, and it has already decided that it likes you.',
      build(m) {
        const f1 = 0xcf9a62, f2 = 0xb07e4a, sp = 0x6a4a30, wh = 0xfff6e6, bk = 0x241c1c; const b = m.part('body', { pivot: [0, 6, 0], anim: { type: 'breathe' } }); b.ell(0, 7, -0.5, 3, 3, 5, f1); b.paint((x, y, z) => (y < 5 ? wh : b.surface(x, y, z) && hsh(x, y, z, 11) < 0.24 ? sp : y > 8 ? f2 : null)); b.ell(0, 7, 3.4, 2.7, 2.8, 1.8, wh);
        const h = m.part('head', { parent: 'body', pivot: [0, 9, 4], anim: { type: 'head' } }); h.ell(0, 10.8, 5.2, 3.3, 2.9, 2.6, f1); h.box(-2, 8, 7, 1, 9, 8, wh); h.set(-1, 9, 8, 0xd8707a).set(0, 9, 8, 0xd8707a); h.paint((x, y, z) => (y >= 12 && (x === -1 || x === 0) ? f2 : y >= 11 && z > 5 && (x + 40) % 3 === 0 ? sp : null)); eyesFront(m, 'head', h, -2, [10, 11], 0x9ad84a, 0xffffff, 0.3, 0.2);
        for (const s of [-1, 1]) { mbox(h, s, -5, 7, 4, -4, 10, 5, wh); mbox(h, s, -5, 5, 4, -5, 6, 4, wh); h.set(M(-5, s), 8, 5, sp).set(M(-4, s), 6, 5, wh); const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2.4, 13, 5], anim: { type: 'ear', amp: 0.35 } }); mbox(e, s, -4, 13, 4, -2, 14, 5, f1); mbox(e, s, -4, 15, 4, -3, 15, 4, f2); e.set(M(-3, s), 13, 5, 0xe8b8a0).set(M(-3, s), 14, 5, 0xe8b8a0); e.set(M(-4, s), 16, 4, bk).set(M(-4, s), 17, 4, bk).set(M(-5, s), 18, 4, bk).set(M(-5, s), 19, 3, bk); }
        leg4(m, [['legFL', -3, 2, 0], ['legFR', 1, 2, Math.PI], ['legBL', -3, -4, Math.PI], ['legBR', 1, -4, 0]], 0.9, (l, x, z, n) => { l.box(x, 1, z, x + 1, 5, z + 1, f1); if (n.startsWith('legB')) l.box(x < 0 ? x - 1 : x, 3, z - 1, x < 0 ? x + 1 : x + 2, 7, z + 1, f2); l.box(x < 0 ? x - 1 : x, 0, z, x < 0 ? x + 1 : x + 2, 0, z + 2, wh); });
        const t = m.part('tail', { parent: 'body', pivot: [0, 8, -5], anim: { type: 'tail', amp: 0.7, speed: 5 } }); t.box(-1, 8, -7, 0, 9, -5, f1); t.box(-1, 8, -8, 0, 9, -8, bk);
      },
    },
    {
      id: 'barzelle', name: 'Barzelle', types: ['gale', 'lumen'], rarity: 2, base: { hp: 62, atk: 56, def: 54, spd: 70 }, catchRate: 0.5, ability: 'lucky_star', draculaOnly: true,
      moves: [['wind_slice', 1], ['prism_ray', 1], ['tailwind', 7], ['mend_glow', 12], ['gust_wing', 16], ['sparkle_burst', 20], ['feather_dance', 24], ['hurricane', 30]], temperament: 'calm', habitat: 'land', size: 1.1, speed: 1.6,
      spawn: [], vspawn: [[BI.RIVER, 20], [BI.MEADOW, 11], [BI.DESERT, 8], [BI.BEACH, 6]], time: 'day', group: [1, 2], cry: { base: 260, mod: 12, len: 0.5, shape: 'whirr' },
      desc: 'It clatters its beak to say hello and builds its nest on the tallest chimney. Nobody has ever found out what is in the little blue bundle. It is a secret.',
      build(m) {
        const w = 0xfdfcf8, w2 = 0xe6e8ee, bk = 0x24232e, rd = 0xe8502e, cl = 0x5aa8e8, cl2 = 0xfff2c0; const b = m.part('body', { pivot: [0, 11, 0], anim: { type: 'breathe' } }); b.ell(0, 12, -0.8, 3, 3, 4.6, w); b.paint((x, y) => (y < 10 ? w2 : null)); b.box(-1, 12, -7, 0, 13, -5, w); b.box(-2, 11, -8, 1, 12, -6, bk);
        const h = m.part('head', { parent: 'body', pivot: [0, 13, 2.6], anim: { type: 'head' } }); for (let k = 0; k < 8; k++) h.box(-1, 13 + k, 3 + Math.round(Math.sin(k * 0.7) * 1.2), 0, 13 + k, 4 + Math.round(Math.sin(k * 0.7) * 1.2), w); h.ell(0, 22, 4.4, 2.1, 2, 2.2, w); for (let k = 0; k < 7; k++) h.box(-1, 21 - (k > 4 ? 1 : 0), 6 + k, 0, 21 - (k > 4 ? 1 : 0), 6 + k, rd); h.box(-1, 20, 7, 0, 20, 10, 0xc83c20); eyesFront(m, 'head', h, -2, [22, 23], 0x1a1620, 0xffffff);
        const bu = m.part('bundle', { parent: 'head', pivot: [0, 20, 11], anim: { type: 'dangle', phase: 0 } }); bu.box(-1, 18, 11, 0, 19, 11, cl); bu.ell(0, 15.6, 11.4, 2.5, 2.3, 2.2, cl); bu.paint((x, y, z) => ((x + y * 2 + z + 60) % 5 === 0 ? cl2 : null)); bu.set(-2, 19, 11, cl).set(1, 19, 11, cl);
        for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 2.8, 13.4, 0], anim: { type: 'wing', side: s, amp: 0.1, speed: 2 } }); for (let z = -7; z <= 2; z++) for (let y = 10 + Math.max(0, z - 0); y <= 14; y++) { if (z < -4 && y > 12) continue; a.set(M(-4, s), y, z, z < -2 || y < 11 ? bk : w); } }
        for (const [n, x, ph] of [['legL', -2, 0], ['legR', 1, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 9.5, 0], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x, 1, 0, x, 9, 0, rd); l.set(x, 5, 1, rd); l.box(x - 1, 0, 1, x - 1, 0, 2, rd); l.box(x, 0, 0, x, 0, 3, rd); l.box(x + 1, 0, 1, x + 1, 0, 2, rd); }
      },
    },
    {
      id: 'solflora', name: 'Solflora', types: ['bloom', 'lumen'], rarity: 1, base: { hp: 62, atk: 60, def: 54, spd: 44 }, catchRate: 0.6, ability: 'glow_aura', draculaOnly: true,
      moves: [['thorn_lash', 1], ['prism_ray', 1], ['leafmend', 7], ['seed_bomb', 12], ['sparkle_burst', 17], ['pollen_storm', 21], ['petal_dance', 27], ['solar_lance', 32]], temperament: 'curious', habitat: 'land', size: 1.0, speed: 1.1,
      spawn: [], vspawn: [[BI.DESERT, 36], [BI.MEADOW, 9]], time: 'day', group: [2, 4], cry: { base: 700, mod: 2, len: 0.5, shape: 'song' },
      desc: 'It turns its face to the sun all day long. When a cloud comes, a whole field of them says “Ohhh…” at the same time, and when it goes, they cheer.',
      build(m) {
        const st = 0x5f9a3e, st2 = 0x47782e, pe = 0xffc82e, pe2 = 0xff9e1e, br = 0x6a4022, br2 = 0x8a5a30; const b = m.part('body', { pivot: [0, 0, 0], anim: { type: 'sway' } }); for (let y = 2; y <= 10; y++) b.box(-1, y, -1, 0, y, 0, y % 3 ? st : st2); b.ell(0, 3, 0, 2.2, 1.8, 2.2, st2);
        const h = m.part('head', { parent: 'body', pivot: [0, 11, 0], anim: { type: 'head' } }); for (let x = -8; x <= 7; x++) for (let y = 7; y <= 22; y++) { const dx = x + 0.5, dy = y - 14.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), p = 6.4 + Math.cos(a * 11) * 1.4; if (d < p && d > 3.7) { h.set(x, y, 0, d > 5.4 ? pe : pe2, 0.12); if (d < p - 1.6) h.set(x, y, 1, pe, 0.12); } if (d < 4.3) { h.set(x, y, 0, br); h.set(x, y, 1, (x + y + 40) % 2 ? br : br2); if (d < 3.7) h.set(x, y, 2, (x * 3 + y * 5 + 90) % 4 === 0 ? br2 : br); } if (d < 3) h.set(x, y, -1, st2); }
        eyes(m, 'head', h, [[-2, 14, 2], [-2, 15, 2]], 0xfff6d8, 0x20140c); h.set(-1, 12, 2, 0xffa07a).set(0, 12, 2, 0xffa07a); for (const s of [-1, 1]) h.set(M(-3, s), 13, 2, 0xff8a6a); for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 1, 7, 0], anim: { type: 'wing', side: s, amp: 0.35, speed: 2.4 } }); for (let i = 0; i < 6; i++) { const wd = [0, 1, 1, 2, 1, 0][i]; for (let z = -wd; z <= wd; z++) a.set(M(-2 - i, s), 7 + (i > 1 ? 1 : 0) - (i > 4 ? 1 : 0), z, z === 0 ? st2 : st); } }
        for (const [n, x, z, ph] of [['legL', -3, 0, 0], ['legR', 1, 0, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 2, 0], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x, 0, -1, x + 1, 2, 0, 0x7a5a3a); l.box(x < 0 ? x - 1 : x, 0, 1, x < 0 ? x + 1 : x + 2, 0, 2, 0x7a5a3a); void z; }
      },
    },
    {
      id: 'haystomp', name: 'Haystomp', types: ['bloom', 'ember'], rarity: 2, base: { hp: 84, atk: 66, def: 64, spd: 28 }, catchRate: 0.48, ability: 'last_stand', draculaOnly: true,
      moves: [['headbonk', 1], ['thorn_lash', 1], ['brace', 6], ['pollen_storm', 13], ['body_slam', 18], ['flame_wheel', 22], ['petal_dance', 28]], temperament: 'bold', habitat: 'land', size: 1.2, speed: 1.0,
      spawn: [], vspawn: [[BI.TUNDRA, 12], [BI.MEADOW, 11], [BI.DESERT, 9]], time: 'any', group: [1, 1], cry: { base: 170, mod: 2, len: 0.5, shape: 'moan' },
      desc: 'Somebody built a haystack, went home for lunch, and when he came back it was wearing his hat. It loves naps, and it is always a little bit ticklish.',
      build(m) {
        const h1 = 0xe2bf5a, h2 = 0xc79f3c, h3 = 0xf4da86, hat = 0xf0dca0, hat2 = 0xd8bd74, rib = 0xd8453a, ft = 0x7a5030; const b = m.part('body', { pivot: [0, 2, 0], anim: { type: 'breathe' } }); for (let y = 2; y <= 16; y++) { const r = 6.4 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 3) / 15, 1.7))) + (y < 4 ? 0.3 : 0); for (let x = -8; x <= 7; x++) for (let z = -8; z <= 7; z++) { const d = Math.hypot(x + 0.5, z + 0.5), n = hsh(x, y, z, 5); if (d < r + (n < 0.24 ? 0.8 : 0)) b.set(x, y, z, n < 0.3 ? h2 : n > 0.76 ? h3 : h1); } } b.paint((x, y, z) => (y === 8 || y === 9 ? (Math.floor((Math.atan2(z, x) + 3.2) * 5) % 2 ? 0xb58a30 : 0x9a7428) : null));
        for (let x = -3; x <= 2; x++) for (let y = 10; y <= 13; y++) { const z = frontZ(b, x, y); if (z !== null && Math.abs(x + 0.5) > 0.8) { b.set(x, y, z, 0x5a4018); } } eyes(m, 'body', b, [[-2, 11, frontZ(b, -2, 11) ?? 5], [-2, 12, frontZ(b, -2, 12) ?? 5]], 0xffffff, 0x1a1008, 0.3, 0);
        const ht = m.part('head', { parent: 'body', pivot: [0, 15.6, 0], anim: { type: 'head' } }); for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d < 6.4 && !(d > 5.6 && hsh(x, 1, z, 3) < 0.4)) ht.set(x, 15 + (d > 5 ? 1 : 0), z, hsh(x, 2, z, 4) < 0.3 ? hat2 : hat); for (let y = 16; y <= 19; y++) if (d < 3.7 - (y > 18 ? 0.9 : 0)) ht.set(x, y, z, y < 18 ? rib : hsh(x, y, z, 4) < 0.3 ? hat2 : hat); } ht.set(2, 18, 3, 0xff8ab0).set(2, 19, 3, 0xff8ab0).set(3, 18, 3, 0xff8ab0).set(2, 18, 4, 0xffe06a);
        for (const s of [-1, 1]) { const l = m.part(s < 0 ? 'legL' : 'legR', { parent: 'body', pivot: [s * 3, 2.6, 0], anim: { type: 'leg', phase: s < 0 ? 0 : Math.PI, amp: 0.5 } }); mbox(l, s, -5, 0, -2, -2, 3, 1, ft); mbox(l, s, -5, 0, 2, -2, 1, 3, 0x5e3c22); const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 5.6, 8, 1], anim: { type: 'leg', phase: s < 0 ? Math.PI : 0, amp: 0.4 } }); mbox(a, s, -8, 4, 0, -6, 8, 2, h1); for (const [y, z] of [[3, 0], [3, 2], [2, 1], [4, 3]]) a.set(M(-7, s), y, z, h3); }
      },
    },
    {
      id: 'maiastra', name: 'Maiastra', types: ['lumen', 'gale'], rarity: 5, base: { hp: 96, atk: 92, def: 78, spd: 96 }, catchRate: 0.07, ability: 'aurora_born', draculaOnly: true, legendary: true, dawnOnly: true,
      moves: [['solar_lance', 1], ['hurricane', 1], ['mend_glow', 1], ['sparkle_burst', 1]], temperament: 'bold', habitat: 'air', hover: 2.6, size: 1.7, speed: 1.4,
      spawn: [], vspawn: [], time: 'dusk', group: [1, 1], cry: { base: 880, mod: 3, len: 1.4, shape: 'song' },
      desc: 'The golden bird of the old fairy tales. It comes to Moon Lake at dawn, but only when the village bells ring, and whoever hears it sing forgets every sorrow.',
      build(m) {
        const g1 = 0xffc83a, g2 = 0xffe488, g3 = 0xe08a1e, wh = 0xfff8e2, bl = 0x4ac8ff; const b = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } }); b.ell(0, 6, 0, 3, 3.2, 4.4, g1, 0.35); b.paint((x, y, z) => (y < 5 ? [wh, 0.3] : z > 1 && y < 8 && (x + y + 40) % 2 ? [g2, 0.4] : null));
        const h = m.part('head', { parent: 'body', pivot: [0, 8, 3], anim: { type: 'head' } }); h.box(-1, 8, 3, 0, 10, 4, g1, 0.35); h.ell(0, 11.6, 4.4, 2.3, 2.2, 2.4, g1, 0.35); h.box(-1, 11, 7, 0, 11, 8, g3); h.set(-1, 10, 7, g3).set(0, 10, 7, g3); eyesFront(m, 'head', h, -2, [11, 12], 0x243a7a, 0xffffff); for (const [x, k] of [[-2, 1.2], [-1, 0], [0, 0], [1, 1.2]]) { for (let i = 0; i < 5; i++) h.set(x, 14 + i - Math.round(k), 3 - Math.round(i * 0.7 + k), i > 3 ? bl : g2, i > 3 ? 1.6 : 0.7); }
        for (const s of [-1, 1]) { const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 2.6, 8, 0], anim: { type: 'wing', side: s, amp: 0.55, speed: 5 } }); for (let i = 0; i < 13; i++) { const f = 3 - Math.floor(i * 0.2), bk = -3 - Math.round(Math.sin(Math.min(1, i / 9) * 2.4) * 3) + (i > 9 ? i - 9 : 0); for (let z = bk; z <= f; z++) w.set(M(-3 - i, s), 8, z, z === f ? g3 : z < bk + 2 ? (i % 2 ? wh : g2) : g1, z < bk + 2 ? 0.8 : 0.35); if (i > 10) w.set(M(-3 - i, s), 8, f + 1, bl, 1.2); } const l = m.part(s < 0 ? 'footL' : 'footR', { parent: 'body', pivot: [s * 1.4, 3, 0], anim: { type: 'dangle', phase: s } }); l.box(M(-2, s), 1, 0, M(-2, s), 3, 0, g3); l.box(M(-2, s), 0, 0, M(-2, s), 0, 2, g3); }
        for (const [n, x0, dx, len, ph] of [['tailC', 0, 0, 17, 3], ['tailL', -1, -0.32, 15, 2.6], ['tailR', 0, 0.32, 15, 2.6], ['tailLL', -2, -0.6, 11, 2.2], ['tailRR', 1, 0.6, 11, 2.2]]) { const t = m.part(n, { parent: 'body', pivot: [x0, 6, -4], anim: { type: 'tail', amp: 0.22, speed: ph } }); for (let k = 0; k < len; k++) { const x = Math.round(x0 - 0.5 + dx * k), y = 6 - Math.round(k * k * 0.018); t.set(x, y, -4 - k, k % 3 ? g1 : g2, 0.6); if (n === 'tailC') t.set(x - 1 + 1, y, -4 - k, g1, 0.6); } const ex = Math.round(x0 - 0.5 + dx * len), ey = 6 - Math.round(len * len * 0.018), ez = -4 - len; for (const [a, c, col, gl] of [[0, 0, bl, 2], [1, 0, g2, 1], [-1, 0, g2, 1], [0, 1, g2, 1], [0, -1, g2, 1], [1, -1, g1, 0.6], [-1, -1, g1, 0.6], [0, -2, g1, 0.6]]) t.set(ex + a, ey, ez + c, col, gl); }
      },
    },
  ].map((s) => ({ v19: true, ...s }));
  void topY; void spikes; void eyes;
}
export function dracEvolutions({ M, hsh, topY, recolor, spikes, shag }) {
  return [
    { from: 'lupling', id: 'lunupus', name: 'Lunupus', level: 24, grow: 1.5,
      moves: [['pounce', 1], ['gloom_pulse', 1], ['quick_dash', 6], ['shadow_bite', 11], ['roar', 15], ['ice_fang', 19], ['jaw_crunch', 24], ['fade_out', 27], ['nightmare_wave', 32], ['blizzard_burst', 36]],
      desc: 'The great wolf of the Carpathians. When it howls on the highest rock, the moon comes out from behind the clouds to listen.',
      deco(m) {
        recolor(m, (c) => (c === 0x48557e ? 0x2f3a66 : c === 0x343e62 ? 0x20284a : c === 0xc9d6f2 ? 0xdbe6ff : null)); const b = m.byName.body, h = m.byName.head; spikes(b, 0, 6.4, 1.4, (x, y, z) => y >= 6 && z > -1, 2, 0xb8c8f0, 0xf0f6ff, 0.35, 5); shag(h, 0, 5, 0.35, 0xb8c8f0, 8, (x, y, z) => z < 5 && y < 11);
        for (const s of [-1, 1]) for (const [y, z] of [[7, -2], [8, -2], [8, -3], [6, -2], [6, -3]]) if (b.has(M(-3, s), y, z)) b.set(M(-3, s), y, z, 0xfff2b8, 1.1); for (const [x, y, z] of [[-1, 13, 6], [0, 13, 6], [-2, 13, 6]]) h.set(x, y, z, 0xfff2b8, 1.3);
      } },
    { from: 'gargolet', id: 'gargolord', name: 'Gargolord', level: 26, grow: 1.55,
      moves: [['headbonk', 1], ['shard_volley', 1], ['brace', 5], ['rock_roll', 10], ['shadow_bite', 15], ['stone_wall', 19], ['boulder_drop', 24], ['phantom_grip', 28], ['quake', 33]],
      desc: 'The oldest gargoyle of the cathedral. It has guarded the same roof for six hundred years, and it knows every pigeon by name.',
      deco(m) {
        recolor(m, (c) => (c === 0x8d93a2 ? 0x6c7284 : c === 0x747a8a ? 0x555b6c : c === 0xa8aebc ? 0x8f96a8 : null)); const b = m.byName.body, h = m.byName.head; for (const v of [...b.vox.values()]) { const [x, y, z] = v; if (b.surface(x, y, z) && hsh(x, y, z, 21) < 0.09) b.set(x, y, z, 0x8affd0, 1.1); } for (let k = 0; k < 4; k++) h.box(-2 + (k >> 1), 7 - k, 5, 1 - (k >> 1), 7 - k, 5, 0x6f9a4a); for (const s of [-1, 1]) { h.set(M(-5, s), 18, 1, 0x8f96a8).set(M(-6, s), 19, 0, 0xc4cad8).set(M(-4, s), 17, 1, 0x555b6c); const w = m.byName[s < 0 ? 'wingL' : 'wingR']; for (let i = 6; i < 10; i++) for (let y = 7 + (i % 2); y <= 13 - (i - 6); y++) w.set(M(-4 - i, s), y, -4, y === 13 - (i - 6) || i % 2 === 0 ? 0x555b6c : 0x8f96a8); }
      } },
    { from: 'wispwick', id: 'candelume', name: 'Candelume', level: 25, grow: 1.35,
      moves: [['cinder_spit', 1], ['gloom_pulse', 1], ['heat_haze', 7], ['flame_wheel', 12], ['fade_out', 16], ['dazzle', 20], ['phantom_grip', 24], ['inferno_blast', 30], ['nightmare_wave', 35]],
      desc: 'Three flames, three wishes, says the old rhyme. It lights up the whole ballroom by itself, and it bows after every dance.',
      deco(m) {
        const b = m.byName.body, G = 0xe8b84a, G2 = 0xb8862a; for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d < 4.4 && d > 2.8) { b.set(x, 2, z, G, 0.15); b.set(x, 3, z, G2, 0.1); } } for (const s of [-1, 1]) { const n = s < 0 ? 'armL' : 'armR', a = m.byName[n]; a.vox.clear(); for (const [x, y] of [[-4, 6], [-5, 5], [-6, 5], [-7, 6], [-7, 7], [-7, 8]]) a.set(M(x, s), y, 0, G, 0.15).set(M(x, s), y, -1, G2, 0.1); a.box(Math.min(M(-9, s), M(-6, s)), 9, -2, Math.max(M(-9, s), M(-6, s)), 9, 1, G, 0.15); a.box(Math.min(M(-8, s), M(-7, s)), 10, -1, Math.max(M(-8, s), M(-7, s)), 13, 0, 0xfbf3df, 0.12); a.ell(s * 7, 15.4, 0, 1.2, 1.8, 1.2, 0xffb02e, 2.2); a.set(M(-8, s), 17, 0, 0xff7a2a, 2); }
      } },
    { from: 'usturel', id: 'usturion', name: 'Usturion', level: 24, grow: 1.4,
      moves: [['pounce', 1], ['thorn_lash', 1], ['brace', 5], ['rootbind', 10], ['prism_ray', 15], ['seed_bomb', 19], ['stone_wall', 23], ['body_slam', 26], ['solar_lance', 30], ['petal_dance', 35]],
      desc: 'Sir Usturion, Knight of the Round Kitchen Table. He has sworn to protect every pot, every pan and every sleeping child in Transylvania.',
      deco(m) {
        recolor(m, (c) => (c === 0xaab6cc ? 0xf0d070 : c === 0x7e8aa2 ? 0xc8962e : null)); const b = m.byName.body, p = m.byName.plume; for (let k = 0; k < 5; k++) p.box(-1, 17 + k, -2 - k, 0, 18 + k, -1 - k, k % 2 ? 0x7fb04a : 0x9ad060); const c = m.part('cape', { parent: 'body', pivot: [0, 9, -3.5], anim: { type: 'tailV', amp: 0.18, speed: 3 } }); for (let y = 1; y <= 9; y++) for (let x = -4; x <= 3; x++) c.set(x, y, -5 - Math.floor((9 - y) * 0.25), x === -4 || x === 3 || y === 1 ? 0xe8b84a : 0x9a2a4a); for (const s of [-1, 1]) for (let y = 4; y <= 6; y++) { const X = M(-5, s); if (!b.has(X, y, -1)) b.set(X, y, -1, 0xf0d070); } void topY;
      } },
  ];
}
// Voxlings of the first islands that live here too
export const VSPAWN_OLD = (BI) => ({ mossybara: [[BI.MEADOW, 6], [BI.RIVER, 6]], coilmoth: [[BI.FOREST, 5]], drizzlid: [[BI.RIVER, 6]], thornhog: [[BI.FOREST, 12], [BI.MEADOW, 6]], mudsnout: [[BI.RIVER, 10]], glimmerfly: [[BI.MEADOW, 10], [BI.DESERT, 6]], cinderbat: [[BI.AUTUMN, 6]], pufflet: [[BI.SNOWPEAK, 14], [BI.MOUNTAIN, 8]], frostpup: [[BI.SNOWPEAK, 12]], trundle: [[BI.MOUNTAIN, 9]], finnick: [[BI.OCEAN, 12]], puffbub: [[BI.OCEAN, 8]], jellybell: [[BI.OCEAN, 7]], leapfin: [[BI.OCEAN, 10]], turtide: [[BI.OCEAN, 8]], octopop: [[BI.OCEAN, 6]], crabbit: [[BI.BEACH, 14]], rayglide: [[BI.OCEAN, 6]] });
