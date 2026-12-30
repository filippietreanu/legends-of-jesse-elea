# A home-made coaster that goes through a hill: the workshop, the way in, the view from the front seat inside. python3 shots_tunnel.py [island]
from common import *
TH = sys.argv[1] if len(sys.argv) > 1 else 'classic'
JS = """([seed]) => { const G = VOX, w = G.world, P = G.player; let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let best = null; for (let i = 0; i < 260 && !(best && best.dug > 60); i++) { const x = 40 + Math.floor(rnd() * 300), z = 40 + Math.floor(rnd() * 300), y = w.groundAt(x, z); if (y < 31) continue; P.pos.set(x + 0.5, y + 1.05, z + 0.5); G.inv.add('kit_coaster', 1); G.homes.place('kit_coaster', { x, y, z: z + 4, nx: 0, ny: 1, nz: 0, b: 1 }); if (!G.homes.jobs.length) continue; let n = 0; while (G.homes.jobs.length && n++ < 400) G.homes.update(1 / 30); const K = G.coasterKit; if (!K.ed) continue; let ok = false; for (let q = 0; q < 6; q++) { ok = K.surprise(); if (!ok) break; const dug = K.all().filter((p, i) => i > 26 && K.ground(p[0], p[2]) > p[1] + 5).length * 2; if (dug > 60) { best = { dug, x, y, z }; break; } } if (best) break; K.ed.L.length = 0; K.pack(); } if (best) G.coasterKit.redraw(); return best; }"""
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1100, 620, storage=save_at(TH, time=0.42), settings={'quality': 'medium', 'viewDist': 144, 'monsters': False}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.spawner.enabled = false; }"); r = await pg.evaluate(JS, [int(os.environ.get('SEED', '777'))]); print(r)
        await pg.wait_for_timeout(4000); await pg.screenshot(path=out('tun_shop')); print(await pg.evaluate("() => { const K = VOX.coasterKit; window.__pts = K.all().map((p, i) => [p[0], p[1], p[2], i > 26 && K.low(p[0], p[1], p[2]) ? 1 : 0]); const e0 = VOX.world.edits.size; K.ride(); return [VOX.world.edits.size - e0, VOX.rides.list.filter((q) => q.key.startsWith('kit_')).map((q) => [q.name, Math.round(q.T.len)])]; }"))
        # where it goes in
        c = await pg.evaluate("() => { const L = window.__pts; for (let i = 30; i < L.length; i++) if (L[i][3] && !L[i - 1][3] && L.slice(i, i + 14).every((q) => q[3])) { const a = L[i - 16] || L[0], b = L[i]; return [a, b, L[i + 10]]; } return null; }"); print(c)
        await pg.evaluate("() => { const r = VOX.rides.list.find((q) => q.key.startsWith('kit_')); VOX.rides.board(r); VOX.debug.freeze = true; VOX.debug.step(3); }"); n = 0
        for i in range(500):
            s = await pg.evaluate("() => { VOX.debug.step(0.1); const r = VOX.rides.now; if (!r) return null; const p = VOX.rides.seatPos, w = VOX.world; return [VOX.rides.phase, r.s, (window.__lamps || (window.__lamps = [...w.edits].filter((q) => q[1] >= 89 && q[1] <= 92).map(([k]) => [Math.floor(k / 96 / 384), k % 96, Math.floor(k / 96) % 384]))).some((q) => { const d = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z), c = VOX.camera, f = new VOX.THREE.Vector3(); VOX.camera.getWorldDirection(f); return d > 5 && d < 10 && ((q[0] - p.x) * f.x + (q[2] - p.z) * f.z) / d > 0.75; }), VOX.camera ? 0 : 0]; }")
            if not s or s[0] == 'end': break
            if s[2] and s[0] == 'ride' and n < 6:
                await pg.evaluate("() => { VOX.post.flashV = 0; }"); await pg.wait_for_timeout(2600); await pg.screenshot(path=out(f'tun_in{n}')); n += 1; await pg.evaluate("() => VOX.debug.step(0.45)")
        print('inside pictures', n, 'lamps', await pg.evaluate('() => (window.__lamps || []).length'), errs[:3])
        if c:
            a, q, _ = c; await pg.evaluate("() => { VOX.rides.off(); VOX.debug.step(1); }"); import base64
            r = await pg.evaluate("([a, b]) => { const G = VOX, T = G.THREE, cam = new T.PerspectiveCamera(62, 16 / 9, 0.1, 500); const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1; cam.position.set(a[0] - dx / L * 6 + dz / L * 4, a[1] + 5, a[2] - dz / L * 6 - dx / L * 4); cam.lookAt(b[0], b[1] + 1, b[2]); cam.updateMatrixWorld(); return G.snapshot(cam, 1280, 720); }", [a, q]); open(f'{OUT}/tun_mouth.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        await b.close()
asyncio.run(main())
