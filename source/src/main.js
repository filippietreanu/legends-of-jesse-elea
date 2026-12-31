import * as THREE from 'three';
import { World, W, D, H, SEA, BIOME } from './world.js';
import { TEX_NAMES, buildAtlas, TEX_INDEX, TEX_DATA, itemIcon, petIcon } from './textures.js';
import { FlightFX } from './flightfx.js';
import { Shows } from './trickfx.js';
import { Tricks } from './bond.js';
import { icon as drawn, iconImage } from './icons.js';
import { shared, teachMaterials } from './look.js';
import { terrainMaterials, setTier } from './terrainmat.js';
import { waterMaterial } from './watermat.js';
import { Tracer } from './trace.js';
import { lvl, lampPower } from './light.js';
import { Bench, GpuTimer, NAME as Q_NAME } from './bench.js';
import { LOOKS } from './mesher.js';
import { FINE_ON } from './creatures/voxmodel.js';
import { Terrain } from './terrain.js';
import { Sky } from './sky.js';
import { Weather } from './weather.js';
import { Player } from './player.js';
import { initInput, input, endFrame, requestLock, exitLock, down, hit } from './input.js';
import { Spawner } from './creatures/spawner.js';
import { Creature } from './creatures/creature.js';
import { SPECIES, SPECIES_BY_ID, STARTERS, makeMon, monStats, xpToNext, movesAt, evoOf, TYPES } from './creatures/species.js';
import { VFX } from './vfx.js';
import { Capture } from './capture.js';
import { Audio } from './audio.js';
import { Post } from './post.js';
import { UI } from './ui.js';
import { B, BLOCKS, ITEMS, IS_SOLID, IS_CROSS, isLeaves, isCrate, TOOL_OF, POTIONS, RUNES, VEHICLES, DURABILITY } from './blocks.js';
import { clamp, rand, randInt, wait, hexRgb, damp } from './util.js';
import { aimedAt, findPath } from './nav.js';
import { App, packGames, unpackGames } from './pwa.js';
import { Battle } from './battle.js';
import { Menus } from './menus.js';
import { Rangers, pickLine } from './rangers.js';
import { Touch } from './touch.js';
import { GYMS, GYM_ORDER, giftFor, feastFor, XMAS_FOLK, FRIENDS, LAVA_FOLK, NORSE_FOLK, EGYPT_FOLK, queenGiftFor, BEACH_FOLK } from './npcs.js';
import { Pets, Pet } from './pets.js';
import { Health } from './health.js';
import { Combat, WEAPONS } from './combat.js';
import { MAKERS, Monsters, Monster, MONSTERS } from './monsters.js';
import { Vehicles, Vehicle } from './vehicles.js';
import { Quests } from './quests.js';
import { Tata } from './tata.js';
import { Net, COLORS } from './net.js';
import { openMP, openChat, wireMic, MIC_ON, MIC_OFF } from './mpui.js';
import { LocalLights } from './lights.js';
import { USABLE } from './touch.js';
import { DragonKeeper, Dragon, dragonfangModel } from './dragon.js';
import { TombKeeper } from './tomb.js';
import { DinoIsle, freshDino } from './dinoisle.js';
import { arenaLocal } from './structures.js';
import { MegaNuke } from './nuke.js';
import { Rides } from './drac/rides.js';
import { Chute } from './drac/chute.js';
import { Arms } from './drac/arms.js';
import { War } from './war/blast.js';
import { People } from './war/people.js';
import { Guns } from './war/guns.js';
import { Floors } from './war/wheels.js';
import { Claws } from './war/claws.js';
import { Wrecks } from './war/wrecks.js';
import { WarIsle } from './war/warisle.js';
import { RaceClub } from './race/club.js';
import { TankField } from './tanks/battle.js';
import { AirField } from './air/dogfight.js';
import { Fleet } from './ships/fleet.js';
import { Railway } from './rail/rail.js';
import { Hulls } from './fun/hull.js';
import { CastleQuest, freshDrac, loadDrac } from './drac/quest.js';
import { SkyPark } from './drac/fliers.js';
import { Folk } from './drac/folk.js';
import { CoasterKit } from './drac/coasterkit.js';
import { Decor, GlassLight } from './drac/decor.js';
import { Portals, portalArrival } from './portals.js';
import { BeachClub, SeaLife } from './beach.js';
import { NoahGames } from './noah.js';
import { FamilyGames } from './family.js';
import { Toys, TOYS } from './toys.js';
import { Lifts } from './lifts.js';
import { Bridges } from './bridge.js';
import { FriendBattles } from './pvp.js';
import { Fishing } from './fishing.js';
import { Homes } from './homes.js';
import { Farm } from './farm.js';
import { Animals, Animal } from './animals.js';
import { Armor, isArmor } from './armor.js';

const SET_KEY = 'voxlings_settings_v1', SLOT_KEY = 'voxlings_slot';
const DEFAULTS = { autoQuality: true, quality: 'high', viewDist: 176, fov: 72, fps: false, music: 0.45, sfx: 0.8, sens: 1, invertY: false, autoJump: true, touch: 'auto', monsters: true, peaceful: false, spooky: 'full', readOut: false, name: '', color: 0, voice: 1, brightness: 1, shake: true, steady: false, dayLength: 'normal', minimap: true, hud: 'clean', hints: true, btnSize: 1, lefty: false, vibrate: true };
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const TOUCH_CAPABLE = COARSE || (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
// ?sandbox in the address keeps a test well away from anybody's real games
const BOX = new URLSearchParams(location.search).has('sandbox') ? 'sandbox_' : '';
const store = {
  get(k) { try { return localStorage.getItem(BOX + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(BOX + k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(BOX + k); } catch (e) { /* ignore */ } },
};
// three save slots (so brothers and sisters can each have their own adventure); slot 1 keeps the original key
let slot = Math.min(3, Math.max(1, parseInt(store.get(SLOT_KEY) || '1', 10) || 1));
const saveKey = (n = slot) => (n === 1 ? 'voxlings_save_v1' : 'voxlings_save_v1_s' + n);
function setSlot(n) { slot = n; store.set(SLOT_KEY, String(n)); }
function readSlot(n) { try { const s = store.get(saveKey(n)); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

class Inventory {
  constructor() { this.items = {}; this.slots = ['orb', 'prism', 'berry', null, null, null, null, null, null]; this.sel = 0; this.wear = {}; this.tank = {}; }
  // durability: the one you are using wears out a little with every hit, shot or block; at zero it breaks
  dura(k) { const max = DURABILITY[k]; if (!max || this.count(k) <= 0) return 1; return Math.max(0, 1 - (this.wear[k] || 0) / max); }
  wearOut(k, n = 1) {
    const max = DURABILITY[k]; if (!max || this.count(k) <= 0) return false; const before = this.dura(k);
    this.wear[k] = (this.wear[k] || 0) + n;
    if (this.wear[k] >= max) { this.wear[k] = 0; this.items[k]--; if (G.ui) { G.ui.toast(`Your ${this.name(k)} broke!${this.count(k) > 0 ? ' You still have another one.' : ' Craft a new one in your Bag.'}`, 'fail', itemIcon(k)); G.audio.sfx('bump'); G.audio.breakSound('wood'); G.ui.hotKey = ''; } return true; }
    if (before >= 0.12 && this.dura(k) < 0.12 && G.ui) G.ui.toast(`Your ${this.name(k)} is nearly broken! Fix it in Craft → Repair`, 'fail', itemIcon(k));
    if (G.ui && ((before * 20) | 0) !== ((this.dura(k) * 20) | 0)) G.ui.hotKey = '';
    return false;
  }
  repair(k) { this.wear[k] = 0; if (G.ui) G.ui.hotKey = ''; }
  count(k) { return this.items[k] || 0; }
  add(k, n = 1) { this.items[k] = (this.items[k] || 0) + n; if (k.startsWith('b:')) this.assign(k); }
  take(k, n = 1) { if (this.count(k) < n) return false; this.items[k] -= n; return true; }
  assign(k) { if (this.slots.includes(k)) return; const i = this.slots.findIndex((s, idx) => idx >= 3 && (!s || this.count(s) <= 0)); if (i >= 0) this.slots[i] = k; }
  name(k) { return k.startsWith('b:') ? BLOCKS[+k.slice(2)].name : ITEMS[k].name; }
  selected() { return this.slots[this.sel]; }
  toJSON() { return { items: this.items, slots: this.slots, sel: this.sel, wear: this.wear, tank: this.tank }; }
  load(o) { this.items = o.items || {}; this.slots = o.slots || this.slots; this.sel = o.sel || 0; this.wear = o.wear || {}; this.tank = o.tank || {}; }
}

const G = window.VOX = {
  state: 'loading', settings: Object.assign({}, DEFAULTS), team: [], sanctuary: [], dayCount: 1, companion: null, companionOut: true,
  inv: new Inventory(), regrow: [], started: false, playTime: 0, crateOpened: 0, badges: new Set(), champion: false, santaDay: 0, touchCapable: TOUCH_CAPABLE, friendDays: {}, shrineDays: {}, pendingEvo: [], potionDay: 0, itemIcon, coins: 0, riding: null, shake: 0, THREE,
  journal: {
    seen: new Set(), caught: new Set(),
    see(id) { if (!this.seen.has(id)) { this.seen.add(id); G.ui.toast(`New sighting: ${SPECIES_BY_ID[id].name}`, 'good', G.ui.portraits.get(id)); } },
  },
};
try { const saved = store.get(SET_KEY); if (saved) Object.assign(G.settings, JSON.parse(saved)); else if (COARSE) Object.assign(G.settings, { quality: 'medium', viewDist: 128 }); if (G.settings.quality === 'ultra') G.settings.quality = 'ray'; } catch (e) { /* ignore */ }
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

// ---------------------------------------------------------------- boot
async function boot() {
  const canvas = document.getElementById('game');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); }
  catch (e) { document.getElementById('load-msg').textContent = 'Your browser could not start WebGL 2. Try the latest Chrome, Edge or Firefox.'; return; }
  G.renderer = renderer; renderer.info.autoReset = false;
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; teachMaterials(); // (the last picture pass turns light into screen colours)
  const scene = (G.scene = new THREE.Scene());
  const camera = (G.camera = new THREE.PerspectiveCamera(G.settings.fov, innerWidth / innerHeight, 0.08, 1800));
  camera.position.set(W / 2, 60, D / 2); scene.add(camera);
  G.ui = new UI(G); G.audio = new Audio(); G.touchUI = new Touch(G); applyTouchMode();
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && G.settings.touch === 'auto' && !input.touch) applyTouchMode(true); }, { capture: true });
  document.getElementById('rotate-ok').onclick = () => document.body.classList.add('portrait-ok');
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') { G.suppressPause = false; openPause(); } });
  const tips = ['Sneak up behind wild Voxlings for a capture bonus.', 'Some Voxlings only come out after dark. Glowing ones are worth chasing!', 'Blue-speckled cobalt ore can be crafted into Capture Orbs.', 'A wild Voxling at low health is much easier to capture.', 'Rare Radiant Voxlings sparkle with a golden aura.', 'Toss a Glowberry to calm a skittish Voxling.'];
  G.ui.tip('Tip: ' + tips[Math.floor(Math.random() * tips.length)]);
  G.ui.setLoading(0.02, 'Painting textures'); await frame();
  const atlas = buildAtlas(renderer);
  shared.uAtlas.value = atlas; shared.uNormAtlas.value = atlas.userData.norm; G.mats = { ...terrainMaterials(TEX_INDEX.lava), water: waterMaterial() };
  G.sky = new Sky(scene); G.sky.attachOcean(G.mats.water);
  G.post = new Post(renderer, scene, camera); G.post.sun = G.sky.sun; G.gpu = new GpuTimer(renderer); G.bench = new Bench(G); G.version = 'v' + __GAME_VERSION__;
  G.vfx = new VFX(scene); G.lights = new LocalLights(); G.weather = new Weather(G); G.flightfx = new FlightFX(scene); G.shows = new Shows(scene); G.tricks = new Tricks(G);
  computeBlockColors();
  const sv = loadSave(); G.saveData = sv;
  await createWorld(sv && Number.isFinite(sv.seed) ? sv.seed : (Math.random() * 2e9) | 0, sv, sv && sv.theme || 'classic');
  G.player = new Player(G);
  if (sv) { G.badges = new Set(sv.badges || []); G.champion = !!sv.champion; }
  G.rangers = new Rangers(G); G.rangers.build(new Set(sv ? sv.rangers || [] : [])); wireNPCs();
  G.capture = new Capture(G); G.spawner = new Spawner(G); G.battle = new Battle(G); G.menus = new Menus(G);
  G.vehicleClass = Vehicle; G.floors = new Floors(); G.hulls = new Hulls(G); G.war = new War(G); G.people = new People(G); G.guns = G.war.guns = new Guns(G); G.claws = new Claws(G); G.wrecks = new Wrecks(G); G.war.onMorning = () => { if (G.rides) G.rides.mend(); if (G.rail && G.rail.on) G.rail.harm.dawn(); }; G.war.more = (id, d) => G.people.net(id, d) || G.guns.net(id, d) || G.claws.net(id, d) || (G.warIsle && G.warIsle.net(id, d)) || G.vehicles.net(id, d) || G.games.some((q) => q.net(id, d)); G.combat = new Combat(G); G.monsters = new Monsters(G); G.vehicles = new Vehicles(G); G.quests = new Quests(G); G.health = new Health(G); G.armor = new Armor(G); G.tata = new Tata(G); G.net = new Net(G); G.pvp = new FriendBattles(G);
  G.audio.ear = G.player.pos; G.monStats = monStats; G.handFrom = handFrom; G.updateMapPixel = updateMapPixel; G.useItemPublic = useItem; G.petIcon = petIcon; G.oddIcon = (k) => iconImage('odd_' + k).src; G.restorePet = restorePet; G.animalClass = Animal; G.dragonfangModel = dragonfangModel;
  buildCampfire();
  initInput(canvas);
  input.onLockChange = (locked) => { document.getElementById('lockhint').classList.toggle('hidden', locked || G.state !== 'play'); if (!locked && G.state === 'play' && !G.suppressPause) openPause(); G.suppressPause = false; };
  input.onLockError = () => { const h = document.getElementById('lockhint'); if (G.state !== 'play') return; h.textContent = input.dragLook ? 'Drag with the mouse to look around' : 'Click to look around'; h.classList.remove('hidden'); if (input.dragLook) setTimeout(() => h.classList.add('hidden'), 4000); };
  canvas.addEventListener('mousedown', () => { G.audio.init(); if (G.state === 'play' && !input.locked && !input.dragLook) requestLock(true); });
  window.addEventListener('resize', onResize);
  applySettings(true);
  onResize();
  // pre-place player at spawn for title cam & spawner
  const s = G.world.spawn; G.player.pos.set(s.x, s.y, s.z);
  G.spawner.max = 12; G.mobileMax = COARSE ? 16 : 24;
  G.ui.setLoading(0.98, 'Warming up');
  await prewarm();
  G.ui.setLoading(1, 'Ready');
  await wait(150);
  document.getElementById('loading').classList.add('hidden');
  toTitle();
  const jc = new URLSearchParams(location.search).get('join');
  if (jc) { try { history.replaceState(null, '', location.href.split('?')[0]); } catch (e) { /* ignore */ } setTimeout(() => openMP(G, { code: jc, fromTitle: true, go: !!((G.settings.name || '').trim() || (G.saveData && G.saveData.heroName)) }), 400); }
  for (const id of ['t-mic', 'd-mic']) { const b = document.getElementById(id); if (b) { b.insertAdjacentHTML('afterbegin', MIC_OFF + MIC_ON); wireMic(b, G); } }
  let last = performance.now(), dtS = 1 / 60;
  const loop = (now) => {
    const raw = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    // light smoothing of the frame delta removes judder from uneven frame pacing
    dtS += (raw - dtS) * (Math.abs(raw - dtS) > 0.03 ? 0.6 : 0.2);
    const dt = G.debug && G.debug.freeze ? 1e-6 : Math.min(0.05, dtS); G.rawDt = raw;
    try { update(dt); } catch (e) { console.error(e); }
    endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

async function prewarm() {
  // build every model, portrait and shader up front so nothing hitches the first time it appears
  try {
    const grp = new THREE.Group(); const P = G.world.spawn; grp.position.set(P.x, P.y + 40, P.z);
    for (const sp of SPECIES) { G.ui.portraits.get(sp.id); const c = new Creature(G, sp.id, { level: 5, pos: new THREE.Vector3(0, 0, 0) }); G.scene.remove(c.root); grp.add(c.root); }
    const mats = [new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), new THREE.MeshLambertMaterial({ color: 0xffffff }), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x111111 }), new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, emissive: 0x111111 })];
    for (const m of mats) grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), m));
    G.scene.add(grp);
    // the new models (monsters, vehicles, pets, lit TNT) are meshed now so they never hitch the first time they appear
    const extra = []; const at = new THREE.Vector3(P.x, P.y + 40, P.z);
    try {
      for (const t of Object.keys(MONSTERS)) extra.push(new Monster(G, t, at));
      for (const t of ['kart', 'heli', 'plane']) extra.push(new Vehicle(G, t, at.x, at.y, at.z, 0));
      for (const [id, k] of [['hera', 'dog'], ['maisie', 'cat'], ['dora', 'cat']]) { const pt = new Pet(G, id, k); pt.root.position.copy(at); extra.push(pt); }
      for (const e of extra) if (e.root) e.root.scale.setScalar(1);
    } catch (e) { console.warn('prewarm models', e); }
    if (G.combat) { G.combat.sight.visible = true; G.combat.sight.position.copy(at); }
    G.camera.position.set(P.x, P.y + 45, P.z + 8); G.camera.lookAt(P.x, P.y + 40, P.z);
    G.renderer.setRenderTarget(G.post.rt || null); if (G.renderer.compileAsync) await G.renderer.compileAsync(G.scene, G.camera); else G.renderer.compile(G.scene, G.camera);
    G.post.render(0.016, {});
    G.scene.remove(grp);
    for (const e of extra) e.dispose(); if (G.combat) G.combat.sight.visible = false;
  } catch (e) { console.warn('prewarm', e); }
}
async function createWorld(seed, sv, theme = 'classic') {
  const ui = G.ui;
  if (G.terrain) { G.scene.remove(G.terrain.group); G.terrain.group.traverse((o) => o.geometry && o.geometry.dispose()); G.terrain.maps.dispose(); if (G.terrain.far) G.terrain.far.dispose(); }
  G.world = new World(seed, theme);
  G.sky.setTheme && G.sky.setTheme(theme);
  await G.world.generate((p, m) => ui.setLoading(0.05 + p * 0.5, m));
  { const mine = !!(sv && sv.seed === seed); try { G.world.setupExtras(mine ? sv.extras : null, mine ? sv.edits : null); } catch (e) { console.warn('extras', e); G.world.extras = G.world.extras || { v: 1, sites: [], craters: [] }; } }
  if (sv && sv.seed === seed && sv.edits) G.world.applyEdits(sv.edits);
  G.terrain = new Terrain(G.world, G.mats, G.scene, G.renderer, topColor); if (G.tracer) { G.tracer.setWorld(G.world); G.terrain.tracer = G.tracer; } if (G.world.camp) campLamp();
  G.terrain.renderDist = G.settings.viewDist; G.terrain.cover.set(...PRESETS[G.settings.quality].cover);
  ui.setLoading(0.42, 'Building terrain');
  const texJob = G.mats.opaque.uniforms.uAtlas.value.userData.job; texJob.hurry = true; await G.terrain.buildAll((p) => ui.setLoading(0.42 + p * 0.55, 'Building terrain'), G.world.spawn.x, G.world.spawn.z); G.sky.whole = true; if (texJob.i < TEX_NAMES.length) { ui.setLoading(0.98, 'Painting the blocks'); await Promise.race([texJob.done, new Promise((r) => setTimeout(r, 5000))]); } texJob.hurry = false;
  buildMapCanvas();
  if (G.player) { G.player.buildModel(G.world.xmas); }
  if (G.pets) { G.pets.dispose(); G.pets = null; G.hera = null; }
  if (G.war) { G.guns.clear(); G.claws.clear(); G.wrecks.clear(); if (G.arms) G.arms.two.clear(); G.people.clear(); for (const q of G.games) q.clear(); G.games = []; G.race = G.tanks = G.air = G.ships = G.rail = null; G.hulls.clear(); if (G.warIsle) { G.warIsle.clear(); G.warIsle = null; } G.war.clear(); G.floors.clear(); } G.spots = [];
  if (G.rides) G.rides.clear(); if (G.world && G.tricks) G.tricks.clear(); if (G.flightfx) G.flightfx.clear();
  if (G.dragons) { G.dragons.clear(); G.dragons = null; } if (G.portals) { G.portals.clear(); G.portals = null; } if (G.nuke) G.nuke.clear(); if (G.dinoIsle) G.dinoIsle.clear(); if (G.folk) { G.folk.clear(); G.folk = null; } if (G.coasterKit) { G.coasterKit.clear(); G.coasterKit = null; } if (G.decor) { G.decor.clear(); G.decor = null; } if (G.drac) { G.drac.dispose(); G.drac = null; } if (G.tomb) { G.tomb.clear(); G.tomb = null; } if (G.beachClub) { G.beachClub.clear(); G.beachClub = null; } if (G.noah) G.noah.clear(); if (G.family) G.family.clear(); if (G.toys) G.toys.clear(); if (G.lifts) { G.lifts.clear(); G.lifts = null; } if (G.bridges) G.bridges.clear(); if (G.seaLife) G.seaLife.clear(); if (G.fishing) G.fishing.clear(); G.homes = null; G.farm = null; if (G.animals) { G.animals.clear(); G.animals = null; }
  if (G.monsters) G.monsters.clear(); if (G.combat) G.combat.clear(); if (G.skyPark) { G.skyPark.clear(); G.skyPark = null; } if (G.vehicles) G.vehicles.clear();
  if (G.rangers) { G.rangers.build(new Set(sv && sv.seed === seed ? sv.rangers || [] : [])); wireNPCs(); }
  if (G.campfire) { G.scene.remove(G.campfire.grp); buildCampfire(); }
  if (G.terrain && G.renderer) G.terrain.preupload(G.renderer, G.scene, G.camera);
  if (G.net && G.net.active) G.net.hookWorld();
}

// ---------------------------------------------------------------- settings
// four looks: Low for old phones, Medium for phones and tablets, High for laptops, Ray Traced for strong graphics cards
const PRESETS = {
  low: { tier: 0, pr: 0.8, shadows: false, shadowSize: 1024, ext: 40, view: 112, cover: [0, 0], leaves: 1 },
  medium: { tier: 1, pr: 1.0, shadows: true, shadowSize: 1024, ext: 38, view: 144, cover: [17, 1], leaves: 2, twigs: 42 },
  high: { tier: 2, pr: 1.25, shadows: true, shadowSize: 2048, ext: 52, view: 176, cover: [30, 2.2], leaves: 2, twigs: 84 },
  ray: { tier: 3, pr: 1.0, shadows: true, shadowSize: 2048, ext: 48, view: 192, cover: [30, 2.2], leaves: 2, twigs: 84 },
};
const QUALITY = ['ray', 'high', 'medium', 'low'];
G.renderScale = 1;
// phones have small screens with very fine pixels, so they get more pixels for each point of the screen than laptops do
function pixelRatioFor(q) { const dpr = window.devicePixelRatio || 1, want = COARSE && dpr > 1.5 ? { low: 1.05, medium: 1.5, high: 1.75, ray: 1.25 }[q] : PRESETS[q].pr; return Math.max(0.45, Math.min(dpr, want) * G.renderScale); }
// settings that only need a class, a CSS variable or a number changed
function applyExtras() {
  const s = G.settings; const B = document.body;
  if (G.sky) G.sky.dayLength = { short: 600, normal: 900, long: 1500 }[s.dayLength] || 900;
  B.classList.toggle('no-minimap', s.minimap === false); B.classList.toggle('lefty', !!s.lefty);
  document.documentElement.style.setProperty('--tbs', String(s.btnSize || 1));
}
G.resetSettings = () => { const keep = { name: G.settings.name, color: G.settings.color }; G.settings = Object.assign({}, DEFAULTS, keep); store.set(SET_KEY, JSON.stringify(G.settings)); applySettings(); applyTouchMode(); G.ui.toast('Settings are back to normal', 'good'); };
G.buzz = (p) => { try { if (G.settings.vibrate !== false && input.touch && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not supported */ } };
function applySettings(first = false) {
  const s = G.settings, r = G.renderer; if (!PRESETS[s.quality]) s.quality = 'high'; if (s.quality === 'ray' && !Tracer.works(r)) s.quality = 'high';
  r.setPixelRatio(pixelRatioFor(s.quality)); const pre = PRESETS[s.quality], sh = G.sky.sun.shadow, ms = pre.shadowSize, sc = sh.camera, ext = pre.ext;
  if (r.shadowMap.enabled !== pre.shadows || first) { r.shadowMap.enabled = pre.shadows; G.scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)); }); }
  if (sh.mapSize.x !== ms) { sh.mapSize.set(ms, ms); if (sh.map) { sh.map.dispose(); sh.map = null; } } sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix();
  // the ray tracer is only built when it is wanted, and thrown away when it is not
  if (s.quality === 'ray' && !G.tracer) { try { G.tracer = new Tracer(r); G.tracer.setWorld(G.world); } catch (e) { console.warn('ray tracing', e); G.tracer = null; s.quality = 'high'; return applySettings(first); } } else if (s.quality !== 'ray' && G.tracer) { G.tracer.dispose(); G.tracer = null; } G.terrain.tracer = G.post.tracer = G.lights.tracer = G.tracer || null;
  G.post.quality = s.quality; G.post.build(); setTier(G.mats, pre.tier, G.post.rt.samples > 0); G.sky.setPlain(pre.tier === 0);
  G.terrain.renderDist = s.viewDist; G.sky.viewDist = s.viewDist; G.terrain.cover.set(pre.cover[0] * (COARSE ? 0.75 : 1), pre.cover[1] * (COARSE ? 0.8 : 1)); G.terrain.twigR = (pre.twigs || 0) * (COARSE ? 0.7 : 1); FINE_ON.value = pre.tier > 0 ? 1 : 0; if (LOOKS.leaves !== pre.leaves) { LOOKS.leaves = pre.leaves; G.terrain.redo(); }
  G.audio.setVolume('music', s.music); G.audio.setVolume('sfx', s.sfx);
  input.sens = s.sens; input.invertY = s.invertY;
  if (G.player) { G.player.fov = s.fov; G.player.autoJump = s.autoJump; }
  document.getElementById('fps').classList.toggle('hidden', !s.fps);
  applyExtras();
  onResize();
}
G.setSetting = (k, v) => { G.settings[k] = v; if (k === 'spooky' && G.pets && G.pets.dragon && G.pets.dragon.C.bat) G.pets.dragon.buildModel(); if (k === 'peaceful' && G.started) { G.ui.toast(v ? 'Peaceful mode is on: monsters and wild dragons won\'t attack you' : 'Peaceful mode is off: watch out for monsters at night!', v ? 'good' : 'bonus'); if (v && G.wildDragons) G.wildDragons.calmAll(); } if (k === 'color' && G.player) G.player.buildModel(G.world && G.world.xmas); if (k === 'quality') { G.settings.autoQuality = false; G.renderScale = 1; aq.ceil = 1; } store.set(SET_KEY, JSON.stringify(G.settings)); if (k === 'quality') applySettings(); else if (k === 'viewDist') { G.terrain.renderDist = v; G.sky.viewDist = v; } else if (k === 'voice') { G.net.voice.setVolume(v); } else if (k === 'music' || k === 'sfx') G.audio.setVolume(k, v); else if (k === 'sens') input.sens = v; else if (k === 'invertY') input.invertY = v; else if (k === 'fov') G.player.fov = v; else if (k === 'autoJump') G.player.autoJump = v; else if (k === 'fps') document.getElementById('fps').classList.toggle('hidden', !v); else if (k === 'touch') applyTouchMode(); else if (k === 'autoQuality') { if (v) { aq.ceil = 1; } } else applyExtras(); };
// "Test my graphics": fly round at every level, then keep the best one that stays smooth
G.testGraphics = (after) => {
  const levels = QUALITY.slice().reverse().filter((q) => q !== 'ray' || (Tracer.works(G.renderer) && (!COARSE || G.settings.quality === 'ray')));
  G.bench.start({ levels, set: (q) => { G.settings.quality = q; applySettings(); }, done: (pick) => { if (pick) { G.settings.autoQuality = true; G.settings.rayTried = true; G.settings.viewDist = Math.max(96, PRESETS[pick].view); aq.warm = -4; aq.steps = 0; aq.ceil = 1; G.renderScale = 1; applySettings(); } store.set(SET_KEY, JSON.stringify(G.settings)); if (after) after(); } });
};
function applyTouchMode(force) {
  const m = G.settings.touch; const on = m === 'on' || (m === 'auto' && (COARSE || force === true));
  G.touchUI.setEnabled(on); if (on) { exitLock(); document.getElementById('lockhint').classList.add('hidden'); }
}
G.applyTouchMode = applyTouchMode;
G.fullscreen = () => { const el = document.documentElement; const f = el.requestFullscreen || el.webkitRequestFullscreen; if (!f || document.fullscreenElement) return; try { const p = f.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* ignore */ } }).catch(() => {}); } catch (e) { /* ignore */ } };
function onResize() {
  const r = G.renderer; if (!r) return;
  r.setSize(innerWidth, innerHeight); G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix();
  G.post.setSize(); G.vfx.setScale(innerHeight * r.getPixelRatio());
}

