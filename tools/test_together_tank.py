# Two players in the tank battle: one asks, the other says yes, both see the same eight tanks in the same places, hits and points arrive on both sides,
# both get the table; then one against the other, and one of them leaves. usage: python3 test_together_tank.py
from test_together import *
SET = "() => { const G = VOX; G.weather.force('clear'); G.settings.peaceful = true; G.settings.monsters = false; G.spawner.enabled = false; G.spawner.clearWild(); G.input.onLockChange = null; if (G.state === 'menu') G.closeMenus(); }"
STEP = "(s) => { const G = VOX, t0 = performance.now(); for (let t = 0; t < s && performance.now() - t0 < 9000; t += 0.1) G.debug.step(0.1); return G.tanks.state; }"
WHERE = "() => VOX.tanks.crew.map((c) => { const p = VOX.tanks.up(c) && VOX.tanks.posOf(c); return p ? [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10] : null; })"
async def both(A, B, s): return await asyncio.gather(A.evaluate(STEP, s), B.evaluate(STEP, s))
async def ask(A, B, ok, rx, word):
    await A.evaluate("() => VOX.tanks.menu()"); r = await A.evaluate("(rx) => { const e = [...document.querySelectorAll('#pause .ptile')].find((q) => new RegExp(rx).test(q.textContent)); const t = e && e.textContent; if (e) e.click(); return t; }", rx); ok(f'the button "{word}"', bool(r) and 'Dad' in r, r)
    r = await until(B, "() => { const e = document.querySelector('#pause h2'); return VOX.state === 'menu' && e && /Jesse/.test(e.textContent) && e.textContent; }", 30); ok('the friend is asked', bool(r), r); await B.screenshot(path=out('mpt_ask_' + word)); await B.evaluate("() => document.querySelector('#pause .ptile').click()")
    r = await until(A, "() => VOX.tanks.state === 'count' && VOX.riding && VOX.riding.tf && VOX.tanks.crew.map((c) => c.name + c.side).join()", 40); r2 = await until(B, "() => VOX.tanks.fighting && VOX.riding && VOX.riding.tf && VOX.tanks.crew.map((c) => c.name + c.side).join()", 40); ok('both sit in their tanks, with the same others', bool(r) and r == r2, [r, r2])
