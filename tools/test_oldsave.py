# A real save made with an older release (builds on two islands, coins, a team) must open in this version with everything in it,
# look the same after a reload, and sailing between the islands must keep it all.   usage: python3 test_oldsave.py [commit]
from common import *
import subprocess
COMMIT = sys.argv[1] if len(sys.argv) > 1 else '052805f'; OLDF = os.path.join(OUT, f'old_{COMMIT}.html')
if not os.path.exists(OLDF): open(OLDF, 'wb').write(subprocess.check_output(['git', 'show', f'{COMMIT}:index.html'], cwd=HERE))
BUILD = """() => { const G = VOX, C = G.world.camp, w = G.world; const out = [];
  for (let i = 0; i < 6; i++) { const x = Math.floor(C.x) + 8 + i * 3, z = Math.floor(C.z) + 6; const gy = w.groundAt(x, z); for (let y = gy + 1; y <= gy + 4; y++) w.setBlock(x, y, z, 3); out.push([x, gy + 4, z]); }
  for (let dx = 0; dx < 20; dx++) for (let dz = 0; dz < 20; dz++) { const x = Math.floor(C.x) - 30 + dx, z = Math.floor(C.z) - 30 + dz; const gy = w.groundAt(x, z); w.setBlock(x, gy + 1, z, 20); }
  return out; }"""
AT = "(pts) => pts.map(([x, y, z]) => VOX.world.get(x, y, z)).join()"
SITES = "() => (VOX.world.extras ? VOX.world.extras.sites.map((s) => s.k + '@' + s.x + ',' + s.z).join(' ') : 'none')"
WHAT = """() => { VOX.save(); const s = JSON.parse(localStorage.getItem('voxlings_save_v1')); const drop = ['savedAt', 'v', 'pos', 'yaw', 'time', 'playtime', 'pets', 'hp', 'pitch', 'isles', 'edits', 'extras', 'quests', 'daily', 'stats', 'player', 'dragons', 'dragon']; const o = {}; for (const k in s) if (!drop.includes(k)) o[k] = s[k]; return JSON.parse(JSON.stringify({ keys: o, isles: Object.keys(s.isles || {}), edits: s.edits && s.edits.length, pets: s.pets || null })); }"""
SAIL = "([t]) => VOX.world.theme === t && document.getElementById('loading').classList.contains('hidden') && VOX.state === 'play'"
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 900, 500, touch=True); old = 'file://' + OLDF
        await new_game(pg, 'classic', url=old); pts = await pg.evaluate(BUILD)
        await pg.evaluate("() => { const G = VOX; G.coins = 321; if (G.debug.giveDragon) G.debug.giveDragon({ color: 'frost', runes: ['rune_storm'] }); G.save(); }")
        await pg.evaluate("() => { VOX.debug.travel('egypt'); }"); await until(pg, SAIL, 600, ['egypt']); await pg.wait_for_timeout(2500); a = await pg.evaluate(WHAT); s0 = await pg.evaluate(SITES)
        print('made with the old version:', json.dumps(a)[:600])
        await cont(pg); b1 = await pg.evaluate(WHAT); ok('opens on the same island with the same coins', await pg.evaluate("() => VOX.world.theme === 'egypt' && VOX.coins === 321 && VOX.heroName === 'Jesse'"))
        lost = [k for k in a['keys'] if k not in b1['keys']]; ok('nothing is missing from the save', not lost, lost); diff = [k for k in a['keys'] if k in b1['keys'] and a['keys'][k] != b1['keys'][k]]; print('     changed:', {k: [str(a['keys'][k])[:120], str(b1['keys'][k])[:120]] for k in diff})
        ok('the pets and the dragon came too', 'frost' in json.dumps(b1['pets']) and 'rune_storm' in json.dumps(b1['pets']), json.dumps(b1['pets'])[:400]); ok('castles and villages stand where they were', await pg.evaluate(SITES) == s0)
        await pg.evaluate("() => { VOX.debug.travel('classic'); }"); await until(pg, SAIL, 600, ['classic']); await pg.wait_for_timeout(2500); ok('the builds on the first island are all there', await pg.evaluate(AT, pts) == ','.join(['3'] * 6)); n = await pg.evaluate("() => VOX.world.serializeEdits().length / 2"); ok('every changed block', n >= 400, n)
        c1 = await pg.evaluate(SITES); await pg.evaluate("() => VOX.save()"); await cont(pg); ok('the same after closing and opening', await pg.evaluate(SITES) == c1 and await pg.evaluate(AT, pts) == ','.join(['3'] * 6) and await pg.evaluate("() => VOX.coins") == 321)
        bad = ok.done(errs); await b.close(); return bad
sys.exit(asyncio.run(main()))
