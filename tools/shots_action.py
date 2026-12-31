# Pictures for the island cards with something going on: python3 shots_action.py [lava,egypt,dino]   → out/act_<island>_<k>.png
# (choose one, then: python3 shots_action.py save lava:3,egypt:1)
import base64
from common import *
A = sys.argv[1] if len(sys.argv) > 1 else 'lava,egypt,dino'
if A == 'save':
    from PIL import Image
    for q in sys.argv[2].split(','):
        t, k = q.split(':'); f = os.path.join(HERE, '..', 'source', 'web', 'static', f'isle-{t}.jpg'); Image.open(f'{OUT}/act_{t}_{k}.png').convert('RGB').resize((720, 405), Image.LANCZOS).save(f, quality=84, optimize=True, progressive=True); print(t, os.path.getsize(f))
    sys.exit()
BOT = ''.join(l for l in open(os.path.join(HERE, 'racebot.js')) if not l.startswith('//'))
STILL = "() => { const G = VOX; G.input.onLockChange = null; G.fun.news = 99; G.weather.force('clear'); G.spawner.enabled = false; G.spawner.clearWild(); G.settings.monsters = false; if (G.state === 'menu') G.closeMenus(); }"
# seen from beside the thing you drive: forward, up, to the side, what it looks at (forward, up), field of view
SNAP = """([f, u, s, lf, lu, fov]) => { const G = VOX, T = G.THREE, v = G.riding || G.player, h = G.riding ? v.h : G.player.yaw + Math.PI, p = v.pos, fx = Math.sin(h), fz = Math.cos(h), q = new T.PerspectiveCamera(fov, 16 / 9, 0.1, 600); q.position.set(p.x + fx * f + fz * s, p.y + u, p.z + fz * f - fx * s); q.lookAt(p.x + fx * lf, p.y + lu, p.z + fz * lf); q.updateMatrixWorld(); return G.snapshot(q, 1280, 720); }"""
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        for th in A.split(','):
            pg, errs = await page(b, 960, 540, storage=save_at(th, time=0.4 if th != 'lava' else 0.38, fun={'news': 99}), settings={'quality': 'high', 'viewDist': 208, 'monsters': False, 'shake': False}); await cont(pg); ev = pg.evaluate; await ev(STILL); k = 0
            async def snap(*c):
                nonlocal k; r = await ev(SNAP, list(c)); open(f'{OUT}/act_{th}_{k}.png', 'wb').write(base64.b64decode(r.split(',')[1])); print(th, k, c, flush=True); k += 1
            if th in ('lava', 'egypt'):
                await ev("() => { const G = VOX, P = G.player, C = G.race, a = C.at; P.pos.set(a.x + Math.sin(C.h) * 3.6, a.y + 0.05, a.z + Math.cos(C.h) * 3.6); P.pos.y = G.world.floorBelow(P.pos.x, a.y + 2, P.pos.z, 9) + 0.02; P.vel.set(0, 0, 0); G.debug.step(0.3); G.input.pressed.add('KeyE'); G.debug.step(0.05); }"); await pg.wait_for_timeout(600); await ev("() => document.querySelector('#pause .ptile').click()"); await until(pg, "() => VOX.race.racing && VOX.race.R.state && !VOX.race.fading", 30); await pg.wait_for_timeout(9000)
                await snap(15, 2.4, 5, -6, 1.2, 52); await snap(22, 7, -11, -4, 0, 50)
                for secs in ((3.2, 3, 5, 8, 9) if th == 'lava' else (2.6, 2.4, 4, 6, 7)):
                    await ev(BOT, [None, secs, {'k': 0.8, 'fresh': 1}]); await pg.wait_for_timeout(1500); await snap(9, 2.6, 4.5, -5, 1, 58); await snap(-9, 4.2, -4, 12, 0.5, 62)
            else:
                await ev("() => { const G = VOX, P = G.player, C = G.tanks, a = C.stand.at, h = C.stand.h; P.pos.set(a.x + Math.sin(h) * 3.6, a.y + 0.05, a.z + Math.cos(h) * 3.6); P.pos.y = G.world.floorBelow(P.pos.x, a.y + 2, P.pos.z, 9) + 0.02; P.vel.set(0, 0, 0); G.debug.step(0.3); G.input.pressed.add('KeyE'); G.debug.step(0.05); }"); await pg.wait_for_timeout(600); await ev("() => document.querySelector('#pause .ptile').click()"); await until(pg, "() => VOX.tanks.busy && VOX.riding && !VOX.tanks.fading", 40); await pg.wait_for_timeout(9000)
                await snap(17, 3, 7, -3, 1.4, 52); await snap(24, 8, -13, -3, 0, 50)
                for secs in (5, 6, 6, 8, 8):
                    await ev("([s]) => { const G = VOX, P = G.player, I = G.input; I.keys.add('KeyW'); for (let i = 0; i < s * 10; i++) { G.debug.step(0.1); if (i % 7 === 0) I.clicked[0] = true; G.health.hp = 20; } I.keys.delete('KeyW'); }", [secs]); await pg.wait_for_timeout(1500); await snap(11, 3.2, 6, -4, 1.2, 58); await snap(-11, 5, -5, 14, 0.5, 62)
            for e in errs[:4]: print(e[:400])
            await pg.context.close()
        await b.close()
asyncio.run(main())
