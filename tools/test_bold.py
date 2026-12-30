# Bold wild Voxlings challenge you when they reach you, but never through a wall or a floor, and never in the middle of something else.
from common import *
bad = []
def check(ok, what):
    print(('  ok   ' if ok else '  BAD  ') + what, flush=True)
    if not ok: bad.append(what)
# puts a bold Voxling (dx, dy, dz) from you, facing you, and lets it come for a while: did a battle start?
TRY = """([dx, dy, dz, secs, id]) => { const G = VOX, P = G.player.pos, S = G.spawner; for (const c of [...S.list]) if (c.wild) S.remove(c); S.enabled = false; for (const m of G.team) m.hp = 40;
  const c = S.spawnAt(id, P.clone().set(P.x + dx, P.y + dy, P.z + dz), { level: 5 }); c.heading = c.targetHeading = Math.atan2(-dx, -dz); c.calm = 0; let t = 0; const y0 = c.pos.y; for (; t < secs && G.state === 'play'; t += 0.1) { G.debug.step(0.1); if (dy > 3) c.pos.y = y0; }
  const r = { state: G.state, t: +t.toFixed(1), d: +c.distToPlayer.toFixed(1), st: c.state, noticed: c.noticed }; return r; }"""
END = "async () => { const B = VOX.battle; if (VOX.state === 'battle') { try { await B.end ? B.end('run') : 0; } catch (e) {} } }"
async def main():
    async with async_playwright() as p:
        b = await browser(p)
        async def fresh(theme, **kw):
            pg, errs = await page(b, 640, 360, storage=save_at(theme, time=0.42, **kw), settings={'quality': 'low', 'viewDist': 64, 'monsters': False}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.debug.freeze = true; }"); return pg, errs
        pg, errs = await fresh('classic')
        k = 'haystomp'
        # a flat platform high in the air, with room for a wall and a roof
        await pg.evaluate("() => { const G = VOX, W = G.world, P = G.player; const x0 = Math.floor(P.pos.x), z0 = Math.floor(P.pos.z), y = 84; for (let x = x0 - 9; x <= x0 + 9; x++) for (let z = z0 - 9; z <= z0 + 9; z++) W.setBlock(x, y, z, 1); P.pos.set(x0 + 0.5, y + 1.02, z0 + 0.5); P.vel.set(0, 0, 0); P.yaw = 0; G.debug.step(0.3); window._a = [x0, y, z0]; }")
        r = await pg.evaluate(TRY, [0, 0, -7, 14, k]); check(r['state'] == 'battle', f'in the open it comes and challenges you: {r}')
        r = await pg.evaluate("""async () => { const G = VOX, c = G.camera; let bad = 0, jump = 0, last = c.position.clone(); const at = []; for (let i = 0; i < 90; i++) { G.debug.step(1 / 30); await new Promise((q) => setTimeout(q, 14)); if (!Number.isFinite(c.position.x + c.quaternion.x)) bad++; else { jump = Math.max(jump, c.position.distanceTo(last)); last = c.position.clone(); } if (i % 15 === 0) at.push(c.position.toArray().map((v) => +v.toFixed(1))); } return { bad, jump: +jump.toFixed(2), at, state: G.state }; }"""); check(r['bad'] == 0 and r['jump'] < 1.6, f'the camera swings round to the first battle without a jump: {r}'); await pg.wait_for_timeout(400); await pg.screenshot(path=out('bold_battle'))
        for _ in range(60):
            if await pg.evaluate("() => VOX.state") != 'battle': break
            await pg.evaluate("() => { const b = [...document.querySelectorAll('#battle-ui button')].find((q) => /run/i.test(q.textContent) && q.offsetParent); if (b) b.click(); VOX.debug.step(0.3); }"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("() => { const G = VOX, c = G.spawner.list.find((q) => q.sp.id === 'haystomp'); let t = 0; for (; t < 40 && G.state === 'play'; t += 0.1) G.debug.step(0.1); return [G.state, +t.toFixed(0), c ? +c.distToPlayer.toFixed(1) : null, +(G.daredT - G.playTime).toFixed(0)]; }"); check(r[0] == 'play' and r[3] > 60, f'after running away it leaves you alone for a while: {r}'); await pg.close()
        pg, errs = await fresh('classic'); await pg.evaluate("() => { const G = VOX, W = G.world, P = G.player; const x0 = Math.floor(P.pos.x), z0 = Math.floor(P.pos.z), y = 84; for (let x = x0 - 9; x <= x0 + 9; x++) for (let z = z0 - 9; z <= z0 + 9; z++) W.setBlock(x, y, z, 1); for (let x = x0 - 9; x <= x0 + 9; x++) for (let k = 1; k <= 4; k++) W.setBlock(x, y + k, z0 - 2, 4); P.pos.set(x0 + 0.5, y + 1.02, z0 + 0.5); P.vel.set(0, 0, 0); P.yaw = 0; G.debug.step(0.3); }")
        r = await pg.evaluate(TRY, [0, 0, -3.2, 14, k]); check(r['state'] == 'play', f'not through a wall: {r}')
        r = await pg.evaluate(TRY, [1.5, 5, 1.5, 14, k]); check(r['state'] == 'play', f'not from the roof over your head: {r}'); print('      ', errs[:2]); await pg.close()
        pg, errs = await fresh('dracula'); await pg.evaluate("() => { const G = VOX, C = G.world.castle; G.player.pos.set(124.5, C.F + 0.05, 104.5); G.debug.step(0.4); }")
        r = await pg.evaluate(TRY, [0, 0.1, -6, 14, k]); check(r['state'] == 'play', f'not in the middle of the castle: {r}')
        r = await pg.evaluate("([id]) => { const G = VOX; G.player.pos.set(126, 42.05, 106); G.debug.step(0.3); G.dracS.w.moon = 1; G.drac.act('count'); G.debug.step(1); const f0 = G.drac.fighting; const c = G.spawner.spawnAt(id, G.player.pos.clone().add({ x: 0, y: 0, z: -3 }), { level: 5 }); G.battle.start(c); return [f0, G.drac.fighting, G.state]; }", [k]); check(r == [True, True, 'play'], f'no other battle while you fight the Count: {r}'); print('      ', errs[:2])
        await b.close(); print('ALL GOOD' if not bad else f'{len(bad)} BAD: {bad}')
asyncio.run(main())
