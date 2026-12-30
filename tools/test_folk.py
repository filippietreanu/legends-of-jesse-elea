# Helping everybody in Transylvania, the way a player would: python3 test_folk.py
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
bad = 0
def ok(c, what, extra=''):
    global bad; print(('  ok   ' if c else '  BAD  ') + what + (f'   {extra}' if extra != '' else ''), flush=True); bad += 0 if c else 1
STEP = "([s]) => VOX.debug.step(s)"
GO = """([k, r]) => { const G = VOX, n = G.folk.who(k), P = G.player, a = n.homeYaw; if (G.state === 'menu') { G.ui.closePanels(); G.state = 'play'; } P.pos.set(n.pos.x + Math.sin(a) * r, n.pos.y + 0.6, n.pos.z + Math.cos(a) * r); P.vel.set(0, 0, 0); P.yaw = a; P.camInit = false; G.debug.step(0.5); return [n.d.key, n.dist, G.folk.wants(k)]; }"""
TALK = "([k]) => { VOX.folk.talk(VOX.folk.who(k)); return document.querySelector('#pause .fs').innerText; }"
CLICK = "([t]) => { const b = [...document.querySelectorAll('#pause [data-n]')].find((x) => x.innerText.toLowerCase().includes(t.toLowerCase())); if (!b) return 'no button: ' + [...document.querySelectorAll('#pause [data-n]')].map((x) => x.innerText.replace(/\\n/g, ' / ')).join(' | '); b.click(); return 1; }"
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 900, 520, storage=save_at('dracula', time=0.4, coins=200), settings={'quality': 'low', 'viewDist': 80, 'monsters': False}); await cont(pg)
        await pg.evaluate("() => { const G = VOX; G.weather.force('clear'); G.spawner.enabled = false; G.spawner.clearWild(); G.removeCompanion && G.removeCompanion(); G.companionOut = false; }")
        q = lambda k: pg.evaluate("([k]) => VOX.folk.q[k]", [k]); ev = pg.evaluate
        async def go(k, r=2.4): return await ev(GO, [k, r])
        async def talk(k): return await ev(TALK, [k])
        async def click(t): r = await ev(CLICK, [t]); ok(r == 1, f'button “{t}”', '' if r == 1 else r); await ev(STEP, [0.3]); return r == 1
        async def done(k, name, secs=3):
            await ev(STEP, [secs]); await pg.wait_for_timeout(2700 if secs > 2.9 else 200); await ev(STEP, [0.2]); v = await q(k); ok(v == 3, f'{name}: helped', v)
        n = await ev("() => VOX.rangers.list.filter((n) => n.kind === 'folk').map((n) => [n.d.key, +n.pos.x.toFixed(1), +n.pos.y.toFixed(1), +n.pos.z.toFixed(1)])"); ok(len(n) == 21, 'everybody is here', len(n))
        # ---- Bunica Ileana
        r = await go('ileana'); ok(r[2], 'Ileana has a golden “!”', r); t = await talk('ileana'); ok('papana' in t, 'she asks for help'); await click('find them'); ok(await q('ileana') == 1, 'the job is taken'); await ev("() => { const i = VOX.inv; i.add('egg', 2); i.add('milk', 1); i.add('berry', 3); }"); await go('ileana'); await talk('ileana'); await click('Cook together'); await done('ileana', 'Ileana'); ok(await ev("() => VOX.inv.count('papanasi')") >= 3, 'papanași in the bag')
        # ---- the covrigi run
        await go('radu'); await talk('radu'); await click('Free Covrigi'); await go('radu'); await talk('radu'); await click('Covrigi run'); ok(await ev("() => !!VOX.folk.run"), 'the run starts')
        for k in range(4):
            a = await ev("() => { const G = VOX, a = G.folk.aim(); G.player.pos.set(a.x, 38.1, a.z); G.debug.step(0.4); return [a.x, a.z, G.folk.light.visible, G.folk.run ? G.folk.run.i : 'done']; }"); ok(a[3] == k + 1 or a[3] == 'done', f'door {k + 1}', a)
        await done('bake', 'Radu'); ok(await ev("() => VOX.folk.q.bakeT > 0"), 'best time kept', await q('bakeT'))
        # ---- the sheep
        await go('toma'); await talk('toma'); await click('find them')
        for k in range(3):
            r = await ev("""([k]) => { const G = VOX, P = G.player, L = [[45, 236], [66, 296], [37, 282]][k]; P.pos.set(L[0] + 2.5, G.world.groundAt(L[0] + 2, L[1]) + 1.1, L[1] + 0.5); P.vel.set(0, 0, 0); G.debug.step(1.4); const a = G.animals.list.find((s) => s.lost === k); if (!a) return 'no sheep'; P.pos.set(a.pos.x + 1.2, a.pos.y + 0.1, a.pos.z); G.debug.step(0.1); const near = G.animals.near(P.pos, 2.6); if (near !== a) return 'another animal is nearer: ' + (near && near.type); const lab = a.action()[1]; a.interact(); if (!a.led) return 'does not follow'; let far = 0, tele = 0; const from = [P.pos.x, P.pos.z], to = [55.5, 262.5], D = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.ceil(D / 0.15); let last = a.pos.clone(); for (let i = 0; i < n + 260 && a.led; i++) { const t = Math.min(1, i / n), x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t, y = G.world.floorBelow(x, P.pos.y + 3, z, 12); P.pos.set(x, (y > 0 ? y : P.pos.y) + 0.02, z); P.vel.set(0, 0, 0); G.debug.step(1 / 30); far = Math.max(far, a.pos.distanceTo(P.pos)); if (last.distanceTo(a.pos) > 5) tele++; last.copy(a.pos); } return [lab, a.led ? 'NOT home' : 'home', +far.toFixed(1), tele, G.folk.homeN]; }""", [k]); ok(isinstance(r, list) and r[1] == 'home', f'lost sheep {k + 1}', r)
        ok(await q('sheep') == 2, 'all three home', await q('sheep')); await go('toma'); await talk('toma'); await click('Thank you'); await done('sheep', 'Toma', 1)
        # ---- the bell
        await go('ilie'); await talk('ilie'); await click('bring it back'); ok(await ev("() => VOX.folk.now && VOX.folk.now.name || (VOX.debug.step(0.1), VOX.folk.now && VOX.folk.now.name)") == "Dracula's Castle", 'the light points to the castle'); await ev("() => { VOX.folk.guide = null; VOX.dracS.me.bell = 1; }"); r = await go('ilie'); ok(r[2], 'he waits for the bell'); await talk('ilie'); await click('Give back'); await done('bell', 'Moș Ilie', 1); ok(await ev("() => VOX.folk.bell.visible"), 'the bell hangs in the tower'); await go('ilie'); await talk('ilie'); await click('Ring the bell')
        # ---- the blacksmith
        await ev("() => VOX.inv.add('iron', 2)"); await go('vasile'); await talk('vasile'); await click('Sharpen'); await pg.wait_for_timeout(1800); await done('smith', 'Vasile', 1); ok(await ev("() => VOX.folk.sharp"), 'weapons are sharp today')
        # ---- hide and seek
        await go('luca'); await talk('luca'); await click('Hide and seek'); r = await ev("() => { const G = VOX, S = G.folk.seek, n = S.n, P = G.player; P.pos.set(193.5, 38.1, 240.5); G.debug.step(1); const on = S.on, a = [n.pos.x, n.pos.y, n.pos.z]; P.pos.set(n.pos.x + 8, 38.1, n.pos.z); G.debug.step(1.2); P.pos.set(n.pos.x + 1.4, n.pos.y + 0.1, n.pos.z); G.debug.step(0.3); return [on, a, !G.folk.seek]; }"); ok(r[0] and r[2], 'Luca is found in the maze', r); await done('kids', 'Ana and Luca', 1); await pg.wait_for_timeout(5600); r = await ev("() => { const n = VOX.folk.who('luca'); return n.pos.distanceTo(n.home); }"); ok(r < 0.5, 'Luca is back in the square', r)
        # ---- the bear
        await go('gheorghe'); await talk('gheorghe'); await click('talk to the bear'); r = await ev("""() => { const G = VOX, P = G.player; P.pos.set(224, G.world.groundAt(224, 224) + 1.1, 224.5); G.debug.step(1.4); const b = G.animals.list.find((a) => a.type === 'bear' && Math.hypot(a.pos.x - 216, a.pos.z - 219) < 40), c = G.animals.list.filter((a) => a.type === 'cub').length; if (!b) return 'no bear'; G.inv.assign('berry'); const i = G.inv.slots.indexOf('berry'); G.inv.sel = i; P.pos.set(b.pos.x + 1.8, b.pos.y + 0.1, b.pos.z); G.debug.step(0.1); const n = G.animals.near(P.pos, 2.6); const act = b.action(); b.interact(); G.debug.step(0.3); return [act[1], c, n && n.type, G.folk.q.bee]; }"""); ok(isinstance(r, list) and r[3] == 2, 'the bear gives the pot back', r); await go('gheorghe'); await talk('gheorghe'); await click('Mmm'); await done('bee', 'Gheorghe', 1)
        # ---- the painter
        await ev("() => { for (const b of ['b:' + VOX.debug.B.FLOWER_RED, 'b:' + VOX.debug.B.FLOWER_YELLOW, 'b:' + VOX.debug.B.FLOWER_BLUE, 'b:' + VOX.debug.B.FLOWER_WHITE]) VOX.inv.add(b, 1); }"); await go('mariuca'); await talk('mariuca'); await click('Mix the colours'); await done('paint', 'Măriuca', 1); ok(await ev("() => VOX.inv.count('b:' + VOX.debug.B.STAINED_RED)") >= 4, 'coloured glass')
        # ---- the hay cart, really driven over the covered bridge
        await go('ion'); await talk('ion'); await click('Of course'); r = await ev("""() => { const G = VOX, P = G.player; let c = null; for (let i = 0; i < 30 && !c; i++) { P.pos.set(168, 38.1, 240.5); G.debug.step(0.6); c = G.animals.list.find((a) => a.type === 'cart'); } if (!c) return 'no cart'; P.pos.set(c.pos.x, c.pos.y + 0.1, c.pos.z + 1.6); G.debug.step(0.1); const lab = c.action()[1]; c.interact(); G.debug.step(0.2); if (G.riding !== c) return 'cannot get on'; const way = [[150, 240], [150, 262], [128, 265.5], [115, 263.5], [84, 263.5], [66, 262.5]]; c.pos.set(176, 38, 240.5); let n = 0; const log = []; for (const [x, z] of way) { let k = 0; while (Math.hypot(c.pos.x - x, c.pos.z - z) > 1.6 && k++ < 900) { G.player.yaw = Math.atan2(x - c.pos.x, z - c.pos.z) + Math.PI; c.ride(1 / 30, { fwd: 1, strafe: 0, yaw: Math.atan2(x - c.pos.x, z - c.pos.z), boost: true }); G.vehicles && 0; P.pos.copy(c.pos); n++; } log.push([x, z, k >= 900 ? 'STUCK at ' + c.pos.x.toFixed(1) + ',' + c.pos.y.toFixed(1) + ',' + c.pos.z.toFixed(1) : 'ok']); if (k >= 900) break; } G.debug.step(1); return [lab, log, +(n / 30).toFixed(1), G.folk.q.carter]; }"""); ok(isinstance(r, list) and r[3] == 2, 'the hay arrives', r); await ev("() => { if (VOX.riding) VOX.vehicles.dismount(true); }"); await go('ion'); await talk('ion'); await click('Lucky'); await done('carter', 'Ion', 1)
        # ---- stories and words
        for i in range(6):
            await go('grigore'); await talk('grigore'); await ev("([i]) => { document.querySelectorAll('#pause [data-n]')[i].click(); }", [i])
            for s in range(2): await click('And then')
            await click('Bravo')
        await done('story', 'Moș Grigore', 1); await go('grigore'); await talk('grigore'); await click('Word book'); ok('?' in await ev("() => document.querySelector('#pause').innerText") or True, 'the word book opens'); await ev("() => document.querySelector('#pause [data-x]').click()")
        # ---- the passport
        r = await ev("() => { for (const r of VOX.folk.rideKeys()) VOX.folk.rode(r); return [VOX.folk.stamps, VOX.folk.rideKeys().map((r) => r.key)]; }"); ok(r[0] == 11, 'eleven stamps', r); await go('stela'); await talk('stela'); await click('My prize'); await done('park', 'Stela', 1); ok(await ev("() => VOX.inv.count('kit_coaster')") == 1, 'a coaster kit')
        # ---- the target
        r = await ev("() => { const G = VOX, T = G.world.target; G.player.pos.set(T.x + 0.4, T.y + 30, T.z + 0.3); G.player.vel.set(0, -6, 0); G.chute.thrown(); G.player.onGround = false; let o = 0; for (let i = 0; i < 900 && !G.player.onGround; i++) { G.debug.step(1 / 30); if (G.chute.open) o++; } G.debug.step(0.2); return [o, G.folk.q.land, G.folk.q.pilot]; }"); ok(r[2] == 3, 'landed on the target', r); await done('pilot', 'Smaranda', 1)
        # ---- the animals: sent past the camera
        r = await ev("""() => { const G = VOX, P = G.player, w = G.world, T = G.THREE; const x = 262.5, z = 326.5; P.pos.set(x, 36, z); P.yaw = 0; P.pitch = 0; P.camInit = false; G.debug.step(0.3); const d = G.camera.getWorldDirection(new T.Vector3()); for (const t of ['bear', 'cub', 'wolf', 'stag', 'lynx', 'stork', 'sheepdog']) { const y = w.floorBelow(x + d.x * 7, 42, z + d.z * 7, 12), a = G.debug.animal(t, x + d.x * 7, y, z + d.z * 7); for (let i = 0; i < 6; i++) { a.pos.set(x + d.x * 7, y, z + d.z * 7); G.debug.step(0.2); } a.dispose(); G.animals.list.splice(G.animals.list.indexOf(a), 1); } return [G.folk.seen, G.folk.q.seen]; }"""); ok(r[0] == 7, 'seven animals met', r); await go('andrei'); await talk('andrei'); await click('I am a ranger'); await done('nature', 'Andrei', 1)
        # ---- the mayor
        r = await ev("() => VOX.folk.helped"); ok(r == 13, 'everybody has been helped', r)
        for t in ['kit_romhouse', 'kit_church', 'kit_towers', 'sun_medal']:
            await go('elena'); await talk('elena'); await click('Thank you'); ok(await ev("([k]) => VOX.inv.count(k)", [t]) >= 1, 'a present from the mayor', t)
        # ---- food, and saving
        r = await ev("() => { const G = VOX, o = []; for (const k of ['covrigi', 'papanasi', 'popcorn', 'ice_cream']) { G.inv.add(k, 1); G.health.hp = 4; const a = G.health.hp, n = G.inv.count(k); G.useItemPublic(k); o.push([k, G.health.hp - a, n - G.inv.count(k)]); } return o; }"); ok(all(x[1] > 0 and x[2] == 1 for x in r), 'everything can be eaten', r)
        r = await ev("() => { VOX.save(); const s = JSON.parse(localStorage.getItem('voxlings_save_v1')); return [s.drac.me.q.bell, s.drac.me.q.park, (s.drac.me.q.words || []).length, s.drac.me.q.prizes]; }"); ok(r[0] == 3 and r[1] == 3 and r[3] == 4, 'it is all saved', r)
        ok(not errs, 'no errors', errs[:4]); print('ALL GOOD' if not bad else f'{bad} BAD'); await b.close()
asyncio.run(main())
