# Dracula's castle from the horn to the Count's farewell, pressing E at every place like a player would. Pictures on the way.
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
bad = []; SHOTS = os.environ.get('SHOTS', '1') == '1'
def check(ok, what):
    print(('  ok   ' if ok else '  BAD  ') + what, flush=True)
    if not ok: bad.append(what)
FRAME = "() => new Promise((r) => { let n = 0; const f = () => (++n > 2 ? r() : requestAnimationFrame(f)); f(); })"
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 960, 540, storage=save_at('dracula'), settings={'quality': os.environ.get('Q', 'medium'), 'viewDist': 112, 'monsters': True}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.debug.freeze = true; for (let i = 0; i < 3; i++) VOX.inv.add('sword_ruby', 1); }")
        st = lambda: pg.evaluate("() => JSON.parse(JSON.stringify(VOX.dracS))")
        async def snap(n, look=None):
            if not SHOTS: return
            if look: await pg.evaluate("([x, y, z]) => { const P = VOX.player, dx = x - P.pos.x, dy = y - P.pos.y - 1.5, dz = z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); P.camInit = false; VOX.debug.step(0.1); }", look)
            await pg.evaluate(FRAME); await pg.screenshot(path=f'{OUT}/castle_{n}.png')
        async def go(k, press=True, wait=0.4, dx=0, dz=0):
            r = await pg.evaluate("""([k, press, dx, dz]) => { const G = VOX, Q = G.drac, s = Q.spots.find((q) => q.k === k), P = G.player; if (!s) return ['no such place']; let best = null; for (let r = 0; r < 2.2 && !best; r += 0.3) for (let a = 0; a < 6.28; a += 0.52) { const x = s.at.x + dx + Math.sin(a) * r, z = s.at.z + dz + Math.cos(a) * r, f = G.world.floorBelow(x, s.at.y + 1.2, z, 3); if (f > 0 && Math.abs(f - s.at.y) < 1.6 && !P.colliding(x, f + 0.05, z) && Math.hypot(x - s.at.x, z - s.at.z) < s.r) { best = [x, f + 0.05, z]; break; } } if (!best) return ['nowhere to stand']; P.pos.set(...best); P.vel.set(0, 0, 0); P.camInit = false; G.debug.step(0.12); const pr = Q.prompt(P.pos), nr = Q.near(P.pos); const t = [pr.length ? pr[0][1] : '', nr ? nr.k : '', best.map((v) => +v.toFixed(1))]; if (press) { Q._press = 0; t.push(Q.interact(P.pos)); } return t; }""", [k, press, dx, dz])
            await pg.evaluate("([s]) => VOX.debug.step(s)", [wait]); return r
        blk = lambda c: pg.evaluate("([x, y, z]) => VOX.world.get(x, y, z)", c); step = lambda s: pg.evaluate("([s]) => VOX.debug.step(s)", [s])
        F = await pg.evaluate("() => VOX.world.castle.F")
        check(await pg.evaluate("() => !!VOX.drac && VOX.drac.spots.length > 30"), 'the adventure is there')
        check(await pg.evaluate("() => VOX.drac.guarded(120, 60, 97) && !VOX.combat.safeCell(120, 60, 97)"), 'the walls are under a spell')
        r = await go('horn', wait=1.4); print('      ', r); await snap('bridge', [150, F + 2, 106]); await step(2.2); s = await st(); check(s['w']['bridge'] == 1 and await blk([152, F - 1, 106]) != 0, 'horn: the drawbridge comes down')
        r = await go('hall', wait=0.3); check('Locked' in r[0], f'the great door is locked: {r[0]}')
        r = await go('welldown', wait=1.6); y = await pg.evaluate("() => VOX.player.pos.y"); check(y < 44, f'down the well (y {y:.1f})'); 
        await pg.evaluate("() => { const k = VOX.drac.keyM.position; VOX.player.pos.set(k.x + 1, 41.05, k.z); VOX.debug.step(0.1); }"); await snap('key', None); await step(0.6); s = await st(); check(s['w']['key'] == 1, 'the iron key')
        r = await go('arm_longsword', press=False); await snap('longsword', [138.5, 41, 123.6]); r = await go('arm_longsword'); print('      ', r); s = await st(); check(s['me']['arms'].get('longsword') == 1 and await pg.evaluate("() => VOX.inv.count('longsword')") == 1, 'the longsword in the tunnel')
        r = await go('wellup', wait=1.6); y = await pg.evaluate("() => VOX.player.pos.y"); check(y > F - 1, 'up again')
        r = await go('hall', wait=1.2); print('      ', r); await snap('door', [105, F + 2, 107]); await step(1.6); s = await st(); check(s['w']['hall'] == 1 and await blk([111, F, 107]) == 0, 'the great door opens')
        await pg.evaluate("([F]) => { const P = VOX.player; P.pos.set(109.3, F + 0.05, 107.5); VOX.debug.step(0.3); }", [F]); await snap('hall', [101, F + 2.4, 107.5])
        want = await pg.evaluate("() => VOX.drac.want")
        for i in range(3):
            for _ in range(3):
                s = await st()
                if s['w']['gate'] or s['w']['st'][i] == want[i]: break
                r = await go(f'stand{i}', wait=0.7)
            if i == 1: await snap('stands', [105, F + 2.2, 106])
        await step(1.6); await snap('gatelook'); await step(3.0); s = await st(); check(s['w']['gate'] == 1 and await blk([113, F, 97]) == 0, f'the candles open the library ({r[0]})')
        # the hall's guests wake up
        await pg.evaluate("([F]) => { const P = VOX.player; P.pos.set(106, F + 0.05, 107.5); VOX.health.hp = 20; VOX.debug.step(1.9); }", [F]); n = await pg.evaluate("() => VOX.monsters.list.filter((m) => m.def.vampire && m.alive).length"); await snap('guests', [103, F + 2, 105]); check(n == 3, f'three vampires drop from the ceiling ({n})')
        n = 0
        while n < 60 and await pg.evaluate("() => { VOX.health.hp = 20; VOX.debug.step(0.5); const m = VOX.monsters.list.find((q) => q.def.vampire && q.alive && !q.leaving); if (m) m.hurt(30, { from: VOX.player.pos, by: 'player' }); VOX.debug.step(0.15); return !!m; }"): n += 1
        check(n < 60, f'all three are beaten, after {n} hits (they turn into bats twice each)')
        await snap('puff'); await step(1.2); s = await st(); v = await pg.evaluate("() => VOX.drac.silverM.visible"); check(v or s['w']['silver'], 'the last one drops the silver key'); await pg.evaluate("() => { const k = VOX.drac.silverM.position; VOX.player.pos.set(k.x, VOX.world.castle.F + 0.05, k.z); VOX.debug.step(0.8); }"); s = await st(); check(s['w']['silver'] == 1, 'the silver key')
        r = await go('armoury', wait=3.2); s = await st(); check(s['w']['arm'] == 1 and await blk([118, F, 117]) == 0, f'the armoury ({r[0]})')
        for k in ['war_hammer', 'shield']: r = await go('arm_' + k); s = await st(); check(s['me']['arms'].get(k) == 1, f'{r[0]}')
        await pg.evaluate("([F]) => { const P = VOX.player; P.pos.set(119.5, F + 0.05, 122.4); VOX.debug.step(0.3); }", [F]); await snap('armoury', [115.4, F + 1.9, 124]); r = await go('star'); check('3 of 7' in r[0], f'the Morning Star waits: {r[0]}')
        for i in range(5):
            k = await pg.evaluate("([i]) => VOX.drac.books[i].k", [i])
            if k != 'bat': r = await go(f'book{i}', wait=1); s = await st(); check(not s['w']['shelf'], f'{r[0]}: wrong')
        await pg.evaluate("([F]) => { const P = VOX.player; P.pos.set(120.5, F + 0.05, 95.4); VOX.debug.step(0.3); }", [F]); await snap('library', [120.5, F + 2.6, 90]); i = await pg.evaluate("() => VOX.drac.books.findIndex((b) => b.k === 'bat')"); r = await go(f'book{i}', wait=1.3); await snap('shelf', [127, F + 1.5, 91]); await step(1.8); s = await st(); check(s['w']['shelf'] == 1 and await blk([127, F, 91]) == 0, f'{r[0]}: the shelf slides away')
        for h in range(5): r = await go('crank', wait=1.2 if h < 4 else 0.2); print('      ', r) if h == 0 else None
        s = await st(); check(s['w']['clock'] == 12, 'twelve o\'clock'); await step(3.4); await snap('noon', [133.5, F + 17, 90.5]); await step(4); t = await pg.evaluate("() => VOX.sky.time"); check(0.48 < t < 0.54, f'it is noon ({t:.2f})'); check(await blk([129, F + 17, 90]) == 0, 'the sun window is open')
        for i in range(3):
            for _ in range(6):
                s = await st()
                if not s['w']['m'][i]: break
                r = await go(f'mirror{i}', wait=0.9)
                if i == 0 and _ == 0: await snap('beam0', [133.5, F + 17.2, 90.5]); await snap('beamwrong', [130, F + 16, 91])
            print('      ', r)
            if i == 0: await pg.evaluate("([F]) => { const P = VOX.player; P.pos.set(140, F + 0.05, 106); VOX.debug.step(0.3); }", [F]); await snap('beam1', [128, F + 9, 104])
        await step(1.7); await snap('moonlook'); await step(4.4); s = await st(); check(s['w']['moon'] == 1 and await blk([114, F - 3, 102]) == 0, 'the moon stone opens the crypt'); await pg.evaluate("([F]) => { const P = VOX.player; P.pos.set(121, F + 0.05, 104); VOX.debug.step(0.3); }", [F]); await snap('moon', [115, F + 1.8, 103])
        for k in ['longbow', 'halberd', 'crossbow', 'flail']: r = await go('arm_' + k); s = await st(); check(s['me']['arms'].get(k) == 1, f'{r}')
        r = await go('star', wait=2.4); s = await st(); check(s['me']['star'] == 1, f'the Morning Star ({r[0]})'); await snap('star')
        for i in range(4): r = await go(f'cell{i}', wait=2.0); s = await st(); check(s['me']['cells'].get(str(i)) == 1, f'dungeon: {r[0]}')
        await pg.evaluate("() => { VOX.player.pos.set(126.5, 42.05, 95); VOX.debug.step(0.2); }"); await snap('dungeon', [122, 43, 89])
        await pg.evaluate("() => { VOX.player.pos.set(126, 42.05, 101); VOX.debug.step(0.3); }"); await snap('crypt', [126, 44.6, 113])
        r = await go('peek2', wait=1.2); await snap('peek', [119, 43.4, 110.5]); r = await go('organ', wait=0.5); print('      ', r); await snap('organ')
        # the Count: three rounds
        await pg.evaluate("() => { VOX.health.hp = 20; }"); r = await go('count', wait=1.2); print('      ', r); await snap('count_rise', [126, 44.6, 113]); check(await pg.evaluate("() => VOX.drac.fighting"), 'the Count wakes up'); await step(2.2); n = 0; modes = set()
        info = "() => { const b = VOX.drac.boss(); return b ? { st: VOX.state, mk: VOX.menuKind || '', mt: +b.mt.toFixed(1), r: b.round, m: b.mode, f: b.form, hp: b.hp, p: [b.pos.x, b.pos.y, b.pos.z].map((v) => +v.toFixed(1)), copies: VOX.monsters.list.filter((q) => q.type === 'count' && q.alive && q.copy).length } : null; }"
        shot = {}
        for tick in range(900):
            await pg.evaluate("() => { VOX.health.hp = 20; VOX.health.down = 0; VOX.health.invuln = 1; const P = VOX.player.pos; if (P.y < 41 || P.x < 118 || P.x > 133 || P.z < 100 || P.z > 114) P.set(126, 42.05, 106); VOX.debug.step(0.1); }"); q = await pg.evaluate(info)
            if not q: break
            key = f"{q['r']}{q['m']}"
            if key not in modes or tick % 60 == 0: modes.add(key); print('      ', tick, q)
            if key not in shot and q['m'] in ('wind', 'dash', 'tired', 'fly', 'swoopy', 'breathe', 'sunned', 'glide', 'end', 'throw'):
                shot[key] = 1
                await pg.evaluate("() => { const b = VOX.drac.boss(), P = VOX.player; if (!b) return; if (b.mode !== 'dash' && b.pos.distanceTo(P.pos) > 7) { const a = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z), x = b.pos.x + Math.sin(a) * 5, z = b.pos.z + Math.cos(a) * 5; if (!P.colliding(x, 42.1, z)) P.pos.set(x, 42.05, z); } }"); await snap(f'count_{key}', q['p'])
            if q['r'] == 2 and q['m'] == 'fly' and tick % 9 == 0:
                i = await pg.evaluate("() => { const b = VOX.drac.boss(); let k = 0, d = 99; VOX.drac.shafts.forEach((s, i) => { const e = Math.hypot(b.pos.x - s.s.x, b.pos.z - s.s.z); if (e < d && !(s.t > 0) && !(s.cd > 0)) { d = e; k = i; } }); return k; }"); await go(f'chain{i}', wait=0.1)
            if q['m'] in ('tired', 'sunned') or (q['r'] == 3 and q['m'] == 'glide' and q['copies'] == 0): await pg.evaluate("() => { const b = VOX.drac.boss(); if (b) b.hurt(13, { from: VOX.player.pos, by: 'player' }); }")
            elif q['r'] == 3 and q['m'] == 'glide' and tick % 7 == 0: await pg.evaluate("([t]) => { const L = VOX.monsters.list.filter((q) => q.type === 'count' && q.alive); const m = t % 2 ? L.find((q) => q.copy) : L.find((q) => !q.copy); if (m) m.hurt(9, { from: VOX.player.pos, by: 'player' }); }", [tick])
            n += 1
        check(n < 890, f'the Count is beaten after {n / 10:.0f} s'); print('       seen:', sorted(modes)); await step(1.0); await snap('victory'); await step(12); s = await st(); check(s['w']['count'] == 1 and s['w']['tower'] == 1, 'the tallest tower opens'); check(await pg.evaluate("() => VOX.inv.count('count_medal')") == 1, 'the medal'); check(not await pg.evaluate("() => VOX.drac.guarded(120, 60, 97)"), 'the spell on the walls is gone'); check(not await pg.evaluate("() => VOX.drac.countWorks"), 'he does not work yet today'); await pg.evaluate("() => { VOX.dayCount++; }"); check(await pg.evaluate("() => VOX.drac.countWorks"), 'the next day he runs the ghost train'); await step(0.3)
        # the black egg at the top of the tallest tower
        r = await pg.evaluate("() => { const G = VOX, C = G.world.castle, P = G.player; const y = G.world.floorBelow(C.egg.cx + 2, C.egg.floor + 1, C.egg.cz, 3); P.pos.set(C.egg.cx + 2, y + 0.05, C.egg.cz + 0.5); G.debug.step(0.4); return [y, G.dragons.prompt(P.pos).map((q) => q[1])]; }"); await snap('egg', [104.5, 78.2, 122.5]); check(any('dragon egg' in t for t in r[1]), f'the black egg hangs within reach {r}'); await pg.evaluate("() => VOX.dragons.interact(VOX.player.pos)"); await step(0.5); check(await pg.evaluate("() => VOX.inv.count('egg_balaur')") == 1, 'the black egg is yours')
        # save, load, and everything is as it was
        await pg.evaluate("() => VOX.save()"); s1 = await st(); sv = await pg.evaluate("() => JSON.parse(localStorage.getItem('voxlings_save_v1')).drac"); check(json.dumps(sv, sort_keys=True) == json.dumps(s1, sort_keys=True), 'it is all in the save')
        for e in errs[:8]: print(e[:500])
        check(not errs, 'no errors'); await b.close(); print('ALL GOOD' if not bad else f'{len(bad)} BAD: ' + '; '.join(bad)); sys.exit(1 if bad else 0)
asyncio.run(main())
