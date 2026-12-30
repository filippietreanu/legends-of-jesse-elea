# The same places every time, for looking at with fresh eyes: python3 review.py [island] [names]   Q=high|medium  OUTN=prefix
import sys, base64; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
V = { 'dracula': { # name: (time, camera, look at, field of view)
 'arrive': (0.40, (184.5, 43.6, 194.5), (172, 47, 150), 70), 'square': (0.36, (150, 41.2, 258), (149, 40, 240), 70), 'street': (0.40, (172, 40, 240.4), (140, 39.5, 240.4), 66), 'church': (0.33, (131, 42, 243), (119, 48, 226), 70), 'fields': (0.38, (205, 42, 262), (232, 38, 250), 70),
 'castle_road': (0.40, (166, 60, 113), (124, 66, 107), 66), 'castle_dusk': (0.768, (170, 58, 140), (124, 68, 107), 60), 'castle_night': (0.86, (176, 66, 132), (124, 72, 107), 58), 'hall': (0.62, (108, 61.5, 113), (103, 57, 103), 78), 'crypt': (0.9, (126, 45.4, 101), (126, 43.6, 114), 78),
 'room': (0.40, (130.6, 39.9, 226.8), (134, 39.4, 234), 80), 'room2': (0.62, (135.2, 40, 232.4), (128, 38.6, 228), 80), 'bakery': (0.36, (163.4, 39.9, 226.4), (168, 39.2, 232), 80), 'den': (0.42, (322, 51, 163), (317, 48, 154), 66), 'sea': (0.735, (330, 40, 330), (372, 33, 352), 66), 'woods': (0.38, (208, 40, 176), (224, 41, 160), 70), 'misty': (0.44, (66, 37, 222), (48, 38, 210), 66), 'misty_night': (0.88, (58, 40, 226), (44, 38, 200), 66), 'village_night': (0.86, (150, 44, 262), (150, 40, 240), 70), 'room_night': (0.9, (130.6, 39.9, 226.8), (134, 39.4, 234), 80), 'misty2': (0.40, (58, 40, 226), (44, 38, 200), 66), 'sunset': (0.742, (14, 34, 236), (-20, 35, 226), 66),
 'park': (0.40, (226, 56, 262), (276, 44, 222), 66), 'park_night': (0.86, (232, 52, 246), (282, 44, 222), 66), 'lake': (0.29, (268, 38, 128), (262, 46, 117), 66), 'viaduct': (0.42, (206, 40, 150), (188, 44, 138), 70), 'peaks': (0.40, (206, 74, 118), (176, 70, 40), 66) } }
TH = sys.argv[1] if len(sys.argv) > 1 else 'dracula'; S = V[TH]; L = sys.argv[2].split(',') if len(sys.argv) > 2 else list(S); PRE = os.environ.get('OUTN', 'rv')
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 960, 600, storage=save_at(TH, time=0.42, drac={'w': {'bridge': 1, 'hall': 1, 'key': 1, 'moon': 1, 'gate': 1, 'vk': 2, 'clock': 7, 'm': [2, 3, 1]}, 'me': {'q': {'gift': 1, 'hi': 1}}}), settings={'quality': os.environ.get('Q', 'high'), 'viewDist': int(os.environ.get('VD', '176')), 'monsters': False}); await cont(pg); await pg.evaluate(HIDE); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.sky.paused = true; }")
        for k in L:
            t, c, l, f = S[k]; await pg.evaluate("([t, c]) => { const G = VOX, P = G.player; G.sky.time = t; P.pos.set(c[0], c[1] - 1, c[2]); P.vel.set(0, 0, 0); P.model.visible = false; }", [t, c]); await pg.evaluate(CAM, [*c, *l]); await pg.evaluate("([s]) => VOX.debug.step(s)", [6 if k.startswith('misty') else 0.8]); await pg.wait_for_timeout(int(os.environ.get('WAIT', '9000')))
            await pg.evaluate("([c]) => { const G = VOX, P = G.player; P.pos.set(c[0], c[1] - 1, c[2]); P.vel.set(0, 0, 0); P.model.visible = false; if (G.pets) for (const q of G.pets.list) q.root.visible = false; }", [c])
            r = await pg.evaluate("([c, l, f]) => { const G = VOX, T = G.THREE, q = new T.PerspectiveCamera(f, 960 / 600, 0.1, 500); q.position.set(...c); q.lookAt(...l); q.updateMatrixWorld(); return G.snapshot(q, 960, 600); }", [c, l, f]); open(f'{OUT}/{PRE}_{k}.png', 'wb').write(base64.b64decode(r.split(',')[1])); print(k, flush=True)
        for e in errs[:6]: print(e[:600])
        await b.close()
asyncio.run(main())