// ---------------------------------------------------------------- map & block colors
function computeBlockColors() {
  G.blockColor = [];
  for (const d of BLOCKS) {
    if (!d || !d.tex) continue; const name = d.tex.top || d.tex.all; const data = TEX_DATA[name]; let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < 256; i++) { if (data[i * 4 + 3] < 10 && (d.cutout || d.kind === 'cross')) continue; r += data[i * 4]; g += data[i * 4 + 1]; b += data[i * 4 + 2]; n++; }
    let c = [r / n, g / n, b / n];
    d.meanLin = c.map((v) => Math.pow(v / 255, 2.2)); if (d.tint === 'grass') c = [c[0] * 0.56, c[1] * 0.72, c[2] * 0.34]; if (d.tint === 'foliage' || d.tint === 'birch') c = [c[0] * 0.44, c[1] * 0.6, c[2] * 0.26]; if (d.tint === 'pine') c = [c[0] * 0.3, c[1] * 0.46, c[2] * 0.32]; if (d.tint === 'autumn') c = [c[0] * 0.92, c[1] * 0.5, c[2] * 0.2];
    if (d.id === B.CHERRY_LEAVES) c = [236, 140, 178];
    G.blockColor[d.id] = new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255);
    d.mapColor = c;
  }
}
// the colour of one column of the island from above, for reflections in water
const _tc = [0, 0, 0];
function topColor(x, z) {
  const w = G.world, base = (x * D + z) * H; let y = H - 1; while (y > 0 && (w.data[base + y] === B.AIR || IS_CROSS[w.data[base + y]])) y--; const b = w.data[base + y]; if (b === B.WATER) { _tc[0] = 14; _tc[1] = 58; _tc[2] = 74; return _tc; }
  const d = BLOCKS[b], m = d.meanLin; if (!m) return d.mapColor || (_tc.fill(128), _tc); const T = d.tint === 'grass' ? w.grassTint : d.tint === 'foliage' || d.tint === 'birch' ? w.foliageTint : null; if (!T) return d.mapColor; const i = (x * D + z) * 3; for (let k = 0; k < 3; k++) _tc[k] = 255 * Math.pow((m[k] * T[i + k]) / 255, 1 / 2.2); return _tc;
}
function buildMapCanvas() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = D; const c = cv.getContext('2d'); const img = c.createImageData(W, D); const w = G.world;
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const base = (x * D + z) * H; let y = H - 1; while (y > 0 && (w.data[base + y] === B.AIR || IS_CROSS[w.data[base + y]])) y--;
    const b = w.data[base + y]; let col;
    if (b === B.WATER) { const g = w.ground[x * D + z]; const dep = clamp((SEA - g) / 14, 0, 1); col = [40 - dep * 20, 120 - dep * 50, 190 - dep * 40]; }
    else { const mc = BLOCKS[b].mapColor || [128, 128, 128]; const hN = w.ground[Math.max(0, x - 1) * D + Math.max(0, z - 1)]; const sh = clamp(1 + (y - hN) * 0.08, 0.7, 1.3) * (0.85 + y / H * 0.35); col = [mc[0] * sh, mc[1] * sh, mc[2] * sh]; }
    const i = (z * W + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0); G.mapCanvas = cv; G.mapCtx = c;
}
function updateMapPixel(x, z) {
  if (!G.mapCtx) return; const w = G.world; const base = (x * D + z) * H; let y = H - 1; while (y > 0 && (w.data[base + y] === B.AIR || IS_CROSS[w.data[base + y]])) y--;
  const b = w.data[base + y]; const mc = b === B.WATER ? [40, 120, 190] : (BLOCKS[b].mapColor || [128, 128, 128]); const sh = 0.85 + y / H * 0.35;
  G.mapCtx.fillStyle = `rgb(${mc[0] * sh | 0},${mc[1] * sh | 0},${mc[2] * sh | 0})`; G.mapCtx.fillRect(x, z, 1, 1);
}

// ---------------------------------------------------------------- campfire
function buildCampfire() {
  const c = G.world.camp; const grp = new THREE.Group(); grp.position.set(c.x + 0.5, c.y, c.z + 0.5);
  const logMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2b }); const charMat = new THREE.MeshLambertMaterial({ color: 0x2a2220, emissive: 0x401808 });
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.95), i % 2 ? logMat : charMat); l.rotation.y = (i * Math.PI) / 4; l.rotation.x = 0.25; l.position.y = 0.12; l.castShadow = true; grp.add(l); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), new THREE.MeshLambertMaterial({ color: 0x8a8a8c })); s.position.set(Math.cos(a) * 0.55, 0.07, Math.sin(a) * 0.55); s.rotation.y = a; grp.add(s); }
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, 0.35) })); core.position.y = 0.28; grp.add(core);
  G.scene.add(grp); G.campfire = { grp, core, pos: new THREE.Vector3(c.x + 0.5, c.y + 0.3, c.z + 0.5), t: 0 };
}
// the fire lights up the camp (part of the island's light), and its flames flicker over it
function campLamp() { const c = G.world.camp; G.world.light.setLamp(c.x, c.y, c.z, 15, 10, 5); }
function updateCampfire(dt) {
  const f = G.campfire; f.t += dt; const fl = 0.85 + Math.sin(f.t * 13) * 0.08 + Math.sin(f.t * 7.3) * 0.07 + Math.random() * 0.05;
  f.core.scale.setScalar(0.8 + fl * 0.4); const near = G.camera.position.distanceTo(f.pos); if (near < 40) G.lights.setExtra('camp', f.pos.x, f.pos.y + 0.7, f.pos.z, 0xff9a4a, 2.6 * fl - 1.2, 9); else G.lights.clearExtra('camp');
  if (near < 70) { if (Math.random() < 0.8) G.vfx.burst('ember', f.pos, 1, { speed: 0.5 }); if (Math.random() < 0.15) G.vfx.burst('smoke', tmpV.copy(f.pos).setY(f.pos.y + 0.5), 1); }
}

// ---------------------------------------------------------------- save / load
function loadSave() { return readSlot(slot); }
function save() {
  if (!G.started) return;
  if (G.net && G.net.isGuest) return saveVisitor();
  const P = G.player;
  const data = { v: 3, badges: [...G.badges], champion: G.champion, santaDay: G.santaDay, theme: G.world.theme, rangers: G.rangers.defeatedIds, regrow: G.regrow, seed: G.world.seed, edits: G.world.serializeEdits(), extras: G.world.extras || null, team: G.team, sanctuary: G.sanctuary, inv: G.inv.toJSON(), journal: { seen: [...G.journal.seen], caught: [...G.journal.caught] }, player: { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw, pitch: P.pitch }, time: G.sky.time, day: G.dayCount, playTime: G.playTime, companionOut: G.companionOut, friendDays: G.friendDays, shrineDays: G.shrineDays, potionDay: G.potionDay, lavaHero: !!G.lavaHero, norseHero: !!G.norseHero, feastDay: G.feastDay || 0, runeDays: G.runeDays || {}, eggTaken: !!G.eggTaken, swordTaken: !!G.swordTaken, olympusHero: !!G.olympusHero, egypt: { staff: !!G.staffTaken, open: !!G.tombOpen, beaten: G.tombBeaten | 0, sphinx: G.sphinxDay || 0, hero: !!G.egyptHero, queen: G.queenDay || 0, cat: G.catCharmDay ?? -1 }, dino: G.dino || freshDino(), drac: G.dracS || freshDrac(), dragonEggs: G.dragonEggs || {}, beach: { rod: !!G.captainRod, prize: G.fishPrizeDay || 0, day: G.fishDay || 0, today: G.fishToday | 0, caught: G.fishCaught | 0 }, isles: G.isles || {}, gift18: !!G.gift18, eggPlaced: G.eggPlaced || null, base: G.homes ? G.homes.toJSON() : G._homesSave || null, farm: G.farm ? G.farm.toJSON() : G._farmSave || null, animals: G.animals ? G.animals.toJSON() : G._animalSave || null, pets: G.pets ? G.pets.toJSON() : G._petSave || null, health: G.health.toJSON(), armor: G.armor.toJSON(), gift19: !!G.gift19, gift111: !!G.gift111, gift112: !!G.gift112, gift114: !!G.gift114, heroName: G.heroName || '', noah: { hunt: G.treasureHunt || null, mapDay: G.noahMapDay | 0, hideDay: G.noahHideDay | 0, wins: G.noahHideWins | 0 }, family: { tedBest: +G.tedBest || 0, tedDay: G.tedDay | 0, tedWins: G.tedWins | 0, tedMet: !!G.tedMet, harrietMet: !!G.harrietMet, bakeDay: G.bakeDay | 0, bakes: G.bakes | 0, teaDay: G.teaDay | 0 }, buddy: G.buddy || null, vehicles: G.vehicles.toJSON(), quests: G.quests.toJSON(), coins: G.coins | 0, gift16: !!G.gift16, fun: G.fun || {} };
  if (G.riding) { const v = G.riding; const gy = G.world.groundAt(v.pos.x + 2, v.pos.z); data.player.x = v.pos.x + 2; data.player.y = Math.max(gy + 1, SEA + 1); data.player.z = v.pos.z; } for (const e of G.games) { const q = e.home(G.riding ? G.riding.pos : P.pos); if (q) { Object.assign(data.player, q); break; } } /* (never up on a race track or in the middle of a battle) */
  data.savedAt = Date.now(); if (!store.set(saveKey(), JSON.stringify(data))) G.ui.toast('Could not save (storage unavailable)', 'fail');
  G.lastSave = performance.now();
}
G.save = save;
// visiting a friend's island: keep my team, bag, pets and coins, but never overwrite my own island
function saveVisitor() {
  const own = loadSave() || { v: 3, seed: null };
  const inv = JSON.parse(JSON.stringify(G.inv.toJSON())); for (const v of G.vehicles.list) if (!v.rental) inv.items[v.type] = (inv.items[v.type] || 0) + 1; /* (what stands here for everybody stays here) */
  Object.assign(own, { v: 3, badges: [...G.badges], champion: G.champion, santaDay: G.santaDay, team: G.team, sanctuary: G.sanctuary, inv, journal: { seen: [...G.journal.seen], caught: [...G.journal.caught] }, playTime: G.playTime, companionOut: G.companionOut, friendDays: G.friendDays, shrineDays: G.shrineDays, potionDay: G.potionDay, lavaHero: !!G.lavaHero, norseHero: !!G.norseHero, feastDay: G.feastDay || 0, runeDays: G.runeDays || {}, eggTaken: !!G.eggTaken, swordTaken: !!G.swordTaken, olympusHero: !!G.olympusHero, egypt: { staff: !!G.staffTaken, open: !!G.tombOpen, beaten: G.tombBeaten | 0, sphinx: G.sphinxDay || 0, hero: !!G.egyptHero, queen: G.queenDay || 0, cat: G.catCharmDay ?? -1 }, dino: G.dino || freshDino(), drac: { w: (own.drac && own.drac.w) || freshDrac().w, me: (G.dracS || freshDrac()).me }, dragonEggs: G.dragonEggs || {}, beach: { rod: !!G.captainRod, prize: G.fishPrizeDay || 0, day: G.fishDay || 0, today: G.fishToday | 0, caught: G.fishCaught | 0 }, gift18: !!G.gift18, pets: G.pets ? G.pets.toJSON() : null, health: G.health.toJSON(), armor: G.armor.toJSON(), gift19: !!G.gift19, gift111: !!G.gift111, gift112: !!G.gift112, gift114: !!G.gift114, heroName: G.heroName || '', noah: { hunt: G.treasureHunt || null, mapDay: G.noahMapDay | 0, hideDay: G.noahHideDay | 0, wins: G.noahHideWins | 0 }, family: { tedBest: +G.tedBest || 0, tedDay: G.tedDay | 0, tedWins: G.tedWins | 0, tedMet: !!G.tedMet, harrietMet: !!G.harrietMet, bakeDay: G.bakeDay | 0, bakes: G.bakes | 0, teaDay: G.teaDay | 0 }, buddy: G.buddy || null, quests: G.quests.toJSON(), coins: G.coins | 0, gift16: !!G.gift16, fun: G.fun || {} });
  if (own.seed === undefined) own.seed = null;
  own.savedAt = Date.now(); store.set(saveKey(), JSON.stringify(own)); G.lastSave = performance.now();
}
function applyPersonal(sv) {
  G.team = sv.team || []; G.sanctuary = sv.sanctuary || []; G.inv.load(sv.inv || {}); G.journal.seen = new Set(sv.journal?.seen || []); G.journal.caught = new Set(sv.journal?.caught || []);
  G.playTime = sv.playTime || 0; G.companionOut = sv.companionOut !== false; G.fun = sv.fun && typeof sv.fun === 'object' ? sv.fun : {};
  G.badges = new Set(sv.badges || []); G.champion = !!sv.champion; G.santaDay = sv.santaDay || 0;
  G.friendDays = sv.friendDays || {}; G.shrineDays = sv.shrineDays || {}; G.potionDay = sv.potionDay || 0; G.lavaHero = !!sv.lavaHero; G.norseHero = !!sv.norseHero; G.feastDay = sv.feastDay || 0; G.runeDays = sv.runeDays || {}; G.eggTaken = !!sv.eggTaken; G.swordTaken = !!sv.swordTaken; G.olympusHero = !!sv.olympusHero; G.dino = Object.assign(freshDino(), sv.dino || {}); G.dracS = loadDrac(sv.drac); G.dragonEggs = sv.dragonEggs && typeof sv.dragonEggs === 'object' ? sv.dragonEggs : {}; { const e = sv.egypt || {}; G.staffTaken = !!e.staff; G.tombOpen = !!e.open; G.tombBeaten = e.beaten | 0; G.sphinxDay = e.sphinx || 0; G.egyptHero = !!e.hero; G.queenDay = e.queen || 0; G.catCharmDay = e.cat ?? -1; } { const b = sv.beach || {}; G.captainRod = !!b.rod; G.fishPrizeDay = b.prize || 0; G.fishDay = b.day || 0; G.fishToday = b.today | 0; G.fishCaught = b.caught | 0; } G.gift18 = !!sv.gift18; for (const f of G.rangers.friends) f.beatDay = G.friendDays[f.id] ?? -1;
  G._petSave = sv.pets || null; G.health.load(sv.health); G.quests.load(sv.quests); G.coins = sv.coins | 0; G.gift16 = !!sv.gift16; G.gift19 = !!sv.gift19; G.gift111 = !!sv.gift111; G.gift112 = !!sv.gift112; G.gift114 = !!sv.gift114; G.heroName = typeof sv.heroName === 'string' ? sv.heroName.slice(0, 14) : ''; if (G.heroName && !(G.net && G.net.isGuest)) rememberPlayer(G.heroName); { const N = sv.noah || {}; G.treasureHunt = N.hunt && Number.isFinite(N.hunt.x) ? N.hunt : null; G.noahMapDay = N.mapDay | 0; G.noahHideDay = N.hideDay | 0; G.noahHideWins = N.wins | 0; } { const F = sv.family || {}; G.tedBest = Number.isFinite(+F.tedBest) ? +F.tedBest : 0; G.tedDay = F.tedDay | 0; G.tedWins = F.tedWins | 0; G.tedMet = !!F.tedMet; G.harrietMet = !!F.harrietMet; G.bakeDay = F.bakeDay | 0; G.bakes = F.bakes | 0; G.teaDay = F.teaDay | 0; } G.buddy = sv.buddy || null;
  G.armor.load(sv.armor); G.player.rebuild();
}
function applySave(sv) {
  applyPersonal(sv);
  if (sv.player) { G.player.pos.set(sv.player.x, sv.player.y + 0.05, sv.player.z); G.player.yaw = sv.player.yaw; G.player.pitch = sv.player.pitch; } else { const s = G.world.spawn; G.player.pos.set(s.x, s.y, s.z); }
  G.sky.time = sv.time ?? 0.3; G.dayCount = sv.day || 1; G.regrow = Array.isArray(sv.regrow) ? sv.regrow : []; G.eggPlaced = sv.eggPlaced || null; G.isles = sv.isles || {}; G._homesSave = sv.base || null; G.homes = null; G._farmSave = sv.farm || null; G.farm = null; G._animalSave = sv.animals || null; if (G.animals) { G.animals.clear(); G.animals = null; }
  G.vehicles.load(sv.vehicles);
}
// joining a friend: their island, my own Voxlings, bag and pets
G.enterGuestWorld = async (m) => {
  if (m.again && G.started && G.state !== 'starter') saveVisitor(); const own = loadSave();
  G.ui.closePanels(); G.ui.show('title', false); G.ui.show('hud', false); G.ui.show('starter', false);
  document.getElementById('loading').classList.remove('hidden'); G.ui.setLoading(0, m.again ? `Sailing to ${ISLE_NAME[m.theme] || 'another island'} together` : 'Travelling to your friend\'s island');
  G.state = 'loading'; G.spawner.clearWild(); removeCompanion(); if (G.riding) G.vehicles.dismount(true);
  await createWorld(m.seed, { seed: m.seed, edits: m.edits, extras: m.extras }, m.theme);
  document.getElementById('loading').classList.add('hidden');
  G.sky.time = m.time; G.dayCount = m.day; G.regrow = [];
  G._guestNear = () => { const h = G.net.remotes.get(0); let at = h && h.has && !h.ride ? [h.pos.x, h.pos.y, h.pos.z] : m.at; for (const e of G.games) { const up = e.home({ x: at[0], y: at[1], z: at[2] }, true); if (up) { at = [up.x, up.y, up.z]; break; } } const a = Math.random() * 6.28; const x = at[0] + Math.cos(a) * 2.5, z = at[2] + Math.sin(a) * 2.5; const f = G.world.floorBelow(x, at[1] + 3, z, 14); G.player.pos.set(x, f > 0 ? f : at[1] + 0.1, z); G.player.vel.set(0, 0, 0); G.player.camInit = false; };
  if (own && own.team && own.team.length) { applyPersonal(own); G.started = true; enterPlay(!m.again); }
  else {
    G.fun = {}; G.badges = new Set(); G.champion = false; G.santaDay = 0; G.friendDays = {}; G.shrineDays = {}; G.potionDay = 0; G.pendingEvo = []; G.lavaHero = false; G.norseHero = false; G.feastDay = 0; G.runeDays = {}; G.coins = 0; G.gift16 = false; G._petSave = null; G.dino = freshDino(); G.dracS = freshDrac(); G.dragonEggs = {}; G.staffTaken = false; G.tombOpen = false; G.tombBeaten = 0; G.sphinxDay = 0; G.egyptHero = false; G.queenDay = 0; G.catCharmDay = -1; G.captainRod = false; G.fishPrizeDay = 0; G.fishDay = 0; G.fishToday = 0; G.fishCaught = 0;
    G.team = []; G.sanctuary = []; G.inv = new Inventory(); G.journal.seen = new Set(); G.journal.caught = new Set(); G.playTime = 0; G.health.load(null); G.quests = new Quests(G); G.armor.load(null); G.gift19 = false; G.gift111 = false; G.gift112 = false; G.gift114 = false; G.heroName = ''; G.treasureHunt = null; G.noahMapDay = 0; G.noahHideDay = 0; G.noahHideWins = 0; G.tedBest = 0; G.tedDay = 0; G.tedWins = 0; G.tedMet = false; G.harrietMet = false; G.bakeDay = 0; G.bakes = 0; G.teaDay = 0; G.player.rebuild();
    G.inv.add('orb', 10); G.inv.add('berry', 4); G.inv.add('prism', 1); G.inv.add('pick_wood', 1); G.inv.slots[3] = 'pick_wood';
    enterStarter();
  }
};

