# Two players on the race track: one invites, the other joins, both see the same seven rivals and each other, both get the table, and when the one who
# started it leaves, the race goes on. usage: python3 test_together_race.py [lava|egypt]
from test_together import *
BOT = ''.join(l for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'racebot.js')) if not l.startswith('//'))
TH = next((a for a in sys.argv[1:] if a in ('lava', 'egypt')), 'lava')
SET = "() => { const G = VOX; G.weather.force('clear'); G.settings.peaceful = true; G.settings.monsters = false; G.spawner.enabled = false; G.spawner.clearWild(); G.input.onLockChange = null; if (G.state === 'menu') G.closeMenus(); }"
async def main():
    ok = Check(); srv = server(); await asyncio.sleep(2)
    try:
        async with async_playwright() as p:
            b = await browser(p, FLAGS); A, ea = await page(b, 720, 420); await A.add_init_script(PEER); await new_game(A, TH, name='Jesse'); await A.evaluate("() => VOX.net.host()"); await A.evaluate(SET); await until(A, "() => VOX.net.code", 30)
            B, eb = await guest(b, 'Dad', 'classic', 720, 420); r = await join_near(B); await B.evaluate("() => document.querySelector('.mpnear').click()"); r = await until(B, f"() => VOX.net.isGuest && VOX.state === 'play' && VOX.world.theme === '{TH}'", 300); ok('they are in', bool(r)); await B.evaluate(SET)
            r = [await q.evaluate("() => { const t = VOX.world.track; return [Math.round(t.len * 10), Math.round(t.X[50] * 100), Math.round(t.Y[50] * 100), Math.round(VOX.race.at.x), Math.round(VOX.race.at.z)]; }") for q in (A, B)]; ok('the same track, and the stand in the same place', r[0] == r[1], r)
            await A.evaluate("() => VOX.race.menu('stand')"); r = await A.evaluate("() => { const e = [...document.querySelectorAll('#pause .ptile')].find((q) => /Race with/.test(q.textContent)); const t = e && e.textContent; if (e) e.click(); return t; }"); ok('there is a button to race with the friend', bool(r) and 'Dad' in r, r)
            r = await until(B, "() => { const e = document.querySelector('#pause h2'); return VOX.state === 'menu' && e && /race/.test(e.textContent) && e.textContent; }", 30); ok('the friend is asked', bool(r) and 'Jesse' in r, r); await B.screenshot(path=out('mpr_ask')); await B.evaluate("() => document.querySelector('#pause .ptile').click()")
            r = await until(A, "() => VOX.race.racing && VOX.race.R.friends.size === 1 && VOX.race.R.count", 20); r2 = await until(B, "() => VOX.race.racing && VOX.race.R.friends.size === 1 && VOX.race.R.count", 20); ok('both sit in their cars', bool(r) and bool(r2), [r, r2])
            r = await until(A, "() => VOX.race.R.state === 'grid' && VOX.race.R.ai.map((a) => a.name + a.k + a.q).join()", 30); r2 = await until(B, "() => VOX.race.R.state === 'grid' && VOX.race.R.ai.map((a) => a.name + a.k + a.q).join()", 30); ok('the same rivals on both devices, and no name twice', bool(r) and r == r2 and 'Jesse' not in r and len(r.split(',')) == 6, [r, r2]); await A.wait_for_timeout(1500); await B.screenshot(path=out('mpr_grid'))
            r = await until(A, "() => VOX.race.R.state === 'run'", 40); r2 = await until(B, "() => VOX.race.R.state === 'run'", 40); ok('off they go, both of them', bool(r) and bool(r2)); first = {'fresh': 1}
            for _ in range(8): await asyncio.gather(A.evaluate(BOT, [None, 1.5, {'k': 0.9, **first}]), B.evaluate(BOT, [None, 1.5, {'k': 0.8, **first}])); first = {}; await A.wait_for_timeout(250)
            s = "() => { const R = VOX.race.R, f = [...R.friends.values()][0]; return [Math.round(R.prog), Math.round(f.prog), R.place, R.ai.map((a) => Math.round(a.prog))]; }"; x = await A.evaluate(s); y = await B.evaluate(s); ok('each knows how far the other is', abs(x[0] - y[1]) < 25 and abs(y[0] - x[1]) < 25, [x, y]); d = max(abs(i - j) for i, j in zip(x[3], y[3])); ok('and the rivals are at the same places', d < 30, d); await A.wait_for_timeout(700); await B.screenshot(path=out('mpr_run'))
            r = await A.evaluate("() => { const r = [...VOX.net.remotes.values()][0]; return [r.ride, r.root ? +Math.hypot(r.pos.x - VOX.riding.pos.x, r.pos.z - VOX.riding.pos.z).toFixed(0) : -1]; }"); ok('I see the friend in a car', r[0] in ('racer', 'crosser'), r)
            for _ in range(60):
                x, y = await asyncio.gather(A.evaluate(BOT, [None, 2.5, {'k': 0.9}]), B.evaluate(BOT, [None, 2.5, {'k': 0.82}])); x, y = json.loads(x), json.loads(y); await A.wait_for_timeout(120)
                if x['over'] and y['over']: break
            ok('both get to the finish', bool(x['over']) and bool(y['over']), [x['lap'], y['lap'], x['res'], y['res']])
            if x['over'] and y['over']: ok('both names in both tables, one winner', any('Dad' in q for q in x['over']['L']) and any('Jesse' in q for q in y['over']['L']) and len(x['over']['L']) == 8 and x['over']['n'] != y['over']['n'], [x['over'], y['over']])
            for q in (A, B): await q.evaluate("() => { for (let i = 0; i < 12 && VOX.state === 'play'; i++) VOX.debug.step(0.5); }")
            await B.wait_for_timeout(500); await B.screenshot(path=out('mpr_table'))
            # another one: the one who asked leaves in the middle of it
            r = await A.evaluate("() => { const e = [...document.querySelectorAll('#pause .ptile')].find((q) => /again|cup/.test(q.textContent)); if (e) e.click(); return !!e; }"); await B.evaluate("() => { if (VOX.state === 'menu') { VOX.ui.closePanels(); VOX.state = 'play'; } VOX.race.camp(); }"); r = await until(B, "() => { const e = document.querySelector('#pause h2'); return VOX.state === 'menu' && e && /race/.test(e.textContent); }", 30); await B.evaluate("() => document.querySelector('#pause .ptile').click()"); r2 = await until(B, "() => VOX.race.racing && VOX.race.R.state === 'run'", 60); ok('once more', bool(r) and bool(r2))
            await B.evaluate(BOT, [None, 3, {'k': 0.9, 'fresh': 1}]); await A.evaluate("() => VOX.race.camp()"); r = await until(B, "() => VOX.race.R.friends.size === 0 && VOX.race.R.lead", 15); a0 = await B.evaluate("() => VOX.race.R.ai.map((a) => a.prog)"); await B.evaluate(BOT, [None, 4, {'k': 0.9}]); a1 = await B.evaluate("() => VOX.race.R.ai.map((a) => a.prog)"); ok('one leaves, the race goes on for the other', bool(r) and min(q - w for q, w in zip(a1, a0)) > 30, [a0[:2], a1[:2]])
            await B.evaluate("() => VOX.race.camp()"); r = await B.evaluate("() => [VOX.race.racing, VOX.riding === null, VOX.vehicles.list.filter((v) => v.race).length]"); ok('and everything is tidy afterwards', r == [False, True, 0], r)
            ok('no errors', not ea and not eb, (ea + eb)[:4]); bad = ok.done(); await b.close(); return bad
    finally: srv.kill()
if __name__ == '__main__': sys.exit(asyncio.run(main()))
