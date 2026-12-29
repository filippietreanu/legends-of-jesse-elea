# Do friends clear the view everywhere? Many places and directions on one island, without drawing; prints why whenever somebody stays in front
from common import *
SPOTS = """([n]) => { const w = VOX.world, out = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let k = 0;
  while (out.length < n && k++ < 4000) { const x = 30 + Math.floor(r() * 324), z = 30 + Math.floor(r() * 324), y = w.groundAt(x, z) + 1; if (y <= 31) continue; out.push([x + 0.5, y, z + 0.5]); } return out; }"""
RUN = """([x, y, z, yaw, n]) => { const G = VOX, P = G.player; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.camInit = false; P.yaw = yaw; P.pitch = -0.12; G.camera.position.set(x + Math.sin(yaw) * 4, y + 2.6, z + Math.cos(yaw) * 4); G.camera.lookAt(x, y + 1.5, z); G.camera.updateMatrixWorld(true); G.buildCell = null;
  const all = [...G.pets.list.filter((p) => p.with), ...(G.companion ? [G.companion] : [])]; for (let i = 0; i < n; i++) { G.pets.update(1 / 30); if (G.companion) G.companion.update(1 / 30); }
  const f = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)); return all.map((p) => { const a = Math.atan2(p.pos.x - x, p.pos.z - z); const k = Math.abs(((a - f) * 180 / Math.PI + 540) % 360 - 180); const E = p.esc; return { id: p.id || p.species || 'partner', deg: Math.round(k), d: +Math.hypot(p.pos.x - x, p.pos.z - z).toFixed(1), dy: +(p.pos.y - y).toFixed(1), w: E.w, way: +E.way.toFixed(2), stuck: E.stuck, spot: E.spot ? [+(E.spot.x - x).toFixed(1), +(E.spot.y - y).toFixed(1), +(E.spot.z - z).toFixed(1)] : null, block: p.nav ? p.nav.blocked : null, fail: p.nav ? p.nav.fail : null, o: E.o }; }); }"""
async def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 12; theme = sys.argv[2] if len(sys.argv) > 2 else 'classic'; bad = tot = 0
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 900, 520); await new_game(pg, theme); await pg.evaluate("() => { VOX.debug.giveDragon(); VOX.pets.summonCats(9999); VOX.debug.hold = true; }"); await pg.wait_for_timeout(500)
        for s in await pg.evaluate(SPOTS, [n]):
            await pg.evaluate(RUN, [*s, 0.3, 90])
            for yaw in (0.3, 1.9, 3.6, 5.2):
                r = await pg.evaluate(RUN, [*s, yaw, 200])
                for q in r:
                    tot += 1
                    if q['deg'] < 62: bad += 1; print('IN FRONT', s, yaw, json.dumps(q), flush=True)
        print(f'{bad} of {tot} in front', errs[:3]); await b.close()
asyncio.run(main())
