# Shared helpers for the browser tests (headless Chrome through Playwright, software graphics, so everything runs slowly).
#   from common import *    then:   asyncio.run(main())
# GAME_URL=https://… tests the live site instead of the local build.
import asyncio, atexit, json, math, os, re, shutil, sys, tempfile, time
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
DIST = os.path.join(HERE, '..', 'source', os.environ.get('GAME_DIST', 'dist'))
# each run tests its own copy of the build, so the game can be rebuilt while a test is still running
if 'GAME_URL' in os.environ: URL = os.environ['GAME_URL']
else:
    # served over http like the real site (from file:// Chrome sometimes forgets the saved games between two page loads)
    import functools, http.server, threading
    _snap = tempfile.mkdtemp(prefix='game_'); shutil.copytree(DIST, os.path.join(_snap, 'g')); atexit.register(shutil.rmtree, _snap, True)
    class _Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    _srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=os.path.join(_snap, 'g'))); threading.Thread(target=_srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{_srv.server_address[1]}/index.html'
# puts another page (an older release, say) next to the game, so that both share the same saved games
def serve(f): shutil.copy(f, os.path.join(_snap, 'g', os.path.basename(f))); return URL.replace('index.html', os.path.basename(f))
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
QUIET = ('GL Driver', 'ERR_FILE', 'KHR_parallel', 'GPU stall', 'Automatic fallback', 'AudioContext')

async def browser(p, extra=()):
    proxy = {'proxy': {'server': os.environ['HTTPS_PROXY']}} if URL.startswith('https') and os.environ.get('HTTPS_PROXY') else {}
    return await p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=ARGS + list(extra), **proxy)
def watch(pg, errs):
    pg.on('pageerror', lambda e: errs.append(f'[pageerror] {e} @ ' + ' < '.join(re.sub(r'\(?https?:.*?index.html', '', l.strip()) for l in (getattr(e, 'stack', '') or '').split('\n')[1:8])))
    pg.on('console', lambda m: errs.append(f'[{m.type}] {m.text[:700]}') if m.type == 'error' and not any(q in m.text for q in QUIET) else None)
async def page(b, w=1280, h=720, touch=False, dsf=1, settings=None, storage=None):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=touch, has_touch=touch, device_scale_factor=dsf)
    pg = await ctx.new_page(); errs = []; watch(pg, errs)
    await pg.add_init_script("(() => { const ce = console.error.bind(console); console.error = (...a) => ce(...a, '@', new Error().stack.split('\\n').slice(2, 9).map((s) => s.trim().replace(/\\(?https?:.*?index.html/, '')).join(' < ')); })();") # (who complained)
    st = {'quality': 'low', 'autoQuality': False, 'viewDist': 96, 'monsters': False, 'hints': False, 'music': 0, 'sfx': 0}; st.update(settings or {})
    await pg.add_init_script("if (!localStorage.getItem('voxlings_settings_v1')) localStorage.setItem('voxlings_settings_v1', %s);" % json.dumps(json.dumps(st)))
    for k, v in (storage or {}).items(): await pg.add_init_script("if (localStorage.getItem(%s) === null) localStorage.setItem(%s, %s);" % (json.dumps(k), json.dumps(k), json.dumps(v)))
    return pg, errs
async def until(pg, js, secs=60, arg=None):
    t0 = time.time()
    while time.time() - t0 < secs:
        try:
            v = await (pg.evaluate(js, arg) if arg is not None else pg.evaluate(js))
            if v: return v
        except Exception as e:
            if 'Execution context' not in str(e): raise
        await pg.wait_for_timeout(250)
    return None
async def title(pg, url=None):
    await pg.goto(url or URL); r = await until(pg, "() => { const t = document.getElementById('title'); return t && !t.classList.contains('hidden'); }", 400)
    if not r: raise RuntimeError('the title screen never came up')
# start a brand-new adventure on an island (any size of screen)
async def new_game(pg, theme='classic', starter=2, name='Jesse', url=None, presents=False):
    await title(pg, url)
    await pg.evaluate("() => { const b = [...document.querySelectorAll('#title-menu button')].find((x) => /begin|new adventure/i.test(x.textContent)) || document.querySelector('#title-menu button'); b.click(); }")
    await until(pg, "() => { const m = document.getElementById('mapsel'); return m && !m.classList.contains('hidden'); }", 60); await pg.wait_for_timeout(400)
    await pg.evaluate("([t]) => document.querySelector('.mcard[data-t=\"' + t + '\"] button').click()", [theme])
    await until(pg, "([n]) => { const b = document.getElementById('nm-ok'); if (b && b.offsetParent) { document.getElementById('nm-in').value = n; b.click(); return true; } const w = document.querySelector('[data-who]'); if (w && w.offsetParent) { w.click(); return true; } return !document.getElementById('starter').classList.contains('hidden'); }", 400, [name])
    await until(pg, "() => !document.getElementById('starter').classList.contains('hidden')", 400); await pg.wait_for_timeout(700)
    await pg.evaluate("([n]) => document.querySelector('#starter-cards .scard:nth-child(' + n + ') button').click()", [starter])
    await until(pg, "() => VOX.state === 'play'", 90); await pg.wait_for_timeout(1200); await pg.evaluate("() => { VOX.input.onLockChange = null; }") # (losing the mouse pauses the game: right for people, a nuisance here)
    if not presents: await pg.evaluate("() => { for (const k of ['gift16','gift18','gift19','gift111','gift112','gift114','gift120','gift130']) VOX[k] = true; if (VOX.dracS) VOX.dracS.me.q.gift = VOX.dracS.me.q.gift20 = 1; if (VOX.fun) VOX.fun.news = 99; }")
    await pg.evaluate("() => { VOX.sky.time = 0.36; }")
