# How it looks while playing, with the game screen on.   usage: python3 play.py TAG [quality] [shots] [WxH] [theme]
from common import *
TAG = sys.argv[1]; Q = sys.argv[2] if len(sys.argv) > 2 else 'high'; WANT = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] != 'all' else ['walk', 'torch', 'dive', 'fly', 'first']; SW, SH = [int(v) for v in (sys.argv[4] if len(sys.argv) > 4 else '1280x720').split('x')]; THEME = sys.argv[5] if len(sys.argv) > 5 else 'classic'
SHOT = {
 'walk': "G.sky.time = 0.36; const c = G.world.camp; at(c.x + 9, c.z + 9); P.yaw = 0.7; P.pitch = -0.22; G.inv.sel = 3;",
 'torch': "G.sky.time = 0.97; const c = G.world.camp; at(c.x - 26, c.z + 14); P.yaw = 2.2; P.pitch = -0.15; G.inv.sel = 4;",
 'dive': "G.sky.time = 0.45; const w = G.world; let b = null; for (let x = 24; x < 360; x += 2) for (let z = 24; z < 360; z += 2) { const g = w.groundAt(x, z); if (g > 19 && g < 25 && w.get(x, 29, z) === 5) { const d = Math.hypot(x - w.camp.x, z - w.camp.z); if (!b || d < b[0]) b = [d, x, z, g]; } } P.pos.set(b[1] + 0.5, b[3] + 3, b[2] + 0.5); P.vel.set(0, 0, 0); P.yaw = 1; P.pitch = -0.1; G.inv.sel = 0;",
 'fly': "G.sky.time = 0.3; const d = G.debug.giveDragon({ color: 'frost' }); const c = G.world.camp; at(c.x + 14, c.z + 10); d.pos.set(P.pos.x + 1, P.pos.y, P.pos.z); G.vehicles.mount(d); d.pos.y += 22; P.yaw = 0.6; P.pitch = -0.2;",
 'first': "G.sky.time = 0.4; const c = G.world.camp; at(c.x + 12, c.z + 6); P.camMode = 'first'; P.yaw = 1.1; P.pitch = -0.12; G.inv.sel = 3;",
}
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, SW, SH, touch=SW < 1000, settings={'quality': Q, 'viewDist': 160}, storage=save_at(THEME, inv={'items': {'orb': 10, 'berry': 4, 'prism': 1, 'sword_iron': 1, 'b:46': 9, 'pick_iron': 1}, 'slots': ['orb', 'prism', 'berry', 'sword_iron', 'b:46', 'pick_iron', None, None, None], 'sel': 3, 'wear': {}, 'tank': {}})); await cont(pg); await pg.add_style_tag(content='#pause,#lockhint{display:none!important}'); done = []
        for n in WANT:
            await pg.evaluate("() => { const G = VOX, P = G.player; if (G.riding) G.vehicles.dismount(true); P.camMode = 'third'; G.state = 'play'; document.getElementById('dim').classList.add('hidden'); const at = (x, z) => { P.pos.set(x + 0.5, G.world.groundAt(x, z) + 1.1, z + 0.5); P.vel.set(0, 0, 0); P.camInit = false; }; G.weather.force('clear'); " + SHOT[n] + " G.post.exposure = 0; }")
            for _ in range(6): await pg.evaluate("() => { VOX.state = 'play'; for (const k of ['pause', 'dim']) document.getElementById(k).classList.add('hidden'); VOX.debug.step(0.12); }")
            await pg.evaluate("() => new Promise((ok) => { let k = 0; const f = () => { VOX.state = 'play'; VOX.post.exposure = 0; if (++k > 4) ok(); else requestAnimationFrame(f); }; f(); })"); await pg.evaluate("() => { for (const k of ['pause', 'dim']) document.getElementById(k).classList.add('hidden'); }"); await pg.screenshot(path=out(f'play_{TAG}_{n}')); done.append(n); print(n, flush=True)
        print('errors', errs[:4]); await b.close()
    from PIL import Image
    ims = [Image.open(out(f'play_{TAG}_{n}')).convert('RGB') for n in done]; w = 930; h = int(ims[0].height * w / ims[0].width); rows = (len(ims) + 1) // 2; s = Image.new('RGB', (w * 2 + 10, rows * (h + 10)), (10, 14, 26))
    for i, im in enumerate(ims): s.paste(im.resize((w, h), Image.LANCZOS), ((i % 2) * (w + 10), (i // 2) * (h + 10)))
    s.save(os.path.join(OUT, f'play_{TAG}.jpg'), quality=88)
asyncio.run(main())
