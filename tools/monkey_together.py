# Two wild children on one island: both press anything at once. Afterwards everybody must still see everybody, on the same island block for block,
# and both must be able to walk on.   usage: python3 monkey_together.py [island] [seed] [actions]      (needs the machine to itself, like test_together.py)
import importlib.util
from test_together import *
_a = sys.argv[1:]; ISLE = _a[0] if _a else 'dracula'; SEED = int(_a[1]) if len(_a) > 1 else 1; N = int(_a[2]) if len(_a) > 2 else 200
MK = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'monkey.py'), encoding='utf8').read().split('MK = r"""', 1)[1].split('"""', 1)[0]
MK = MK.replace("step = (t) => { G.debug.step(t); }", "step = (t) => { G.debug.step(Math.min(t, 0.4)); }").replace("if (i % 5 === 0) await wait(12);", "await wait(90);") # (real time matters here: messages need it to travel)
HASH = "() => { const d = VOX.world.data, H = 96; let h = 0; const cols = []; for (let c = 0; c < 384 * 384; c++) { let q = 7; for (let y = 0; y < H; y++) q = (Math.imul(q, 31) + d[c * H + y]) | 0; cols.push(q); } window._cols = cols; return cols.reduce((a, b) => (Math.imul(a, 33) + b) | 0, 5); }"
async def main():
    ok = Check(); srv = server(); await asyncio.sleep(2)
    try:
        async with async_playwright() as p:
            b = await browser(p, FLAGS); S = {'quality': 'low', 'viewDist': 64, 'monsters': True}; A, ea = await page(b, 640, 360, settings=S); await A.add_init_script(PEER); await new_game(A, ISLE, name='Jesse'); await A.evaluate("() => VOX.net.host()"); code = await until(A, "() => VOX.net.code", 30); B, eb = await page(b, 640, 360, settings=S); await B.add_init_script(PEER); await new_game(B, 'classic', name='Elea'); await B.evaluate("() => VOX.save()"); await join_near(B); await B.evaluate("() => document.querySelector('.mpnear').click()"); r = await until(B, "([t]) => VOX.net.isGuest && VOX.state === 'play' && VOX.world.theme === t", 240, [ISLE]); ok('together', bool(r)); await both_see(A, B, ok, 'before', 20)
            for pg, s in ((A, SEED), (B, SEED + 100)): await pg.evaluate(MK, [s])
            done = 0
            while done < N:
                k = min(25, N - done); r = await asyncio.gather(*[asyncio.wait_for(pg.evaluate("([n]) => MK.run(n)", [k]), 300) for pg in (A, B)], return_exceptions=True); done += k
                if any(x != 'ok' for x in r): print('   ', done, [str(x)[:200] for x in r], flush=True); break
                if ea or eb: print('    ERROR after', done, (ea + eb)[:3], flush=True); break
                st = [await pg.evaluate("() => [VOX.net.role, VOX.net.remotes.size, VOX.state, VOX.world.theme]") for pg in (A, B)]; print('   ', done, st, flush=True)
                if st[0][1] != 1 or st[1][1] != 1: break
            for pg, n in ((A, 'the owner'), (B, 'the friend')):
                await pg.evaluate("async () => { await MK.back(); const G = VOX; for (let k = 0; k < 6 && G.riding; k++) { G.input.pressed.add('KeyE'); G.debug.step(0.5); await new Promise((r) => setTimeout(r, 60)); } if (G.riding) G.vehicles.dismount(true); if (G.chute) G.chute.clear(); G.health.hp = 20; G.health.down = 0; G.input.keys.clear(); G.setSetting('monsters', false); G.monsters.list.forEach((m) => { m.alive = false; }); const c = G.world.camp; G.player.pos.set(c.x + 4, c.y + 1.1, c.z + 5); G.player.vel.set(0, 0, 0); if (G.state !== 'play') await MK.back(); }"); bad = await pg.evaluate("() => MK.bad"); ok(f'{n}: no trouble', not bad, bad[:3])
            await A.wait_for_timeout(9000); await both_see(A, B, ok, 'afterwards', 25)
            for k in range(6):  # a cannonball that lands at this very moment is seen a little later by the friend
                ha, hb = await A.evaluate(HASH), await B.evaluate(HASH); why = ''
                if ha == hb: break
                print('    not the same yet', k, await A.evaluate("() => [VOX.world.hurt.size, VOX.army ? VOX.army.phase : '']"), await B.evaluate("() => [VOX.world.hurt.size, VOX.army ? VOX.army.phase : '']"), flush=True); await A.wait_for_timeout(6000)
            if ha != hb: ca = await A.evaluate("() => window._cols"); cb = await B.evaluate("() => window._cols"); D = [i for i in range(len(ca)) if ca[i] != cb[i]]; cells = [[i // 384, i % 384] for i in D[:6]]; Q = "([L]) => L.map(([x, z]) => { const o = []; for (let y = 0; y < 96; y++) o.push(VOX.world.get(x, y, z)); return o; })"; qa, qb = await A.evaluate(Q, [cells]), await B.evaluate(Q, [cells]); why = f'{len(D)} columns differ: ' + '; '.join(f'{c}: ' + ', '.join(f'y{y} {x}/{w}' for y, (x, w) in enumerate(zip(u, v)) if x != w)[:120] for c, u, v in zip(cells, qa, qb))
            ok('the island is the same for both, block for block', ha == hb, why); r = await asyncio.gather(*[pg.evaluate("() => { const w = VOX.world.edits; return w.size; }") for pg in (A, B)]); print('    changed blocks:', r)
            ok('no errors', not ea and not eb, (ea + eb)[:4]); bad = ok.done(); await b.close(); return bad
    finally: srv.kill()
if __name__ == '__main__': sys.exit(asyncio.run(main()))
