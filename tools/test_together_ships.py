# Two players on Runeheim's sea: everybody sees the other one's ship sail, a friend walks about on my ship while I steer, the same pirates for both, the
# friend shoots at them, jumps aboard, fights and takes the ship, the same whale, and one of them goes home. usage: python3 test_together_ships.py
from test_together import *
from test_ships import STILL
SET = STILL
STEP = "(s) => { const G = VOX, t0 = performance.now(); for (let t = 0; t < s && performance.now() - t0 < 9000; t += 0.05) G.debug.step(0.05); return 1; }"
SHIPS = "() => { const F = VOX.ships; return [F.mine, ...F.net0.ships()].map((S) => [S.captain || 'me', Math.round(S.pos.x * 10) / 10, Math.round(S.pos.z * 10) / 10, Math.round(S.h * 100) / 100, S.S.name, Math.round(S.alt)]); }"
async def both(A, B, s): return await asyncio.gather(A.evaluate(STEP, s), B.evaluate(STEP, s))
async def main():
    ok = Check(); srv = server(); await asyncio.sleep(2)
    try:
        async with async_playwright() as p:
            b = await browser(p, FLAGS); A, ea = await page(b, 720, 420); await A.add_init_script(PEER); await new_game(A, 'norse', name='Jesse'); await A.evaluate("() => VOX.net.host()"); await A.evaluate(SET); await until(A, "() => VOX.net.code", 30)
            B, eb = await guest(b, 'Dad', 'classic', 720, 420); r = await join_near(B); await B.evaluate("() => document.querySelector('.mpnear').click()"); r = await until(B, "() => VOX.net.isGuest && VOX.state === 'play' && VOX.world.theme === 'norse'", 300); ok('they are in', bool(r)); await B.evaluate(SET)
            H = "() => { const w = VOX.world, H = w.harbour, s = VOX.ships.stand.at; let h = 0; for (let u = -30; u < 30; u++) for (let v = -30; v < 30; v++) h = (h * 31 + w.groundAt(Math.floor(H.x) + u, Math.floor(H.z) + v)) >>> 0; return [Math.round(H.x), Math.round(H.z), h, Math.round(s.x), Math.round(s.z)]; }"; r = [await q.evaluate(H) for q in (A, B)]; ok('the same harbour, and the stand in the same place', r[0] == r[1], r)
            await A.evaluate("() => { SHIP(1, 1, 1); SEA(); VOX.ships.board(); VOX.ships.act('wheel'); }"); await B.evaluate("() => { SHIP(0, 0); }")
            for _ in range(8): await both(A, B, 0.4); await A.wait_for_timeout(120)
            r = [await q.evaluate(SHIPS) for q in (A, B)]; ok('each of them sees the other one\'s ship', len(r[0]) == 2 and len(r[1]) == 2 and r[0][1][0] == 'Dad' and r[1][1][0] == 'Jesse' and r[1][1][4] == 'Brig' and r[0][1][4] == 'Sloop' and math.hypot(r[0][0][1] - r[1][1][1], r[0][0][2] - r[1][1][2]) < 2, r)
            # a friend on my deck while I sail
            await B.evaluate("() => { const F = VOX.ships; F.visit(F.net0.ships()[0]); }"); await both(A, B, 0.3); r = await B.evaluate("() => { const F = VOX.ships, S = F.net0.ships()[0]; return [VOX.player.hull === S.hull, LOC(S.hull)]; }"); ok('a visit on the friend\'s ship', r[0], r)
            await A.evaluate("() => { VOX.input.keys.add('KeyW'); VOX.input.keys.add('KeyA'); }")
            for _ in range(12): await both(A, B, 0.4); await A.wait_for_timeout(110)
            r2 = await B.evaluate("() => { const F = VOX.ships, S = F.net0.ships()[0]; return [VOX.player.hull === S.hull, LOC(S.hull), Math.round(S.pos.x), Math.round(S.pos.z)]; }"); ra = await A.evaluate("() => { const G = VOX, S = G.ships.mine, r = [...G.net.remotes.values()][0], q = S.hull.into(r.pos, new G.player.pos.constructor()); return [r.onHull === S.hull, [q.x, q.y, q.z].map((v) => +v.toFixed(1)), Math.round(S.pos.x), Math.round(S.pos.z), +S.speed.toFixed(1)]; }"); ok('he stands still on deck while I sail in a circle', r2[0] and abs(r2[1][0] - r[1][0]) < 0.6 and abs(r2[1][2] - r[1][2]) < 0.6 and ra[4] > 5, [r, r2]); ok('and I see him standing there', ra[0] and math.hypot(ra[1][0] - r2[1][0], ra[1][2] - r2[1][2]) < 1.2, [ra, r2]); await A.screenshot(path=out('mps_deck'))
            await A.evaluate("() => { VOX.input.keys.delete('KeyW'); VOX.input.keys.delete('KeyA'); }"); await B.evaluate("() => { SEA(); const F = VOX.ships; F.board(); F.act('wheel'); }"); await both(A, B, 0.5)
            # the same pirates
            r = await A.evaluate("() => { const F = VOX.ships; ONLY(); let q = null; for (let i = 0; i < 90 && !q; i++) q = F.spawn(0, { near: true }); return q && [q.id, q.capName]; }"); await B.evaluate("() => { window.P0 = 1; }"); at = await B.evaluate("() => { const S = VOX.ships.mine; return [S.pos.x + Math.sin(S.h + 1.57) * 26, S.pos.z + Math.cos(S.h + 1.57) * 26, S.h]; }"); await A.evaluate("(a) => { const q = VOX.ships.L[0]; q.pos.x = a[0]; q.pos.z = a[1]; q.v.h = a[2]; q.hull.moved = false; q.place(0); q.brain.st = 'cruise'; VOX.settings.peaceful = false; }", at)
            for _ in range(6): await both(A, B, 0.3); await A.wait_for_timeout(120)
            x = await A.evaluate("() => { const q = VOX.ships.L[0]; return [q.id, q.capName, Math.round(q.pos.x), Math.round(q.pos.z), Math.round(q.hp)]; }"); y = await B.evaluate("() => { const q = VOX.ships.L[0]; return q && [q.id, q.capName, Math.round(q.pos.x), Math.round(q.pos.z), Math.round(q.hp), !!q.foreign]; }"); ok('both see the same pirates', bool(y) and x[:2] == y[:2] and math.hypot(x[2] - y[2], x[3] - y[3]) < 6 and y[5], [x, y])
            hp = x[4]; k = 0
            for _ in range(150):
                await B.evaluate("() => { const F = VOX.ships, q = F.L[0], S = F.mine; if (!q) return; for (let i = 0; i < 8; i++) { AIM(q.pos.x, q.pos.y + 1.2, q.pos.z); VOX.input.vGun = F.can; VOX.debug.step(0.05); } VOX.input.vGun = false; }"); await A.evaluate("() => { const q = VOX.ships.L[0]; if (q) q.v.speed = 0; }"); await A.evaluate(STEP, 0.4); await A.wait_for_timeout(110); r = [await q.evaluate("() => { const q = VOX.ships.L[0]; return q ? [Math.round(q.hp), !!q.weak] : 0; }") for q in (A, B)]
                if r[0] and r[0][1]: break
            ok('the friend\'s cannonballs count for both', bool(r[0]) and r[0][1] and r[0][0] < hp * 0.4, [hp, r]); await B.screenshot(path=out('mps_fight'))
            await both(A, B, 0.3); await A.wait_for_timeout(200); await both(A, B, 0.2); await A.evaluate("() => { const q = VOX.ships.L[0]; q.v.ai.fwd = -1; q.v.speed = 0; }")
            for _ in range(40):
                r = await B.evaluate("() => { const F = VOX.ships, c = F.catch0(); if (!c) return F.hook ? 'pulling' : 'nothing'; if (c[0] === 'hook') { F.throwHooks(c[1]); return 'hooks'; } VOX.vehicles.dismount(true); F.stepOff(); F.leap(F.beside(VOX.player, 1) || c[1]); return 'leap'; }"); await both(A, B, 0.4); await A.wait_for_timeout(110)
                if r == 'leap': break
            for _ in range(6): await both(A, B, 0.4); await A.wait_for_timeout(120)
            r = [await A.evaluate("() => { const q = VOX.ships.L[0]; return q && [q.boarding, q.crew.filter((m) => m.alive).length]; }"), await B.evaluate("() => { const G = VOX, q = G.ships.L[0]; return q && [G.player.hull === q.hull, G.monsters.list.filter((m) => m.alive && m.def.pirate && m.proxy).length]; }")]; ok('the friend jumps aboard, the crew is there on both sides', bool(r[0]) and r[0][0] and r[0][1] >= 4 and r[1][0] and r[1][1] >= 4, r); await B.screenshot(path=out('mps_board'))
            n0 = r[0][1] if r[0] else 0
            for _ in range(60):
                await B.evaluate("() => { const G = VOX, P = G.player, q = G.ships.L[0]; if (!q) return; let n = null; for (const m of G.monsters.list) if (m.alive && m.def.pirate && !m.leaving) { const d = m.pos.distanceTo(P.pos); if (!n || d < n.d) n = { d, m }; } if (n) n.m.hurt(9, { from: P.pos, by: 'player', knock: 3 }); G.health.hp = 20; }"); await both(A, B, 0.2); await A.wait_for_timeout(90); a = await A.evaluate("() => { const q = VOX.ships.L[0]; return q && [q.done, q.crew.filter((m) => m.alive).length]; }")
                if not a or a[0]: break
            ok('he beats them all', n0 >= 4 and (not a or a[0]), [n0, a]); r = None
            for _ in range(20):
                await both(A, B, 0.3); await A.wait_for_timeout(150); r = await B.evaluate("() => VOX.state === 'menu' && [...document.querySelectorAll('#pause .ptile')].map((q) => q.textContent)")
                if r: break
            ok('and the ship is his', bool(r) and len(r) == 3, r); await B.screenshot(path=out('mps_won')); await B.evaluate("() => document.querySelectorAll('#pause .ptile')[1].click()")
            for _ in range(14): await both(A, B, 0.4); await A.wait_for_timeout(150)
            r = [await A.evaluate("() => VOX.ships.L.map((q) => [q.id, q.down > 0])"), await B.evaluate("() => [VOX.ships.L.map((q) => [q.id, q.down > 0]), VOX.player.hull === VOX.ships.mine.hull, VOX.ships.me.taken]")]; ok('taken apart, and it is gone for both', (not r[0] or r[0][0][1]) and r[1][1] and r[1][2] == 1, r)
            # the whale
            await A.evaluate("() => { const B = VOX.ships.beasts; for (const w of B.W) w.gone = true; VOX.debug.step(0.05); }"); at = await B.evaluate("() => { const F = VOX.ships, S = F.mine; SEA(); F.board(); F.act('wheel'); for (let k = 0; k < 200; k++) { const a = Math.random() * 6.28; if (F.beasts.deep(S.pos.x + Math.sin(a) * 22, S.pos.z + Math.cos(a) * 22)) return [S.pos.x + Math.sin(a) * 22, S.pos.z + Math.cos(a) * 22]; } return null; }"); 
            for _ in range(6): await both(A, B, 0.2); await A.wait_for_timeout(150) # (first the owner has to hear where the friend's ship is now, or the whale is too far from everybody and leaves)
            await A.evaluate("(a) => { const w = VOX.ships.beasts.whale({ x: a[0], z: a[1] }); w.y = -0.7; w.mode = 'breathe'; w.mt = 90; w.jt = 99; }", at)
            for _ in range(7): await both(A, B, 0.3); await A.wait_for_timeout(110)
            r = await B.evaluate("(a) => VOX.ships.beasts.W.filter((w) => w.alive).map((w) => [w.id, !!w.foreign, Math.round(Math.hypot(w.x - a[0], w.z - a[1]))])", at); ok('both see the same whale', any(q[2] < 25 for q in r) and all(q[1] for q in r), r); a = None
            for _ in range(90):
                await B.evaluate("() => { const B = VOX.ships.beasts, S = VOX.ships.mine, w = B.W.filter((q) => q.alive).sort((a, b) => Math.hypot(a.x - S.pos.x, a.z - S.pos.z) - Math.hypot(b.x - S.pos.x, b.z - S.pos.z))[0]; if (!w) return; AIM(w.x, 31 + w.y, w.z); if (B.cool <= 0) VOX.input.clicked[2] = true; }"); await both(A, B, 0.3); await A.wait_for_timeout(70); a = await B.evaluate("() => VOX.ships.me.whales")
                if a: break
            ok('and the friend can harpoon it', a == 1, a)
            # going home
            await B.evaluate("() => VOX.net.leave ? VOX.net.leave() : VOX.net.stop()"); r = None
            for _ in range(30):
                await A.evaluate(STEP, 0.5); await A.wait_for_timeout(300); r = await A.evaluate("() => [VOX.net.remotes.size, VOX.ships.net0.ships().length]")
                if r[1] == 0: break
            ok('he goes, and his ship goes with him', r[1] == 0, r); bad = ok.done(ea + eb); await b.close(); return bad
    finally: srv.terminate()
if __name__ == '__main__': sys.exit(1 if asyncio.run(main()) else 0)
