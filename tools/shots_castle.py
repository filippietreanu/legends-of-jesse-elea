# Clean pictures in the castle without the game screen: python3 shots_castle.py [names]
import sys, base64; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
W = {'bridge': 1, 'key': 1, 'hall': 1, 'st': None, 'gate': 1, 'shelf': 1, 'clock': 12, 'm': [0, 0, 0], 'moon': 1, 'vk': 2, 'silver': 1, 'arm': 1, 'cells': [0, 0, 0, 0], 'round': 1, 'count': 0, 'day': 0, 'tower': 1}
DONE = {'w': W, 'me': {'arms': {'longsword': 1, 'flail': 1, 'halberd': 1}, 'cells': {}}}
# name: where you stand, camera, looking at, field of view, and what to do first
V = {
  'crypt': [[126, 42.05, 101.5], [126, 45.6, 100.2], [126, 43.6, 112], 62, ''],
  'coffin': [[126, 42.05, 108], [123.4, 44.2, 108.2], [126.2, 44, 113.6], 55, ''],
  'count': [[126, 42.05, 106], [126.5, 43.9, 107.9], [126, 43.45, 110.4], 44, "const m = make(126, 42.1, 110.4); m.go('glide'); G.debug.step(0.4); m.pos.set(126, 42.12, 110.4); m.yaw = Math.PI;"],
  'cape': [[126, 42.05, 106], [124.2, 43.6, 106.4], [126, 43.6, 110.4], 50, "const m = make(126, 42.1, 110.4); m.go('wind'); G.debug.step(0.5); m.pos.set(126, 42.12, 110.4); m.yaw = Math.PI;"],
  'bigbat': [[126, 42.05, 104], [123.4, 43.4, 103.2], [126, 44.4, 109], 58, "const m = make(126, 44.4, 109); m.round = 2; m.toForm(1); m.go('fly'); G.debug.step(0.3); m.pos.set(126, 44.6, 109); m.yaw = Math.PI;"],
  'four': [[126, 42.05, 104], [126, 45.8, 101.4], [126, 43, 109], 66, "const m = make(126, 42.1, 109); m.round = 3; m.vanish(); G.debug.step(0.4); m.appear(); G.debug.step(0.9);"],
  'tiny': [[126, 42.05, 106], [126.9, 43.6, 106.8], [126.2, 43.5, 108.2], 40, "const m = make(126, 43.4, 108.4); m.round = 3; m.toForm(3); m.go('end'); G.debug.step(0.3); m.pos.set(126.2, 43.3, 108.2); m.yaw = 2.7;"],
  'vampires': [[105, 58.05, 107.5], [108.6, 60.1, 107.4], [103, 59.2, 107.6], 58, "for (const [k, x, z, y] of [['vampire', 104.6, 105.4, 1.9], ['vampire_lady', 103.6, 107.4, 1.6], ['vampire_young', 104.7, 109.4, 1.3]]) { const m = G.debug.vamp(k, x, 58.05, z); m.formT = 99; m.yaw = y; m.def = { ...m.def, speed: 0 }; m.fade = 0.99; } G.debug.step(0.3); G.monsters.list.forEach((m, i) => { m.yaw = [1.9, 1.6, 1.3][i]; m.root.rotation.y = m.yaw; });"],
  'hall': [[109, 58.05, 107.5], [110.2, 61.8, 107.5], [101, 60.4, 107.5], 74, ''], 'hall2': [[103, 58.05, 107.5], [101.6, 61.5, 109.8], [109.5, 59.6, 106], 74, ''],
  'library': [[121, 58.05, 95], [120, 60.4, 96.6], [120, 60.2, 90.6], 80, ''], 'clock': [[136, 58.05, 100], [140.5, 64, 106], [133.5, 74, 94], 46, ''], 'clockroom': [[131, 73.05, 92], [130.4, 75.6, 92.8], [135.4, 74.6, 89.6], 72, ''], 'cogs': [[131, 58.05, 92], [131.2, 64.8, 92.6], [133.6, 67, 88.4], 70, ''],
  'armoury': [[118, 58.05, 119], [123.4, 60.4, 118.6], [114, 59.4, 123.4], 70, ''], 'dungeon': [[126.5, 42.05, 95], [130.5, 44.6, 95.6], [121, 43, 89], 70, ''], 'organ': [[141.4, 58.05, 119], [140.2, 60.6, 118.3], [141.8, 60, 123.4], 74, ''], 'yard': [[130, 58.05, 104], [139, 64, 101], [118, 59, 108], 64, ''], 'gatehouse': [[158, 58.05, 106], [166, 62, 112], [148, 62, 105], 60, ''], 'night': [[172, 58.05, 116], [184, 66, 134], [124, 74, 104], 52, "G.sky.time = 0.93; G.debug.step(3);"], 'moon': [[118, 58.05, 99], [119, 61.4, 97.9], [114.4, 57.6, 102.4], 60, ''],
}
async def main():
    names = sys.argv[1].split(',') if len(sys.argv) > 1 else list(V)
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 960, 600, storage=save_at('dracula', time=float(os.environ.get('TIME', '0.42')), drac=DONE), settings={'quality': os.environ.get('Q', 'medium'), 'viewDist': 112, 'monsters': True}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.debug.freeze = true; }")
        for n in names:
            at, cam, to, fov, js = V[n]
            r = await pg.evaluate("""([at, cam, to, fov, js]) => { const G = VOX, P = G.player, T = G.THREE; G.monsters.clear(); P.pos.set(...at); P.vel.set(0, 0, 0); P.camMode = 'third'; P.camInit = false; G.health.hp = 20; G.health.invuln = 9; const make = (x, y, z) => { const m = G.debug.count(x, y, z); m.fade = 1; m.fadeV = 1; return m; }; const c = new T.PerspectiveCamera(fov, 960 / 600, 0.05, 600); c.position.set(...cam); c.lookAt(...to); c.updateMatrixWorld(); const o = P.updateCamera; P.updateCamera = (q) => { q.position.copy(c.position); q.quaternion.copy(c.quaternion); q.updateMatrixWorld(); }; G.debug.step(0.8); if (js) (new Function('G', 'make', js))(G, make); G.debug.step(0.034); const u = G.snapshot(c, 960, 600); P.updateCamera = o; return u; }""", [at, cam, to, fov, js])
            open(f'{OUT}/cs_{n}.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        for e in errs[:6]: print(e[:400])
        await b.close()
asyncio.run(main())
