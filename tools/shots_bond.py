# Pictures of dragons and pets being themselves: python3 shots_bond.py [acts pets tricks fly tab] → out/bond_*.png and contact sheets
from common import *
from PIL import Image, ImageDraw, ImageFont
import importlib.util, re
src = open(os.path.join(HERE, 'test_bond.py')).read(); SETUP = re.search(r'SETUP = """(.*?)"""', src, re.S).group(1); DRAG = re.search(r'^DRAG = "(.*)"$', src, re.M).group(1); RIDE = re.search(r'^RIDE = "(.*)"$', src, re.M).group(1)
def font(s):
    for f in ('/tmp/font/label.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, s)
    return ImageFont.load_default()
def sheet(name, L, cols, w=420, h=300):
    rows = (len(L) + cols - 1) // cols; o = Image.new('RGB', (cols * (w + 8), rows * (h + 34)), (12, 18, 34)); d = ImageDraw.Draw(o)
    for i, (f, t) in enumerate(L):
        a = Image.open(f).convert('RGB'); k = max(w / a.width, h / a.height); a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS); a = a.crop(((a.width - w) // 2, (a.height - h) // 2, (a.width - w) // 2 + w, (a.height - h) // 2 + h)); x, y = (i % cols) * (w + 8), (i // cols) * (h + 34); o.paste(a, (x, y + 28)); d.text((x + w / 2, y + 14), t, font=font(18), fill='white', anchor='mm')
    o.save(os.path.join(OUT, name + '.jpg'), quality=88); print(name, o.size)
HOLD = "() => { VOX._hold = true; }"
async def snap(pg, name, cam, box=None):
    await pg.evaluate(CAM, cam); await pg.evaluate("() => { VOX.debug.step(0.034); }"); await pg.wait_for_timeout(650); await pg.screenshot(path=out(name)); await pg.evaluate(UNCAM); return out(name)
async def main():
    pick = sys.argv[1:] or ['acts', 'pets', 'tricks', 'fly', 'tab']; q = os.environ.get('Q', 'high')
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 840, 600, storage=save_at('classic'), settings={'quality': q, 'viewDist': 144}); await cont(pg); await pg.evaluate(SETUP); await pg.evaluate("() => { VOX.sky.time = 0.4; VOX.weather.force('clear'); VOX.debug.step(1); VOX.settings.peaceful = true; }"); await pg.evaluate(HIDE)
        # stop the clock for everything except drawing, so that a pose holds still for its picture
        await pg.evaluate("() => { const G = VOX, P = G.pets; window.FREEZE = (on) => { if (on) { P._u = P._u || P.update; P.update = () => {}; } else if (P._u) { P.update = P._u; P._u = null; } }; }")
        S = await pg.evaluate("() => window.SPOT"); await pg.evaluate("() => { const w = VOX.world, S = window.SPOT; for (let i = -7; i <= 8; i++) for (let k = -7; k <= 8; k++) for (let h = 0; h < 3; h++) { const x = Math.floor(S.x) + i, y = Math.floor(S.y) + h, z = Math.floor(S.z) + k; const b = w.get(x, y, z); if (b === 26 || b === 42) w.setBlock(x, y, z, 0); } }")
        if 'acts' in pick:
            for st in [2, 0]:
                L = []
                for a, u, pers in [('yawn', 0.9, 'sleepy'), ('show', 1.4, 'proud'), ('bow', 1.0, 'cheeky'), ('roll', 1.2, 'cheeky'), ('sniff', 2.6, 'greedy'), ('hide', 1.2, 'shy'), ('preen', 1.4, 'proud'), ('scratch', 0.9, 'greedy'), ('stretch', 1.1, 'sleepy'), ('sneeze', 0.95, 'cheeky'), ('nuzzle', 2.4, 'shy'), ('guard', 1.6, 'brave')]:
                    await pg.evaluate("() => FREEZE(false)"); await pg.evaluate(DRAG, [{'yawn': 'star', 'show': 'gold', 'bow': 'ember', 'roll': 'ember', 'sniff': 'forest', 'hide': 'frost', 'preen': 'gold', 'scratch': 'forest', 'stretch': 'star', 'sneeze': 'ember', 'nuzzle': 'frost', 'guard': 'ember'}[a], {'pers': pers, 'stage': st, 'xp': [0, 0, 400][st]}])
                    r = await pg.evaluate("""([a, u, st]) => { const G = VOX, d = G.pets.dragon, P = G.player.pos; for (const p of G.pets.list) if (p !== d) p.root.visible = false; d.pos.set(P.x + 2.5, P.y, P.z + (st ? 3 : 1)); d.yaw = 0.3; d.air = false; d.speed = 0; d.life.go(a, {}); d.life.update = () => ({ hold: true }); for (let i = 0; i < Math.round(u * 30); i++) { d.act = a; d.actT = i / 30; d.update(1 / 30); d.yaw = 0.3; d.pos.set(P.x + 2.5, P.y, P.z + (st ? 3 : 1)); } d.root.rotation.set(0, d.yaw, 0); d.root.position.copy(d.pos); d.act = a; d.actT = u; for (let i = 0; i < 20; i++) d.animate(1 / 60); FREEZE(true); return [d.pos.x, d.pos.y, d.pos.z]; }""", [a, u, st])
                    k = 1 if st else 0.36; f = await snap(pg, f'bond_act{st}_{a}', [r[0] + 2.9 * k, r[1] + 1.9 * k + (0.1 if st else 0.2), r[2] + 4.3 * k, r[0] + 0.1, r[1] + 1.1 * k + (0 if st else 0.1), r[2] + 0.5 * k]); L.append((f, f'{a} · {pers}'))
                sheet(f'bond_acts{st}', L, 4)
            await pg.evaluate("() => FREEZE(false)")
        if 'pets' in pick:
            await pg.evaluate("() => { const G = VOX; while (G.pets.dragon) { const d = G.pets.dragon; G.pets.list.splice(G.pets.list.indexOf(d), 1); d.dispose(); G.pets.dragon = null; } for (const p of G.pets.list) { p.root.visible = true; if (!p.isDog) G.pets.setMode(p, 'follow'); } G.debug.step(3); }"); L = []
            for who, pose, t in [('hera', {'growl': 1}, 'growls'), ('hera', {'bow': 1, 'tongue': 1}, 'wants to play'), ('hera', {'roll': 1, 'tongue': 1}, 'belly rub'), ('hera', {'lie': 1}, 'at your feet'), ('hera', {'sniff': 1}, 'smells treasure'), ('hera', {'sit': 1, 'tongue': 1}, 'happy'), ('maisie', {'crouch': 1, 'wiggle': 1}, 'stalking'), ('maisie', {'sit': 1, 'wash': 1}, 'washing'), ('maisie', {'stretch': 1}, 'stretching'), ('dora', {'curl': 1}, 'asleep'), ('dora', {'lion': 1, 'growl': 1}, 'a lion!'), ('dora', {'sit': 1, 'ears': 1}, 'it rains')]:
                r = await pg.evaluate("""([who, pose]) => { const G = VOX, P = G.player.pos; FREEZE(true); for (const q of G.pets.list) q.root.visible = q.id === who; const p = G.pets.list.find((q) => q.id === who); p.pos.set(P.x + 1.6, P.y, P.z + 1.4); p.yaw = 0.35; p.root.rotation.set(0, 0.35, 0); p.speed = 0; p.sitT = 0; p.napT = 0; p.happyT = pose.tongue ? 1 : 0; p.lionT = pose.lion ? 5 : 0; p.sleepy = !!pose.curl; p.want = pose; for (let i = 0; i < 70; i++) { p.t += 1 / 60; p.animate(1 / 60, 0); } return [p.pos.x, p.pos.y, p.pos.z]; }""", [who, pose])
                f = await snap(pg, f'bond_pet_{who}_{t.replace(" ", "_").replace("!", "")}', [r[0] + 1.15, r[1] + 0.72, r[2] + 1.35, r[0], r[1] + 0.4, r[2] + 0.1]); L.append((f, f'{who.title()}: {t}'))
            sheet('bond_pets', L, 4); await pg.evaluate("() => { FREEZE(false); for (const p of VOX.pets.list) p.lionT = 0; }")
        if 'tricks' in pick:
            L = []
            only = os.environ.get('ONLY')
            for c, names in {'ember': ['Meteor Dive', 'Ring of Fire', 'Phoenix Flight'], 'frost': ['Ice Bridge', 'Blizzard', 'Icicle Rain'], 'gold': ['Lightning Dash', 'Thunder Ball', 'Thunderstorm'], 'forest': ['Healing Rain', 'Flower Trail', 'Leaf Twister'], 'star': ['Blink', 'Star Cloak', 'Shooting Stars']}.items():
                if only and c not in only: continue
                for i, n in enumerate(names):
                    await pg.evaluate(DRAG, [c, {}]); await pg.evaluate(RIDE, [11]); await pg.evaluate("([t]) => { VOX.sky.time = t; }", [0.78 if c in ('gold', 'star') or n == 'Ring of Fire' else 0.42])
                    if n == 'Ice Bridge': await pg.evaluate("() => { const G = VOX, w = G.world, d = G.riding; let at = null; for (let x = 24; x < 360 && !at; x += 4) for (let z = 40; z < 344; z += 4) { let all = true; for (let k = -4; k <= 34 && all; k += 2) if (w.get(x, 30, z + k) !== 5 || w.get(x, 31, z + k) === 5) all = false; if (all) { at = [x, z]; break; } } d.pos.set(at[0] + 0.5, 37, at[1] + 0.5); d.h = 0; G.player.yaw = Math.PI; }")
                    await pg.evaluate("([dn]) => { const G = VOX; G.player.pitch = dn; G.debug.step(0.4); }", [-0.42]); wait = {'Meteor Dive': 1.0, 'Ring of Fire': 0.45, 'Phoenix Flight': 1.2, 'Ice Bridge': 1.6, 'Blizzard': 1.5, 'Icicle Rain': 1.3, 'Lightning Dash': 0.3, 'Thunder Ball': 1.2, 'Thunderstorm': 2.6, 'Healing Rain': 2, 'Flower Trail': 1.6, 'Leaf Twister': 1.6, 'Blink': 0.12, 'Star Cloak': 1.2, 'Shooting Stars': 2.4}[n]
                    await pg.evaluate("([i, s, go]) => { const G = VOX; if (go) G.input.keys.add('KeyW'); G.tricks.use(G.riding, i); G.debug.step(s); G.input.keys.delete('KeyW'); const u = G.debug; window._hs = 0; }", [i, wait, n in ('Phoenix Flight', 'Flower Trail')]); await pg.wait_for_timeout(60); await pg.screenshot(path=out(f'bond_trick_{c}_{i}')); L.append((out(f'bond_trick_{c}_{i}'), n)); await pg.evaluate("() => { VOX.tricks.clear(); VOX.weather.force('clear'); VOX.debug.step(0.5); if (VOX.riding) VOX.vehicles.dismount(true); }")
            sheet('bond_tricks', L, 3)
        print('errors', errs[:5]); await b.close()
        if 'fly' in pick or 'tab' in pick:
            for size, w, h, touch in [('lap', 1366, 768, False), ('ph', 844, 390, True)]:
                b = await browser(p); pg, errs = await page(b, w, h, touch=touch, dsf=1, storage=save_at('classic'), settings={'quality': q, 'viewDist': 144, 'hints': True}); await cont(pg); await pg.evaluate(SETUP); await pg.evaluate("() => { VOX.sky.time = 0.4; VOX.weather.force('clear'); VOX.debug.step(1); }")
                await pg.evaluate(DRAG, ['ember', {'bond': 400, 'pers': 'cheeky'}]); await pg.evaluate("() => { const G = VOX; for (const c of G.pets.cats) G.pets.setMode(c, 'follow'); G.pets.odd = { sock: 1, duck: 2, key: 1, tache: 1, boot: 1 }; G.inv.add('pizza', 2); G.debug.step(1); }")
                if 'tab' in pick:
                    for who in ['dragon', 'maisie', 'hera']:
                        await pg.evaluate("([w]) => { const G = VOX; G.menus.sel.pets = w; G.openHub('pets'); }", [who]); await pg.wait_for_timeout(500); await pg.screenshot(path=out(f'bond_tab_{size}_{who}')); await pg.evaluate("() => VOX.closeMenus()"); await pg.wait_for_timeout(200)
                if 'fly' in pick:
                    await pg.evaluate("() => { const G = VOX; if (G.portals) { G.portals.clear(); G.portals = null; } }"); await pg.evaluate(RIDE, [18]); await pg.evaluate("() => { const G = VOX; G.input.keys.add('KeyW'); G.player.pitch = -0.2; G.debug.step(3); }"); await pg.wait_for_timeout(500); await pg.screenshot(path=out(f'bond_fly_{size}'))
                    await pg.evaluate("() => { const G = VOX; G.riding.cds = [5, 0, 12]; G.input.keys.add('ShiftLeft'); G.player.yaw += 1.2; G.debug.step(2.6); }"); await pg.wait_for_timeout(220); await pg.screenshot(path=out(f'bond_super_{size}')); await pg.evaluate("() => { VOX.input.keys.clear(); }")
                print(size, 'errors', errs[:5]); await b.close()
asyncio.run(main())
