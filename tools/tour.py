# Round the world with real taps: Menu, Sail, a card, who comes along, on all seven islands and home again. What you built at home must still be there.
#   usage: python3 tour.py [phone|desk]
from common import *
MODE = sys.argv[1] if len(sys.argv) > 1 else 'phone'; TOUCH = MODE == 'phone'
async def tap(pg, rx, sel='button, .ptile, .mcard button'):
    return await pg.evaluate("([rx, sel]) => { const e = [...document.querySelectorAll(sel)].find((q) => new RegExp(rx, 'i').test(q.textContent) && q.offsetParent && !q.disabled); if (!e) return null; e.click(); return e.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60); }", [rx, sel])
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 844 if TOUCH else 1280, 390 if TOUCH else 720, touch=TOUCH, storage=save_at('classic', time=0.42, coins=77), settings={'quality': 'low', 'viewDist': 80, 'monsters': True}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); }")
        spot = await pg.evaluate("() => { const G = VOX, w = G.world, P = G.player.pos, x = Math.floor(P.x) + 4, z = Math.floor(P.z) + 3, y = w.groundAt(x, z) + 1; w.setBlock(x, y, z, 18); w.setBlock(x, y + 1, z, 22); G.inv.add('ruby', 7); G.debug.giveDragon({ color: 'frost', stage: 2, bond: 300, name: 'Icy' }); return [x, y, z]; }"); await pg.wait_for_timeout(500)
        for th in ['xmas', 'lava', 'norse', 'egypt', 'dino', 'dracula', 'classic']:
            await pg.evaluate("() => { VOX.daredT = 1e9; if (VOX.state !== 'play') VOX.closeMenus(); if (VOX.riding) VOX.vehicles.dismount(true); VOX.health.hp = 20; }"); await pg.wait_for_timeout(300)
            if TOUCH: await pg.evaluate("() => { const b = [...document.querySelectorAll('#tbtns button, #top button')].find((q) => /menu|pause/i.test((q.id || '') + (q.title || '') + (q.getAttribute('aria-label') || '') + (q.dataset.hub || ''))); b && b.click(); if (VOX.state === 'play') VOX.openMenu ? null : null; }")
            if await pg.evaluate("() => VOX.state") == 'play': await pg.evaluate("() => { if (document.pointerLockElement) document.exitPointerLock(); }"); await until(pg, "() => !VOX.input.locked", 10); await pg.keyboard.press('Escape')
            await until(pg, "() => VOX.state === 'menu'", 10); await pg.wait_for_timeout(300); s = await tap(pg, 'sail to', '#hub button, #hub .ptile, #pause button, #pause .ptile'); await until(pg, "() => { const m = document.getElementById('mapsel'); return m && !m.classList.contains('hidden'); }", 15); await pg.wait_for_timeout(300)
            if th == 'dracula': await pg.screenshot(path=out(f'tour_{MODE}_cards'))
            c = await pg.evaluate("([t]) => { const e = document.querySelector('.mcard[data-t=\"' + t + '\"] button'); if (!e) return null; e.click(); return true; }", [th]); t0 = time.time()
            for _ in range(500): # who comes along, then the voyage
                r = await pg.evaluate("([t]) => { const go = document.getElementById('cp-go'); if (go && go.offsetParent) { go.click(); return 'picker'; } return VOX.world && VOX.world.theme === t && VOX.state === 'play' && document.getElementById('loading').classList.contains('hidden') ? 'there' : VOX.state; }", [th])
                if r == 'there': break
                await pg.wait_for_timeout(300)
            secs = time.time() - t0; await pg.wait_for_timeout(2500); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.daredT = 1e9; }")
            q = await pg.evaluate("""() => { const G = VOX, P = G.player, w = G.world; const f = w.floorBelow(P.pos.x, P.pos.y + 0.6, P.pos.z, 6); G.debug.step(2); const pets = G.pets.list.filter((x) => x.with).map((x) => [x.name || x.kind, +x.pos.distanceTo(P.pos).toFixed(0)]); return { theme: w.theme, state: G.state, floor: f > 0 ? +(P.pos.y - f).toFixed(1) : null, water: P.inWater, pets, ruby: G.inv.count('ruby'), sky: G.skyPark ? G.skyPark.list.map((v) => v.type).join(',') : '', ppl: G.rangers.list.length, eggs: Object.keys(G.dragonEggs || {}).length, coins: G.coins, seed: w.seed, map: document.getElementById('biome-label').textContent }; }"""); await pg.screenshot(path=out(f'tour_{MODE}_{th}'))
            ok(f'{th}: arrived in {secs:.0f} s, standing, with friends and things', bool(s) and bool(c) and q['theme'] == th and q['state'] in ('play', 'menu') and q['floor'] is not None and abs(q['floor']) < 1.2 and not q['water'] and len(q['pets']) >= 2 and max(d for _, d in q['pets']) < 30 and q['ruby'] == 7 and 'jet' in q['sky'], json.dumps(q)); ok(f'{th}: no errors', not errs, errs[:3]); errs.clear()
        r = await pg.evaluate("([x, y, z]) => [VOX.world.get(x, y, z), VOX.world.get(x, y + 1, z)]", spot); ok('home again: what you built is still there', r == [18, 22], r); bad = ok.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
