# Does the game keep growing while you play? Memory really in use (after tidying up), shapes and pictures on the graphics card, over ten minutes of play.
#   python3 memory.py classic,norse,xmas dist_v123,dist_dev
import os, sys; os.environ.setdefault("GAME_DIST", (sys.argv[2] if len(sys.argv) > 2 else "dist").split(",")[-1])
from common import *
TH = (sys.argv[1] if len(sys.argv) > 1 else 'classic,norse,xmas').split(','); DS = (sys.argv[2] if len(sys.argv) > 2 else 'dist').split(',')
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        for th in TH:
            for d in DS:
                f = f'/tmp/mem_{d}.html'; shutil.copy(os.path.join(HERE, '..', 'source', d, 'index.html'), f); pg, errs = await page(b, 844, 390, touch=True, storage=save_at(th, fun={'news': 99}), settings={'quality': 'low', 'viewDist': 96, 'monsters': True}); await cont(pg, serve(f)); cdp = await pg.context.new_cdp_session(pg); row = []
                async def look(what):
                    await pg.evaluate("() => { const r = VOX.post.render; VOX.post.render(0.016); }"); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); h = await cdp.send('Runtime.getHeapUsage'); m = await pg.evaluate("() => [VOX.renderer.info.memory.geometries, VOX.renderer.info.memory.textures, VOX.scene.children.length]"); row.append(f"{what}: {h['usedSize'] / 1e6:.0f}+{(h.get('backingStorageSize') or 0) / 1e6:.0f} MB, {m[0]} shapes, {m[1]} pictures, {m[2]} things")
                await look('start')
                for mins in (2, 4, 4):
                    for _ in range(mins * 2): await pg.evaluate("() => { const G = VOX, P = G.player; if (G.state === 'play') { const a = Math.random() * 6.28; P.yaw = a; } G.input.keys && (G.input.keys.KeyW = true); G.health.hp = 20; G.debug.step(30); }")
                    await look(f'+{mins} min')
                print(f'{th:<8} {d:<10} ' + ' | '.join(row), flush=True)
                for e in errs[:3]: print(e[:400])
                await pg.context.close()
        await b.close()
asyncio.run(main())
