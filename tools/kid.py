# A pretend child: walks with the real keys along real ground, presses E, taps the buttons in the windows. Used by play_*.py
from common import *
KID = r"""() => { const G = VOX; const K = window.KID = { log: [], t0: performance.now(), clock: 0, last: '', stuck: 0 };
  K.note = (s) => { K.log.push(`[${K.clock.toFixed(0)}s] ${s}`); };
  K.look = () => { const e = document.getElementById('say'), s = e && e.classList.contains('show') ? e.textContent.trim().replace(/\s+/g, ' ') : ''; if (s && s !== K.last) { K.last = s; K.note('says: ' + s.slice(0, 170)); } };
  K.step = (s) => { let n = Math.round(s / 0.05); while (n-- > 0) { G.debug.step(0.05); K.clock += 0.05; if (n % 5 === 0) K.look(); } };
  K.prompt = () => [...document.querySelectorAll('#prompt .key')].map((e) => e.textContent.trim().replace(/\s+/g, ' ')).join(' | ');
  K.press = (c) => { G.input.pressed.add(c); K.step(0.1); };
  // walk for at most `max` seconds towards {x, y, z}; returns how it went
  K.walk = (goal, max = 60, near = 1.6, run = false) => { const P = G.player, w = G.world, keys = G.input.keys; let path = G.debug.findPath(w, { x: P.pos.x, y: P.pos.y, z: P.pos.z }, goal, { limit: 400000, tall: 2, down: 3, near: true, swim: true }); if (!path) return { ok: false, why: 'no way', at: P.pos.toArray().map(Math.round) }; let i = 1, t = 0, still = 0, lx = P.pos.x, lz = P.pos.z, stuck = 0, re = 0; const end = path[path.length - 1]; keys.add('KeyW'); if (run) keys.add('ShiftLeft');
    while (t < max && G.state === 'play' && !G.riding) { while (i < path.length && Math.hypot(path[i].x - P.pos.x, path[i].z - P.pos.z) < 0.55) i++; const q = path[Math.min(i, path.length - 1)]; if (Math.hypot(goal.x - P.pos.x, goal.z - P.pos.z) < near && Math.abs((goal.y ?? P.pos.y) - P.pos.y) < 2.6) break; if (i >= path.length) break; P.yaw = Math.atan2(q.x - P.pos.x, q.z - P.pos.z) + Math.PI; if (q.y > P.pos.y + 0.4 && P.onGround) G.input.pressed.add('Space'); K.step(0.1); t += 0.1; const mv = Math.hypot(P.pos.x - lx, P.pos.z - lz); lx = P.pos.x; lz = P.pos.z; if (mv < 0.05) still += 0.1; else still = 0; if (still > 1.6) { stuck++; still = 0; path = G.debug.findPath(w, { x: P.pos.x, y: P.pos.y, z: P.pos.z }, goal, { limit: 400000, tall: 2, down: 3, near: true, swim: true }); i = 1; if (!path || ++re > 6) break; } }
    keys.delete('KeyW'); keys.delete('ShiftLeft'); const d = Math.hypot(goal.x - P.pos.x, goal.z - P.pos.z); K.stuck += stuck; return { ok: d < near + 0.6, t: +t.toFixed(1), d: +d.toFixed(1), stuck, state: G.state, at: P.pos.toArray().map((v) => +v.toFixed(1)), path: path ? path.length : 0, left: +Math.hypot(end.x - goal.x, end.z - goal.z).toFixed(1) }; };
  K.who = (k) => { const n = G.folk.who(k); return n && { x: n.pos.x, y: n.pos.y, z: n.pos.z, name: n.name }; };
  K.face = (x, z) => { const P = G.player; P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z) + Math.PI; };
  // what is in the window: title, words, buttons
  K.win = () => { const e = document.getElementById('pause'); if (!e || e.classList.contains('hidden')) return null; return { title: (e.querySelector('h2') || {}).textContent, say: ((e.querySelector('.fs') || {}).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 260), buttons: [...e.querySelectorAll('.ptile')].map((b) => b.textContent.trim().replace(/\s+/g, ' ')) }; };
  K.tap = (re) => { const b = [...document.querySelectorAll('#pause .ptile, #pause button')].find((q) => new RegExp(re, 'i').test(q.textContent)); if (!b) return false; b.click(); K.look(); return b.textContent.trim().replace(/\s+/g, ' '); };
}"""
class Kid:
    def __init__(self, pg, name='kid'): self.pg = pg; self.name = name; self.n = 0; self.bad = []
    async def start(self): await self.pg.evaluate(KID); await self.pg.evaluate("() => { VOX.debug.freeze = true; }")
    async def ev(self, js, a=None): return await (self.pg.evaluate(js, a) if a is not None else self.pg.evaluate(js))
    async def notes(self):
        for l in await self.ev("() => KID.log.splice(0)"): print('      ', l)
    async def step(self, s): await self.ev("([s]) => KID.step(s)", [s]); await self.notes()
    async def shot(self, n): await self.pg.wait_for_timeout(350); await self.pg.screenshot(path=out(f'{self.name}_{n}'))
    async def walk(self, what, x, y, z, mx=90, near=1.6, run=False):
        await self.ev("() => { if (VOX.state === 'menu') { const b = document.querySelector('#pause [data-x], #hub [data-x], .pclose'); if (b) b.click(); if (VOX.state === 'menu') { VOX.ui.closePanels(); VOX.state = 'play'; VOX.menuKind = null; } KID.step(0.2); } }"); left = mx; r = None; tot = 0; st = 0
        while left > 0:
            r = await self.ev("([g, m, n, run]) => KID.walk(g, m, n, run)", [{'x': x, 'y': y, 'z': z}, min(left, 12), near, run]); await self.notes(); tot += r.get('t', 0); st += r.get('stuck', 0); left -= max(1, r.get('t', 12))
            if r.get('state') == 'battle': await self.flee(); left += 6; continue
            if r['ok'] or r.get('why') or r.get('state') != 'play' or r.get('t', 0) < 11.5: break
        ok = r['ok']; print(('  ok   ' if ok else '  BAD  ') + f"walk to {what}: {tot:.0f} s" + (f', stuck {st}x' if st else '') + ('' if ok else f'  {r}')); 
        if not ok or st > 1: self.bad.append(f'walk to {what} {r}')
        return ok
    # a bold wild Voxling dared us: tap Run, like a child who is on the way to somewhere else
    async def flee(self):
        self.dares = getattr(self, 'dares', 0) + 1; print('       a wild Voxling dares us; we run')
        for _ in range(40):
            if await self.ev("() => VOX.state") != 'battle': return
            await self.ev("() => { const b = [...document.querySelectorAll('#bacts button, #battle-ui button')].find((q) => /run/i.test(q.textContent) && q.offsetParent); if (b) b.click(); VOX.debug.step(0.3); }"); await self.pg.wait_for_timeout(350)
        self.bad.append('could not run from a battle'); print('  BAD  could not run from a battle'); await self.ev("async () => { await Promise.race([VOX.battle.end('fled'), new Promise((r) => setTimeout(r, 2000))]); }")
    async def to(self, k, mx=120, run=False):
        w = await self.ev("([k]) => KID.who(k)", [k]);
        if not w: print('  BAD  nobody called', k); self.bad.append(k); return False
        ok = await self.walk(w['name'], w['x'], w['y'], w['z'], mx, 2.4, run); await self.ev("([x, z]) => { KID.face(x, z); KID.step(0.3); }", [w['x'], w['z']]); return ok
    async def talk(self, k, mx=120, run=False):
        await self.to(k, mx, run); pr = await self.ev("() => KID.prompt()"); print('       prompt:', pr); await self.ev("() => KID.press('KeyE')"); await self.pg.wait_for_timeout(350); w = await self.ev("() => KID.win()"); print('      ', w)
        if not w: self.bad.append(f'no window with {k}'); print('  BAD  no window with', k)
        return w
    async def tap(self, rx, wait=0.5):
        r = await self.ev("([r]) => KID.tap(r)", [rx]); print(f'       taps “{r}”')
        if not r: self.bad.append(f'no button {rx}'); print('  BAD  no button', rx)
        await self.pg.wait_for_timeout(300); await self.step(wait); return r
    async def e(self, wait=0.4): pr = await self.ev("() => KID.prompt()"); print('       E:', pr); await self.ev("() => KID.press('KeyE')"); await self.pg.wait_for_timeout(200); await self.step(wait); return pr
    def done(self): print('\nALL GOOD' if not self.bad else f'\n{len(self.bad)} THINGS: ' + '\n  - '.join([''] + self.bad)); return len(self.bad)
