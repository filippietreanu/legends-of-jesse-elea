# The first quarter of an hour in Transylvania, played like a new child would: from the title to the first thank-you
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from kid import *
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 1100, 620, settings={'quality': 'low', 'viewDist': 112}); await new_game(pg, 'dracula', presents=True); k = Kid(pg, 'kid'); await k.start(); print('--- you arrive'); print('      ', await k.ev("() => ({ pos: VOX.player.pos.toArray().map(Math.round), coins: VOX.coins, items: Object.entries(VOX.inv.items || VOX.inv.map || {}).slice(0, 20) })")); await k.shot('0_arrive'); w = await k.ev("() => KID.win()"); print('       window:', w)
        for i in range(4): await k.step(6); await k.shot(f'1_wait{i}')
        w = await k.ev("() => ({ state: VOX.state, kind: VOX.menuKind, win: KID.win() })"); print('      ', w)
        if w['state'] != 'play': await k.ev("() => { const b = document.querySelector('#pause [data-x], #pause .pclose, .pclose'); if (b) b.click(); }"); await pg.wait_for_timeout(300); await k.step(1)
        print('--- who is here?'); print('      ', await k.ev("() => VOX.rangers.list.map((n) => [n.name, Math.round(Math.hypot(n.pos.x - VOX.player.pos.x, n.pos.z - VOX.player.pos.z))]).sort((a, b) => a[1] - b[1]).slice(0, 5)"))
        w = await k.talk('andrei'); await k.shot('2_andrei'); await k.tap('Sunflower Valley', 1); await k.shot('3_light')
        print('--- to the village'); await k.talk('ileana', 200); await k.shot('4_ileana'); await k.tap('find them', 1); await k.shot('5_after')
        w = await k.talk('costel'); await k.shot('6_costel'); c0 = await k.ev("() => VOX.coins"); print('       coins', c0)
        await k.tap('For Bunica Ileana', 1); print('       has', await k.ev("() => [VOX.inv.count('egg'), VOX.inv.count('milk'), VOX.inv.count('berry'), VOX.state]"))
        w = await k.talk('ileana'); await k.shot('7_cook'); r = await k.ev("() => KID.tap('Cook together')"); print('       cook', r)
        for i in range(8): await pg.wait_for_timeout(500); await k.step(0.5)
        await k.shot('8_cooked'); print('      ', await k.ev("() => JSON.stringify(VOX.dracS.me.q)")); print('--- the mayor'); w = await k.talk('elena'); await k.shot('9_elena'); await k.tap('Who needs help', 1); await k.shot('9_next')
        print('errors', errs[:4]); k.bad += errs[:3]; bad = k.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
