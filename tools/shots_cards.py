# Pictures for the island cards: python3 shots_cards.py [island,…]   six views of each island (out/card_<island>_<k>.png), to choose from
#   python3 shots_cards.py save classic:2,xmas:0,…   makes web/static/isle-*.jpg from the chosen ones
import sys, base64
from common import *
A = sys.argv[1] if len(sys.argv) > 1 else 'classic,xmas,lava,norse,egypt,dino,dracula'
if A == 'save':
    from PIL import Image
    for q in sys.argv[2].split(','):
        t, k = q.split(':'); im = Image.open(f'{OUT}/card_{t}_{k}.png').convert('RGB').resize((720, 405), Image.LANCZOS); im.save(os.path.join(HERE, '..', 'source', 'web', 'static', f'isle-{t}.jpg'), quality=84, optimize=True, progressive=True); print(t, os.path.getsize(os.path.join(HERE, '..', 'source', 'web', 'static', f'isle-{t}.jpg')))
    sys.exit()
# what the picture is of, where the camera stands (angle, distance, height above it), what time it is
PICK = {}
if A == 'pick': PICK = {q.split(':')[0]: int(q.split(':')[1]) for q in sys.argv[2].split(',')}; A = ','.join(PICK)
VIEWS = {
 'classic': ('camp', [(0.6, 44, 20, 0.36), (2.2, 46, 18, 0.34), (3.9, 44, 20, 0.4), (5.4, 48, 22, 0.66), (1.4, 60, 26, 0.7), (4.6, 40, 14, 0.32)]), 'xmas': ('village', [(0.6, 40, 16, 0.3), (2.2, 40, 15, 0.76), (3.9, 42, 16, 0.3), (5.4, 44, 18, 0.77), (1.4, 52, 20, 0.28), (4.6, 36, 13, 0.75)]),
 'lava': ('volcano', [(0.6, 84, 6, 0.7), (2.2, 84, 6, 0.72), (3.9, 84, 8, 0.7), (5.4, 88, 8, 0.28), (1.4, 80, 4, 0.74), (4.6, 84, 6, 0.72)]), 'norse': ('worldTree', [(0.6, 66, 16, 0.4), (2.2, 66, 16, 0.4), (3.9, 66, 18, 0.36), (5.4, 70, 18, 0.66), (1.4, 72, 20, 0.7), (4.6, 66, 14, 0.36)]),
 'egypt': ('pyramid', [(0.6, 74, 18, 0.32), (2.2, 74, 16, 0.32), (3.9, 74, 18, 0.7), (5.4, 78, 18, 0.68), (1.4, 74, 14, 0.34), (4.6, 74, 16, 0.72)]), 'dino': ('volcano', [(0.6, 90, 8, 0.4), (2.2, 90, 8, 0.4), (3.9, 90, 10, 0.66), (5.4, 92, 10, 0.3), (1.4, 88, 8, 0.7), (4.6, 90, 8, 0.36)]),
 'dracula': ('castle', [(1.0, 62, 14, 0.735), (1.35, 66, 10, 0.745), (0.75, 70, 16, 0.725), (1.7, 64, 12, 0.74), (1.15, 58, 6, 0.75), (2.3, 70, 20, 0.7685)]),
}
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        for t in A.split(','):
            pg, errs = await page(b, 960, 540, storage=save_at(t, time=0.4, seed=int(os.environ.get('SEED', '20261229'))), settings={'quality': 'high', 'viewDist': 208, 'monsters': False}); await cont(pg); await pg.evaluate(HIDE); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.sky.paused = true; }")
            what, L = VIEWS[t]
            for k, (a, d, h, tm) in enumerate(L):
                if PICK and PICK[t] != k: continue
                c = await pg.evaluate("""([what, a, d, h, tm]) => { const G = VOX, w = G.world, o = what === 'camp' ? w.camp : what === 'castle' ? { x: 124, z: 107, y: 66 } : w[what], P = G.player; const x = o.x ?? o.cx ?? (o.santa && o.santa.x), z = o.z ?? o.cz ?? (o.santa && o.santa.z); let cx = Math.max(6, Math.min(377, x + Math.cos(a) * d)), cz = Math.max(6, Math.min(377, z + Math.sin(a) * d)); const base = what === 'castle' ? 58 : w.groundAt(Math.floor(x), Math.floor(z)); let cy = Math.max(w.groundAt(Math.floor(cx), Math.floor(cz)) + 4, (what === 'volcano' || what === 'worldTree' || what === 'pyramid' ? 40 : base) + h); G.sky.time = tm; P.pos.set(cx, cy - 1, cz); P.vel.set(0, 0, 0); P.model.visible = false; const ty = what === 'castle' ? 71 : what === 'volcano' ? 52 : what === 'worldTree' ? 58 : what === 'pyramid' ? 50 : base + 5; return [cx, cy, cz, x, ty, z]; }""", [what, a, d, h, tm])
                await pg.evaluate(CAM, c); await pg.evaluate("() => VOX.debug.step(0.5)"); await pg.wait_for_timeout(9000); await pg.evaluate("() => { VOX.player.model.visible = false; if (VOX.pets) for (const q of VOX.pets.list) q.root.visible = false; if (VOX.portals) { VOX.portals.update = () => {}; VOX.portals.group.visible = false; } const st = VOX.warIsle && VOX.warIsle.stash; if (st) st.root.visible = false; }")
                r = await pg.evaluate("([c]) => { const G = VOX, T = G.THREE, q = new T.PerspectiveCamera(58, 16 / 9, 0.1, 600); q.position.set(c[0], c[1], c[2]); q.lookAt(c[3], c[4], c[5]); q.updateMatrixWorld(); return G.snapshot(q, 1280, 720); }", [c]); open(f'{OUT}/card_{t}_{k}.png', 'wb').write(base64.b64decode(r.split(',')[1])); print(t, k, [round(v) for v in c], flush=True)
            for e in errs[:4]: print(t, e[:300])
            await pg.context.close()
        await b.close()
asyncio.run(main())
