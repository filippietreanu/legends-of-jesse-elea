# pictures of the smaller windows: python3 shots_ui2.py TAG WxH [touch]
from common import *
async def main():
    tag = sys.argv[1]; w, h = map(int, sys.argv[2].split('x')); touch = 'touch' in sys.argv
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, w, h, touch=touch, storage=save_at('egypt', voxlings_players=None))
        async def snap(n): await pg.wait_for_timeout(350); await pg.screenshot(path=out(f'uj_{tag}_{n}'))
        await pg.add_init_script("if (!localStorage.getItem('voxlings_players')) localStorage.setItem('voxlings_players', '[\"Jesse\",\"Elea\",\"Filip\"]');"); await title(pg); C = "() => { VOX.ui.closePanels(); if (VOX.state === 'menu') { VOX.state = 'play'; VOX.menuKind = null; } }"
        await pg.evaluate("() => { VOX.pickPlayer(); }"); await snap('who'); await pg.evaluate("() => { document.getElementById('who-new').click(); }"); await snap('name'); await pg.evaluate("() => { document.getElementById('nm-ok').click(); VOX.ui.show('title'); }"); await pg.evaluate("() => { [...document.querySelectorAll('#title-menu button')].find((b) => /get the app/i.test(b.textContent)).click(); }"); await snap('app'); await pg.evaluate("() => document.getElementById('app-x').click()")
        await pg.evaluate("() => { [...document.querySelectorAll('#title-menu button')].find((b) => /how to play/i.test(b.textContent)).click(); }"); await snap('thelp'); await pg.evaluate("() => document.querySelector('#hub [data-x]').click()"); await cont(pg); await pg.evaluate("() => { VOX.input.onLockChange = null; VOX.debug.giveDragon(); }")
        for n, js in (('noah', "() => { const r = VOX.rangers.list.find((x) => x.d && x.d.key === 'noah') || { d: { key: 'noah' }, canBattle: true }; VOX.noah.panel(r); }"), ('ted', "() => { const r = { d: { key: 'ted' }, canBattle: true }; VOX.family.tedPanel(r); }"), ('harriet', "() => { const r = { d: { key: 'harriet' }, canBattle: false }; VOX.family.harrietPanel(r); }"), ('riddle', "() => VOX.tomb.riddle()"), ('dragon', "() => { const k = VOX.dragons; k.namePanel(VOX.pets.dragon); }"), ('pvp', "() => { const P = VOX.pvp; P.chooser({ id: 1, name: 'Elea' }); }")):
            await pg.evaluate(C); await pg.wait_for_timeout(150)
            try: await pg.evaluate(js); await snap(n)
            except Exception as e: print(n, str(e)[:200])
        await pg.evaluate(C); await pg.evaluate("() => { document.body.classList.add('mp-on'); VOX.openMenu('chat'); }"); await snap('chat'); await pg.evaluate(C)
        await title(pg); await pg.evaluate("() => { localStorage.removeItem('voxlings_save_v1'); }"); await new_game_to_starter(pg); await snap('starter'); print('errors', errs[:4]); await b.close()
async def new_game_to_starter(pg):
    await title(pg); await pg.evaluate("() => { const b = [...document.querySelectorAll('#title-menu button')].find((x) => /begin|new adventure/i.test(x.textContent)); b.click(); }"); await until(pg, "() => !document.getElementById('mapsel').classList.contains('hidden')", 30); await pg.evaluate("() => document.querySelector('.mcard[data-t=\"classic\"] button').click()"); await until(pg, "() => { const w = document.querySelector('[data-who]'); if (w && w.offsetParent) { w.click(); return true; } return !document.getElementById('starter').classList.contains('hidden'); }", 200); await until(pg, "() => !document.getElementById('starter').classList.contains('hidden')", 200); await pg.wait_for_timeout(3000)
asyncio.run(main())