async def main():
    ok = Check(); srv = server(); await asyncio.sleep(2)
    try:
        async with async_playwright() as p:
            b = await browser(p, FLAGS); A, ea = await page(b, 720, 420); await A.add_init_script(PEER); await new_game(A, 'dino', name='Jesse'); await A.evaluate("() => VOX.net.host()"); await A.evaluate(SET); await until(A, "() => VOX.net.code", 30)
            B, eb = await guest(b, 'Dad', 'classic', 720, 420); r = await join_near(B); await B.evaluate("() => document.querySelector('.mpnear').click()"); r = await until(B, "() => VOX.net.isGuest && VOX.state === 'play' && VOX.world.theme === 'dino'", 300); ok('they are in', bool(r)); await B.evaluate(SET)
            H = "() => { const w = VOX.world, F = w.flats, s = VOX.tanks.stand.at; let h = 0; for (let u = -42; u < 42; u++) for (let v = -42; v < 42; v++) h = (h * 31 + w.groundAt(F.x + u, F.z + v)) >>> 0; return [F.x, F.z, h, Math.round(s.x), Math.round(s.z)]; }"; r = [await q.evaluate(H) for q in (A, B)]; ok('the same field, and the stand in the same place', r[0] == r[1], r)
            # ---- side by side
            await ask(A, B, ok, 'Together', 'together'); r = await A.evaluate("() => { const C = VOX.tanks.crew; return [C.filter((c) => c.side === 0).length, C.filter((c) => c.side === 1).length, C.filter((c) => c.who === 'mate').length, new Set(C.map((c) => c.name)).size]; }"); ok('four against four, the friend is on my side', r == [4, 4, 1, 8], r)
            for _ in range(12):
                x = await both(A, B, 0.9)
                if x == ['run', 'run']: break
            ok('off they go', x == ['run', 'run'], x)
            for _ in range(10): await both(A, B, 1.0); await A.wait_for_timeout(180)
            x = await A.evaluate(WHERE); await A.wait_for_timeout(250); await B.evaluate(STEP, 0.2); y = await B.evaluate(WHERE); d = [math.hypot(i[0] - j[0], i[1] - j[1]) for i, j in zip(x, y) if i and j]; ok('everybody is in the same place on both devices', len(d) > 4 and max(d) < 7 and sorted(d)[len(d) // 2] < 3, [round(q, 1) for q in d]); await B.screenshot(path=out('mpt_fight'))
            # the friend hits somebody: the owner counts, both know
            r = await B.evaluate("() => { const T = VOX.tanks, o = T.crew.find((c) => c.side === 1 && T.up(c)); window._o = o.id; o.shield = 0; T.hurt(o, 999, { by: 'player' }); return [o.id, T.score.slice()]; }"); await A.evaluate("(i) => { VOX.tanks.crew[i].shield = 0; }", r[0])
            s0 = await A.evaluate("() => VOX.tanks.score.slice()"); k = None
            for _ in range(8):
                await both(A, B, 0.3); await A.wait_for_timeout(150); k = await B.evaluate("() => { const T = VOX.tanks, me = T.crew.find((c) => c.who === 'me'); return [me.kills, T.score.slice(), T.my]; }")
                if k[0]: break
                await B.evaluate("() => { const T = VOX.tanks, o = T.crew[window._o]; if (T.up(o)) { T.hurt(o, 999, { by: 'player' }); } }")
            r = await A.evaluate("() => { const T = VOX.tanks; return [T.crew.find((c) => c.who === 'mate').kills, T.score.slice()]; }"); ok('what the friend hits counts for both', k[0] >= 1 and r[0] >= 1 and k[1][0] >= 1, [k, r, s0])
            # the end comes for both
            await A.evaluate("() => { const T = VOX.tanks; T.score[0] = 9; const o = T.crew.find((c) => c.side === 1 && c.v) || T.crew.find((c) => c.side === 1); if (!o.v) { o.dead = 0; T.spawn(o); } o.shield = 0; T.hurt(o, 999, { by: 'player' }); }")
            for _ in range(16):
                await both(A, B, 0.5); await A.wait_for_timeout(120); r = [await q.evaluate("() => [VOX.tanks.state, VOX.state, (document.querySelector('#pause h2') || {}).textContent, document.querySelectorAll('#pause .rtab.tk section > div').length, VOX.tanks.score.join(':')]") for q in (A, B)]
                if r[0][1] == 'menu' and r[1][1] == 'menu': break
            ok('both have won and see the same table', all('Victory' in (q[2] or '') and q[3] == 8 for q in r) and r[0][4] == r[1][4], r); await B.wait_for_timeout(400); await B.screenshot(path=out('mpt_table'))
            for q in (A, B): await q.evaluate("() => { if (VOX.state === 'menu') { VOX.ui.closePanels(); VOX.state = 'play'; } VOX.tanks.camp(); }")
            # ---- one against the other
            await both(A, B, 0.5); await ask(A, B, ok, 'Against', 'against'); r = await A.evaluate("() => { const C = VOX.tanks.crew, m = C.find((c) => c.who === 'mate'), i = C.find((c) => c.who === 'me'); return [i.side, m.side, C.length]; }"); ok('this time on different sides', r[0] != r[1] and r[2] == 8, r)
            for _ in range(12):
                x = await both(A, B, 0.9)
                if x == ['run', 'run']: break
            await both(A, B, 3.4); await A.wait_for_timeout(300); await A.evaluate("() => { const T = VOX.tanks, o = T.crew.find((c) => c.who === 'mate'); o.shield = 0; }"); await B.evaluate("() => { const T = VOX.tanks, o = T.crew.find((c) => c.who === 'me'); o.shield = 0; o.hp = 20; }")
            for _ in range(4):
                await A.evaluate("() => { const T = VOX.tanks, o = T.crew.find((c) => c.who === 'mate'); T.hurt(o, 400, { by: 'player' }); }"); await A.wait_for_timeout(250); await both(A, B, 0.3); r = [await q.evaluate("() => { const T = VOX.tanks, me = T.crew.find((c) => c.who === 'me'), m = T.crew.find((c) => c.who === 'mate'); return [me.kills, me.deaths, m.kills, m.deaths, VOX.riding ? 1 : 0, T.score.join(':')]; }") for q in (A, B)]
                if r[0][0]: break
            ok('I can hit my friend, and he flies out', r[0][0] >= 1 and r[1][1] >= 1 and r[1][4] == 0, r); await B.wait_for_timeout(300); await B.screenshot(path=out('mpt_out'))
            for _ in range(8): await both(A, B, 0.9); await A.wait_for_timeout(120)
            r = await until(B, "() => { const T = VOX.tanks, me = T.crew.find((c) => c.who === 'me'); return VOX.riding === me.v && me.v && Math.round(me.hp); }", 20); r2 = await A.evaluate("() => { const T = VOX.tanks, m = T.crew.find((c) => c.who === 'mate'); return T.up(m); }"); ok('and he is back in a new tank', bool(r) and r2, [r, r2])
            # the one who came along goes: somebody else drives on. Then the owner goes home as well
            await B.evaluate("() => VOX.tanks.camp()")
            for _ in range(5): await both(A, B, 0.5); await A.wait_for_timeout(150)
            r = await A.evaluate("() => { const T = VOX.tanks; return [T.state, T.crew.filter((c) => c.who === 'mate').length, T.crew.filter((c) => c.who === 'ai').length]; }"); ok('the friend leaves, somebody else drives his tank', r == ['run', 0, 7], r)
            await A.evaluate("() => VOX.tanks.camp()"); await both(A, B, 0.5); r = [await q.evaluate("() => [VOX.tanks.fighting, VOX.riding === null, VOX.vehicles.list.filter((v) => v.tf).length, [...VOX.war.targets].filter((t) => ![...VOX.net.remotes.values()].some((f) => f.tgt === t)).length]") for q in (A, B)]; ok('everything is tidy afterwards', r[0] == r[1] == [False, True, 0, 0], r)
            # the one who started it leaves in the middle: the battle is over for both
            await ask(A, B, ok, 'Together', 'again')
            for _ in range(12):
                x = await both(A, B, 0.9)
                if x == ['run', 'run']: break
            await A.evaluate("() => VOX.tanks.camp()"); r = await until(B, "() => { VOX.debug.step(0.2); return !VOX.tanks.fighting && !VOX.riding; }", 20); ok('when the one who started it goes home, it is over for the friend too', bool(r), r)
            ok('no errors', not ea and not eb, (ea + eb)[:4]); bad = ok.done(); await b.close(); return bad
    finally: srv.kill()
if __name__ == '__main__': sys.exit(asyncio.run(main()))
