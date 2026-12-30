# The people of Transylvania on foot: the covrigi run against the clock, lost sheep, the hay cart over the covered bridge, hide and seek, the bear, flowers. Real keys only.
# python3 play_quests.py [run,sheep,cart,seek,bear,flowers,park]
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from kid import *
WHAT = sys.argv[1].split(',') if len(sys.argv) > 1 else ['run', 'sheep', 'cart', 'seek', 'bear', 'flowers', 'park']
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1100, 620, storage=save_at('dracula', time=0.36, seed=20261229, coins=60, drac={'w': {}, 'me': {'q': {'gift': 1, 'hi': 1}}}), settings={'quality': 'low', 'viewDist': 96, 'monsters': False, 'hints': True}); await cont(pg); k = Kid(pg, 'kq'); await k.start(); await k.ev("() => { VOX.spawner.enabled = false; VOX.spawner.clearWild(); }"); q = lambda: k.ev("() => JSON.parse(JSON.stringify(VOX.dracS.me.q))"); day = lambda: k.ev("() => { VOX.sky.time = 0.36; VOX.weather.force('clear'); }")
        async def need(cond, what):
            print(('  ok   ' if cond else '  BAD  ') + what)
            if not cond: k.bad.append(what)
        aim = lambda: k.ev("() => { const a = VOX.folk.now; return a && { x: a.x, z: a.z, y: VOX.world.groundAt(Math.floor(a.x), Math.floor(a.z)) + 1 }; }")
        async def follow(what, near=2.2, mx=120, run=False, stop=None):
            a = await aim()
            if not a: print('  BAD  no golden light for', what); k.bad.append(f'no light: {what}'); return False
            return await k.walk(what, a['x'], a['y'], a['z'], mx, near, run)
        if 'run' in WHAT:
            print('--- the covrigi run'); await k.talk('radu', 200); await k.tap('Covrigi run', 0.5); mx = await k.ev("() => VOX.folk.run && VOX.folk.run.max")
            for i in range(4):
                if not await k.ev("() => !!VOX.folk.run"): break
                await follow(f'door {i + 1}', 2.0, 60, True); print('       ', await k.ev("() => VOX.folk.run ? [VOX.folk.run.i, +VOX.folk.run.t.toFixed(1), VOX.folk.run.max] : 'over'")); await k.step(0.2)
            await k.step(1); s = await q(); await need(s.get('bake') == 3, f"all four doors in {s.get('bakeT')} of {mx} s (sprinting)"); await k.shot('run')
        if 'sheep' in WHAT:
            await day(); print('--- three lost sheep'); await k.talk('toma', 200); await k.tap('find them', 0.5)
            for i in range(3):
                await follow(f'lost sheep {i + 1}', 2.4, 160); await k.step(0.5); n = await k.ev("() => { const a = VOX.animals.list.filter((s) => s.lost !== undefined).sort((a, b) => a.pos.distanceTo(VOX.player.pos) - b.pos.distanceTo(VOX.player.pos))[0]; return a && { x: a.pos.x, y: a.pos.y, z: a.pos.z, led: !!a.led, d: a.pos.distanceTo(VOX.player.pos) }; }"); print('       ', n)
                if n and not n['led']: await k.walk('up to the sheep', n['x'], n['y'], n['z'], 20, 1.6); await k.ev("([x, z]) => { KID.face(x, z); KID.step(0.2); }", [n['x'], n['z']]); print('       E:', await k.ev("() => KID.prompt()")); await k.ev("() => KID.press('KeyE')"); await k.step(0.5)
                await k.shot(f'sheep{i}'); f = await k.ev("() => { const F = VOX.world.romVillage.fold; return { x: F.x, z: F.z, y: VOX.world.groundAt(F.x, F.z) + 1 }; }"); await k.walk('the fold', f['x'], f['y'], f['z'], 160, 6); await k.step(5); print('        home:', await k.ev("() => VOX.folk.homeN"))
            s = await q(); await need(s.get('sheep') == 2, 'all three are home'); await k.talk('toma', 100); await k.tap('Thank you', 1); s = await q(); await need(s.get('sheep') == 3, 'Toma is happy')
        if 'cart' in WHAT:
            await day(); print('--- the hay cart'); await k.talk('ion', 220); await k.tap('Of course', 0.5); c = await k.ev("() => { const a = VOX.animals.list.filter((s) => s.type === 'cart').sort((a, b) => a.pos.distanceTo(VOX.player.pos) - b.pos.distanceTo(VOX.player.pos))[0]; return a && { x: a.pos.x, y: a.pos.y, z: a.pos.z }; }"); print('        nearest cart', c)
            if c:
                await k.walk('the cart', c['x'], c['y'], c['z'], 90, 2.4); await k.ev("([x, z]) => { KID.face(x, z); KID.step(0.2); }", [c['x'], c['z']]); await k.e(0.6); r = await k.ev("() => VOX.riding && VOX.riding.type"); await need(r == 'cart', f'on the cart ({r})')
                # drive it: W and steer, along the way a walker would take (roads and the covered bridge)
                d = await k.ev("""() => { const G = VOX, P = G.player, w = G.world, path = [[P.pos.x, P.pos.z], [168, 240.5], [150, 240.5], [127, 240.5], [124.5, 244], [124.5, 258], [122, 263.5], [105, 264], [88, 264], [78, 262], [70, 262], [62, 262]].map(([x, z]) => ({ x, z })); const keys = G.input.keys; let i = 1, t = 0, still = 0, stuck = 0, lx = P.pos.x, lz = P.pos.z; keys.add('KeyW'); while (t < 150 && G.riding && G.dracS.me.q.carter === 1) { while (i < path.length - 1 && Math.hypot(path[i].x - P.pos.x, path[i].z - P.pos.z) < 3.2) i++; const q = path[i]; P.yaw = Math.atan2(q.x - P.pos.x, q.z - P.pos.z) + Math.PI; KID.step(0.1); t += 0.1; const m = Math.hypot(P.pos.x - lx, P.pos.z - lz); lx = P.pos.x; lz = P.pos.z; still = m < 0.04 ? still + 0.1 : 0; if (still > 2) { stuck++; still = 0; keys.delete('KeyW'); keys.add('KeyS'); KID.step(1); keys.delete('KeyS'); keys.add('KeyW'); if (stuck > 5) break; } } keys.delete('KeyW'); return { t: +t.toFixed(1), stuck, q: G.dracS.me.q.carter, at: P.pos.toArray().map(Math.round), left: path.length - i, riding: !!G.riding }; }"""); await k.notes(); print('       ', d); await need(isinstance(d, dict) and d['q'] == 2, 'the hay is delivered'); await k.shot('cart'); await k.ev("() => { if (VOX.riding) VOX.vehicles.dismount(true); KID.step(0.5); }"); await k.talk('ion', 260); await k.tap('horseshoes', 1); s = await q(); await need(s.get('carter') == 3, 'lucky horseshoes')
        if 'seek' in WHAT:
            await day(); print('--- hide and seek'); await k.talk('ana', 200); await k.tap('Hide and seek', 0.5)
            for _ in range(6):
                n = await k.ev("() => { const S = VOX.folk.seek; return S && { x: S.n.pos.x, y: S.n.pos.y, z: S.n.pos.z }; }")
                if not n: break
                await k.walk('Luca', n['x'], n['y'], n['z'], 60, 1.8); await k.step(1)
            await k.shot('seek'); s = await q(); await need(s.get('kids') == 3, f"found Luca ({s.get('kidsT')})"); await k.step(6)
        if 'bear' in WHAT:
            await day(); print('--- the bear'); await k.talk('gheorghe', 220); await k.tap('talk to the bear', 0.5); print('        holds', await k.ev("() => VOX.inv.selected()")); await follow('the wood of the bear', 9, 200)
            for _ in range(8):
                n = await k.ev("() => { const a = VOX.animals.list.find((s) => s.type === 'bear'); return a && { x: a.pos.x, y: a.pos.y, z: a.pos.z, d: +a.pos.distanceTo(VOX.player.pos).toFixed(1) }; }")
                if not n: await k.step(2); continue
                await k.walk(f"the bear ({n['d']} away)", n['x'], n['y'], n['z'], 40, 2.2); n = await k.ev("() => { const a = VOX.animals.list.find((s) => s.type === 'bear'); KID.face(a.pos.x, a.pos.z); VOX.player.pitch = -0.15; KID.step(0.15); return KID.prompt(); }"); print('        E:', n); await k.ev("() => KID.press('KeyE')"); await k.step(0.8); s = await q()
                if s.get('bee') == 2: break
            await k.shot('bear'); await need(s.get('bee') == 2, 'the bear gives the pot back'); await k.talk('gheorghe', 220); await k.tap('thank you', 1); s = await q(); await need(s.get('bee') == 3, 'honey cake')
        if 'park' in WHAT:
            await day(); print('--- every ride, on foot from one to the next'); L = await k.ev("() => VOX.rides.list.filter((r) => r.key !== 'train' && !r.key.startsWith('kit_')).map((r) => { const a = Array.isArray(r.at) ? r.at[0] : r.at; return { k: r.key, n: r.name, x: a.x, y: a.y, z: a.z }; })")
            for r in L:
                if not await k.walk(r['n'], r['x'], r['y'], r['z'], 220, 0.9): continue
                pr = await k.ev("() => KID.prompt()"); await k.ev("() => KID.press('KeyE')"); await k.step(1.4); on = await k.ev("() => VOX.rides.now && VOX.rides.now.key"); print('       ', pr, '->', on)
                if on != r['k']: k.bad.append(f"{r['n']}: {pr} -> {on}"); print('  BAD  not on it'); await k.ev("() => { VOX.ui.closePanels(); VOX.state = 'play'; if (VOX.rides.now) VOX.rides.off(); KID.step(0.4); }"); continue
                await k.ev("() => { VOX.rides.off(); KID.step(1.2); }")
        print('errors', errs[:4]); k.bad += errs[:3]; bad = k.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
