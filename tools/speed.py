# How heavy is a version? The same saved game in the same places: time to work out one tick, things to draw, triangles, memory.
#   python3 speed.py classic,norse,xmas dist_v123,dist_dev      (folders under source/; the first one is what the others are compared with)
# The times only mean something next to each other and on a quiet machine; draw calls and triangles are exact.
import os, sys; os.environ.setdefault("GAME_DIST", (sys.argv[2] if len(sys.argv) > 2 else "dist").split(",")[-1])
from common import *
TH = (sys.argv[1] if len(sys.argv) > 1 else 'classic,norse,xmas').split(','); DS = (sys.argv[2] if len(sys.argv) > 2 else 'dist').split(',')
SPOTS = """() => { const G = VOX, P = G.player, out = { camp: [P.pos.x, P.pos.y, P.pos.z] }; for (const q of G.spots || []) { const x = q.x, z = q.z, y = Math.max(G.world.groundAt(Math.floor(x), Math.floor(z)), 31) + 1.2; out[(q.name || 'place').slice(0, 20)] = [x, y, z]; } return out; }"""
MEAS = """([p]) => { const G = VOX, P = G.player; P.pos.set(...p); P.vel.set(0, 0, 0); P.camInit = false; G.debug.step(6); const ms = []; for (let k = 0; k < 4; k++) { const t = performance.now(), n = G.debug.step(3); ms.push((performance.now() - t) / n); }
  const calls = [], tris = []; const r = G.post.render; for (let k = 0; k < 8; k++) { P.yaw = k * Math.PI / 4; P.pitch = -0.08; P.camInit = false; G.debug.step(0.2); P.pos.set(...p); P.vel.set(0, 0, 0); G.renderer.info.reset(); const cam = G.camera; G.post.render(0.016); const i = G.renderer.info.render; calls.push(i.calls); tris.push(Math.round(i.triangles / 1000)); }
  return { ms: Math.min(...ms), calls: [Math.round(calls.reduce((a, b) => a + b) / 8), Math.max(...calls)], tris: [Math.round(tris.reduce((a, b) => a + b) / 8), Math.max(...tris)], geo: G.renderer.info.memory.geometries, tex: G.renderer.info.memory.textures, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 }; }"""
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        for th in TH:
            res = {}
            for d in DS:
                f = f'/tmp/speed_{d}.html'; shutil.copy(os.path.join(HERE, '..', 'source', d, 'index.html'), f); pg, errs = await page(b, 844, 390, touch=True, storage=save_at(th), settings={'quality': os.environ.get('Q', 'low'), 'viewDist': 96, 'monsters': True}); await cont(pg, serve(f)); sp = await pg.evaluate(SPOTS); res[d] = {}
                for k, q in sp.items(): res[d][k] = await pg.evaluate(MEAS, [q])
                for e in errs[:3]: print(e[:400])
                await pg.context.close()
            print(f'== {th}')
            for k in dict.fromkeys(k for d in DS for k in res[d]):
                for d in DS:
                    v = res[d].get(k)
                    if v: print(f"  {k:<20} {d:<12} {v['ms']:6.2f} ms a tick   draws {v['calls'][0]:4d} (most {v['calls'][1]:4d})   {v['tris'][0]:4d}k triangles (most {v['tris'][1]:4d}k)   {v['geo']} shapes {v['tex']} pictures {v['heap']} MB", flush=True)
        await b.close()
asyncio.run(main())
