# Pictures of the train (at a station, from a seat, from outside) and of the park at night
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1280, 720, storage=save_at('dracula'), settings={'quality': 'high', 'viewDist': 176}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.sky.time = 0.42; }")
        await pg.evaluate("""() => { const G = VOX, R = G.rides, T = R.train, st = T.stops[1].st; let t = 0; while (t < 130) { G.player.pos.set(st.x, st.y + 0.05, st.z); VOX.debug.step(0.25); t += 0.25; if (T.stopped === 1) break; } VOX.debug.step(1); G.player.camMode = 'third'; }""")
        await pg.wait_for_timeout(500); await pg.screenshot(path=f'{OUT}/train_0.png')
        c = await pg.evaluate("() => { const T = VOX.rides.train, c = T.cars[0].position, st = T.stops[1].st; return [c.x, c.y, c.z, st.x, st.y, st.z]; }"); print(c)
        await pg.evaluate(HIDE); await shot(pg, 'train_1', [c[0] + 13, c[1] + 5, c[2] - 12, c[0] - 4, c[1] + 1, c[2]], 600); await pg.evaluate(UNCAM); await pg.evaluate(SHOW)
        await pg.evaluate("() => { VOX.rides.board(VOX.rides.train); VOX.debug.step(9); }")
        for i, (cam, s) in enumerate([(0, 4), (0, 6), (1, 5), (3, 4)]):
            await pg.evaluate("([c, s]) => { VOX.rides.cam = c; VOX.debug.step(s); }", [cam, s]); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/train_{i + 2}.png'); print(await pg.evaluate("() => [VOX.rides.phase, VOX.rides.train.v]"))
        await pg.evaluate("() => { VOX.rides.off(); VOX.sky.time = 0.9; VOX.debug.step(1); }"); await pg.evaluate(HIDE)
        for n, cam in {'park_night': [226, 58, 262, 290, 44, 216], 'park_night2': [270, 42, 226, 282, 50, 204], 'castle_night': [172, 66, 122, 120, 66, 106]}.items(): await shot(pg, n, cam, 1800)
        for e in errs[:8]: print(e[:300])
        await b.close()
asyncio.run(main())
