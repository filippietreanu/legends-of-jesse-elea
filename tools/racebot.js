// a bot at the wheel for the tests: it steers with the stick, like a child on a phone, along the best line, and brakes for bends.
// [mode or null, seconds, { k: how fast (1 = as fast as the road allows), clumsy, boost, paint, lvl, fresh: count from now }] → what happened, as JSON
([mode, secs, o]) => {
  const G = VOX, R = G.race.R, I = G.input, t = R.track; o = o || {}; if (o.lvl) R.me.lvl = o.lvl; if (mode) R.start(mode, o.paint || 0); if (mode || o.fresh || !window.BOT) window.BOT = { t: 0, max: 0, res: 0, laps: [], places: [], where: [], lt: 0, air: 0 };
  if (!R._bot) { R._bot = true; const old = R.rescue.bind(R); R.rescue = (s) => { BOT.res++; BOT.where.push([Math.round(R.ps), Math.round(R.lat * 10) / 10, s ? 'crash' : 'lost']); old(s); }; }
  const n = Math.round(secs * 30), W = (a) => Math.atan2(Math.sin(a), Math.cos(a)), at = (s) => ((Math.floor(s / t.ds) % t.n) + t.n) % t.n; let lap = R.lap;
  for (let i = 0; i < n; i++) {
    const v = R.v; if (!v || G.state !== 'play') break; const sp = Math.max(4, v.speed), s = R.ps + 5 + sp * 0.42, p = t.pos(s, R.L[at(s)] * 0.7), e = W(Math.atan2(p.x - v.pos.x, p.z - v.pos.z) - v.h), k2 = at(R.ps + sp * 0.25), top = R.V[k2] * (o.k || 1);
    I.joyX = Math.max(-1, Math.min(1, -e * 3.2)) * (o.clumsy ? 0.6 + Math.sin(BOT.t * 1.7) * 0.5 : 1); I.joyY = v.air ? 0 : v.speed > top + 4 ? -1 : v.speed > top + 1 ? 0 : 1; const free = R.V[k2] > R.R.top * 0.97 && R.V[at(R.ps + sp * 0.25 + 30)] > R.R.top * 0.95; if (o.boost && free && R.turbo > 0.1) I.keys.add('Space'); else I.keys.delete('Space');
    G.debug.step(1 / 30); BOT.t += 1 / 30; BOT.max = Math.max(BOT.max, v.speed); if (v.air) BOT.air += 1 / 30; if (R.lap !== lap) { lap = R.lap; BOT.laps.push(Math.round((R.time - BOT.lt) * 10) / 10); BOT.lt = R.time; BOT.places.push(R.place); } if (R.over) break;
  }
  I.joyX = I.joyY = 0; I.keys.delete('Space'); return JSON.stringify({ st: R.state, time: Math.round(R.time * 10) / 10, lap: R.lap, prog: Math.round(R.prog), place: R.place, max: Math.round(BOT.max), air: Math.round(BOT.air), res: BOT.res, where: BOT.where.slice(-6), laps: BOT.laps, places: BOT.places, sp: R.v ? Math.round(R.v.speed) : null, over: R.over ? { n: R.over.n, coins: R.over.coins, L: R.over.L.map((q) => q[0] + ' ' + q[1].toFixed(1)) } : 0, ai: R.ai.map((a) => Math.round(a.prog)), turbo: Math.round(R.turbo * 100) });
}
