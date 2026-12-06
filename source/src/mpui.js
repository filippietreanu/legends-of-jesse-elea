// The "Play together" panel (invite / join) and the quick-chat picker.
import { COLORS, PHRASES } from './net.js';

const $ = (id) => document.getElementById(id);
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const esc = (s) => String(s || '').replace(/[<>&"]/g, '');

export function openMP(g, opts = {}) {
  const net = g.net, el = $('mp');
  const close = () => { el.dataset.open = '0'; net.onStatus = null; net.onChange = null; if (opts.fromTitle && !g.started) { g.ui.show('mp', false); g.ui.show('dim', false); } else g.closeMenus(); };
  const saveName = () => { const i = $('mp-name'); if (i) { const v = esc(i.value).trim().slice(0, 12); if (v !== (g.settings.name || '')) g.setSetting('name', v); } };
  const render = () => {
    if (!$('mp') || $('mp').classList.contains('hidden') && el.dataset.open !== '1') return;
    const s = g.settings; const col = (s.color | 0) % COLORS.length;
    const players = net.role ? `<div class="mpplayers"><div class="lbl">PLAYING TOGETHER (${net.count}/4)</div>${[{ name: net.myName() + ' (you)', color: net.myColor() }, ...[...net.remotes.values()].map((r) => ({ name: r.name + (net.isGuest && r.id === 0 ? ' (host)' : ''), color: r.color }))].map((p) => `<div class="mpp"><span class="dot" style="background:${hex(COLORS[p.color % COLORS.length])}"></span>${esc(p.name)}</div>`).join('')}${net.isHost && !net.remotes.size ? '<div class="mpnote">Waiting for friends to join…</div>' : ''}</div>` : '';
    let body = '';
    if (!net.role) {
      const canHost = g.started && g.state !== 'title' && g.state !== 'loading';
      body = `<div class="mprow"><label>Your name</label><input id="mp-name" maxlength="12" value="${esc(s.name || (g.myHeroName && g.myHeroName()) || '').slice(0, 12)}" placeholder="Type your name" autocomplete="off"><div class="mpcols">${COLORS.map((c, i) => `<button class="mpcol ${i === col ? 'on' : ''}" data-col="${i}" style="background:${hex(c)}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div>
        <div class="mpgrid">
          <div class="mpbox"><h3>🏝️ Invite a friend</h3><p>You get a link to send. Your friend opens it and appears right next to you on your island. Everyone keeps their own Voxlings, bag and pets.</p><button class="btn primary" id="mp-host" ${canHost && !net.busy ? '' : 'disabled'}>Invite a friend</button>${canHost ? '' : '<div class="mpnote">Start or continue your adventure first, then open this from the pause menu.</div>'}</div>
          <div class="mpbox"><h3>🤝 Join a friend</h3><p>Got a link? Just open it. Got a code? Type it here:</p><div class="mpjoin"><input id="mp-code" maxlength="5" placeholder="CODE" value="${esc(opts.code || '').toUpperCase()}" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="btn primary" id="mp-join" ${net.busy ? 'disabled' : ''}>Join</button></div></div>
        </div>`;
    } else if (net.isHost) {
      body = `<div class="mpcode"><div class="lbl">YOUR ISLAND CODE</div><div class="code">${net.code}</div><div class="link" id="mp-link">${esc(net.link())}</div><div class="mpbtns">${navigator.share ? '<button class="btn primary" id="mp-share">Share the link</button>' : ''}<button class="btn ${navigator.share ? '' : 'primary'}" id="mp-copy">Copy the link</button></div><div class="mpnote">Send the link to your friend, or tell them the code. Keep your game open while you play together.</div></div>${players}<div class="menu" style="margin-top:12px"><button class="btn" id="mp-stop">Stop playing together</button></div>`;
    } else {
      body = `<div class="mpcode"><div class="lbl">YOU'RE VISITING</div><div class="code small">${esc(net.hostName)}'s island</div><div class="mpnote">Your Voxlings, bag, pets and coins are saved to your own adventure as you play.</div></div>${players}<div class="menu" style="margin-top:12px"><button class="btn" id="mp-leave">Go back to my island</button></div>`;
    }
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>Play together</h2>${body}<div class="mpstatus">${esc(net.msg || '')}</div><div class="menu" style="margin-top:10px"><button class="btn" id="mp-close">${net.role ? 'Back to the game' : 'Close'}</button></div>`;
    el.querySelectorAll('[data-col]').forEach((b) => b.onclick = () => { saveName(); g.setSetting('color', +b.dataset.col); g.audio.sfx('click'); render(); });
    const nm = $('mp-name'); if (nm) nm.onchange = saveName;
    const host = $('mp-host'); if (host) host.onclick = () => { saveName(); if (!(g.settings.name || '').trim()) { g.setSetting('name', esc(g.myHeroName ? g.myHeroName() : '').slice(0, 12) || 'Explorer'); } g.audio.sfx('click'); net.host(); render(); };
    const join = $('mp-join'); if (join) join.onclick = () => { saveName(); if (!(g.settings.name || '').trim()) g.setSetting('name', esc(g.myHeroName ? g.myHeroName() : '').slice(0, 12) || 'Friend'); g.audio.init(); g.audio.sfx('click'); net.join($('mp-code').value); render(); };
    const code = $('mp-code'); if (code) code.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') join.click(); };
    if (nm) nm.onkeydown = (e) => e.stopPropagation();
    const copy = $('mp-copy'); if (copy) copy.onclick = async () => { g.audio.sfx('click'); try { await navigator.clipboard.writeText(net.link()); g.ui.toast('Link copied! Paste it into a message to your friend.', 'good'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('mp-link')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); g.ui.toast('Select and copy the link above', ''); } };
    const share = $('mp-share'); if (share) share.onclick = async () => { g.audio.sfx('click'); try { await navigator.share({ title: 'Legends of Jesse & Elea', text: `Come and play on my island! Code: ${net.code}`, url: net.link() }); } catch (e) { /* cancelled */ } };
    const stop = $('mp-stop'); if (stop) stop.onclick = () => { g.audio.sfx('click'); net.stop(); g.ui.toast('Your island is closed to visitors again', ''); render(); };
    const leave = $('mp-leave'); if (leave) leave.onclick = () => { g.audio.sfx('click'); g.save(); location.replace(location.href.split('?')[0].split('#')[0]); };
    $('mp-close').onclick = () => { saveName(); g.audio.sfx('click'); close(); };
    el.querySelector('[data-x]').onclick = () => { saveName(); g.audio.sfx('click'); close(); };
  };
  el.dataset.open = '1';
  net.onStatus = render; net.onChange = render;
  g.ui.show('mp'); g.ui.show('dim'); render();
}

export function openChat(g) {
  const el = $('chat');
  el.innerHTML = `<h3 style="margin:0 0 10px">Say something</h3><div class="chatgrid">${PHRASES.map((p, i) => `<button class="btn small" data-say="${i}">${p}</button>`).join('')}</div><div class="menu" style="margin-top:12px"><button class="btn small" id="chat-close">Close</button></div>`;
  el.querySelectorAll('[data-say]').forEach((b) => b.onclick = () => { g.net.say(PHRASES[+b.dataset.say]); g.closeMenus(); });
  $('chat-close').onclick = () => g.closeMenus();
  g.ui.show('chat'); g.ui.show('dim');
}
