# Close-up pictures of the weapons: in your own hands (your eyes) and from the front and side
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
K = sys.argv[1].split(',') if len(sys.argv) > 1 else ['longsword','war_hammer','flail','halberd','crossbow','longbow','shield','morning_star']
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 760, 480, storage=save_at('classic'), settings={'quality': os.environ.get('Q', 'medium'), 'viewDist': 64, 'monsters': False}); await cont(pg); await pg.evaluate(HIDE)
        await pg.evaluate("() => { const G = VOX, P = G.player, c = G.world.camp; G.weather.force('clear'); G.sky.time = 0.4; G.debug.freeze = true; for (let x = -14; x <= 14; x++) for (let z = -14; z <= 14; z++) G.world.setBlock(c.x + 6 + x | 0, 70, c.z + 8 + z | 0, 1); for (const q of ['longsword','war_hammer','flail','halberd','crossbow','longbow','shield','morning_star']) if (!G.inv.count(q)) G.inv.add(q, 1); P.pos.set(c.x + 6, 71.02, c.z + 8); }")
        wait = "() => new Promise((r) => { let n = 0; const f = () => (++n > 2 ? r() : requestAnimationFrame(f)); f(); })"
        for k in K:
            await pg.evaluate("([k]) => { const G = VOX, P = G.player; if (k !== 'shield' && k !== 'longsword') { if (G.inv.count('shield')) G.inv.take('shield'); } else if (!G.inv.count('shield')) G.inv.add('shield', 1); G.inv.slots[4] = k; G.inv.sel = 4; P.vel.set(0,0,0); P.yaw = Math.PI; P.pitch = -0.1; P.camMode = 'first'; if (P.model) P.model.visible = false; G.debug.step(0.6); }", [k]); await pg.evaluate(wait); await pg.screenshot(path=f'{OUT}/armf_{k}.png')
            await pg.evaluate("([k]) => { const G = VOX, P = G.player; P.camMode = 'third'; if (P.model) P.model.visible = true; G.debug.step(0.6); const T = G.THREE; if (!window._pc) window._pc = 1; }", [k])
            r = await pg.evaluate("([k]) => { const G = VOX, P = G.player, T = G.THREE, c = new T.PerspectiveCamera(42, 760 / 480, 0.05, 300); c.position.set(P.pos.x - 1.7, P.pos.y + 1.75, P.pos.z + 2.7); c.lookAt(P.pos.x - 0.2, P.pos.y + 1.15, P.pos.z + 0.2); c.updateMatrixWorld(); return G.snapshot ? G.snapshot(c, 760, 480) : null; }", [k])
            if r:
                # and in the middle of what it does
                q = await pg.evaluate("([k]) => { const G = VOX, P = G.player, T = G.THREE; P.camMode = 'third'; G.input.locked = true; const hold = k === 'longbow' || k === 'flail'; if (hold) { G.input.btn[0] = true; G.debug.step(k === 'flail' ? 0.7 : 1.0); } else { G.input.clicked[0] = true; if (k === 'shield') G.debug.step(0.12); else G.debug.step(k === 'war_hammer' ? 0.27 : 0.12); } const c = new T.PerspectiveCamera(42, 760 / 480, 0.05, 300); c.position.set(P.pos.x - 2.4, P.pos.y + 1.9, P.pos.z + 3.6); c.lookAt(P.pos.x - 0.2, P.pos.y + 1.2, P.pos.z + 0.5); c.updateMatrixWorld(); const u = G.snapshot(c, 760, 480); G.input.btn[0] = false; return u; }", [k])
                import base64; open(f'{OUT}/arma_{k}.png', 'wb').write(base64.b64decode(q.split(',')[1]))
                import base64; open(f'{OUT}/armc_{k}.png', 'wb').write(base64.b64decode(r.split(',')[1]))
        for e in errs[:6]: print(e[:300])
        await b.close()
asyncio.run(main())