# continue the saved game from the title
async def cont(pg, url=None):
    await title(pg, url); await pg.evaluate("() => { const b = [...document.querySelectorAll('#title-menu button')].find((x) => /continue/i.test(x.textContent)) || document.querySelector('#title-menu button'); b.click(); }"); calm = 0; seen = False
    for _ in range(400): # the "who comes along" picker can turn up a moment after the game starts
        r = await pg.evaluate("() => { const go = document.getElementById('cp-go'); if (go && go.offsetParent) { go.click(); return 'picker'; } if (VOX.state === 'menu' && VOX.menuKind === 'pause') { VOX.closeMenus(); return 'pause'; } return VOX.state; }"); seen = seen or r == 'picker'; calm = calm + 1 if r == 'play' else 0
        if calm >= (5 if seen else 14): break
        await pg.wait_for_timeout(300)
    await pg.evaluate("() => { VOX.input.onLockChange = null; }"); await pg.wait_for_timeout(600)
# a saved game on a chosen island with a chosen seed: the same world every time, in any version (use with page(storage=…) and cont)
def save_at(theme='classic', seed=20261229, time=0.42, **more):
    sv = {'v': 3, 'seed': seed, 'theme': theme, 'time': time, 'day': 1, 'heroName': 'Jesse', 'team': [{'uid': 'a1', 'species': 'mossybara', 'level': 9, 'xp': 0, 'hp': 40, 'radiant': False, 'caughtAt': 1, 'moves': ['pounce']}], 'sanctuary': [], 'companionOut': False, 'inv': {'items': {'orb': 10, 'berry': 4, 'prism': 1, 'pick_wood': 1, 'b:46': 9}, 'slots': ['orb', 'prism', 'berry', 'pick_wood', 'b:46', None, None, None, None], 'sel': 0, 'wear': {}, 'tank': {}}}
    for k in ['gift16', 'gift18', 'gift19', 'gift111', 'gift112', 'gift114', 'gift120', 'gift130']: sv[k] = True
    sv['drac'] = {'me': {'q': {'gift': 1, 'gift20': 1}}}; sv.update(more); return {'voxlings_save_v1': json.dumps(sv), 'voxlings_slot': '1'}
CAM = """([cx, cy, cz, tx, ty, tz]) => { const G = VOX, P = G.player; if (!window._pu) { window._pu = P.update; window._puc = P.updateCamera; } P.update = () => {}; P.updateCamera = (cam) => { cam.position.set(cx, cy, cz); cam.lookAt(tx, ty, tz); }; }"""
UNCAM = "() => { const P = VOX.player; if (window._pu) { P.update = window._pu; P.updateCamera = window._puc; window._pu = null; } }"
TP = "([x, y, z]) => { const P = VOX.player; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.camInit = false; }"
HIDE = "() => { document.getElementById('hud').style.opacity = 0; }"
SHOW = "() => { document.getElementById('hud').style.opacity = 1; }"
def out(name): return os.path.join(OUT, name + '.png')
async def shot(pg, name, cam=None, wait=1800):
    if cam: await pg.evaluate(CAM, cam)
    await pg.wait_for_timeout(wait); await pg.screenshot(path=out(name))
    if cam: await pg.evaluate(UNCAM)
# the clearest flat patch on the island: fewest things in the air above it
OPEN = """([half]) => { const w = VOX.world, IS = (x, y, z) => { const b = w.get(x, y, z); return b !== 0 && b !== undefined; }; let best = null;
  for (let x = 30; x < 354; x += 6) for (let z = 30; z < 354; z += 6) { const g0 = w.groundAt(x, z); if (g0 <= 32 || w.arenaAt(x, z, 3)) continue; let bad = 0, vary = 0;
    for (let dx = -half; dx <= half; dx += 2) for (let dz = -half; dz <= half; dz += 2) { const gg = w.groundAt(x + dx, z + dz); if (gg <= 31) bad += 5; vary = Math.max(vary, Math.abs(gg - g0)); for (let y = gg + 1; y <= gg + 8; y++) if (IS(x + dx, y, z + dz)) { bad++; break; } }
    const sc = bad * 3 + vary; if (!best || sc < best.sc) best = { sc, p: [x + 0.5, g0 + 1, z + 0.5] }; }
  return best && best.p; }"""
class Check:
    def __init__(self): self.bad = 0
    def __call__(self, name, ok, extra=''):
        if not ok: self.bad += 1
        print(('ok   ' if ok else 'FAIL ') + name, extra, flush=True); return ok
    def done(self, errs=()):
        errs = list(errs)
        if errs: self.bad += 1; print('errors:', *errs[:8], sep='\n  ')
        print('ALL GOOD' if not self.bad else f'{self.bad} PROBLEMS', flush=True); return self.bad
