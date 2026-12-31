import * as THREE from 'three';
import { TYPES, SPECIES, SPECIES_BY_ID, monStats, xpToNext, MOVES } from './creatures/species.js';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { itemIcon, petIcon } from './textures.js';
import { TRICKS } from './bond.js';
import { BLOCKS, ITEMS, isCrate, RUNE_COLOR } from './blocks.js';
import { clamp } from './util.js';
import { input } from './input.js';
import { GYMS, GYM_ORDER } from './npcs.js';

const $ = (id) => document.getElementById(id);
import { GLYPH } from './glyphs.js';
import { icon, iconImage, dress, mountIcons, watchIcons } from './icons.js';
import { Hud } from './hud.js';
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
// the islands, in the order of the picker: [theme, name, one line about it]
export const ISLANDS = [
  ['classic', 'Wild Isles', 'Fighter jets, a steam train and 8 badges', ['fighter', 'train']], ['xmas', 'Christmas Isle', 'Santa, elves and a steam train', ['train', 'gift']], ['lava', 'Lava Kingdom', 'A giant volcano and Formula\u00a01 races', ['car', 'volcano']], ['norse', 'Runeheim', 'Vikings, dragons and your own pirate ship', ['ship', 'dragon']],
  ['egypt', 'Sunsand Egypt', 'Pyramids, mummies and motocross', ['bike', 'sphinx']], ['dino', 'Dino Island', 'Dinosaurs, mammoths and tank battles', ['tank', 'dino']],
  ['dracula', 'Transylvania', 'Dracula\'s castle and a huge adventure park', ['vampire', 'wheel', 'swords']],
];
// (the last one: small pictures of what there is to do there, for those who cannot read yet)
// a picture for every button in the menus, and for the things you can do with E and F
const MENU_ICON = [[/^resume/i, 'play'], [/^save game/i, 'save'], [/together|friend/i, 'friends'], [/^sail/i, 'boat'], [/quit|title|own island|my island/i, 'home'], [/get the app|bring my/i, 'phone'], [/update/i, 'update'], [/name/i, 'pencil'], [/view|eyes|behind/i, 'eye'], [/settings/i, 'gear'], [/how to/i, 'help']];
const menuIcon = (l) => { const m = MENU_ICON.find(([rx]) => rx.test(l)); return icon(m ? m[1] : 'star'); };
const DO_ICON = [[/^again/i, 'again'], [/hands up/i, 'handsup'], [/hold on/i, 'hand'], [/camera/i, 'camera'], [/jump o(ff|ut)/i, 'chute'], [/get off|climb down|climb off|get out|step back/i, 'down'], [/battle|duel|fight|challenge/i, 'swords'], [/talk|say hi|ask|chat|hello|riddle/i, 'chat'], [/\bpat\b|cuddle|stroke/i, 'heart'], [/^give /i, 'food'], [/throw the ball/i, 'ball'], [/throw the hooks/i, 'hook'], [/take the wheel|let go of the wheel/i, 'helm'], [/jump aboard/i, 'swords'], [/feed|harvest|pick |milk|shear|egg/i, 'carrot'], [/fuse|light/i, 'fire'], [/rest|sleep/i, 'moon'], [/shop|buy|trade/i, 'coin'], [/get out|hop off|climb off/i, 'down'], [/pack/i, 'bag'], [/open/i, 'gift'], [/throw/i, 'orb'], [/dance|play|dash|hide/i, 'flag'], [/tea/i, 'teapot'], [/bake/i, 'cupcake'], [/^ride .*|board/i, 'up'], [/ride|climb|drive|fly|board|get in/i, 'up']];
const KEY_ICON = { F: 'swords', E: 'hand', 1: 'orb', G: 'bag', H: 'dog' }; const doIcon = (key, label) => { const m = DO_ICON.find(([rx]) => rx.test(label)); return icon(m ? m[1] : KEY_ICON[key] || 'hand'); };
const MODE_ICON = { follow: 'paw', attack: 'swords', stay: 'hand', home: 'home' };
// one thing that moves on a map: a square, or with a direction a little ship (or a whale)
export function mapDot(c, q, x, z, k = 1) { c.save(); c.translate(x, z); c.fillStyle = q.css; c.strokeStyle = '#000'; c.lineWidth = 0.7 * k; if (q.h === undefined) { c.fillRect(-2.4 * k, -2.4 * k, 4.8 * k, 4.8 * k); c.strokeRect(-2.4 * k, -2.4 * k, 4.8 * k, 4.8 * k); } else { c.rotate(-q.h); const s = (q.big ? 1.25 : 1) * k; c.beginPath(); if (q.whale) { c.ellipse(0, 0, 2.1 * s, 4.6 * s, 0, 0, 7); c.moveTo(-2.6 * s, -6.6 * s); c.lineTo(0, -4.2 * s); c.lineTo(2.6 * s, -6.6 * s); } else { c.moveTo(0, 6.4 * s); c.quadraticCurveTo(3.4 * s, 2 * s, 2.7 * s, -5 * s); c.lineTo(-2.7 * s, -5 * s); c.quadraticCurveTo(-3.4 * s, 2 * s, 0, 6.4 * s); } c.closePath(); c.fill(); c.stroke(); } c.restore(); }
export class UI {
  constructor(game) {
    this.g = game; this.portraits = new Portraits(); this.mmT = 0; this.teamKey = ''; this.hotKey = ''; mountIcons(); watchIcons(['pause', 'tata', 'mp', 'chat', 'dragon-panel', 'battle-ui', 'loading', 'rotate'].map($)); this.hud = new Hud(game);
    this.mm = $('minimap').getContext('2d'); this.lastBiome = -1; const B = (sel, name, key) => { document.querySelectorAll(sel).forEach((b) => b.insertAdjacentHTML('afterbegin', icon(name) + (key ? `<kbd>${key}</kbd>` : ''))); }; B('#tbtns [data-hub="items"]', 'bag', 'Tab'); B('#tbtns [data-hub="menu"]', 'pause', 'Esc'); B('#tbtns [data-hub="chat"]', 'chat', 'T'); $('d-mic').insertAdjacentHTML('beforeend', '<kbd>N</kbd><span data-mic-label></span>');
  }
  show(id, v = true) { $(id).classList.toggle('hidden', !v); }
  setLoading(p, msg) { $('load-bar').style.width = Math.round(p * 100) + '%'; if (msg) $('load-msg').textContent = msg + '…'; }
  tip(t) { $('load-tip').textContent = t; }
  // ---------- title: one big Play button, then the rest in a row ----------
  title(hasSave, h) {
    const m = $('title-menu'); m.innerHTML = ''; const row = () => { const r = document.createElement('div'); r.className = 'trow'; m.appendChild(r); return r; };
    const add = (to, ic, label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.innerHTML = icon(ic) + `<span>${label}</span>`; b.onclick = () => { this.g.audio.init(); this.g.audio.sfx('click'); fn(); }; b.onmouseenter = () => this.g.audio.sfx('hover'); to.appendChild(b); };
    if (h.rejoin) add(m, 'friends', `Back to ${dress(h.rejoin.name).replace(/</g, '&lt;')}'s island`, 'primary play', h.rejoin.go);
    if (hasSave) add(m, 'play', 'Continue', h.rejoin ? '' : 'primary play', h.cont); else add(m, 'play', 'Begin Adventure', 'primary play', h.newGame);
    const a = row(), b = row(); if (hasSave) add(a, 'plus', 'New Adventure', '', h.newGame); if (h.friends) add(a, 'friends', 'Play with a friend', '', h.friends); if (h.saves) add(a, 'save', 'Saved Games', '', h.saves);
    if (h.app) add(b, 'phone', h.isApp ? 'Bring my games' : 'Get the app', 'small', h.app); add(b, 'gear', 'Settings', 'small', h.settings); add(b, 'help', 'How to Play', 'small', h.help);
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
      const cur = opts.current, visited = opts.visited || []; const el = $('mapsel');
      el.innerHTML = `<h1>${opts.travel ? 'Where shall we sail?' : 'Choose your island'}</h1><p class="sub">${opts.travel ? 'Everything comes with you. Each island remembers what you built.' : 'Every adventure is a brand-new island.'}</p><div class="cards">${ISLANDS.map(([t, name, d, can]) => { const here = opts.travel && t === cur; return `<div class="mcard ${here ? 'cur' : ''}" data-t="${t}"><div class="mpic"><img src="isle-${t}.jpg" alt="" loading="lazy" onerror="this.remove()"><div class="can">${can.map((k) => `<span>${icon(k)}</span>`).join('')}</div></div>${t === 'dracula' && !here && !visited.includes(t) ? '<div class="newtag">New!</div>' : ''}${here ? `<div class="here">${icon('pin')}You are here</div>` : opts.travel && visited.includes(t) ? `<div class="here">${icon('check')}Visited</div>` : ''}<div class="mt"><div><div class="nm">${name}</div><div class="d">${d}</div></div><button class="go" aria-label="${opts.travel ? 'Sail to' : 'Play'} ${name}" ${here ? 'disabled' : ''}>${icon(here ? 'pin' : opts.travel ? 'boat' : 'play')}</button></div></div>`; }).join('')}</div>
        <div class="menu"><button class="btn small" id="mapsel-back">${icon('left')}Back</button></div>`;
      const done = (t) => { this.show('mapsel', false); resolve(t); };
      el.querySelectorAll('.mcard').forEach((c) => { c.onmouseenter = () => this.g.audio.sfx('hover'); c.onclick = () => { if (opts.travel && c.dataset.t === cur) return; this.g.audio.sfx('click'); done(c.dataset.t); }; });
      $('mapsel-back').onclick = () => { this.g.audio.sfx('click'); done(null); }; this.show('mapsel'); el.scrollTop = 0;
    });
  }
  starter(ids, onPick) {
    const el = $('starter-cards'); el.innerHTML = '';
    ids.forEach((id) => {
      const sp = SPECIES_BY_ID[id]; const d = document.createElement('div'); d.className = 'scard';
      d.innerHTML = `<img src="${this.portraits.get(id)}" alt=""><div class="nm">${sp.name}</div><div>${sp.types.map(typeTag).join(' ')}</div><div class="d">${sp.desc}</div><button class="btn primary small">${icon('heart')}Choose ${sp.name}</button>`;
      d.onmouseenter = () => { this.g.audio.sfx('hover'); this.g.onStarterHover?.(id); };
      d.querySelector('button').onclick = (e) => { e.stopPropagation(); this.g.audio.sfx('click'); onPick(id); };
      d.onclick = () => this.g.onStarterHover?.(id);
      el.appendChild(d);
    });
    this.show('starter');
  }
  // ---------- the game screen ----------
  hotbar() {
    const inv = this.g.inv; const key = inv.slots.map((s) => s + ':' + (s ? inv.count(s) : 0) + ':' + (s ? Math.round(inv.dura(s) * 20) : 0)).join('|') + '#' + inv.sel;
    if (key === this.hotKey) return; this.hotKey = key; const el = $('hotbar'); while (el.children.length < inv.slots.length) { const d = document.createElement('div'); const i = el.children.length; d.onpointerdown = (e) => { if (!input.touch) return; e.preventDefault(); this.g.inv.sel = i; this.showItemName(); this.g.audio.sfx('click'); }; el.appendChild(d); }
    inv.slots.forEach((s, i) => {
      const d = el.children[i], n = s ? inv.count(s) : 0; const du = s && n > 0 ? inv.dura(s) : 1; const k = `${s}:${n}:${Math.round(du * 20)}:${i === inv.sel}`; if (d._k === k) return; d._k = k; d.className = 'slot' + (i === inv.sel ? ' sel' : '') + (!s || n <= 0 ? ' empty' : '');
      d.innerHTML = `<span class="k">${i + 1}</span>${s ? `<img src="${itemIcon(s)}" alt="">` : ''}${n > 1 ? `<span class="n">${n}</span>` : ''}${du < 1 ? `<span class="dura"><i style="width:${Math.max(4, du * 100)}%;background:${du > 0.5 ? '#5be37d' : du > 0.2 ? '#ffd24a' : '#ff5a6a'}"></i></span>` : ''}`;
    });
  }
  showItemName() { const s = this.g.inv.slots[this.g.inv.sel]; const el = $('item-name'); el.textContent = s ? this.g.inv.name(s) : 'Empty hand'; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this._inT); this._inT = setTimeout(() => el.classList.remove('show'), 1600); }
  team() {
    const t = this.g.team; const key = t.map((m) => `${m.uid}:${m.hp}:${m.level}:${m.xp}`).join('|'); if (key === this.teamKey) return; this.teamKey = key; this.hud.dirty = true;
    // the lead Voxling gets the full card; the rest of the team sits underneath as small portraits with their health
    const m = t[0]; let h = ''; if (m) { const sp = SPECIES_BY_ID[m.species], st = monStats(m), f = m.hp / st.hp; h = `<div class="mon lead"><div class="pic"><img src="${this.portraits.get(m.species, m.radiant)}" alt=""></div><div class="info"><div class="nm">${m.radiant ? icon('spark') : ''}${sp.name}<span class="lv">Lv ${m.level}</span></div><div class="${hpClass(f)}"><div style="width:${clamp(f, 0, 1) * 100}%"></div></div><div class="xp"><div style="width:${clamp(m.xp / xpToNext(m.level), 0, 1) * 100}%"></div></div></div></div>`; }
    if (t.length > 1) h += `<div class="mini">${t.slice(1).map((o) => { const f = clamp(o.hp / monStats(o).hp, 0, 1); return `<div class="mm${o.hp <= 0 ? ' ko' : ''}"><div class="mp"><img src="${this.portraits.get(o.species, o.radiant)}" alt=""></div><div class="${hpClass(f)}"><div style="width:${f * 100}%"></div></div></div>`; }).join('')}</div>`; $('team').innerHTML = h;
  }
  prompt(items) {
    const k = items.map((i) => i.join(':')).join('|') + (input.touch ? 't' : ''); if (k === this._pk) return; this._pk = k; this.hud.dirty = true; this.hud.rectT = 0; $('prompt').classList.toggle('tight', input.touch && items.length > 2);
    const code = { F: 'KeyF', E: 'KeyE', 1: 'Digit1', G: 'KeyG', H: 'KeyH', R: 'KeyR', V: 'KeyV', C: 'KeyC', Space: 'Space' };
    $('prompt').innerHTML = items.map(([key, label]) => `<span class="key${key === 'RMB' ? ' rmb' : ''}" data-k="${key}">${input.touch ? '' : `<b>${key === 'RMB' ? 'Click' : key}</b>`}${doIcon(key, label)}<span>${dress(label)}</span></span>`).join('');
    $('prompt').querySelectorAll('[data-k]').forEach((b) => b.onpointerdown = (e) => { if (!input.touch) return; e.preventDefault(); e.stopPropagation(); const c = code[b.dataset.k]; if (c) input.pressed.add(c); this.g.audio.sfx('click'); });
  }
  petsHud() {
    const g = this.g; if (!g.pets) return; const ps = g.pets.list.filter((p) => p.with), away = g.pets.list.filter((p) => !p.with && p.ownMode && (p.isDog || p.isDragon || p.tame));
    const key = ps.map((p) => `${p.id}:${p.mode}:${Math.round(p.hp)}:${p.injured ? 1 : 0}:${p.ownMode ? '' : Math.ceil(p.summonT / 10)}:${p.isDragon ? p.color + p.stage + p.name : ''}`).join('|') + '/' + away.map((p) => p.id + (p.isDragon ? p.color : '')).join(','); if (key === this.petsKey) return; this.petsKey = key; this.hud.dirty = true;
    const el = $('pets-hud'); const pic = (p) => (p.isDragon ? petIcon('dragon', p.color) : petIcon(p.id));
    el.innerHTML = ps.map((p) => `<div class="pcard${p.injured ? ' hurt' : ''}" data-pet="${p.id}" title="${p.name}"><img src="${pic(p)}" alt="${p.name}"><div class="${p.hp < p.maxHp * 0.3 ? 'hp low' : 'hp'}"><div style="width:${p.hp / p.maxHp * 100}%"></div></div><div class="pm">${p.injured ? icon('plaster') : p.ownMode ? icon(MODE_ICON[p.mode] || 'paw') : icon('timer') + Math.max(0, Math.ceil(p.summonT))}</div></div>`).join('')
      + away.map((p) => `<div class="pcard away" data-call="${p.id}" title="${p.name} is at home"><img src="${pic(p)}" alt="${p.name}"><div class="pm">${icon('home')}</div></div>`).join('');
    el.querySelectorAll('[data-pet]').forEach((d) => d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); const p = g.pets.list.find((x) => x.id === d.dataset.pet); if (p && p.ownMode) { g.pets.cycleMode(p); g.audio.sfx('click'); } });
    el.querySelectorAll('[data-call]').forEach((d) => d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); const p = g.pets.list.find((x) => x.id === d.dataset.call); if (p) { g.pets.setMode(p, 'follow'); g.audio.sfx('click'); } });
  }
  questsHud() {
    const g = this.g; if (!g.quests || !g.started) return; g.quests.ensure(); const all = this.hud.mode === 'full'; const L = g.quests.list.filter((q) => all || this.hud.quest.has(q.id));
    const key = (all ? 'a' : 'c') + L.map((q) => `${q.id}:${q.have}:${q.done}`).join('|'); if (key === this.questsKey) return; this.questsKey = key; this.hud.dirty = true;
    $('quests-hud').innerHTML = L.map((q) => `<div class="qi ${q.done ? 'done' : ''}">${icon(q.done ? 'check' : 'scroll')}<span>${dress(g.quests.text(q))}</span>${q.done ? '' : `<b>${Math.floor(q.have)}/${q.need}</b>`}</div>`).join('');
  }
  vehHud() {
    const info = (this.g.vehicles && this.g.vehicles.hudInfo()) || (this.g.armor && this.g.armor.hudInfo()); const el = $('veh-hud');
    if (!info) { if (this._vk) { this._vk = ''; el.classList.add('hidden'); this.hud.dirty = true; } return; }
    const key = `${info.type}:${info.speed}:${Math.round((info.thr || 0) * 20)}:${info.cells}:${info.rockets}:${info.tnt}:${Math.round(info.hp * 40)}:${Math.round(info.fuel * 40)}:${info.fuelItems}:${info.pod}:${info.txt || ''}:${info.type === 'glider' ? info.alt : ''}${info.type === 'ship' ? `${Math.round(info.sail * 20)}|${info.up}` : ''}`; if (key === this._vk) return; if (!this._vk) this.hud.dirty = true; this._vk = key; el.classList.remove('hidden');
    const bar = (ic, f, col) => `<span class="thr">${ic}<div><div style="width:${Math.max(4, Math.round(clamp(f, 0, 1) * 100))}%;background:${col}"></div></div></span>`; const hpc = info.hp > 0.5 ? '#5be37d' : info.hp > 0.25 ? '#ffd24a' : '#ff5a6a'; const img = (k) => `<img src="${itemIcon(k)}" alt="">`;
    const L = [bar(icon(info.type === 'dragon' ? 'heart' : info.type === 'suit' ? 'shield' : 'wrench'), info.hp, hpc), bar(info.type === 'dragon' ? icon('fire') : info.type === 'suit' ? icon('bolt') : img('fuel'), info.fuel, info.type === 'dragon' ? '#ff9a3a' : info.fuel > 0.25 ? '#46e6cc' : '#ff8a4a'), `<span>${info.speed} <small>km/h</small></span>`];
    if (info.type === 'cannon' || info.type === 'bombard') L.splice(1, 2); if (this.g.riding && this.g.riding.race) L.splice(0, 2); if (info.type === 'elephant') { L[0] = bar(icon('heart'), info.hp, hpc); L.splice(1, 1); } if (info.type === 'ship') { L[1] = bar(icon('sail'), info.sail, '#f4e6c0'); if (info.up > 1) L.push(`<span>${info.up} <small>m up</small></span>`); } if (info.type === 'catapult') { L.length = 0; L.push(`<span>${icon('aim')} ${info.txt || ''}</span>`); } if (info.type === 'glider') L.splice(1, 1, `<span>${info.alt} <small>m up</small></span>`); if (info.type === 'fighter' && this.g.riding && this.g.riding.tf) L.splice(1, 1); if (info.type === 'tank' || info.type === 'fighter') L.push(`<span class="am">${icon('missile')}${[0, 1, 2, 3].map((i) => `<i class="pd${i < (info.pod ?? 4) ? ' on' : ''}"></i>`).join('')}</span>`); if (info.type === 'plane') L.push(`<span class="am">${img('b:115')}${info.tnt}</span>`); if (info.type === 'heli' || info.type === 'suit') L.push(`<span class="am">${img('energy_cell')}${info.cells}</span>`); if (info.type === 'heli') L.push(`<span class="am">${img('rocket')}${info.rockets}</span>`); el.innerHTML = L.join('');
  }
  // flying a dragon: its three tricks sit where the hotbar usually is (keys 1, 2, 3, or tap them)
  tricksHud() {
    const g = this.g, d = g.riding, el = $('tricks'), ammo = d && d.def && d.def.ammo, on = !!d && (d.type === 'dragon' || !!ammo), air = !!d && (on || d.type === 'tank' || d.type === 'heli' || d.type === 'plane' || d.type === 'jet' || d.type === 'fighter' || d.type === 'balloon'); if (air !== this._air) { this._air = air; document.body.classList.toggle('flying', air); this.hud.dirty = true; } if (!on) { if (this._tk) { this._tk = ''; el.innerHTML = ''; el.classList.add('hidden'); this.hud.dirty = true; } return; }
    if (ammo) { const key = d.type + (d.am || 0) + input.touch; if (key === this._tk) return; if (!String(this._tk).startsWith(d.type)) this.hud.dirty = true; this._tk = key; this._cds = []; el.classList.remove('hidden'); el.innerHTML = ammo.map((q, i) => `<button class="trick${i === (d.am || 0) ? ' sel' : ''}" data-tr="${i}" aria-label="${q.name}">${icon(q.icon)}${input.touch ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join(''); el.querySelectorAll('[data-tr]').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); g.trick(+b.dataset.tr); }; }); return; }
    const T = TRICKS[d.color] || TRICKS.ember, l = d.level, t = input.touch, got = !!(g.claws && g.claws.hold), key = d.color + l + t + got; if (key !== this._tk) {
      this._tk = key; el.classList.remove('hidden'); this.hud.dirty = true; el.innerHTML = T.map((q, i) => `<button class="trick${l < i + 2 ? ' lock' : ''}" data-tr="${i}" aria-label="${q.name}">${icon(q.icon)}<i class="cd"></i>${l < i + 2 ? `<span class="need">${icon('lock')}</span>` : t ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join('') + `<button class="trick claw${got ? ' sel' : ''}" data-tr="claw" aria-label="${got ? 'Let go' : 'Claws'}">${icon('claw')}${t ? '' : '<kbd>F</kbd>'}</button>` + (t ? `<button class="trick roll" data-tr="roll" aria-label="Roll">${icon('roll')}</button>` : ''); this._cds = [...el.querySelectorAll('.cd')]; this._cdv = [];
      el.querySelectorAll('[data-tr]').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); g.trick(b.dataset.tr === 'roll' || b.dataset.tr === 'claw' ? b.dataset.tr : +b.dataset.tr); }; });
    }
    this._cds.forEach((c, i) => { const v = Math.round((d.cds[i] / T[i].cd) * 60) / 60; if (v !== this._cdv[i]) { const was = this._cdv[i]; this._cdv[i] = v; c.style.setProperty('--p', v); if (was > 0 && v === 0) { c.parentNode.classList.remove('ready'); void c.offsetWidth; c.parentNode.classList.add('ready'); } } });
  }
  // the bar of a big enemy at the top of the screen: { name, v: [0 … 1, …] } or nothing
  bossBar(o) { const key = o ? o.name + o.v.map((v) => v.toFixed(2)).join() : ''; if (key === (this._bossK || '')) return; this._bossK = key; let el = this._boss; if (!o) { if (el) el.style.display = 'none'; document.body.classList.remove('boss'); return; } if (!el) { el = this._boss = document.createElement('div'); el.className = 'bossbar'; document.body.appendChild(el); } el.style.display = ''; document.body.classList.add('boss'); if (el.dataset.n !== o.name + o.v.length) { el.dataset.n = o.name + o.v.length; el.innerHTML = `<b>${o.name}</b><div class="bb">${o.v.map(() => '<i></i>').join('')}</div>`; } el.querySelectorAll('i').forEach((e, i) => e.style.setProperty('--v', o.v[i].toFixed(3))); }
  trickName(n) { const el = $('item-name'); el.textContent = n; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this._inT); this._inT = setTimeout(() => el.classList.remove('show'), 1600); }
  badgesHud() {
    const g = this.g; const total = g.world.gyms.length; const key = [...g.badges].join(',') + '/' + total + (g.champion ? 'c' : ''); if (key === this._bk) return; this._bk = key; const el = $('badges-hud'); this.hud.dirty = true; if (!total) { el.innerHTML = ''; el.style.display = 'none'; return; } el.style.display = '';
    el.innerHTML = `${icon(g.champion ? 'crown' : 'medal')}${GYM_ORDER.filter((t) => g.world.gyms.some((A) => A.type === t)).map((t) => (g.badges.has(t) ? `<img src="${itemIcon('badge_' + t)}" alt="${GYMS[t].badge}">` : '<span class="e"></span>')).join('')}<span class="bn">${g.badges.size}/${total}</span>`;
  }
  badgeCard(type, title, sub, foot) { const item = type !== 'crown' && !!ITEMS[type]; this.hud.card(type === 'crown' ? itemIcon('crown') : item ? itemIcon(type) : itemIcon('badge_' + type), type === 'crown' ? 'New champion!' : item ? 'New treasure!' : 'You earned a badge!', title, `${sub}${foot ? `<br>${foot}` : ''}`, { px: true, ms: 5200 }); }
  capCard(sp, mon) { this.hud.card(this.portraits.get(sp.id, mon && mon.radiant), 'New in your journal!', `${mon && mon.radiant ? '✦ ' : ''}${sp.name}`, sp.desc, { long: true, ms: 5600, tags: `<div style="margin-top:4px">${sp.types.map(typeTag).join(' ')}</div>` }); }
  crosshair(target) { const v = !!target; if (v !== this._cv) { this._cv = v; $('crosshair').classList.toggle('target', v); } }
  breakbar(p) { const b = $('breakbar'); if (p <= 0) { if (!this._bb) return; this._bb = 0; b.classList.add('hidden'); return; } this._bb = 1; b.classList.remove('hidden'); b.firstChild.style.width = Math.round(p * 100) + '%'; }
  toast(text, kind = '', img = null) { this.hud.toast(text, kind, img); }
  banner(a, b = '', ms = 2800) { this.hud.banner(a, b, ms); }
  hint(text, ms = 6000) { this.hud.hint(text, ms); }
  // a little timer chip at the top for timed games (Ring Dash, hide and seek). It shows even with hints turned off.
  gameChip(html) { const el = $('gamechip'); if (!el) return; if (!html) { if (this._gc) this.hud.dirty = true; el.classList.add('hidden'); el.innerHTML = ''; this._gc = ''; return; } if (!this._gc) this.hud.dirty = true; el.classList.remove('hidden'); if (this._gc !== html) { this._gc = html; el.innerHTML = dress(html); } }
  nameplates(list, cam, W, H) { this.hud.tags(list, cam, W, H); }
  clock() {
    const g = this.g, s = g.sky, h = s.hour, hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10; const c = `${icon('coin')}<span>${g.coins | 0}</span>`; if (c !== this._cc) { this._cc = c; $('coins').innerHTML = c; }
    const t = `${icon(s.isNight ? 'moon' : 'sun')}<span>Day ${g.dayCount} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</span>`; if (t !== this._ck) { $('clock').innerHTML = t; this._ck = t; }
  }
  biome(b, place) {
    if (place) b = place[0]; if (b === this.lastBiome) return; const first = this.lastBiome === -1; this.lastBiome = b; const bn = place ? place[1] : this.g.world.biomeName(b); $('biome-label').textContent = bn; this.hud.note('area', 4.5);
    if (!this._biomeSeen || this._bw !== this.g.world) { this._biomeSeen = new Set(); this._bw = this.g.world; } if (!first && this.g.state === 'play' && !this._biomeSeen.has(b)) this.banner(bn, 'A new place!', 2400); this._biomeSeen.add(b);
  }
  minimap(dt) {
    this.mmT -= dt; if (this.mmT > 0) return; this.mmT = 1 / 30;
    const g = this.g, c = this.mm, P = g.player.pos, S = 176, sc = 1.3;
    c.save(); c.fillStyle = '#1a4a78'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(g.player.yaw); c.scale(sc, sc); c.imageSmoothingEnabled = false;
    c.drawImage(g.mapCanvas, -P.x, -P.z);
    if (g.world.railLine) { c.save(); c.translate(-P.x, -P.z); c.lineJoin = 'round'; c.lineWidth = 4.6; c.strokeStyle = '#4a2f1c'; c.stroke(g.world.railLine); c.lineWidth = 2.6; c.setLineDash([3.5, 3.5]); c.strokeStyle = '#ffe9bf'; c.stroke(g.world.railLine); c.restore(); }
    if (g.world.trackLine) { c.save(); c.translate(-P.x, -P.z); c.lineJoin = 'round'; for (const [w, col] of [[6.5, '#20222c'], [4, '#eef0f6']]) { c.lineWidth = w; c.strokeStyle = col; c.stroke(g.world.trackLine); } c.restore(); } for (const q of g.spots || []) { const dx = q.x - P.x, dz = q.z - P.z, i = iconImage(q.icon); if (dx * dx + dz * dz > 5200 || !i || !i.complete) continue; c.save(); c.translate(dx, dz); c.rotate(-g.player.yaw); c.imageSmoothingEnabled = true; c.drawImage(i, -6, -6, 12, 12); c.restore(); }
    for (const cr of g.world.crates) { if (Math.hypot(cr.x - P.x, cr.z - P.z) < 70 && isCrate(g.world.get(cr.x, cr.y, cr.z))) { c.fillStyle = '#ffcf4a'; c.fillRect(cr.x - P.x - 1.5, cr.z - P.z - 1.5, 3, 3); } }
    for (const r of g.rangers.list) { if (r.defeated || Math.hypot(r.pos.x - P.x, r.pos.z - P.z) > 75) continue; c.save(); c.translate(r.pos.x - P.x, r.pos.z - P.z); c.rotate(r.kind === 'folk' ? 0 : Math.PI / 4); c.fillStyle = r.kind === 'folk' ? (g.folk && g.folk.wants(r.d.key) ? '#ffd23a' : '#7dffb2') : '#ff5f6d'; c.strokeStyle = '#000'; c.lineWidth = 0.6; if (r.kind === 'folk') { c.beginPath(); c.arc(0, 0, 2.4, 0, 6.3); c.fill(); c.stroke(); c.restore(); continue; } c.fillRect(-2.2, -2.2, 4.4, 4.4); c.strokeRect(-2.2, -2.2, 4.4, 4.4); c.restore(); }
    for (const Q of g.games || []) for (const q of (Q.dots && Q.dots()) || []) { const o = q.p || q, dx = o.x - P.x, dz = o.z - P.z; if (Math.abs(dx) > 90 || Math.abs(dz) > 90) continue; mapDot(c, q, dx, dz, 1); }
    const AR = g.army && g.army.dots(); if (AR) for (const m of AR) { if (!m.alive) continue; const dx = m.pos.x - P.x, dz = m.pos.z - P.z; if (dx * dx + dz * dz > 4800) continue; c.fillStyle = m.side === 0 ? '#4a8aff' : m.side === 1 ? '#ff4a50' : '#b06cff'; const r = m.K.boss ? 2.6 : m.K.ride ? 1.5 : 1.1; c.fillRect(dx - r, dz - r, r * 2, r * 2); }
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
    if (!this._n) this._n = document.querySelector('#minimap-wrap .n'); const a = g.player.yaw; this._n.style.left = (50 + Math.sin(a) * 42).toFixed(1) + '%'; this._n.style.top = (50 - Math.cos(a) * 42).toFixed(1) + '%'; this._n.style.transform = 'translate(-50%, -50%)';
  }
  // ---------- the menu, settings and how to play: one window with three tabs ----------
  pause(h) { this._pauseH = h; this.pauseTab = h.tab || ((h.buttons || []).length > 1 ? 'menu' : 'settings'); this.setTab = this.setTab || 'graphics'; this.renderPause(); this.show('hub'); this.show('dim'); }
  renderPause() {
    const h = this._pauseH, el = $('hub'), s = this.g.settings, g = this.g; const touchy = g.touchCapable; const btns = h.buttons || [], menuTab = btns.length > 1;
    const seg = (key, opts) => `<div class="seg" data-k="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(s[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const range = (key, min, max, step, fmt) => `<div class="rng"><input type="range" min="${min}" max="${max}" step="${step}" data-k="${key}" value="${s[key]}"><output>${fmt ? fmt(s[key]) : ''}</output></div>`;
    const row = (label, ctl, sub) => `<div class="row"><label>${label}${sub ? `<small>${sub}</small>` : ''}</label>${ctl}</div>`; const onOff = (key) => seg(key, [[true, 'On'], [false, 'Off']]); const pct = (v) => Math.round(v * 100) + '%';
    const tabs = [...(menuTab ? [['menu', 'pause', 'Menu']] : []), ['settings', 'gear', 'Settings'], ['help', 'help', 'How to play']]; let body = '';
    if (this.pauseTab === 'menu') body = `<div class="ptiles fill">${btns.map((b, i) => `<button class="ptile ${i === 0 ? 'primary' : ''}" data-b="${i}"><span class="pi">${menuIcon(b[0])}</span><span>${dress(b[0])}</span></button>`).join('')}<button class="ptile" data-go="settings"><span class="pi">${icon('gear')}</span><span>Settings</span></button><button class="ptile" data-go="help"><span class="pi">${icon('help')}</span><span>How to play</span></button></div>`;
    else if (this.pauseTab === 'settings') {
      const st = this.setTab; const secs = [['graphics', 'picture', 'Graphics'], ['sound', 'sound', 'Sound'], ['controls', 'pad', 'Controls'], ['game', 'world', 'Game']]; let rows = '';
      if (st === 'graphics') rows = row('Quality', seg('quality', [['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ray', 'Ray Traced']]), s.autoQuality ? 'Auto: adjusts itself to keep the game smooth' : '') + row('Auto quality', onOff('autoQuality'), 'Lowers detail by itself if the game gets slow') + row('Test my graphics', '<button class="btn small" id="gfx-test">Start the test</button>', 'A half-minute flight that finds the best look for this device')
        + row('View distance', range('viewDist', 96, 240, 8, (v) => v + ' m')) + row('Field of view', range('fov', 60, 100, 1, (v) => v + '°')) + row('Brightness', range('brightness', 0.7, 1.5, 0.05, pct)) + row('Camera shake', onOff('shake'), 'Shakes the screen for big bangs') + row('Steady camera', onOff('steady'), 'Keeps the picture level on dragons and rides, for anyone who feels dizzy') + row('Show FPS', onOff('fps'));
      else if (st === 'sound') rows = row('Music', range('music', 0, 1, 0.05, pct)) + row('Effects', range('sfx', 0, 1, 0.05, pct)) + row('Friends\' voices', range('voice', 0, 1, 0.05, pct), 'When you talk to each other while playing together') + ('speechSynthesis' in window ? row('Read to me', onOff('readOut'), 'The people of Transylvania read their stories out loud') : '') + (touchy ? row('Vibration', onOff('vibrate'), 'Buzz when you get hit or catch a Voxling (Android)') : '');
      else if (st === 'controls') rows = row('Look sensitivity', range('sens', 0.2, 2.5, 0.05, (v) => v.toFixed(2) + '×')) + row('Invert look up/down', onOff('invertY')) + row('Auto-jump', onOff('autoJump'), 'Hop up one block by walking into it')
        + (touchy ? row('Touch controls', seg('touch', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']])) + row('Button size', seg('btnSize', [[0.85, 'Small'], [1, 'Normal'], [1.18, 'Large']])) + row('Left-handed', onOff('lefty'), 'Buttons on the left, move stick on the right') + row('Full screen', '<button class="btn small" id="fs-btn">Go full screen</button>') : '') + `<div style="margin-top:14px">${this.controlsHTML()}</div>`;
      else rows = (g.started && !g.net?.isGuest ? row('Your name', `<input id="hero-name" maxlength="14" value="${g.heroName || ''}" placeholder="Type your name" autocomplete="off" style="width:180px">`, 'Friends, Tata and cousin Noah call you this') : '') + row('Screen', seg('hud', [['clean', 'Clean'], ['full', 'Full'], ['hidden', 'Hidden']]), s.hud === 'full' ? 'Team, coins, clock and badges stay on' : s.hud === 'hidden' ? 'Nothing on the picture: for films and photos' : 'Things turn up when they matter, then fade') + row('Minimap', onOff('minimap')) + row('Tips and hints', onOff('hints'))
        + row('Night monsters', onOff('monsters')) + row('Peaceful mode', onOff('peaceful'), 'Monsters and wild dragons never attack you or your pets') + row('Spooky', seg('spooky', [['full', 'Full'], ['gentle', 'Gentle']]), 'Gentle: fewer vampires, softer bangs, and the bat dragon has friendly eyes') + row('Day length', seg('dayLength', [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']]), 'How long a whole day and night lasts')
        + row('Jacket colour', `<div class="seg swatch" data-k="color">${PLAYER_COLORS.map((c, i) => `<button data-v="${i}" class="${(s.color | 0) === i ? 'on' : ''}" aria-label="Colour ${i + 1}"><i style="background:#${c.toString(16).padStart(6, '0')}"></i></button>`).join('')}</div>`) + row('Reset settings', '<button class="btn small" id="set-reset">Back to normal</button>');
      body = `<div class="stabs">${secs.map(([k, i, l]) => `<button data-st="${k}" class="${st === k ? 'on' : ''}">${icon(i)}${l}</button>`).join('')}</div><div class="srows">${rows}</div>`;
    } else body = this.helpHTML();
    el.innerHTML = `<div class="tabs">${tabs.map(([k, i, l]) => `<button class="tab ${this.pauseTab === k ? 'on' : ''}" data-pt="${k}">${icon(i)}<span>${l}</span></button>`).join('')}<span class="grow"></span><button class="x" data-x="1" aria-label="Close">${icon('cross')}</button></div><div class="page">${body}</div>`;
    const re = () => { const y = el.querySelector('.page').scrollTop; this.renderPause(); el.querySelector('.page').scrollTop = y; };
    el.querySelectorAll('.seg').forEach((sg) => sg.querySelectorAll('button').forEach((b) => b.onclick = () => { let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && !isNaN(+v) && (sg.dataset.k === 'btnSize' || sg.dataset.k === 'color')) v = +v; g.setSetting(sg.dataset.k, v); g.audio.sfx('click'); re(); }));
    el.querySelectorAll('input[type=range]').forEach((r) => { const out = r.parentNode.querySelector('output'); r.oninput = () => { const v = parseFloat(r.value); g.setSetting(r.dataset.k, v); if (out) out.textContent = r.dataset.k === 'viewDist' ? v + ' m' : r.dataset.k === 'fov' ? v + '°' : r.dataset.k === 'sens' ? v.toFixed(2) + '×' : pct(v); }; });
    el.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); btns[+b.dataset.b][1](); });
    el.querySelectorAll('[data-pt]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.pauseTab = b.dataset.pt; this.renderPause(); }); el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.pauseTab = b.dataset.go; this.renderPause(); });
    el.querySelectorAll('[data-st]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.setTab = b.dataset.st; this.renderPause(); });
    const nm = el.querySelector('#hero-name'); if (nm) { nm.onkeydown = (e) => e.stopPropagation(); nm.onchange = () => { const v = g.cleanName(nm.value); g.heroName = v; nm.value = v; if (v && g.rememberPlayer) g.rememberPlayer(v); g.save && g.save(); g.ui.toast(v ? `Hi ${v}! Everyone will call you ${v} now.` : 'Name cleared', 'good'); }; }
    const fs = el.querySelector('#fs-btn'); if (fs) fs.onclick = () => { g.fullscreen(); };
    const gt = el.querySelector('#gfx-test'); if (gt) gt.onclick = () => { g.audio.sfx('click'); this.show('hub', false); this.show('dim', false); g.testGraphics(() => { this.show('hub'); this.show('dim'); re(); }); };
    const rs = el.querySelector('#set-reset'); if (rs) rs.onclick = () => { g.audio.sfx('click'); g.resetSettings && g.resetSettings(); re(); };
    el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); (btns[0] ? btns[0][1] : () => this.closePanels())(); };
  }
  controlsHTML() {
    const t = input.touch ? [['Left thumb', 'Move (push to the edge to run)'], ['Right thumb', 'Look around'], ['Big button', 'Throw, use, place, swing or fire: it changes with what you hold'], ['✋ ⚔ buttons', 'Talk, ride, open and battle: they pop up above the hotbar'], ['Hotbar', 'Tap a slot to hold it'], ['On your dragon', 'Its tricks and the barrel roll are where the hotbar was'], ['Whistle', 'Calls your dragon, once you two are one heart'], ['Small map', 'Tap it to open the big map']]
      : [['W A S D', 'Move'], ['Mouse', 'Look'], ['Space', 'Jump / swim'], ['Shift', 'Run'], ['C', 'Sneak'], ['1-9 / wheel', 'Choose an item'], ['Right click', 'Throw, place or use'], ['Left click', 'Mine (hold), swing, fire'], ['F', 'Battle'], ['E', 'Talk, open, ride'], ['G', 'Pack up a vehicle'], ['X / Space ×2', 'Fly in the Sky Suit'], ['H', 'Hera: follow, attack, stay, home'], ['R', 'Dragon: follow, attack, stay, home'], ['1 2 3', 'On your dragon: its tricks'], ['A A · D D', 'On your dragon: barrel roll'], ['Z', 'Whistle for your dragon'], ['Q', 'Call or rest your partner'], ['Tab · I · K · J · M', 'Voxlings · Bag · Craft · Journal · Map'], ['V', 'Your eyes / from behind'], ['T · N', 'Say something · microphone'], ['Esc', 'Menu']];
    return `<div class="controls-grid">${t.map(([k, v]) => `<div><b>${dress(k)}</b></div><div>${v}</div>`).join('')}</div>`;
  }
  helpHTML() {
    const t = input.touch; const H = [
      ['orb', 'Catch Voxlings', `Hold a Capture Orb and throw it. Sneak up${t ? '' : ' (C)'}, throw a Glowberry or battle it first: then it is much easier.`], ['swords', 'Battle', `Aim at a wild Voxling and ${t ? 'tap Battle' : 'press F'}. A ▲ move is strong against it. Heal hurt friends with potions in the Bag.`], ['paw', 'Look after your team', 'Up to six walk with you. They grow, learn moves and change into bigger forms. Drink Restore Potions when one is hurt.'],
      ['pick', 'Mine and build', 'Dig up any block and put it anywhere. Hidden caves have copper, iron, rubies and amethyst.'], ['hammer', 'Craft', 'Tools, potions, armour, vehicles, whole houses and castles. A green edge means you can make it now.'], ['medal', 'Badges', 'Beat the leaders of the gyms in any order, then face Champion Tata, Jesse and Elea in the Grand Arena.'],
      ['dog', 'Hera and the cats', 'Hera smells treasure: follow her. She loves her ball and guards you at night. Stroke Maisie and Dora and they come along. Look out for your fish.'], ['egg', 'Dragons', 'On top of every island\'s castle waits an egg. Feed your dragon, stroke it and fly together: the closer you two get, the more it can do.'], ['home', 'Your own base', 'Build a house from a kit and it becomes your base. Add a kennel, a cat house or a dragon roost next to it.'],
      ['moon', 'At night', 'Grumpy monsters come out. Weapons only hurt monsters. Lost your hearts? You wake up at camp with all your things. Peaceful mode in Settings keeps them calm.'], ['heli', 'Get about', 'Craft a kart, boat, helicopter or plane, put it down and climb in. Horses, camels and pigs can be ridden too.'], ['carrot', 'Farm and fish', 'Plant seeds, wait, harvest. Feed animals to lead them home. Cast a fishing rod and pull when the float dips.'],
      ['castle', 'Dracula\'s castle', 'In Transylvania. Blow the horn, look down the well, light the candles… Every room has a riddle and a weapon. Vampires hate garlic and sunshine. Nobody bites, and nobody gets hurt.'], ['wheel', 'Rides and coasters', 'Walk up to a ride and hop in. Hands up, change the camera, or jump off: your parachute opens by itself. With a Roller Coaster Kit you build your own ride on any island.'], ['balloon', 'Jet, balloon and train', 'A jet and a balloon wait near every camp. In Transylvania a fast train goes right round the island.'],
      ['boat', 'Other islands', 'Menu, then Sail. Everything comes with you, and every island remembers what you built.'], ['friends', 'Play together', `Menu, then Play together. A friend on your Wi-Fi sees your island straight away. ${t ? 'Tap the microphone' : 'Press N'} to talk.`], ['crown', 'Tata', 'Your dad waits at the Grand Arena. Ask him for advice, buy and sell, or train a Voxling.'],
    ]; return `<div class="helps">${H.map(([i, a, b]) => `<div>${icon(i)}<span><b class="h">${a}</b>${dress(b)}</span></div>`).join('')}</div><h3>${icon('pad')} Controls</h3>${this.controlsHTML()}`;
  }
  help(onBack) { this.pause({ title: 'How to play', tab: 'help', noHub: true, buttons: [['Back', onBack]] }); }
  closePanels() { for (const id of ['pause', 'hub', 'tata', 'mp', 'chat', 'dragon-panel', 'dim']) this.show(id, false); const m = document.getElementById('mp'); if (m) m.dataset.open = '0'; }
}
