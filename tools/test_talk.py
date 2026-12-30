# Who does E mean? Somebody in front of you, with a wild Voxling behind them, beside them or in between.
from common import *
JS = """([who, dist, side, near]) => { const G = VOX, P = G.player, n = G.folk.who(who), S = G.spawner; for (const c of [...S.list]) if (c.wild) S.remove(c); S.enabled = false; G.daredT = 1e9; P.pos.set(n.pos.x + Math.sin(n.yaw || 0) * 2.6, n.pos.y + 0.05, n.pos.z + Math.cos(n.yaw || 0) * 2.6); P.vel.set(0, 0, 0); const dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, L = Math.hypot(dx, dz) || 1; P.yaw = Math.atan2(-dx, -dz); P.pitch = -0.1; P.camInit = false; G.debug.step(0.2);
  const k = near ? 0.45 : dist; const c = S.spawnAt('covrigel', P.pos.clone().set(P.pos.x + dx * k + (-dz / L) * side, P.pos.y, P.pos.z + dz * k + (dx / L) * side), { level: 3 }); c.calm = 99; c.busy = false; c.state = 'idle'; c.timer = 99; G.debug.step(0.1); const pr = [...document.querySelectorAll('#prompt .key')].map((e) => e.textContent.trim().replace(/\\s+/g, ' ')); const t = G.debug.target(); G.input.pressed.add('KeyE'); G.debug.step(0.1); const r = { pr, target: !!t, st: G.state, win: G.menuKind }; if (G.state !== 'play') { G.closeMenus(); G.debug.step(0.2); } S.remove(c); return r; }"""
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 900, 520, storage=save_at('dracula', time=0.42), settings={'quality': 'low', 'viewDist': 64, 'monsters': False}); await cont(pg); await pg.evaluate("() => { VOX.debug.freeze = true; VOX.weather.force('clear'); for (const x of VOX.pets.list) x.with = false; }")
        for who in ('andrei', 'grigore', 'stela'):
            for name, a in (('nobody else about', [who, 60, 0, False]), ('a Voxling far behind', [who, 4, 0, False]), ('a Voxling just behind', [who, 1.7, 0.5, False])):
                r = await pg.evaluate(JS, a); await pg.wait_for_timeout(120); ok(f'{who}, {name}: E talks', r['st'] == 'menu' and any(x.startswith('E') for x in r['pr']), r)
        r = await pg.evaluate(JS, ['andrei', 1, 0, True]); ok('a Voxling between you and him: E still talks, F is for the Voxling', r['target'] and r['st'] == 'menu' and any(x.startswith('E') for x in r['pr']) and sum(x.startswith('F') for x in r['pr']) == 1, r)
        ok('no errors', not errs, errs[:3]); bad = ok.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
