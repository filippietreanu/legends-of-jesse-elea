# Every island: start, ride, fly, fight, night time with monsters on. Any error in the page fails it.   usage: python3 test_sweep.py [themes] [quality]
from common import *
THEMES = sys.argv[1].split(',') if len(sys.argv) > 1 else ['classic', 'xmas', 'lava', 'norse', 'egypt', 'dino', 'dracula']; Q = sys.argv[2] if len(sys.argv) > 2 else 'low'
async def one(b, th, ok):
    pg, errs = await page(b, 900, 500, touch=True, settings={'monsters': True, 'quality': Q}); t0 = time.time(); await new_game(pg, th)
    r = await pg.evaluate("""() => { const G = VOX, w = G.world; const k = {}; for (const s of w.sites || []) k[s.k || s.type] = (k[s.k || s.type] || 0) + 1; return { sites: k, egg: G.dragons && G.dragons.isleEgg ? G.dragons.isleEgg.kind : null, rings: G.portals.plan.rings.map((q) => q.to).join(','), animals: G.animals.list.length, made: !!(w.castle && w.romVillage && w.park && w.stations) }; }"""); ok(f'{th}: everything is on the island', len(r['rings']) > 3 and (r['sites'] or r['made']), json.dumps(r))
    h = await pg.evaluate("""async () => { const G = VOX, P = G.player.pos; const a = G.debug.animal('horse', P.x + 2, P.y, P.z); a.color = 3; a.build(); a.interact(); const was = G.riding && G.riding.type; const at = G.player.pos.clone(); G.debug.step(3); G.vehicles.dismount(true); return was; }"""); ok(f'{th}: a horse to ride', bool(h), h)
    d = await pg.evaluate("""() => { const G = VOX; const d = G.debug.giveDragon({ color: 'frost', runes: ['rune_storm', 'rune_light'] }); G.player.pos.set(d.pos.x + 1, d.pos.y, d.pos.z); G.vehicles.mount(d); return G.riding === d; }"""); ok(f'{th}: a dragon to fly', d)
    await pg.evaluate("() => { const i = VOX.input || {}; }"); await pg.keyboard.down('Space'); await pg.evaluate("() => VOX.debug.step(5)"); await pg.keyboard.up('Space'); await pg.evaluate("() => { VOX.vehicles.dismount(true); VOX.daredT = 1e9; /* (no wild Voxling starts a battle in the middle of this) */ VOX.sky.time = 0.9; VOX.health.hp = VOX.health.max || 10; if (VOX.world.dracula) { /* (vampires keep away from the village, the park and the camp) */ const w = VOX.world, x = 100, z = 170; VOX.player.pos.set(x, w.groundAt(x, z) + 1.05, z); } }"); await pg.wait_for_timeout(1500)
    m = await pg.evaluate("() => { let most = 0; for (let i = 0; i < 40; i++) { VOX.health.hp = VOX.health.max || 10; VOX.debug.step(3); most = Math.max(most, VOX.monsters.list.length); if (VOX.state !== 'play') break; } return most; }"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("() => { VOX.save(); return { state: VOX.state, monsters: VOX.monsters.list.length, animals: VOX.animals.list.length, saved: !!localStorage.getItem('voxlings_save_v1') }; }"); ok(f'{th}: a night with monsters', m > 0 and r['saved'] and r['state'] in ('play', 'battle', 'dead', 'menu', 'dialog'), json.dumps(r)); ok(f'{th}: no errors ({round(time.time() - t0)} s)', not errs, errs[:4]); await pg.context.close()
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p)
        for th in THEMES: await one(b, th, ok)
        bad = ok.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
