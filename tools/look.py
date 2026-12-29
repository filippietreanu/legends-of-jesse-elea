# Pictures from the same spots on the same island, to compare how the game looks before and after a change.
# usage: python3 look.py TAG [quality] [spot,spot,...|all] [WxH] [theme]      → out/look_TAG_SPOT.png and out/look_TAG.jpg (all on one sheet)
from common import *
TAG = sys.argv[1]; Q = sys.argv[2] if len(sys.argv) > 2 else 'high'; WANT = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] != 'all' else None; SW, SH = [int(v) for v in (sys.argv[4] if len(sys.argv) > 4 else '1280x720').split('x')]; THEME = sys.argv[5] if len(sys.argv) > 5 else 'classic'
FRAMES = int(os.environ.get('FRAMES', '6'))
# a little house with a window on the sunny side and a torch, and a tunnel into the nearest steep hill
BUILD = """() => { const w = VOX.world, C = w.camp, out = {}; const set = (x, y, z, b) => w.setBlock(x, y, z, b); let X = 0, Z = 0, best = 1e9; for (let x = C.x + 12; x < C.x + 60; x += 2) for (let z = C.z - 40; z < C.z + 40; z += 2) { let lo = 99, hi = 0; for (let a = -6; a <= 6; a += 2) for (let b = -6; b <= 6; b += 2) { const g = w.groundAt(x + a, z + b); lo = Math.min(lo, g); hi = Math.max(hi, g); } if (lo > 31 && hi - lo < best && !w.arenaAt(x, z, 8)) { best = hi - lo; X = x; Z = z; } }
  const Y = w.groundAt(X, Z); for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) for (let c = 1; c < 16; c++) if (w.get(X + a, Y + c, Z + b)) set(X + a, Y + c, Z + b, 0); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { set(X + a, Y, Z + b, 17); set(X + a, Y + 5, Z + b, 17); } for (let c = 1; c <= 4; c++) for (let a = -4; a <= 4; a++) { set(X + a, Y + c, Z - 4, 75); set(X + a, Y + c, Z + 4, 75); set(X - 4, Y + c, Z + a, 75); set(X + 4, Y + c, Z + a, 75); } for (let a = -1; a <= 1; a++) for (let c = 2; c <= 3; c++) { set(X + 4, Y + c, Z + a, 34); set(X + a, Y + c, Z - 4, 34); } set(X - 3, Y + 1, Z + 3, 46); set(X, Y + 1, Z, 64); set(X + 1, Y + 1, Z + 2, 78); set(X, Y + 1, Z + 4, 0); set(X, Y + 2, Z + 4, 0); out.room = [X, Y, Z];
  let hill = null, bs = 0; for (let x = 34; x < 350; x += 1) for (let z = 34; z < 350; z += 1) { if (w.arenaAt(x, z, 10)) continue; const g = w.groundAt(x, z); if (g < 32 || g > 60) continue; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let ok = 1; for (let k = 4; k < 17; k++) if (w.groundAt(x + dx * k, z + dz * k) < g + 5) { ok = 0; break; } let flat = 1; for (let k = 1; k < 8; k++) if (Math.abs(w.groundAt(x - dx * k, z - dz * k) - g) > 2) { flat = 0; break; } const sc = ok * flat * (1000 - Math.hypot(x - C.x, z - C.z)); if (sc > bs) { bs = sc; hill = [x, g, z, dx, dz]; } } }
  if (hill) { const [x, g, z, dx, dz] = hill; for (let k = 0; k < 17; k++) for (let s = -1; s <= 1; s++) for (let c = 1; c <= 3; c++) set(x + dx * k - dz * s, g + c, z + dz * k + dx * s, 0); set(x + dx * 11 + dz, g + 1, z + dz * 11 - dx, 46); set(x + dx * 16, g + 1, z + dz * 16, 107); out.cave = hill; } return out; }"""