// ---------------------------------------------------------------- states
// Transylvania has a tune for every place
// in the middle of something? A race or an errand against the clock, a jump with the parachute, a big fight, Dracula's castle, or a stroll through the village or the park: wild Voxlings leave you to it
G.games = []; G.game = () => G.games.find((q) => q.busy) || null; /* the race or the battle you are in right now */
G.busyWith = (P) => !!(G.game() || (G.army && G.army.busy(P)) || (G.drac && G.drac.inside(P)) || (G.world.safe || []).some((z) => Math.hypot(P.x - z.x, P.z - z.z) < z.r) || (G.folk && (G.folk.run || G.folk.seek)) || (G.family && G.family.dash) || (G.chute && G.chute.open) || (G.monsters && G.monsters.list.some((m) => m.alive && m.def.vampire && m.pos.distanceTo(P) < 30)));
function dracTune() { const P = G.player && G.player.pos, w = G.world; if (G.drac && G.drac.fighting && P && P.y < 56) return 'count'; if (P && w.inPark && w.inPark(P.x, P.z)) return 'park'; if (P && P.x > 96 && P.x < 150 && P.z > 84 && P.z < 126 && P.y > 32) return 'castle'; return G.sky.isNight ? 'draculanight' : 'dracula'; }
function musicMode() { return G.world.dracula ? dracTune() : G.world.xmas ? (G.sky.isNight ? 'xmasnight' : 'xmas') : G.world.lava ? (G.sky.isNight ? 'lavanight' : 'lava') : G.world.norse ? (G.sky.isNight ? 'norsenight' : 'norse') : G.world.egypt ? (G.sky.isNight ? 'egyptnight' : 'egypt') : G.world.dino ? (G.sky.isNight ? 'dinonight' : 'dino') : (G.sky.isNight ? 'night' : 'explore'); }
G.musicMode = musicMode;
function toTitle() {
  G.state = 'title'; G.ui.show('hud', false); G.ui.closePanels(); G.audio.setMode('title');
  G.ui.title(!!G.saveData, {
    cont: () => startContinue(),
    newGame: () => startNew(),
    settings: () => { G.ui.show('title', false); G.ui.pause({ title: 'Settings', buttons: [['Back', () => { G.ui.closePanels(); G.ui.show('title'); }, 'primary']] }); },
    help: () => { G.ui.show('title', false); G.ui.help(() => { G.ui.closePanels(); G.ui.show('title'); }); },
    friends: () => openMP(G, { fromTitle: true }),
    rejoin: G.net && G.net.lastVisit() ? { name: G.net.lastVisit().name, go: () => openMP(G, { code: G.net.lastVisit().code, fromTitle: true, go: true }) } : null,
    saves: () => { G.ui.show('title', false); openSlots(); },
    app: () => { G.ui.show('title', false); G.app.open(() => toTitle()); },
    isApp: G.app && G.app.installed,
  });
}
async function startNew(o = {}) {
  // until an island is picked nothing changes: Back keeps the adventure you had
  const prevSlot = slot, prevData = G.saveData; let moved = 0;
  if (G.saveData) {
    const empty = [1, 2, 3].find((n) => !readSlot(n));
    if (!empty) { G.ui.show('title', false); openSlots({ replace: true }); return; }
    setSlot(empty); G.saveData = null; moved = empty;
  }
  G.net.stop();
  G.ui.show('title', false); if (input.touch) G.fullscreen();
  const theme = await G.ui.mapSelect();
  if (!theme) { if (moved) { setSlot(prevSlot); G.saveData = prevData; } if (o.back) o.back(); else G.ui.show('title'); return; }
  if (G.pets) { G.pets.dispose(); G.pets = null; G.hera = null; }
  if (moved) setTimeout(() => G.ui.toast(`Your new adventure is in Save ${moved}. Your other adventures are safe in Saved Games!`, 'good'), 2500);
  if (G.saveData || theme !== G.world.theme || G.world.edits.size) {
    document.getElementById('loading').classList.remove('hidden'); G.ui.setLoading(0, theme === 'xmas' ? 'Wrapping up Christmas Isle' : theme === 'norse' ? 'Sailing to Runeheim' : theme === 'egypt' ? 'Sailing up the Nile' : theme === 'dino' ? 'Waking up the dinosaurs' : theme === 'lava' ? 'Warming up the Lava Kingdom' : theme === 'dracula' ? 'Waking up Count Dracula' : 'Discovering a new island');
    G.spawner.clearWild(); store.del(saveKey()); G.saveData = null;
    await createWorld((Math.random() * 2e9) | 0, null, theme);
    document.getElementById('loading').classList.add('hidden');
  }
  G.regrow = []; G.fun = {}; G.badges = new Set(); G.champion = false; G.santaDay = 0; G.friendDays = {}; G.shrineDays = {}; G.potionDay = 0; G.pendingEvo = []; G.lavaHero = false; G.norseHero = false; G.feastDay = 0; G.runeDays = {}; G.eggTaken = false; G.swordTaken = false; G.olympusHero = false; G.dino = freshDino(); G.dracS = freshDrac(); G.dragonEggs = {}; G.staffTaken = false; G.tombOpen = false; G.tombBeaten = 0; G.sphinxDay = 0; G.egyptHero = false; G.queenDay = 0; G.catCharmDay = -1; G.captainRod = false; G.fishPrizeDay = 0; G.fishDay = 0; G.fishToday = 0; G.fishCaught = 0; G.gift18 = false; G.isles = {}; G.eggPlaced = null; G._homesSave = null; G.homes = null; G._farmSave = null; G.farm = null; G._animalSave = null; if (G.animals) { G.animals.clear(); G.animals = null; } G.rangers.build(new Set()); wireNPCs();
  G.coins = 0; G.gift16 = false; G._petSave = null; if (G.pets) { G.pets.dispose(); G.pets = null; G.hera = null; } G.health.load(null); G.vehicles.clear(); G.monsters.clear(); G.combat.clear(); G.quests = new Quests(G);
  G.team = []; G.sanctuary = []; G.inv = new Inventory(); G.journal.seen = new Set(); G.journal.caught = new Set(); G.dayCount = 1; G.sky.time = 0.3; G.playTime = 0; G.armor.load(null); G.gift19 = false; G.gift111 = false; G.gift112 = false; G.gift114 = false; G.heroName = ''; G.treasureHunt = null; G.noahMapDay = 0; G.noahHideDay = 0; G.noahHideWins = 0; G.tedBest = 0; G.tedDay = 0; G.tedWins = 0; G.tedMet = false; G.harrietMet = false; G.bakeDay = 0; G.bakes = 0; G.teaDay = 0; G.player.rebuild();
  G.inv.add('orb', 10); G.inv.add('berry', 4); G.inv.add('prism', 1); G.inv.add('pick_wood', 1); G.inv.slots[3] = 'pick_wood';
  const s = G.world.spawn; G.player.pos.set(s.x, s.y, s.z); G.player.yaw = 0; G.player.pitch = -0.12;
  G.heroName = await pickPlayer();
  enterStarter();
}
// ---------------------------------------------------------------- your name: asked when a new adventure starts, changed any time in Settings → Game
const NAME_IDEAS = ['Jesse', 'Elea'];
function cleanName(v) { return String(v || '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
function askName(cur) {
  return new Promise((resolve) => {
    const el = document.getElementById('pause'); G.ui.closePanels();
    el.innerHTML = `<h2 style="text-align:center">What's your name, explorer?</h2><p class="csub">Everyone on the islands will call you by it. You can change it later in Settings → Game.</p>
      <div style="display:flex;flex-direction:column;align-items:center;gap:12px"><input id="nm-in" maxlength="14" value="${cleanName(cur)}" placeholder="Type your name" autocomplete="off" style="width:min(320px,80vw);font-size:var(--s1);font-weight:900;text-align:center;padding:10px 12px;border-radius:12px;border:2px solid #4a5a80;background:#0e1628;color:#fff">
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${NAME_IDEAS.map((n) => `<button class="btn small" data-nm="${n}">${n}</button>`).join('')}</div>
      <button class="btn primary" id="nm-ok">That's me!</button></div>`;
    const inp = el.querySelector('#nm-in'); const done = () => { const v = cleanName(inp.value); G.audio.sfx('click'); G.ui.show('pause', false); G.ui.show('dim', false); resolve(v); };
    el.querySelectorAll('[data-nm]').forEach((b) => b.onclick = () => { inp.value = b.dataset.nm; G.audio.sfx('click'); });
    el.querySelector('#nm-ok').onclick = done; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') done(); };
    G.ui.show('pause'); G.ui.show('dim'); if (!input.touch) setTimeout(() => inp.focus(), 60);
  });
}
G.cleanName = cleanName; G.askName = askName;
// who's playing: every name typed on this device is remembered, so a new adventure on another island is one tap
const PLAYERS_KEY = 'voxlings_players';
function knownPlayers() {
  const raw = store.get(PLAYERS_KEY); let list = null;
  try { list = raw ? JSON.parse(raw) : null; } catch (e) { list = null; }
  if (!Array.isArray(list)) { // first time: the names already typed into saved games, last played first
    list = [1, 2, 3].map((n) => readSlot(n)).filter((s) => s && typeof s.heroName === 'string' && cleanName(s.heroName)).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)).map((s) => s.heroName);
    if (list.length) store.set(PLAYERS_KEY, JSON.stringify(list.map(cleanName)));
  }
  const out = []; for (const v of list) { const n = cleanName(v); if (n && !out.some((o) => o.toLowerCase() === n.toLowerCase())) out.push(n); }
  return out.slice(0, 6);
}
function rememberPlayer(name) {
  const n = cleanName(name); if (!n) return;
  store.set(PLAYERS_KEY, JSON.stringify([n, ...knownPlayers().filter((o) => o.toLowerCase() !== n.toLowerCase())].slice(0, 6)));
}
function forgetPlayer(name) { store.set(PLAYERS_KEY, JSON.stringify(knownPlayers().filter((o) => o.toLowerCase() !== String(name).toLowerCase()))); }
G.rememberPlayer = rememberPlayer;
// the name to show friends when playing together (also on the title screen, before an adventure is loaded)
G.myHeroName = () => G.heroName || (G.saveData && typeof G.saveData.heroName === 'string' ? cleanName(G.saveData.heroName) : '') || knownPlayers()[0] || '';
// a new adventure: tap your name (or type a new one); the name is remembered for next time
function pickPlayer() {
  if (!knownPlayers().length) return askName('').then((v) => { rememberPlayer(v); return v; });
  return new Promise((resolve) => {
    const el = document.getElementById('pause'); G.ui.closePanels(); const sureAt = {};
    const finish = (v) => { G.audio.sfx('click'); G.ui.show('pause', false); G.ui.show('dim', false); rememberPlayer(v); resolve(v); };
    const render = () => {
      const names = knownPlayers();
      if (!names.length) { G.ui.show('pause', false); G.ui.show('dim', false); askName('').then((v) => { rememberPlayer(v); resolve(v); }); return; }
      const sure = (n) => sureAt[n] && performance.now() - sureAt[n] < 4000;
      el.innerHTML = `<h2 style="text-align:center">Who's playing?</h2><p class="csub">Tap your name. Everyone on the island will call you by it.</p>
        <div class="whos">${names.map((n, i) => `<div class="who ${i === 0 ? 'last' : ''}"><button class="whob" data-who="${i}"><span class="whoi">${n[0].toUpperCase()}</span><b>${n}</b>${i === 0 ? '<small>played last</small>' : ''}</button><button class="whox ${sure(n) ? 'sure' : ''}" data-forget="${i}" title="Forget this name" aria-label="Forget ${n}">${sure(n) ? 'Forget?' : '✕'}</button></div>`).join('')}</div>
        <div class="menu" style="margin-top:16px;flex-direction:row;justify-content:center"><button class="btn" id="who-new">✏️ Someone new</button></div>`;
      el.querySelectorAll('[data-who]').forEach((b) => b.onclick = () => finish(names[+b.dataset.who]));
      el.querySelectorAll('[data-forget]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); const n = names[+b.dataset.forget]; if (sure(n)) { sureAt[n] = 0; forgetPlayer(n); G.audio.sfx('bump'); } else { sureAt[n] = performance.now(); G.audio.sfx('click'); setTimeout(() => { if (el.querySelector('.whos')) render(); }, 4100); } render(); });
      document.getElementById('who-new').onclick = () => { G.audio.sfx('click'); askName('').then((v) => { rememberPlayer(v); resolve(v); }); };
      if (!input.touch) setTimeout(() => { const f = el.querySelector('[data-who="0"]'); if (f) f.focus(); }, 60);
    };
    render(); G.ui.show('pause'); G.ui.show('dim');
  });
}
G.pickPlayer = pickPlayer;
// change the name of the adventure you're playing (pause menu) or any saved game
async function renameHero() {
  G.state = 'menu'; G.menuKind = 'name'; if (document.pointerLockElement) document.exitPointerLock();
  const v = await askName(G.heroName || ''); G.menuKind = null;
  if (v && v !== G.heroName) { G.heroName = v; rememberPlayer(v); save(); G.ui.toast(`Hi ${v}! Everyone will call you ${v} now.`, 'good'); }
  G.state = 'play'; openPause();
}
// ---------------------------------------------------------------- saved games: three slots, backups to a file and back
function slotInfo(sv) {
  if (!sv) return null; const lead = (sv.team || [])[0]; const sp = lead && SPECIES_BY_ID[lead.species];
  const mins = Math.round((sv.playTime || 0) / 60); const when = sv.savedAt ? new Date(sv.savedAt) : null;
  return { name: typeof sv.heroName === 'string' ? cleanName(sv.heroName) : '', isle: (ISLE_NAME[sv.theme] || 'the Wild Isles').replace(/^the /, ''), day: sv.day || 1, badges: (sv.badges || []).length, caught: ((sv.journal && sv.journal.caught) || []).length, lead: sp ? sp.name : null, leadId: lead && lead.species, radiant: lead && lead.radiant, time: mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`, when: when ? when.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ' + when.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '' };
}
async function playSlot(n) {
  const sv = readSlot(n); G.ui.closePanels();
  if (!sv) { setSlot(n); G.saveData = null; startNew(); return; }
  if (n === slot && G.saveData && !G._slotDirty) { startContinue(); return; }
  setSlot(n); G.saveData = sv; G._slotDirty = false; G.net.stop();
  if (G.pets) { G.pets.dispose(); G.pets = null; G.hera = null; } G.vehicles.clear(); G.monsters.clear(); G.combat.clear(); removeCompanion();
  document.getElementById('loading').classList.remove('hidden'); G.ui.setLoading(0, 'Loading your adventure');
  G.spawner.clearWild(); await createWorld(Number.isFinite(sv.seed) ? sv.seed : (Math.random() * 2e9) | 0, sv, sv.theme || 'classic');
  G.rangers.build(new Set(sv.rangers || [])); wireNPCs();
  document.getElementById('loading').classList.add('hidden'); startContinue();
}
function downloadSlot(n) {
  const raw = store.get(saveKey(n)); if (!raw) return; const d = new Date(); const name = `legends-of-jesse-elea-save${n}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  G.ui.toast('Backup saved as a file. Keep it somewhere safe!', 'good');
}
function restoreSlot(n, done) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => {
    let sv = null; try { sv = JSON.parse(String(rd.result)); } catch (e) { sv = null; }
    if (!sv || typeof sv !== 'object' || !Array.isArray(sv.team) || !sv.inv) { G.ui.toast('That file is not a Legends of Jesse & Elea save', 'fail'); return; }
    store.set(saveKey(n), JSON.stringify(sv)); if (n === slot) { G.saveData = sv; G._slotDirty = true; } G.audio.sfx('levelup'); G.ui.toast(`Backup loaded into Save ${n}!`, 'good'); done();
  }; rd.readAsText(f); };
  inp.click();
}
function openSlots(opts = {}) {
  const el = document.getElementById('pause'); const confirmAt = {};
  const render = () => {
    let h = `<button class="pclose" id="sl-x" aria-label="Close">✕</button><h2>${opts.replace ? 'All three saves are full' : 'Saved Games 💾'}</h2><p class="csub">${opts.replace ? 'Pick an adventure to replace with a brand new one (or keep them all and go back).' : 'Three adventures, one for everyone. The game saves itself.'}</p><div class="svslots">`;
    for (const n of [1, 2, 3]) {
      const i = slotInfo(readSlot(n)); const act = n === slot;
      const sure = (k) => confirmAt[k + n] && performance.now() - confirmAt[k + n] < 4000;
      h += `<div class="svslot ${act ? 'act' : ''} ${i ? '' : 'empty'}"><div class="shead"><b>${i && i.name ? `${i.name}'s adventure` : `Save ${n}`}</b>${act ? '<span class="stag">last played</span>' : ''}</div>`;
      if (i) h += `<div class="sbody">${i.leadId ? `<img src="${G.ui.portraits.get(i.leadId, i.radiant)}">` : ''}<div><div class="sisle">${i.isle}</div><div class="sstat">Day ${i.day} · ${i.badges} badge${i.badges === 1 ? '' : 's'} · ${i.caught} caught</div><div class="sstat">Played ${i.time}${i.when ? ' · saved ' + i.when : ''}</div></div></div>
        <div class="sbtns">${opts.replace ? `<button class="btn small wide ${sure('rep') ? 'danger' : ''}" data-rep="${n}">${sure('rep') ? 'Sure? Tap again' : 'Replace'}</button>` : `<button class="btn small primary" data-play="${n}">▶ Play</button><button class="btn small" data-ren="${n}" title="Change the explorer's name">✏️ Name</button><button class="btn small ${sure('fresh') ? 'danger' : ''}" data-fresh="${n}" title="Start a brand-new adventure in this slot, from the very beginning">${sure('fresh') ? 'Tap again' : '🔄 Restart'}</button><button class="btn small ${sure('del') ? 'danger' : ''}" data-del="${n}" title="Delete this saved game">${sure('del') ? 'Tap again' : '🗑 Delete'}</button>`}<button class="btn small" data-dl="${n}" title="Download a backup file">⬇ Backup</button><button class="btn small" data-up="${n}" title="Load a backup file">⬆ Load</button></div>`;
      else h += `<div class="sbody"><div class="sempty">Empty</div></div><div class="sbtns"><button class="btn small primary wide" data-new="${n}">✨ New adventure</button><button class="btn small wide" data-up="${n}">⬆ Load backup</button></div>`;
      h += '</div>';
    }
    h += `</div><div class="menu across wideonly"><button class="btn" id="sl-back">Back</button></div>`;
    el.innerHTML = h;
    const back = () => { G.audio.sfx('click'); G.ui.closePanels(); toTitle(); };
    document.getElementById('sl-x').onclick = back; document.getElementById('sl-back').onclick = back;
    el.querySelectorAll('[data-play]').forEach((b) => b.onclick = () => { G.audio.sfx('click'); playSlot(+b.dataset.play); });
    // a brand-new adventure in slot n (Back on the island picker keeps everything as it was)
    const restart = (n) => { const prev = slot, prevData = G.saveData; setSlot(n); G.saveData = null; G.ui.closePanels(); startNew({ back: () => { setSlot(prev); G.saveData = prevData; openSlots(opts); } }); };
    el.querySelectorAll('[data-new]').forEach((b) => b.onclick = () => { G.audio.sfx('click'); restart(+b.dataset.new); });
    el.querySelectorAll('[data-ren]').forEach((b) => b.onclick = async () => {
      const n = +b.dataset.ren; const sv = readSlot(n); if (!sv) return; G.audio.sfx('click');
      const v = await askName(sv.heroName || '');
      if (v && v !== sv.heroName) { sv.heroName = v; store.set(saveKey(n), JSON.stringify(sv)); rememberPlayer(v); if (n === slot && G.saveData) G.saveData.heroName = v; G.ui.toast(`Save ${n} is now ${v}'s adventure!`, 'good'); }
      openSlots(opts);
    });
    el.querySelectorAll('[data-dl]').forEach((b) => b.onclick = () => { G.audio.sfx('click'); downloadSlot(+b.dataset.dl); });
    el.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { G.audio.sfx('click'); restoreSlot(+b.dataset.up, render); });
    const twice = (k, n, fn) => { if (confirmAt[k + n] && performance.now() - confirmAt[k + n] < 4000) { confirmAt[k + n] = 0; fn(); } else { confirmAt[k + n] = performance.now(); G.audio.sfx('click'); render(); setTimeout(() => { if (el.querySelector('.svslots')) render(); }, 4100); } };
    el.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => twice('del', +b.dataset.del, () => { const n = +b.dataset.del; store.del(saveKey(n)); if (n === slot) { G.saveData = null; if (G.pets) { G.pets.dispose(); G.pets = null; G.hera = null; } } G.audio.sfx('bump'); G.ui.toast(`Save ${n} deleted`); render(); }));
    el.querySelectorAll('[data-rep]').forEach((b) => b.onclick = () => twice('rep', +b.dataset.rep, () => restart(+b.dataset.rep)));
    el.querySelectorAll('[data-fresh]').forEach((b) => b.onclick = () => twice('fresh', +b.dataset.fresh, () => restart(+b.dataset.fresh)));
  };
  render(); G.ui.show('pause'); G.ui.show('dim');
}
function startContinue() {
  G.ui.show('title', false); if (input.touch) G.fullscreen(); applySave(G.saveData); G.started = true; enterPlay(true);
  // pick who comes along today (only once there's more than one choice)
  if (G.state === 'play' && ((G.pets && G.pets.dragon) || G.team.length > 0)) setTimeout(() => { if (G.state === 'play') openCompanions(); }, 1400);
}
// ---------------------------------------------------------------- who comes along: Hera, the dragon and/or a favourite Voxling
function openCompanions(onDone, o = {}) {
  const el = document.getElementById('pause'); const pets = G.pets; const hera = pets && pets.hera, dragon = pets && pets.dragon; if (!pets) { if (onDone) onDone(); return; }
  G.state = 'menu'; G.menuKind = 'companions'; if (document.pointerLockElement) document.exitPointerLock();
  const live = () => G.team.filter((m) => m.hp > 0);
  // sailing: everyone is ticked to come along, even pets that were waiting at home
  const cats = pets.cats, summoned = pets.catsWith; const catPick = (c) => (o.boat ? c.with || (c.tame && !c.injured) : c.with);
  const pick = o.boat ? { maisie: catPick(cats[0]), dora: catPick(cats[1]), hera: !hera.injured, dragon: !!(dragon && !dragon.injured), buddy: live().length > 0, uid: (G.companion && G.companion.mon && G.companion.mon.uid) || G.buddy || (live()[0] && live()[0].uid) }
    : { maisie: catPick(cats[0]), dora: catPick(cats[1]), hera: hera.with, dragon: !!(dragon && dragon.with), buddy: G.companionOut && live().length > 0, uid: (G.companion && G.companion.mon && G.companion.mon.uid) || G.buddy || (live()[0] && live()[0].uid) };
  const render = () => {
    const L = live(); const bm = L.find((m) => m.uid === pick.uid) || L[0];
    const card = (id, img, name, sub, on, off) => `<button class="ccard ${on ? 'on' : ''}" data-c="${id}" ${off ? 'disabled' : ''}><span class="cimg"><img src="${img}"></span><b>${name}</b><small>${sub}</small><span class="tick">${off || (on ? '✓ Coming along' : 'Stays home')}</span></button>`;
    let h = o.boat ? `<button class="pclose" id="cp-x" aria-label="Close">✕</button><h2>Who's coming on the boat? ⛵</h2><p class="csub">Everyone you pick sails with you to ${ISLE_NAME[o.boat]}. All your Voxlings, your bag, coins and badges always come too.</p><div class="ccards">`
      : `<button class="pclose" id="cp-x" aria-label="Close">✕</button><h2>Who's coming with you?</h2><p class="csub">Pick one friend or a few. The others wait at ${G.homes && G.homes.base ? 'your base' : 'camp'} until you call them.</p><div class="ccards">`;
    h += card('hera', petIcon('hera'), 'Hera', 'Your dog · digs up treasure', pick.hera, hera.injured ? 'Hurt: needs a Restore Potion' : '');
    if (dragon) h += card('dragon', petIcon('dragon', dragon.color), dragon.name, dragon.stageName, pick.dragon, dragon.injured ? 'Hurt: needs a Restore Potion' : '');
    if (!summoned) for (const c of cats) if (c.tame || pets.metCats) h += card(c.id, petIcon(c.id), c.name, c.id === 'maisie' ? 'Curious and naughty' : 'Lazy and cuddly', pick[c.id], c.injured ? 'Hurt: needs a Restore Potion' : '');
    if (bm) h += card('buddy', G.ui.portraits.get(bm.species, bm.radiant), SPECIES_BY_ID[bm.species].name, `Lv ${bm.level} · your Voxling partner`, pick.buddy);
    h += '</div>';
    if (L.length > 1) h += `<div class="csub" style="margin-top:14px">Which Voxling walks with you?</div><div class="cmons">${L.map((m) => `<button class="cmon ${bm && m.uid === bm.uid ? 'on' : ''}" data-m="${m.uid}"><img src="${G.ui.portraits.get(m.species, m.radiant)}"><span>${SPECIES_BY_ID[m.species].name}</span><small>Lv ${m.level}</small></button>`).join('')}</div>`;
    h += `<div class="menu" style="margin-top:18px"><button class="btn primary" id="cp-go">${o.boat ? 'Set sail! ⛵' : "Let's go!"}</button></div>`;
    el.innerHTML = h;
    el.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { G.audio.sfx('click'); pick[b.dataset.c] = !pick[b.dataset.c]; render(); });
    el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { G.audio.sfx('click'); pick.uid = b.dataset.m; pick.buddy = true; render(); });
    document.getElementById('cp-go').onclick = apply; document.getElementById('cp-x').onclick = o.cancel ? () => { G.audio.sfx('click'); G.ui.closePanels(); G.menuKind = null; o.cancel(); } : apply;
  };
  const apply = () => {
    G.audio.sfx('click'); G.ui.closePanels(); G.state = 'play'; G.menuKind = null;
    if (pick.hera !== hera.with && !hera.injured) { if (o.boat) { hera.with = pick.hera; if (!pick.hera) hera.mode = 'follow'; } else pets.setMode(hera, pick.hera ? 'follow' : 'home'); }
    if (dragon && pick.dragon !== dragon.with && !dragon.injured) { if (o.boat) dragon.with = pick.dragon; else pets.setMode(dragon, pick.dragon ? 'follow' : 'home'); }
    if (!summoned) for (const c of cats) if (pick[c.id] !== c.with && !c.injured) { if (o.boat) { c.with = pick[c.id]; if (c.with) c.tame = true; c.mode = 'follow'; } else pets.setMode(c, pick[c.id] ? 'follow' : 'home'); }
    const newBuddy = pick.buddy && pick.uid !== (G.companion && G.companion.mon && G.companion.mon.uid);
    G.buddy = pick.uid || null; G.companionOut = !!pick.buddy;
    if (!pick.buddy) { if (G.companion) { G.vfx.burst('sparkle', G.companion.center(new THREE.Vector3()), 16); removeCompanion(); } }
    else if (!G.companion || newBuddy) respawnCompanion();
    G.ui.petsKey = ''; save(); requestLock(); if (onDone) onDone();
  };
  render(); G.ui.show('pause'); G.ui.show('dim');
}
G.openCompanions = openCompanions; G.openPause = () => openPause(); G.openSlots = (o) => openSlots(o);
function enterStarter() {
  G.state = 'starter'; G.spawner.clearWild(); G.spawner.enabled = false;
  const c = G.world.camp; const base = new THREE.Vector3(c.x + 0.5, c.y, c.z + 0.5);
  G.starterMons = STARTERS.map((id, i) => {
    const off = [[-2.4, 1.6], [0, 2.4], [2.4, 1.6]][i];
    const p = new THREE.Vector3(base.x + off[0], 0, base.z + off[1]); p.y = G.world.floorBelow(p.x, base.y + 2, p.z, 6);
    const cr = G.spawner.spawnAt(id, p, { wild: false, level: 5 }); cr.state = 'hold'; cr.heading = cr.targetHeading = 0; cr.lookAtCam = true; return cr;
  });
  G.starterCam = { pos: new THREE.Vector3(base.x, base.y + 1.1, base.z + 4.5), look: new THREE.Vector3(base.x, base.y + 0.2, base.z + 1.9) };
  G.ui.starter(STARTERS, (id) => chooseStarter(id));
  G.onStarterHover = (id) => { const cr = G.starterMons.find((m) => m.sp.id === id); if (cr && (!cr._hopT || performance.now() - cr._hopT > 900)) { cr._hopT = performance.now(); cr.happyT = 0.8; G.audio.cry(cr.sp, 0.8); } };
}
async function chooseStarter(id) {
  G.ui.show('starter', false);
  for (const cr of G.starterMons) { if (cr.sp.id !== id) { G.vfx.burst('sparkle', cr.center(new THREE.Vector3()), 24); G.spawner.remove(cr); } }
  const chosen = G.starterMons.find((c) => c.sp.id === id); chosen.happyT = 1.5; G.audio.cry(chosen.sp, 1); G.audio.sfx('captured');
  G.vfx.burst('success', chosen.center(new THREE.Vector3()), 40, { speed: 0.6 });
  const mon = makeMon(id, 5); G.team = [mon]; G.journal.seen.add(id); G.journal.caught.add(id);
  G.spawner.remove(chosen);
  G.started = true; await wait(400);
  enterPlay(false);
  G.ui.banner(`${SPECIES_BY_ID[id].name} joined you!`, G.heroName ? `${G.heroName}'s adventure begins` : 'Your adventure begins', 3600);
  hintSequence();
  save();
}
async function hintSequence() {
  const hs = input.touch ? ['Left thumb: move (push far to sprint) · Right thumb: look around', 'Aim at a wild Voxling and tap Throw to toss a Capture Orb', 'Tap Sneak to creep up — unaware Voxlings are much easier to catch', 'Aim at a wild Voxling and tap Battle to weaken it first', 'Gyms with glowing crests are scattered around the island — win all 8 badges!']
    : ['WASD to move · Mouse to look · Space to jump · Shift to sprint', 'Find a wild Voxling, select a Capture Orb (1) and right-click to throw', 'Hold C to sneak — unaware Voxlings are much easier to catch', 'Press F while aiming at a wild Voxling to battle it and weaken it first', 'Eight Battle Gyms are hidden around the island — earn all 8 badges, then visit the Grand Arena near camp'];
  for (const h of hs) { if (G.state === 'title') return; G.ui.hint(h, 7000); await wait(9000); }
}
function enterPlay(fromSave) {
  G.state = 'play'; G.spawner.enabled = true; G.spawner.max = G.mobileMax || 24; G.ui.show('hud'); G.ui.closePanels(); G.audio.setMode(musicMode());
  G.ui.teamKey = ''; G.ui.hotKey = ''; G.ui.lastBiome = -1; G.daredT = 0;
  respawnCompanion();
  if (!G.pets) { G.pets = new Pets(G); if (G._petSave) G.pets.load(G._petSave); G._petSave = null; } else G.pets.placeAll();
  G.hera = G.pets.hera;
  if (!G.homes) { G.homes = new Homes(G); G.homes.load(G._homesSave); G._homesSave = null; } else G.homes.attach();
  if (!G.farm) { G.farm = new Farm(G); G.farm.load(G._farmSave); G._farmSave = null; }
  if (!G.animals) { G.animals = new Animals(G); G.animals.load(G._animalSave); G._animalSave = null; }
  if (G.dragons) G.dragons.clear(); G.dragons = new DragonKeeper(G);
  if (G.tomb) G.tomb.clear(); G.tomb = G.world.pyramid ? new TombKeeper(G) : null;
  if (G.dinoIsle) G.dinoIsle.clear(); G.dinoIsle = new DinoIsle(G); if (!G.dino) G.dino = freshDino();
  if (!G.dracS) G.dracS = freshDrac(); if (G.net && G.net.isGuest) G.dracS.w = freshDrac().w; if (G.drac) G.drac.dispose(); G.drac = new CastleQuest(G);
  if (G.nuke) G.nuke.clear(); G.nuke = new MegaNuke(G);
  if (G.portals) G.portals.clear(); G.portals = new Portals(G);
  if (!G.rides) G.rides = new Rides(G); G.rides.setup(); if (G.coasterKit) G.coasterKit.clear(); G.coasterKit = new CoasterKit(G); if (G.decor) G.decor.clear(); G.decor = new Decor(G); if (!G.glass) { G.glass = new GlassLight(G); G.panes = new GlassLight(G, true); } else { G.glass.reset(); G.panes.reset(); } if (!G.chute) G.chute = new Chute(G); else G.chute.clear(); if (!G.arms) G.arms = new Arms(G); else G.arms.clear();
  if (G.beachClub) G.beachClub.clear(); G.beachClub = G.world.beach ? new BeachClub(G) : null;
  if (G.skyPark) G.skyPark.clear(); G.skyPark = new SkyPark(G, Vehicle); for (const q of G.games) q.clear(); if (G.warIsle) G.warIsle.clear(); G.spots = []; G.warIsle = new WarIsle(G); G.games = [(G.race = new RaceClub(G)), (G.tanks = new TankField(G)), (G.air = new AirField(G)), (G.ships = new Fleet(G)), (G.rail = new Railway(G))].filter((q) => q.on);
  if (!G.seaLife) G.seaLife = new SeaLife(G); else G.seaLife.clear();
  if (!G.fishing) G.fishing = new Fishing(G); else G.fishing.clear();
  if (G.noah) G.noah.clear(); G.noah = new NoahGames(G);
  if (G.family) G.family.clear(); G.family = new FamilyGames(G);
  if (G.folk) G.folk.clear(); G.folk = new Folk(G);
  if (G.toys) G.toys.clear(); G.toys = new Toys(G);
  if (G.lifts) G.lifts.clear(); G.lifts = new Lifts(G);
  if (G.bridges) G.bridges.clear(); G.bridges = new Bridges(G);
  if (G._guestNear) { G._guestNear(); G._guestNear = null; }
  if (!G.gift16) setTimeout(giveUpdateGift, fromSave ? 2800 : 47000);
  else if (!G.gift18) setTimeout(giveGift18, fromSave ? 3200 : 30000);
  else if (!G.gift19) setTimeout(giveGift19, fromSave ? 3200 : 30000);
  else if (!G.gift111) setTimeout(giveGift111, fromSave ? 3200 : 30000);
  else if (!G.gift112) setTimeout(giveGift112, fromSave ? 3200 : 30000);
  else if (!G.gift114) setTimeout(giveGift114, fromSave ? 3200 : 30000);
  else if (!G.dracS.me.q.gift) setTimeout(giveGift119, fromSave ? 3200 : 40000);
  else if (!G.dracS.me.q.gift20) setTimeout(giveGift120, fromSave ? 3200 : 45000);
  else if (NEWS.some((q) => q[0] > (G.fun.news | 0))) setTimeout(news, fromSave ? 3200 : 60000);
  G.player.camInit = false;
  if (!G.net.role) { if (G.inviteNext) { G.inviteNext = false; setTimeout(() => { if (G.state !== 'play') return; openPause(); G.ui.closePanels(); G.menuKind = 'mp'; openMP(G); G.net.host(); }, 900); } else setTimeout(() => G.net.resume(), 1500); }
  if (fromSave) G.ui.banner(G.heroName ? `Welcome back, ${G.heroName}!` : 'Welcome back', `Day ${G.dayCount}`, 2400);
  requestLock();
  document.getElementById('lockhint').classList.toggle('hidden', input.locked);
}
// a present from Tata so the new things can be tried straight away
// the v1.8 present: try building a base, farming and looking after hurt friends straight away
// the v1.12 present: toys and a treehouse kit. Players from before names were a thing get asked their name first.
async function giveGift112() {
  if (G.gift112 || !G.started || G.state === 'title') return; if (G.state !== 'play') { setTimeout(giveGift112, 4000); return; }
  if (!G.heroName && !(G.net && G.net.active)) { G.state = 'menu'; G.menuKind = 'name'; if (document.pointerLockElement) document.exitPointerLock(); const n = await pickPlayer(); G.heroName = n; G.menuKind = null; if (G.state === 'menu') G.state = 'play'; G.player.camInit = false; }
  if (G.gift112 || G.state === 'title') return; G.gift112 = true; setTimeout(giveGift114, 70000);
  for (const [k, n] of [['kit_treehouse', 1], ['kit_bridge', 2], ['ball', 1], ['bubble_wand', 1], ['confetti', 4], ['cupcake', 2]]) G.inv.add(k, n); for (const k of ['ball', 'bubble_wand']) G.inv.assign(k);
  G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner(G.heroName ? `A present for ${G.heroName}!` : 'A present from Tata!', 'A Treehouse kit · a Squeaky Ball · a Bubble Wand · Confetti', 3600);
  G.ui.toast('Tata sent you a Treehouse kit, 2 Bridge Kits, a Squeaky Ball for Hera, a Bubble Wand, Confetti Poppers and 2 Cupcakes!', 'bonus', itemIcon('kit_treehouse')); save();
  const T = input.touch; const hs = ['New! Uncle Ted and Auntie Harriet are at the camp. Race through Uncle Ted\'s rings, or bake cupcakes with Auntie Harriet!', 'New! Cousin Noah on the beach plays hide and seek, and gives you a treasure map every day. X marks the spot!', T ? 'New! Pick the Squeaky Ball and tap Throw: Hera runs to fetch it!' : 'New! Select the Squeaky Ball and right-click to throw it: Hera runs to fetch it!'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; G.ui.hint(h, 8000); }
}
// the v1.14 present: try a bunker, a Mega Nuke and a dino egg straight away
async function giveGift114() {
  if (G.gift114 || !G.started || G.state === 'title') return; if (G.state !== 'play') { setTimeout(giveGift114, 4000); return; } G.gift114 = true;
  for (const [k, n] of [['kit_bunker', 1], ['mega_nuke', 1], ['dino_egg', 1], ['hot_cocoa', 2]]) G.inv.add(k, n); G.inv.assign('dino_egg');
  G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner(G.heroName ? `A present for ${G.heroName}!` : 'A present from Tata!', 'A Dino Egg · a Bunker Kit · a Mega Nuke!', 3800);
  G.ui.toast('Tata sent you a Dino Egg to hatch, a Bunker Kit, a Mega Nuke and 2 Hot Cocoas!', 'bonus', itemIcon('dino_egg')); save();
  const T = input.touch; const hs = [T ? 'New! Pick the Dino Egg and tap Use: it hatches into a baby dinosaur!' : 'New! Select the Dino Egg and right-click: it hatches into a baby dinosaur!', 'New! Every island now has a castle, a fort, a little village and two bunkers to explore. Look for C, K, V and U on your map!', 'New! A dragon egg waits on the roof of every castle, and each island\'s egg hatches into a different kind of dragon!', 'New! The Mega Nuke makes a GIANT crater. Aim far away, and hide in a bunker!', 'New! Sail to Dino Island to meet the dinosaurs, Dr. Digby and Granny Tundra!'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; G.ui.hint(h, 8000); }
  setTimeout(giveGift119, 60000);
}
// the v1.19 present: a roller coaster of your own, and something for the vampires
async function giveGift119() {
  if (!G.started || G.state === 'title' || !G.dracS || G.dracS.me.q.gift || (G.net && G.net.isGuest)) return; if (G.state !== 'play' || G.riding) { setTimeout(giveGift119, 4000); return; } G.dracS.me.q.gift = 1;
  for (const [k, n] of [['kit_coaster', 1], ['covrigi', 2], ['garlic', 4]]) G.inv.add(k, n); G.inv.assign('kit_coaster'); G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner(G.heroName ? `A present for ${G.heroName}!` : 'A present from Tata!', 'A Roller Coaster Kit · Covrigi · Garlic', 3800);
  G.ui.toast('Tata sent you a Roller Coaster Kit, 2 warm Covrigi and some Garlic. You will see what the garlic is for…', 'bonus', itemIcon('kit_coaster')); save(); const T = input.touch; const hs = [T ? 'New! Pick the Roller Coaster Kit, point at flat ground and tap Build. Then add climbs, drops and loops!' : 'New! Pick the Roller Coaster Kit and right-click flat ground. Then add climbs, drops and loops!', 'New island! Open the menu and tap Sail to go to Transylvania: Dracula\'s castle, eleven rides, a fast train and a very special dragon', 'New! A jet and a hot-air balloon wait near the camp on every island. Jump out whenever you like: you have a parachute!'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; if (G.state === 'play' && !G.riding) G.ui.hint(h, 8000); }
  setTimeout(giveGift120, 60000);
}
// the v1.20 present: a cannon and a hang glider
async function giveGift120() {
  if (!G.started || G.state === 'title' || !G.dracS || G.dracS.me.q.gift20 || (G.net && G.net.isGuest)) return; if (G.state !== 'play' || G.riding) { setTimeout(giveGift120, 4000); return; } G.dracS.me.q.gift20 = 1;
  for (const [k, n] of [['cannon', 1], ['glider', 1], ['fuel', 5]]) G.inv.add(k, n); G.inv.assign('cannon'); G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner(G.heroName ? `A present for ${G.heroName}!` : 'A present from Tata!', 'A real cannon · a hang glider', 3800); G.ui.toast('Tata sent you a big bronze cannon and a hang glider. Please aim at something that is not Tata!', 'bonus', itemIcon('cannon')); save();
  const T = input.touch, hs = [T ? 'New! Put the cannon down, climb on and look at what you want to hit. Everything can be blown up, and in the night it is all mended again!' : 'New! Right-click to put the cannon down, press E to climb on, and click: FIRE! Everything can be blown up, and in the night it is all mended again!', 'New! Near the camp on every island stands a catapult. Climb in, look where you want to go, and let go!', T ? 'New! Flying your dragon? Tap the claw to grab people, monsters, trees, even a tank, and drop them from high up!' : 'New! Flying your dragon? Press F to grab people, monsters, trees, even a tank, and drop them from high up!', 'New in Transylvania! Castle cannons, a nest of vampires, twelve old weapons in beams of light, a jump off the highest mountain, and an iron beast asleep in the woods…'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; if (G.state === 'play' && !G.riding) G.ui.hint(h, 8000); }
}
// v1.23: somewhere to race and somewhere to fight, and a motorbike to get there
const NEWS = [
  [23, [['motorbike', 1], ['fuel', 5]], 'A motorbike of your own', 'Tata sent you a motorbike and 5 Fire Fuel. Helmet on, please!', () => ['New in the Lava Kingdom! A Formula 1 track high up in the air. Eight cars, three laps, and turbo when you drive well.', 'New in Sunsand Egypt! Motocross with jumps, waves and somersaults.', 'New on Dino Island! Tank battles on Fossil Flats, four against four.', `Each one has a stand with two flags near the camp, and you find it on the map. Step up and ${input.touch ? 'tap the hand' : 'press E'}. With a friend you can do all of it together!`]],
  [24, [['prism', 2], ['fuel', 5]], 'News from the Wild Isles', 'Tata sent you 2 Prism Orbs and 5 Fire Fuel. There is an airport now!', () => ['New on the Wild Isles! Sky Harbour, a real airport in the sea, with fighter jets.', 'Dogfights four against four, or free flight: shoot at balloons, drones, cargo planes, wild dragons and everything else in the sky.', `Look for the stand with the jet on it near the camp and ${input.touch ? 'tap the hand' : 'press E'}. Win three dogfights and you get your own jet!`]],
  [25, [['b:' + B.PLANKS, 30], ['iron', 2]], 'Wood for your ship', 'Tata sent you 30 planks and 2 iron. You will need them: you have a ship now!', () => ['New in Runeheim! Your own pirate ship is waiting in Pirate Harbour.', 'Sail out, beat the pirates, jump over to their ship and take their treasure, or take the whole ship!', 'Wood and iron make your ship bigger. A big ship has rooms inside, and with sky sails she can even fly.', `Look for the stand with the ship on it near the camp and ${input.touch ? 'tap the hand' : 'press E'}.`]],
  [26, [['orb', 5], ['prism', 1]], 'A ticket for the steam train', 'Tata sent you 5 Capture Orbs and a Prism Orb. Somebody lives in the coal!', () => ['New on the Wild Isles and on Christmas Isle! A steam train goes round the whole island.', 'It is full of secrets: runes, potions, and Voxlings that only come out while the train runs. There are thirteen of them to find.', `Look for the stand with the steam engine on it near the camp and ${input.touch ? 'tap the hand' : 'press E'}. You can even drive it yourself!`]],
];
async function news() {
  const N = NEWS.find((q) => q[0] > (G.fun.news | 0)); if (!N || !G.started || G.state === 'title' || (G.net && G.net.isGuest)) return; if (G.state !== 'play' || G.riding || G.game() || G.player.hull) { setTimeout(news, 4000); return; } G.fun.news = N[0];
  for (const [k, n] of N[1]) G.inv.add(k, n); G.audio.sfx('fanfare'); G.ui.banner(G.heroName ? `A present for ${G.heroName}!` : 'A present from Tata!', N[2], 3800); G.ui.toast(N[3], 'bonus', itemIcon(N[1][0][0])); save();
  for (const h of N[4]()) { await wait(9000); if (G.state === 'title') return; if (G.state === 'play' && !G.riding && !G.game()) G.ui.hint(h, 8000); } if (NEWS.some((q) => q[0] > G.fun.news)) setTimeout(news, 90000); /* (the next present when they have had time to play) */
}
// the v1.11 present: a fishing rod and a jet ski, so the beach and fishing update can be tried straight away
async function giveGift111() {
  if (G.gift111 || !G.started || G.state === 'title') return; if (G.state !== 'play') { setTimeout(giveGift111, 4000); return; } G.gift111 = true;
  for (const [k, n] of [['fishing_rod', 1], ['jetski', 1], ['cooked_fish', 2]]) G.inv.add(k, n); for (const k of ['fishing_rod', 'jetski']) G.inv.assign(k);
  G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner('A present from Tata!', 'A Fishing Rod · a Jet Ski · Grilled Fish', 3600);
  G.ui.toast('Tata sent you a Fishing Rod and a Jet Ski! Try them on any water, or visit the Coral Bay Beach Club on Sunsand.', 'bonus', itemIcon('jetski')); save(); setTimeout(giveGift112, 60000);
  const T = input.touch; const hs = [T ? 'New! Hold the Fishing Rod, aim at water and tap Cast. When the float dips under, tap Reel quickly!' : 'New! Hold the Fishing Rod, aim at water and click to cast. When the float dips under, click again quickly!', T ? 'Pick the Jet Ski and tap Place while looking at the water. Hop on and tap Jump to leap over the waves!' : 'Pick the Jet Ski and right-click the water to put it in. Hop on with E and press Space to jump the waves!', 'Sometimes a water Voxling bites! It leaps out of the water and you can battle and catch it.'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; G.ui.hint(h, 8000); }
}
// the v1.9 present: armour to wear straight away and everything needed to craft a Sky Suit
async function giveGift19() {
  if (G.gift19 || !G.started || G.state === 'title') return; if (G.state !== 'play') { setTimeout(giveGift19, 4000); return; } G.gift19 = true;
  for (const [k, n] of [['armor_copper', 1], ['iron', 10], ['copper', 4], ['energy_cell', 6], ['sunstone', 2]]) G.inv.add(k, n);
  G.armor.put('armor_copper', true); G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner('A present from Tata!', 'Copper Armour · parts for a Sky Suit', 3600);
  G.ui.toast('Tata sent you Copper Armour (you\'re wearing it!) and everything you need to craft a Sky Suit that flies. Craft → Armour!', 'bonus', itemIcon('sky_suit')); save(); setTimeout(giveGift111, 60000);
  const T = input.touch; const hs = ['New! Open your Craft → Armour and craft the Sky Suit. It goes on straight away!', T ? 'In the Sky Suit, double-tap Jump to fly. Hold Up to rise and Down to sink!' : 'In the Sky Suit, double-tap Space (or press X) to fly. Hold Space to rise, C to sink and Shift to zoom!', 'Armour takes the sting out of monster hits. Use it in your Bag to take it off or swap.'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; G.ui.hint(h, 8000); }
}
async function giveGift18() {
  if (G.gift18 || !G.started || G.state === 'title') return; if (G.state !== 'play') { setTimeout(giveGift18, 4000); return; } G.gift18 = true;
  const gifts = [['kit_cabin', 1], ['kit_kennel', 1], ['kit_garden', 1], ['restore_potion', 3], ['wheat_seeds', 6], ['carrot', 4], ['sapling', 2], ['fuel', 12], ['berry', 4]];
  for (const [k, n] of gifts) G.inv.add(k, n); for (const k of ['kit_cabin', 'wheat_seeds']) { if (!G.inv.slots.includes(k)) { const e = G.inv.slots.findIndex((x, i) => i >= 3 && (!x || G.inv.count(x) <= 0)); if (e >= 0) G.inv.slots[e] = k; } }
  G.ui.hotKey = ''; G.audio.sfx('fanfare'); G.ui.banner('A present from Tata!', 'House kits · seeds · Restore Potions', 3600);
  G.ui.toast('Tata sent you a Cozy Cabin kit, a Dog Kennel kit, a Pet Garden kit, seeds, saplings, 3 Restore Potions and Fire Fuel!', 'bonus', itemIcon('kit_cabin')); save(); setTimeout(giveGift19, 60000);
  const T = input.touch; const hs = [T ? 'New! Pick the Cozy Cabin kit and tap Build on flat ground: it builds itself and becomes your base!' : 'New! Select the Cozy Cabin kit and right-click flat ground: it builds itself and becomes your base!', 'Plant seeds on grass or dirt and watch them grow. Press E on ripe crops to harvest them!', 'Find chickens, cows, sheep, pigs and rabbits in the meadows. You can even ride the pigs!', 'Sail to Runeheim (Pause → Sail to another island) to find a dragon egg at the top of the World Tree!'];
  for (const h of hs) { await wait(9000); if (G.state === 'title') return; G.ui.hint(h, 8000); }
}
async function giveUpdateGift() {
  if (G.gift16 || !G.started || G.state === 'title') return; G.gift16 = true;
  const veteran = G.badges.size > 0 || G.journal.caught.size > 3 || G.playTime > 600;
  const gifts = veteran ? [['sword_wood', 1], ['blaster', 1], ['energy_cell', 48], ['kart', 1], ['heli', 1], ['plane', 1], ['rocket', 8], ['b:' + B.TNT, 8], ['health_potion', 3], ['cat_potion', 2], ['rune_fire', 1], ['firework', 3]]
    : [['sword_wood', 1], ['blaster', 1], ['energy_cell', 24], ['kart', 1], ['b:' + B.TNT, 3], ['health_potion', 3], ['cat_potion', 1], ['rune_fire', 1], ['firework', 3]];
  for (const [k, n] of gifts) G.inv.add(k, n);
  (veteran ? ['sword_wood', 'blaster', 'heli', 'plane'] : ['sword_wood', 'blaster', 'kart', 'health_potion']).forEach((k, i) => { const j = G.inv.slots.indexOf(k); if (j >= 0) G.inv.slots[j] = null; G.inv.slots[5 + i] = k; });
  G.coins += veteran ? 100 : 50; G.ui.hotKey = '';
  G.audio.sfx('fanfare'); G.ui.banner('A present from Tata!', 'Weapons · vehicles · pet runes · coins', 3600);
  setTimeout(giveGift18, 60000);
  G.ui.toast(veteran ? 'Tata sent you a sword, a Laser Blaster, a Hover Kart, a Helicopter, a Sky Plane, TNT, rockets, potions, a Fire Rune and 100 coins!' : 'Tata sent you a Wooden Sword, a Laser Blaster, a Hover Kart, TNT, potions, a Fire Rune and 50 coins!', 'bonus', itemIcon(veteran ? 'heli' : 'kart'));
  save();
  const T = input.touch;
  const hs = [T ? 'New! Tap Hera\'s card (bottom left) to make her Attack night monsters' : 'New! Press H to make Hera Attack night monsters (H again to change)', 'Open your Pets to put the Fire Rune on Hera\'s magic collar', T ? 'Pick a vehicle, tap Place, then ✋ to ride it!' : 'Select a vehicle, right-click the ground to put it down, then press E to ride', 'Visit Tata at the Grand Arena near camp for advice, his shop, and Voxling training'];
  for (const h of hs) { await wait(8500); if (G.state === 'title') return; G.ui.hint(h, 7500); }
}
G.addCoins = (n, quiet) => { n = Math.round(n); if (!n) return; G.coins = (G.coins | 0) + n; G.ui.coinsKey = ''; if (!quiet) G.ui.toast(`+${n} coins`, 'bonus', itemIcon('coin')); G.audio.sfx('coin'); };
function openPause() {
  if (G.state !== 'play') return;
  G.state = 'menu'; G.menuKind = 'pause'; save();
  const together = ['Play together', () => { G.ui.closePanels(); G.menuKind = 'mp'; openMP(G); }];
  const sail = ['Sail to another island', async () => { G.ui.closePanels(); const t = await G.ui.mapSelect({ travel: true, current: G.world.theme, visited: Object.keys(G.isles || {}) }); if (t && t !== G.world.theme) { if (G.pets) openCompanions(() => travelTo(t), { boat: t, cancel: () => { G.state = 'play'; openPause(); } }); else travelTo(t); } else { G.state = 'play'; openPause(); } }];
  const view = [G.player.camMode === 'first' ? 'See yourself from behind' : 'Look through your own eyes', () => { closeMenus(); toggleView(); }];
  const q = G.game(), leave = q && q.exit ? [((e) => [e[0], () => { closeMenus(); e[1](); }])(q.exit())] : []; /* (in the middle of a race or a battle) */
  if (G.net.isGuest) G.ui.pause({ title: 'Paused', buttons: [['Resume', closeMenus, 'primary'], ...leave, together, view, ['Back to my island', () => { save(); location.replace(location.href.split('?')[0].split('#')[0]); }]] });
  const saveNow = ['Save game', () => { save(); G.audio.sfx('pickup'); G.ui.toast(`Saved! (Save ${slot}. It also saves itself every 45 seconds.)`, 'good'); }];
  const app = G.app.waiting ? ['Update the game', () => G.app.update()] : [G.app.installed ? 'Bring my games' : 'Get the app', () => { G.ui.show('hub', false); G.menuKind = 'app'; G.app.open(() => { G.state = 'play'; openPause(); }); }];
  if (!G.net.isGuest) G.ui.pause({ title: 'Paused', buttons: [['Resume', closeMenus, 'primary'], ...leave, saveNow, together, sail, view, app, ['Change name', () => { G.ui.closePanels(); renameHero(); }], ['Save & Quit to Title', () => { save(); G.net.stop(); G.saveData = loadSave(); G.ui.closePanels(); if (G.riding) G.vehicles.dismount(true); G.monsters.clear(); G.combat.clear(); removeCompanion(); G.started = false; toTitle(); }]] });
}
// ---- the installable app: your saved games as one piece of text, to copy from the browser into the app (or onto another device)
G.app = new App(G, {
  games: () => [1, 2, 3].some((n) => readSlot(n)),
  pack: () => packGames(store, { 1: saveKey(1), 2: saveKey(2), 3: saveKey(3) }, { slot, players: knownPlayers(), settings: G.settings }),
  unpack: async (text) => {
    const o = await unpackGames(text); if (!o) return null; const got = [], full = []; let last = null; const fresh = ![1, 2, 3].some((n) => readSlot(n));
    for (const [n, raw] of Object.entries(o.saves)) {
      let sv = null; try { sv = JSON.parse(raw); } catch (e) { continue; } if (!sv || !sv.v) continue; const who = sv.heroName ? `${cleanName(sv.heroName)}'s adventure` : 'an adventure';
      // the same adventure is brought up to date; a different one only ever goes into an empty save
      const same = [1, 2, 3].find((k) => { const c = readSlot(k); return c && c.seed === sv.seed && (c.heroName || '') === (sv.heroName || ''); });
      if (same) { if ((readSlot(same).savedAt || 0) >= (sv.savedAt || 0)) { got.push(`${who} was already here`); last = last || same; continue; } }
      const to = same || (!readSlot(+n) ? +n : [1, 2, 3].find((k) => !readSlot(k))); if (!to) { full.push(who); continue; }
      if (store.set(saveKey(to), raw)) { got.push(who); if (+n === o.slot || !last) last = to; if (sv.heroName) rememberPlayer(sv.heroName); }
    }
    if (last && !G.started) { setSlot(last); G.saveData = loadSave(); }
    if (fresh && got.length && o.settings) { for (const k of ['music', 'sfx', 'sens', 'invertY', 'lefty', 'btnSize', 'color', 'peaceful', 'monsters', 'spooky', 'readOut']) if (k in o.settings) G.setSetting(k, o.settings[k]); }
    return (got.length ? `Here now: ${got.join(', ')}. Tap <b>Back</b> to play!` : '') + (full.length ? ` No room for ${full.join(', ')}: delete a saved game first, then paste again.` : '') || 'There were no saved games in there.';
  },
});
// the island's owner is sailing on: wait on board with them
G.guestSail = async (name, portal) => {
  if (G.state === 'starter' || !G.started) return; if (G.pvp) G.pvp.left(-1); if (G.state === 'battle') { try { await G.battle.end('fled'); } catch (e) { /* the fight is over either way */ } } saveVisitor(); if (G.riding) G.vehicles.dismount(true); G.ui.closePanels(); exitLock(); G.state = 'loading'; G.monsters.clear(); G.combat.clear(); document.getElementById('loading').classList.remove('hidden'); G.ui.setLoading(0.02, portal ? `Flying through the portal to ${name} together` : `Sailing to ${name} together`);
};
G.continueGame = () => startContinue();
function toggleView() { const P = G.player; P.camMode = P.camMode === 'first' ? 'third' : 'first'; P.camInit = false; }
function closeMenus() { G.ui.closePanels(); G.menus.close(); G.state = 'play'; G.audio.sfx('close'); requestLock(); }
// ---------------------------------------------------------------- sailing between islands: your Voxlings, bag, pets, badges and coins come
// with you, and every island remembers what you built, planted and beat there
const ISLE_NAME = { classic: 'the Wild Isles', xmas: 'Christmas Isle', lava: 'the Lava Kingdom', norse: 'Runeheim', egypt: 'Sunsand Egypt', dino: 'Dino Island', dracula: 'Transylvania' };
function islandState() {
  const P = G.player; let px = P.pos.x, py = P.pos.y, pz = P.pos.z;
  if (G.riding) { const v = G.riding; px = v.pos.x + 2; pz = v.pos.z; py = Math.max(G.world.groundAt(px, pz) + 1, SEA + 1); }
  return { seed: G.world.seed, edits: G.world.serializeEdits(), extras: G.world.extras || null, rangers: G.rangers.defeatedIds, regrow: G.regrow, time: G.sky.time, vehicles: G.vehicles.toJSON(), base: G.homes ? G.homes.toJSON() : null, farm: G.farm ? G.farm.toJSON() : null, animals: G.animals ? G.animals.toJSON() : null, eggPlaced: G.eggPlaced || null, shrineDays: G.shrineDays, potionDay: G.potionDay, player: { x: px, y: py, z: pz, yaw: P.yaw, pitch: P.pitch } };
}
async function travelTo(theme, opts = {}) {
  const from = G.world.theme; if (theme === from) return;
  if (G.net && G.net.isGuest) { G.ui.toast(`Only ${G.net.hostName} can sail this boat. Ask for a trip!`, 'fail'); G.state = 'play'; return; }
  const portal = opts.portal ? opts.portal : 0; // flying through a dragon portal (the number says which way you went through)
  G.state = 'loading'; // (nothing walks about on an island that is only half built)
  const crewed = G.net && G.net.isHost; if (crewed) G.net.setSail(ISLE_NAME[theme], portal); G.isles = G.isles || {}; G.isles[from] = islandState(); const dest = G.isles[theme] || null;
  if (G.riding) G.vehicles.dismount(true);
  const pets = G.pets ? G.pets.toJSON() : G._petSave; G.ui.closePanels();
  document.getElementById('loading').classList.remove('hidden'); G.ui.setLoading(0, portal ? `Flying through the portal to ${ISLE_NAME[theme]}…` : `Sailing to ${ISLE_NAME[theme]}…`);
  G.spawner.clearWild(); G.monsters.clear(); G.combat.clear(); removeCompanion(); if (!portal) exitLock();
  const seed = dest ? dest.seed : (Math.random() * 2e9) | 0;
  await createWorld(seed, dest ? { seed, edits: dest.edits, extras: dest.extras, rangers: dest.rangers } : null, theme);
  document.getElementById('loading').classList.add('hidden');
  G._petSave = pets; G.regrow = (dest && dest.regrow) || []; G.vehicles.load(dest ? dest.vehicles : []); G._homesSave = (dest && dest.base) || null; G._farmSave = (dest && dest.farm) || null; G._animalSave = (dest && dest.animals) || null;
  G.eggPlaced = (dest && dest.eggPlaced) || null; G.shrineDays = Object.assign({}, G.shrineDays, (dest && dest.shrineDays) || {}); if (dest && dest.time != null) G.sky.time = dest.time;
  const s = dest && dest.player ? dest.player : G.world.spawn; G.player.pos.set(s.x, s.y + 0.1, s.z); G.player.vel.set(0, 0, 0); if (dest && dest.player) { G.player.yaw = dest.player.yaw; G.player.pitch = dest.player.pitch; }
  const arr = portal ? portalArrival(G.world, from, portal) : null; if (arr) G.player.pos.copy(arr.pos);
  delete G.isles[theme];
  enterPlay(false); G.audio.sfx('fanfare');
  if (crewed) setTimeout(() => G.net.landed(), 60);
  if (arr) {
    // swoop out of the ring that leads back home, still flying
    const d = G.pets && G.pets.dragon;
    if (d && d.canRide && d.with) { d.pos.copy(arr.pos); d.h = d.yaw = arr.yaw; d.air = true; d.onGround = false; d.vy = 0; d.vel.set(arr.dir.x * 14, 0, arr.dir.z * 14); d.root.visible = true; d.root.position.copy(d.pos); G.vehicles.mount(d); }
    else { const gy = Math.max(G.world.groundAt(arr.pos.x, arr.pos.z) + 1, SEA + 1); G.player.pos.set(arr.pos.x, gy, arr.pos.z); }
    if (G.portals) G.portals.cool = 3;
    G.ui.banner(`Whoosh! ${ISLE_NAME[theme][0].toUpperCase() + ISLE_NAME[theme].slice(1)}!`, `Fly back through the ${ISLE_NAME[from].replace(/^the /, '')} portal to go home`, 3800);
  } else if (theme === 'dracula') { G.ui.banner('Bine ai venit în Transilvania!', 'Welcome to Transylvania', 4200); if (!dest) setTimeout(() => { if (G.world.dracula && G.state === 'play') G.ui.hint('Everybody with a golden ! has something for you. Start with Ranger Andrei: he knows the way!', 9000); }, 5200); }
  else G.ui.banner(`Welcome to ${ISLE_NAME[theme]}!`, dest ? 'Just as you left it' : 'A brand-new island to explore', 3600);
  // who sailed along
  const crew = [...(G.pets ? G.pets.list.filter((p) => p.with && p.ownMode).map((p) => p.name) : []), ...(G.companion && G.companion.sp ? [G.companion.sp.name] : [])];
  if (crew.length) setTimeout(() => G.ui.toast(`${crew.length > 1 ? crew.slice(0, -1).join(', ') + ' and ' + crew[crew.length - 1] : crew[0]} sailed with you!`, 'good'), 1800);
  save();
}
G.closeMenus = closeMenus; G.openMenu = openMenu; G.makeMon = makeMon; G.talkRanger = (r) => talkRanger(r);
G.portalTravel = (theme, side) => { if (G.state !== 'play') { if (G.portals) G.portals.busy = false; return; } travelTo(theme, { portal: side < 0 ? -1 : 1 }); };
document.querySelectorAll('#top [data-hub]').forEach((b) => { b.onpointerdown = (e) => { e.stopPropagation(); if (e.pointerType !== 'mouse') e.preventDefault(); }; b.onclick = (e) => { e.stopPropagation(); G.audio.init(); G.audio.sfx('click'); G.openHub(b.dataset.hub); }; b.onmousedown = (e) => e.stopPropagation(); });
// the Voxling hub: the hub buttons (top of the screen, the pause menu) open the bag on the right tab, the journal or the map
G.openHub = (what) => {
  if (G.state === 'menu') { G.ui.closePanels(); G.menus.close(); G.state = 'play'; G.menuKind = null; } if (G.state !== 'play') return;
  if (what === 'menu') { openPause(); return; } if (what === 'chat') { openMenu('chat'); return; } openMenu('hub', what);
};
// Tab opens the window where you left it; the other keys go straight to a page (and close it again)
const HUB_KEYS = [['Tab', null], ['KeyI', 'items'], ['KeyK', 'craft'], ['KeyJ', 'journal'], ['KeyM', 'map'], ['KeyP', 'pets'], ['KeyL', 'team']];
function openMenu(kind, tab) {
  if (G.state !== 'play') return; G.suppressPause = true; exitLock(); G.state = 'menu'; G.menuKind = kind; G.audio.sfx('open'); G.combat.stopFlame();
  if (kind === 'hub') G.menus.open(tab); else if (kind === 'tata') G.tata.open(); else if (kind === 'chat') openChat(G);
}

