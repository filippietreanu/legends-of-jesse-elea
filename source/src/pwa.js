// The game as an app: installing it on Android, iPhone, iPad or a computer, playing without the internet, updating itself,
// and taking your saved games with you (on iPhone and iPad an installed app keeps its own saves, separate from Safari).
const HOME = 'https://filippietreanu.github.io/legends-of-jesse-elea/';
const mm = (q) => { try { return typeof matchMedia === 'function' && matchMedia(q).matches; } catch (e) { return false; } };
export const isApp = () => mm('(display-mode: standalone)') || mm('(display-mode: fullscreen) and (not (hover: hover))') || navigator.standalone === true;
export function platform() {
  const ua = navigator.userAgent || ''; if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && (navigator.maxTouchPoints || 0) > 1)) return 'ios'; return 'computer';
}
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (t) => { const s = atob(t); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const squash = async (u8, S) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(S)).arrayBuffer());
const TAG = 'JESSE-ELEA-GAME';
// every saved game on this device, squeezed into one piece of text
export async function packGames(store, keys, extra) {
  const saves = {}; for (const [n, k] of Object.entries(keys)) { const s = store.get(k); if (s) saves[n] = s; }
  const raw = new TextEncoder().encode(JSON.stringify({ v: 1, at: Date.now(), saves, ...extra })); let z = null; try { if (typeof CompressionStream === 'function') z = await squash(raw, new CompressionStream('deflate-raw')); } catch (e) { z = null; }
  return `${TAG}:${z ? 'z' : 'r'}:${b64(z || raw)}:END`;
}
export async function unpackGames(text) {
  const m = String(text || '').match(/JESSE-ELEA-GAME:([zr]):([A-Za-z0-9+/=\s]+):END/); if (!m) return null;
  try { let u = unb64(m[2].replace(/\s+/g, '')); if (m[1] === 'z') u = await squash(u, new DecompressionStream('deflate-raw')); const o = JSON.parse(new TextDecoder().decode(u)); return o && o.saves && typeof o.saves === 'object' ? o : null; } catch (e) { return null; }
}

