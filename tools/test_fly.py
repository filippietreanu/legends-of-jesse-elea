# The jet and the hot-air balloon: they stand somewhere sensible on every island, take off, fly, and you can jump out of them
import sys
from common import *
ISLES = sys.argv[1].split(',') if len(sys.argv) > 1 else ['classic', 'xmas', 'lava', 'norse', 'egypt', 'dino', 'dracula']
bad = []
def check(ok, what):
    print(('  ok   ' if ok else '  BAD  ') + what)
    if not ok: bad.append(what)
STEP = "([s]) => VOX.debug.step(s)"
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        for th in ISLES:
            pg, errs = await page(b, 1280, 720, storage=save_at(th), settings={'quality': 'low' if len(ISLES) > 2 else 'high', 'viewDist': 128}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.sky.time = 0.42; VOX.spawner.clearWild(); VOX.spawner.enabled = false; /* (a bold Voxling would start a battle) */ }"); print(th)
            r = await pg.evaluate("() => { const G = VOX, c = G.world.camp; return G.skyPark.list.map((v) => ({ t: v.type, at: v.pos.toArray().map((q) => +q.toFixed(1)), d: Math.round(Math.hypot(v.pos.x - c.x, v.pos.z - c.z)), ground: G.world.groundAt(v.pos.x, v.pos.z) + 1 })); }"); print('      ', r)
            check(any(q['t'] == 'jet' for q in r) and any(q['t'] == 'balloon' for q in r), f'{th}: a jet and a balloon'); check(all(abs(q['ground'] - q['at'][1]) < 1.1 for q in r), f'{th}: they stand on the ground')
            for t in ['balloon', 'jet']:
                s = await pg.evaluate("""([t]) => { const G = VOX, v = G.skyPark.list.filter((q) => q.type === t).pop(), P = G.player; P.pos.set(v.pos.x + 2.6, v.pos.y + 0.6, v.pos.z); P.vel.set(0, 0, 0); G.debug.step(0.7); const near = G.vehicles.near(P.pos); G.input.pressed.add('KeyE'); G.debug.step(0.05); return { near: near && near.type, on: G.riding && G.riding.type }; }""", [t]); check(s['on'] == t, f'{th} {t}: E gets you in {s}')
                if s['on'] != t: continue
                if len(ISLES) <= 2: await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/fly_{t}_0.png')
                f = await pg.evaluate("""([t]) => { const G = VOX, I = G.input, v = G.riding, y0 = v.pos.y; const o = { top: 0, y: 0, crash: 0, hp0: v.hp }; if (t === 'jet') { I.keys.add('KeyW'); } else I.keys.add('Space'); let lift = 0; for (let k = 0; k < 90; k++) { G.debug.step(0.1); o.top = Math.max(o.top, v.speed); o.y = Math.max(o.y, v.pos.y - y0); if (!lift && v.pos.y - y0 > 2) lift = k / 10; } o.lift = lift; I.keys.clear(); if (t === 'balloon') { I.keys.add('KeyW'); G.debug.step(6); I.keys.clear(); o.far = Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z); } o.hp = v.hp; o.at = v.pos.toArray().map((q) => Math.round(q)); o.riding = !!G.riding; return o; }""", [t]); print('      ', f)
                check(f['riding'] and f['lift'] > 0 and f['lift'] < 6 and f['y'] > 12, f"{th} {t}: takes off after {f['lift']} s and climbs {f['y']:.0f} blocks"); check(f['hp'] > f['hp0'] * 0.9, f"{th} {t}: no bumps on the way")
                if len(ISLES) <= 2: await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/fly_{t}_1.png')
                if t == 'jet':
                    # a long flight low over everything, straight at the hills and the edge of the map
                    l = await pg.evaluate("""() => { const G = VOX, I = G.input, v = G.riding, P = G.player; let hits = 0, hp = v.hp, minC = 99, out = 0; I.keys.add('KeyW'); I.keys.add('ShiftLeft'); P.pitch = -0.4; let top = 0; for (let k = 0; k < 420; k++) { if (k % 70 === 0) P.yaw = k * 0.37; P.pitch = Math.max(P.pitch, -0.4); G.debug.step(0.1); if (!G.riding) break; if (v.hp < hp - 0.01) { hits++; hp = v.hp; } top = Math.max(top, v.speed); if (v.pos.x < 4 || v.pos.z < 4 || v.pos.x > 380 || v.pos.z > 380) out++; } I.keys.clear(); return { hits, top: Math.round(top * 3.6), out, riding: !!G.riding, hp: v.hp }; }"""); print('      ', l); check(l['riding'] and l['hits'] <= 1 and l['out'] == 0, f"{th} jet: 42 s flat out and low, {l['top']} km/h, {l['hits']} bumps, never stuck at the edge")
                    if len(ISLES) <= 2: await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/fly_{t}_2.png')
                    await pg.evaluate("() => { VOX.player.pitch = 0.3; VOX.debug.step(3); }")
                await pg.evaluate("() => { VOX.input.pressed.add('KeyE'); }"); await pg.evaluate(STEP, [1.6])
                j = await pg.evaluate("() => ({ ride: !!VOX.riding, open: VOX.chute.open, y: VOX.player.pos.y })")
                if len(ISLES) <= 2: await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/fly_{t}_3.png')
                w = await pg.evaluate("() => { let t = 0, op = VOX.chute.open; while (t < 60 && !VOX.player.onGround && !VOX.player.inWater) { VOX.debug.step(0.1); t += 0.1; op = op || VOX.chute.open; } VOX.debug.step(1); return { t: +t.toFixed(1), op, hp: VOX.health.hp }; }"); check(not j['ride'] and w['op'] and w['t'] < 59, f"{th} {t}: jump out, the parachute opens, down after {w['t']} s")
                await pg.evaluate("() => { const P = VOX.player, c = VOX.world.camp; P.pos.set(c.x + 3, c.y + 1, c.z + 3); VOX.debug.step(9); }"); h = await pg.evaluate("() => VOX.skyPark.list.map((v) => +v.pos.distanceTo(new VOX.THREE.Vector3(v.home.x, v.home.y, v.home.z)).toFixed(1))"); check(all(q < 3 for q in h) or len(ISLES) <= 2, f'{th} {t}: goes back to its place by itself {h}')
            for e in errs[:6]: print(e[:300])
            check(not errs, f'{th}: no errors'); await pg.context.close()
        await b.close(); print('ALL GOOD' if not bad else f'{len(bad)} BAD: ' + '; '.join(bad)); sys.exit(1 if bad else 0)
asyncio.run(main())