// ---------------------------------------------------------------- companion
function removeCompanion() { if (G.companion) { G.spawner.remove(G.companion); G.companion = null; } }
G.removeCompanion = removeCompanion; G.respawnCompanion = () => respawnCompanion(); G.snapshot = (cam, w, h) => G.post.photo(cam, w, h);
function respawnCompanion() {
  removeCompanion(); const lead = (G.buddy && G.team.find((m) => m.uid === G.buddy && m.hp > 0)) || G.team.find((m) => m.hp > 0) || null; if (!lead || !G.companionOut) return;
  const P = G.player.pos; const a = G.player.yaw + Math.PI * 0.75; const p = new THREE.Vector3(P.x + Math.sin(a) * 2, P.y, P.z + Math.cos(a) * 2);
  const f = G.world.floorBelow(p.x, P.y + 2, p.z, 6); p.y = f > 0 ? f : P.y;
  const sp = SPECIES_BY_ID[lead.species]; if (sp.habitat === 'air') p.y += sp.hover; if (sp.habitat === 'water') p.y = Math.max(p.y, SEA + 0.6);
  const c = G.spawner.spawnAt(lead.species, p, { wild: false, level: lead.level, radiant: lead.radiant, mon: lead, hp: lead.hp });
  c.state = 'follow'; G.companion = c; G.vfx.burst('sparkle', c.center(new THREE.Vector3()), 16);
}
G.respawnCompanion = respawnCompanion; G.removeCompanion = removeCompanion;

