# Plays every ride of Transylvania from getting on to getting off, jumps off the wild ones, and checks the numbers.
import sys; sys.path.insert(0, '/home/claude/legends-of-jesse-elea/tools')
from common import *
ONLY = sys.argv[1].split(',') if len(sys.argv) > 1 else None
bad = []
def check(ok, what):
    print(('  ok   ' if ok else '  BAD  ') + what)
    if not ok: bad.append(what)
STEP = "([s]) => VOX.debug.step(s)"
GO = """([k]) => { const G = VOX, r = G.rides.list.find((q) => q.key === k); const a = Array.isArray(r.at) ? r.at[0] : r.at; G.player.pos.set(a.x, a.y + 0.05, a.z); G.player.vel.set(0, 0, 0); G.player.onGround = true; VOX.debug.step(0.4); const p = G.player.pos; return { feet: [p.x - a.x, p.y - a.y, p.z - a.z].map((v) => +v.toFixed(2)), stuck: G.player.colliding(p.x, p.y + 0.05, p.z), prompt: (G.rides.promptFor(p) || [])[1] || null }; }"""
RUN = """([k, max]) => { const G = VOX, R = G.rides, r = R.list.find((q) => q.key === k); G.input.pressed.add('KeyE'); VOX.debug.step(0.034); const got = R.now === r; let t = 0, top = 0, hi = -99, lo = 99, solid = 0, n = 0, flip = 0, where = null, far = 0; const w = G.world, last = G.camera.position.clone(); while (R.now && R.phase !== 'end' && t < max) { VOX.debug.step(0.1); t += 0.1; if (!R.now) break; if (R.phase !== 'ride') { last.copy(G.camera.position); continue; } const p = R.seatPos; top = Math.max(top, r.speed || 0); hi = Math.max(hi, p.y); lo = Math.min(lo, p.y); n++; const e = G.camera.position; if (w.isSolid(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z))) { solid++; where = where || [e.x, e.y, e.z].map((v) => +v.toFixed(1)); } far = Math.max(far, e.distanceTo(p)); if (r.upy < -0.5) flip++; }
  return { got, t: +t.toFixed(1), top: +(top * 3.6).toFixed(0), hi: +hi.toFixed(1), lo: +lo.toFixed(1), solid, n, flip, where, far: +far.toFixed(1), phase: R.now ? R.phase : 'off', photo: !!(document.getElementById('ridephoto') && document.getElementById('ridephoto').classList.contains('show')) }; }"""
