// The "Play together" panel (open my island, join a friend, who is here, talking) and the quick-chat picker.
import { COLORS, PHRASES, tidyCode } from './net.js';
import { qrSVG } from './qr.js';

const $ = (id) => document.getElementById(id);
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const esc = (s) => String(s || '').replace(/[<>&"]/g, '');
const ISLES = { classic: 'Wild Isles', xmas: 'Christmas Isle', lava: 'Lava Kingdom', norse: 'Runeheim', egypt: 'Sunsand Egypt', dino: 'Dino Island', dracula: 'Transylvania' };
export const MIC_ON = '<svg viewBox="0 0 24 24" class="mi mi1"><path d="M12 2.5a3.6 3.6 0 0 1 3.6 3.6v5.4a3.6 3.6 0 0 1-7.2 0V6.1A3.6 3.6 0 0 1 12 2.5z"/><path d="M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.8V21m-3.4 0h6.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const MIC_OFF = '<svg viewBox="0 0 24 24" class="mi mi0"><path d="M12 2.5a3.6 3.6 0 0 1 3.6 3.6v5.4a3.6 3.6 0 0 1-7.2 0V6.1A3.6 3.6 0 0 1 12 2.5z"/><path d="M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.8V21m-3.4 0h6.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 3.5 20 20.5" stroke="#ff6a78" stroke-width="2.6" stroke-linecap="round"/></svg>';
// the microphone button: tap to leave it on, or hold it and talk
export function wireMic(b, g) {
  let id = null; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; id = e.pointerId; try { b.setPointerCapture(id); } catch (x) { /* fine */ } g.net.voice.press(); });
  const up = (e) => { if (e.pointerId !== id) return; id = null; g.net.voice.release(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('mousedown', (e) => e.stopPropagation());
}

export function openMP(g, opts = {}) {
  const net = g.net, el = $('mp'); let timer = null, typed = esc(opts.code || '').toUpperCase();
  const stopLook = () => { clearInterval(timer); timer = null; };
  const close = () => { stopLook(); el.dataset.open = '0'; net.onStatus = null; net.onChange = null; if (!net.role) net.cancel(); if (opts.fromTitle && !g.started) { g.ui.show('mp', false); g.ui.show('dim', false); if (g.state === 'title') g.ui.show('title'); } else g.closeMenus(); };
  const saveName = () => { const i = $('mp-name'); if (i) { const v = esc(i.value).trim().slice(0, 12); if (v && v !== (g.settings.name || '')) g.setSetting('name', v); } if (!(g.settings.name || '').trim()) g.setSetting('name', esc(g.myHeroName ? g.myHeroName() : '').slice(0, 12) || 'Explorer'); };
  const go = (code) => { saveName(); net.voice.unlock(); g.audio.sfx('click'); net.join(code); render(); };
  const who = () => {
    const me = { name: net.myName(), color: net.myColor(), mic: net.voice.on, me: true }; const L = [me, ...[...net.remotes.values()].map((r) => ({ id: r.id, name: r.name, color: r.color, mic: r.mic, away: r.away, host: net.isGuest && r.id === 0 }))];
    return `<div class="mpwho">${L.map((p) => `<div class="mpp"><span class="dot" style="background:${hex(COLORS[p.color % COLORS.length])}"></span><b>${esc(p.name)}</b><small>${p.me ? 'you' : p.away ? 'away' : p.host ? 'their island' : 'here'}</small>${p.mic ? MIC_ON : ''}${p.me || p.away || !g.started ? '' : `<button class="btn small" data-goto="${p.id}">Go to ${esc(p.name)}</button>`}</div>`).join('')}${net.isHost && !net.remotes.size ? '<div class="mpwait"><i class="spin"></i>Waiting for a friend…</div>' : ''}</div>`;
  };
  const talk = () => (net.voice.supported ? `<div class="mptalk"><button class="btn mic" id="mp-mic">${MIC_OFF}${MIC_ON}<span>${net.voice.on ? 'Microphone is on' : 'Talk to each other'}</span></button><small>${g.input && g.input.touch ? 'Tap to keep it on, or hold it while you talk. In the same room? Use headphones, or hold to talk.' : 'Click to keep it on, or hold N while you talk. In the same room? Use headphones, or hold to talk.'}</small></div>` : '');
  const render = () => {
    if (el.dataset.open !== '1') return; const s = g.settings, col = (s.color | 0) % COLORS.length; const focus = document.activeElement && document.activeElement.id; const ci = $('mp-code'); if (ci) typed = ci.value.toUpperCase(); const ni = $('mp-name'); const nameNow = ni ? ni.value : esc(s.name || (g.myHeroName && g.myHeroName()) || '').slice(0, 12);
    let body = '', head = 'Play together'; const canHost = g.started && g.state !== 'title' && g.state !== 'loading', hasGame = canHost || !!g.saveData;
    if (net.busy) {
      const steps = net.step === 'open' ? [['open', 'Opening your island']] : [['find', 'Find the island'], ['connect', 'Say hello'], ['load', 'Unpack the island']]; const at = Math.max(0, steps.findIndex((x) => x[0] === net.step));
      body = `<div class="mpgo">${steps.map(([k, l], i) => `<div class="mpstep ${i < at ? 'done' : i === at ? 'now' : ''}"><i>${i < at ? '✓' : i === at ? '<i class="spin"></i>' : i + 1}</i>${l}</div>`).join('')}</div>${net.step === 'load' ? `<div class="mpload"><div style="width:${Math.round(net.load * 100)}%"></div></div>` : ''}`; head = net.step === 'open' ? 'Opening your island' : 'Joining your friend';
    } else if (!net.role) {
      const near = net.found || []; body = `<div class="mprow"><label for="mp-name">Your name</label><input id="mp-name" maxlength="12" value="${esc(nameNow)}" placeholder="Type your name" autocomplete="off"><div class="mpcols">${COLORS.map((c, i) => `<button class="mpcol ${i === col ? 'on' : ''}" data-col="${i}" style="background:${hex(c)}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div>
        <div class="mpgrid">
          <div class="mpbox"><h3>Join a friend</h3>${near.length ? near.map((n) => `<button class="mpnear" data-join="${n.code}"><span class="dot" style="background:${hex(COLORS[n.color])}"></span><span><b>${esc(n.name)}'s island</b><small>${ISLES[n.theme] || 'An island'} · on your Wi-Fi</small></span><span class="btn small primary">Join</span></button>`).join('') : `<div class="mpwait"><i class="spin"></i>Looking for open islands on your Wi-Fi…</div>`}
            <p>Or type your friend's code:</p><div class="mpjoin"><input id="mp-code" maxlength="60" placeholder="CODE" value="${esc(typed)}" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Code"><button class="btn primary" id="mp-join">Join</button></div></div>
          <div class="mpbox"><h3>Invite a friend</h3><p>Open your island. A friend on your Wi-Fi sees it straight away. Anyone else scans a code or gets a link. Everyone keeps their own Voxlings, bag and pets.</p><button class="btn primary" id="mp-host" ${hasGame ? '' : 'disabled'}>${canHost ? 'Open my island' : 'Continue and open my island'}</button>${hasGame ? '' : '<div class="mpnote">Start your own adventure first.</div>'}</div>
        </div>`;
    } else if (net.isHost) {
      head = 'Your island is open'; body = `<div class="mpopen"><div class="mpqr">${qrSVG(net.url())}<small>Scan me with a phone or tablet</small></div><div class="mpinfo"><div class="lbl">Your code</div><div class="code">${net.code}</div><p>On the same Wi-Fi? Your friend opens the game, taps <b>Play with a friend</b> and sees your island.</p><div class="mpbtns">${navigator.share ? '<button class="btn small" id="mp-share">Send a link</button>' : ''}<button class="btn small" id="mp-copy">Copy the link</button></div></div></div>${who()}${talk()}`;
    } else { head = `${esc(net.hostName)}'s island`; body = `${net.link ? '' : '<div class="mpwait"><i class="spin"></i>The line dropped. Getting you back together…</div>'}${who()}${talk()}<p class="mpnote">Your Voxlings, bag, pets and coins are saved to your own adventure as you play.</p>`; }
    const foot = net.busy ? '<button class="btn" id="mp-cancel">Cancel</button>' : net.isHost ? '<button class="btn primary" id="mp-close">Play!</button><button class="btn small" id="mp-stop">Close my island</button>' : net.isGuest ? '<button class="btn primary" id="mp-close">Play!</button><button class="btn small" id="mp-leave">Back to my own island</button>' : '<button class="btn" id="mp-close">Close</button>';
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>${head}</h2>${body}<div class="mpstatus ${net.bad ? 'bad' : ''}">${esc(net.msg || '')}</div><div class="menu mpfoot">${foot}</div>`;
    if (focus && $(focus) && $(focus).tagName === 'INPUT') { const f = $(focus), v = f.value; f.focus(); f.value = ''; f.value = v; }
    const click = (id, fn) => { const b = $(id); if (b) b.onclick = () => { g.audio.sfx('click'); fn(); }; };
    el.querySelectorAll('[data-col]').forEach((b) => b.onclick = () => { saveName(); g.setSetting('color', +b.dataset.col); g.audio.sfx('click'); render(); }); const nm = $('mp-name'); if (nm) { nm.onchange = saveName; nm.onkeydown = (e) => e.stopPropagation(); }
    el.querySelectorAll('[data-join]').forEach((b) => b.onclick = () => go(b.dataset.join)); el.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); const id = +b.dataset.goto; close(); if (!net.goTo(id)) g.ui.toast('Can\'t hop over there right now', 'fail'); });
    const code = $('mp-code'); if (code) { code.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') go(code.value); }; code.oninput = () => { const c = tidyCode(code.value); if (code.value.length > 5 || /[^A-Za-z0-9]/.test(code.value)) code.value = c; }; } click('mp-join', () => go($('mp-code').value));
    click('mp-host', () => { saveName(); net.voice.unlock(); if (canHost) { net.host(); render(); } else { close(); g.inviteNext = true; g.continueGame(); } }); click('mp-cancel', () => { net.cancel(); render(); });
    click('mp-copy', async () => { try { await navigator.clipboard.writeText(net.url()); g.ui.toast('Link copied! Paste it into a message to your friend.', 'good'); } catch (e) { g.ui.toast(net.url(), ''); } }); click('mp-share', async () => { try { await navigator.share({ title: 'Legends of Jesse & Elea', text: `Come and play on my island! Code: ${net.code}`, url: net.url() }); } catch (e) { /* cancelled */ } });
    click('mp-stop', () => { net.stop(); g.ui.toast('Your island is closed to visitors again', ''); render(); }); click('mp-leave', () => net.leave()); click('mp-close', () => { if (!net.role) saveName(); close(); }); el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); close(); }; const mic = $('mp-mic'); if (mic) wireMic(mic, g);
  };
  el.dataset.open = '1'; net.onStatus = () => { if (net.isGuest && g.state === 'loading') return; render(); }; net.onChange = render; if (!net.role) { net.msg = ''; net.bad = false; }
  g.ui.show('mp'); g.ui.show('dim'); render(); const look = () => { if (el.dataset.open !== '1' || net.role) { stopLook(); return; } if (!net.busy && !document.hidden) net.look().catch(() => {}); };
  if (!net.role) { look(); timer = setInterval(look, 6000); } if (opts.go && opts.code && !net.role) go(opts.code);
}

export function openChat(g) {
  const el = $('chat'), rs = [...g.net.remotes.values()].filter((r) => r.has && !r.away);
  el.innerHTML = `<h3 style="margin:0 0 10px">Say something</h3><div class="chatgrid">${PHRASES.map((p, i) => `<button class="btn small" data-say="${i}">${p}</button>`).join('')}</div>${rs.length ? `<div class="chatgrid" style="margin-top:10px">${rs.map((r) => `<button class="btn small primary" data-goto="${r.id}">Go to ${esc(r.name)}</button>`).join('')}</div>` : ''}<div class="menu" style="margin-top:12px"><button class="btn small" id="chat-close">Close</button></div>`;
  el.querySelectorAll('[data-say]').forEach((b) => b.onclick = () => { g.net.say(PHRASES[+b.dataset.say]); g.closeMenus(); }); el.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => { g.closeMenus(); g.net.goTo(+b.dataset.goto); });
  $('chat-close').onclick = () => g.closeMenus();
  g.ui.show('chat'); g.ui.show('dim');
}
