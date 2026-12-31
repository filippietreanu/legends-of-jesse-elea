# Two players at Sky Harbour: side by side against the red jets, one against the other, and free flight for two: both see the same jets and the same things in
# the sky, hits and points arrive on both sides, the interceptors come for both, and either of them can leave. usage: python3 test_together_air.py [with|vs|free]
from test_together import *
SET = "() => { const G = VOX; G.weather.force('clear'); G.settings.peaceful = true; G.settings.monsters = false; G.spawner.enabled = false; G.spawner.clearWild(); G.input.onLockChange = null; if (G.state === 'menu') G.closeMenus(); }"
STEP = "(s) => { const G = VOX, t0 = performance.now(); for (let t = 0; t < s && performance.now() - t0 < 9000; t += 0.1) G.debug.step(0.1); return G.air.state; }"
WHERE = "() => VOX.air.crew.map((c) => { const p = VOX.air.up(c) && VOX.air.posOf(c); return p ? [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10] : null; })"
async def both(A, B, s): return await asyncio.gather(A.evaluate(STEP, s), B.evaluate(STEP, s))
async def ask(A, B, ok, rx, word):
    await A.evaluate("() => VOX.air.menu()"); r = await A.evaluate("(rx) => { const e = [...document.querySelectorAll('#pause .ptile')].find((q) => new RegExp(rx).test(q.textContent)); const t = e && e.textContent; if (e) e.click(); return t; }", rx); ok(f'the button "{word}"', bool(r) and ('Dad' in r or word == 'free'), r)
    r = await until(B, "() => { const e = document.querySelector('#pause h2'); return VOX.state === 'menu' && e && /Jesse/.test(e.textContent) && e.textContent; }", 30); ok('the friend is asked', bool(r), r); await B.screenshot(path=out('mpa_ask_' + word)); await B.evaluate("() => document.querySelector('#pause .ptile').click()")
    r = await until(A, "() => VOX.air.fighting && VOX.riding && VOX.riding.tf && VOX.air.crew.map((c) => c.name + c.side).join()", 40); r2 = await until(B, "() => VOX.air.fighting && VOX.riding && VOX.riding.tf && VOX.air.crew.map((c) => c.name + c.side).join()", 40); ok('both sit in their jets, with the same others', bool(r) and r == r2, [r, r2])
