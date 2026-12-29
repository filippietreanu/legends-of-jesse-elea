import * as THREE from 'three';
import { TYPES, SPECIES, SPECIES_BY_ID, monStats, xpToNext, MOVES } from './creatures/species.js';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { itemIcon, petIcon } from './textures.js';
import { BLOCKS, ITEMS, isCrate, RUNE_COLOR } from './blocks.js';
import { BIOME_NAMES } from './world.js';
import { clamp } from './util.js';
import { input } from './input.js';
import { GYMS, GYM_ORDER } from './npcs.js';

const $ = (id) => document.getElementById(id);
import { GLYPH } from './glyphs.js';
import { PLAYER_COLORS } from './player.js';
const MPCOL = [0x2a9d8f, 0xe8403a, 0x3a6ad8, 0xf0b020, 0x9a4ad8, 0xff7ab0, 0x40b850, 0xff8a30];
export const typeDot = (t) => `<span class="tdot" style="background:${TYPES[t].color}" title="${TYPES[t].name}"><svg viewBox="0 0 24 24"><path fill="rgba(10,16,30,.85)" d="${GLYPH[TYPES[t].glyph]}"/></svg></span>`;
export const typeTag = (t) => `<span class="tag" style="background:${TYPES[t].color}">${typeDot(t).replace('class="tdot"', 'class="tdot" style="background:rgba(255,255,255,.35)"')}${TYPES[t].name}</span>`;
const hpClass = (f) => (f < 0.25 ? 'hp low' : f < 0.5 ? 'hp mid' : 'hp');

class Portraits {
  constructor() {
    this.cache = new Map();
    try {
      this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      this.r.setSize(220, 220, false); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.1; this.r.outputColorSpace = THREE.SRGBColorSpace;
      this.scene = new THREE.Scene(); this.scene.add(new THREE.HemisphereLight(0xdfeeff, 0x6a5a4a, 1.6));
      const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(2, 4, 3); this.scene.add(d);
      this.cam = new THREE.PerspectiveCamera(28, 1, 0.05, 100);
    } catch (e) { this.r = null; }
  }
  get(id, radiant = false) {
    const k = id + (radiant ? ':r' : ''); if (this.cache.has(k)) return this.cache.get(k);
    if (!this.r) return '';
    const sp = SPECIES_BY_ID[id]; const mat = makeCreatureMaterial(true); if (radiant) mat.userData.u.uRadiant.value = 1;
    const inst = instantiate(sp.id, sp.build, mat); const root = inst.root; root.rotation.y = -0.55;
    this.scene.add(root); root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root); const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3());
    const r = Math.max(s.x, s.y, s.z) * 0.62; const dist = r / Math.tan((28 * Math.PI) / 360) * 1.05;
    this.cam.position.set(c.x + dist * 0.25, c.y + dist * 0.28, c.z + dist * 0.93); this.cam.lookAt(c);
    this.r.render(this.scene, this.cam);
    const url = this.r.domElement.toDataURL('image/png');
    this.scene.remove(root); mat.dispose();
    this.cache.set(k, url); return url;
  }
}

