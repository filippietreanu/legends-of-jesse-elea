# Looks inside the ray tracer: average light in each of its pictures.   usage: GAME_DIST=dist_dev python3 rtdebug.py
from common import *
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 480, 270, touch=True, settings={'quality': 'ray', 'viewDist': 120}, storage=save_at('classic')); await cont(pg); await pg.evaluate("() => { VOX.sky.paused = true; VOX.sky.time = 0.42; }"); await pg.evaluate(CAM, [117, 43, 262, 99, 37, 246]); await pg.wait_for_timeout(6000)
        r = await pg.evaluate("""() => { const G = VOX, T = G.tracer, R = G.renderer, out = {}; const conv = (h) => { const s = (h & 0x8000) >> 15, e = (h & 0x7C00) >> 10, f = h & 0x03FF; if (e === 0) return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024); if (e === 31) return f ? NaN : Infinity; return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024); };
          const look = (name, rt, i) => { const w = rt.width, h = rt.height, a = new Uint16Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, a, undefined, i); const s = [0, 0, 0, 0]; let nan = 0, n = 0; const at = {}; for (let k = 0; k < w * h; k++) { const v = [0, 1, 2, 3].map((c) => conv(a[k * 4 + c])); if (v.some(Number.isNaN)) { nan++; continue; } n++; for (let c = 0; c < 4; c++) s[c] += v[c]; } for (const [u, v] of [[0.5, 0.2], [0.2, 0.2], [0.8, 0.3], [0.5, 0.5], [0.15, 0.6]]) { const k = (Math.floor(v * h) * w + Math.floor(u * w)) * 4; at[u + ',' + v] = [0, 1, 2, 3].map((c) => +conv(a[k + c]).toFixed(3)); } out[name] = { avg: s.map((v) => +(v / n).toFixed(3)), nan, at }; };
          look('G', T.g[(T.frame + 1) & 1], 0); look('rawA', T.raw, 0); look('rawB', T.raw, 1); look('histA', T.hist[(T.frame + 1) & 1], 0); look('histB', T.hist[(T.frame + 1) & 1], 1); look('tmpA', T.tmp[1], 0); look('mir', T.mir, 0); out.frame = T.frame; out.ms = T.ms; return out; }""")
        for k, v in r.items(): print(k, json.dumps(v))
        print(errs[:3]); await b.close()
asyncio.run(main())
