# Dracula's castle on foot, like a child would do it: from the camp over the bridge, every puzzle, real fights with a real weapon, up the tallest tower.
# python3 play_castle.py [seed]
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from kid import *
MORE = r"""() => { const G = VOX, K = KID; K.spot = (k) => { const s = G.drac.spots.find((q) => q.k === k); if (!s) return null; const w = G.world, P = G.player; for (let r = 0; r < 2.4; r += 0.3) for (let a = 0; a < 6.28; a += 0.52) { const x = s.at.x + Math.sin(a) * r, z = s.at.z + Math.cos(a) * r, f = w.floorBelow(x, s.at.y + 1.2, z, 3); if (f > 0 && Math.abs(f - s.at.y) < 1.6 && !P.colliding(x, f + 0.05, z) && Math.hypot(x - s.at.x, z - s.at.z) < s.r * 0.8) return { x, y: f, z, sx: s.at.x, sz: s.at.z, on: s.on(), text: s.text() }; } return null; };
  K.hero = () => { const h = G.health; return [+(h.hp).toFixed(1), h.max || 20, h.down || 0]; };
  // a fight: turn to the nearest monster, walk up to it, swing about twice a second; jumps now and then
  K.fight = (max, rx) => { const P = G.player, keys = G.input.keys; let t = 0, sw = 0, low = 99, ko = 0; const h0 = G.health.hp; while (t < max) { const L = G.monsters.list.filter((m) => m.alive && !m.leaving && (!rx || new RegExp(rx).test(m.type)) && Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z) < 26 && Math.abs(m.pos.y - P.pos.y) < 9); if (!L.length) { K.step(0.3); t += 0.3; if (!G.monsters.list.some((m) => m.alive && !m.leaving && (!rx || new RegExp(rx).test(m.type)))) break; continue; } L.sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos)); const m = L[0], dx = m.pos.x - P.pos.x, dz = m.pos.z - P.pos.z, dy = m.pos.y + m.height * 0.5 - P.pos.y - 1.5, d = Math.hypot(dx, dz); P.yaw = Math.atan2(dx, dz) + Math.PI; P.pitch = Math.atan2(dy, Math.max(0.5, d)); if (d > 2) keys.add('KeyW'); else keys.delete('KeyW'); sw -= 0.05; if (d < 3.6 && sw <= 0) { G.input.clicked[0] = true; sw = 0.5; } K.step(0.05); t += 0.05; low = Math.min(low, G.health.hp); { const b = G.drac.boss && G.drac.boss(); if (b) { const q = b.round + b.mode; if (q !== K.bm) { K.bm = q; if (b.mode === 'turn' || b.mode === 'end' || b.mode === 'sunned') K.note(`the Count: round ${b.round} ${b.mode}, he has ${Math.round(b.hp)}, you have ${Math.round(G.health.hp)}`); } } } if (G.health.down) { ko++; break; } if (G.state !== 'play') break; } keys.delete('KeyW'); P.pitch = 0; return { t: +t.toFixed(1), hp: [h0, +low.toFixed(1), +G.health.hp.toFixed(1)], ko, state: G.state, left: G.monsters.list.filter((m) => m.alive && (!rx || new RegExp(rx).test(m.type))).length }; };
  K.hold = (k) => { G.inv.assign && G.inv.assign(k); const i = (G.inv.hotbar || G.inv.slots || []).indexOf(k); if (i >= 0) { if (G.inv.sel !== undefined) G.inv.sel = i; if (G.inv.select) G.inv.select(i); } return G.inv.selected(); };
}"""
async def main():
    async with async_playwright() as p:
        seed = sys.argv[1] if len(sys.argv) > 1 else '20261229'; b = await browser(p); pg, errs = await page(b, 1100, 620, storage=save_at('dracula', time=0.4, seed=int(seed)), settings={'quality': 'low', 'viewDist': 96, 'monsters': True, 'hints': True}); await cont(pg); k = Kid(pg, 'kc'); await k.start(); await pg.evaluate(MORE); st = lambda: pg.evaluate("() => JSON.parse(JSON.stringify(VOX.dracS))"); clock = lambda: pg.evaluate("() => Math.round(KID.clock)")
        async def go(key, what=None, wait=0.6, press=True, mx=120, near=0.9):
            s = await k.ev("([q]) => KID.spot(q)", [key])
            if not s: print('  BAD  no such place', key); k.bad.append(key); return None
            ok = await k.walk(what or key, s['x'], s['y'], s['z'], mx, near); await k.ev("([x, z]) => { KID.face(x, z); KID.step(0.2); }", [s['sx'], s['sz']]); pr = await k.ev("() => KID.prompt()")
            if not press: return pr
            print('       E:', pr); await k.ev("() => KID.press('KeyE')"); await k.step(wait); return pr
        async def need(cond, what):
            print(('  ok   ' if cond else '  BAD  ') + what)
            if not cond: k.bad.append(what)
        for q in ('sword_wood', 'health_potion'): await k.ev("([q]) => VOX.inv.add(q, 3)", [q])
        await k.ev("() => KID.hold('sword_wood')"); F = await k.ev("() => VOX.world.castle.F")
        print('--- to the castle'); await go('horn', 'the horn', 3.5, mx=200); await k.shot('1_bridge'); s = await st(); await need(s['w']['bridge'] == 1, f'the bridge is down ({await clock()} s)')
        print('--- the yard'); await go('hall', 'the great door', 0.6); await go('welldown', 'the well', 2); y = await k.ev("() => VOX.player.pos.y"); await need(y < 44, f'down the well {y:.1f}'); await k.shot('2_well')
        km = await k.ev("() => VOX.drac.keyM.position.toArray()"); await k.walk('the key', km[0], 41, km[2], 40, 0.8); await k.step(0.6); s = await st(); await need(s['w']['key'] == 1, 'the iron key'); await go('arm_longsword', 'the longsword', 1); s = await st(); await need(s['me']['arms'].get('longsword') == 1, 'the longsword'); print('       holds', await k.ev("() => KID.hold('longsword')")); await k.shot('3_longsword')
        await go('wellup', 'back up', 2); await go('hall', 'the great door', 3); s = await st(); await need(s['w']['hall'] == 1, f'the great door opens ({await clock()} s)'); await k.shot('4_hall')
        print('--- the candles'); want = await k.ev("() => VOX.drac.want")
        for i in range(3):
            for _ in range(3):
                s = await st()
                if s['w']['gate'] or s['w']['st'][i] == want[i]: break
                await go(f'stand{i}', f'candle stand {i + 1}', 0.8)
        await k.step(4.5); s = await st(); await need(s['w']['gate'] == 1, f'the library gate ({await clock()} s)')
        print('--- the guests'); await k.walk('the middle of the hall', 106, F, 107.5, 30); await k.step(1.6); await k.shot('5_guests'); r = await k.ev("() => KID.fight(90, 'vampire')"); await k.notes(); print('       fight', r, await k.ev("() => KID.hero()")); await need(r['left'] == 0 and not r['ko'], f"three vampires beaten in {r['t']} s"); await k.step(1.5)
        sm = await k.ev("() => VOX.drac.silverM.visible && VOX.drac.silverM.position.toArray()")
        if sm: await k.walk('the silver key', sm[0], F, sm[2], 30, 0.7); await k.step(0.8)
        s = await st(); await need(s['w']['silver'] == 1, 'the silver key'); await go('armoury', 'the armoury door', 3.2); await go('arm_war_hammer', 'the war hammer', 0.8); await go('arm_shield', 'the shield', 0.8); await k.shot('6_armoury'); s = await st(); await need(s['w']['arm'] == 1 and s['me']['arms'].get('shield') == 1, f'the armoury ({await clock()} s)')
        print('--- the library'); i = await k.ev("() => VOX.drac.books.findIndex((b) => b.k !== 'bat')"); await go(f'book{i}', 'a wrong book', 1); i = await k.ev("() => VOX.drac.books.findIndex((b) => b.k === 'bat')"); await go(f'book{i}', 'the bat book', 3); s = await st(); await need(s['w']['shelf'] == 1, f'the shelf slides away ({await clock()} s)')
        print('--- the clock tower'); await go('crank', 'the clock', 1.2)
        for _ in range(5):
            s = await st()
            if s['w']['clock'] == 12: break
            print('       E:', await k.ev("() => KID.prompt()")); await k.ev("() => KID.press('KeyE')"); await k.step(1.2)
        await k.step(7); s = await st(); await need(s['w']['clock'] == 12, f'noon ({await clock()} s)'); await k.shot('7_clock')
        for i in range(3):
            for _ in range(8):
                s = await st()
                if not s['w']['m'][i]: break
                await go(f'mirror{i}', f'mirror {i + 1}', 1.0)
            await k.shot(f'8_mirror{i}')
        await k.step(6); s = await st(); await need(s['w']['moon'] == 1, f'the crypt is open ({await clock()} s)')
        print('--- below'); 
        for q in ('longbow', 'halberd', 'crossbow', 'flail'): await go('arm_' + q, q, 0.8)
        await go('star', 'the Morning Star', 2.6); s = await st(); await need(s['me']['star'] == 1, f'the Morning Star ({await clock()} s)'); print('       holds', await k.ev("() => KID.hold('morning_star')"))
        for i in range(4): await go(f'cell{i}', f'cell {i + 1}', 2)
        print('--- the Count'); await k.ev("() => { VOX.health.hp = VOX.health.max || 20; }"); await go('count', 'the coffin', 3.2); await k.shot('9_count'); tot = 0; ko = 0
        for _ in range(40):
            r = await k.ev("() => KID.fight(5, 'count')"); rd = await k.ev("() => { const b = VOX.drac.boss(); return b ? [b.round, b.mode] : null; }")
            if rd and rd[0] == 2 and rd[1] in ('fly', 'swoopy', 'breathe'):
                c = await k.ev("() => { const b = VOX.drac.boss(), P = VOX.player.pos; let k = -1, d = 99; VOX.drac.shafts.forEach((s, i) => { const e = Math.hypot(P.x - s.s.x, P.z - s.s.z); if (e < d && !(s.t > 0) && !(s.cd > 0)) { d = e; k = i; } }); return k; }")
                if c >= 0: await go(f'chain{c}', f'chain {c + 1}', 0.3, mx=8)
            await k.notes(); tot += r['t']; i = await k.ev("() => { const b = VOX.drac.boss(); return b && [b.round, b.mode, Math.round(b.hp)]; }"); print('       ', round(tot), 's', r['hp'], i, 'KO' if r['ko'] else '')
            if r['ko']:
                ko += 1; await pg.wait_for_timeout(6000); await k.step(8); print('       back at', await k.ev("() => VOX.player.pos.toArray().map(Math.round)"), await k.ev("() => VOX.state")); await go('count', 'the coffin again', 3.2, mx=300)
            if not i or i[1] == 'end': break
        await k.step(12); s = await st(); await need(s['w']['count'] == 1, f'the Count is beaten after {tot:.0f} s, knocked out {ko}x ({await clock()} s)'); await k.shot('10_after')
        print('--- the tallest tower'); e = await k.ev("() => VOX.dragons.isleEgg.pos.toArray()"); y = await k.ev("([x, y, z]) => VOX.world.floorBelow(x + 1.2, y - 1, z, 9)", e); await k.walk('the black egg', e[0] + 1.2, y, e[2], 160, 1.4); pr = await k.ev("() => KID.prompt()"); print('       E:', pr); await k.ev("() => KID.press('KeyE')"); await k.step(1); await k.shot('11_egg'); await need(await k.ev("() => VOX.inv.count('egg_balaur')") == 1, f'the black egg is yours ({await clock()} s, stuck {await k.ev("() => KID.stuck")}x on the way)')
        print('errors', errs[:4]); k.bad += errs[:3]; bad = k.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
