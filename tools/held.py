# Things in the hand, seen from your own eyes and from behind.   usage: python3 held.py TAG [quality]
from common import *
TAG = sys.argv[1]; Q = sys.argv[2] if len(sys.argv) > 2 else 'high'; KEYS = ['sword_iron', 'pick_iron', 'b:46', 'b:75', 'berry', 'trident', 'sword_ruby', 'orb']
async def main():
    from PIL import Image
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 640, 400, touch=True, settings={'quality': Q, 'viewDist': 100}, storage=save_at('classic')); await cont(pg); await pg.evaluate(HIDE); await pg.add_style_tag(content='#touch,#underwater,#pause,#lockhint{display:none!important}')
        spot = await pg.evaluate(OPEN, [8]); await pg.evaluate("([x, y, z]) => { const G = VOX, P = G.player; G.sky.paused = true; G.sky.time = 0.4; G.weather.force('clear'); P.pos.set(x, y, z); P.pitch = -0.1; G.pets.list.forEach((p) => { p.with = false; p.root.visible = false; }); }", spot); ims = []
        for k in KEYS:
            row = []
            for mode in ('first', 'third'):
                await pg.evaluate("([k, m]) => { const G = VOX; G.inv.items[k] = 3; G.inv.slots[4] = k; G.inv.sel = 4; G.player.camMode = m; G.player.yaw = m === 'third' ? 2.4 : 2.4; G.player.camDist = 2.6; }", [k, mode]); await pg.wait_for_timeout(1500 if mode == 'first' else 1200)
                if mode == 'third': await pg.evaluate("() => { const P = VOX.player; P.bodyYaw = P.yaw + 0.5; }"); await pg.wait_for_timeout(500)
                f = out(f'held_{len(ims)}_{mode}'); await pg.screenshot(path=f); row.append(Image.open(f).convert('RGB').resize((320, 200)))
            ims.append(row)
        s = Image.new('RGB', (4 * 322, 4 * 202)); 
        for i, (a, c) in enumerate(ims): x = (i % 2) * 644; y = (i // 2) * 202; s.paste(a, (x, y)); s.paste(c, (x + 322, y))
        s.save(out(f'held_{TAG}')); print('errors', errs[:4]); await b.close()
asyncio.run(main())
