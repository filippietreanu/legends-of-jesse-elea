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
    const sp = SPECIES_BY_ID[id]; const mat = makeCreatureMaterial(); if (radiant) mat.userData.u.uRadiant.value = 1;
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
    if (hasSave) add('Continue Adventure', 'primary', h.cont);
    add(hasSave ? 'New Adventure' : 'Begin Adventure', hasSave ? '' : 'primary', h.newGame);
    if (h.friends) add('Play with a friend 👥', '', h.friends);
    if (h.saves) add('Saved Games 💾', '', h.saves);
    add('Settings', '', h.settings); add('How to Play', '', h.help);
    this.show('title');
  }
  // the island picker: for a new adventure, or to travel with your team (opts.travel)
  mapSelect(opts = {}) {
    return new Promise((resolve) => {
      const cur = opts.current, visited = opts.visited || [];
      const tag = (t) => (opts.travel ? (t === cur ? '<div class="here">You are here</div>' : visited.includes(t) ? '<div class="here seen">Visited</div>' : '') : '');
      const btn = (t, label, cls) => `<button class="btn small ${cls}"${opts.travel && t === cur ? ' disabled' : ''}>${opts.travel ? (t === cur ? 'You are here' : 'Sail here ⛵') : label}</button>`;
      const el = $('mapsel'); el.innerHTML = `<h1>${opts.travel ? 'Travel to another island' : 'Choose your island'}</h1><p class="sub">${opts.travel ? 'Your Voxlings, bag, pets, badges and coins come with you. Each island remembers what you built.' : 'Every adventure generates a brand-new island.'}</p><div class="cards">
        <div class="mcard glass" data-t="classic">${tag('classic')}<div class="mpic classic"><div class="sun"></div><div class="hill h1"></div><div class="hill h2"></div><div class="tree t1"></div><div class="tree t2"></div><div class="blossom"></div></div><div class="nm">Wild Isles</div><div class="d">The classic island: sunlit meadows, blossom groves, amber woods, dunes and frozen peaks. 30+ Voxlings, 8 gyms and the Grand Arena.</div>${btn('classic', 'Play Wild Isles', 'primary')}</div>
        <div class="mcard glass xmas" data-t="xmas">${tag('xmas') || '<div class="badge">HOLIDAY SPECIAL</div>'}<div class="mpic xmasbg"><div class="aur"></div><div class="hill h1 snow"></div><div class="hill h2 snow"></div><div class="xtree"></div><div class="gift g1"></div><div class="gift g2"></div><div class="flake f1">❄</div><div class="flake f2">❄</div><div class="flake f3">❄</div></div><div class="nm">Christmas Isle</div><div class="d">A snowy holiday island with Santa's workshop, elves, reindeer, a mischievous snow goblin, aurora nights and 8 holiday-only Voxlings — including reindeer and penguins!</div>${btn('xmas', 'Play Christmas Isle', 'gold')}</div>
        <div class="mcard glass lava" data-t="lava">${tag('lava')}<div class="mpic lavabg"><div class="volc"></div><div class="lavaflow"></div><div class="hill h1 ash"></div><div class="hill h2 ash"></div><div class="castle"></div><div class="ember e1"></div><div class="ember e2"></div><div class="ember e3"></div></div><div class="nm">Lava Kingdom</div><div class="d">A volcanic island of glowing lava, obsidian peaks and ember woods. Storm Lord Magmaw's fortress, beat his Ember Knights and meet 9 fiery Voxlings — including a legendary firebird!</div>${btn('lava', 'Play Lava Kingdom', 'lavabtn')}</div>
        <div class="mcard glass norse" data-t="norse">${tag('norse') || '<div class="badge norseb">NEW!</div>'}<div class="mpic norsebg"><div class="aur"></div><div class="rbow"></div><div class="skyis"></div><div class="mtn m1"></div><div class="mtn m2"></div><div class="wtree"></div><div class="flake f1">❄</div><div class="flake f3">❄</div></div><div class="nm">Runeheim</div><div class="d">A snowy Viking isle of deep fjords, rune stones and hot springs. Climb the giant World Tree, cross the rainbow bridge to King Frostbeard's hall in the clouds and meet 9 new Voxlings — including a legendary dragon!</div>${btn('norse', 'Play Runeheim', 'norsebtn')}</div>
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
  showItemName() { const s = this.g.inv.slots[this.g.inv.sel]; const el = $('item-name'); el.textContent = s ? this.g.inv.name(s) : 'Empty hand'; el.style.opacity = 1; clearTimeout(this._inT); this._inT = setTimeout(() => (el.style.opacity = 0), 1500); }
  team() {
    const t = this.g.team; const key = t.map((m) => `${m.uid}:${m.hp}:${m.level}:${m.xp}`).join('|') + (this.g.companionOut ? 'c' : '');
    if (key === this.teamKey) return; this.teamKey = key;
    const el = $('team'); el.innerHTML = '';
    t.forEach((m, i) => {
      const sp = SPECIES_BY_ID[m.species]; const st = monStats(m); const f = m.hp / st.hp;
      const d = document.createElement('div'); d.className = 'mon' + (i === 0 ? ' lead' : '');
      d.innerHTML = `<div class="pic"><img src="${this.portraits.get(m.species, m.radiant)}"></div><div class="info"><div class="nm">${m.radiant ? '<span style="color:#ffd46a">✦</span>' : ''}${sp.name} ${sp.types.map(typeDot).join('')}<span class="lv">Lv ${m.level}</span></div><div class="${hpClass(f)}"><div style="width:${clamp(f, 0, 1) * 100}%"></div></div><div class="xp"><div style="width:${clamp(m.xp / xpToNext(m.level), 0, 1) * 100}%"></div></div></div>`;
      el.appendChild(d);
    });
  }
  prompt(items) {
    const k = items.map((i) => i.join(':')).join('|') + (input.touch ? 't' : ''); if (k === this._pk) return; this._pk = k;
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
    el.querySelectorAll('[data-pet]').forEach((d) => d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); const p = g.pets.list.find((x) => x.id === d.dataset.pet); if (p && p.ownMode) { g.pets.cycleMode(p); g.audio.sfx('click'); } });
    el.querySelectorAll('[data-call]').forEach((d) => d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); const p = g.pets.list.find((x) => x.id === d.dataset.call); if (p) { g.pets.setMode(p, 'follow'); g.audio.sfx('click'); } });
  }
  questsHud() {
    const g = this.g; if (!g.quests || !g.started) return; g.quests.ensure();
    const key = g.quests.list.map((q) => `${q.id}:${q.have}:${q.done}`).join('|'); if (key === this.questsKey) return; this.questsKey = key;
    $('quests-hud').innerHTML = `<div class="qh">TODAY'S QUESTS</div>` + g.quests.list.map((q) => `<div class="qi ${q.done ? 'done' : ''}"><span>${q.done ? '✓' : '○'}</span>${g.quests.text(q)}<b>${q.done ? '' : `${q.have}/${q.need}`}</b></div>`).join('');
  }
  coinsHud() { const c = this.g.coins | 0; if (c === this._coins && this.coinsKey) return; this._coins = c; this.coinsKey = 'x'; $('coins').innerHTML = `<i class="coin"></i>${c}`; }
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
    el.innerHTML = `${g.champion ? `<img src="${itemIcon('crown')}">` : ''}${GYM_ORDER.filter((t) => g.world.gyms.some((A) => A.type === t)).map((t) => (g.badges.has(t) ? `<img src="${itemIcon('badge_' + t)}" title="${GYMS[t].badge}">` : '<span class="e"></span>')).join('')}<span style="margin-left:4px">${g.badges.size}/${total}</span>`;
  }
  badgeCard(type, title, sub, foot) {
    const el = $('badgecard'); const icon = type === 'crown' ? itemIcon('crown') : itemIcon('badge_' + type);
    el.innerHTML = `<div class="k">${type === 'crown' ? 'NEW CHAMPION' : 'BADGE EARNED'}</div><img src="${icon}"><div class="nm">${title}</div><div class="d">${sub}</div><div class="d" style="color:#ffe39a">${foot}</div>`;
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
    const el = $('banner'); el.querySelector('.b1').textContent = a; el.querySelector('.b2').textContent = b; el.classList.add('show');
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => el.classList.remove('show'), ms);
  }
  hint(text, ms = 6000) { const h = $('hint'); h.textContent = text; h.style.opacity = 1; clearTimeout(this.hintT); this.hintT = setTimeout(() => (h.style.opacity = 0), ms); }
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
    const txt = `${icon}<span>Day ${day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</span>${input.touch ? `<span style="color:#ffe39a;display:inline-flex;gap:4px;align-items:center"><i class="coin"></i>${this.g.coins | 0}</span>` : ''}${this.g.net && this.g.net.active ? `<span style="color:#9fffe8">👥${this.g.net.count}</span>` : ''}`;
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
    for (const A of g.world.arenas) { const dx = A.cx - P.x, dz = A.cz - P.z; if (dx * dx + dz * dz > 110 * 110) continue; const col = A.type ? TYPES[A.type].color : A.theme === 'grand' ? '#ffcf4a' : A.theme === 'village' ? '#ff5f6d' : A.theme === 'lair' ? '#ff7a3a' : A.theme === 'olympus' ? '#ffe28a' : '#8fe8ff'; const got = A.type && g.badges.has(A.type);
      c.save(); c.translate(dx, dz); c.fillStyle = got ? '#8a93a6' : col; c.strokeStyle = '#000'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(Math.cos(a) * 4, Math.sin(a) * 4); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
    c.fillStyle = '#ff8a3a'; c.beginPath(); c.arc(g.world.camp.x - P.x, g.world.camp.z - P.z, 2.6, 0, 6.3); c.fill();
    if (g.pets && g.pets.home) { const H = g.pets.home; c.fillStyle = '#ffb0d8'; c.beginPath(); c.arc(H.x - P.x, H.z - P.z, 2.4, 0, 6.3); c.fill(); }
    if (g.vehicles) for (const v of g.vehicles.list) { if (v === g.riding) continue; c.fillStyle = '#4ff0d8'; c.fillRect(v.pos.x - P.x - 2, v.pos.z - P.z - 2, 4, 4); }
    if (g.net && g.net.active) for (const r of g.net.remotes.values()) { const dx = r.pos.x - P.x, dz = r.pos.z - P.z; const L = Math.hypot(dx, dz); const k = L > 64 ? 64 / L : 1; c.fillStyle = '#' + MPCOL[r.color % MPCOL.length].toString(16).padStart(6, '0'); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(dx * k, dz * k, 3.2, 0, 6.3); c.fill(); c.stroke(); }
    if (g.monsters) for (const m of g.monsters.list) { if (!m.alive) continue; const dx = m.pos.x - P.x, dz = m.pos.z - P.z; if (dx * dx + dz * dz > 4900) continue; c.fillStyle = '#b08aff'; c.strokeStyle = '#000'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(dx, dz - 2.4); c.lineTo(dx + 2.2, dz + 1.8); c.lineTo(dx - 2.2, dz + 1.8); c.closePath(); c.fill(); c.stroke(); }
    for (const cr of g.spawner.list) { if (!cr.root.visible) continue; const dx = cr.pos.x - P.x, dz = cr.pos.z - P.z; if (dx * dx + dz * dz > 4900) continue; c.fillStyle = cr.wild ? TYPES[cr.sp.types[0]].color : '#ffffff'; c.beginPath(); c.arc(dx, dz, cr.wild ? 1.6 : 1.9, 0, 6.3); c.fill(); }
    c.restore();
    c.save(); c.translate(S / 2, S / 2); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(0, 2.5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore();
    const n = document.querySelector('#minimap-wrap .n'); const a = g.player.yaw; n.style.left = (S / 2 + Math.sin(-a) * -78 + 0) + 'px'; n.style.top = (S / 2 - Math.cos(-a) * 78 - 8) + 'px'; n.style.transform = 'translateX(-50%)';
  }
  // ---------- pause & settings ----------
  pause(h) {
    const el = $('pause'); const s = this.g.settings;
    const seg = (key, opts) => `<div class="seg" data-k="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(s[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>${h.title || 'Paused'}</h2>
      <div style="display:flex;gap:28px;flex-wrap:wrap">
      <div style="min-width:330px">
        <h3>Graphics</h3>
        <div class="row"><label>Quality</label>${seg('quality', [['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ultra', 'Ultra']])}</div>
        <div class="row"><label>View distance</label><input type="range" min="96" max="240" step="8" data-k="viewDist" value="${s.viewDist}"></div>
        <div class="row"><label>Field of view</label><input type="range" min="60" max="100" step="1" data-k="fov" value="${s.fov}"></div>
        <div class="row"><label>Show FPS</label>${seg('fps', [[false, 'Off'], [true, 'On']])}</div>
        <h3>Audio</h3>
        <div class="row"><label>Music</label><input type="range" min="0" max="1" step="0.05" data-k="music" value="${s.music}"></div>
        <div class="row"><label>Effects</label><input type="range" min="0" max="1" step="0.05" data-k="sfx" value="${s.sfx}"></div>
        <h3>Controls</h3>
        <div class="row"><label>Look sensitivity</label><input type="range" min="0.2" max="2.5" step="0.05" data-k="sens" value="${s.sens}"></div>
        <div class="row"><label>Invert Y</label>${seg('invertY', [[false, 'Off'], [true, 'On']])}</div>
        <div class="row"><label>Auto-jump</label>${seg('autoJump', [[true, 'On'], [false, 'Off']])}</div>
        <h3>Gameplay</h3>
        <div class="row"><label>Night monsters</label>${seg('monsters', [[true, 'On'], [false, 'Off']])}</div>
        <div class="row"><label>Peaceful mode<small>Monsters and wild dragons never attack you or your pets</small></label>${seg('peaceful', [[false, 'Off'], [true, 'On']])}</div>
        ${this.g.touchCapable ? `<div class="row"><label>Touch controls</label>${seg('touch', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']])}</div><div class="row"><label>Full screen</label><button class="btn small" id="fs-btn">Enter</button></div>` : ''}
      </div>
      <div style="min-width:300px"><h3>Controls</h3>${this.controlsHTML()}</div>
      </div>
      <div class="menu" style="margin-top:22px;flex-direction:row;justify-content:center">${(h.buttons || []).map((b, i) => `<button class="btn ${b[2] || ''}" data-b="${i}">${b[0]}</button>`).join('')}</div>`;
    el.querySelectorAll('.seg').forEach((sg) => sg.querySelectorAll('button').forEach((b) => b.onclick = () => { let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; this.g.setSetting(sg.dataset.k, v); sg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); this.g.audio.sfx('click'); }));
    el.querySelectorAll('input[type=range]').forEach((r) => r.oninput = () => this.g.setSetting(r.dataset.k, parseFloat(r.value)));
    el.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => { this.g.audio.sfx('click'); h.buttons[+b.dataset.b][1](); });
    const fs = el.querySelector('#fs-btn'); if (fs) fs.onclick = () => { this.g.fullscreen(); };
    el.querySelector('[data-x]').onclick = () => { this.g.audio.sfx('click'); (h.buttons && h.buttons[0] ? h.buttons[0][1] : () => this.closePanels())(); };
    this.show('pause'); this.show('dim');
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
      <p><b>Play together:</b> open the pause menu and choose <b>Play together</b> to get a link (or a 5-letter code) for a friend. They open it and appear next to you on your island. You can see each other, build and blow things up together, fight night monsters together and send quick messages (T). Everyone keeps their own Voxlings, bag and pets.</p>
      <p><b>TNT and vehicles:</b> place TNT and press E to light the fuse. Craft a Hover Kart, a Helicopter or a Sky Plane, put it down with right-click and press E to ride.</p></div>
      <h3>Controls</h3>${this.controlsHTML()}<div class="menu" style="margin-top:20px"><button class="btn" id="help-back">Back</button></div>`;
    $('help-back').onclick = () => { this.g.audio.sfx('click'); onBack(); };
    $('help-x').onclick = () => { this.g.audio.sfx('click'); onBack(); };
    this.show('pause'); this.show('dim');
  }
  closePanels() { for (const id of ['pause', 'bag', 'journal', 'map-panel', 'tata', 'mp', 'chat', 'dragon-panel', 'dim']) this.show(id, false); const m = document.getElementById('mp'); if (m) m.dataset.open = '0'; }
}
