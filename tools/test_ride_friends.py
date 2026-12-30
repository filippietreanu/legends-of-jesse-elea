# Every ride of the park with a (pretend) friend on it: a friend sits down first, or you do, or you go together, or somebody jumps off half-way.
# Nothing may end up "nowhere" (NaN), everybody comes home, and the ride is free again afterwards.
from common import *
JS = r"""async ([key, how]) => { const G = VOX, R = G.rides, P = G.player, r = R.list.find((q) => q.key === key), S = G.debug.step, bad = new Set(); const at = Array.isArray(r.at) ? r.at[0] : r.at; const V = P.pos.clone(), Q = G.camera.quaternion.clone(); P.pos.set(at.x, at.y + 0.05, at.z); P.vel.set(0, 0, 0); S(0.4);
  const fake = { id: 7, name: 'Elea', has: true, away: false, pos: P.pos.clone().add({ x: 1, y: 0, z: 0.5 }), root: { position: P.pos.clone() } }; G.net.remotes.set(7, fake); const net = (d) => R.net(7, { k: key, ...d });
  const N = r.cabins ? 48 : r.cars && r.kind === 'coaster' ? r.cars.length * 2 : r.kind === 'bumper' ? 7 : r.mounts ? 12 : r.kind === 'ship' ? 16 : r.kind === 'drop' ? 8 : 1;
  const look = (w) => { for (let k = 0; k < N; k++) { r.seat(k, V, Q); if (!Number.isFinite(V.x + V.y + V.z + Q.x + Q.w)) { bad.add(`${w}: seat ${k} is nowhere`); break; } } if (!Number.isFinite(P.pos.x + P.pos.y + P.pos.z + P.yaw)) bad.add(`${w}: you are nowhere`); if (!Number.isFinite(G.camera.position.x + G.camera.quaternion.x)) bad.add(`${w}: the camera is nowhere`); };
  const run = (s, w) => { for (let t = 0; t < s; t += 0.5) { S(0.5); look(w); } }; const seat = r.alone ? 0 : r.cabins ? 5 : 2, go = r.cabins ? { a: 1.3, m: seat >> 2 } : r.mounts ? { a: 0.7 } : r.kind === 'drop' ? { h: 2.6 } : {}; let secs = 0, together = null;
  const home = (w) => { let t = 0; while (t < 220 && !(r.done || r.state === 'end' || r.state === 'wait')) { S(1); look(w); t++; } if (t >= 220) bad.add(`${w}: never comes home`); secs = t; };
  if (how === 'friend') { net({ s: seat }); run(3, 'friend sits'); net({ go: 1, ...go }); run(2, 'friend rides'); home('friend rides'); net({ k: '' }); R.net(7, { k: '' }); run(2, 'friend left'); }
  else if (how === 'both') { if (r.alone) return { skip: true }; net({ s: seat }); run(2, 'friend sits'); R.board(r); run(2.2, 'you sit too'); if (R.now !== r) bad.add('you could not get on'); else { if (r.taken.size < 2 || R.seatNo === seat) bad.add(`same seat ${R.seatNo}`); if (R.phase !== 'ride') { net({ go: 1, ...go }); } run(3, 'together'); together = R.phase; home('together'); run(2, 'end'); R.off(); } R.net(7, { k: '' }); run(2, 'both off'); }
  else if (how === 'after') { if (r.alone) return { skip: true }; R.board(r); run(1.5, 'you sit'); net({ s: R.seatNo === seat ? seat + 1 : seat }); run(4, 'a friend joins'); if (R.phase !== 'ride') bad.add(`it does not leave (${R.phase}, waiting ${R.waitT})`); home('together'); R.off(); R.net(7, { k: '' }); run(2, 'both off'); }
  else if (how === 'jump') { if (r.alone) return { skip: true }; net({ s: seat }); run(1, 'friend sits'); R.board(r); run(2.2, 'you sit too'); net({ go: 1, ...go }); run(3, 'together'); R.net(7, { k: '' }); run(3, 'the friend jumped off'); if (R.now !== r) bad.add('you fell off as well'); if (R.now) { R.jump(); } run(5, 'you jump'); if (R.now || G.riding) bad.add('still on it'); if (G.chute) G.chute.clear(); }
  G.net.remotes.delete(7); R.friends.clear(); P.pos.set(G.world.camp.x + 4, G.world.camp.y + 1, G.world.camp.z + 5); P.vel.set(0, 0, 0); S(1); if (r.act || r.own) bad.add(`not free again (act ${r.act}, own ${r.own}, ${r.state})`); if (R.now || G.riding) { bad.add('still riding at the end'); G.riding = null; R.now = null; } if (G.state !== 'play') bad.add('state ' + G.state); return { bad: [...bad].slice(0, 4), secs, together }; }"""
async def main():
    ok = Check()
    async with async_playwright() as p:
        b = await browser(p); pg, errs = await page(b, 640, 360, storage=save_at('dracula', time=0.42), settings={'quality': 'low', 'viewDist': 64, 'monsters': False}); await cont(pg); await pg.evaluate("() => { VOX.debug.freeze = true; VOX.weather.force('clear'); VOX.spawner.clearWild(); VOX.spawner.enabled = false; for (const x of VOX.pets.list) x.with = false; }")
        keys = await pg.evaluate("() => VOX.rides.list.filter((r) => r.kind !== 'train').map((r) => r.key)"); print('   ', keys)
        for how in ['friend', 'both', 'after', 'jump']:
            for k in keys:
                r = await pg.evaluate(JS, [k, how])
                if not r.get('skip'): ok(f'{how}: {k}', not r['bad'], r['bad'] or f"{r['secs']} s")
        ok('no errors', not errs, errs[:3]); bad = ok.done(); await b.close(); return bad
if __name__ == '__main__': sys.exit(asyncio.run(main()))
