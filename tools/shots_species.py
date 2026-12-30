# Portraits of Voxlings: python3 shots_species.py id,id,… (front and side)
import sys, base64; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
L = (sys.argv[1] if len(sys.argv) > 1 else 'covrigel,usturel,usturion,lupling,lunupus,gargolet,gargolord,wispwick,candelume,weavelet,cloudewe,tufflynx,barzelle,solflora,haystomp,maiastra').split(',')
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 640, 480, storage=save_at('classic'), settings={'quality': 'medium', 'viewDist': 64, 'monsters': False}); await cont(pg); await pg.evaluate("() => { const G = VOX, c = G.world.camp, P = G.player; G.weather.force('clear'); G.sky.time = 0.4; G.debug.freeze = true; for (let x = -18; x <= 18; x++) for (let z = -18; z <= 18; z++) G.world.setBlock(c.x + x | 0, 70, c.z + z | 0, 1); P.pos.set(c.x + 14, 71.05, c.z + 14); G.spawner.enabled = false; G.spawner.clearWild(); if (G.companion) G.removeCompanion(); G.companionOut = false; G.debug.step(0.6); }")
        for k in L:
            for v in range(2):
                r = await pg.evaluate("""([k, v]) => { const G = VOX, T = G.THREE, c = G.world.camp, x = c.x + 0.5, z = c.z + 0.5; if (!window._cr || window._ck !== k) { if (window._cr) G.spawner.remove(window._cr); window._ck = k; const q = window._cr = new G.debug.Creature(G, k, { level: 12, pos: new T.Vector3(x, 71.02 + (G.debug.hoverOf ? 0 : 0), z) }); q.wild = false; q.busy = true; G.spawner.list.push(q); } const q = window._cr; for (let i = 0; i < 14; i++) { q.pos.set(x, 71.02 + (q.sp.hover ? Math.min(1.2, q.sp.hover) : 0), z); q.vy = 0; q.heading = q.targetHeading = 0; q.root.rotation.y = 0; q.t += 0.033; q.update(0.001); q.walkPhase = 0.6; } G.debug.step(0.034); q.pos.set(x, 71.02 + (q.sp.hover ? Math.min(1.2, q.sp.hover) : 0), z); q.heading = 0; q.root.rotation.y = 0; q.root.updateMatrixWorld(true); const s = q.sp.size, h = q.height, R = Math.max(h * 1.05, q.radius * 2.6) + 0.35, cam = new T.PerspectiveCamera(36, 640 / 480, 0.05, 300), a = v ? 1.75 : 0.42, d = R / (2 * Math.tan(0.314)) + 0.7; cam.position.set(x + Math.sin(a) * d, q.pos.y + h * 0.62 + 0.25, z + Math.cos(a) * d); cam.lookAt(x, q.pos.y + h * 0.5, z); cam.updateMatrixWorld(); return G.snapshot(cam, 640, 480); }""", [k, v]); open(f'{OUT}/sp_{k}_{v}.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        for e in errs[:6]: print(e[:400])
        await b.close()
asyncio.run(main())
