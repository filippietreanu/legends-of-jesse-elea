# Pictures and checks of the rides: get on, ride, look from every camera, get off, jump off.
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
WHAT = sys.argv[1].split(',') if len(sys.argv) > 1 else ['bear', 'zmeu', 'bat', 'train']
STEP = "([s]) => VOX.debug.step(s)"
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1280, 720, storage=save_at('dracula'), settings={'quality': os.environ.get('Q', 'high'), 'viewDist': 176}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.sky.time = %s; }" % os.environ.get('TIME', '0.42'))
        print(await pg.evaluate("() => [VOX.state, !!VOX.rides, !!VOX.portals]")); [print(e[:600]) for e in errs[:6]]
        await until(pg, "() => !!VOX.rides && VOX.state === 'play'", 60)
        print(await pg.evaluate("() => VOX.rides.list.map((r) => [r.key, r.T ? Math.round(r.T.len) : 0, r.group.children.length, r.track ? r.track.userData.legs : 0])"))
        for k in WHAT:
            r = await pg.evaluate("""([k]) => { const G = VOX, r = G.rides.list.find((q) => q.key === k); if (!r) return 'no ride'; if (k === 'train') { return 'train'; } const a = Array.isArray(r.at) ? r.at[0] : r.at; G.player.pos.set(a.x, a.y + 0.05, a.z); G.player.vel.set(0, 0, 0); VOX.debug.step(0.3); const pr = G.rides.promptFor(G.player.pos); G.rides.board(r); return pr; }""", [k]); print(k, r)
            for i, (cam, s) in enumerate({'c': [(0, 3.2), (0, 6), (1, 5), (2, 4), (3, 4), (0, 3), (0, 4)], 'f': [(1, 2.5), (0, 5), (1, 5), (2, 4), (3, 4), (0, 6)]}['c' if k in ('bear', 'zmeu', 'bat') else 'f']):
                await pg.evaluate("([c]) => { VOX.rides.cam = c; }", [cam]); await pg.evaluate(STEP, [s]); st = await pg.evaluate("() => { const r = VOX.rides.now; return r ? [VOX.rides.phase, +(r.s || 0).toFixed(1), +(r.speed || 0).toFixed(1), r.state, VOX.player.pos.toArray().map((v) => +v.toFixed(1))] : null; }"); print('  ', i, st); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/ride_{k}_{i}.png')
            await pg.evaluate("() => { if (VOX.rides.now) VOX.rides.off(); }"); await pg.evaluate(STEP, [0.5])
        for e in errs[:12]: print(e[:400])
        await b.close()
asyncio.run(main())