// ---------------------------------------------------------------- progression
G.gainXP = (m, amt) => {
  m.xp += amt; const sp = SPECIES_BY_ID[m.species]; let leveled = false;
  while (m.xp >= xpToNext(m.level) && m.level < 60) {
    m.xp -= xpToNext(m.level); const before = monStats(m).hp; m.level++; const after = monStats(m).hp; m.hp = Math.min(after, m.hp + (after - before)); leveled = true;
    const old = m.moves.slice(); m.moves = movesAt(sp, m.level); const learned = m.moves.filter((x) => !old.includes(x));
    G.ui.toast(`${sp.name} grew to Lv ${m.level}!`, 'bonus', G.ui.portraits.get(m.species, m.radiant));
    for (const l of learned) G.ui.toast(`${sp.name} learned a new move!`, 'good');
  }
  if (leveled) G.audio.sfx('levelup');
  const nsp = SPECIES_BY_ID[m.species];
  if (nsp.evo && m.level >= nsp.evo.level && !G.pendingEvo.includes(m)) { G.pendingEvo.push(m); if (G.state !== 'battle') G.runEvolutions(); }
};
G.runEvolutions = async () => {
  if (G._evoBusy) return; G._evoBusy = true;
  try { while (G.pendingEvo.length) { const m = G.pendingEvo.shift(); if (G.team.includes(m) || G.sanctuary.includes(m)) await evolveMon(m); await wait(400); } } finally { G._evoBusy = false; }
};
// The big moment: the Voxling glows, grows and turns into its evolved form
async function evolveMon(m) {
  const from = SPECIES_BY_ID[m.species], to = evoOf(from); if (!to) return false;
  const c = G.companion && G.companion.mon === m && G.companion.alive ? G.companion : null;
  G.audio.sfx('evolve'); G.ui.banner(`What? ${from.name} is evolving!`, 'Keep watching…', 2700);
  if (c) { c.busy = true; const u = c.mat.userData.u; u.uFlashColor.value.setRGB(1, 1, 1); const s0 = c.size;
    for (let i = 0; i < 16; i++) { u.uFlash.value = 0.6 + (i / 16) * 1.6; c.root.scale.setScalar(s0 * (1 + Math.sin(i * 1.3) * 0.12 * (i / 16))); G.vfx.burst('sparkle', c.center(new THREE.Vector3()), 6); await wait(160); }
    G.vfx.burst('success', c.center(new THREE.Vector3()), 40, { speed: 0.7 }); }
  else await wait(2600);
  const before = monStats(m).hp; m.species = to.id; const after = monStats(m).hp; if (m.hp > 0) m.hp = Math.min(after, m.hp + Math.max(0, after - before));
  const old = m.moves.slice(); m.moves = movesAt(to, m.level); const learned = m.moves.filter((x) => !old.includes(x));
  const first = !G.journal.caught.has(to.id); G.journal.seen.add(to.id); G.journal.caught.add(to.id);
  G.post.flash(0.55); G.audio.sfx('fanfare');
  G.ui.banner(`${from.name} evolved into ${to.name}!`, `Lv ${m.level} · ${to.types.map((t) => TYPES[t].name).join(' / ')}`, 3600);
  G.ui.toast(`${to.name} is bigger and stronger!`, 'bonus', G.ui.portraits.get(to.id, m.radiant));
  if (learned.length) G.ui.toast(`${to.name} learned a new move!`, 'good');
  if (c) { G.respawnCompanion(); if (G.companion) { G.companion.happyT = 2; G.vfx.burst('success', G.companion.center(new THREE.Vector3()), 50, { speed: 0.9 }); } }
  G.ui.teamKey = '';
  if (first) setTimeout(() => G.ui.capCard(to, m), 1400);
  save(); return true;
}
G.evolveMon = evolveMon;
// Items used on one particular Voxling (from the bag)
G.useOn = (k, m) => {
  const st = monStats(m); const sp = SPECIES_BY_ID[m.species];
  if (k === 'star_snack') { if (m.level >= 60) { G.ui.toast(`${sp.name} is already at the top level!`, 'fail'); return false; } if (!G.inv.take(k)) return false; m.xp = 0; G.ui.toast(`${sp.name} gobbled up the Star Snack!`, 'good', itemIcon(k)); G.gainXP(m, xpToNext(m.level)); if (m.hp > 0) m.hp = Math.min(monStats(m).hp, m.hp + Math.ceil(monStats(m).hp * 0.2)); save(); return true; }
  if (k === 'evo_crystal') { if (!sp.evo) { G.ui.toast(`${sp.name} can't evolve`, 'fail'); return false; } if (!G.inv.take(k)) return false; G.pendingEvo.push(m); G.runEvolutions(); return true; }
  if (k === 'golden_revive' || k === 'revive') { if (m.hp > 0) return false; if (!G.inv.take(k)) return false; m.hp = Math.ceil(st.hp * (k === 'revive' ? 0.5 : 1)); G.audio.sfx('heal'); if (!G.companion && G.companionOut) respawnCompanion(); return true; }
  return false;
};
G.onCaptured = (mon, c) => {
  const sp = SPECIES_BY_ID[mon.species]; const first = !G.journal.caught.has(mon.species);
  G.journal.caught.add(mon.species); G.journal.seen.add(mon.species);
  let where;
  if (G.team.length < 6) { G.team.push(mon); where = 'joined your team'; } else { G.sanctuary.push(mon); where = 'was sent to the Sanctuary'; }
  G.ui.banner(mon.radiant ? 'Radiant capture!' : 'Captured!', `${sp.name} · Lv ${mon.level}`, 3000);
  G.ui.toast(`${sp.name} ${where}`, 'good', G.ui.portraits.get(mon.species, mon.radiant));
  if (first) setTimeout(() => G.ui.capCard(sp, mon), 900);
  const xp = Math.round((14 + c.level * 4) * (sp.rarity || 1) * 0.8);
  for (const m of G.team) if (m !== mon && m.hp > 0) G.gainXP(m, m === G.team[0] ? xp : Math.round(xp * 0.5));
  if (!G.companion && G.companionOut) respawnCompanion();
  G.quests.add('catch', 1);
  save();
};

