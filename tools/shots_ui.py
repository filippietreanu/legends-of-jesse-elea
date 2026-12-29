# pictures of every screen at one size: python3 shots_ui.py TAG WxH [touch] [only,these]
from common import *
async def main():
    tag = sys.argv[1]; w, h = map(int, sys.argv[2].split('x')); touch = 'touch' in sys.argv[3:]; only = next((a.split(',') for a in sys.argv[3:] if a != 'touch'), None)
    async with async_playwright() as p:
        b = await browser(p); sv = save_at('classic', companionOut=True, team=[{'uid': f'a{i}', 'species': s, 'level': 9 + i * 3, 'xp': 20, 'hp': hp, 'radiant': i == 2, 'caughtAt': 1, 'moves': ['pounce']} for i, (s, hp) in enumerate([('mossybara', 40), ('cindermole', 12), ('splatypus', 0), ('shardstag', 30)])], sanctuary=[{'uid': 'z1', 'species': 'frostlop', 'level': 4, 'xp': 0, 'hp': 20, 'radiant': False, 'caughtAt': 1, 'moves': ['pounce']}], coins=240, badges=['leaf'], inv={'items': {'orb': 10, 'berry': 14, 'prism': 3, 'pick_wood': 1, 'b:46': 9, 'b:3': 64, 'b:12': 22, 'tonic': 2, 'restore_potion': 1, 'sword_iron': 1, 'health_potion': 3, 'rune_fire': 1, 'rune_heal': 1, 'star_snack': 1, 'crystal': 6, 'copper': 8, 'iron': 12, 'coal': 7, 'fiber': 20, 'stick': 6, 'kit_cabin': 1, 'cat_potion': 1}, 'slots': ['orb', 'prism', 'berry', 'pick_wood', 'b:46', 'sword_iron', 'health_potion', None, None], 'sel': 0, 'wear': {'sword_iron': 30}, 'tank': {}})
        pg, errs = await page(b, w, h, touch=touch, storage=sv); T = lambda n: only is None or n in only
        async def snap(n):
            if n in ('play', 'busy', 'card'): await pg.evaluate("() => { VOX.input && (VOX.input.onLockChange = null); if (VOX.state === 'menu') VOX.closeMenus(); }"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=out(f'ui_{tag}_{n}'))
        await pg.goto(URL); await pg.wait_for_timeout(900)
        if T('loading'): await snap('loading')
        await until(pg, "() => { const t = document.getElementById('title'); return t && !t.classList.contains('hidden'); }", 300); await pg.wait_for_timeout(500)
        if T('title'): await snap('title')
        if T('slots'): await pg.evaluate("() => VOX.openSlots()"); await pg.wait_for_timeout(300); await snap('slots'); await pg.evaluate("() => document.getElementById('sl-back').click()"); await pg.wait_for_timeout(200)
        if T('isles'): await pg.evaluate("() => { VOX.ui.show('title', false); VOX.ui.mapSelect(); }"); await pg.wait_for_timeout(700); await snap('isles'); await pg.evaluate("() => { document.getElementById('mapsel-back').click(); VOX.ui.show('title'); }"); await pg.wait_for_timeout(200)
        await cont(pg); await pg.evaluate("() => { VOX.input && (VOX.input.onLockChange = null); if (VOX.state === 'menu') VOX.closeMenus(); VOX.debug.giveDragon(); VOX.pets.summonCats(9999); }"); await pg.wait_for_timeout(9000)
        if T('play'): await snap('play')
        if T('busy'): await pg.evaluate("() => { const g = VOX; g.addCoins(12); g.team[0].hp -= 9; g.pets.hera.hp -= 8; g.ui.toast('Hera found an Amethyst!', 'good'); g.quests.add('craft', 1); g.ui.hud.note('clock', 9); g.ui.hud.note('badges', 9); g.ui.hud.note('quests', 9); g.ui.hud.quest.add(g.quests.list[0].id); g.ui.questsKey = ''; g.ui.hud.note('team', 9); g.ui.hud.note('pets', 9); g.ui.hud.note('coins', 9); }"); await pg.wait_for_timeout(1500); await snap('busy')
        if T('card'): await pg.evaluate("() => { const g = VOX; g.ui.hud.q.length = 0; g.ui.hud.cur = null; g.ui.hud.gap = 0; g.ui.badgeCard('leaf', 'Leaf Badge', 'Mossy Gym · Gym Leader Fern', 'Badges: 2 / 8'); }"); await pg.wait_for_timeout(1500); await snap('card')
        for t in ['team', 'items', 'craft', 'map', 'journal', 'quests', 'badges', 'pets']:
            if T(t): await pg.evaluate("([t]) => { VOX.openHub(t); }", [t]); await pg.wait_for_timeout(500); await snap(t)
        await pg.evaluate("() => { if (VOX.state === 'menu') VOX.closeMenus(); }"); await pg.wait_for_timeout(200)
        if T('dragonpet'): await pg.evaluate("() => { VOX.menus.sel.pets = 'dragon'; VOX.openHub('pets'); }"); await pg.wait_for_timeout(400); await snap('dragonpet'); await pg.evaluate("() => VOX.closeMenus()"); await pg.wait_for_timeout(200)
        if T('menu'): await pg.evaluate("() => VOX.openPause()"); await pg.wait_for_timeout(400); await snap('menu')
        else: await pg.evaluate("() => VOX.openPause()")
        for t in ['graphics', 'sound', 'controls', 'game']:
            if T(t): await pg.evaluate("([t]) => { VOX.ui.pauseTab = 'settings'; VOX.ui.setTab = t; VOX.ui.renderPause(); }", [t]); await pg.wait_for_timeout(250); await snap('set_' + t)
        if T('help'): await pg.evaluate("() => { VOX.ui.pauseTab = 'help'; VOX.ui.renderPause(); }"); await pg.wait_for_timeout(250); await snap('help')
        await pg.evaluate("() => VOX.closeMenus()"); await pg.wait_for_timeout(200)
        if T('who'): await pg.evaluate("() => VOX.openCompanions()"); await pg.wait_for_timeout(400); await snap('who'); await pg.evaluate("() => document.getElementById('cp-go').click()"); await pg.wait_for_timeout(200)
        if T('mp'): await pg.evaluate("() => { VOX.openPause(); [...document.querySelectorAll('.ptile')].find((b) => /together/i.test(b.textContent)).click(); }"); await pg.wait_for_timeout(700); await snap('mp'); await pg.evaluate("() => VOX.closeMenus()"); await pg.wait_for_timeout(200)
        if T('tata'): await pg.evaluate("() => VOX.openMenu('tata')"); await pg.wait_for_timeout(500); await snap('tata'); await pg.evaluate("() => { VOX.tata.tab = 'shop'; VOX.tata.render(); }"); await pg.wait_for_timeout(300); await snap('tata2'); await pg.evaluate("() => VOX.closeMenus()"); await pg.wait_for_timeout(200)
        if T('battle'): await pg.evaluate("() => { const G = VOX, P = G.player.pos; const c = G.spawner.spawnAt('cindermole', { x: P.x + 3, y: P.y, z: P.z + 3, clone() { return this; } }, { wild: true, level: 6 }); G.battle.start(c); }"); await pg.wait_for_timeout(9000); await snap('battle')
        print('errors:', errs[:6]); await b.close()
asyncio.run(main())
