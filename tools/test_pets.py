# Pets, the dragon and your partner wait beside you, never in front, never between you and the camera; E and name tags only for the one you look at
from common import *
ANG = """() => { const G = VOX, P = G.player; const f = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)); const one = (n, p) => { const a = Math.atan2(p.x - P.pos.x, p.z - P.pos.z); const k = Math.abs(((a - f) * 180 / Math.PI + 540) % 360 - 180); return [n, Math.round(k), +Math.hypot(p.x - P.pos.x, p.z - P.pos.z).toFixed(1), +(p.y - P.pos.y).toFixed(1)]; };
  const out = [one('hera', G.pets.hera.pos)]; for (const c of G.pets.cats) if (c.with) out.push(one(c.id, c.pos)); if (G.pets.dragon) out.push(one('dragon', G.pets.dragon.pos)); if (G.companion) out.push(one('partner', G.companion.pos)); return out; }"""
FAST = "([n]) => { const G = VOX; for (let i = 0; i < n; i++) { G.pets.update(1 / 30); if (G.companion) G.companion.update(1 / 30); } }"
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1100, 620, storage=save_at('classic', companionOut=True)); await cont(pg); await pg.evaluate("() => { VOX.companionOut = true; if (!VOX.companion) VOX.respawnCompanion(); }")
        o = await pg.evaluate(OPEN, [7]); print('spot', o)
        await pg.evaluate(TP, o); await pg.evaluate("() => { VOX.debug.giveDragon(); VOX.pets.summonCats(9999); }"); CALM = "() => { for (const p of VOX.pets.list) if (p.life) { if (p.life.k && p.life.end) p.life.end(); p.life.next = 1e9; } }"; await pg.evaluate(CALM); # (where they wait, without the things they get up to: those are checked in test_bond.py)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=out('pets_wait'))
        for yaw in (0.3, 1.9, 3.6, 5.2):
            await pg.evaluate("([y]) => { VOX.player.yaw = y; VOX.player.pitch = -0.12; }", [yaw]); await pg.wait_for_timeout(300)
            await pg.evaluate(CALM); await pg.evaluate(FAST, [200]); r = await pg.evaluate(ANG); front = [x for x in r if x[1] < 62 and abs(x[3]) < 3.5]
            ok(f'turned to {yaw}: nobody in front', not front, r)
        await pg.wait_for_timeout(300); await pg.screenshot(path=out('pets_turned'))
        # walk forwards: they keep up and still stay clear
        await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(2500); await pg.keyboard.up('KeyW'); await pg.evaluate(CALM); await pg.evaluate(FAST, [240]); r = await pg.evaluate(ANG)
        ok('after a walk they are all close by', all(x[2] < 10 for x in r), r); ok('and not in front', all(x[1] > 62 for x in r))
        # E: Hera only when you look at her
        hp = lambda: pg.evaluate("() => { const P = VOX.player.pos, n = VOX.pets.nearPet(P, 2.8); return n ? n.name : null; }")
        ok('E does not offer a pet you are not looking at', await hp() is None, await hp())
        await pg.evaluate("() => { const P = VOX.player, h = VOX.pets.hera; const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)]; h.pos.set(P.pos.x + f[0] * 1.9, P.pos.y, P.pos.z + f[1] * 1.9); h.esc.reset(); P.pitch = -0.42; }"); await pg.wait_for_timeout(120)
        got = None
        for pitch in (-0.25, -0.35, -0.45, -0.55):
            await pg.evaluate("([p]) => { const P = VOX.player, h = VOX.pets.hera; P.pitch = p; const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)]; const r = [Math.cos(P.yaw), -Math.sin(P.yaw)]; h.pos.set(P.pos.x + f[0] * 1.9 + r[0] * 0.5, P.pos.y, P.pos.z + f[1] * 1.9 + r[1] * 0.5); h.esc.reset(); }", [pitch]); await pg.wait_for_timeout(260); got = got or await hp()
        ok('looking right at Hera offers a pat', got == 'Hera', got)
        ok('done', True); bad = ok.done(errs); await b.close(); return bad
sys.exit(asyncio.run(main()))