// ---------------------------------------------------------------- interaction
const mining = { x: 0, y: 0, z: 0, t: 0, need: 1, active: false, hitT: 0 };
let outline, crack, crackMat;
function initInteractionMeshes() {
  outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 }));
  outline.visible = false; G.scene.add(outline);
  crackMat = new THREE.ShaderMaterial({ uniforms: { uAtlas: G.mats.depth ? { value: null } : { value: null }, uLayer: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2DArray uAtlas; uniform float uLayer; varying vec2 vUv; void main(){ vec4 t = texture(uAtlas, vec3(vUv, uLayer)); if (t.a < 0.1) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, 0.75); }' });
  crackMat.uniforms.uAtlas = shared.uAtlas;
  crack = new THREE.Mesh(new THREE.BoxGeometry(1.01, 1.01, 1.01), crackMat); crack.visible = false; G.scene.add(crack);
}
function blockTarget() {
  const cam = G.camera, P = G.player; const dir = cam.getWorldDirection(tmpV2);
  const reach = P.camMode === 'first' ? 6 : 6.5;
  const camToHead = P.camMode === 'first' ? 0 : cam.position.distanceTo(tmpV.set(P.pos.x, P.pos.y + 1.5, P.pos.z));
  const h = G.world.raycast(cam.position.x, cam.position.y, cam.position.z, dir.x, dir.y, dir.z, reach + camToHead);
  if (!h) return null;
  if (P.camMode !== 'first') { const bx = h.x + 0.5, by = h.y + 0.5, bz = h.z + 0.5; const d = Math.hypot(bx - P.pos.x, by - P.pos.y - 1.4, bz - P.pos.z); if (d > reach + 0.8 || h.t < camToHead * 0.6) return null; }
  return h;
}
function creatureTarget() {
  const cam = G.camera; const dir = cam.getWorldDirection(tmpV2); let best = null, bestScore = 1e9;
  for (const c of G.spawner.list) {
    if (!c.wild || !c.root.visible || c.busy) continue; const cc = c.center(new THREE.Vector3()); const to = cc.sub(cam.position); const d = to.length(); if (d > 30) continue;
    const ang = Math.acos(clamp(to.dot(dir) / d, -1, 1)); const thr = Math.atan2(c.radius + 0.35 + c.height * 0.3, d) + (input.touch ? 0.1 : 0.03);
    if (ang < thr && d < bestScore) { best = c; bestScore = d; }
  }
  return best;
}
function aimVelocity(from, aim, speed = 20) {
  const dx = aim.x - from.x, dy = aim.y - from.y, dz = aim.z - from.z; const flat = Math.hypot(dx, dz);
  let t = clamp(flat / speed, 0.18, 1.35); const g = 21;
  return new THREE.Vector3(dx / t, dy / t + 0.5 * g * t, dz / t);
}
function handFrom() { const P = G.player; if (P.camMode === 'first') { const d = G.camera.getWorldDirection(new THREE.Vector3()); return G.camera.position.clone().addScaledVector(d, 0.5).add(new THREE.Vector3(0, -0.2, 0)); } const r = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); return new THREE.Vector3(P.pos.x, P.pos.y + 1.55, P.pos.z).addScaledVector(r, 0.35); }
function throwItem(kind, ctarget, btarget) {
  if (!G.inv.take(kind)) { G.ui.toast(`No ${ITEMS[kind].name}s left`, 'fail'); G.audio.sfx('miss'); return; }
  const from = handFrom(); let aim;
  if (ctarget) aim = ctarget.center(new THREE.Vector3());
  else if (btarget) aim = new THREE.Vector3(btarget.x + 0.5 + btarget.nx * 0.5, btarget.y + 0.5 + btarget.ny * 0.5, btarget.z + 0.5 + btarget.nz * 0.5);
  else aim = G.camera.position.clone().addScaledVector(G.camera.getWorldDirection(new THREE.Vector3()), 26);
  G.capture.throwOrb(kind, from, null, { vel: aimVelocity(from, aim) });
  G.player.throwT = 0.45;
}
function useBerry(ctarget, btarget) {
  if (ctarget) return throwItem('berry', ctarget, btarget);
  const hurt = G.team.filter((m) => m.hp > 0 && m.hp < monStats(m).hp).sort((a, b) => a.hp / monStats(a).hp - b.hp / monStats(b).hp)[0];
  if (hurt) {
    if (!G.inv.take('berry')) return; const st = monStats(hurt); hurt.hp = Math.min(st.hp, hurt.hp + Math.ceil(st.hp * 0.5));
    G.ui.toast(`${SPECIES_BY_ID[hurt.species].name} ate a Glowberry (+50% HP)`, 'good'); G.audio.sfx('heal');
    if (G.companion && G.companion.mon === hurt) { G.companion.hp = hurt.hp; G.vfx.burst('heal', G.companion.center(new THREE.Vector3()), 20); G.companion.happyT = 1.5; }
    return;
  }
  throwItem('berry', null, btarget);
}
function useItem(k) {
  if (G.inv.count(k) <= 0) { G.ui.toast(`No ${ITEMS[k].name} left`, 'fail'); return; }
  if (isArmor(k)) { G.armor.toggle(k); save(); return; }
  if (k === 'tonic') { const m = G.team.filter((x) => x.hp > 0 && x.hp < monStats(x).hp).sort((a, b) => a.hp / monStats(a).hp - b.hp / monStats(b).hp)[0]; if (!m) { G.ui.toast('Your team is already healthy'); return; } G.inv.take(k); m.hp = monStats(m).hp; G.audio.sfx('heal'); G.ui.toast(`${SPECIES_BY_ID[m.species].name} is fully healed!`, 'good'); if (G.companion && G.companion.mon === m) { G.companion.hp = m.hp; G.vfx.burst('heal', G.companion.center(new THREE.Vector3()), 24); } }
  else if (k === 'revive') { const m = G.team.find((x) => x.hp <= 0); if (!m) { G.ui.toast('No one on your team needs reviving'); return; } G.inv.take(k); m.hp = Math.ceil(monStats(m).hp * 0.5); G.audio.sfx('heal'); G.ui.toast(`${SPECIES_BY_ID[m.species].name} is back on its feet!`, 'good'); if (!G.companion && G.companionOut) respawnCompanion(); }
  else if (k === 'team_tonic') { if (!G.team.some((x) => x.hp > 0 && x.hp < monStats(x).hp)) { G.ui.toast('Your team is already healthy'); return; } G.inv.take(k); for (const m of G.team) if (m.hp > 0) m.hp = monStats(m).hp; if (G.companion && G.companion.mon) { G.companion.hp = G.companion.mon.hp; G.vfx.burst('heal', G.companion.center(new THREE.Vector3()), 30); } G.audio.sfx('heal'); G.ui.toast('Your whole team is fully healed!', 'good'); }
  else if (k === 'golden_revive') { const m = G.team.find((x) => x.hp <= 0); if (!m) { G.ui.toast('No one on your team needs reviving'); return; } G.useOn(k, m); G.ui.toast(`${SPECIES_BY_ID[m.species].name} is back with full HP!`, 'good'); }
  else if (k === 'star_snack') { const m = G.team[0]; if (m) G.useOn(k, m); }
  else if (k === 'evo_crystal') { const m = G.team.find((x) => evoOf(SPECIES_BY_ID[x.species])); if (!m) { G.ui.toast('None of your Voxlings can evolve right now', 'fail'); return; } G.useOn(k, m); }
  else if (k === 'health_potion' || k === 'big_health_potion') {
    const big = k === 'big_health_potion'; const petsHurt = G.pets && G.pets.list.some((p) => p.with && p.hp < p.maxHp);
    if (G.health.full && !petsHurt) { G.ui.toast('You and your pets are already full of health!'); return; }
    G.inv.take(k); G.health.heal(big ? 20 : 8); if (G.pets) for (const p of G.pets.list) if (p.with) p.heal(big ? 1 : 0.5);
    G.audio.sfx('drink'); G.audio.sfx('heal'); G.vfx.burst('heal', tmpV.set(G.player.pos.x, G.player.pos.y + 1, G.player.pos.z), 30); G.ui.toast(big ? 'All your hearts are back!' : '+4 hearts!', 'good', itemIcon(k));
  }
  else if (k === 'restore_potion') {
    const p = G.pets && G.pets.list.find((x) => x.injured); const m = G.team.find((x) => x.hp <= 0);
    if (p) restorePet(p); else if (m) { G.inv.take(k); m.hp = monStats(m).hp; G.audio.sfx('drink'); G.audio.sfx('heal'); G.ui.toast(`${SPECIES_BY_ID[m.species].name} is all better!`, 'good', itemIcon(k)); if (!G.companion && G.companionOut) respawnCompanion(); save(); }
    else G.ui.toast('Nobody is hurt right now. Keep it for later!');
  }
  else if (k === 'sun_disc') {
    if (!G.sky.isNight) { G.ui.toast('The sun is already up! Use the Sun Disc at night to call the morning.', '', itemIcon(k)); return; }
    G.sky.time = 0.265; G.audio.sfx('fanfare'); G.post && G.post.flash && G.post.flash(0.35); if (G.lights) G.lights.flash(G.player.pos.x, G.player.pos.y + 6, G.player.pos.z, 0xffe08a, 9, 40, 0.8);
    for (let i = 0; i < 6; i++) setTimeout(() => G.vfx.burst('success', tmpV.set(G.player.pos.x + rand(-3, 3), G.player.pos.y + 2 + rand(0, 2), G.player.pos.z + rand(-3, 3)), 24, { speed: 0.8 }), i * 160);
    G.ui.banner('Ra brings the morning!', 'The sun rises over the island', 2800); save();
  }
  else if (k === 'fish' || k === 'salmon' || k === 'cooked_fish') {
    if (G.health.full && !(k === 'cooked_fish' && G.pets && G.pets.list.some((p) => p.with && p.hp < p.maxHp))) { G.ui.toast('You are already full of health! Save it for later.'); return; }
    G.inv.take(k); const n = k === 'cooked_fish' ? 6 : 2; G.health.heal(n); G.audio.sfx('drink'); if (k === 'cooked_fish' && G.pets) for (const p of G.pets.list) if (p.with) p.heal(0.3);
    G.ui.toast(k === 'cooked_fish' ? 'Delicious grilled fish! +3 hearts, and your pets had a nibble too.' : 'Crunchy raw fish… +1 heart. It tastes better grilled!', 'good', itemIcon(k));
  }
  else if (k === 'pufferfish') { G.ui.toast('The Puffer Fish puffs up and blows you a raspberry. Better not eat it! Tata collects them.', '', itemIcon(k)); G.audio.sfx('toot'); }
  else if (k === 'golden_whistle') { if (G.rail && G.rail.on) G.rail.call(); else { G.audio.sfx('trainwhistle', 0.5); G.ui.toast('You hear a train, very far away. It only comes on the Wild Isles and on Christmas Isle.', '', itemIcon(k)); } }
  else if (k === 'message_bottle') { G.fishing && G.fishing.readBottle(); save(); }
  else if (k === 'dino_egg') { G.dinoIsle && G.dinoIsle.useEgg(); }
  else if (k === 'mega_nuke') { if (G.net && G.net.isGuest) { G.ui.toast('Only the island\'s owner can launch a Mega Nuke here', 'fail'); return; } G.nuke && G.nuke.launch(); }
  else if (k === 'hot_cocoa') { G.dinoIsle && G.dinoIsle.useCocoa(); save(); }
  else if (k === 'treasure_map') { G.noah && G.noah.useMap(); }
  else if (k === 'seashell') { G.ui.toast('You hold the shell to your ear and hear the sea… whoooosh!', '', itemIcon(k)); G.audio.sfx('whoosh'); }
  else if (TOYS.has(k)) { G.toys && G.toys.use(k); }
  else if (k === 'cupcake' || k === 'smoothie' || k === 'pizza' || k === 'ice_pop' || k === 'sushi') {
    const pets = G.pets ? G.pets.list.filter((p) => p.with && !p.injured) : []; const share = k === 'cupcake' || k === 'pizza' || k === 'sushi';
    if (G.health.full && !(share && pets.some((p) => p.hp < p.maxHp)) && k !== 'smoothie') { G.ui.toast('You are already full of health! Save it for later.'); return; }
    G.inv.take(k); const n = { cupcake: 6, smoothie: 8, pizza: 10, ice_pop: 4, sushi: 8 }[k]; G.health.heal(n); G.audio.sfx('drink');
    if (share) for (const p of pets) { p.heal(k === 'pizza' ? 0.5 : 0.3); p.happyT = 2.5; }
    if (k === 'smoothie') { G.player.zoomT = 60; G.vfx.burst('wind', tmpV.set(G.player.pos.x, G.player.pos.y + 1, G.player.pos.z), 20); }
    if (k === 'ice_pop') G.vfx.burst('ice', tmpV.set(G.player.pos.x, G.player.pos.y + 1.6, G.player.pos.z), 14);
    G.ui.toast({ cupcake: 'Yum! +3 hearts. Your pets licked the icing!', smoothie: 'Slurp! +4 hearts, and you feel super zoomy for a minute!', pizza: 'Cheesy! +5 hearts, and everyone got a slice!', ice_pop: 'Brrr, brain freeze! +2 hearts', sushi: 'Yum! +4 hearts. Your pets loved the fishy smell!' }[k], 'good', itemIcon(k));
  }
  else if (k === 'covrigi' || k === 'papanasi' || k === 'popcorn' || k === 'ice_cream') {
    const pets = G.pets ? G.pets.list.filter((p) => p.with && !p.injured) : []; if (G.health.full && k !== 'papanasi' && !((k === 'covrigi' || k === 'popcorn') && pets.some((p) => p.hp < p.maxHp))) { G.ui.toast('You are already full of health! Save it for later.'); return; }
    G.inv.take(k); G.health.heal({ covrigi: 6, papanasi: 14, popcorn: 4, ice_cream: 8 }[k]); G.audio.sfx(k === 'ice_cream' ? 'nibble' : 'drink'); if (k !== 'ice_cream') for (const p of pets) { p.heal(0.3); p.happyT = 2.5; } if (k === 'papanasi') { G.player.zoomT = 60; G.vfx.burst('wind', tmpV.set(G.player.pos.x, G.player.pos.y + 1, G.player.pos.z), 20); }
    G.ui.toast({ covrigi: 'Crunchy and warm! +3 hearts. Hera ate the crumbs.', papanasi: 'Poftă bună! +7 hearts, and you feel super zoomy for a minute!', popcorn: 'Pop, pop! +2 hearts, and everybody got some.', ice_cream: 'Three scoops! +4 hearts' }[k], 'good', itemIcon(k));
  }
  else if (k === 'carrot' || k === 'bread' || k === 'pumpkin_pie' || k === 'dates') {
    if (G.health.full) { G.ui.toast('You are already full of health! Save it for later.'); return; } G.inv.take(k); const n = k === 'carrot' ? 2 : k === 'dates' ? 4 : k === 'bread' ? 6 : 10; G.health.heal(n); G.audio.sfx('drink');
    if (k === 'pumpkin_pie' && G.pets) for (const p of G.pets.list) if (p.with) p.heal(0.5); G.ui.toast(`Yum! +${n / 2} heart${n > 2 ? 's' : ''}`, 'good', itemIcon(k));
  }
  else if (k === 'golden_apple' || k === 'honey_cake' || k === 'berry_cake') {
    const hurtPets = G.pets && G.pets.list.some((p) => p.with && (p.hp < p.maxHp || (k === 'golden_apple' && p.injured))); const hurtTeam = k === 'golden_apple' && G.team.some((m) => m.hp < monStats(m).hp);
    if (G.health.full && !hurtPets && !hurtTeam) { G.ui.toast('You are already full of health! Save it for later.'); return; }
    G.inv.take(k); G.health.heal(k === 'golden_apple' ? 99 : k === 'berry_cake' ? 12 : 6); G.audio.sfx('drink'); G.audio.sfx('heal');
    if (G.pets) for (const p of G.pets.list) if (p.with) { if (k === 'golden_apple' && p.injured) p.restore(); else p.heal(k === 'honey_cake' ? 0.3 : 1); }
    if (k === 'golden_apple') { for (const m of G.team) m.hp = monStats(m).hp; if (G.companion && G.companion.mon) G.companion.hp = G.companion.mon.hp; }
    G.vfx.burst('heal', tmpV.set(G.player.pos.x, G.player.pos.y + 1, G.player.pos.z), 30); G.ui.toast(k === 'golden_apple' ? 'Magic! You, your pets and your whole team feel brand new!' : k === 'berry_cake' ? 'Yum! +6 hearts, and your pets love it too' : 'Yum! +3 hearts', 'good', itemIcon(k));
  }
  else if (k === 'cat_potion') {
    if (G.pets.catsWith) { G.ui.toast('Maisie and Dora are already with you!'); return; }
    G.inv.take(k); G.audio.sfx('drink'); G.pets.summonCats(180); G.ui.banner('Here come Maisie and Dora!', 'They\'ll stay with you for 3 minutes', 2800);
  }
  else if (k === 'cure' || k.endsWith('_potion')) G.ui.toast('Save this for a battle: open Items in the battle menu', 'bonus', itemIcon(k));
  else if (k === 'lure') { G.inv.take(k); const n = G.spawner.lure(G.player.pos, 3); G.vfx.burst('hearts', tmpV.set(G.player.pos.x, G.player.pos.y + 1.6, G.player.pos.z), 14); G.audio.sfx('crate'); G.ui.toast(n ? 'A sweet scent drifts out… wild Voxlings are coming!' : 'Nothing seems to be nearby…', 'bonus'); }
}
const POTION_W = { cure: 16, power_potion: 12, guard_potion: 12, swift_potion: 12, tonic: 12, team_tonic: 6, golden_revive: 5, star_snack: 7, revive: 6, health_potion: 16, cat_potion: 4 };
function randomPotion() { let r = Math.random() * Object.values(POTION_W).reduce((a, b) => a + b, 0); for (const [k, w] of Object.entries(POTION_W)) { r -= w; if (r <= 0) return k; } return 'tonic'; }
G.randomPotion = randomPotion;
// a few new lost potions turn up around you every day
function scatterPotions(n) {
  const w = G.world, P = G.player.pos; let placed = 0;
  for (let t = 0; t < 120 && placed < n; t++) {
    const a = rand(0, Math.PI * 2), d = rand(16, 60); const x = Math.floor(P.x + Math.cos(a) * d), z = Math.floor(P.z + Math.sin(a) * d);
    if (x < 4 || z < 4 || x >= W - 4 || z >= D - 4 || w.arenaAt(x, z, 2)) continue;
    const g = w.groundAt(x, z); if (g <= SEA || g + 2 >= H) continue; const top = w.get(x, g, z), above = w.get(x, g + 1, z);
    if (![B.GRASS, B.SAND, B.SNOW_GRASS, B.SNOW, B.DIRT, B.GRAVEL].includes(top) || (above !== B.AIR && !IS_CROSS[above])) continue;
    if (w.hurt.size && [0, 1, 2, 3].some((k) => w.hurt.has((x * D + z) * H + g + k))) continue; /* (not into a hole that is filled again tonight) */ w.setBlock(x, g + 1, z, B.POTION_FLASK); placed++;
  }
}
// a golden chest from Sunsand: gold, gems, golden scarabs and coins (the one before the Pharaoh's coffin hides the Golden Mask)
function openTreasure(x, y, z) {
  if (G.noah && G.noah.isHuntChest(x, y, z)) return G.noah.openHuntChest(x, y, z);
  const w = G.world, Pm = w.pyramid; w.setBlock(x, y, z, B.AIR); updateMapPixel(x, z); G.crateOpened++;
  const mask = Pm && Pm.maskChest && Pm.maskChest.x === x && Pm.maskChest.y === y && Pm.maskChest.z === z;
  const deep = Pm && y < Pm.fy - 2 && Math.hypot(x - Pm.cx, z - Pm.cz) < Pm.R + 4;
  const rew = [['golden_scarab', randInt(1, deep ? 3 : 2)], ['orb', randInt(2, 4)]];
  if (Math.random() < (deep ? 0.9 : 0.45)) rew.push(['gold_bar', deep ? randInt(1, 2) : 1]);
  if (Math.random() < 0.6) rew.push(['lapis', randInt(1, 3)]);
  if (Math.random() < 0.5) rew.push(['dates', randInt(2, 4)]);
  if (Math.random() < (deep ? 0.7 : 0.3)) rew.push(['prism', 1]);
  if (Math.random() < (deep ? 0.5 : 0.2)) rew.push([Math.random() < 0.5 ? 'ruby' : 'sunstone', 1]);
  if (deep && Math.random() < 0.4) rew.push(['evo_crystal', 1]); if (Math.random() < 0.15) rew.push(['star_snack', 1]);
  if (mask) rew.unshift(['golden_mask', 1]);
  for (const [k, n] of rew) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
  G.addCoins(randInt(deep ? 40 : 20, deep ? 80 : 45)); G.quests.add('crate', 1);
  G.audio.sfx('crate'); G.audio.sfx('coin'); const p = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5); G.vfx.burst('success', p, 40, { speed: 0.6 }); G.vfx.burst('sparkle', p, 24); G.vfx.burst('block', new THREE.Vector3(x, y, z), 14, { color: [1, 0.82, 0.3] });
  if (mask) { G.audio.sfx('fanfare'); G.ui.badgeCard('golden_mask', 'The Golden Mask!', 'The Pharaoh\'s greatest treasure is yours', 'Tata would pay 300 coins for it… or keep it forever!'); }
  else if (!G._treasureTip) { G._treasureTip = true; setTimeout(() => G.ui.hint('Golden Scarabs, Gold Bars and Lapis Gems are treasure: sell them in Tata\'s shop for lots of coins!', 8000), 1500); }
  save();
}
function openCrate(x, y, z) {
  if (G.world.get(x, y, z) === B.TREASURE) return openTreasure(x, y, z);
  G.world.setBlock(x, y, z, B.AIR); updateMapPixel(x, z); G.crateOpened++;
  const far = Math.hypot(x - G.world.camp.x, z - G.world.camp.z);
  const rew = [['orb', randInt(2, 5)], ['berry', randInt(1, 3)]];
  if (Math.random() < 0.25 + far / 600) rew.push(['prism', 1]);
  if (Math.random() < 0.4) rew.push(['cobalt', randInt(1, 2)]);
  if (Math.random() < 0.15) rew.push(['sunstone', 1]);
  for (const [k, n] of rew) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
  if (Math.random() < 0.3) { G.inv.add('coal', 2); G.ui.toast('+2 Coal', 'bonus', itemIcon('coal')); }
  if (Math.random() < 0.5) { const k = randomPotion(); G.inv.add(k, 1); G.ui.toast(`+1 ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
  if (Math.random() < 0.35) { const k = Math.random() < 0.6 ? 'copper' : 'iron'; const n = randInt(1, 3); G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
  if (G.world.xmas && Math.random() < 0.35) { G.inv.add('tonic', 1); G.ui.toast('+1 Glow Tonic', 'bonus', itemIcon('tonic')); }
  if (Math.random() < 0.35) { const [k, n] = [['health_potion', 1], ['energy_cell', 8], ['fuel', 8], ['b:' + B.TNT, 2], ['firework', 2], ['rocket', 2]][randInt(0, 5)]; G.inv.add(k, n); G.ui.toast(`+${n} ${G.inv.name(k)}`, 'bonus', itemIcon(k)); }
  G.addCoins(randInt(5, 15)); G.quests.add('crate', 1);
  G.audio.sfx('crate'); const p = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5); G.vfx.burst('success', p, 30, { speed: 0.5 }); G.vfx.burst('block', new THREE.Vector3(x, y, z), 14, { color: G.world.xmas ? 0xc8202a : 0xa0703e });
}
const ORES = new Set([B.COAL_ORE, B.COPPER_ORE, B.IRON_ORE, B.RUBY_ORE, B.VERDITE_ORE, B.COBALT_ORE, B.SUN_ORE, B.CRYSTAL, B.AMETHYST]);
const TIER_NAME = { 1: 'a Wooden Pickaxe', 2: 'a Stone Pickaxe', 3: 'an Iron or Cobalt Pickaxe', 4: 'a Sunstone Pickaxe' };
G.breakBlock = (h) => breakBlock(h);
function breakBlock(h) {
  const w = G.world, d = BLOCKS[h.b];
  if (isCrate(h.b)) return openCrate(h.x, h.y, h.z);
  w.setBlock(h.x, h.y, h.z, B.AIR); updateMapPixel(h.x, h.z);
  const above = w.get(h.x, h.y + 1, h.z); if (IS_CROSS[above]) w.setBlock(h.x, h.y + 1, h.z, B.AIR);
  G.audio.breakSound(d.sound);
  G.vfx.burst('block', new THREE.Vector3(h.x, h.y, h.z), d.kind === 'cross' ? 5 : 14, { color: G.blockColor[h.b] });
  let drop = d.drop;
  if (drop === null && d.kind !== 'cross') drop = h.b;
  if (drop === 'self') drop = h.b;
  if (drop === 'leafdrop') { if (Math.random() < 0.06) { G.inv.add('berry', 1); G.ui.toast('+1 Glowberry', 'bonus', itemIcon('berry')); } else if (Math.random() < 0.06) { G.inv.add('sapling', 1); G.ui.toast('+1 Sapling', 'bonus', itemIcon('sapling')); } drop = Math.random() < 0.25 ? h.b : null; }
  if (drop === 'crop') { G.farm && G.farm.breakDrop(h); drop = null; }
  if (d.needTier && (TOOL_OF(G.inv.selected())?.tier || 0) < d.needTier) { G.ui.toast(`Needs ${TIER_NAME[d.needTier]} to collect`, 'fail'); drop = null; }
  if (drop === 'grassdrop') { const r = Math.random(); drop = r < 0.28 ? 'fiber' : r < 0.42 ? 'wheat_seeds' : r < 0.46 ? 'carrot' : r < 0.49 ? 'pumpkin_seeds' : null; }
  if (ORES.has(h.b)) G.quests.add('ore', 1);
  if (drop === 'potion') { G.quests.add('potion', 1); const k = randomPotion(); G.inv.add(k, 1); G.ui.toast(`You found a ${ITEMS[k].name}!`, 'bonus', itemIcon(k)); G.audio.sfx('pickup'); G.vfx.burst('success', new THREE.Vector3(h.x + 0.5, h.y + 0.5, h.z + 0.5), 24, { speed: 0.5 }); drop = null; }
  if (h.b === B.AMETHYST && drop) G.inv.add('amethyst', 1);
  if (drop === 'berrybush') { G.inv.add('berry', 2); G.ui.toast('+2 Glowberry', 'bonus', itemIcon('berry')); drop = null; }
  if (typeof drop === 'number') { const first = !G.inv.count('b:' + drop) && !G._craftTip && (drop === B.OAK_LOG || drop === B.BIRCH_LOG || drop === B.CHERRY_LOG || drop === B.PINE_LOG); G.inv.add('b:' + drop, 1); if (first) { G._craftTip = true; G.ui.toast(input.touch ? 'Wood! Open your 🎒 and tap 🔨 to make planks, sticks and a pickaxe.' : 'Wood! Press K to make planks, sticks and a pickaxe.', 'good', itemIcon('b:' + B.PLANKS)); } }
  else if (typeof drop === 'string' && ITEMS[drop]) { G.inv.add(drop, 1); G.ui.toast(`+1 ${ITEMS[drop].name}`, 'bonus', itemIcon(drop)); }
}
function placeBlock(h, key) {
  const id = +key.slice(2); const x = h.x + h.nx, y = h.y + h.ny, z = h.z + h.nz; const w = G.world;
  if (!w.inBounds(x, y, z)) return; const cur = w.get(x, y, z); if (cur !== B.AIR && cur !== B.WATER && !IS_CROSS[cur]) return;
  const P = G.player.pos; if (IS_SOLID[id] && x + 1 > P.x - 0.3 && x < P.x + 0.3 && z + 1 > P.z - 0.3 && z < P.z + 0.3 && y + 1 > P.y && y < P.y + 1.8) return;
  if (w.track && w.track.holds(x, y, z)) { G.ui.toast('The race track has to stay free. Build beside it or below it.', '', itemIcon(key)); return; }
  if (w.rail && (w.rail.holds(x, y, z) || (G.rail && G.rail.holds(x, y, z)))) { G.ui.toast('The railway has to stay free. Build beside it or below it.', '', itemIcon(key)); return; }
  // wild Voxlings block a building spot; friends just hop out of the way
  for (const c of G.spawner.list) if (c.wild && Math.floor(c.pos.x) === x && Math.floor(c.pos.z) === z && Math.abs(c.pos.y - y) < 1.5) return;
  if (!G.inv.take(key)) return;
  w.setBlock(x, y, z, id); updateMapPixel(x, z); G.audio.sfx('place'); G.player.throwT = 0.25;
}
// what E does with a pet right now: throw the ball she brought you, give her what you are holding, or a stroke
const AN = (n) => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
function petLabel(p) { const k = G.inv.selected(), has = k && G.inv.count(k) > 0; if (p.offer) return 'Throw the ball for Hera'; if (p.isDragon) return G.dragons.strokeLabel(p); if (has && p.likes(k)) return `Give ${p.name} ${AN(ITEMS[k].name)}`; return `Stroke ${p.name}`; }
// is this person right in front of you, close enough for a chat?
const facing = (r, far = 4.6, k = 0.6) => { const P = G.player, dx = r.pos.x - P.pos.x, dz = r.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; return d < far && (-dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d > k; };
const parked = (r) => { const v = G.vehicles.near(G.player.pos, r); return v && !(G.eFor && !aimedAt(G, v.pos, 1.6, 1.3)) ? v : null; }; // the kart, boat or jet that E would take
function interactPrompt(bt, ct, rg) {
  const items = []; const sel = G.inv.selected(); const P = G.player; const both = !!(ct && rg && facing(rg)); /* a Voxling has walked in between: E still talks to the person, F and the orb are for the Voxling */
  if (rg && (!ct || both)) {
    if (rg.kind === 'tata') { if (!rg.locked && !rg.defeated) items.push(['F', 'Challenge the Champions']); items.push(['E', 'Talk to Tata · advice · shop']); }
    else if (rg.kind === 'magmaw') { if (rg.locked) items.push(['E', `Talk to Lord Magmaw · knights ${3 - rg.knightsLeft}/3`]); else { if (!rg.defeated) items.push(['F', 'Challenge Lord Magmaw']); items.push(['E', 'Talk']); } }
    else if (rg.kind === 'frostbeard') { if (rg.locked) items.push(['E', `Talk to King Frostbeard · wardens ${3 - rg.wardensLeft}/3`]); else { if (!rg.defeated) items.push(['F', 'Challenge King Frostbeard']); items.push(['E', 'Talk']); } }
    else if (rg.kind === 'god') { if (rg.locked) items.push(['E', `Talk to Zeus · gods ${3 - rg.godsLeft}/3`]); else { if (!rg.defeated) items.push(['F', `Challenge ${rg.short}`]); items.push(['E', 'Talk']); } }
    else if (rg.kind === 'egod') { if (rg.locked) items.push(['E', `Talk to Ra · gods ${3 - rg.egodsLeft}/3`]); else { if (!rg.defeated) items.push(['F', `Challenge ${rg.short}`]); items.push(['E', 'Talk']); } }
    else if (rg.kind === 'digby') { if (rg.canBattle) items.push(['F', 'Battle Dr. Digby']); items.push(['E', G.inv.count('fossil') > 0 && !G.dino.rex ? 'Give Dr. Digby your fossils' : G.inv.count('amber') >= 3 && G.dino.rex ? 'Swap 3 amber for a dino egg' : 'Talk to Dr. Digby']); }
    else if (rg.kind === 'granny') { if (rg.canBattle) items.push(['F', 'Battle Granny Tundra']); items.push(['E', G.dino.cocoaDay !== (G.dayCount | 0) ? 'Get today\'s hot cocoa' : 'Talk to Granny Tundra']); }
    else if (rg.kind === 'queen') { if (rg.canBattle) items.push(['F', 'Battle the Queen']); items.push(['E', G.queenDay !== G.dayCount ? 'Get today\'s basket' : 'Talk to the Queen']); }
    else if (rg.kind === 'captain') { if (rg.canBattle) items.push(['F', 'Battle Captain Marina']); items.push(['E', G.inv.count('fishing_rod') <= 0 && !G.captainRod ? 'Talk · get a fishing rod' : (G.fishToday | 0) >= 3 && G.fishPrizeDay !== G.dayCount ? 'Claim your fishing prize!' : 'Talk to the Captain']); }
    else { if (rg.canBattle) items.push(['F', rg.kind === 'leader' ? `Challenge ${rg.name}` : `Battle ${rg.short}`]); items.push(['E', rg.kind === 'folk' ? (G.folk ? G.folk.label(rg) : 'Talk') : rg.kind === 'santa' ? (G.santaDay !== G.dayCount ? 'Get today\'s present' : 'Talk to Santa') : rg.kind === 'chief' ? (G.feastDay !== G.dayCount ? 'Join today\'s feast' : 'Talk to the Chief') : rg.d && rg.d.key === 'noah' ? (G.noah && G.noah.hs ? 'Found you!' : 'Play with Cousin Noah') : rg.d && rg.d.key === 'ted' ? 'Race with Uncle Ted' : rg.d && rg.d.key === 'harriet' ? 'Bake with Auntie Harriet' : 'Talk']); }
  }
  if (both) for (let i = items.length - 1; i >= 0; i--) if (items[i][0] !== 'E') items.splice(i, 1);
  const E = (L) => L.find((i) => i && i[0] === 'E'), talkE = E(items); let blockE = null;
  if (G.campfire.pos.distanceTo(tmpV.set(P.pos.x, P.pos.y + 0.3, P.pos.z)) < 3.6) items.push(['E', G.sky.isNight ? 'Rest until morning' : 'Rest at campfire']);
  const k0 = items.length;
  if (bt && isCrate(bt.b)) items.push(['E', bt.b === B.GIFT ? 'Open gift box' : bt.b === B.TREASURE ? 'Open the golden chest' : 'Open supply crate']);
  if (bt && bt.b === B.BERRY_BUSH) items.push(['E', 'Pick Glowberries']);
  if (bt && bt.b === B.ORB_SHRINE) { const A = shrineArena(bt); items.push(['E', A && G.shrineDays[shrineKey(A)] === G.dayCount ? 'Supply Shrine · recharging' : 'Collect gym supplies']); }
  if (items.length > k0) blockE = items[k0];
  const rk = G.rides && !rg && G.state === 'play' ? G.rides.promptFor(P.pos) : null; if (rk) items.push(rk);
  const ck = G.drac && !rg && !rk ? G.drac.prompt(P.pos) : []; if (G.coasterKit && !rg) ck.push(...G.coasterKit.prompt(P.pos)); if (G.warIsle && !rg && !rk) ck.push(...G.warIsle.prompt(P.pos)); if (!rg && !rk) for (const q of G.games) if (!ck.length) ck.push(...q.prompt(P.pos)); items.push(...ck);
  const vn = !ck.length && parked(3.4); const vk = vn ? ['E', vn.label ? vn.label() : vn.type === 'cannon' ? 'Man the cannon!' : `Ride the ${vn.name}`] : null; if (vn) { items.push(vk); if (!vn.rental) items.push(['G', 'Pack it up']); }
  const tnt = bt && bt.b === B.TNT ? ['E', 'Light the fuse!'] : null; if (tnt) items.push(tnt);
  const dk = G.dragons ? G.dragons.prompt(P.pos) : []; items.push(...dk); if (G.tomb) { const tk = G.tomb.prompt(P.pos); items.push(...tk); dk.push(...tk); } if (G.beachClub && !rg) { const bk = G.beachClub.prompt(P.pos); items.push(...bk); dk.push(...bk); } if (G.lifts) { const lk = G.lifts.prompt(P.pos); items.push(...lk); dk.push(...lk); }
  if (G.farm && G.farm.isRipe(bt)) items.push(blockE = ['E', 'Harvest']);
  const fk = G.pvp && !ct && !rg ? G.pvp.prompt(P.pos) : null; if (fk) items.push(fk);
  const an = G.animals && (!ct || ct.distToPlayer > 3.4) && !rg && !dk.length ? G.animals.near(P.pos, 2.6) : null; const ak = an ? ['E', an.action()[1]] : null; if (an) items.push(ak);
  const pn = G.pets && !ct && !items.some((i) => i[0] === 'E') ? G.pets.nearPet(P.pos, 2.8) : null; if (pn) items.push(['E', petLabel(pn)]);
  if (bt && bt.b === B.POTION_FLASK) items.push(['LMB', 'Pick up the potion']);
  if (ct) {
    if (sel === 'orb' || sel === 'prism') items.push(['RMB', `Throw ${sel === 'orb' ? 'Capture' : 'Prism'} Orb`]);
    else if (sel === 'berry') items.push(['RMB', 'Toss Glowberry']);
    else items.push(['1', 'Select an orb']);
    if (G.team.some((m) => m.hp > 0)) items.push(['F', 'Battle']);
  }
  /* one key, one thing: only what E is really going to do is on offer (the same order as in the KeyE line of update) */
  const first = (G.eFor === 'person' && talkE) || (rk && E([rk])) || E(ck) || (G.eFor === 'block' && blockE) || E(dk) || vk || talkE || blockE || ak || tnt || E(items); if (first) for (let i = items.length - 1; i >= 0; i--) if (items[i][0] === 'E' && items[i] !== first) items.splice(i, 1);
  const pat = dk.find((i) => i[0] === 'F'); if (pat && items.some((i) => i[0] === 'F' && i !== pat)) { const keep = !ct && G.eFor !== 'person'; for (let i = items.length - 1; i >= 0; i--) if (items[i][0] === 'F' && (items[i] === pat) !== keep) items.splice(i, 1); } /* the same for F: the dragon you are looking at, or the battle */
  G.ui.prompt(items);
}
function shrineArena(bt) { return G.world.arenas.find((A) => A.shrine && A.shrine.x === bt.x && A.shrine.y === bt.y && A.shrine.z === bt.z); }
function shrineKey(A) { return A.type || A.theme || 'shrine'; }
function useShrine(bt) {
  const A = shrineArena(bt); const key = A ? shrineKey(A) : 'shrine';
  if (G.shrineDays[key] === G.dayCount) { G.ui.toast('The shrine is recharging… come back tomorrow!', 'fail'); G.audio.sfx('miss'); return; }
  G.shrineDays[key] = G.dayCount; const won = A && A.type && G.badges.has(A.type);
  const rew = [['orb', won ? 8 : 5], [randomPotion(), 1]]; if (won) rew.push(['prism', 1]); if (A && A.theme === 'grand') rew.push(['prism', 2], ['team_tonic', 1]);
  G.ui.toast(A && A.type ? `${GYMS[A.type].gym} Gym supplies!` : 'Grand Arena supplies!', 'bonus');
  for (const [k, n] of rew) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
  G.audio.sfx('shrine'); G.vfx.burst('success', new THREE.Vector3(bt.x + 0.5, bt.y + 1.2, bt.z + 0.5), 36, { speed: 0.6 }); save();
}
function doInteract(bt) {
  const P = G.player;
  if (G.farm && G.farm.isRipe(bt)) return G.farm.harvest(bt);
  const special = bt && (bt.b === B.ORB_SHRINE || isCrate(bt.b) || bt.b === B.BERRY_BUSH || bt.b === B.TNT);
  const an = G.animals && G.animals.near(P.pos, 2.6); if (an && !special) return an.interact();
  if (bt && bt.b === B.TNT) { G.combat.prime(bt.x, bt.y, bt.z, 3); G.ui.toast('Fsssss… quick, run!', 'bonus'); return; }
  if (!special && G.campfire.pos.distanceTo(tmpV.set(P.pos.x, P.pos.y + 0.3, P.pos.z)) < 3.6) return rest();
  const pn = G.pets && !special ? G.pets.nearPet(P.pos, 2.8) : null; if (pn) return pn.pet(); // last of all, and only the one you're looking at
  if (!bt) return;
  if (isCrate(bt.b)) return openCrate(bt.x, bt.y, bt.z);
  if (bt.b === B.ORB_SHRINE) return useShrine(bt);
  if (bt.b === B.BERRY_BUSH) { G.world.setBlock(bt.x, bt.y, bt.z, B.BUSH_EMPTY); G.inv.add('berry', 2); G.ui.toast('+2 Glowberry', 'bonus', itemIcon('berry')); G.audio.sfx('pickup'); G.vfx.burst('hearts', new THREE.Vector3(bt.x + 0.5, bt.y + 0.8, bt.z + 0.5), 4); G.regrow.push({ x: bt.x, y: bt.y, z: bt.z, t: 240 }); }
}
// a Restore Potion makes any hurt friend all better: Hera, the cats or your dragon
function restorePet(p) {
  if (!p.injured) { G.ui.toast(`${p.name} isn't hurt`, 'fail'); return false; }
  if (!G.inv.take('restore_potion')) { G.ui.toast('You need a Restore Potion. Brew one in Craft → Health & Pets', 'fail', itemIcon('restore_potion')); return false; }
  p.restore(); G.audio.sfx('drink'); G.audio.sfx('heal'); G.ui.toast(`${p.name} is all better!`, 'good', itemIcon('restore_potion')); save(); return true;
}
async function rest() {
  // resting heals everyone who is up and about; hurt (fainted) Voxlings and pets need a Restore Potion
  for (const m of G.team) if (m.hp > 0) m.hp = monStats(m).hp;
  const hurt = G.team.filter((m) => m.hp <= 0); const hurtPets = G.pets ? G.pets.list.filter((p) => p.injured && p.with) : [];
  if ((hurt.length || hurtPets.length) && !G.inv.count('restore_potion') && G.tataPotionDay !== G.dayCount && (hurt.length === G.team.length || hurtPets.length)) { G.tataPotionDay = G.dayCount; G.inv.add('restore_potion', 1); setTimeout(() => G.ui.toast('Tata left a Restore Potion by the fire for you!', 'bonus', itemIcon('restore_potion')), 1200); }
  if (hurt.length || hurtPets.length) setTimeout(() => G.ui.toast(`${[...hurt.map((m) => SPECIES_BY_ID[m.species].name), ...hurtPets.map((p) => p.name)].join(', ')} ${hurt.length + hurtPets.length > 1 ? 'are' : 'is'} still hurt and need${hurt.length + hurtPets.length > 1 ? '' : 's'} a Restore Potion`, 'fail', itemIcon('restore_potion')), 2600);
  G.health.heal(99); if (G.pets) for (const p of G.pets.list) if (p.with) p.heal(1);
  if (G.companion && G.companion.mon) { G.companion.hp = G.companion.mon.hp; G.vfx.burst('heal', G.companion.center(new THREE.Vector3()), 24); }
  G.audio.sfx('heal');
  if (G.sky.isNight && !G.net.isGuest) { G.post.flash(0.9); G.sky.time = 0.265; G.dayCount++; G.ui.banner('A new day dawns', `Day ${G.dayCount}`, 3000); G.spawner.clearWild(); G.monsters.clear(); G.audio.setMode(musicMode()); }
  else G.ui.toast('Your team is fully rested', 'good');
  save();
}

// ---------------------------------------------------------------- main update
// one misbehaving part of the island shouldn't stop everything else: report it once and carry on
const _safeErr = new Set();
function safely(name, fn) { try { fn(); } catch (e) { if (!_safeErr.has(name)) { _safeErr.add(name); console.error(name, e); } } }
let worstDt = 0, fpsT = 0, fpsN = 0, prevTime = 0.3, saveT = 0, plateT = 0, plates = [];
let lastSt = '';
function update(dt) {
  const st = G.state, P = G.player, cam = G.camera;
  if (st !== lastSt) { lastSt = st; G.touchUI.show(st === 'play'); }
  G.touchUI.update();
  shared.uTime.value += dt;
  const rdt = G.rawDt || dt; fpsT += rdt; fpsN++; worstDt = Math.max(worstDt, rdt);
  if (fpsT > 0.5) {
    if (G.settings.fps) { const i = G.renderer.info.render; document.getElementById('fps').textContent = `${Math.round(fpsN / fpsT)} fps · worst ${Math.round(worstDt * 1000)} ms · ${G.settings.quality} ${Math.round(G.renderScale * 100)}% · ${i.calls} draws · ${Math.round(i.triangles / 1000)}k tris`; }
    fpsT = 0; fpsN = 0; worstDt = 0;
  }
  G.renderer.info.reset();
  if (!outline) initInteractionMeshes();
  const paused = st === 'menu' || st === 'bench'; if (!paused && G.started) for (const q of G.games) if (q.move) safely('move', () => q.move(dt)); /* (what you can stand on moves first, then you, then the camera) */
  if (st === 'bench') { G.bench.update(G.rawDt || dt, cam); P.model.visible = false; } else if (st === 'title') {
    const c = G.world.camp; const t = performance.now() * 0.00004;
    cam.position.set(c.x + Math.cos(t * 2) * 26, c.y + 11 + Math.sin(t * 3) * 2, c.z + Math.sin(t * 2) * 26); cam.lookAt(c.x - 4, c.y + 3, c.z - 4);
    P.model.visible = false;
  } else if (st === 'starter') {
    cam.position.lerp(G.starterCam.pos, Math.min(1, dt * 2)); cam.lookAt(G.starterCam.look);
    for (const cr of G.starterMons) if (cr.alive) { const to = Math.atan2(cam.position.x - cr.pos.x, cam.position.z - cr.pos.z); cr.targetHeading = to; }
    P.model.visible = false;
  } else if (st === 'play') {
    G.playTime += dt;
    if (G.health.down > 0) { G.combat.stopFlame(); if (G.hulls.L.length) G.hulls.carry(P); P.update(dt, false); if (G.hulls.L.length) G.hulls.step(P, dt); P.updateCamera(cam, dt); G.ui.prompt([]); outline && (outline.visible = false); }
    else if (G.riding && G.riding.isRide) { rideControls(dt); if (G.state === 'play') { if (G.rides.now) G.rides.camera(cam, dt); else P.updateCamera(cam, dt); } }
    else if (G.riding) { ridingControls(dt); if (G.state === 'play') P.updateCamera(cam, dt); }
    else {
      if (G.drac && G.drac.peek) { G.ui.prompt([]); outline.visible = false; mining.active = false; crack.visible = false; } else playControls(dt);
      P.speedMul = (G.pets ? G.pets.speedBoost() : 1) * (P.slowT > 0 ? 0.6 : 1) * (P.zoomT > 0 ? 1.3 : 1); if (P.slowT > 0) P.slowT -= dt; if (P.zoomT > 0) P.zoomT -= dt;
      if (G.hulls.L.length) G.hulls.carry(P); P.update(dt, true); if (G.hulls.L.length) G.hulls.step(P, dt);
      P.updateCamera(cam, dt); if (G.drac && G.drac.peek) G.drac.camera(cam, dt);
    }
    if (G.shake > 0.01 && G.settings.shake === false) G.shake = 0;
    if (G.shake > 0.01) { const k = G.shake * 0.16; cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; cam.position.z += (Math.random() - 0.5) * k; G.shake = Math.max(0, G.shake - dt * 2.4); }
    const hs = G.riding && G.riding.isRide ? null : G.inv.selected(); P.setHeld(hs && G.inv.count(hs) > 0 ? hs : null, hs && G.inv.count(hs) > 0 ? itemIcon(hs) : null); P.updateHeld(cam, dt);
  } else if (st === 'battle') {
    G.battle.update(dt);
  } else if (paused) {
    if (G.menuKind === 'track' || (G.coasterKit && G.coasterKit.ed)) G.coasterKit.tick(G.rawDt || dt, cam);
    if (hit('Escape')) closeMenus(); else if (G.menuKind === 'hub') for (const [k, t] of HUB_KEYS) if (hit(k)) { if (!t || G.menus.tab === t) closeMenus(); else { G.audio.sfx('click'); G.menus.open(t); } break; }
  }
  if (!paused) {
    G.spawner.update(dt); G.capture.update(dt); G.rangers.update(dt);
    if (G.pets && G.started && (st === 'play' || st === 'battle')) safely('pets', () => G.pets.update(dt));
    if (G.started && st === 'play') { G.monsters.update(dt); G.combat.update(dt); safely('guns', () => G.guns.update(dt)); safely('people', () => G.people.update(dt, G.war.scare)); safely('war', () => G.war.update(dt)); G.audio.earYaw = G.player.yaw; safely('warisle', () => G.warIsle && G.warIsle.update(dt)); for (const q of G.games) safely('games', () => q.update(dt)); safely('tricks', () => G.tricks.update(dt)); G.vehicles.update(dt); safely('claws', () => G.claws.update(dt)); safely('wrecks', () => G.wrecks.update(dt)); G.health.update(dt); safely('dragons', () => G.dragons && G.dragons.update(dt)); safely('folk', () => G.folk && G.folk.update(dt)); safely('decor', () => G.decor && G.decor.update(dt)); safely('dinoisle', () => G.dinoIsle && G.dinoIsle.update(dt)); safely('sites', () => checkSites(dt)); safely('nuke', () => G.nuke && G.nuke.update(dt)); safely('rides', () => G.rides && G.rides.update(dt)); safely('chute', () => G.chute && G.chute.update(dt)); safely('arms', () => G.arms && G.arms.update(dt)); safely('drac', () => G.drac && G.drac.update(dt)); safely('skypark', () => G.skyPark && G.skyPark.update(dt)); safely('portals', () => G.portals && G.portals.update(dt)); safely('tomb', () => G.tomb && G.tomb.update(dt)); safely('beach', () => G.beachClub && G.beachClub.update(dt)); safely('noah', () => G.noah && G.noah.update(dt)); safely('family', () => G.family && G.family.update(dt)); safely('toys', () => G.toys && G.toys.update(dt)); safely('lifts', () => G.lifts && G.lifts.update(dt)); safely('bridges', () => G.bridges && G.bridges.update(dt)); safely('sealife', () => G.seaLife && G.seaLife.update(dt)); safely('fishing', () => G.fishing && G.fishing.update(dt)); safely('homes', () => G.homes && G.homes.update(dt)); safely('farm', () => G.farm && G.farm.update(dt)); safely('animals', () => G.animals && G.animals.update(dt)); safely('armor', () => G.armor.update(dt)); }
    if (G.started && st === 'play') {
      if (G.potionDay !== G.dayCount) { G.potionDay = G.dayCount; scatterPotions(5); }
      G._shrT = (G._shrT || 0) - dt; if (G._shrT < 0) { G._shrT = 0.4; for (const A of G.world.arenas) if (A.shrine && G.shrineDays[shrineKey(A)] !== G.dayCount && Math.hypot(A.shrine.x - P.pos.x, A.shrine.z - P.pos.z) < 40) G.vfx.burst('sparkle', tmpV.set(A.shrine.x + 0.5, A.shrine.y + 1.3, A.shrine.z + 0.5), 3); }
    }
    for (let i = G.regrow.length - 1; i >= 0; i--) { const r = G.regrow[i]; r.t -= dt; if (r.t < 0) { if (G.world.get(r.x, r.y, r.z) === B.BUSH_EMPTY) G.world.setBlock(r.x, r.y, r.z, B.BERRY_BUSH); G.regrow.splice(i, 1); } }
  }
  const focus = st === 'play' || st === 'battle' ? P.pos : G.world.camp;
  if (P) G.weather.update(paused ? 0 : dt, cam);
  const sk = G.sky.update(paused ? 0 : dt, tmpV.set(focus.x, focus.y, focus.z), cam, G.dayCount);
  if (G.sky.time < prevTime && prevTime > 0.9) G.dayCount++; prevTime = G.sky.time;
  heldLight(); if (G.lights) G.lights.update(paused ? 0 : dt, G.world, focus);
  if (G.started && (st === 'play')) G.audio.setMode(musicMode());
  G.terrain.update(cam.position, G.player && G.started ? G.player.pos : null); if (G.glass && G.started) safely('glass', () => { G.glass.update(paused ? 0 : dt); G.panes.update(paused ? 0 : dt); });
  updateCampfire(dt);
  G.vfx.ambient(dt, G); G.vfx.update(paused ? 0 : dt); G.flightfx.update(paused ? 0 : dt, cam); G.shows.update(paused ? 0 : dt);
  G.audio.ambience(dt, { night: G.sky.isNight, birds: !G.sky.isNight, high: P.pos.y > SEA + 30, ocean: G.world.biomeAt(P.pos.x, P.pos.z) <= 1 });
  // HUD
  if (st === 'play' || st === 'battle' || paused) {
    G.ui.hotbar(); G.ui.team(); G.ui.clock(); G.ui.badgesHud(); G.ui.minimap(dt); if (!G.game()) G.ui.biome(G.world.biomeAt(P.pos.x, P.pos.z), G.world.placeAt ? G.world.placeAt(P.pos.x, P.pos.y, P.pos.z) : null);
    G.health.hud(); G.ui.petsHud(); G.ui.questsHud(); G.ui.vehHud(); G.ui.tricksHud();
    plateT -= dt; if (plateT < 0 || st === 'battle') { plateT = 0.05; plates = buildPlates(); }
    G.ui.nameplates(plates, cam, innerWidth, innerHeight); G.ui.friends(cam, innerWidth, innerHeight);
  }
  G.ui.hud.tick(G.rawDt || dt); const uw = P.headInWater && (st === 'play' || st === 'battle') ? 1 : 0; if (uw !== G._uw) { G._uw = uw; document.getElementById('underwater').style.opacity = uw; }
  saveT += dt; if (saveT > 45 && st === 'play') { saveT = 0; save(); }
  G.net.tick(dt); if (G.pvp && G.started) safely('pvp', () => G.pvp.update(dt));
  autoQuality(dt, st);
  const wet = P.headInWater && (st === 'play' || st === 'battle');
  G.gpu.begin(); G.post.render(dt, { underwater: wet, night: sk.night * 0.9, letterbox: st === 'battle', sunDir: G.sky.sunDir, sunUp: Math.max(0, Math.min(1, (G.sky.sunDir.y + 0.02) * 4)) * (1 - sk.night) * (1 - G.sky.weather.grey), exposure: eyes(cam, sk), brightness: G.settings.brightness || 1, bloom: 0.07 + sk.night * 0.05 }); G.gpu.end();
}

// how wide open your eyes are: bright days, dim rooms and dark caves (they never quite make a cave as bright as day). They judge
// by what is in view: the light where you stand and along a few lines ahead of you.
const EYE_AT = [[0, 0], [0.28, 0], [-0.28, 0], [0, 0.18], [0, -0.16]];
function eyes(cam, sk) {
  if (!G.world.light) return G.post.exposure || 1; const L = G.world.light, day = 0.05 + 0.95 * sk.day; let sum = 0, n = 0; const lightAt = (x, y, z) => { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return day; if (y < 0) return 0; const v = L.L[(x * D + z) * H + y]; return Math.max(day * lvl((v & 15) / 15), 0.45 * lampPower(Math.max((v >> 4) & 15, (v >> 8) & 15, v >> 12))); };
  const p = cam.position, here = Math.max(0, lightAt(p.x, p.y, p.z)); sum = here * 1.5; n = 1.5; const th = Math.tan((cam.fov * Math.PI) / 360), e = cam.matrixWorld.elements;
  for (const [u, v] of EYE_AT) { const a = u * th * cam.aspect * 2, b = v * th * 2; let dx = -e[8] + e[0] * a + e[4] * b, dy = -e[9] + e[1] * a + e[5] * b, dz = -e[10] + e[2] * a + e[6] * b; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; for (const t of [2.5, 6, 12, 24]) { const q = lightAt(p.x + dx * t, p.y + dy * t, p.z + dz * t); if (q < 0 || IS_SOLID[G.world.get(Math.floor(p.x + dx * t), Math.floor(p.y + dy * t), Math.floor(p.z + dz * t))]) break; sum += q; n++; } }
  const light = sum / n + 0.012; return Math.min(2.2, 0.74 * Math.pow(light * (G.world.xmas ? 1.2 : 1), -0.27));
}
// hold a torch, a lantern or a lamp and it lights your way
const HAND_LIGHT = new Map([[B.TORCH, [0xffa050, 3.4, 12]], [B.LANTERN, [0xffc890, 3.8, 14]], [B.STAR, [0xffe0a0, 3, 12]], [B.LAMP_CYAN, [0x70e8ff, 3, 12]], [B.LAMP_PINK, [0xff80d8, 3, 12]], [B.LAMP_GREEN, [0x8aff80, 3, 12]], [B.LAMP_GOLD, [0xffd070, 3, 12]], [B.GLOWSHROOM, [0x70ffe8, 1.6, 8]], [B.CRYSTAL, [0xb890ff, 2, 9]]]);
function heldLight() {
  const k = G.started && (G.state === 'play' || G.state === 'battle') ? G.inv.selected() : null, h = k && k.startsWith('b:') && G.inv.count(k) > 0 ? HAND_LIGHT.get(+k.slice(2)) : null; if (!h) { G.lights.clearExtra('hand'); return; } const P = G.player, t = shared.uTime.value, f = 0.94 + 0.06 * Math.sin(t * 11 + Math.sin(t * 6.1) * 2); G.lights.setExtra('hand', P.pos.x + Math.sin(P.yaw || 0) * -0.4, P.pos.y + 1.5, P.pos.z + Math.cos(P.yaw || 0) * -0.4, h[0], h[1] * f, h[2]);
}

let aq = { t: 0, frames: 0, warm: 0, steps: 0, lastChange: 0, ceil: 1, ceilT: 0 };
function autoQuality(dt, st) {
  // tune on the title fly-over too, so quality has settled before the adventure starts
  if (st !== 'play' && st !== 'battle' && st !== 'title') { aq.warm = Math.min(aq.warm, 0); aq.t = 0; aq.frames = 0; return; }
  aq.warm += G.rawDt || dt; if (aq.warm < 2) return;
  aq.t += G.rawDt || dt; aq.frames++; if (aq.t < 2.5) return;
  const fps = aq.frames / aq.t; aq.t = 0; aq.frames = 0; G.measuredFps = fps;
  // a hidden or covered window gets throttled by the browser: that is not GPU load, so don't react to it
  if (document.hidden || fps < 6) return;
  // phones aim for a steady 45 or more, laptops for 60. First trade a little sharpness for speed: a scale that proved too slow
  // becomes a ceiling for a while, so the picture settles instead of going up and down
  const q = G.settings.quality, slow = COARSE ? 44 : 51, floor = q === 'ray' ? 0.56 : 0.62, now = performance.now(); const rescale = (k) => { G.renderScale = k; aq.lastChange = now; G.renderer.setPixelRatio(pixelRatioFor(q)); onResize(); };
  if (aq.ceil < 1 && now - aq.ceilT > 90000) aq.ceil = Math.min(1, aq.ceil + 0.1), aq.ceilT = now;
  if (now - aq.lastChange > 3000) {
    if (fps < slow && G.renderScale > floor + 0.02) { aq.ceil = Math.min(aq.ceil, G.renderScale - 0.01); aq.ceilT = now; rescale(Math.max(floor, G.renderScale - (fps < slow * 0.7 ? 0.2 : 0.12))); return; }
    if (fps > (COARSE ? 54 : 58.5) && G.renderScale < 1 && G.renderScale + 0.1 <= aq.ceil && now - aq.lastChange > 8000) { rescale(Math.min(1, G.renderScale + 0.1)); return; }
  }
  if (!G.settings.autoQuality) return; const i = QUALITY.indexOf(q); const go = (to, scale) => { G.settings.quality = to; G.settings.viewDist = scale < 1 ? Math.min(G.settings.viewDist, PRESETS[to].view) : G.settings.viewDist; aq.steps++; aq.warm = 0; aq.ceil = 1; G.renderScale = scale; applySettings(); store.set(SET_KEY, JSON.stringify(G.settings)); };
  if (fps < slow - 6 && G.renderScale <= floor + 0.02 && i < QUALITY.length - 1 && aq.steps < 4) { const to = QUALITY[i + 1]; if (q === 'ray') G.settings.rayTried = true; go(to, 0.85); G.ui.toast(`Graphics set to ${Q_NAME[to]} for smoother play (you can change it in Settings)`, ''); return; }
  // a strong graphics card that is hardly working gets ray tracing (tried once)
  if (q === 'high' && !COARSE && !G.settings.rayTried && G.renderScale >= 1 && fps > 57 && G.gpu.n > 20 && G.gpu.ms < 4.2 && Tracer.works(G.renderer)) { aq.easy = (aq.easy || 0) + 1; if (aq.easy >= 2) { aq.easy = 0; G.settings.rayTried = true; go('ray', 1); G.ui.toast('Your graphics card is strong, so ray tracing is on! (You can change it in Settings)', 'good'); } } else aq.easy = 0;
}
let curBT = null, curCT = null, curRanger = null;
function talkRanger(r) {
  r.waveT = 1.6; G.audio.sfx('notice');
  if (r.kind === 'santa') {
    const L = XMAS_FOLK.santa.lines;
    if (G.santaDay !== G.dayCount) { G.santaDay = G.dayCount; G.ui.toast(`Santa: “${L.gift}”`, 'bonus'); for (const [k, n] of giftFor(G.dayCount, G.world.seed)) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); } G.audio.sfx('crate'); G.vfx.burst('success', tmpV.set(r.pos.x, r.pos.y + 1.6, r.pos.z), 30, { speed: 0.5 }); save(); }
    else G.ui.toast(`Santa: “${L.given}”`);
    return;
  }
  if (r.kind === 'folk') { G.folk && G.folk.talk(r); return; }
  if (r.kind === 'friend') {
    if (r.d.key === 'noah' && G.noah) { G.noah.panel(r); return; }
    if ((r.d.key === 'ted' || r.d.key === 'harriet') && G.family) { G.family.panel(r); return; }
    if (r.d.key === 'smelly' && Math.random() < 0.75) { const T = FRIENDS.smelly.lines.toots; G.audio.sfx('toot'); G.ui.toast(`${r.short}: “${T[Math.floor(Math.random() * T.length)]}”`); for (let i = 0; i < 8; i++) G.vfx.burst('smoke', tmpV.set(r.pos.x + rand(-0.4, 0.4), r.pos.y + rand(0.3, 1), r.pos.z + rand(-0.4, 0.4)), 2, { color: [0.55, 0.78, 0.22] }); }
    G.ui.toast(`${r.name}: “${r.line(r.canBattle ? 'greet' : 'after')}”`, r.canBattle ? 'bonus' : ''); return;
  }
  if (r.kind === 'magmaw') { G.ui.toast(`Lord Magmaw: “${r.line(r.defeated ? 'after' : r.locked ? 'greet' : 'ready')}”`, 'bonus'); if (r.locked) G.ui.toast(`Ember Knights beaten: ${3 - r.knightsLeft} / 3`, 'good'); return; }
  if (r.kind === 'frostbeard') { G.ui.toast(`King Frostbeard: “${r.line(r.defeated ? 'after' : r.locked ? 'greet' : 'ready')}”`, 'bonus'); if (r.locked) G.ui.toast(`Rune Wardens beaten: ${3 - r.wardensLeft} / 3`, 'good'); return; }
  if (r.kind === 'god') { G.ui.toast(`${r.short}: “${r.line(r.defeated ? 'after' : r.locked ? 'locked' : 'greet')}”`, 'bonus'); if (r.locked) G.ui.toast(`Gods beaten: ${3 - r.godsLeft} / 3`, 'good'); return; }
  if (r.kind === 'egod') { G.ui.toast(`${r.short}: “${r.line(r.defeated ? 'after' : r.locked ? 'locked' : 'greet')}”`, 'bonus'); if (r.locked) G.ui.toast(`Gods of Egypt beaten: ${3 - r.egodsLeft} / 3`, 'good'); return; }
  if (r.kind === 'queen') {
    const L = EGYPT_FOLK.queen.lines;
    if (G.queenDay !== G.dayCount) { G.queenDay = G.dayCount; G.ui.toast(`Queen Nefera: “${L.gift}”`, 'bonus'); for (const [k, n] of queenGiftFor(G.dayCount, G.world.seed)) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); } G.audio.sfx('crate'); G.vfx.burst('success', tmpV.set(r.pos.x, r.pos.y + 1.6, r.pos.z), 30, { speed: 0.5 }); save(); }
    else G.ui.toast(`Queen Nefera: “${r.defeated ? r.line('after') : L.given}”`);
    return;
  }
  if (r.kind === 'explorer') { G.ui.toast(`${r.name}: “${r.line(r.defeated ? 'after' : 'greet')}”`, 'bonus'); if (G.tomb) G.tomb.explorerHint(); return; }
  if (r.kind === 'digby') { if (r.canBattle && !G.dino.met) G.ui.toast(`Dr. Digby: “${r.line('greet')}”`, 'bonus'); G.dinoIsle.talkDigby(r); return; }
  if (r.kind === 'granny') { if (r.canBattle && !G.dino.grannyMet) G.ui.toast(`Granny Tundra: “${r.line('greet')}”`, 'bonus'); G.dinoIsle.talkGranny(r); return; }
  if (r.kind === 'captain') {
    const L = BEACH_FOLK.captain.lines; const day = G.dayCount | 0; if (G.fishDay !== day) { G.fishDay = day; G.fishToday = 0; }
    if (G.inv.count('fishing_rod') <= 0 && !G.captainRod) { G.captainRod = true; G.inv.add('fishing_rod', 1); G.inv.assign && G.inv.assign('fishing_rod'); G.ui.toast(`Captain Marina: “${L.rod}”`, 'bonus'); G.ui.toast('+1 Fishing Rod', 'bonus', itemIcon('fishing_rod')); G.audio.sfx('pickup'); save(); return; }
    if (G.fishPrizeDay === day) { G.ui.toast(`Captain Marina: “${L.done}”`); return; }
    if ((G.fishToday | 0) >= 3) { G.fishPrizeDay = day; G.ui.toast(`Captain Marina: “${L.prize}”`, 'bonus'); for (const [k, n] of [['prism', 1], ['cooked_fish', 2], ['orb', 3]]) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); } G.addCoins(40); G.audio.sfx('fanfare'); G.vfx.burst('success', tmpV.set(r.pos.x, r.pos.y + 1.6, r.pos.z), 30); save(); return; }
    G.ui.toast(`Captain Marina: “${r.defeated ? r.line('after') : L.greet}”`, 'bonus'); G.ui.toast(`${L.challenge} (${G.fishToday | 0}/3 today)`, 'good', itemIcon('fish'));
    return;
  }
  if (r.kind === 'chief') {
    const L = NORSE_FOLK.chief.lines;
    if (G.feastDay !== G.dayCount) { G.feastDay = G.dayCount; G.ui.toast(`Chief Sigrun: “${L.gift}”`, 'bonus'); for (const [k, n] of feastFor(G.dayCount, G.world.seed)) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); } G.audio.sfx('crate'); G.vfx.burst('success', tmpV.set(r.pos.x, r.pos.y + 1.6, r.pos.z), 30, { speed: 0.5 }); save(); }
    else G.ui.toast(`Chief Sigrun: “${r.defeated ? r.line('after') : L.given}”`);
    return;
  }
  if (r.kind === 'tata') { openMenu('tata'); return; }
  if (r.kind === 'tata_old') { const need = G.world.gyms.length - G.badges.size; G.ui.toast(`Tata: “${r.defeated ? r.line('after') : need > 0 ? r.line('greet') : r.line('ready')}”`, 'bonus'); if (need > 0) G.ui.toast(`Badges: ${G.badges.size} / ${G.world.gyms.length}`, 'good'); return; }
  const done = r.defeated && r.kind !== 'kid';
  G.ui.toast(`${r.name}: “${r.lines ? r.line(done ? 'after' : 'greet') : done ? pickLine('after', r.d.seed + G.playTime | 0) : pickLine('greet', r.d.seed)}”`, done ? '' : 'bonus');
}
// castles, forts, villages and bunkers (v1.14): a banner and a few coins the first time you walk into each one
const SITE_HELLO = {
  castle: 'A castle to explore! Climb the towers and find the treasure room at the top of the keep',
  fort: 'Climb the watchtowers and look for supplies in the bunkhouse',
  hamlet: 'Peek inside the cottages: the villagers left a few treats for you',
  bunker: 'Go down the steps. Nothing can hurt you in a bunker, not even a Mega Nuke!',
};
function checkSites(dt) {
  G._siteT = (G._siteT || 0) - dt; if (G._siteT > 0) return; G._siteT = 0.6;
  const w = G.world, P = G.player.pos; if (!w || !w.sites || G.state !== 'play') return;
  for (const A of w.sites) {
    if (A.site.found) continue; const [u, v] = arenaLocal(A, P.x, P.z);
    if (Math.abs(u) > A.HU + 1 || Math.abs(v) > A.HV + 1 || P.y > A.fy + 30) continue;
    A.site.found = true; G.ui.banner(A.site.k === 'bunker' ? 'You found a bunker!' : A.name, SITE_HELLO[A.site.k] || '', 4200); G.audio.sfx('fanfare'); G.addCoins(10); save();
  }
}
// special NPC hooks: during the championship Jesse and Elea stand beside Tata
function wireNPCs() {
  const t = G.rangers.byId(300), j = G.rangers.byId(301), e = G.rangers.byId(302), A = G.world.grand; if (!t || !A) return;
  t.onStart = () => { j.moveTo(A.side[0], A.yaw); e.moveTo(A.side[1], A.yaw); };
  t.onEnd = () => { j.goHome(); e.goHome(); };
  t.onSwap = (who) => { const n = who === 'Jesse' ? j : who === 'Elea' ? e : t; n.waveT = 1.8; };
}
const ITEM_NAME = (k) => (ITEMS[k] ? ITEMS[k].name : k);
G.trainerWon = async (r) => {
  const firstWin = !r.defeated; r.defeated = r.kind !== 'friend' && r.kind !== 'folk';
  if (r.kind === 'friend' || r.kind === 'folk') { r.beatDay = G.dayCount; G.friendDays[r.id] = G.dayCount; }
  for (const [k, n] of Object.entries(r.reward || {})) if (n > 0) { G.inv.add(k, n); G.ui.toast(`+${n} ${ITEM_NAME(k)}`, 'bonus', itemIcon(k)); }
  G.addCoins({ leader: 120, tata: 300, magmaw: 300, frostbeard: 300, god: r.d && r.d.key === 'zeus' ? 300 : 100, egod: r.d && r.d.key === 'ra' ? 300 : 100, queen: 50, explorer: 40, captain: 60, ekid: 20, knight: 60, warden: 60, goblin: 80, santa: 50, chief: 50, friend: 25, folk: 20, kid: 20, vkid: 20 }[r.kind] || 30);
  if (r.kind === 'leader') {
    const fresh = !G.badges.has(r.type); G.badges.add(r.type); const Gm = GYMS[r.type];
    G.audio.sfx('fanfare'); G.ui.badgeCard(r.type, Gm.badge, `${Gm.gym} · Gym Leader ${Gm.leader}`, `Badges: ${G.badges.size} / ${G.world.gyms.length}`);
    for (let i = 0; i < 5; i++) setTimeout(() => G.vfx.burst('success', tmpV.set(G.player.pos.x + rand(-2, 2), G.player.pos.y + 2.5, G.player.pos.z + rand(-2, 2)), 26, { speed: 0.9 }), i * 220);
    await wait(3200);
    if (fresh && G.badges.size >= G.world.gyms.length) G.ui.hint('All badges collected! Return to the Grand Arena near camp to challenge Champion Tata.', 9000);
    for (const n of G.rangers.list) n.refreshTeam();
  } else if (r.kind === 'magmaw') {
    G.lavaHero = true; G.audio.sfx('fanfare');
    G.ui.badgeCard('hero_medal', 'Hero of the Lava Kingdom!', 'You beat Lord Magmaw and his Ember Knights', 'A legendary firebird has been seen above the volcano…');
    for (let i = 0; i < 9; i++) setTimeout(() => G.vfx.burst('success', tmpV.set(G.player.pos.x + rand(-3, 3), G.player.pos.y + 3, G.player.pos.z + rand(-3, 3)), 30, { speed: 1 }), i * 200);
    await wait(3600); G.ui.hint('Ignaroc, the legendary firebird, now soars around the top of the volcano. Bring Prism Orbs!', 9000);
  } else if (r.kind === 'frostbeard') {
    G.norseHero = true; G.audio.sfx('fanfare');
    G.ui.badgeCard('rune_medal', 'Hero of Runeheim!', 'You beat King Frostbeard and his Rune Wardens', 'He gives you 3 Golden Apples and 2 Restore Potions!'); G.inv.add('golden_apple', 3); G.inv.add('restore_potion', 2);
    for (let i = 0; i < 9; i++) setTimeout(() => G.vfx.burst('success', tmpV.set(G.player.pos.x + rand(-3, 3), G.player.pos.y + 3, G.player.pos.z + rand(-3, 3)), 30, { speed: 1 }), i * 200);
    await wait(3600); G.ui.hint(G.pets && G.pets.dragon ? 'King Frostbeard whispers: the wild dragons guard a legendary sword, Dragonfang, on the highest peak of Runeheim…' : 'King Frostbeard whispers: a dragon egg waits in a nest at the very top of the World Tree…', 9000);
  } else if (r.kind === 'god') {
    const key = r.d.key; const gift = { hermes: 'winged_sandals', athena: 'owl_charm', poseidon: 'trident', zeus: 'thunderbolt' }[key]; G.inv.assign && G.inv.assign(gift); G.audio.sfx('fanfare');
    const what = { hermes: 'Winged Sandals: keep them in your bag to run faster and jump higher!', athena: 'Owl Charm: your Capture Orbs catch Voxlings more easily!', poseidon: 'Trident: a mighty spear with the power of the sea. It never breaks!', zeus: 'Thunderbolt: click to call down lightning! It never breaks.' }[key];
    G.ui.badgeCard(key === 'zeus' ? 'laurel' : gift, key === 'zeus' ? 'Hero of Olympus!' : `${r.short} gave you a gift!`, what, key === 'zeus' ? 'You beat all the gods of Olympus!' : `Gods beaten: ${3 - r.godsLeft} / 3${r.godsLeft ? '' : ' · Zeus is waiting for you!'}`);
    if (key === 'zeus') { G.olympusHero = true; for (let i = 0; i < 12; i++) setTimeout(() => { G.combat.zap(tmpV.set(G.player.pos.x + rand(-8, 8), G.player.pos.y + 20, G.player.pos.z + rand(-8, 8)).clone(), tmpV.set(G.player.pos.x + rand(-8, 8), G.player.pos.y, G.player.pos.z + rand(-8, 8)).clone()); }, i * 180); }
    save();
  } else if (r.kind === 'egod') {
    const key = r.d.key; const gift = { anubis: 'ankh', bastet: 'cat_charm', thoth: 'thoth_scroll', ra: 'sun_disc' }[key]; G.audio.sfx('fanfare');
    const what = { anubis: 'Ankh of Life: keep it in your bag and your hearts slowly fill up by themselves!', bastet: 'Nine Lives Charm: once a day it saves you from being knocked out!', thoth: 'Scroll of Thoth: your Voxlings earn half as much XP again!', ra: 'Sun Disc: use it at night and the sun rises straight away!' }[key];
    G.ui.badgeCard(key === 'ra' ? 'pharaoh_crown' : gift, key === 'ra' ? 'Hero of Sunsand!' : `${r.short} gave you a gift!`, what, key === 'ra' ? 'You beat all the gods of Egypt!' : `Gods beaten: ${3 - r.egodsLeft} / 3${r.egodsLeft ? '' : ' · Ra is waiting for you!'}`);
    if (key === 'ra') { G.egyptHero = true; for (let i = 0; i < 10; i++) setTimeout(() => { G.vfx.burst('success', tmpV.set(G.player.pos.x + rand(-4, 4), G.player.pos.y + 3 + rand(0, 3), G.player.pos.z + rand(-4, 4)), 30, { speed: 1 }); if (i % 3 === 0 && G.lights) G.lights.flash(G.player.pos.x, G.player.pos.y + 5, G.player.pos.z, 0xffd070, 6, 30, 0.5); }, i * 200); await wait(3600); G.ui.hint('A legendary sun falcon, Solarion, has been seen over the Red Cliffs… bring Prism Orbs!', 9000); }
    save();
  } else if (r.kind === 'warden') {
    G.ui.banner(`${r.name} defeated!`, 'Rune Warden', 2600);
    const left = G.rangers.list.filter((k) => k.kind === 'warden' && !k.defeated).length;
    G.ui.toast(left ? `${left} Rune Warden${left > 1 ? 's' : ''} left to beat` : 'All three Rune Wardens are beaten! King Frostbeard awaits in his hall in the clouds.', 'bonus');
  } else if (r.kind === 'knight') {
    G.ui.banner(`${r.name} defeated!`, 'Ember Knight', 2600);
    const left = G.rangers.list.filter((k) => k.kind === 'knight' && !k.defeated).length;
    G.ui.toast(left ? `${left} Ember Knight${left > 1 ? 's' : ''} left to beat` : 'All three Ember Knights are beaten! Lord Magmaw awaits on his throne.', 'bonus');
  } else if (r.kind === 'tata') {
    G.champion = true; G.inv.add('crown', 1); G.audio.sfx('fanfare');
    G.ui.badgeCard('crown', 'Champion!', 'You beat Tata, Jesse and Elea', 'The island has a new Champion');
    for (let i = 0; i < 9; i++) setTimeout(() => G.vfx.burst('success', tmpV.set(G.player.pos.x + rand(-3, 3), G.player.pos.y + 3, G.player.pos.z + rand(-3, 3)), 30, { speed: 1 }), i * 200);
    await wait(3600);
  } else {
    G.ui.banner(r.kind === 'friend' || r.kind === 'folk' ? `${r.short} had a great battle!` : r.kind === 'kid' || r.kind === 'vkid' ? `${r.short} is impressed!` : r.kind === 'goblin' ? 'Frostnip defeated!' : r.kind === 'santa' ? 'Ho ho ho!' : r.kind === 'chief' ? 'Skål! What a battle!' : 'Trainer defeated!', r.name, 2600);
    if (r.kind === 'kid' || r.kind === 'vkid') r.refreshTeam();
  }
  if (!firstWin && r.kind === 'kid') { /* rematch rewards are smaller (handled by refreshTeam) */ }
};
function commonKeys() {
  const P = G.player, inv = G.inv;
  if (hit('KeyV') && !(G.riding && G.riding.isRide)) toggleView();
  const gun = G.riding && G.riding.def && G.riding.def.use; if (gun) { for (let i = 0; i < 3; i++) if (hit('Digit' + (i + 1))) G.trick(i); if (input.wheel && G.riding.def.ammo) G.trick(((G.riding.am || 0) + (input.wheel > 0 ? 1 : 2)) % 3); } else if (!(G.riding && G.riding.type === 'dragon')) for (let i = 0; i < 9; i++) if (hit('Digit' + (i + 1))) { inv.sel = i; G.ui.showItemName(); }
  if (input.wheel && !gun) { inv.sel = (inv.sel + (input.wheel > 0 ? 1 : -1) + 9) % 9; G.ui.showItemName(); }
  for (const [k, t] of HUB_KEYS) if (hit(k)) { openMenu('hub', t); return true; }
  if (hit('Escape') && !input.locked) { openPause(); return true; }
  if (hit('KeyH') && G.pets) G.pets.cycleMode(G.pets.hera);
  if (hit('KeyR') && G.pets && G.pets.dragon) G.pets.cycleMode(G.pets.dragon);
  if (hit('KeyT') && G.net.active) { openMenu('chat'); return true; }
  return false;
}
// on a ride of the park, on the train: look around, hands up, change the camera, jump off
function rideControls(dt) {
  const cam = G.player.camMode; if (commonKeys()) return; G.player.camMode = cam; outline.visible = false; crack.visible = false; G.ui.breakbar(0); mining.active = false; G.ui.crosshair(null); G.rides.control(dt);
}
// in a vehicle: drive or fly, and you can still fire blasters and rockets
function ridingControls(dt) {
  if (commonKeys()) return; { const q = G.riding.race || G.riding.tf || G.riding.ship || G.riding.rail ? G.game() : null; if (q && hit('KeyE')) { q.key(); return; } } /* (a race or a battle asks before it stops) */
  if (G.riding.type === 'dragon') dragonKeys(G.riding); G.vehicles.control(dt); if (!G.riding) return;
  outline.visible = false; crack.visible = false; G.ui.breakbar(0); mining.active = false; G.ui.crosshair(null);
  const v = G.riding; G.combat.bombSight(v, dt);
  if (v.type === 'heli') { G.combat.stopFlame(); G.combat.heliGun(v, dt, input.btn[0] || input.vGun); if (input.clicked[2] || input.vRocket) G.combat.heliRocket(v); }
  else if (v.def && v.def.use) { G.combat.stopFlame(); v.def.use(v, dt, { a: input.clicked[0] || input.vGun, ah: input.btn[0] || input.vGun, b: input.clicked[2], bh: input.btn[2] || input.mineHold, c: hit('Space') }); if (G.riding !== v) { G.ui.prompt([]); return; } }
  else if (v.type === 'jet' || v.type === 'balloon') { G.combat.stopFlame(); if (v.type === 'jet' && (input.clicked[0] || input.clicked[2])) { v.smoke = !v.smoke; G.audio.sfx('click'); G.ui.trickName(v.smoke ? 'Coloured smoke' : 'No smoke'); } }
  else if (v.type === 'plane') { G.combat.stopFlame(); if (input.clicked[0] || input.clicked[2] || input.vBomb) G.combat.dropBomb(v); }
  else if (v.type === 'dragon') { G.combat.stopFlame(); const a = G.combat.aim(60); v.breathe(dt, input.btn[0] || input.vGun, a.point); if (input.clicked[2] || input.vRocket) v.shoot(G.combat.aim(90).point, true); }
  else { const sel = G.inv.selected(); const wd = sel && G.inv.count(sel) > 0 ? WEAPONS[sel] : null; if (wd && wd.kind !== 'melee') G.combat.handle(sel, dt, { click: input.clicked[0] || input.clicked[2], held: input.btn[0] || input.btn[2] || input.fireHold }); else { G.combat.stopFlame(); if (sel === 'fishing_rod' && G.inv.count(sel) > 0 && v.def && v.def.water && (input.clicked[0] || input.clicked[2])) G.fishing.click(); } }
  input.vRocket = false; input.vBomb = false;
  if ((v.race || v.tf || v.ship || v.rail) && G.game()) G.ui.prompt(G.game().riding()); else if (v.def && (v.def.follow || v.def.use || v.type === 'glider') && !(Math.abs(v.speed) < 2 && v.onGround) && G.playTime > (G.mountHint || 0)) G.ui.prompt([]); /* (once you are on your way the picture is yours) */
  else G.ui.prompt(v.type === 'dragon' ? (v.onGround || (v.speed < 3 && v.alt < 14) || G.playTime < (G.mountHint || 0) ? [['E', `Climb off ${v.name}`]] : []) : v.isAnimal ? [['E', `Hop off the ${v.type}`]] : v.type === 'cannon' || v.type === 'bombard' ? [['E', 'Step back']] : v.type === 'elephant' ? (v.rental ? [['E', 'Climb down']] : [['E', 'Climb down'], ['G', 'Pack it up']]) : v.type === 'catapult' ? [['E', 'Climb out']] : !v.onGround && v.def && !v.def.water && v.type !== 'kart' && v.type !== 'tank' ? [['E', 'Jump out!']] : v.rental ? [['E', 'Get out']] : [['E', 'Get out'], ['G', 'Pack it up']]);
}
// 1, 2, 3: its tricks. Tapping left or right twice: a barrel roll
let rollK = '', rollT = 0;
function dragonKeys(d) {
  if (hit('KeyF')) G.claws.press(d);
  for (let i = 0; i < 3; i++) if (hit('Digit' + (i + 1))) G.tricks.use(d, i); const now = performance.now(); for (const [k, k2, dir] of [['KeyA', 'ArrowLeft', -1], ['KeyD', 'ArrowRight', 1]]) if (hit(k) || hit(k2)) { if (rollK === k && now - rollT < 320) { d.roll360(dir); rollK = ''; } else { rollK = k; rollT = now; } }
}
G.trick = (i) => { const d = G.riding; if (G.state === 'play' && d && d.def && d.def.ammo && d.def.ammo[i]) { if (d.am !== i) { d.am = i; G.audio.sfx('clunk'); } G.ui.trickName(d.def.ammo[i].name); return; } if (G.state !== 'play' || !d || d.type !== 'dragon') return; if (i === 'claw') G.claws.press(d); else if (i === 'roll') d.roll360(input.joyX < -0.15 ? -1 : 1); else G.tricks.use(d, i); };
function playControls(dt) {
  const P = G.player, inv = G.inv;
  if (commonKeys()) return; if (hit('KeyZ') && G.dragons) G.dragons.whistle();
  if (hit('KeyQ')) { if (G.companion) { G.vfx.burst('sparkle', G.companion.center(new THREE.Vector3()), 16); G.companionOut = false; removeCompanion(); G.ui.toast('Partner recalled'); } else { G.companionOut = true; respawnCompanion(); if (G.companion) G.ui.toast(`Go, ${G.companion.name}!`); } }
  if (G.companion && G.companion.mon) { G.companion.mon.hp = Math.min(G.companion.mon.hp, monStats(G.companion.mon).hp); }
  // slow natural regen out of battle
  G._regenT = (G._regenT || 0) + dt; if (G._regenT > 4) { G._regenT = 0; for (const m of G.team) { const mx = monStats(m).hp; if (m.hp > 0 && m.hp < mx) m.hp = Math.min(mx, m.hp + Math.ceil(mx * 0.02)); } }
  const active = input.locked || input.dragLook || input.touch;
  const bt = blockTarget(); let ct = creatureTarget(), rg = G.rangers.near(P.pos, 5.5);
  /* somebody stands right in front of you and the Voxling is behind them, or somewhere far off: it is the person you mean */
  if (ct && rg) { const dx = rg.pos.x - P.pos.x, dz = rg.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; if ((-dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d > 0.8 && d < Math.hypot(ct.pos.x - P.pos.x, ct.pos.z - P.pos.z)) ct = null; }
  curBT = bt; curCT = ct; G.curBT = bt;
  G.ui.crosshair(ct);
  if (bt && !ct) { outline.visible = true; outline.position.set(bt.x + 0.5, bt.y + 0.5, bt.z + 0.5); } else outline.visible = false;
  /* somebody stands next to the thing you came to use (a ride's gate, the castle's horn, a hay cart …): E is for the thing, unless you walk up to them and look at them */
  if (rg && !ct) {
    const at = (p) => { const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz) || 1; return [d, (-dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d]; }, [d, f] = at(rg.pos);
    if ((G.rides && G.rides.near(P.pos)) || (G.drac && G.drac.prompt(P.pos).length) || (G.coasterKit && G.coasterKit.prompt(P.pos).length)) { if (d > 3.4 || f < 0.82) rg = null; }
    else { const a = G.animals && !G.riding ? G.animals.near(P.pos, 2.6) : null; if (a) { const [e, k] = at(a.pos), ride = a.call || a.action()[0] === 'ride' || a.action()[0] === 'feed'; if (k > 0.5 && e < d + 1 && (ride ? k >= f || d > 3.4 : f < 0.7)) rg = null; } }
  }
  curRanger = rg;
  /* E is for the person in front of you, or for the crate you are looking at, and not for the dragon or the kart that happens to stand beside you (look straight at those) */
  const special = bt && (isCrate(bt.b) || bt.b === B.ORB_SHRINE || bt.b === B.BERRY_BUSH || (G.farm && G.farm.isRipe(bt))); G.eFor = rg && (!ct || facing(rg)) && facing(rg, 3.8, 0.8) ? 'person' : special ? 'block' : '';
  // friends stay clear of the spot you're building on, and of whatever you're talking to or using
  { const sk = inv.selected(); G.buildCell = bt && sk && sk.startsWith('b:') && inv.count(sk) > 0 ? { x: bt.x + bt.nx, y: bt.y + bt.ny, z: bt.z + bt.nz } : null; G.focusOther = !!(ct || rg || (bt && (isCrate(bt.b) || bt.b === B.ORB_SHRINE || bt.b === B.BERRY_BUSH || bt.b === B.TNT))); }
  interactPrompt(bt, ct, rg);
  if (hit('F3')) G.setSetting('fps', !G.settings.fps);
  if (G.armor.suit) {
    if (hit('KeyX')) G.armor.toggleFly();
    if (hit('Space') && !G.armor.flying) { const now = performance.now(); if (now - G.armor.lastJump < 330) { G.armor.takeOff(); G.armor.lastJump = 0; } else G.armor.lastJump = now; }
  }
  if (hit('KeyE')) { const talk = rg && (!ct || facing(rg)) ? rg : null; if (!talk && G.rides && G.rides.boardNear()) return; if (!talk && G.drac && G.drac.interact(P.pos)) return; if (!talk && G.coasterKit && G.coasterKit.interact(P.pos, 'E')) return; if (!talk && G.warIsle && G.warIsle.interact(P.pos)) return; if (!talk && G.games.some((q) => q.interact(P.pos))) return; if (G.dragons && G.dragons.interact(P.pos)) return; if (G.tomb && G.tomb.interact(P.pos)) return; if (G.beachClub && !talk && G.beachClub.interact(P.pos)) return; if (G.lifts && G.lifts.interact(P.pos)) return; const v = parked(3.4); if (v) { G.vehicles.mount(v); return; } if (talk) talkRanger(talk); else doInteract(bt); }
  if (hit('KeyG')) { if (G.coasterKit && G.coasterKit.interact(P.pos, 'G')) return; const v = G.vehicles.near(P.pos, 3.6); if (v) G.vehicles.packUp(v); }
  if (hit('KeyF')) {
    if (!ct && G.eFor !== 'person' && G.dragons && G.dragons.stroke(P.pos)) { /* a stroke, or something tasty */ }
    else if (!ct && !rg && G.pvp && G.pvp.interact(P.pos)) { /* challenge a friend */ }
    else if (!ct && !rg && G.army && G.army.interact(P.pos, 'F')) { /* whose side are you on? */ }
    else if (!ct && !rg && G.games.some((q) => q.other && q.other(P.pos))) { /* the second thing you can do here */ }
    else if (ct) { if (G.team.some((m) => m.hp > 0)) { G.battle.start(ct); return; } else G.ui.toast('Your team needs rest first', 'fail'); }
    else if (rg) { if (rg.kind === 'magmaw' && rg.locked) { G.ui.toast(`Beat the three Ember Knights first (${3 - rg.knightsLeft}/3)`, 'fail'); } else if (rg.kind === 'frostbeard' && rg.locked) { G.ui.toast(`Beat the three Rune Wardens first (${3 - rg.wardensLeft}/3)`, 'fail'); } else if (rg.kind === 'god' && rg.locked) { G.ui.toast(`Beat Hermes, Athena and Poseidon first (${3 - rg.godsLeft}/3)`, 'fail'); } else if (rg.kind === 'egod' && rg.locked) { G.ui.toast(`Beat Anubis, Bastet and Thoth first (${3 - rg.egodsLeft}/3)`, 'fail'); } else if (rg.kind === 'tata' && rg.locked) { G.ui.toast(`Earn all ${G.world.gyms.length} Gym Badges to challenge the Champions (${G.badges.size}/${G.world.gyms.length})`, 'fail'); } else if (rg.canBattle) { if (G.team.some((m) => m.hp > 0)) { G.battle.startTrainer(rg); return; } G.ui.toast('Your team needs rest first', 'fail'); } }
  }
  if (!active) { mining.active = false; crack.visible = false; G.ui.breakbar(0); return; }
  const sel = inv.selected();
  const throwable = sel === 'orb' || sel === 'prism' || sel === 'berry';
  const lmbClick = input.dragLook ? input.released[0] && !input._dragged : input.clicked[0];
  const rmbClick = input.clicked[2];
  const owned = sel && inv.count(sel) > 0; const wd = owned ? WEAPONS[sel] : null; const gun = wd && wd.kind !== 'melee';
  // in a duel, a click (or the Mine button) right in front of your friend bonks them instead of mining
  const press = lmbClick || (input.mineHold && !G._mineWas); G._mineWas = input.mineHold;
  if (G.pvp && G.pvp.duel && press && !gun && G.pvp.bonk(wd)) { mining.active = false; crack.visible = false; G.ui.breakbar(0); return; }
  if (wd) G.combat.handle(sel, dt, { click: wd.kind === 'melee' ? lmbClick : lmbClick || rmbClick, held: gun && ((input.btn[0] && !(input.dragLook && input._dragged)) || input.btn[2] || input.fireHold) });
  else G.combat.stopFlame();
  if (G.lights) { if (owned && sel === 'sun_staff' && G.sky.isNight) { const h = handFrom(); G.lights.setExtra('sunstaff', h.x, h.y + 0.4, h.z, 0xffc860, 2.6, 11); if (Math.random() < dt * 5) G.vfx.glow.add(h.x + rand(-0.15, 0.15), h.y + 0.35, h.z + rand(-0.15, 0.15), 0, rand(0.2, 0.5), 0, rand(0.4, 0.7), 0.06, 3, 2.2, 0.6, 0, 1); } else G.lights.clearExtra('sunstaff'); }
  if (gun) { /* blasters, flames and rockets don't mine or place */ }
  else if (owned && (sel === 'dragon_egg' || sel.startsWith('egg_')) && rmbClick) { G.dragons && G.dragons.placeEgg(bt, sel); }
  else if (owned && ITEMS[sel] && ITEMS[sel].seed && rmbClick && G.farm && G.farm.canPlant(sel, bt)) { G.farm.plant(sel, bt); }
  else if (owned && ITEMS[sel] && ITEMS[sel].seed && rmbClick && !USABLE.has(sel)) { G.ui.toast('Plant it on top of grass or dirt', 'fail'); }
  else if (owned && sel === 'kit_bridge' && rmbClick) { G.bridges && G.bridges.build(); }
  else if (owned && ITEMS[sel] && ITEMS[sel].kit && rmbClick) { G.homes && G.homes.place(sel, bt); }
  else if (owned && sel === 'fishing_rod' && (rmbClick || lmbClick)) { G.fishing.click(); }
  else if (owned && ITEMS[sel] && ITEMS[sel].vehicle && rmbClick) { G.vehicles.place(sel, bt); }
  else if (owned && sel === 'firework' && (rmbClick || lmbClick)) { G.combat.firework(); }
  else if (throwable && (rmbClick || lmbClick)) {
    if (sel === 'berry') useBerry(ct, bt); else throwItem(sel, ct, bt);
    G.player.heldSwing = 1;
  } else if (USABLE.has(sel) && rmbClick) { useItem(sel); G.player.heldSwing = 1; } else if (!throwable && rmbClick && bt && sel && sel.startsWith('b:') && inv.count(sel) > 0) {
    placeBlock(bt, sel);
  } else if (!throwable && rmbClick && bt && (isCrate(bt.b) || bt.b === B.BERRY_BUSH)) doInteract(bt);
  // mining (hold LMB with non-throwable)
  const holding = (input.btn[0] && !throwable && !gun && sel !== 'firework' && sel !== 'fishing_rod' && !(input.dragLook && input._dragged)) || input.mineHold;
  if (holding && bt && G.drac && G.drac.guarded(bt.x, bt.y, bt.z) && !isCrate(bt.b)) { if (!(wd && wd.kind === 'melee')) G.drac.guardMsg(); mining.active = false; crack.visible = false; G.ui.breakbar(0); }
  else if (holding && bt && BLOCKS[bt.b].hardness >= 0) {
    if (!mining.active || mining.x !== bt.x || mining.y !== bt.y || mining.z !== bt.z) { mining.active = true; mining.x = bt.x; mining.y = bt.y; mining.z = bt.z; mining.t = 0; const tool = TOOL_OF(sel); const d = BLOCKS[bt.b]; const stoneLike = d.sound === 'stone' || d.sound === 'glass'; let need = d.hardness * 0.85 / (tool ? (stoneLike ? tool.tool : Math.sqrt(tool.tool)) : 1); if (d.needTier && (tool?.tier || 0) < d.needTier) need *= 2.5; mining.need = Math.max(0.05, need); mining.hitT = 0; }
    mining.t += dt; mining.hitT -= dt;
    if (mining.hitT < 0) { mining.hitT = 0.22; G.audio.hitBlock(BLOCKS[bt.b].sound); G.player.throwT = 0.3; G.player.heldSwing = 1; if (BLOCKS[bt.b].kind !== 'cross') G.vfx.burst('block', new THREE.Vector3(bt.x, bt.y, bt.z), 2, { color: G.blockColor[bt.b] }); }
    const k = mining.t / mining.need;
    crack.visible = k > 0.05 && BLOCKS[bt.b].kind !== 'cross'; crack.position.set(bt.x + 0.5, bt.y + 0.5, bt.z + 0.5); crackMat.uniforms.uLayer.value = TEX_INDEX['crack' + Math.min(7, Math.floor(k * 8))];
    G.ui.breakbar(BLOCKS[bt.b].kind === 'cross' ? 0 : k);
    if (k >= 1) { breakBlock(bt); mining.active = false; crack.visible = false; G.ui.breakbar(0); if (TOOL_OF(sel) || (WEAPONS[sel] && WEAPONS[sel].kind === 'melee')) inv.wearOut(sel); }
  } else { mining.active = false; crack.visible = false; G.ui.breakbar(0); }
}

function buildPlates() {
  const out = []; const cam = G.camera; const camDir = cam.getWorldDirection(new THREE.Vector3()); const sel = G.inv.selected();
  if (!G.game()) for (const c of G.spawner.list) {
    if (!c.root.visible || (!c.wild && G.state !== 'battle')) continue;
    const pos = new THREE.Vector3(c.pos.x, c.pos.y + c.height + 0.35, c.pos.z); const to = pos.clone().sub(cam.position); const d = to.length();
    if (d > 28 || to.dot(camDir) < 0) continue;
    if (c.wild && d < 26) G.journal.see(c.sp.id);
    const targeted = c === curCT; const near = d < 7;
    let alert = '';
    if (c.happyT > 0 || c.calm > 0) alert = '<div class="alert h">♥</div>';
    else if (c.noticed) alert = '<div class="alert x">!</div>';
    else if (c.awareness > 0.25) alert = '<div class="alert q">?</div>';
    if (G.state === 'battle') continue;
    if (!targeted && !near && !alert) continue;
    let card = '';
    if (targeted || near) {
      const f = c.hp / c.maxHp; const caught = G.journal.caught.has(c.sp.id);
      let chance = '';
      if (targeted && (sel === 'orb' || sel === 'prism')) chance = `<div class="chance">🔴 ${Math.round(G.capture.chance(c, sel, !c.noticed && c.awareness < 0.6) * 100)}%</div>`;
      card = `<div class="card">${c.radiant ? '<span class="star">✦</span>' : ''}${caught ? '<span class="caught"></span>' : ''}${c.sp.name}<span class="lv">Lv ${c.level}</span></div>${f < 1 ? `<div class="${f < 0.25 ? 'hp low' : f < 0.5 ? 'hp mid' : 'hp'}" style="width:80px"><div style="width:${f * 100}%"></div></div>` : ''}${chance}`;
    }
    out.push({ pos, html: alert + card, pr: targeted ? 0.5 : alert ? 1.5 : 3 });
  }
  const free = !G.game(); /* (nothing but the road, the others and your friends while you race or fight) */
  if (G.state === 'play') {
    if (free) for (const r of G.rangers.list) {
      if (!r.root.visible || G.people.has(r)) continue;
      const pos = new THREE.Vector3(r.pos.x, r.pos.y + r.height * 1.12 + 0.2, r.pos.z); const to = pos.clone().sub(cam.position); const d = to.length();
      if (d > 30 || to.dot(camDir) < 0) continue;
      const near = r === curRanger || d < 9; const big = r.kind === 'leader' || r.kind === 'tata' || r.boss;
      const col = r.type ? GYM_COLOR[r.type] : r.kind === 'tata' ? '#ffcf4a' : r.kind === 'santa' ? '#ff5f6d' : r.kind === 'goblin' ? '#8fe8ff' : r.kind === 'kid' ? '#4ff0d8' : r.kind === 'friend' ? '#7dffb2' : r.kind === 'folk' ? '#ffd24a' : r.kind === 'magmaw' ? '#ff5a1a' : r.kind === 'knight' ? '#ff9a5a' : r.kind === 'frostbeard' ? '#7ff6ff' : r.kind === 'god' || r.kind === 'egod' ? '#ffe28a' : r.kind === 'queen' ? '#3ad8c8' : r.kind === 'captain' ? '#5ac8ff' : r.kind === 'explorer' || r.kind === 'ekid' ? '#ffcf4a' : r.kind === 'warden' ? '#9ad8ff' : r.kind === 'chief' ? '#ffd24a' : r.kind === 'vkid' ? '#4ff0d8' : r.kind === 'digby' ? '#ffb43a' : r.kind === 'granny' ? '#9ad8ff' : 'rgba(255,95,109,.6)';
      const sub = r.kind === 'folk' ? (G.folk && G.folk.wants(r.d.key) ? 'Has something for you' : r.canBattle ? `Team Lv ~${r.level}` : '') : r.kind === 'magmaw' ? (r.defeated ? '✓ Defeated' : r.locked ? `Beat his knights (${3 - r.knightsLeft}/3)` : 'Ready to battle!') : r.kind === 'frostbeard' ? (r.defeated ? '✓ Defeated' : r.locked ? `Beat his wardens (${3 - r.wardensLeft}/3)` : 'Ready to battle!') : r.kind === 'god' ? (r.defeated ? '✓ Gift received' : r.locked ? `Beat the other gods (${3 - r.godsLeft}/3)` : 'Ready to battle!') : r.kind === 'egod' ? (r.defeated ? '✓ Gift received' : r.locked ? `Beat the other gods (${3 - r.egodsLeft}/3)` : 'Ready to battle!') : r.kind === 'queen' ? (G.queenDay !== G.dayCount ? '🧺 Basket waiting' : r.defeated ? 'Queen of Sunsand' : `Team Lv ~${r.level}`) : r.kind === 'digby' ? (G.dino && !G.dino.rex ? `🦴 Fossils ${G.dino.fossils | 0}/5` : r.defeated ? 'Dino explorer' : `Team Lv ~${r.level}`) : r.kind === 'granny' ? (G.dino && G.dino.cocoaDay !== (G.dayCount | 0) ? '☕ Hot cocoa ready' : r.defeated ? 'Igloo village' : `Team Lv ~${r.level}`) : r.kind === 'chief' ? (G.feastDay !== G.dayCount ? '🍯 Feast waiting' : r.defeated ? 'Village chief' : `Team Lv ~${r.level}`) : r.kind === 'vkid' ? `Team Lv ~${r.level}` : r.kind === 'leader' ? (r.defeated ? '✓ Badge earned' : `${GYMS[r.type].gym} · Lv ~${r.level}`) : r.kind === 'tata' ? (r.defeated ? '✓ You are Champion' : r.locked ? `Needs ${G.world.gyms.length} badges` : 'Ready to battle!') : r.kind === 'santa' ? (G.santaDay !== G.dayCount ? '🎁 Present waiting' : 'Merry Christmas!') : r.kind === 'kid' ? `Team Lv ~${r.level}` : r.kind === 'friend' ? (r.d.key === 'harriet' ? '🧁 Baking · 🫖 Tea' : r.d.key === 'ted' ? (r.canBattle ? `🏁 Ring Dash · Lv ~${r.level}` : '🏁 Ring Dash') : r.d.key === 'noah' ? (r.canBattle ? `🙈 Games · Lv ~${r.level}` : '🙈 Hide and seek · 🗺️') : r.canBattle ? `Team Lv ~${r.level}` : 'Rematch tomorrow') : r.defeated ? '✓ Defeated' : `Team Lv ~${r.level}`;
      const icon = r.canBattle && r.kind !== 'santa' && !((r.kind === 'tata' || r.boss) && r.locked) ? `<div class="alert x">${big ? '★' : '⚔'}</div>` : '';
      out.push({ pos, html: `${icon}${near || big ? `<div class="card" style="border-color:${col}">${r.name}${sub ? `<span class="lv">${sub}</span>` : ''}</div>` : ''}`, pr: r === curRanger ? 0.6 : near ? 2 : 3.6 });
    }
    if (free) for (const A of G.world.arenas) {
      if (!A.gate) continue; const pos = new THREE.Vector3(A.gate.x, A.gate.y, A.gate.z); const to = pos.clone().sub(cam.position); const d = to.length();
      if (d > 48 || d < 6 || to.dot(camDir) < 0) continue;
      let html = '';
      if (A.type) { const Gm = GYMS[A.type]; const got = G.badges.has(A.type); html = `<div class="card" style="border-color:${GYM_COLOR[A.type]};font-size:var(--s2)"><img src="${itemIcon('badge_' + A.type)}" style="width:22px;height:22px;${got ? '' : 'filter:grayscale(1) brightness(.6)'}">${Gm.gym}<span class="lv">${got ? 'Badge earned' : 'Leader ' + Gm.leader}</span></div>`; }
      else if (A.theme === 'grand') html = `<div class="card" style="border-color:#ffcf4a;font-size:var(--s2)"><img src="${itemIcon('crown')}" style="width:22px;height:22px">Grand Arena<span class="lv">Champion Tata</span></div>`;
      else if (A.theme === 'village') html = `<div class="card" style="border-color:#ff5f6d">Santa's Workshop</div>`;
      else if (A.theme === 'goblin') html = `<div class="card" style="border-color:#8fe8ff">Frostnip's Hideout</div>`;
      else if (A.theme === 'fortress') html = `<div class="card" style="border-color:#ff5a1a;font-size:var(--s2)"><img src="${itemIcon('hero_medal')}" style="width:22px;height:22px;${G.lavaHero ? '' : 'filter:grayscale(1) brightness(.7)'}">Magmaw's Fortress<span class="lv">${G.lavaHero ? 'Hero of the Lava Kingdom' : 'Lord Magmaw'}</span></div>`;
      else if (A.theme === 'skyhall') html = `<div class="card" style="border-color:#7ff6ff;font-size:var(--s2)"><img src="${itemIcon('rune_medal')}" style="width:22px;height:22px;${G.norseHero ? '' : 'filter:grayscale(1) brightness(.7)'}">Frostbeard's Hall<span class="lv">${G.norseHero ? 'Hero of Runeheim' : 'King Frostbeard'}</span></div>`;
      else if (A.theme === 'village_n') html = `<div class="card" style="border-color:#ffd24a">Runeheim Village<span class="lv">Chief Sigrun</span></div>`;
      if (html) out.push({ pos, html, pr: 4 });
    }
    for (const q of G.games) if ((q.busy || q.show) && q.hud && q.hud.plates) q.hud.plates(out, cam, camDir, THREE.Vector3);
    if (!G.riding) for (const q of G.spots || []) { const pos = new THREE.Vector3(q.x, q.y, q.z), to = pos.clone().sub(cam.position), d = to.length(); if (d > 60 || d < 5 || to.dot(camDir) < 0) continue; out.push({ pos, html: `<div class="card" style="border-color:${q.col};font-size:var(--s2)">${drawn(q.icon)} ${q.name}${q.sub ? `<span class="lv">${q.sub}</span>` : ''}</div>`, pr: 4 }); }
    if (G.pets) for (const p of G.pets.list) {
      if (!p.root.visible || p === G.riding) continue; const pos = new THREE.Vector3(p.pos.x, p.pos.y + p.height + 0.35, p.pos.z); const to = pos.clone().sub(cam.position); const d = to.length(); if (d > 13 || to.dot(camDir) < 0 || !aimedAt(G, p.pos, p.height || 0.8, (p.wide || 0.45) + 0.15)) continue; // only the pet you look at
      const sub = p.tired ? 'resting zzz' : p.digging > 0 ? 'digging…' : p.napT > 1.5 ? 'napping zzz' : p.with ? (p.mode === 'attack' ? '⚔ attack' : p.mode === 'stay' ? 'staying' : '') : 'island cat';
      out.push({ pos, html: `<div class="card" style="border-color:${p.isDog ? '#ffb0c8' : '#ffd0a0'};font-size:var(--s3)">${p.name} <span style="color:#ff8ab0">♥</span>${sub ? `<span class="lv">${sub}</span>` : ''}</div>${p.with && p.hp < p.maxHp ? `<div class="hp${p.hp < p.maxHp * 0.3 ? ' low' : ''}" style="width:56px"><div style="width:${p.hp / p.maxHp * 100}%"></div></div>` : ''}`, pr: 1 });
    }
    for (const m of G.monsters.list) {
      if (!m.alive || ((m.def.boss || m.type === 'batmother') && document.body.classList.contains('boss'))) continue; /* (its name is on the big bar already) */ const pos = new THREE.Vector3(m.pos.x, m.pos.y + m.height + 0.3, m.pos.z); const to = pos.clone().sub(cam.position); const d = to.length(); if (d > 16 || to.dot(camDir) < 0) continue;
      out.push({ pos, html: `<div class="card" style="border-color:#b08aff;font-size:var(--s3)">${m.name}</div><div class="hp${m.hp < m.def.hp * 0.35 ? ' low' : ''}" style="width:60px"><div style="width:${Math.max(0, m.hp / m.def.hp) * 100}%"></div></div>`, pr: 2.2 });
    }
    if (G.net.active) for (const r of G.net.remotes.values()) {
      if (!r.has) continue; const pos = new THREE.Vector3(r.pos.x, r.pos.y + (r.ride === 'dragon' ? 2.6 : 2.15), r.pos.z); const to = pos.clone().sub(cam.position); const d = to.length(); if (to.dot(camDir) < 0) continue;
      const col = '#' + COLORS[r.color % COLORS.length].toString(16).padStart(6, '0');
      out.push({ pos, html: `${r.sayT > 0 ? `<div class="bubble">${r.say}</div>` : ''}<div class="card" style="border-color:${col};font-size:var(--s3)"><span class="dot" style="background:${col}"></span>${r.name}${r.mic ? `<span class="mt${r.talk ? ' talk' : ''}">${MIC_ON}</span>` : ''}${r.away ? '<span class="lv">away</span>' : r.battle ? '<span class="lv">battling</span>' : d > 20 ? `<span class="lv">${Math.round(d)}m</span>` : ''}</div>`, pr: 0 });
    }
    if (!G.riding) for (const v of G.vehicles.list) { if (v.ship || v.type === 'train') continue; const pos = new THREE.Vector3(v.pos.x, v.pos.y + 2.1, v.pos.z); const to = pos.clone().sub(cam.position); const d = to.length(); if (d > 9 || to.dot(camDir) < 0) continue; out.push({ pos, html: `<div class="card">${v.name}${v.rental ? '<span class="lv">free to borrow</span>' : ''}</div>`, pr: 3.2 }); }
  }
  return out;
}

const GYM_COLOR = { bloom: '#5fd068', tide: '#3fa8ff', ember: '#ff7a3a', volt: '#ffd23a', stone: '#b59a7a', gale: '#7fe0c8', frost: '#8fe8ff', shade: '#a07aff' };
G.debug = {
  Monster, vamp: (k, x, y, z) => { const m = MAKERS[k](G, new THREE.Vector3(x, y, z)); m.persist = true; G.monsters.list.push(m); return m; }, count: (x, y, z) => { const m = MAKERS.count(G, new THREE.Vector3(x, y, z)); G.monsters.list.push(m); return m; },
  species: () => SPECIES.map((x) => x.id), Creature, Animal, findPath, items: ITEMS, B, solid: (b) => IS_SOLID[b] === 1,
  // run the game forward without drawing it (for tests: much faster than waiting)
  step: (secs, dt = 1 / 30) => { const r = G.post.render, n = Math.max(1, Math.round(secs / dt)); G.post.render = () => {}; try { for (let i = 0; i < n; i++) { G.rawDt = dt; update(dt); endFrame(); } } finally { G.post.render = r; } return n; },
  spawn(id, dist = 5, o = {}) { const P = G.player; const d = G.camera.getWorldDirection(new THREE.Vector3()); d.y = 0; d.normalize(); const p = new THREE.Vector3(P.pos.x + d.x * dist, 0, P.pos.z + d.z * dist); p.y = G.world.floorBelow(p.x, P.pos.y + 3, p.z, 10); const sp = SPECIES_BY_ID[id]; if (sp.habitat === 'air') p.y += sp.hover; return G.spawner.spawnAt(id, p, Object.assign({ level: 6 }, o)); },
  throwAt(c, kind = 'orb') { throwItem(kind, c, null); },
  target() { return curCT; },
  ahead(dist = 6) { const P = G.player; const d = G.camera.getWorldDirection(new THREE.Vector3()); d.y = 0; d.normalize(); const p = new THREE.Vector3(P.pos.x + d.x * dist, 0, P.pos.z + d.z * dist); p.y = G.world.floorBelow(p.x, P.pos.y + 4, p.z, 12); return p; },
  gift() { return giveUpdateGift(); },
  animal(t, x, y, z) { const a = new Animal(G, t, new THREE.Vector3(x, y, z)); G.animals.list.push(a); return a; },
  travel(t) { return travelTo(t); },
  giveDragon(o = {}) { const d = new Dragon(G, Object.assign({ name: 'Blaze', color: 'ember', stage: 2, xp: 400 }, o)); G.pets.addDragon(d); d.place(); return d; },
  dragonModel(o, x, y, z, yaw = 0) { const d = new Dragon(G, o); d.pos.set(x, y, z); d.yaw = yaw; d.root.rotation.set(0, yaw, 0); d.animate(0.016); return d; },
  wildDragon(x, y, z) { const m = new (G.monsters.WildDragon)(G, new THREE.Vector3(x, y, z), { anchor: new THREE.Vector3(x, y - 8, z), guard: true }); m.fade = 1; G.monsters.list.push(m); return m; },
  skyRaider(x, y, z) { const m = new (G.monsters.SkyRaider)(G, new THREE.Vector3(x, y, z), { anchor: new THREE.Vector3(x, y - 10, z), guard: true }); m.fade = 1; G.monsters.list.push(m); return m; },
  monster(type = 'gloomlet', dist = 6) { const p = this.ahead(dist); const m = new Monster(G, type, p); m.fade = 1; G.monsters.list.push(m); return m; },
  vehicle(type = 'kart', dist = 5) { const p = this.ahead(dist); const v = new Vehicle(G, type, p.x, p.y + (type === 'kart' ? 0.5 : 0), p.z, G.player.yaw + Math.PI); G.vehicles.list.push(v); return v; },
};
G.input = input;
boot();