const I = { // small pictures for the steps
  share: '<svg viewBox="0 0 24 24" class="stepi"><path d="M12 3v12M8 6.5 12 2.8l4 3.7M7 10H5.5v11h13V10H17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dots: '<svg viewBox="0 0 24 24" class="stepi"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  more: '<svg viewBox="0 0 24 24" class="stepi"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" class="stepi"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  safari: '<svg viewBox="0 0 24 24" class="stepi"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" class="stepi"><rect x="8.5" y="8.5" width="12" height="12.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M15.5 5.6V5A2.5 2.5 0 0 0 13 2.5H6A2.5 2.5 0 0 0 3.5 5v8A2.5 2.5 0 0 0 6 15.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  app: '<svg viewBox="0 0 24 24" class="stepi"><rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M10 8.6v6.8l5.6-3.4z"/></svg>',
  bar: '<svg viewBox="0 0 24 24" class="stepi"><rect x="2.5" y="5" width="19" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14.5 9v5m-2.2-2 2.2 2.2L16.7 12M12 16.4h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const steps = (list) => `<ol class="steps">${list.map(([i, t]) => `<li>${I[i]}<span>${t}</span></li>`).join('')}</ol>`;

export class App {
  constructor(g, o) {
    this.g = g; this.o = o; this.deferred = null; this.waiting = null; this.updating = false; this.reg = null; this.tab = platform();
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.deferred = e; this.refresh(); });
    window.addEventListener('appinstalled', () => { this.deferred = null; this.justInstalled = true; this.refresh(); if (g.ui) g.ui.toast('The game is on your home screen!', 'bonus'); this.keepSaves(); });
    if (isApp()) this.keepSaves(); this.register(); this.splash();
  }
  get installed() { return isApp(); }
  get official() { return location.href.startsWith(HOME) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname); }
  // ask the browser never to clear our saves to make space
  keepSaves() { try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) { /* not supported */ } }
  register() {
    if (!('serviceWorker' in navigator) || !this.official) return;
    const sw = navigator.serviceWorker; let done = false;
    sw.addEventListener('controllerchange', () => { if (this.updating && !done) { done = true; location.reload(); } });
    sw.register('sw.js', { scope: './', updateViaCache: 'none' }).then((reg) => {
      this.reg = reg; const ready = (w) => { this.waiting = w; this.updateReady(); };
      if (reg.waiting && sw.controller) ready(reg.waiting);
      const watch = () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) ready(w); }); };
      reg.addEventListener('updatefound', watch); watch();
      const look = () => reg.update().catch(() => {}); look(); setInterval(look, 20 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
    }).catch(() => { /* private windows and embedded pages can't do this; the game works the same */ });
  }
  // a newer version has been downloaded: switch to it straight away on the title screen, otherwise wait until you're ready
  updateReady() {
    const g = this.g; if (!g.started && (g.state === 'title' || g.state === 'loading') && !(performance.now() > 25e3 && g.state === 'title' && document.querySelector('.panel:not(.hidden), .screen:not(.hidden):not(#title)'))) return this.update();
    if (g.ui) g.ui.toast('A new version of the game is ready! Open the menu and tap Update.', 'bonus');
  }
  update() { const g = this.g; if (!this.waiting) return; try { if (g.started && g.save) g.save(); } catch (e) { /* keep going */ } this.updating = true; const m = document.getElementById('load-msg'); if (m) m.textContent = 'Getting the newest version…'; this.waiting.postMessage('update'); setTimeout(() => { if (this.updating) location.reload(); }, 6000); }
  refresh() { const el = document.getElementById('pause'); if (el && el.dataset.app === '1' && !el.classList.contains('hidden')) this.render(); }
  // iPhones show this picture while the app starts (drawn here so every screen size fits exactly)
  splash() {
    if (platform() !== 'ios' || isApp()) return;
    try {
      const r = window.devicePixelRatio || 2, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height); const img = new Image();
      img.onload = () => { for (const [w, h, o] of [[a, b, 'portrait'], [b, a, 'landscape']]) { const c = document.createElement('canvas'); c.width = w * r; c.height = h * r; const x = c.getContext('2d'); x.fillStyle = '#070b16'; x.fillRect(0, 0, c.width, c.height); const s = Math.min(c.width, c.height) * 0.42; x.drawImage(img, (c.width - s) / 2, (c.height - s) / 2, s, s); const l = document.createElement('link'); l.rel = 'apple-touch-startup-image'; l.media = `(device-width: ${a}px) and (device-height: ${b}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: ${o})`; l.href = c.toDataURL('image/png'); document.head.appendChild(l); } };
      img.src = 'icon-512.png';
    } catch (e) { /* only a nicety */ }
  }
  async install() {
    const d = this.deferred; if (!d) return; this.deferred = null; try { d.prompt(); const r = await d.userChoice; if (r && r.outcome !== 'accepted') this.deferred = d; } catch (e) { /* it can only be shown once */ } this.refresh();
  }
  // ---- the "Get the app" screen
  open(back) { this.back = back; this.view = 'get'; this.msg = ''; const el = document.getElementById('pause'); this.g.ui.closePanels(); el.dataset.app = '1'; this.render(); this.g.ui.show('pause'); this.g.ui.show('dim'); }
  render() {
    const g = this.g, el = document.getElementById('pause'); const t = this.tab; const here = !this.official, games = this.o.games();
    const tab = (k, l) => `<button data-at="${k}" class="${t === k ? 'on' : ''}">${l}</button>`;
    const now = this.deferred ? '<div class="menu" style="flex-direction:row;justify-content:center;margin:4px 0 12px"><button class="btn primary" id="app-now">Install it now</button></div>' : '';
    const how = here ? `<p class="csub">First open the game's own page, then come back to this menu:</p><p class="applink">${HOME.replace('https://', '')}</p>`
      : this.justInstalled ? '<p class="csub" style="color:#7dffb2">Installed! Look for the J&E picture on your home screen.</p>'
        : t === 'android' ? (now || steps([['dots', 'Open this page in <b>Chrome</b> and tap the <b>three dots</b> at the top right'], ['plus', 'Tap <b>Add to Home screen</b>, then <b>Install</b>'], ['app', 'Open <b>Jesse & Elea</b> from your home screen']]))
          : t === 'ios' ? steps([...(games ? [['copy', '<button class="btn small primary" data-copy>Copy my games</button> so you can take them with you']] : []), ['share', 'In <b>Safari</b> tap <b>Share</b>. On newer iPhones tap the <b>three dots</b> next to the address first'], ['plus', 'Scroll down, tap <b>Add to Home Screen</b>, then <b>Add</b>'], ['app', `Open <b>Jesse & Elea</b> from your home screen${games ? ' and tap <b>Bring my games</b>, then <b>Paste my games</b>' : ''}`]])
            : now || steps([['bar', 'In <b>Chrome</b> or <b>Edge</b>, click the <b>install</b> picture at the end of the address bar'], ['share', 'In <b>Safari</b> on a Mac, choose <b>File</b>, then <b>Add to Dock</b>'], ['app', 'Open <b>Jesse & Elea</b> like any other app']]);
    const note = t === 'ios' ? 'An iPhone or iPad app keeps its own saved games, so copy them here and paste them in the app.' : 'Playing on a new phone, tablet or computer? Copy your games here, send the text to yourself, and paste it there.';
    el.innerHTML = `<button class="pclose" id="app-x" aria-label="Close">✕</button><h2>${this.installed ? 'Bring my games' : 'Get the app'}</h2>
      ${this.installed ? '' : `<p class="csub">It opens full screen, starts faster and works without the internet.</p><div class="stabs" style="justify-content:center">${tab('android', 'Android')}${tab('ios', 'iPhone and iPad')}${tab('computer', 'Computer')}</div><div class="apphow">${how}</div>`}
      <div class="appmove"><h3>Take your saved games with you</h3><p class="csub">${this.installed ? 'Playing in the browser before? Open the game there, choose <b>Get the app</b> and tap <b>Copy my games</b>. Then come back here and tap <b>Paste my games</b>.' : note}</p>
      <div class="menu" style="flex-direction:row;justify-content:center;flex-wrap:wrap"><button class="btn small" id="app-copy">Copy my games</button><button class="btn small ${this.installed ? 'primary' : ''}" id="app-paste">Paste my games</button></div>
      <textarea id="app-text" class="hidden" rows="3" placeholder="Paste the text here" autocomplete="off" spellcheck="false"></textarea><p class="csub" id="app-msg" style="min-height:20px;color:#ffe08a">${this.msg || ''}</p></div>
      <div class="menu" style="margin-top:8px;flex-direction:row;justify-content:center"><button class="btn" id="app-back">Back</button></div>`;
    const $ = (id) => el.querySelector('#' + id); const click = () => g.audio.sfx('click'); const say = (m) => { this.msg = m; const e = $('app-msg'); if (e) e.innerHTML = m; };
    const back = () => { click(); el.dataset.app = ''; g.ui.closePanels(); if (this.back) this.back(); }; $('app-x').onclick = back; $('app-back').onclick = back;
    el.querySelectorAll('[data-at]').forEach((b) => b.onclick = () => { click(); this.tab = b.dataset.at; this.render(); });
    if ($('app-now')) $('app-now').onclick = () => { click(); this.install(); };
    const copy = () => {
      click(); try { if (g.started && g.save) g.save(); } catch (e) { /* copy what is there */ } const text = this.o.pack(); const done = () => say('Copied! Now open the game where you want it and tap <b>Paste my games</b>.');
      const fall = async () => { const v = await text; const ta = $('app-text'); ta.classList.remove('hidden'); ta.value = v; ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } if (ok) { ta.classList.add('hidden'); done(); } else say('Copy all of the text in the box.'); };
      try { if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((v) => new Blob([v], { type: 'text/plain' })) })]).then(done, fall); else if (navigator.clipboard) text.then((v) => navigator.clipboard.writeText(v)).then(done, fall); else fall(); } catch (e) { fall(); }
    };
    $('app-copy').onclick = copy; el.querySelectorAll('[data-copy]').forEach((b) => b.onclick = copy);
    const bring = async (v) => { const r = await this.o.unpack(v); if (!r) { say('That does not look like a saved game. Tap <b>Copy my games</b> again and try once more.'); g.audio.sfx('bump'); return false; } say(r); g.audio.sfx('fanfare'); return true; };
    $('app-paste').onclick = async () => {
      click(); let v = ''; try { v = await navigator.clipboard.readText(); } catch (e) { v = ''; }
      if (v && v.includes(TAG)) { await bring(v); return; }
      const ta = $('app-text'); ta.classList.remove('hidden'); ta.value = ''; ta.focus(); say('Hold your finger on the box and choose <b>Paste</b>.'); ta.onkeydown = (e) => e.stopPropagation(); ta.oninput = async () => { if (ta.value.includes(':END')) { if (await bring(ta.value)) ta.classList.add('hidden'); } };
    };
  }
}
