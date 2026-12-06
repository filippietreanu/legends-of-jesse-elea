// The hole a Mega Nuke leaves behind. A crater is saved as a tiny record ({ x, y, z, R, seed, keep }) and carved the
// same way every time the island loads, so a giant crater costs a few bytes in the save instead of thousands of blocks.
// Some things never get blasted: gyms and the island's special places, the camp, the ground right under the people
// who live on the island, bunker steel, anything you built (your houses and base), and the rooms of the bunkers.
import { B, isLeaves, isLog, IS_SOLID } from './blocks.js';
import { hash2, mulberry32 } from './util.js';

const SCORCH = [B.ASH, B.ASH, B.BASALT, B.OBSIDIAN, B.ASH, B.MAGMA_ROCK];
// is this column left alone? (gyms, landmarks, the camp, people's spots, saved "keep" boxes)
function shielded(w, c, x, z) {
  const A = w.arenaAt(x, z, 1); if (A && !A.site) return true;
  if (Math.hypot(x - w.camp.x, z - w.camp.z) < 14) return true;
  for (const q of w.rangers || []) if (Math.abs(q.x - 0.5 - x) <= 1.5 && Math.abs(q.z - 0.5 - z) <= 1.5) return true;
  for (const q of w.friends || []) if (Math.abs(q.x - 0.5 - x) <= 1.5 && Math.abs(q.z - 0.5 - z) <= 1.5) return true;
  return false;
}
function kept(w, c, x, y, z) {
  for (const k of c.keep || []) if (x >= k[0] && x <= k[3] && y >= k[1] && y <= k[4] && z >= k[2] && z <= k[5]) return true;
  for (const A of w.sites || []) { const s = A.safe; if (s && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && y >= s.y0 - 1 && y <= s.y1 + 2) return true; }
  return false;
}
// visit every block the crater changes: fn(x, y, z, newBlock). `edited(i)` says whether a block is one of your own edits
// (those are left for your edits to decide), and `live` is true for the real blast (it can see what is there right now).
export function carveCrater(w, c, edited, fn) {
  const { W, D, H, SEA } = w.K; const R = c.R; const r = mulberry32(c.seed >>> 0); const s1 = Math.floor(r() * 9999);
  const depth = (d) => R * 0.62 * Math.max(0, 1 - (d / R) ** 2) ** 0.75;
  const burnR = R * 1.7;
  const x0 = Math.max(2, Math.floor(c.x - burnR - 2)), x1 = Math.min(W - 3, Math.ceil(c.x + burnR + 2)), z0 = Math.max(2, Math.floor(c.z - burnR - 2)), z1 = Math.min(D - 3, Math.ceil(c.z + burnR + 2));
  const set = (x, y, z, b) => {
    if (y < 1 || y >= H) return; const i = (x * D + z) * H + y; const cur = w.data[i]; if (cur === b || cur === B.BUNKER_STEEL || cur === B.BEDROCK) return;
    if (edited && edited(i)) return; if (kept(w, c, x, y, z)) return; fn(x, y, z, b, i);
  };
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const d = Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z); if (d > burnR) continue; if (shielded(w, c, x, z)) continue;
    const wob = 0.9 + 0.16 * hash2(x >> 2, z >> 2, s1) + 0.06 * hash2(x, z, s1 + 1); const Rn = R * wob;
    const g = w.ground[x * D + z];
    if (d <= Rn) {
      // the bowl: everything above the crater floor is gone; below sea level it fills with water
      const floor = Math.max(2, Math.round(c.y - depth(d * (R / Rn)) - 1));
      for (let y = H - 2; y > floor; y--) { const cur = w.data[(x * D + z) * H + y]; if (cur === B.AIR && y > Math.max(g, SEA) + 2) continue; set(x, y, z, y <= SEA && floor < SEA ? B.WATER : B.AIR); }
      if (floor >= SEA) set(x, floor, z, SCORCH[Math.floor(hash2(x, z, s1 + 2) * SCORCH.length)]);
    } else if (d <= Rn + 2.5) {
      // a raised, scorched rim
      const top = Math.round(c.y - 1 + (Rn + 2.5 - d) * 0.8); for (let y = g + 1; y <= Math.min(top, H - 3); y++) set(x, y, z, hash2(x, y + z, s1 + 3) < 0.5 ? B.ASH : B.GRAVEL);
      for (let y = Math.max(g, top) + 1; y <= Math.min(H - 2, g + 22); y++) set(x, y, z, B.AIR);
    } else {
      // the blast wave: trees and plants blown away, grass scorched to ash
      for (let y = g + 1; y <= Math.min(H - 2, g + 22); y++) { const cur = w.data[(x * D + z) * H + y]; if (cur !== B.AIR && cur !== B.WATER && (isLeaves(cur) || isLog(cur) || !IS_SOLID[cur])) set(x, y, z, B.AIR); }
      const top = w.data[(x * D + z) * H + g]; if (top === B.GRASS || top === B.SNOW_GRASS || top === B.SNOW || top === B.SAND) if (hash2(x, z, s1 + 4) < 1.15 - d / burnR) set(x, g, z, top === B.SAND ? B.GRAVEL : B.ASH);
    }
  }
}
// carve a saved crater straight into the island's blocks (while the island loads)
// (`edited` is the set of block indexes your own saved edits will set, so they are left alone)
export function replayCrater(w, c, edited) {
  const { D } = w.K; const cols = new Set();
  carveCrater(w, c, (i) => edited.has(i), (x, y, z, b, i) => { w.data[i] = b; cols.add(x * D + z); });
  for (const col of cols) w.recomputeColumn(Math.floor(col / D), col % D);
}