WHAT = sys.argv[1:] or ['with', 'vs', 'free']
HUSH = "() => { const T = VOX.air; for (const c of T.crew) if (c.brain) c.brain.update = () => { c.v.ai = { yaw: c.v.h, pitch: 0, thr: 0 }; }; }"
async def main():
    ok = Check(); srv = server(); await asyncio.sleep(2)
    try:
        async with async_playwright() as p:
            b = await browser(p, FLAGS); A, ea = await page(b, 720, 420); await A.add_init_script(PEER); await new_game(A, 'classic', name='Jesse'); await A.evaluate("() => VOX.net.host()"); await A.evaluate(SET); await until(A, "() => VOX.net.code", 30)
            B, eb = await guest(b, 'Dad', 'norse', 720, 420); r = await join_near(B); await B.evaluate("() => document.querySelector('.mpnear').click()"); r = await until(B, "() => VOX.net.isGuest && VOX.state === 'play' && VOX.world.theme === 'classic'", 300); ok('they are in', bool(r)); await B.evaluate(SET); await B.evaluate("() => { window.TRK = []; const put = () => { const v = VOX.riding; if (v) { TRK.push([v.pos.x, v.pos.y, v.pos.z]); if (TRK.length > 900) TRK.splice(0, 300); } }, f = VOX.debug.step; VOX.debug.step = (s) => { const q = f.call(VOX.debug, s); put(); return q; }; setInterval(put, 40); }"); still = [await q.evaluate('() => VOX.war.targets.size') for q in (A, B)]
            H = "() => { const w = VOX.world, F = w.port, s = VOX.air.stand.at; let h = 0; for (let u = -66; u < 66; u++) for (let v = -24; v < 24; v++) { const p = F.at(u, v); h = (h * 31 + w.groundAt(Math.floor(p.x), Math.floor(p.z))) >>> 0; } return [Math.round(F.x), Math.round(F.z), h, Math.round(s.x), Math.round(s.z)]; }"; r = [await q.evaluate(H) for q in (A, B)]; ok('the same airport, and the stand in the same place', r[0] == r[1], r)
            if 'with' in WHAT:
                # ---- side by side
                await ask(A, B, ok, 'Together', 'together'); r = await A.evaluate("() => { const C = VOX.air.crew; return [C.filter((c) => c.side === 0).length, C.filter((c) => c.side === 1).length, C.filter((c) => c.who === 'mate').length, new Set(C.map((c) => c.name)).size]; }"); ok('four against four, the friend is on my side', r == [4, 4, 1, 8], r)
                for _ in range(12):
                    x = await both(A, B, 0.9)
                    if x == ['run', 'run']: break
                ok('off they go', x == ['run', 'run'], x)
                for _ in range(10): await both(A, B, 1.0); await A.wait_for_timeout(180)
                r = await A.evaluate("() => { const p = VOX.air.posOf(VOX.air.crew.find((c) => c.who === 'mate')); return [p.x, p.y, p.z]; }"); q = await B.evaluate("(a) => Math.min(...window.TRK.slice(-90).map((p) => Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2])))", r)
                x = await A.evaluate(WHERE); await B.evaluate(STEP, 0.1); y = await B.evaluate(WHERE); d = [round(math.dist(i, j), 1) for n, (i, j) in enumerate(zip(x, y)) if i and j and n != 1]; ok('everybody is in the same place on both devices', q < 9 and len(d) > 4 and sorted(d)[len(d) // 2] < 16, [round(q, 1), d]); await B.screenshot(path=out('mpa_fight')); await A.screenshot(path=out('mpa_fight_a'))
                # the friend hits somebody: the owner counts, both know
                r = await B.evaluate("() => { const T = VOX.air, o = T.crew.find((c) => c.side === 1 && T.up(c)); window._o = o.id; o.shield = 0; T.hurt(o, 999, { by: 'player' }); return [o.id, T.score.slice()]; }"); await A.evaluate("(i) => { VOX.air.crew[i].shield = 0; }", r[0])
                s0 = await A.evaluate("() => VOX.air.score.slice()"); k = None
                for _ in range(8):
                    await both(A, B, 0.3); await A.wait_for_timeout(150); k = await B.evaluate("() => { const T = VOX.air, me = T.crew.find((c) => c.who === 'me'); return [me.kills, T.score.slice(), T.my]; }")
                    if k[0]: break
                    await B.evaluate("() => { const T = VOX.air, o = T.crew[window._o]; if (T.up(o)) { T.hurt(o, 999, { by: 'player' }); } }")
                r = await A.evaluate("() => { const T = VOX.air; return [T.crew.find((c) => c.who === 'mate').kills, T.score.slice()]; }"); ok('what the friend hits counts for both', k[0] >= 1 and r[0] >= 1 and k[1][0] >= 1, [k, r, s0])
                # the end comes for both
                await A.evaluate("() => { const T = VOX.air; T.score[0] = T.goal - 1; const o = T.crew.find((c) => c.side === 1 && c.v) || T.crew.find((c) => c.side === 1); if (!o.v) { o.dead = 0; T.spawn(o); } o.shield = 0; T.hurt(o, 999, { by: 'player' }); }")
                for _ in range(16):
                    await both(A, B, 0.5); await A.wait_for_timeout(120); r = [await q.evaluate("() => [VOX.air.state, VOX.state, (document.querySelector('#pause h2') || {}).textContent, document.querySelectorAll('#pause .rtab.tk section > div').length, VOX.air.score.join(':')]") for q in (A, B)]
                    if r[0][1] == 'menu' and r[1][1] == 'menu': break
                ok('both have won and see the same table', all('sky is yours' in (q[2] or '') and q[3] == 8 for q in r) and r[0][4] == r[1][4], r); await B.wait_for_timeout(400); await B.screenshot(path=out('mpa_table'))
                for q in (A, B): await q.evaluate("() => { if (VOX.state === 'menu') { VOX.ui.closePanels(); VOX.state = 'play'; } VOX.air.camp(); }")
            if 'vs' in WHAT:
                # ---- one against the other
                await both(A, B, 0.5); await ask(A, B, ok, 'Against', 'against'); r = await A.evaluate("() => { const C = VOX.air.crew, m = C.find((c) => c.who === 'mate'), i = C.find((c) => c.who === 'me'); return [i.side, m.side, C.length]; }"); ok('this time on different sides', r[0] != r[1] and r[2] == 8, r)
                for _ in range(12):
                    x = await both(A, B, 0.9)
                    if x == ['run', 'run']: break
                await both(A, B, 3.4); await A.wait_for_timeout(300); await A.evaluate("() => { const T = VOX.air, o = T.crew.find((c) => c.who === 'mate'); o.shield = 0; }"); await B.evaluate("() => { const T = VOX.air, o = T.crew.find((c) => c.who === 'me'); o.shield = 0; o.hp = 20; }")
                for _ in range(4):
                    await A.evaluate("() => { const T = VOX.air, o = T.crew.find((c) => c.who === 'mate'); T.hurt(o, 400, { by: 'player' }); }"); await A.wait_for_timeout(250); await both(A, B, 0.3); r = [await q.evaluate("() => { const T = VOX.air, me = T.crew.find((c) => c.who === 'me'), m = T.crew.find((c) => c.who === 'mate'); return [me.kills, me.deaths, m.kills, m.deaths, VOX.riding ? 1 : 0, T.score.join(':')]; }") for q in (A, B)]
                    if r[0][0]: break
                ok('I can hit my friend, and he flies out', r[0][0] >= 1 and r[1][1] >= 1 and r[1][4] == 0, r); await B.wait_for_timeout(300); await B.screenshot(path=out('mpa_out'))
                for _ in range(8): await both(A, B, 0.9); await A.wait_for_timeout(120)
                r = await until(B, "() => { const T = VOX.air, me = T.crew.find((c) => c.who === 'me'); return VOX.riding === me.v && me.v && Math.round(me.hp); }", 20); r2 = await A.evaluate("() => { const T = VOX.air, m = T.crew.find((c) => c.who === 'mate'); return T.up(m); }"); ok('and he is back in a new jet', bool(r) and r2, [r, r2])
                # the one who came along goes: somebody else drives on. Then the owner goes home as well
                await B.evaluate("() => VOX.air.camp()")
                for _ in range(5): await both(A, B, 0.5); await A.wait_for_timeout(150)
                r = await A.evaluate("() => { const T = VOX.air; return [T.state, T.crew.filter((c) => c.who === 'mate').length, T.crew.filter((c) => c.who === 'ai').length]; }"); ok('the friend leaves, somebody else flies his jet', r == ['run', 0, 7], r)
                await A.evaluate("() => VOX.air.camp()"); await both(A, B, 0.5); r = [await q.evaluate("() => [VOX.air.fighting, VOX.riding === null, VOX.vehicles.list.filter((v) => v.tf).length, VOX.war.targets.size]") for q in (A, B)]; ok('everything is tidy afterwards', r[0] == [False, True, 0, still[0]] and r[1] == [False, True, 0, still[1]], [r, still])
                # the one who started it leaves in the middle: the battle is over for both
                await ask(A, B, ok, 'Together', 'again')
                for _ in range(12):
                    x = await both(A, B, 0.9)
                    if x == ['run', 'run']: break
                await A.evaluate("() => VOX.air.camp()"); r = await until(B, "() => { VOX.debug.step(0.2); return !VOX.air.fighting && !VOX.riding; }", 20); ok('when the one who started it goes home, it is over for the friend too', bool(r), r)
            if 'free' in WHAT:
                # ---- free flight for two
                await ask(A, B, ok, 'Fly together', 'free')
                for _ in range(12):
                    x = await both(A, B, 0.6)
                    if x == ['run', 'run']: break
                for _ in range(10): await both(A, B, 0.6); await A.wait_for_timeout(120)
                SKY = "() => { const T = VOX.air, H = T.heat, o = {}; for (const q of H.L) if (q.m && ['blimp', 'dragon', 'cargo'].includes(q.k)) o[q.id] = [q.k, Math.round(q.p.x), Math.round(q.p.y), Math.round(q.p.z)]; return [Math.round(T.t * 10) / 10, H.on, H.L.filter((q) => q.m).length, o]; }"
                r = [await q.evaluate(SKY) for q in (A, B)]; same = [math.dist(r[0][3][k][1:], r[1][3][k][1:]) for k in r[0][3] if k in r[1][3]]; ok('the same things fly in the same places', r[0][1] and r[1][1] and r[1][2] >= 14 and len(same) >= 3 and max(same) < 22, [r[0][0], r[1][0], r[0][2], r[1][2], [round(q) for q in same]]); await A.evaluate(HUSH)
                r = await B.evaluate("() => { const T = VOX.air, H = T.heat, q = H.L.find((e) => e.k === 'balloon' && e.m); const p = H.points; q.tg.hurt(50, { by: 'player' }); return [q.id, H.points - p]; }"); q = None
                for _ in range(8):
                    await both(A, B, 0.2); await A.wait_for_timeout(100); q = await A.evaluate("(i) => { const H = VOX.air.heat, q = H.L.find((e) => e.id === i); return [!q.m, H.points]; }", r[0])
                    if q[0]: break
                ok('a balloon he shoots down is gone for me too, and the points are his', r[1] >= 20 and q[0] and q[1] == 0, [r, q])
                await A.evaluate("() => { VOX.air.heat.warm(3.4); }"); r = None
                for _ in range(40):
                    await both(A, B, 0.6); await A.wait_for_timeout(90); await A.evaluate("() => { const H = VOX.air.heat; H.calm = 0; for (const c of VOX.air.crew) if (c.who === 'me') c.hp = c.max; }"); r = await B.evaluate("() => { const T = VOX.air, L = T.crew.slice(T.heat.first).filter((c) => c.v); return [L.length, T.heat.stars, L.map((c) => c.id)]; }")
                    if r[0] >= 2: break
                ok('the interceptors come for both', r[0] >= 2, r); await B.screenshot(path=out('mpa_free')); k = None; await A.evaluate(HUSH)
                for _ in range(10):
                    await B.evaluate("() => { const T = VOX.air, c = T.crew.slice(T.heat.first).find((q) => q.v && T.up(q)); if (c) { window.J0 = window.J0 ?? (T.heat.shot.jet || 0); c.shield = 0; T.hurt(c, 999, { by: 'player' }); } }"); await A.evaluate("() => { const T = VOX.air; for (const c of T.crew.slice(T.heat.first)) c.shield = 0; }"); await both(A, B, 0.3); await A.wait_for_timeout(140); k = await B.evaluate("() => [(VOX.air.heat.shot.jet || 0) - (window.J0 || 0), VOX.air.heat.points]")
                    if k[0]: break
                ok('and one he shoots down is his', k[0] >= 1 and k[1] >= 100, k)
                r = await B.evaluate("() => { const T = VOX.air, me = T.crew.find((c) => c.who === 'me'), p = T.heat.points; me.shield = 0; me.hp = 1; T.hurt(me, 50, { by: 'mate', n: T.heat.first + 1 }); VOX.debug.step(0.2); return [me.dead > 0, VOX.riding === null, p, T.heat.points]; }")
                for _ in range(12): await both(A, B, 0.6); await A.wait_for_timeout(90)
                q = await B.evaluate("() => { const T = VOX.air, me = T.crew.find((c) => c.who === 'me'); return [T.state, T.up(me), VOX.riding === me.v, VOX.state]; }"); ok('shot down: he keeps most of his points and flies again', r[0] and r[1] and 0.6 * r[2] <= r[3] <= r[2] and q[0] == 'run' and q[1] and q[2], [r, q])
                await B.evaluate("() => VOX.air.camp()")
                for _ in range(5): await both(A, B, 0.4); await A.wait_for_timeout(130)
                r = [await A.evaluate("() => [VOX.air.state, VOX.air.crew.filter((c) => c.who === 'mate').length, VOX.air.heat.on, !!VOX.riding]"), await B.evaluate("() => [VOX.air.fighting, VOX.air.heat.on, VOX.riding === null, VOX.air.heat.L.length]")]; ok('he goes home, I fly on', r[0] == ['run', 0, True, True] and r[1] == [False, False, True, 0], r); await A.evaluate("() => VOX.air.camp()"); await both(A, B, 0.5); r = [await q.evaluate("() => [VOX.air.fighting, VOX.riding === null, VOX.vehicles.list.filter((v) => v.tf).length, VOX.war.targets.size]") for q in (A, B)]; ok('and the sky is tidy again', r[0] == [False, True, 0, still[0]] and r[1] == [False, True, 0, still[1]], [r, still])
            ok('no errors', not ea and not eb, (ea + eb)[:4]); bad = ok.done(); await b.close(); return bad
    finally: srv.kill()
if __name__ == '__main__': sys.exit(asyncio.run(main()))
