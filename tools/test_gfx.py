# Graphics: every level draws without errors on an island by day, at night, under water and in the rain; levels can be switched back
# and forth; "Test my graphics" runs, picks a level and gives the game back.   usage: python3 test_gfx.py [theme]
from common import *
THEME = sys.argv[1] if len(sys.argv) > 1 else 'classic'
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 480, 270, touch=True, settings={'quality': 'low', 'viewDist': 112}, storage=save_at(THEME)); await cont(pg)
        lum = """async () => { const G = VOX; await new Promise((r) => { let n = 0; const f = () => (++n > 3 ? r() : requestAnimationFrame(f)); f(); }); const gl = G.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); const R = G.post.render, S = G.post; return await new Promise((ok) => { S.render = function (dt, o) { R.call(S, dt, o); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); S.render = R; let s = 0, d = 0; for (let i = 0; i < a.length; i += 4) { const v = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; s += v; if (v < 3) d++; } ok([Math.round(s / (w * h)), +(d / (w * h)).toFixed(3)]); }; }); }"""
        for q in ('low', 'medium', 'high', 'ray', 'low', 'ray', 'high'):
            await pg.evaluate("(q) => VOX.setSetting('quality', q)", q); r = {}
            for name, js in (('day', "VOX.sky.time = 0.42; VOX.weather.force('clear')"), ('night', "VOX.sky.time = 0.97"), ('storm', "VOX.sky.time = 0.5; VOX.weather.force('storm'); for (let i = 0; i < 90; i++) VOX.weather.update(0.2, VOX.camera)"), ('dive', "(() => { const w = VOX.world, P = VOX.player; for (let x = 20; x < 364; x += 3) for (let z = 20; z < 364; z += 3) if (w.groundAt(x, z) < 24 && w.get(x, 29, z) === 5) { P.pos.set(x + 0.5, 26, z + 0.5); P.vel.set(0, 0, 0); return; } })(); VOX.weather.force('clear'); VOX.sky.time = 0.42")):
                await pg.evaluate("() => { " + js + "; VOX.post.exposure = 0; }"); r[name] = await pg.evaluate(lum)
            ok(f'{q}: day {r["day"]} night {r["night"]} storm {r["storm"]} under water {r["dive"]}', 40 < r['day'][0] < 215 and 6 < r['night'][0] < r['day'][0] and r['storm'][0] > 15 and r['dive'][0] > 10, await pg.evaluate("() => VOX.settings.quality"))
            await pg.evaluate("() => { const s = VOX.world.spawn; VOX.player.pos.set(s.x, s.y, s.z); }")
        await pg.evaluate("() => { VOX.settings.autoQuality = true; const B = VOX.bench, S = B.start.bind(B); B.start = (o) => S(Object.assign(o, { secs: 2 })); VOX.testGraphics(() => { window._done = true; }); }"); await pg.wait_for_timeout(1500); ok('the test flies', await pg.evaluate("() => VOX.state === 'bench' && getComputedStyle(document.getElementById('hud')).display === 'none'")); await pg.screenshot(path=out('gfx_run'))
        await until(pg, "() => document.querySelector('#bench.done')", 200); await pg.screenshot(path=out('gfx_done')); print(await pg.evaluate("() => VOX.bench.text")); await pg.evaluate("() => document.querySelector('#bench [data-a=ok]').click()"); await pg.wait_for_timeout(500)
        ok('and gives the game back', await pg.evaluate("() => window._done && VOX.state === 'play' && VOX.settings.quality === VOX.bench.pick"))
        bad = ok.done(errs); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
