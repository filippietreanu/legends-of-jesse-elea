// A small QR code maker (text up to 106 letters, error correction M), so a friend can point a phone or tablet at the screen to join.
const SPEC = [null, [16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]]; // per version: data bytes per block, repair bytes per block, blocks
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function repair(data, n) {
  let gen = [1]; for (let i = 0; i < n; i++) { const g = new Array(gen.length + 1).fill(0); gen.forEach((c, k) => { g[k] ^= c; g[k + 1] ^= mul(c, EXP[i]); }); gen = g; }
  const r = [...data, ...new Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) gen.forEach((c, k) => { r[i + k] ^= mul(c, f); }); } return r.slice(data.length);
}
const MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
// returns a square grid of true (dark) and false
export function qrGrid(text) {
  const bytes = [...new TextEncoder().encode(text)]; let v = 1; while (v < 7 && SPEC[v][0] * SPEC[v][2] < bytes.length + 2) v++; if (v > 6) return null;
  const [nd, ne, nb] = SPEC[v], cap = nd * nb; const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8)); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 17 : 236);
  const blocks = [], fixes = []; for (let b = 0; b < nb; b++) { blocks.push(data.slice(b * nd, (b + 1) * nd)); fixes.push(repair(blocks[b], ne)); }
  const out = []; for (let i = 0; i < nd; i++) for (const b of blocks) out.push(b[i]); for (let i = 0; i < ne; i++) for (const f of fixes) out.push(f[i]);
  const N = 17 + v * 4, M = Array.from({ length: N }, () => new Array(N).fill(null));
  const finder = (r0, c0) => { for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) { const R = r0 + r, C = c0 + c; if (R < 0 || C < 0 || R >= N || C >= N) continue; const e = Math.max(Math.abs(r - 3), Math.abs(c - 3)); M[R][C] = e !== 2 && e !== 4; } };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0); if (v > 1) { const c = N - 7; for (let r = -2; r <= 2; r++) for (let k = -2; k <= 2; k++) M[c + r][c + k] = Math.max(Math.abs(r), Math.abs(k)) !== 1; }
  for (let i = 8; i < N - 8; i++) { if (M[6][i] === null) M[6][i] = i % 2 === 0; if (M[i][6] === null) M[i][6] = i % 2 === 0; } M[N - 8][8] = true;
  const isFmt = (r, c) => (r === 8 && (c <= 8 || c >= N - 8)) || (c === 8 && (r <= 8 || r >= N - 8)); for (let i = 0; i < N; i++) { if (isFmt(8, i) && M[8][i] === null) M[8][i] = false; if (isFmt(i, 8) && M[i][8] === null) M[i][8] = false; }
  const free = M.map((row) => row.map((x) => x === null)); let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const C of [c, c - 1]) if (free[r][C]) { M[r][C] = k < out.length * 8 ? ((out[k >> 3] >> (7 - (k & 7))) & 1) === 1 : false; k++; } } up = !up; }
  const score = (m) => { // the rules for the easiest pattern to read
    let s = 0, dark = 0; const line = (get) => { let run = 1, h = []; for (let i = 0; i < N; i++) { h.push(get(i) ? 1 : 0); if (i && get(i) === get(i - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } h = h.join(''); for (const p of ['10111010000', '00001011101']) { let at = h.indexOf(p); while (at >= 0) { s += 40; at = h.indexOf(p, at + 1); } } };
    for (let i = 0; i < N; i++) { line((j) => m[i][j]); line((j) => m[j][i]); } for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (m[r][c]) dark++; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3; } return s + Math.floor(Math.abs((dark * 100) / (N * N) - 50) / 5) * 10;
  };
  let best = null;
  MASKS.forEach((f, mi) => {
    const m = M.map((row, r) => row.map((x, c) => (free[r][c] && f(r, c) ? !x : x))); let d = mi << 10; for (let i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= 1335 << (i - 10); const fmt = ((mi << 10) | d) ^ 21522; const bit = (i) => ((fmt >> i) & 1) === 1;
    for (let i = 0; i < 15; i++) { const b = bit(i); if (i < 6) m[i][8] = b; else if (i < 8) m[i + 1][8] = b; else m[N - 15 + i][8] = b; if (i < 8) m[8][N - 1 - i] = b; else if (i < 9) m[8][7] = b; else m[8][14 - i] = b; } m[N - 8][8] = true;
    const s = score(m); if (!best || s < best.s) best = { s, m };
  });
  return best.m;
}
export function qrSVG(text) {
  const g = qrGrid(text); if (!g) return ''; const n = g.length + 8; let d = ''; g.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c]) { let e = c; while (row[e + 1]) e++; d += `M${c + 4} ${r + 4}h${e - c + 1}v1H${c + 4}z`; c = e; } });
  return `<svg viewBox="0 0 ${n} ${n}" class="qr" role="img" aria-label="Code to scan" shape-rendering="crispEdges"><rect width="${n}" height="${n}" rx="2" fill="#fff"/><path d="${d}" fill="#0b1222"/></svg>`;
}