const frv = new THREE.Vector3();
export class UI {
  constructor(game) {
    this.g = game; this.portraits = new Portraits(); this.npPool = []; this.toastsEl = $('toasts'); this.mmT = 0; this.teamKey = ''; this.hotKey = ''; this.bannerT = null;
    this.mm = $('minimap').getContext('2d'); this.lastBiome = -1; this.hintT = 0;
  }
  show(id, v = true) { $(id).classList.toggle('hidden', !v); }
  setLoading(p, msg) { $('load-bar').style.width = Math.round(p * 100) + '%'; if (msg) $('load-msg').textContent = msg + '…'; }
  tip(t) { $('load-tip').textContent = t; }
  // ---------- title ----------
  title(hasSave, h) {
    const m = $('title-menu'); m.innerHTML = '';
    const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { this.g.audio.init(); this.g.audio.sfx('click'); fn(); }; b.onmouseenter = () => this.g.audio.sfx('hover'); m.appendChild(b); };
    if (h.rejoin) add(`Back to ${h.rejoin.name}'s island 👥`, 'primary', h.rejoin.go);
    if (hasSave) add('Continue Adventure', h.rejoin ? '' : 'primary', h.cont);
    add(hasSave ? 'New Adventure' : 'Begin Adventure', hasSave ? '' : 'primary', h.newGame);
    if (h.friends) add('Play with a friend 👥', '', h.friends);
    if (h.saves) add('Saved Games 💾', '', h.saves);
    if (h.app) add(h.isApp ? 'Bring my games 📲' : 'Get the app 📲', '', h.app);
    add('Settings', '', h.settings); add('How to Play', '', h.help);
    this.show('title');
  }
  // where your friends are when they are not in view: an arrow at the edge of the screen, in their colour
  friends(cam, w, h) {
    const g = this.g, rs = g.net && g.net.active && g.state === 'play' ? g.net.remotes : null; if (!this.fr) this.fr = new Map(); for (const [id, e] of this.fr) if (!rs || !rs.has(id)) { e.remove(); this.fr.delete(id); } if (!rs) return;
    const P = g.player.pos, th = Math.tan(cam.fov * Math.PI / 360);
    for (const r of rs.values()) {
      let e = this.fr.get(r.id); if (!e) { e = document.createElement('div'); e.className = 'fa'; e.innerHTML = '<i></i><span></span>'; $('hud').appendChild(e); this.fr.set(r.id, e); } const d = Math.hypot(r.pos.x - P.x, r.pos.y - P.y, r.pos.z - P.z);
      frv.set(r.pos.x, r.pos.y + 1.2, r.pos.z).applyMatrix4(cam.matrixWorldInverse); const front = -frv.z; const inView = front > 0.2 && Math.abs(frv.x) < front * th * cam.aspect * 0.97 && Math.abs(frv.y) < front * th * 0.95; if (!r.has || inView || d < 2.5) { if (e.style.display !== 'none') e.style.display = 'none'; continue; }
      let ax = frv.x, ay = frv.y * 0.7; if (front < 0) ay -= Math.abs(front) * 0.6 + 0.5; const L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L; const rx = w / 2 - Math.min(74, w * 0.09), ry = h / 2 - Math.min(96, h * 0.2); const k = 1 / Math.max(Math.abs(ax) / rx, Math.abs(ay) / ry); const x = w / 2 + ax * k, y = h / 2 - ay * k;
      e.style.display = ''; e.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) translate(-50%, -50%)`; e.firstChild.style.transform = `rotate(${(Math.atan2(-ay, ax) * 180 / Math.PI).toFixed(0)}deg)`; const key = r.name + '|' + Math.round(d / 5) + '|' + r.color + '|' + r.talk; if (e._k !== key) { e._k = key; e.style.setProperty('--c', '#' + PLAYER_COLORS[r.color % PLAYER_COLORS.length].toString(16).padStart(6, '0')); e.lastChild.textContent = `${r.name} ${Math.round(d)}m`; e.classList.toggle('talk', !!r.talk); }
    }
  }
  // the island picker: for a new adventure, or to travel with your team (opts.travel)
  mapSelect(opts = {}) {
    return new Promise((resolve) => {
      const cur = opts.current, visited = opts.visited || [];
      const tag = (t) => (opts.travel ? (t === cur ? '<div class="here">You are here</div>' : visited.includes(t) ? '<div class="here seen">Visited</div>' : '') : '');
      const btn = (t, label, cls) => `<button class="btn small ${cls}"${opts.travel && t === cur ? ' disabled' : ''}>${opts.travel ? (t === cur ? 'You are here' : 'Sail here ⛵') : label}</button>`;
      const el = $('mapsel'); el.innerHTML = `<h1>${opts.travel ? 'Travel to another island' : 'Choose your island'}</h1><p class="sub">${opts.travel ? 'Your Voxlings, bag, pets, badges and coins come with you. Each island remembers what you built.' : 'Every adventure generates a brand-new island.'}</p><div class="cards">
        <div class="mcard glass" data-t="classic">${tag('classic')}<div class="mpic classic"><div class="sun"></div><div class="hill h1"></div><div class="hill h2"></div><div class="tree t1"></div><div class="tree t2"></div><div class="blossom"></div><img class="mshot" src="isle-classic.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div class="nm">Wild Isles</div><div class="d">Sunny meadows, blossom groves and frozen peaks. Catch 30+ Voxlings, win 8 badges and become Champion!</div>${btn('classic', 'Play Wild Isles', 'primary')}</div>
        <div class="mcard glass xmas" data-t="xmas">${tag('xmas') || '<div class="badge">HOLIDAY SPECIAL</div>'}<div class="mpic xmasbg"><div class="aur"></div><div class="hill h1 snow"></div><div class="hill h2 snow"></div><div class="xtree"></div><div class="gift g1"></div><div class="gift g2"></div><div class="flake f1">❄</div><div class="flake f2">❄</div><div class="flake f3">❄</div><img class="mshot" src="isle-xmas.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div class="nm">Christmas Isle</div><div class="d">Snow, Santa's workshop, elves, reindeer and a cheeky snow goblin, plus 8 holiday-only Voxlings!</div>${btn('xmas', 'Play Christmas Isle', 'gold')}</div>
        <div class="mcard glass lava" data-t="lava">${tag('lava')}<div class="mpic lavabg"><div class="volc"></div><div class="lavaflow"></div><div class="hill h1 ash"></div><div class="hill h2 ash"></div><div class="castle"></div><div class="ember e1"></div><div class="ember e2"></div><div class="ember e3"></div><img class="mshot" src="isle-lava.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div class="nm">Lava Kingdom</div><div class="d">Glowing lava and a giant volcano. Beat Lord Magmaw's Ember Knights and meet a legendary firebird!</div>${btn('lava', 'Play Lava Kingdom', 'lavabtn')}</div>
        <div class="mcard glass norse" data-t="norse">${tag('norse')}<div class="mpic norsebg"><div class="aur"></div><div class="rbow"></div><div class="skyis"></div><div class="mtn m1"></div><div class="mtn m2"></div><div class="wtree"></div><div class="flake f1">❄</div><div class="flake f3">❄</div><img class="mshot" src="isle-norse.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div class="nm">Runeheim</div><div class="d">Viking fjords and the giant World Tree. Hatch a dragon egg, raise your dragon and fly it! The gods wait on Olympus.</div>${btn('norse', 'Play Runeheim', 'norsebtn')}</div>
        <div class="mcard glass egypt" data-t="egypt">${tag('egypt')}<div class="mpic egyptbg"><div class="esun"></div><div class="pyr p1"></div><div class="pyr p2"></div><div class="dune"></div><div class="epalm"></div><img class="mshot" src="isle-egypt.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div class="nm">Sunsand Egypt</div><div class="d">The Nile, the Sphinx and a giant pyramid. Beat the mummy guards to win the Sun Staff, face the gods of Egypt, then ride a jet ski at the beach club!</div>${btn('egypt', 'Play Sunsand', 'egyptbtn')}</div>
        <div class="mcard glass dino" data-t="dino">${tag('dino') || '<div class="badge dinob">NEW!</div>'}<div class="mpic dinobg"><div class="dvol"></div><div class="dsmoke"></div><div class="dneck"></div><div class="dfern f1"></div><div class="dfern f2"></div><img class="mshot" src="isle-dino.jpg" alt="" loading="lazy" onerror="this.remove()"></div><div class="nm">Dino Island</div><div class="d">Dinosaurs roam the jungle, a volcano smokes, and mammoths wander the ice age in the north. Dig up fossils, hatch dino eggs and face the mighty Tyrannox!</div>${btn('dino', 'Play Dino Island', 'dinobtn')}</div>
      </div><div class="menu" style="margin-top:22px"><button class="btn small" id="mapsel-back">Back</button></div>`;
      const done = (t) => { this.show('mapsel', false); resolve(t); };
      el.querySelectorAll('.mcard').forEach((c) => { c.onmouseenter = () => this.g.audio.sfx('hover'); c.onclick = () => { if (opts.travel && c.dataset.t === cur) return; this.g.audio.sfx('click'); done(c.dataset.t); }; });
      $('mapsel-back').onclick = () => { this.g.audio.sfx('click'); done(null); };
      this.show('mapsel');
    });
  }
  starter(ids, onPick) {
    const el = $('starter-cards'); el.innerHTML = '';
    ids.forEach((id) => {
      const sp = SPECIES_BY_ID[id]; const d = document.createElement('div'); d.className = 'scard glass';
      d.innerHTML = `<img src="${this.portraits.get(id)}"><div class="nm">${sp.name}</div><div>${sp.types.map(typeTag).join(' ')}</div><div class="d">${sp.desc}</div><div style="margin-top:12px"><button class="btn primary small">Choose ${sp.name}</button></div>`;
      d.onmouseenter = () => { this.g.audio.sfx('hover'); this.g.onStarterHover?.(id); };
      d.querySelector('button').onclick = (e) => { e.stopPropagation(); this.g.audio.sfx('click'); onPick(id); };
      d.onclick = () => this.g.onStarterHover?.(id);
      el.appendChild(d);
    });
    this.show('starter');
  }
  // ---------- HUD ----------
  hotbar() {
    const inv = this.g.inv; const key = inv.slots.map((s) => s + ':' + (s ? inv.count(s) : 0) + ':' + (s ? Math.round(inv.dura(s) * 20) : 0)).join('|') + '#' + inv.sel;
    if (key === this.hotKey) return; this.hotKey = key;
    const el = $('hotbar'); el.innerHTML = '';
    inv.slots.forEach((s, i) => {
      const d = document.createElement('div'); d.className = 'slot' + (i === inv.sel ? ' sel' : '') + (!s || inv.count(s) <= 0 ? ' empty' : '');
      const du = s && inv.count(s) > 0 ? inv.dura(s) : 1;
      d.innerHTML = `<span class="k">${i + 1}</span>${s ? `<img src="${itemIcon(s)}">` : ''}${s && inv.count(s) > 1 || (s && inv.count(s) > 0 && du >= 1) ? `<span class="n">${inv.count(s)}</span>` : ''}${du < 1 ? `<span class="dura"><i style="width:${Math.max(4, du * 100)}%;background:${du > 0.5 ? '#5ae06a' : du > 0.2 ? '#ffd24a' : '#ff4a4a'}"></i></span>` : ''}`;
      d.onpointerdown = (e) => { if (!input.touch) return; e.preventDefault(); inv.sel = i; this.showItemName(); this.g.audio.sfx('click'); };
      el.appendChild(d);
    });
  }
  showItemName() { const s = this.g.inv.slots[this.g.inv.sel]; const el = $('item-name'); el.textContent = s ? this.g.inv.name(s) : 'Empty hand'; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this._inT); this._inT = setTimeout(() => el.classList.remove('show'), 1600); }
  team() {
    const t = this.g.team; const key = t.map((m) => `${m.uid}:${m.hp}:${m.level}:${m.xp}`).join('|') + (this.g.companionOut ? 'c' : '');
    if (key === this.teamKey) return; this.teamKey = key;
    const el = $('team'); el.innerHTML = '';
    // the lead Voxling gets the full card; the rest of the team sits underneath as small portraits with their health
    const m = t[0];
    if (m) {
      const sp = SPECIES_BY_ID[m.species]; const st = monStats(m); const f = m.hp / st.hp;
      const d = document.createElement('div'); d.className = 'mon lead';
      d.innerHTML = `<div class="pic"><img src="${this.portraits.get(m.species, m.radiant)}"></div><div class="info"><div class="nm">${m.radiant ? '<span style="color:#ffd46a">✦</span>' : ''}${sp.name} ${sp.types.map(typeDot).join('')}<span class="lv">Lv ${m.level}</span></div><div class="${hpClass(f)}"><div style="width:${clamp(f, 0, 1) * 100}%"></div></div><div class="xp"><div style="width:${clamp(m.xp / xpToNext(m.level), 0, 1) * 100}%"></div></div></div>`;
      el.appendChild(d);
    }
    if (t.length > 1) {
      const mini = document.createElement('div'); mini.className = 'mini';
      mini.innerHTML = t.slice(1).map((o) => { const f = clamp(o.hp / monStats(o).hp, 0, 1); return `<div class="mm${o.hp <= 0 ? ' ko' : ''}"><div class="mp"><img src="${this.portraits.get(o.species, o.radiant)}" alt=""></div><div class="${hpClass(f)}"><div style="width:${f * 100}%"></div></div></div>`; }).join('');
      el.appendChild(mini);
    }
  }
  prompt(items) {
    const k = items.map((i) => i.join(':')).join('|') + (input.touch ? 't' : ''); if (k === this._pk) return; this._pk = k; document.body.classList.toggle('has-prompt', items.length > 0);
    const code = { F: 'KeyF', E: 'KeyE', 1: 'Digit1', G: 'KeyG', H: 'KeyH', R: 'KeyR' };
    const icon = { F: '⚔', E: '✋', 1: '◉', G: '🎒', H: '🐕' };
    $('prompt').innerHTML = items.map(([key, label]) => `<span class="key${key === 'RMB' ? ' rmb' : ''}" data-k="${key}"><b>${input.touch ? (icon[key] || key) : key}</b>${label}</span>`).join('');
    $('prompt').querySelectorAll('[data-k]').forEach((b) => b.onpointerdown = (e) => { if (!input.touch) return; e.preventDefault(); e.stopPropagation(); const c = code[b.dataset.k]; if (c) input.pressed.add(c); this.g.audio.sfx('click'); });
  }
  petsHud() {
    const g = this.g; if (!g.pets) return; const ps = g.pets.list.filter((p) => p.with); const away = g.pets.list.filter((p) => !p.with && p.ownMode);
    const key = ps.map((p) => `${p.id}:${p.mode}:${Math.round(p.hp)}:${p.injured ? 1 : 0}:${p.runes.join(',')}:${p.ownMode ? '' : Math.ceil(p.summonT / 10)}:${p.isDragon ? p.color + p.stage + p.name : ''}`).join('|') + '/' + away.map((p) => p.id + (p.isDragon ? p.color : '')).join(',') + (input.touch ? 't' : ''); if (key === this.petsKey) return; this.petsKey = key;
    const el = $('pets-hud'); const mc = { follow: '#4ff0d8', attack: '#ff7a5a', stay: '#9fb0cc' }; const icon = (p) => (p.isDragon ? petIcon('dragon', p.color) : petIcon(p.id));
    const label = (p) => (p.injured ? 'INJURED' : p.ownMode ? p.mode.toUpperCase() + (input.touch ? '' : ' · ' + (p.key || 'H')) : (input.touch ? '' : 'HELPING · ') + Math.max(0, Math.ceil(p.summonT)) + 's');
    el.innerHTML = ps.map((p) => `<div class="pcard${p.injured ? ' hurt' : ''}" data-pet="${p.id}" title="${p.ownMode ? `Tap (or press ${p.key || 'H'}) to change what ${p.name} does` : ''}"><img src="${icon(p)}"><div class="pi"><div class="pn">${p.name}${p.runes.map((r) => `<span class="rd" style="background:#${RUNE_COLOR[r].toString(16).padStart(6, '0')}"></span>`).join('')}</div><div class="${p.hp < p.maxHp * 0.3 ? 'hp low' : 'hp'}"><div style="width:${p.hp / p.maxHp * 100}%"></div></div><div class="pm" style="color:${p.injured ? '#ff8a8a' : mc[p.mode] || '#ffd24a'}">${label(p)}</div></div></div>`).join('')
      + (away.length ? `<div class="phome">${away.map((p) => `<div class="pchip" data-call="${p.id}" title="${p.name} is at home. Tap to call ${p.name} back"><img src="${icon(p)}"><span>🏠</span></div>`).join('')}</div>` : '');
    if (input.touch) document.documentElement.style.setProperty('--petsw', Math.ceil(el.offsetWidth + 22) + 'px');
    el.querySelectorAll('[data-pet]').forEach((d) => d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); const p = g.pets.list.find((x) => x.id === d.dataset.pet); if (p && p.ownMode) { g.pets.cycleMode(p); g.audio.sfx('click'); } });
    el.querySelectorAll('[data-call]').forEach((d) => d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); const p = g.pets.list.find((x) => x.id === d.dataset.call); if (p) { g.pets.setMode(p, 'follow'); g.audio.sfx('click'); } });
  }
  questsHud() {
    const g = this.g; if (!g.quests || !g.started) return; g.quests.ensure();
    const key = g.quests.list.map((q) => `${q.id}:${q.have}:${q.done}`).join('|'); if (key === this.questsKey) return; this.questsKey = key;
    $('quests-hud').innerHTML = `<div class="qh">TODAY'S QUESTS</div>` + g.quests.list.map((q) => `<div class="qi ${q.done ? 'done' : ''}"><span>${q.done ? '✓' : '○'}</span>${g.quests.text(q)}<b>${q.done ? '' : `${q.have}/${q.need}`}</b></div>`).join('');
  }
  coinsHud() { /* coins now live in the clock pill (see clock()) */ }
  vehHud() {
    const info = (this.g.vehicles && this.g.vehicles.hudInfo()) || (this.g.armor && this.g.armor.hudInfo()); const el = $('veh-hud');
    if (!info) { if (this._vk) { this._vk = ''; el.classList.add('hidden'); } return; }
    const key = `${info.type}:${info.speed}:${info.alt}:${Math.round(info.thr * 20)}:${info.cells}:${info.rockets}:${info.tnt}:${Math.round(info.hp * 40)}:${Math.round(info.fuel * 40)}:${info.fuelItems}`; if (key === this._vk) return; this._vk = key; el.classList.remove('hidden');
    const bar = (lab, f, col) => `<span class="thr">${lab}<div><div style="width:${Math.max(3, Math.round(f * 100))}%;background:${col}"></div></div></span>`;
    const hpCol = info.hp > 0.5 ? '#5ae06a' : info.hp > 0.25 ? '#ffd24a' : '#ff4a4a';
    if (info.type === 'suit') { el.innerHTML = `<span style="white-space:nowrap"><img src="${itemIcon('sky_suit')}" style="width:24px;height:24px;vertical-align:-7px"> Sky Suit</span><span>⚡ ${info.speed} <small>km/h</small></span><span>⬆ ${info.alt} <small>m</small></span>${bar('POWER', info.fuel, info.fuel > 0.25 ? 'linear-gradient(90deg,#2ad8c8,#9affff)' : '#ff8a4a')}${bar('ARMOUR', info.hp, hpCol)}<span class="am"><img src="${itemIcon('energy_cell')}">${info.cells}</span>`; return; }
    if (info.type === 'dragon') { el.innerHTML = `<span><img src="${petIcon('dragon', info.color)}" style="width:26px;height:26px;vertical-align:-8px"> ${info.name}</span><span>⚡ ${info.speed} <small>km/h</small></span><span>⬆ ${info.alt} <small>m</small></span>${bar('HEALTH', info.hp, hpCol)}${bar('FIRE', info.fuel, 'linear-gradient(90deg,#ff5a1a,#ffd24a)')}`; return; }
    el.innerHTML = `${bar('CONDITION', info.hp, hpCol)}${bar(`FUEL <small>(+${info.fuelItems})</small>`, info.fuel, info.fuel > 0.25 ? '#4ff0d8' : '#ff8a4a')}<span>⚡ ${info.speed} <small>km/h</small></span>${info.type !== 'kart' ? `<span>⬆ ${info.alt} <small>m</small></span>` : ''}${info.type === 'plane' ? `<span class="thr">THROTTLE<div><div style="width:${Math.round(info.thr * 100)}%"></div></div></span><span class="am"><img src="${itemIcon('b:115')}">${info.tnt}</span>` : ''}${info.type === 'heli' ? `<span class="am"><img src="${itemIcon('energy_cell')}">${info.cells}</span><span class="am"><img src="${itemIcon('rocket')}">${info.rockets}</span>` : ''}`;
  }
  badgesHud() {
    const g = this.g; const total = g.world.gyms.length; const key = [...g.badges].join(',') + '/' + total + (g.champion ? 'c' : '');
    if (key === this._bk) return; this._bk = key; const el = $('badges-hud');
    if (!total) { el.style.display = 'none'; return; } el.style.display = '';
    el.innerHTML = `<svg class="medal" viewBox="0 0 24 24" aria-label="Badges"><path fill="#4f8cff" d="M6 1h5l2 6-4 2z"/><path fill="#ff5a6a" d="M18 1h-5l-2 6 4 2z"/><circle cx="12" cy="15" r="7" fill="#ffcf4a" stroke="#a87410" stroke-width="1.6"/><path fill="#fff6c8" d="M12 10.6l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/></svg>${g.champion ? `<img class="cr" src="${itemIcon('crown')}">` : ''}${GYM_ORDER.filter((t) => g.world.gyms.some((A) => A.type === t)).map((t) => (g.badges.has(t) ? `<img class="bd" src="${itemIcon('badge_' + t)}" title="${GYMS[t].badge}">` : '<span class="e"></span>')).join('')}<span class="bn">${g.badges.size}/${total}</span>`;
  }
  badgeCard(type, title, sub, foot) {
    const el = $('badgecard'); const isItem = type !== 'crown' && !!ITEMS[type]; const icon = type === 'crown' ? itemIcon('crown') : isItem ? itemIcon(type) : itemIcon('badge_' + type);
    el.innerHTML = `<div class="k">${type === 'crown' ? 'NEW CHAMPION' : isItem ? 'NEW TREASURE' : 'BADGE EARNED'}</div><img src="${icon}"><div class="nm">${title}</div><div class="d">${sub}</div><div class="d" style="color:#ffe39a">${foot}</div>`;
    el.classList.add('show'); clearTimeout(this._bcT); this._bcT = setTimeout(() => el.classList.remove('show'), 4200);
  }
  crosshair(target) { $('crosshair').classList.toggle('target', !!target); }
  breakbar(p) { const b = $('breakbar'); if (p <= 0) { b.classList.add('hidden'); return; } b.classList.remove('hidden'); b.firstChild.style.width = Math.round(p * 100) + '%'; }
  toast(text, kind = '', icon = null) {
    const d = document.createElement('div'); d.className = 'toast ' + kind; d.innerHTML = (icon ? `<img src="${icon}">` : '') + `<span>${text}</span>`;
    this.toastsEl.appendChild(d); while (this.toastsEl.children.length > 6) this.toastsEl.firstChild.remove();
    setTimeout(() => d.classList.add('out'), 3200); setTimeout(() => d.remove(), 3700);
  }
  banner(a, b = '', ms = 2800) {
    const el = $('banner'); el.querySelector('.b1').textContent = a; el.querySelector('.b2').textContent = b; el.classList.add('show'); document.body.classList.add('has-banner');
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => { el.classList.remove('show'); document.body.classList.remove('has-banner'); }, ms);
  }
  // a little timer chip above the hotbar for timed games (Ring Dash, hide and seek). It shows even with hints turned off.
  gameChip(html) { const el = $('gamechip'); if (!el) return; if (!html) { el.classList.add('hidden'); el.innerHTML = ''; return; } el.classList.remove('hidden'); if (el.innerHTML !== html) el.innerHTML = html; }
  hint(text, ms = 6000) { if (this.g.settings && this.g.settings.hints === false) return; const h = $('hint'); h.textContent = text; h.style.opacity = 1; clearTimeout(this.hintT); this.hintT = setTimeout(() => (h.style.opacity = 0), ms); }
  capCard(sp, mon) {
    const el = $('capcard');
    el.innerHTML = `<div class="new">NEW JOURNAL ENTRY · #${String(sp.index).padStart(2, '0')}</div><img src="${this.portraits.get(sp.id, mon && mon.radiant)}"><div class="nm">${mon && mon.radiant ? '✦ ' : ''}${sp.name}</div><div style="margin-top:6px">${sp.types.map(typeTag).join(' ')}</div><div class="d">${sp.desc}</div>`;
    el.classList.add('show'); clearTimeout(this._ccT); this._ccT = setTimeout(() => el.classList.remove('show'), 6500);
  }
  nameplates(list, cam, W, H) {
    const root = $('nameplates');
    while (this.npPool.length < list.length) { const d = document.createElement('div'); d.className = 'np'; root.appendChild(d); this.npPool.push({ el: d, key: '' }); }
    const v = new THREE.Vector3();
    this.npPool.forEach((p, i) => {
      const it = list[i]; if (!it) { if (p.el.style.display !== 'none') p.el.style.display = 'none'; return; }
      v.copy(it.pos).project(cam);
      if (v.z > 1 || v.z < -1) { p.el.style.display = 'none'; return; }
      p.el.style.display = 'flex'; p.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`;
      const key = it.html; if (p.key !== key) { p.el.innerHTML = key; p.key = key; }
    });
  }
  clock() {
    const s = this.g.sky; const h = s.hour; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
    const night = s.isNight; const day = this.g.dayCount;
    const icon = night ? `<svg width="15" height="15" viewBox="0 0 24 24"><path fill="#cfd8ff" d="${GLYPH.moon}"/></svg>` : `<svg width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffd46a"/><g stroke="#ffd46a" stroke-width="2"><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/></g></svg>`;
    const txt = `${icon}<span>Day ${day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</span><i class="sep"></i><span class="cn"><i class="coin"></i>${this.g.coins | 0}</span>${this.g.net && this.g.net.active ? `<i class="sep"></i><span style="color:#9fffe8">👥${this.g.net.count}</span>` : ''}`;
    if (txt !== this._ck) { $('clock').innerHTML = txt; this._ck = txt; }
  }
  biome(b) {
    if (b === this.lastBiome) return; const first = this.lastBiome === -1; this.lastBiome = b;
    const bn = this.g.world.biomeName(b); $('biome-label').textContent = bn;
    if (!first && this.g.state === 'play') { if (!this._biomeSeen) this._biomeSeen = new Set(); this.banner(bn, this._biomeSeen.has(b) ? '' : 'New area discovered', 2600); this._biomeSeen.add(b); }
  }
  minimap(dt) {
    this.mmT -= dt; if (this.mmT > 0) return; this.mmT = 1 / 30;
    const g = this.g, c = this.mm, P = g.player.pos, S = 176, sc = 1.3;
    c.save(); c.fillStyle = '#1a4a78'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(g.player.yaw); c.scale(sc, sc); c.imageSmoothingEnabled = false;
    c.drawImage(g.mapCanvas, -P.x, -P.z);
    for (const cr of g.world.crates) { if (Math.hypot(cr.x - P.x, cr.z - P.z) < 70 && isCrate(g.world.get(cr.x, cr.y, cr.z))) { c.fillStyle = '#ffcf4a'; c.fillRect(cr.x - P.x - 1.5, cr.z - P.z - 1.5, 3, 3); } }
    for (const r of g.rangers.list) { if (r.defeated || Math.hypot(r.pos.x - P.x, r.pos.z - P.z) > 75) continue; c.save(); c.translate(r.pos.x - P.x, r.pos.z - P.z); c.rotate(Math.PI / 4); c.fillStyle = '#ff5f6d'; c.strokeStyle = '#000'; c.lineWidth = 0.6; c.fillRect(-2.2, -2.2, 4.4, 4.4); c.strokeRect(-2.2, -2.2, 4.4, 4.4); c.restore(); }
    if (g.homes && g.homes.base) { const b = g.homes.base; const dx = b.x - P.x, dz = b.z - P.z; if (dx * dx + dz * dz < 110 * 110) { c.save(); c.translate(dx, dz); c.fillStyle = '#ffd24a'; c.strokeStyle = '#000'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-4, 0); c.lineTo(0, -4); c.lineTo(4, 0); c.lineTo(3, 0); c.lineTo(3, 3.5); c.lineTo(-3, 3.5); c.lineTo(-3, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
    for (const A of g.world.arenas) { const dx = A.cx - P.x, dz = A.cz - P.z; if (dx * dx + dz * dz > 110 * 110) continue; const col = A.type ? TYPES[A.type].color : A.theme === 'grand' ? '#ffcf4a' : A.theme === 'village' ? '#ff5f6d' : A.theme === 'lair' ? '#ff7a3a' : A.theme === 'olympus' ? '#ffe28a' : A.theme === 'pyramid' ? '#ffd24a' : A.theme === 'sphinx' ? '#e8c890' : A.theme === 'temple' ? '#ffb040' : A.theme === 'village_e' ? '#3ad8c8' : A.theme === 'beach' ? '#5ac8ff' : '#8fe8ff'; const got = A.type && g.badges.has(A.type);
      c.save(); c.translate(dx, dz); c.fillStyle = got ? '#8a93a6' : col; c.strokeStyle = '#000'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(Math.cos(a) * 4, Math.sin(a) * 4); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
    c.fillStyle = '#ff8a3a'; c.beginPath(); c.arc(g.world.camp.x - P.x, g.world.camp.z - P.z, 2.6, 0, 6.3); c.fill();
    if (g.pets && g.pets.home) { const H = g.pets.home; c.fillStyle = '#ffb0d8'; c.beginPath(); c.arc(H.x - P.x, H.z - P.z, 2.4, 0, 6.3); c.fill(); }
    if (g.vehicles) for (const v of g.vehicles.list) { if (v === g.riding) continue; c.fillStyle = '#4ff0d8'; c.fillRect(v.pos.x - P.x - 2, v.pos.z - P.z - 2, 4, 4); }
    { const q = g.family && g.family.nextRing(); if (q) { let dx = q.x - P.x, dz = q.z - P.z; const L = Math.hypot(dx, dz); if (L > 62) { dx *= 62 / L; dz *= 62 / L; } g.family.drawMark(c, dx, dz, 3); } }
    { const T = g.treasureHunt; if (T && T.theme === g.world.theme && g.noah) { let dx = T.x + 0.5 - P.x, dz = T.z + 0.5 - P.z; const L = Math.hypot(dx, dz); if (L > 62) { dx *= 62 / L; dz *= 62 / L; } g.noah.drawX(c, dx, dz, 3.2); } }
    if (g.net && g.net.active) for (const r of g.net.remotes.values()) { const dx = r.pos.x - P.x, dz = r.pos.z - P.z; const L = Math.hypot(dx, dz); const k = L > 64 ? 64 / L : 1; c.fillStyle = '#' + MPCOL[r.color % MPCOL.length].toString(16).padStart(6, '0'); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(dx * k, dz * k, 3.2, 0, 6.3); c.fill(); c.stroke(); }
    if (g.monsters) for (const m of g.monsters.list) { if (!m.alive) continue; const dx = m.pos.x - P.x, dz = m.pos.z - P.z; if (dx * dx + dz * dz > 4900) continue; c.fillStyle = '#b08aff'; c.strokeStyle = '#000'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(dx, dz - 2.4); c.lineTo(dx + 2.2, dz + 1.8); c.lineTo(dx - 2.2, dz + 1.8); c.closePath(); c.fill(); c.stroke(); }
    for (const cr of g.spawner.list) { if (!cr.root.visible) continue; const dx = cr.pos.x - P.x, dz = cr.pos.z - P.z; if (dx * dx + dz * dz > 4900) continue; c.fillStyle = cr.wild ? TYPES[cr.sp.types[0]].color : '#ffffff'; c.beginPath(); c.arc(dx, dz, cr.wild ? 1.6 : 1.9, 0, 6.3); c.fill(); }
    c.restore();
    c.save(); c.translate(S / 2, S / 2); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(0, 2.5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore();
    const n = document.querySelector('#minimap-wrap .n'); const a = g.player.yaw; n.style.left = (S / 2 + Math.sin(-a) * -78 + 0) + 'px'; n.style.top = (S / 2 - Math.cos(-a) * 78 - 8) + 'px'; n.style.transform = 'translateX(-50%)';
  }
  // ---------- pause & settings ----------
  // the pause menu: a tidy Menu tab of big buttons, Settings in four sections, and Controls. From the title it opens on Settings.
  pause(h) { this._pauseH = h; this.pauseTab = h.tab || ((h.buttons || []).length > 1 ? 'menu' : 'settings'); this.setTab = this.setTab || 'graphics'; this.renderPause(); this.show('pause'); this.show('dim'); }
  renderPause() {
    const h = this._pauseH, el = $('pause'), s = this.g.settings, g = this.g; const touchy = g.touchCapable;
    const seg = (key, opts) => `<div class="seg" data-k="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(s[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const range = (key, min, max, step, fmt) => `<div class="rng"><input type="range" min="${min}" max="${max}" step="${step}" data-k="${key}" value="${s[key]}"><output>${fmt ? fmt(s[key]) : ''}</output></div>`;
    const row = (label, ctl, sub) => `<div class="row"><label>${label}${sub ? `<small>${sub}</small>` : ''}</label>${ctl}</div>`;
    const onOff = (key, rev) => seg(key, rev ? [[true, 'On'], [false, 'Off']] : [[false, 'Off'], [true, 'On']]);
    const pct = (v) => Math.round(v * 100) + '%';
    const btns = h.buttons || []; const menuTab = btns.length > 1;
    const tabs = [...(menuTab ? [['menu', '☰', 'Menu']] : []), ['settings', '⚙', 'Settings'], ['controls', '🎮', 'Controls']];
    let body = '';
    if (this.pauseTab === 'menu') {
      const icon = (l) => (/resume/i.test(l) ? '▶️' : /^save game/i.test(l) ? '💾' : /together/i.test(l) ? '👥' : /sail/i.test(l) ? '⛵' : /quit/i.test(l) ? '🏠' : /get the app|bring my/i.test(l) ? '📲' : /update/i.test(l) ? '✨' : /island/i.test(l) ? '🏝️' : /name/i.test(l) ? '✏️' : '•');
      const hub = g.started && !h.noHub ? `<div class="phub">${[['team', '🐾', 'My Voxlings', 'Heal, level up, evolve'], ['items', '🎒', 'Bag', 'Potions and items'], ['craft', '🔨', 'Crafting', 'Make and build'], ['journal', '📖', 'Journal', 'Every Voxling'], ['map', '🗺️', 'Map', 'Find your way']].map(([k, i, l, sub]) => `<button class="phtile" data-hub="${k}"><span class="pi">${i}</span><b>${l}</b><small>${sub}</small></button>`).join('')}</div>` : '';
      body = hub + `<div class="ptiles">${btns.map((b, i) => `<button class="ptile ${i === 0 ? 'primary' : ''}" data-b="${i}"><span class="pi">${icon(b[0])}</span><span>${b[0].replace(/\s*[💾👥⛵]\s*$/u, '')}</span></button>`).join('')}<button class="ptile" data-go="settings"><span class="pi">⚙️</span><span>Settings</span></button><button class="ptile" data-go="help"><span class="pi">❓</span><span>How to play</span></button></div>`;
    } else if (this.pauseTab === 'settings') {
      const st = this.setTab; const secs = [['graphics', '🖼️ Graphics'], ['sound', '🔊 Sound'], ['controls', '🕹️ Controls'], ['game', '🌍 Game']];
      let rows = '';
      if (st === 'graphics') rows = row('Quality', seg('quality', [['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ray', 'Ray Traced']]), s.autoQuality ? 'Auto: adjusts itself to keep the game smooth' : '') + row('Auto quality', onOff('autoQuality', true), 'Lowers detail automatically if the game gets slow') + row('Test my graphics', '<button class="btn small" id="gfx-test">Start the test</button>', 'A half-minute flight that finds the best look for this device')
        + row('View distance', range('viewDist', 96, 240, 8, (v) => v + ' m')) + row('Field of view', range('fov', 60, 100, 1, (v) => v + '°')) + row('Brightness', range('brightness', 0.7, 1.5, 0.05, pct))
        + row('Camera shake', onOff('shake', true), 'Shakes the screen for big bangs') + row('Show FPS', onOff('fps'));
      else if (st === 'sound') rows = row('Music', range('music', 0, 1, 0.05, pct)) + row('Effects', range('sfx', 0, 1, 0.05, pct)) + row('Friends\' voices', range('voice', 0, 1, 0.05, pct), 'When you talk to each other while playing together') + (touchy ? row('Vibration', onOff('vibrate', true), 'Buzz when you get hit or catch a Voxling (Android)') : '');
      else if (st === 'controls') rows = row('Look sensitivity', range('sens', 0.2, 2.5, 0.05, (v) => v.toFixed(2) + '×')) + row('Invert look up/down', onOff('invertY')) + row('Auto-jump', onOff('autoJump', true), 'Hop up one block by walking into it')
        + (touchy ? row('Touch controls', seg('touch', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']])) + row('Button size', seg('btnSize', [[0.85, 'Small'], [1, 'Normal'], [1.18, 'Large']])) + row('Left-handed', onOff('lefty'), 'Buttons on the left, move stick on the right') + row('Full screen', '<button class="btn small" id="fs-btn">Go full screen</button>') : '');
      else rows = (g.started && !g.net?.isGuest ? row('Your name', `<input id="hero-name" maxlength="14" value="${g.heroName || ''}" placeholder="Type your name" autocomplete="off" style="width:190px;font:inherit;font-weight:800;font-size:15px;padding:7px 10px;border-radius:9px;border:1px solid var(--line);background:#16213a;color:#fff">`, 'Friends, Tata and your cousin Noah call you this') : '') + row('Night monsters', onOff('monsters', true)) + row('Peaceful mode', onOff('peaceful'), 'Monsters and wild dragons never attack you or your pets') + row('Day length', seg('dayLength', [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']]), 'How long a whole day and night lasts')
        + row('Jacket colour', `<div class="seg swatch" data-k="color">${PLAYER_COLORS.map((c, i) => `<button data-v="${i}" class="${(s.color | 0) === i ? 'on' : ''}" aria-label="Colour ${i + 1}"><i style="background:#${c.toString(16).padStart(6, '0')}"></i></button>`).join('')}</div>`) + row('Minimap', onOff('minimap', true)) + row('Quest list', onOff('questsHud', true)) + row('Tips and hints', onOff('hints', true)) + row('Reset settings', '<button class="btn small" id="set-reset">Back to normal</button>');
      body = `<div class="stabs">${secs.map(([k, l]) => `<button data-st="${k}" class="${st === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="srows">${rows}</div>`;
    } else body = `<div class="ctrlwrap">${this.controlsHTML()}</div>`;
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>${this.pauseTab === 'menu' ? (h.title || 'Paused') : this.pauseTab === 'settings' ? 'Settings' : 'Controls'}</h2>
      <div class="ptabs">${tabs.map(([k, i, l]) => `<button data-pt="${k}" class="${this.pauseTab === k ? 'on' : ''}"><span>${i}</span> ${l}</button>`).join('')}</div>
      <div class="pbody">${body}</div>${menuTab ? '' : `<div class="menu" style="margin-top:16px;flex-direction:row;justify-content:center">${btns.map((b, i) => `<button class="btn ${b[2] || ''}" data-b="${i}">${b[0]}</button>`).join('')}</div>`}`;
    const re = () => { this.renderPause(); };
    el.querySelectorAll('.seg').forEach((sg) => sg.querySelectorAll('button').forEach((b) => b.onclick = () => { let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && !isNaN(+v) && (sg.dataset.k === 'btnSize' || sg.dataset.k === 'color')) v = +v; g.setSetting(sg.dataset.k, v); g.audio.sfx('click'); re(); }));
    el.querySelectorAll('input[type=range]').forEach((r) => { const out = r.parentNode.querySelector('output'); r.oninput = () => { const v = parseFloat(r.value); g.setSetting(r.dataset.k, v); if (out) out.textContent = r.dataset.k === 'viewDist' ? v + ' m' : r.dataset.k === 'fov' ? v + '°' : r.dataset.k === 'sens' ? v.toFixed(2) + '×' : Math.round(v * 100) + '%'; }; });
    el.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); btns[+b.dataset.b][1](); });
    el.querySelectorAll('[data-pt]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.pauseTab = b.dataset.pt; re(); });
    el.querySelectorAll('[data-st]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.setTab = b.dataset.st; re(); });
    el.querySelectorAll('[data-hub]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); g.openHub(b.dataset.hub); });
    const nm = el.querySelector('#hero-name'); if (nm) { nm.onkeydown = (e) => e.stopPropagation(); nm.onchange = () => { const v = g.cleanName(nm.value); g.heroName = v; nm.value = v; if (v && g.rememberPlayer) g.rememberPlayer(v); g.save && g.save(); g.ui.toast(v ? `Hi ${v}! Everyone will call you ${v} now.` : 'Name cleared', 'good'); }; }
    el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); if (b.dataset.go === 'help') this.help(() => { this.pause(h); }); else { this.pauseTab = b.dataset.go; re(); } });
    const fs = el.querySelector('#fs-btn'); if (fs) fs.onclick = () => { g.fullscreen(); };
    const gt = el.querySelector('#gfx-test'); if (gt) gt.onclick = () => { g.audio.sfx('click'); this.show('pause', false); this.show('dim', false); g.testGraphics(() => { this.show('pause'); this.show('dim'); re(); }); };
    const rs = el.querySelector('#set-reset'); if (rs) rs.onclick = () => { g.audio.sfx('click'); g.resetSettings && g.resetSettings(); re(); };
    el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); (btns[0] ? btns[0][1] : () => this.closePanels())(); };
  }
  controlsHTML() {
    if (input.touch) { const t = [['Left thumb', 'Move (push to the edge to sprint)'], ['Right thumb', 'Look around'], ['Big button', 'Throw · Use · Place · Swing · Fire (changes with your item)'], ['Mine', 'Hold to break blocks'], ['Jump · Sneak', 'Buttons above (Up / Down in the helicopter)'], ['Hotbar', 'Tap a slot to select it'], ['⚔ / ✋ / 🎒 chips', 'Battle · Talk, ride, open · Pack up a vehicle'], ['Pet cards', 'Tap to switch Follow / Attack / Stay / Home'], ['Top icons', 'Bag · Journal · Map · Camera · Partner · Pause']]; return `<div class="controls-grid">${t.map(([k, v]) => `<div><b>${k}</b></div><div>${v}</div>`).join('')}</div>`; }
    const c = [['W A S D', 'Move'], ['Mouse', 'Look'], ['Space', 'Jump / swim'], ['Shift', 'Sprint'], ['C', 'Sneak (stealth bonus)'], ['1-9 / Wheel', 'Select item'], ['Right click', 'Throw orb · place block · use item'], ['Left click', 'Throw orb · mine (hold) · swing sword · fire'], ['F', 'Battle targeted Voxling'], ['E', 'Interact · ride / leave a vehicle'], ['G', 'Pack up a vehicle'], ['X / Space ×2', 'Fly in the Sky Suit'], ['H', 'Hera: follow / attack / stay / home'], ['R', 'Dragon: follow / attack / stay / home'], ['T', 'Quick chat (playing together)'], ['Q', 'Recall / send partner'], ['Tab', 'Bag & crafting'], ['J', 'Field Journal'], ['M', 'Island map'], ['V', 'Toggle camera'], ['Esc', 'Pause']];
    return `<div class="controls-grid">${c.map(([k, v]) => `<div><b>${k}</b></div><div>${v}</div>`).join('')}</div>`;
  }
  help(onBack) {
    const el = $('pause');
    el.innerHTML = `<button class="pclose" id="help-x" aria-label="Close">✕</button><h2>How to Play</h2><div style="max-width:620px;line-height:1.6;font-weight:600;color:#d8e2f6">
      <p>Explore a living island of blocks and befriend wild <b style="color:#4ff0d8">Voxlings</b>. Each biome is home to different species, and some only appear at night.</p>
      <p><b>Catching:</b> select a <b>Capture Orb</b> and throw it at a wild Voxling. Sneak up on them unnoticed (hold <b>C</b>) for a big bonus. Weaken them in battle with <b>F</b>, or toss a <b>Glowberry</b> to calm them first.</p>
      <p><b>Gathering:</b> open glowing <b>Supply Crates</b> for orbs and berries. Mine <b>Cobalt Ore</b> (blue specks) and craft more orbs in your bag (<b>Tab</b>). Pick berries from bushes with <b>E</b>.</p>
      <p><b>Building:</b> mine any block and place it anywhere. Rest at the campfire to heal your team.</p>
      <p><b>Battle Gyms:</b> eight gyms with glowing crests are spread around the island. Beat each Gym Leader to earn a badge — leaders grow stronger with every badge, so go in any order. With all eight badges, visit the <b style="color:#ffcf4a">Grand Arena</b> near camp to battle Champion Tata, Jesse and Elea. Every gym has a glowing <b>Supply Shrine</b> by the gate that gives free Capture Orbs and a potion once a day.</p>
      <p><b>Evolution:</b> Voxlings evolve into bigger, stronger forms when they reach the right level (the Team tab shows when). Each one has a special <b style="color:#ffd98a">✦ ability</b> and learns new attacks as it grows. Star Snacks give +1 level and an Evolution Crystal evolves a Voxling straight away.</p>
      <p><b>Potions:</b> glowing lost potions lie around the island (a few new ones appear every day). Power, Guard and Swift Potions boost your Voxling in battle; Cure Drops fix burns and chills; Team Tonics heal everyone.</p>
      <p><b>Mining and building:</b> dig for copper, iron, rubies, verdite and hidden amethyst caves. Craft stone bricks, marble pillars, stained glass, coloured lamps, cloth in ten colours and bouncy Bounce Pads.</p>
      <p><b>Lava Kingdom:</b> a volcanic island with its own fiery Voxlings. Lava is far too hot to walk on, so you bounce right off it. Beat the three Ember Knights in Lord Magmaw's fortress, then Lord Magmaw himself, to become the Hero of the Lava Kingdom… and meet a legendary firebird.</p>
      <p><b>Friends:</b> Harry, Summer Rose, Josh, Noah and Uncle Smelly Bum hang out around the island and will battle you once a day for prizes. <b>Hera</b> the dog follows you everywhere. Give her a pat (E) — sometimes she digs up treasure, even magic runes!</p>
      <p><b>Hera's magic collar:</b> put up to three runes on her collar (Bag → Pets) for powers like fire bites, healing, a shield and a glowing light. Press <b>H</b> to switch her between Follow, Attack and Stay. On Attack she fights night monsters and jumps into your battles.</p>
      <p><b>Maisie &amp; Dora:</b> two friendly cats live near camp. Drink a <b>Cat Summon Potion</b> in a battle and they come running to help you beat strong Voxlings.</p>
      <p><b>Tata:</b> your dad, the Champion, waits at the Grand Arena. Talk to him for advice, buy things with coins, sell spare blocks, swap items and train your Voxlings.</p>
      <p><b>Night monsters and weapons:</b> grumpy critters come out after dark. Craft swords, a Laser Blaster, a Flame Thrower, a Freeze Ray or a Rocket Launcher. They only hurt monsters: a wild Voxling that gets hit just goes dizzy, which makes it easier to catch! Lost all your hearts? You wake up back at camp with everything still in your bag. You can switch monsters off in Settings.</p>
      <p><b>Pets:</b> Hera follows you, digs up treasure and helps in battles. Send any pet home (Bag → Pets, or H / R) to play solo, and call them back any time. Hurt pets and Voxlings need a <b>Restore Potion</b>. Don't want monsters to attack? Turn on <b>Peaceful mode</b> in Settings.</p>
      <p><b>Armour and the Sky Suit:</b> craft Copper, Iron, Ruby or Dragon Scale Armour in Bag → Crafting → Armour and you put it on straight away: monster hits hurt much less. The <b>Sky Suit</b> flies! Double-tap Jump (or press X), hold Jump to rise and Sneak to sink. Its power refills on the ground, and Energy Cells top it up in the air.</p>
      <p><b>Your own base:</b> craft a house kit in Bag → Crafting → Houses, aim at flat ground and it builds itself. Your first house becomes your base: build a Dog Kennel, Cat House, Dragon Roost or Pet Garden next to it for your pets.</p>
      <p><b>Farming and animals:</b> plant seeds and saplings on grass or dirt, then press E on ripe crops to harvest them. Collect eggs, milk the cows, shear the sheep and ride the pigs. Feed an animal its favourite food and lead it home!</p>
      <p><b>Runeheim:</b> find the dragon egg at the top of the World Tree, hatch it and raise your own dragon until you can fly on it. Wild dragons guard the sword Dragonfang on the highest peak, and the gods of Olympus wait at the top of a cloud staircase.</p>
      <p><b>Sunsand Egypt:</b> five mummy guards protect the sealed tomb inside the Great Pyramid. Beat them all and the seal crumbles: go down to the burial chamber for the Pharaoh's treasure and the Sun Staff. The Sphinx asks a riddle every day, Queen Nefera gives you a basket of treats, and the gods of Egypt wait in the Temple of the Sun. Ride the camels, open golden chests and sell your treasure to Tata.</p>
      <p><b>Boats and fishing:</b> craft a Speed Boat or a Jet Ski (Crafting → Vehicles) and aim at the water to put it in, or borrow one from the dock at the Coral Bay Beach Club on Sunsand's coast. Craft a Fishing Rod (sticks, plant fiber and iron) or ask Captain Marina for her spare one. Aim at the water and click (or tap Cast), wait for the float to dip under, then click again quickly to reel in. You can catch fish to eat, grill or sell, funny junk, little treasures, and sometimes a water Voxling bites and leaps out for a battle! At the Beach Club, the Coconut Shack has free coconut drinks that make you feel better, and little crabs scuttle about on the sand.</p>
      <p><b>Play together:</b> open the pause menu and choose <b>Play together</b> to get a link (or a 5-letter code) for a friend. They open it and appear next to you on your island. You can see each other, build and blow things up together, fight night monsters together and send quick messages (T). Everyone keeps their own Voxlings, bag and pets. Walk up to your friend and press <b>F</b> (or tap ⚔) to have a <b>Voxling battle</b> or a <b>Duel</b> (first to 5 hits, and nobody really gets hurt).</p>
      <p><b>TNT and vehicles:</b> place TNT and press E to light the fuse. Craft a Hover Kart, a Helicopter or a Sky Plane, put it down with right-click and press E to ride.</p></div>
      <h3>Controls</h3>${this.controlsHTML()}<div class="menu" style="margin-top:20px"><button class="btn" id="help-back">Back</button></div>`;
    $('help-back').onclick = () => { this.g.audio.sfx('click'); onBack(); };
    $('help-x').onclick = () => { this.g.audio.sfx('click'); onBack(); };
    this.show('pause'); this.show('dim');
  }
  closePanels() { for (const id of ['pause', 'bag', 'journal', 'map-panel', 'tata', 'mp', 'chat', 'dragon-panel', 'dim']) this.show(id, false); const m = document.getElementById('mp'); if (m) m.dataset.open = '0'; }
}
