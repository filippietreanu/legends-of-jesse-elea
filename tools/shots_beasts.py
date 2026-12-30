# Portraits of the animals: python3 shots_beasts.py bear,cub,… (three-quarter view and side, each in its own pose)
import sys, base64; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
L = (sys.argv[1] if len(sys.argv) > 1 else 'bear,cub,wolf,stag,doe,lynx,stork,sheepdog,cart').split(',')
POSES = [('a', 0.5, {}), ('b', 1.6, {}), ('c', 0.7, {'sit': 1, 'up': 0, 'howl': 0}), ('d', 0.7, {'sit': 0, 'up': 1, 'howl': 1})]
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 640, 480, storage=save_at('classic'), settings={'quality': 'medium', 'viewDist': 64, 'monsters': False}); await cont(pg); await pg.evaluate("() => { const G = VOX, c = G.world.camp, P = G.player; G.weather.force('clear'); G.sky.time = 0.4; G.debug.freeze = true; for (let x = -18; x <= 18; x++) for (let z = -18; z <= 18; z++) G.world.setBlock(c.x + x | 0, 70, c.z + z | 0, 1); P.pos.set(c.x + 14, 71.05, c.z + 14); G.spawner.enabled = false; G.spawner.clearWild(); if (G.companion) G.removeCompanion(); G.companionOut = false; G.debug.step(0.6); }")
        for k in L:
            for n, ang, pose in POSES:
                if k == 'cart' and n in 'cd': continue
                r = await pg.evaluate("""([k, ang, pose, h0]) => { const G = VOX, T = G.THREE, c = G.world.camp, x = c.x + 0.5, z = c.z + 0.5; for (const a of G.animals.list) a.dispose(); G.animals.list = []; const A = new G.debug.Animal(G, k, new T.Vector3(x, 71.02, z), { yaw: 0 }); G.animals.list.push(A); A.t = 1; for (let i = 0; i < 90; i++) { Object.assign(A, { sit: 0, up: 0, howl: 0 }, pose); A.animate(0.03); A.t += 0.03; } A.root.rotation.set(0, 0, 0); A.pos.set(x, 71.02, z); G.debug.step(0.001); Object.assign(A, pose); A.root.rotation.set(0, 0, 0); A.root.updateMatrixWorld(true); const h = A.height, R = Math.max(h * 1.15, A.radius * 2.3) + 0.5, cam = new T.PerspectiveCamera(36, 640 / 480, 0.05, 300), d = R / (2 * Math.tan(0.314)) + 1; cam.position.set(x + Math.sin(ang) * d, 71 + h * 0.62 + 0.3, z + Math.cos(ang) * d); cam.lookAt(x, 71 + h * 0.5, z); cam.updateMatrixWorld(); return G.snapshot(cam, 640, 480); }""", [k, ang, pose, 0]); open(f'{OUT}/bs_{k}_{n}.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        for e in errs[:6]: print(e[:400])
        await b.close()
asyncio.run(main())
