# The game screen at every size: nothing overlaps, nothing falls off the edge. One page is resized, so it is quick.
# usage: python3 test_hud.py [tag] [touch|desk|all] [state,state]     states: walk, busy, ride, together
from common import *
TAG = sys.argv[1] if len(sys.argv) > 1 else 'now'; WHICH = sys.argv[2] if len(sys.argv) > 2 else 'all'; STATES = sys.argv[3].split(',') if len(sys.argv) > 3 else ['walk', 'busy', 'ride', 'together']
TOUCH = {'phone_small': (640, 320), 'phone_se': (667, 375), 'phone_s8': (740, 360), 'phone_13': (844, 390), 'phone_user': (882, 344), 'phone_max': (932, 430), 'tab_ipad': (1024, 768), 'tab_android': (1280, 800), 'tab_pro': (1366, 1024)}
DESK = {'desk_small': (1024, 640), 'desk_720': (1280, 720), 'desk_1366': (1366, 768), 'desk_1080': (1920, 1080)}
SETUP = """() => { const G = VOX; for (const [k, n] of [['orb', 13], ['prism', 2], ['berry', 14], ['fishing_rod', 1], ['b:4', 11], ['sword_iron', 1], ['laser', 1], ['house_cabin', 1], ['health_potion', 3]]) { try { G.inv.add(k, n); G.inv.assign && G.inv.assign(k); } catch (e) {} } const si = G.inv.slots.indexOf('sword_iron'); if (si >= 0) G.inv.sel = si; G.health.hp = 7; G.coins = 1306; G.sky.time = 0.45; G.debug.giveDragon({ color: 'frost' }); G.pets.summonCats && G.pets.summonCats(300); }"""
STATE = {
 'walk': "() => { document.body.classList.remove('mp-on'); VOX.vehicles.dismount(true); }",
 'busy': "() => { const G = VOX; G.ui.toast('Tata sent you a Fishing Rod and a Jet Ski!', 'bonus', G.itemIcon('jetski')); G.ui.toast('+2 Glowberry', 'bonus', G.itemIcon('berry')); G.ui.hint('Hold C to sneak: unaware Voxlings are much easier to catch', 9000); G.ui.showItemName(); G.ui.banner('Circuit Gym', 'Leader Vonn', 9000); }",
 'ride': "() => { const G = VOX, d = G.pets.dragon; G.vehicles.mount(d); }",
 'together': "() => { VOX.vehicles.dismount(true); document.body.classList.add('mp-on'); }"}
IDS = ['#team .mon.lead', '#minimap-wrap', '#clock', '#badges-hud', '#coins', '#biome-label', '#quests-hud', '#t-top', '#t-act', '#t-mine', '#t-jump', '#t-sneak', '#hotbar', '#hearts', '#pets-hud', '#prompt .key', '#toasts .toast', '#hint', '#item-name', '#veh-hud', '#banner', '#crosshair', '#fish-alert', '#deskbar', '#hud-status', '#hud-top', '.gchip', '.fa']
MEASURE = """(sel) => { const out = []; const vis = (e) => { let p = e; while (p && p !== document.body) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; p = p.parentElement; } return true; };
  for (const s of sel) document.querySelectorAll(s).forEach((e, i) => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (s === '#hint' && !e.textContent.trim())) return; out.push({ id: s + (i ? '~' + i : ''), g: s, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }); });
  const ov = []; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const a = out[i], b = out[j]; if (a.g === b.g) continue; const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ix > 2 && iy > 2) ov.push(`${a.id} x ${b.id} (${ix}x${iy})`); }
  const off = out.filter((a) => a.x < -1 || a.y < -1 || a.x + a.w > innerWidth + 1 || a.y + a.h > innerHeight + 1).map((a) => `${a.id} (${a.x},${a.y} ${a.w}x${a.h})`); return { ov, off, n: out.length }; }"""
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p)
        for touch, sizes in ((True, TOUCH), (False, DESK)):
            if WHICH not in ('all', 'touch' if touch else 'desk'): continue
            pg, errs = await page(b, 844 if touch else 1280, 390 if touch else 720, touch=touch, dsf=2 if touch else 1); await new_game(pg, 'classic')
            if not touch: await pg.evaluate("() => { VOX.ui.closePanels(); VOX.state = 'play'; const h = document.getElementById('lockhint'); if (h) h.remove(); }")
            await pg.evaluate(SETUP); await pg.evaluate("() => VOX.debug.step(9)")
            for st in STATES:
                await pg.evaluate(STATE[st]); await pg.wait_for_timeout(1200)
                for name, (w, h) in sizes.items():
                    await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(700)
                    if st == 'busy': await pg.evaluate(STATE[st]); await pg.wait_for_timeout(500)
                    if not touch: await pg.evaluate("() => { if (VOX.state === 'menu') { VOX.ui.closePanels(); VOX.state = 'play'; } }"); await pg.wait_for_timeout(200)
                    m = await pg.evaluate(MEASURE, IDS); await pg.screenshot(path=out(f'hud_{TAG}_{st}_{name}')); ok(f'{name} {st}', not m['ov'] and not m['off'] and m['n'] > 2, '; '.join(m['ov'] + ['off the edge: ' + x for x in m['off']]))
            ok('no errors', not errs, errs[:3]); await pg.context.close()
        bad = ok.done(); await b.close(); return bad
sys.exit(asyncio.run(main()))
