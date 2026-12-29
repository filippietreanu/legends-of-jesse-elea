# People close up: you, a few islanders, Hera and the cats.   usage: python3 folk.py TAG [quality] [time]
from common import *
TAG = sys.argv[1]; Q = sys.argv[2] if len(sys.argv) > 2 else 'high'; TOD = float(sys.argv[3]) if len(sys.argv) > 3 else 0.4
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1200, 620, touch=True, settings={'quality': Q, 'viewDist': 120}, storage=save_at('classic')); await cont(pg); await pg.evaluate(HIDE); await pg.add_style_tag(content='#touch,#underwater,#pause,#lockhint{display:none!important}')
        spot = await pg.evaluate(OPEN, [10]); X, Y, Z = math.floor(spot[0]), spot[1], math.floor(spot[2])
        await pg.evaluate("""([x, y, z, tod]) => { const G = VOX, w = G.world; G.sky.paused = true; G.sky.time = tod; G.weather.force('clear'); for (const c of [...G.spawner.list]) G.spawner.remove(c); G.spawner.max = 0; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { for (let c = 1; c <= 14; c++) if (w.get(x + a, y - 1 + c, z + b)) w.setBlock(x + a, y - 1 + c, z + b, 0); w.setBlock(x + a, y - 1, z + b, 1); }
          const L = G.rangers.list.slice(0, 40).filter((r) => r.parts.torso && r.kind !== 'prop').filter((r, i, A) => A.findIndex((q) => q.kind === r.kind) === i || i < 3).slice(0, 5); L.forEach((r, i) => { r.home.set(x - 3 + i * 1.25, y, z - 1.4); r.pos.copy(r.home); r.homeYaw = r.yaw = 0.1; }); window._L = L; const P = G.player; P.pos.set(x + 0.2, y, z + 0.9); P.vel.set(0, 0, 0); P.yaw = Math.PI + 0.35; P.bodyYaw = 0.35; G.inv.items.pick_iron = 1; G.inv.items.sword_iron = 1; G.inv.slots[3] = 'sword_iron'; G.inv.sel = 3; G.pets.list.forEach((p, i) => { p.pos.set(x + 1.8 + i * 0.8, y, z + 0.8); p.yaw = 0.2; p.sitT = 0; }); }""", [X, Y, Z, TOD])
        await pg.evaluate("""([x, y, z]) => { const P = VOX.player; P.update = () => { P.vel.set(0, 0, 0); P.onGround = true; P.animateModel(0.03); }; P.updateCamera = (cam) => { cam.position.set(x - 0.2, y + 1.55, z + 4.3); cam.lookAt(x - 0.2, y + 0.95, z - 0.4); }; }""", [X, Y, Z])
        await pg.evaluate("(n) => new Promise((ok) => { let k = 0; const f = () => { VOX.post.exposure = 0; if (++k >= n) ok(); else requestAnimationFrame(f); }; f(); })", 8 if Q != 'ray' else 14); await pg.screenshot(path=out(f'folk_{TAG}')); print('errors', errs[:5]); await b.close()
asyncio.run(main())