def spots(b):
    X, Y, Z = b['room']; s = {}
    if THEME == 'classic':
        s = {'village': ([117, 43, 262, 99, 37, 246], 0.42), 'castle': ([206, 43, 146, 186, 48, 108], 0.95), 'forest': ([172, 38, 171, 160, 37, 190], 0.45), 'shore': ([80, 33.2, 170, 60, 31, 182], 0.4), 'sunset': ([68, 34, 206, 20, 33, 200], 0.735), 'camp': ([200, 37, 208, 189, 34, 193], 0.38), 'dawn': ([200, 41, 215, 230, 40, 195], 0.262)}
    s['room'] = ([X - 2.4, Y + 2.7, Z + 2.6, X + 3.2, Y + 1.7, Z - 2.6], 0.36); s['roomnight'] = ([X + 2.6, Y + 2.7, Z - 2.6, X - 2.4, Y + 1.4, Z + 2.4], 0.97)
    if b.get('cave'): x, g, z, dx, dz = b['cave']; s['cave'] = ([x - dx * 7 + dz * 1.5, g + 2.7, z - dz * 7 - dx * 1.5, x + dx * 6, g + 2, z + dz * 6], 0.45); s['incave'] = ([x + dx * 13, g + 2.4, z + dz * 13, x - dx * 6, g + 2.0, z - dz * 6], 0.45)
    return s
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, SW, SH, touch=True, settings={'quality': Q, 'viewDist': 176, 'minimap': False}, storage=save_at(THEME)); await cont(pg); await pg.evaluate(HIDE); await pg.add_style_tag(content='#touch,#underwater,#pause,#lockhint{display:none!important}'); built = await pg.evaluate(BUILD); print(built); done = []; t0 = time.time()
        await pg.evaluate("window.WX = '%s'" % os.environ.get('WX', 'clear')); await pg.evaluate("() => { VOX.sky.paused = true; if (VOX.weather) VOX.weather.force(WX); for (const p of VOX.pets.list) p.root.visible = false; for (let i = 0; i < 400; i++) VOX.weather.update(0.1, VOX.camera); }")
        for name, (cam, tod) in spots(built).items():
            if WANT and name not in WANT: continue
            await pg.evaluate(CAM, cam); await pg.evaluate("([t, x, y, z]) => { VOX.sky.time = t; VOX.post.exposure = 0; VOX.player.pos.set(x, y, z); VOX.player.vel.set(0, 0, 0); }", [tod, cam[0], cam[1] - 1.6, cam[2]])
            await pg.evaluate("(n) => new Promise((ok) => { let k = 0; const f = () => { VOX.player.model.visible = false; if (k < n - 1) VOX.post.exposure = 0; for (const p of VOX.pets.list) p.root.visible = false; if (++k >= n) ok(); else requestAnimationFrame(f); }; f(); })", FRAMES + 2); await pg.screenshot(path=out(f'look_{TAG}_{name}')); done.append(name); print(name, round(time.time() - t0), 's', flush=True)
        print('errors', errs[:4]); await b.close()
    from PIL import Image, ImageDraw
    cols = min(3, len(done)); w = 620 if cols == 3 else 900; ims = [Image.open(out(f'look_{TAG}_{n}')).convert('RGB') for n in done]; h = int(ims[0].height * w / ims[0].width); rows = (len(ims) + cols - 1) // cols; sheet = Image.new('RGB', (w * cols + 10 * (cols - 1), rows * (h + 10)), (10, 14, 26))
    for i, im in enumerate(ims): sheet.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * (w + 10), (i // cols) * (h + 10))); ImageDraw.Draw(sheet).text(((i % cols) * (w + 10) + 10, (i // cols) * (h + 10) + 8), done[i], fill=(255, 255, 255))
    sheet.save(os.path.join(OUT, f'look_{TAG}.jpg'), quality=88)
asyncio.run(main())
