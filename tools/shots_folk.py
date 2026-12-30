# The people of Transylvania: a picture of each of them where they stand, and their windows. python3 shots_folk.py [people|panels|phone|all]
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
WHAT = sys.argv[1] if len(sys.argv) > 1 else 'all'
WHO = (sys.argv[2].split(',') if len(sys.argv) > 2 else ['ileana', 'radu', 'viorica', 'costel', 'toma', 'ilie', 'vasile', 'ana', 'luca', 'gheorghe', 'mariuca', 'elena', 'ion', 'grigore', 'stela', 'matei', 'ioana', 'stefan', 'petre', 'smaranda', 'andrei'])
GO = """([k]) => { const G = VOX, n = G.folk.who(k); if (!n) return false; const P = G.player, a = n.homeYaw; P.pos.set(n.pos.x + Math.sin(a) * 3.2, n.pos.y + 0.6, n.pos.z + Math.cos(a) * 3.2); P.vel.set(0, 0, 0); P.yaw = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z) + Math.PI; P.pitch = -0.1; P.camInit = false; return true; }"""
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        if WHAT in ('people', 'all'):
            pg, errs = await page(b, 900, 640, storage=save_at('dracula', time=0.42), settings={'quality': 'medium', 'viewDist': 112, 'monsters': False}); await cont(pg); await pg.evaluate(HIDE); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.spawner.enabled = false; }")
            for k in WHO:
                if not await pg.evaluate(GO, [k]): print('nobody called', k); continue
                await pg.evaluate("() => VOX.debug.step(1.2)"); await pg.wait_for_timeout(900)
                r = await pg.evaluate("""([k]) => { const G = VOX, T = G.THREE, n = G.folk.who(k), a = n.yaw + 0.35, c = new T.PerspectiveCamera(42, 900 / 640, 0.1, 400), s = n.scale; c.position.set(n.pos.x + Math.sin(a) * 3.5, n.pos.y + 1.7 * s, n.pos.z + Math.cos(a) * 3.5); c.lookAt(n.pos.x, n.pos.y + 1.15 * s, n.pos.z); c.updateMatrixWorld(); return G.snapshot(c, 900, 640); }""", [k])
                import base64; open(f'{OUT}/fk_{k}.png', 'wb').write(base64.b64decode(r.split(',')[1]))
            for e in errs[:8]: print(e[:300])
            await pg.context.close()
        for nm, w, h, touch in [('desk', 1280, 720, False), ('phone', 844, 390, True), ('tall', 390, 844, True)]:
            if WHAT not in ('panels', 'all') and WHAT != nm: continue
            pg, errs = await page(b, w, h, touch=touch, storage=save_at('dracula', time=0.42, coins=60), settings={'quality': 'low', 'viewDist': 96, 'monsters': False}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.spawner.enabled = false; }")
            for k in ['ileana', 'radu', 'costel', 'elena', 'grigore', 'stela', 'andrei', 'mariuca']:
                await pg.evaluate(GO, [k]); await pg.evaluate("() => VOX.debug.step(0.8)"); await pg.wait_for_timeout(700); await pg.evaluate("([k]) => VOX.folk.talk(VOX.folk.who(k))", [k]); await pg.wait_for_timeout(700); await pg.screenshot(path=out(f'fp_{nm}_{k}')); await pg.evaluate("() => document.querySelector('#pause [data-x]').click()"); await pg.wait_for_timeout(200)
            for e in errs[:8]: print(nm, e[:300])
            await pg.context.close()
        await b.close()
asyncio.run(main())
