# The installable app: installs, works offline, updates itself, and saved games can be carried across
from common import *
from serve import serve
async def main():
    ok = Check(); url, site, srv = serve()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 844, 390, touch=True, dsf=2)
        await title(pg, url)
        n = await until(pg, "async () => { const r = await navigator.serviceWorker.ready; const ks = (await caches.keys()).filter((k) => k.startsWith('jesse-elea-')); if (!ks.length || !navigator.serviceWorker.controller) return 0; return (await (await caches.open(ks[0])).keys()).length; }", 60)
        ok('the whole game is stored on the device', n and n >= 13, n)
        cdp = await pg.context.new_cdp_session(pg); e = await cdp.send('Page.getInstallabilityErrors'); er = [x['errorId'] for x in e.get('installabilityErrors', []) if x['errorId'] != 'in-incognito']; ok('Chrome says it can be installed', not er, er)
        m = await cdp.send('Page.getAppManifest'); ok('the app details have no mistakes', not m.get('errors'), m.get('errors'))
        # the menu option, for each kind of device
        ok('the title menu offers it', await pg.evaluate("() => [...document.querySelectorAll('#title-menu button')].some((b) => /get the app/i.test(b.textContent))"))
        await pg.evaluate("() => { [...document.querySelectorAll('#title-menu button')].find((b) => /get the app/i.test(b.textContent)).click(); }"); await pg.wait_for_timeout(500); await pg.screenshot(path=out('app_android_phone'))
        await pg.evaluate("() => document.querySelector('[data-at=ios]').click()"); await pg.wait_for_timeout(400); await pg.screenshot(path=out('app_ios_phone'))
        fits = await pg.evaluate("() => { const e = document.getElementById('pause'), r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), innerWidth, innerHeight, e.scrollWidth <= e.clientWidth + 1]; }"); ok('the screen fits a phone', fits[0] >= 0 and fits[1] >= 0 and fits[2] <= fits[4] and fits[3] <= fits[5] and fits[6], fits)
        await pg.evaluate("() => document.getElementById('app-back').click()"); await pg.wait_for_timeout(300); ok('Back goes to the title', await pg.evaluate("() => VOX.state === 'title' && !document.getElementById('title').classList.contains('hidden')"))
        # on Android the button really installs (Chrome tells the page when it can)
        await pg.evaluate("() => { window._asked = 0; const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window._asked++; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); [...document.querySelectorAll('#title-menu button')].find((b) => /get the app/i.test(b.textContent)).click(); document.querySelector('[data-at=android]').click(); }"); await pg.wait_for_timeout(300); await pg.screenshot(path=out('app_android_install'))
        ok('Android gets an Install button', await pg.evaluate("() => { const b = document.getElementById('app-now'); if (!b) return false; b.click(); return window._asked === 1; }")); await pg.evaluate("() => { dispatchEvent(new Event('appinstalled')); }"); await pg.wait_for_timeout(300); ok('and says when it is done', await pg.evaluate("() => /home screen/.test(document.getElementById('pause').textContent)")); await pg.evaluate("() => document.getElementById('app-back').click()"); await pg.wait_for_timeout(200)
        # offline
        await pg.context.set_offline(True); await pg.reload(); r = await until(pg, "() => { const t = document.getElementById('title'); return t && !t.classList.contains('hidden'); }", 200); ok('starts with no internet', bool(r)); ok('island pictures too', await pg.evaluate("async () => (await fetch('isle-dino.jpg')).ok")); await pg.context.set_offline(False)
        # a new version while on the title screen: it switches by itself
        html = open(site + '/index.html').read(); sw = open(site + '/sw.js').read(); import re
        def release(tag): open(site + '/index.html', 'w').write(html.replace('</head>', f'<meta name="ver" content="{tag}"></head>', 1)); open(site + '/sw.js', 'w').write(re.sub(r"VERSION = '[^']*'", f"VERSION = '{tag}'", sw))
        release('v2'); await pg.reload(); r = await until(pg, "() => { const m = document.querySelector('meta[name=ver]'); return m && m.content === 'v2' && VOX.state === 'title'; }", 240); ok('updates itself on the title screen', bool(r))
        # and while playing: it waits, then the menu offers it
        await new_game(pg, 'classic', url=url); release('v3'); await pg.evaluate("() => VOX.app.reg.update()"); r = await until(pg, "() => !!VOX.app.waiting", 60); ok('a new version waits while you play', bool(r) and await pg.evaluate("() => document.querySelector('meta[name=ver]').content") == 'v2')
        await pg.evaluate("() => { VOX.coins = 77; VOX.debug && 0; }"); await pg.evaluate("() => { VOX.openPauseForTest && VOX.openPauseForTest(); }"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        t = await pg.evaluate("() => [...document.querySelectorAll('.ptile')].map((b) => b.textContent)"); ok('the menu offers the update', any('Update' in x for x in t), t); await pg.screenshot(path=out('app_pause_update'))
        text = await pg.evaluate("async () => VOX.app.o.pack()"); ok('saved games fit in one piece of text', text.startswith('JESSE-ELEA-GAME:z:') and text.endswith(':END'), f'{len(text) // 1024} KB')
        await pg.evaluate("() => { [...document.querySelectorAll('.ptile')].find((b) => /Update/.test(b.textContent)).click(); }"); r = await until(pg, "() => { const m = document.querySelector('meta[name=ver]'); return m && m.content === 'v3' && VOX.state === 'title'; }", 240); ok('one tap updates it', bool(r)); ok('and the adventure is still there', await pg.evaluate("() => VOX.saveData && VOX.saveData.coins") == 77)
        # carry the games to a brand-new device
        pg2, e2 = await page(b, 1280, 720); await title(pg2, url); ok('new device: no games', await pg2.evaluate("() => !VOX.saveData")); await pg2.evaluate("() => { [...document.querySelectorAll('#title-menu button')].find((b) => /get the app/i.test(b.textContent)).click(); }"); await pg2.wait_for_timeout(300); await pg2.screenshot(path=out('app_desktop'))
        await pg2.evaluate("() => { document.getElementById('app-paste').click(); }"); await pg2.wait_for_timeout(400); await pg2.evaluate("([t]) => { const a = document.getElementById('app-text'); a.value = t; a.oninput(); }", [text]); await pg2.wait_for_timeout(800)
        got = await until(pg2, "() => VOX.saveData && VOX.saveData.coins", 20); ok('pasting brings the adventure', got == 77, [got, await pg2.evaluate("() => document.getElementById('app-msg').textContent")]); ok('nonsense is refused', await pg2.evaluate("async () => (await VOX.app.o.unpack('hello')) === null")); r = await pg2.evaluate("([t]) => VOX.app.o.unpack(t)", [text]); ok('pasting twice does no harm', 'already here' in r, r)
        await pg2.evaluate("() => document.getElementById('app-back').click()"); await pg2.wait_for_timeout(300); await cont(pg2, url); ok('and it plays', await pg2.evaluate("() => VOX.started && VOX.coins === 77"))
        bad = ok.done(errs + e2); await b.close(); return bad
sys.exit(asyncio.run(main()))
