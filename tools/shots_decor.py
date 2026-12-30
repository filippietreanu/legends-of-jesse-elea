# Transylvania's finishing touches: python3 shots_decor.py [names]   falls, mill, signs, hall, church, night, misty, castle_night
import sys, base64; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
SPOTS = { # name: (time, camera, look at, field of view, where the player stands)
 'falls': (0.42, (262, 38, 140), (262, 45, 117), 62, None), 'falls2': (0.42, (250, 34, 128), (262, 42, 117), 62, None), 'mill': (0.4, (93, 38, 246), (103, 35, 257), 60, None), 'signs': (0.42, (272, 39.6, 222), (277, 39, 208), 66, None), 'signs2': (0.42, (304, 39.4, 246), (304, 40, 238), 66, None),
 'hall': (0.62, (108, 61.5, 113), (103, 57, 103), 78, None), 'hall2': (0.66, (99.5, 62, 97), (106, 57.6, 107), 78, None), 'church': (0.34, (119.5, 40.6, 229), (119.5, 38, 220), 78, None), 'church2': (0.64, (119.5, 40.6, 218), (119.5, 38, 227), 78, None),
 'village_night': (0.86, (150, 47, 219), (150, 38, 250), 66, None), 'castle_night': (0.86, (176, 66, 132), (124, 72, 107), 58, None), 'misty': (0.44, (66, 37, 222), (48, 38, 210), 66, None), 'misty_night': (0.88, (66, 37, 222), (48, 38, 210), 66, None), 'park_night': (0.86, (232, 52, 246), (282, 44, 222), 66, None),
}
L = (sys.argv[1].split(',') if len(sys.argv) > 1 else list(SPOTS))
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 960, 600, storage=save_at('dracula', time=0.42), settings={'quality': os.environ.get('Q', 'medium'), 'viewDist': int(os.environ.get('VD', '144')), 'monsters': False}); await cont(pg); await pg.evaluate(HIDE); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.spawner.enabled = false; VOX.spawner.clearWild(); VOX.sky.paused = true; }")
        for k in L:
            t, c, l, f, who = SPOTS[k]; await pg.evaluate("([t, c]) => { const G = VOX, P = G.player; G.sky.time = t; P.pos.set(c[0], c[1] - 1, c[2]); P.vel.set(0, 0, 0); P.model.visible = false; }", [t, c]); await pg.evaluate(CAM, [*c, *l]); await pg.evaluate("() => VOX.debug.step(0.6)"); await pg.wait_for_timeout(int(os.environ.get('WAIT', '4200'))); await pg.evaluate("() => { VOX.player.model.visible = false; VOX.debug.step(0.4); }")
            r = await pg.evaluate("([c, l, f]) => { const G = VOX, T = G.THREE, q = new T.PerspectiveCamera(f, 960 / 600, 0.1, 500); q.position.set(...c); q.lookAt(...l); q.updateMatrixWorld(); return [G.snapshot(q, 960, 600), G.glass.n | 0, G.glass.found.length, G.decor.boards]; }", [c, l, f]); open(f'{OUT}/dc_{k}.png', 'wb').write(base64.b64decode(r[0].split(',')[1])); print(k, r[1:], flush=True)
        for e in errs[:6]: print(e[:600])
        await b.close()
asyncio.run(main())
