# Two players on the Island Express: the same line, the same train in the same place, both standing still in it while it runs, a friend drives and stops at
# the mark, only one can drive at a time, the whistle, the same robbers for both, and the driver goes home in the middle of a ride.
# usage: python3 test_together_rail.py [classic|xmas]
from test_together import *
from test_rail import STILL
A0 = sys.argv[1:]; TH = A0[0] if A0 and A0[0] in ('classic', 'xmas') else 'classic'
STEPS = "(s) => { const G = VOX, t0 = performance.now(); for (let t = 0; t < s && performance.now() - t0 < 9000; t += 0.05) G.debug.step(0.05); return 1; }"
AT = "() => { const R = VOX.rail; return [Math.round(R.s * 10) / 10, Math.round(R.v * 10) / 10, R.mode, R.at, R.drv]; }"
LINE = "() => { const R = VOX.rail, w = VOX.world, t = R.t; let h = 0; for (let i = 0; i < t.n; i++) h = (h * 31 + Math.round(t.Y[i] * 100) + Math.round(t.X[i] * 10) * 7 + w.groundAt(Math.floor(t.X[i]), Math.floor(t.Z[i]))) >>> 0; return [h, t.n, R.st.map((s) => s.name).join(), R.stops.map((s) => Math.round(s)).join(), Math.round(R.stand.at.x), Math.round(R.stand.at.z)]; }"
FRIEND = "() => { const G = VOX, R = G.rail, r = [...G.net.remotes.values()][0], c = r.onHull && r.onHull.car; if (!c) return null; const q = r.onHull.into(r.pos, new G.player.pos.constructor()); return [c.kind, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)]; }"
# drives for a moment: to the next mark, and stops there
BOT1 = """(secs) => { const G = VOX, R = G.rail, I = G.input; let m0 = R.mode; for (let t = 0; t < secs * 20; t++) { const N = R.next(9); I.keys.delete('KeyW'); I.keys.delete('KeyS'); let d = N.d; if (R.last === N.i && Math.abs(d) < 12) d = 200; const want = Math.sqrt(Math.max(0, 6.8 * (d - 0.4))); if (R.mode === 'stop' && R.tm > 0.5 && Math.abs(R.v) < 0.3) { /* passengers */ } else if (R.v < Math.min(want, 20) - 0.3) I.keys.add('KeyW'); else if (R.v > want + 0.3) I.keys.add('KeyS'); G.debug.step(0.05); if (R.mode === 'stop' && m0 !== 'stop') { I.keys.delete('KeyW'); I.keys.delete('KeyS'); return [R.at, +Math.abs(R.next(9).d).toFixed(2), R.streak]; } m0 = R.mode; } return null; }"""
async def both(A, B, s): return await asyncio.gather(A.evaluate(STEPS, s), B.evaluate(STEPS, s))
async def main():
    ok = Check(); srv = server(); await asyncio.sleep(2)
    try:
        async with async_playwright() as p:
            b = await browser(p, FLAGS); A, ea = await page(b, 720, 420); await A.add_init_script(PEER); await new_game(A, TH, name='Jesse'); await A.evaluate("() => VOX.net.host()"); await A.evaluate(STILL); await until(A, "() => VOX.net.code", 30)
            B, eb = await guest(b, 'Dad', 'norse', 720, 420); await join_near(B); await B.evaluate("() => document.querySelector('.mpnear').click()"); r = await until(B, "(t) => VOX.net.isGuest && VOX.state === 'play' && VOX.world.theme === t", 300, TH); ok('they are in', bool(r)); await B.evaluate(STILL)
            r = [await q.evaluate(LINE) for q in (A, B)]; ok('the same line, stations and stand', r[0] == r[1], r)
            for _ in range(8): await both(A, B, 0.4); await A.wait_for_timeout(120)
            r = [await q.evaluate(AT) for q in (A, B)]; ok('the train is in the same place', abs(r[0][0] - r[1][0]) < 5 and r[0][2] == r[1][2], r)
            # both on board
            await A.evaluate("() => { RUN(11); VOX.rail.jumpOn('saloon'); }"); await both(A, B, 0.4); await A.wait_for_timeout(200); await both(A, B, 0.4); await B.evaluate("() => VOX.rail.jumpOn('diner', 0, 2.6)"); a0 = await A.evaluate("() => LOC()"); b0 = await B.evaluate("() => LOC()")
            for _ in range(14): await both(A, B, 0.4); await A.wait_for_timeout(110)
            a1 = await A.evaluate("() => LOC()"); b1 = await B.evaluate("() => LOC()"); near = lambda q, s, k=0.5: bool(q) and bool(s) and q[0] == s[0] and abs(q[1] - s[1]) < k and abs(q[2] - s[2]) < k and abs(q[3] - s[3]) < k
            ok('both stand still in the running train', near(a0, a1) and near(b0, b1), [a0, a1, b0, b1]); fa = await A.evaluate(FRIEND); fb = await B.evaluate(FRIEND); r = [await q.evaluate(AT) for q in (A, B)]; ok('and see each other standing there', near(fa, b1, 1.2) and near(fb, a1, 1.2), [fa, b1, fb, a1, r]); await A.evaluate("() => { VOX.rail.jumpOn('saloon', 0, -3.4); VOX.player.yaw = VOX.rail.aboard().hull.h; }"); await both(A, B, 0.3)
            # the friend drives
            await B.evaluate("() => VOX.rail.drive0()"); await both(A, B, 0.3); await A.wait_for_timeout(250); await both(A, B, 0.3); r = await A.evaluate("() => { const G = VOX, R = G.rail, a = [R.drv, R.lead, [...G.net.remotes.keys()][0]]; R.drive0(); return [...a, G.riding === null]; }"); ok('only one can drive at a time', r[0] == r[2] + 1 and not r[1] and r[3], r)
            m = None
            for _ in range(150):
                m, _x = await asyncio.gather(B.evaluate(BOT1, 0.4), A.evaluate(STEPS, 0.4)); await A.wait_for_timeout(70)
                if m: break
            for _ in range(3): await both(A, B, 0.3); await A.wait_for_timeout(110)
            r = [await q.evaluate(AT) for q in (A, B)]; ok('he stops at the mark, and it stands there for both', bool(m) and m[1] < 3.5 and r[0][2] == r[1][2] == 'stop' and r[0][3] == r[1][3] and abs(r[0][0] - r[1][0]) < 1.5, [m, r])
            for _ in range(5): await both(A, B, 0.3); await A.wait_for_timeout(110)
            r = await A.evaluate("() => { const R = VOX.rail, L = []; for (const c of R.cars) if (c.op) L.push(Math.max(...Object.values(c.op))); return L; }"); ok('the doors are open for me too', sum(1 for q in r if q > 0.6) >= 3, r)
            await A.evaluate("() => { VOX.rail.wh = 0; }"); await B.evaluate("() => { VOX.rail.tootT = 0; VOX.rail.toot(1); }"); r = None
            for _ in range(8):
                await both(A, B, 0.2); await A.wait_for_timeout(100); r = await A.evaluate("() => VOX.rail.wh > 0 || VOX.rail.tootT > 0")
                if r: break
            ok('I hear his whistle', bool(r)); await B.evaluate("() => VOX.rail.key()")
            for _ in range(5): await both(A, B, 0.4); await A.wait_for_timeout(110)
            r = [await A.evaluate("() => [VOX.rail.drv, VOX.rail.lead]"), await B.evaluate("() => [VOX.rail.drv, VOX.rail.lead, VOX.riding === null]")]; ok('he lets go: the train is with me again', r[0] == [0, True] and r[1] == [0, False, True], r)
            await A.evaluate("() => { VOX.rail.tm = Math.min(VOX.rail.tm, 0.4); }")
            for _ in range(26): await both(A, B, 0.4); await A.wait_for_timeout(90)
            r = [await q.evaluate(AT) for q in (A, B)]; ok('and goes on by itself, for both', r[0][1] > 5 and abs(r[0][0] - r[1][0]) < 6 and r[1][1] > 4, r)
            # shovelling helps whoever drives
            await A.evaluate("() => VOX.rail.drive0()"); await both(A, B, 0.3); await A.wait_for_timeout(200); await both(A, B, 0.2); r = await B.evaluate("() => { const L = []; for (let k = 0; k < 3; k++) { const s = SPOT('engine', 'Shovel'); L.push(s && s[1]); PRESS(); STEP(0.1); } return L; }")
            for _ in range(4): await both(A, B, 0.2); await A.wait_for_timeout(110)
            q = await A.evaluate("() => Math.round(VOX.rail.boost)"); ok('one shovels coal, the other one drives: full steam', q > 10, [r, q]); await A.evaluate("() => VOX.rail.key()"); await both(A, B, 0.4)
            # robbers
            await A.evaluate("() => { const R = VOX.rail; VOX.settings.peaceful = false; RUN(12); R.jumpOn('library', 0, 3); R.secrets.rob.t = 0; }"); await B.evaluate("() => { VOX.settings.peaceful = false; VOX.rail.jumpOn('library', 0, -1); }")
            for _ in range(24): await both(A, B, 0.4); await A.wait_for_timeout(110)
            r = [await A.evaluate("() => { const S = VOX.rail.secrets.rob; return [S.on, S.L.length, VOX.rail.mode]; }"), await B.evaluate("() => { const S = VOX.rail.secrets.rob; return [S.on, VOX.monsters.list.filter((m) => m.alive && !m.leaving && m.def.pirate).length, VOX.rail.mode]; }")]; ok('robbers! They are there for both', r[0][0] and r[1][0] and r[0][1] >= 5 and r[1][1] >= 5 and r[0][2] == r[1][2] == 'held', r); await B.screenshot(path=out('mpt_rob')); on = True
            await A.evaluate("() => { const R = VOX.rail; R.jumpOn('van'); VOX.health.hp = VOX.health.max; }")
            for _ in range(80):
                await B.evaluate("() => { const G = VOX, P = G.player; G.health.hp = G.health.max; let n = null; for (const m of G.monsters.list) if (m.alive && m.def.pirate && !m.leaving) { const d = m.pos.distanceTo(P.pos); if (!n || d < n.d) n = { d, m }; } if (n) n.m.hurt(8, { from: P.pos, by: 'player', knock: 3 }); }"); await A.evaluate("() => { VOX.health.hp = VOX.health.max; }"); await both(A, B, 0.3); await A.wait_for_timeout(110); on = await A.evaluate("() => VOX.rail.secrets.rob.on")
                if not on: break
            for _ in range(4): await both(A, B, 0.3); await A.wait_for_timeout(110)
            print('     the friend is in', await B.evaluate('() => LOC()'))
            r = [await A.evaluate("() => [VOX.rail.secrets.rob.on, !!VOX.rail.secrets.f.rob, VOX.rail.mode]"), await B.evaluate("() => [VOX.rail.secrets.rob.on, !!VOX.rail.secrets.f.rob, VOX.rail.mode]")]; ok('the friend chases them away, and both get their reward', not on and r[0][:2] == [False, True] and r[1][:2] == [False, True] and r[0][2] != 'held' and r[1][2] != 'held', r)
            # a friend's own discoveries are his own, and he can not turn my night into day
            r = await B.evaluate("() => { const G = VOX, R = G.rail, S = R.secrets; const s = SPOT('van', 'rug'); PRESS(); STEP(1); const d = G.dayCount, t = G.sky.time; S.sleep(); return [s, !!S.f.rug, G.dayCount === d, Math.abs(G.sky.time - t) < 0.01]; }"); q = await A.evaluate("() => !!VOX.rail.secrets.f.rug"); ok('what he finds under the rug is his', r[1] and r[2] and r[3] and not q, [r, q])
            # a friend shoots at it: it is broken for both, and mended for both
            await A.evaluate("() => { const R = VOX.rail; RUN(12); R.jumpOn('saloon'); }"); await B.evaluate("() => VOX.rail.camp()"); await both(A, B, 0.4); await A.wait_for_timeout(200); await both(A, B, 0.4); await B.evaluate("() => { const c = VOX.rail.cars[5]; c.tg.hurt(120, { by: 'player' }); c.tg.hurt(120, { by: 'player' }); }")
            for _ in range(14): await both(A, B, 0.3); await A.wait_for_timeout(110)
            HA = "() => { const R = VOX.rail; return [R.cars[5].out, R.harm.broken, Math.round(Math.abs(R.v) * 10) / 10, Math.round(R.s)]; }"; r = [await q.evaluate(HA) for q in (A, B)]; ok('he blows up a carriage: it stands still and black for both', all(q[0] == 1 and q[1] and q[2] < 0.3 for q in r) and abs(r[0][3] - r[1][3]) < 3, r); await A.screenshot(path=out('mpt_harm'))
            await A.evaluate("() => { VOX.rail.cars[5].mend = 1.2; }")
            for _ in range(16): await both(A, B, 0.4); await A.wait_for_timeout(110)
            r = [await q.evaluate(HA) for q in (A, B)]; ok('and when it is mended, it rolls for both', all(q[0] == 0 and not q[1] for q in r) and r[0][2] > 1 and abs(r[0][3] - r[1][3]) < 6, r)
            # he goes home in the middle of a ride
            await B.evaluate("() => VOX.rail.drive0()"); await both(A, B, 0.3); await A.wait_for_timeout(200); await both(A, B, 0.3); await B.evaluate("() => { VOX.input.keys.add('KeyW'); }"); await both(A, B, 2); r0 = await A.evaluate(AT); await B.evaluate("() => { VOX.input.keys.delete('KeyW'); VOX.net.leave ? VOX.net.leave() : VOX.net.stop(); }"); r = None
            for _ in range(40):
                await A.evaluate(STEPS, 0.5); await A.wait_for_timeout(300); r = await A.evaluate("() => [VOX.net.remotes.size, VOX.rail.drv, VOX.rail.lead]")
                if r[0] == 0 and r[1] == 0: break
            await A.evaluate(STEPS, 9); q = await A.evaluate(AT); ok('he goes home at the regulator: the train drives on for me', r[1] == 0 and r[2] and (q[1] > 3 or q[2] == 'stop'), [r0, r, q]); bad = ok.done(ea + eb); await b.close(); return bad
    finally: srv.terminate()
if __name__ == '__main__': sys.exit(1 if asyncio.run(main()) else 0)
