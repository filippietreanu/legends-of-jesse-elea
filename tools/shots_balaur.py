# The Night Balaur at every size, on the ground, flying, asleep, its egg, and its tricks
import sys, base64; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 800, 560, storage=save_at('classic', pets={'dragon': {'name': 'Noctis', 'color': os.environ.get('COL', 'balaur'), 'xp': 900, 'stage': 2, 'bond': 400, 'pers': 'brave', 'mode': 'follow'}}), settings={'quality': 'medium', 'viewDist': 96, 'monsters': True}); await cont(pg)
        await pg.evaluate("() => { const G = VOX, c = G.world.camp, P = G.player; G.weather.force('clear'); G.sky.time = 0.42; G.debug.freeze = true; for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) G.world.setBlock(c.x + x | 0, 70, c.z + z | 0, 1); P.pos.set(c.x + 10, 71.05, c.z + 6); G.spawner.enabled = false; G.spawner.clearWild(); if (G.companion) G.removeCompanion(); G.companionOut = false; G.debug.step(0.6); }")
        SH = """([a, h, R, js, w]) => { const G = VOX, T = G.THREE, c = G.world.camp, d = G.pets.dragon, x = c.x + 0.5, z = c.z + 0.5; const U = d.update; if (js) (new Function('G', 'd', 'x', 'z', js))(G, d, x, z); const cam = new T.PerspectiveCamera(40, 800 / 560, 0.05, 400); cam.position.set(d.pos.x + Math.sin(a) * R, d.pos.y + h, d.pos.z + Math.cos(a) * R); cam.lookAt(d.pos.x, d.pos.y + (w ?? d.height * 0.45), d.pos.z); cam.updateMatrixWorld(); return G.snapshot(cam, 800, 560); }"""
        put = "d.pos.set(x, 71.02, z); d.yaw = d.h = 0; d.root.rotation.set(0, 0, 0); d.air = false; d.onGround = true; d.speed = 0; d.sitT = 0; d.napT = 0; for (let i = 0; i < 30; i++) { d.t += 0.033; d.animate(0.033); } d.root.updateMatrixWorld(true);"
        fly = "d.pos.set(x, 76, z); d.yaw = d.h = 0; d.air = true; d.onGround = false; d.speed = 9; d.vy = 0; d.flapT = 1.2; for (let i = 0; i < 24; i++) { d.t += 0.033; d.animate(0.033); } d.root.rotation.set(0.05, 0, 0); d.root.updateMatrixWorld(true);"
        nap = "d.pos.set(x, 71.02, z); d.yaw = 0; d.air = false; d.onGround = true; d.speed = 0; d.sitT = 9; for (let i = 0; i < 90; i++) { d.t += 0.033; d.napT = 4; d.animate(0.033); } d.root.rotation.set(0, 0, 0); d.root.updateMatrixWorld(true);"
        for st in range(3):
            js0 = f"d.stage = {st}; d.buildModel(); d.root.visible = true;"; R = [3.2, 5.6, 9.5][st]
            for n, a, h, js in [('front', 0.5, [1.2, 2.2, 3.6][st], put), ('side', 1.6, [1.2, 2.2, 3.4][st], put), ('nap', 0.45, [1.6, 2.6, 4][st], nap)]:
                r = await pg.evaluate(SH, [a, h, R * (1.25 if n == 'nap' else 1), js0 + js, None if n != 'nap' else [0.9, 1.6, 2.6][st]]); open(f'{OUT}/bal_{st}_{n}.png', 'wb').write(base64.b64decode(r.split(',')[1]))
            r = await pg.evaluate(SH, [0.55, [2, 4, 5][st], R * 1.35, js0 + fly, None]); open(f'{OUT}/bal_{st}_fly.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        await pg.evaluate("() => { const G = VOX, c = G.world.camp; G.pets.dragon.root.visible = false; const D = G.dragons; D.egg = D.makeEgg(c.x + 0.5, 72.6, c.z + 0.5, 0, 'balaur'); D.egg.root.rotation.x = Math.PI; D.egg.root.scale.setScalar(1.35); D.egg.root.position.y = 73.4; }")
        r = await pg.evaluate("() => { const G = VOX, T = G.THREE, c = G.world.camp, cam = new T.PerspectiveCamera(40, 800 / 560, 0.05, 300); cam.position.set(c.x + 1.6, 73.1, c.z + 3.2); cam.lookAt(c.x + 0.5, 72.8, c.z + 0.5); cam.updateMatrixWorld(); return G.snapshot(cam, 800, 560); }"); open(f'{OUT}/bal_egg.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        for e in errs[:6]: print(e[:500])
        await b.close()
asyncio.run(main())