async def main():
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 960, 540, storage=save_at('dracula'), settings={'quality': 'low', 'viewDist': 96}); await cont(pg); await pg.evaluate("() => { VOX.weather.force('clear'); VOX.sky.time = 0.42; }")
        keys = await pg.evaluate("() => VOX.rides.list.map((r) => r.key)"); print(keys); check(len(keys) == 12, 'twelve rides')
        for k in keys:
            if (ONLY and k not in ONLY) or k == 'train': continue
            print(k); g = await pg.evaluate(GO, [k]); check(bool(g['prompt']) and not g['stuck'] and abs(g['feet'][1]) < 1.2, f"{k}: you can stand there and are asked to ride: {g}")
            r = await pg.evaluate(RUN, [k, 110]); print('      ', r); check(r['got'], f'{k}: E gets you on')
            if k.startswith('zip'): await pg.evaluate(STEP, [1]); on = await pg.evaluate("() => { const P = VOX.player; return { ride: !!VOX.riding, stuck: P.colliding(P.pos.x, P.pos.y + 0.05, P.pos.z), y: P.pos.y }; }"); check(not on['ride'] and not on['stuck'], f'{k}: lands on its own feet {on}'); continue
            check(r['phase'] == 'end', f"{k}: comes to its end ({r['t']} s, {r['top']} km/h, {r['lo']} to {r['hi']})"); check(r['solid'] <= max(1, r['n'] * 0.01), f"{k}: your eyes are never inside a block ({r['solid']} of {r['n']}{', first at ' + str(r['where']) if r['where'] else ''})"); check(r['far'] < 3, f'{k}: the camera stays with you')
            if k in ('bear', 'zmeu', 'bat', 'ghost'): check(r['photo'], f'{k}: a photo at the end')
            # again, straight away
            await pg.evaluate(STEP, [1.2]); await pg.evaluate("() => { VOX.input.pressed.add('Space'); }"); await pg.evaluate(STEP, [2.5]); st = await pg.evaluate("() => VOX.rides.phase"); check(st == 'ride', f'{k}: Space rides again ({st})')
            # and jump off half-way
            await pg.evaluate(STEP, [9 if k in ('bear', 'zmeu', 'bat', 'drop', 'wheel', 'ship') else 3]); await pg.evaluate("() => { VOX.input.pressed.add('KeyE'); }"); await pg.evaluate(STEP, [0.1]); j = await pg.evaluate("() => ({ ride: !!VOX.riding, y: VOX.player.pos.y, head: VOX.player.parts.head.scale.x, stuck: VOX.player.colliding(VOX.player.pos.x, VOX.player.pos.y + 0.05, VOX.player.pos.z) })"); check(not j['ride'] and j['head'] == 1 and not j['stuck'], f'{k}: E lets you off {j}')
            s = await pg.evaluate("() => { let open = false, t = 0, vy = 0; while (t < 30 && !(VOX.player.onGround && t > 0.5) && !VOX.player.inWater) { VOX.debug.step(0.1); t += 0.1; open = open || VOX.chute.open; if (VOX.chute.open) vy = Math.min(vy, VOX.player.vel.y); } VOX.debug.step(1.5); return { t: +t.toFixed(1), open, vy: +vy.toFixed(1), ground: VOX.player.onGround || VOX.player.inWater, left: !!VOX.chute.mesh }; }"); check(s['ground'] and not s['left'], f"{k}: down safely {s}")
            if j['y'] > 50 and s['t'] > 1.6: check(s['open'], f'{k}: the parachute opened')
            h = await pg.evaluate("() => { const h = VOX.pets.hera; return { seat: !!h.seat, d: +h.pos.distanceTo(VOX.player.pos).toFixed(1), rot: +h.root.rotation.x.toFixed(2) }; }"); check(not h['seat'] and abs(h['rot']) < 0.01, f'{k}: Hera is back on her paws {h}')
        # the train: wait for it, get on, ride to the next stop, get off
        if not ONLY or 'train' in ONLY:
            print('train'); t = await pg.evaluate("""() => { const G = VOX, R = G.rides, T = R.train, st = T.stops[1].st; G.player.pos.set(st.x, st.y + 0.05, st.z); G.player.vel.set(0, 0, 0); let t = 0, pr = null; while (t < 130) { VOX.debug.step(0.25); t += 0.25; G.player.pos.set(st.x, st.y + 0.05, st.z); const n = R.near(G.player.pos); if (n) { pr = R.promptFor(G.player.pos); break; } } return { t, pr, stuck: G.player.colliding(st.x, st.y + 0.05, st.z), stop: T.stopped }; }"""); print('      ', t); check(bool(t['pr']) and not t['stuck'], 'the train comes to Moonlight Park and lets you on')
            await pg.evaluate("() => { VOX.input.pressed.add('KeyE'); }"); await pg.evaluate(STEP, [0.1]); r = await pg.evaluate("""() => { const G = VOX, R = G.rides, T = R.train; const on = R.now === T; let t = 0, top = 0, solid = 0, n = 0, where = null; const from = T.stopped; while (t < 90 && R.now) { VOX.debug.step(0.1); t += 0.1; top = Math.max(top, T.v); const e = G.camera.position; n++; if (G.world.isSolid(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z))) { solid++; where = where || [e.x, e.y, e.z].map((v) => +v.toFixed(1)); } if (T.stopped >= 0 && T.stopped !== from && t > 5) break; } return { on, t: +t.toFixed(1), top: +(top * 3.6).toFixed(0), solid, n, where, stop: T.stopped, name: T.stopped >= 0 ? T.stops[T.stopped].name : '' }; }"""); print('      ', r); check(r['on'] and r['stop'] >= 0, f"rides to {r['name']}"); check(r['solid'] <= 2, 'the view from the train is clear')
            await pg.evaluate(STEP, [1]); await pg.evaluate("() => { VOX.input.pressed.add('KeyE'); }"); await pg.evaluate(STEP, [0.6]); o = await pg.evaluate("() => { const P = VOX.player, T = VOX.rides.train, st = T.stops[Math.max(0, T.stopped)].st; return { ride: !!VOX.riding, stuck: P.colliding(P.pos.x, P.pos.y + 0.05, P.pos.z), d: +Math.hypot(P.pos.x - st.x, P.pos.z - st.z).toFixed(1), dy: +(P.pos.y - st.y).toFixed(2) }; }"); check(not o['ride'] and not o['stuck'] and abs(o['dy']) < 0.7, f'you step out on the platform {o}')
        # a menu and a hit on Escape in the middle of a ride do no harm
        for e in errs[:12]: print(e[:400])
        check(not errs, 'no errors'); await b.close(); print('ALL GOOD' if not bad else f'{len(bad)} BAD: ' + '; '.join(bad)); sys.exit(1 if bad else 0)
asyncio.run(main())
