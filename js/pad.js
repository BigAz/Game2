// REDLINE - playing with a controller (Xbox, PlayStation, Switch Pro and most others). It turns on by itself when you press
// something on it, and goes away again when you touch the keyboard, the mouse or the screen. Like the phone buttons, it mostly
// presses the same keys a keyboard would, so the rules of the game are all in one place.
'use strict';
const PAD = { on: false, seen: false, kind: 'xbox', i: -1, b: [], w: [], a: [0, 0, 0, 0], held: {}, run: 0, rep: 0, dir: '', hp: 0, sh: 0, fr: null, kt: 0, mv: 0, fm: '', quiet: 0 };
const PADN = { // what the buttons are called: bottom, right, left, top, shoulders, triggers, small ones
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'], ps: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus'],
};
const PADC = { xbox: ['#7cc651', '#e2493b', '#3f9be8', '#f2bf2c'], ps: ['#8fb4ff', '#ff7d7d', '#f0a2d8', '#6fe0b4'], nin: ['#e9e2d2', '#e9e2d2', '#e9e2d2', '#e9e2d2'] };
const pb = i => PADN[PAD.kind][i];
const PADK = { e: 0, g: 1, f: 2, x: 2, q: 3, h: 4, r: 5 }; // which button does what a key does
const PADD = { 6: ['left', '◀'], 7: ['right', '▶'], 8: ['up', '▲'], 9: ['down', '▼'] };

/* ---------- the words on the screen ---------- */
const PTAB0 = [
  [/Hold right click or C to aim/g, () => `Hold ${pb(6)} to aim`], [/Tap the crosshair button to aim/g, () => `Hold ${pb(6)} to aim`], [/X and Z change the station/g, () => 'Left and right on the D-pad change the station'], [/A and D to switch\./g, () => `${pb(4)} and ${pb(5)} to switch.`],
  [/, then click(?=[.!]?$)/g, () => `, then press ${pb(0)}`], [/Move the mouse up and down, or use W and S\. Esc stops\./g, () => `Move the left stick up and down. ${pb(1)} stops.`], [/Move the mouse left and right, or A and D\. Esc lets go\./g, () => `Lean with the left stick. ${pb(1)} lets go.`],
  [/Your pin is on the map\. Click somewhere else to move it\./g, () => `Your pin is on the map. ${pb(2)} moves it to the middle.`], [/Click the map to drop a pin, or pick a place\./g, () => `Pick a place, or move the map with the right stick and press ${pb(2)} to drop a pin in the middle.`], [/ (Scroll|Pinch) to zoom\./g, () => ` ${pb(6)} and ${pb(7)} zoom.`],
  [/Hold the mouse to throw the line\. Walk to stop/g, () => `Hold ${pb(7)} to throw the line. ${pb(1)} stops`], [/Hold the mouse, pull back, and let go/g, () => `Aim with the left stick. Hold ${pb(0)}, then let go`], [/Hold the mouse/g, () => `Hold ${pb(7)}`], [/Point your mouse/g, () => 'Point the right stick'],
  [/Click to leave/g, () => `Press ${pb(0)} to leave`], [/Click anything/g, () => 'Pick anything'], [/Click somewhere/g, () => 'Pick somewhere'], [/Click it/g, () => 'Pick it'],
  [/Press 1\b/g, () => 'Click the right stick'], [/press 1\b/g, () => 'click the right stick'], [/(P|p)ress ([6-9])\b/g, (m, p, n) => `${p}ress ${PADD[n][0]} on the D-pad`],
  [/\b(Tap|tap|Hold|hold|Press|press|with|tapping) ([EFGHQRX])\b(?!’|')/g, (m, v, k) => `${v} ${pb(PADK[k.toLowerCase()])}`],
], ptSeen = new Map();
function padWords(s) { if (typeof s !== 'string' || s.length < 7) return s; const k = PAD.kind + s; let r = ptSeen.get(k); if (r === undefined) { r = s; for (const [a, b] of PTAB0) r = r.replace(a, b); if (ptSeen.size > 3000) ptSeen.clear(); ptSeen.set(k, r); } return r; }
function padGlyph(c, i, x, y, r) { // a round button, the way it looks on the controller
  const col = PADC[PAD.kind][i]; c.fillStyle = PAD.kind === 'ps' ? '#23252c' : col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (PAD.kind !== 'ps') { c.fillStyle = '#14141a'; c.textAlign = 'center'; c.font = `800 ${r * 1.45}px "Saira Condensed","Arial Narrow",sans-serif`; c.fillText(pb(i), x, y + r * .52); return; }
  c.strokeStyle = col; c.lineWidth = r * .22; c.lineJoin = c.lineCap = 'round'; const q = r * .5; c.beginPath(); if (i === 0) { c.moveTo(x - q, y - q); c.lineTo(x + q, y + q); c.moveTo(x + q, y - q); c.lineTo(x - q, y + q); } else if (i === 1) c.arc(x, y, q * 1.1, 0, TAU); else if (i === 2) c.rect(x - q, y - q, q * 2, q * 2); else { c.moveTo(x, y - q * 1.2); c.lineTo(x + q * 1.15, y + q * .8); c.lineTo(x - q * 1.15, y + q * .8); c.closePath(); } c.stroke();
}
function capT(k, x, y, r) { // the letter on a key in a prompt. r = half the size of the key
  if (!PAD.on) { g.fillText(TC.on ? '!' : k, x, y); return; } const cy = y - r * .55; g.fillStyle = '#17161a'; g.beginPath(); g.roundRect(x - r - .5, cy - r - .5, r * 2 + 1, r * 2 + 1, r * .4); g.fill(); padGlyph(g, PADK[k.toLowerCase()], x, cy, r * .92);
}
const padChip = i => i < 4 ? `<kbd class="pc p${PAD.kind[0]}${i}">${PAD.kind === 'ps' ? '' : pb(i)}</kbd>` : `<kbd class="pw">${i < 10 ? pb(i) : ''}</kbd>`;
const PKBD = { shop: { E: 1 }, fun: { Click: 2, 'Right click': 3, Space: 0, Enter: 0, S: 6 } }; // the little keys that are already on the screen
function padKbd() {
  for (const e of document.querySelectorAll('#shop footer kbd,#funbar kbd,#pock kbd')) {
    const o = e.dataset.o || (e.dataset.o = e.textContent), m = e.closest('#pock') ? 'pock' : e.closest('#shop') ? 'shop' : 'fun', i = m === 'pock' ? -1 : PKBD[m][o], v = PAD.on ? m === 'pock' ? PADD[o] ? PADD[o][1] : o : i === undefined ? 'Stick' : PAD.kind === 'ps' && i < 4 ? '' : pb(i) : o, c = PAD.on && i >= 0 && i < 4 ? 'pc p' + PAD.kind[0] + i : ''; if (e.textContent !== v) e.textContent = v; if (e.className !== c) e.className = c;
  }
  const s = $('skeys'); if (!s.dataset.o) s.dataset.o = s.textContent; const t = PAD.on ? `Left stick to look around, ${pb(0)} to pick, ${pb(2)} to buy${$('stabs').hidden ? '' : `, ${pb(4)} and ${pb(5)} for the tabs`}` : s.dataset.o; if (s.textContent !== t) s.textContent = t;
}

/* ---------- on and off ---------- */
function padSet(on) {
  if (PAD.on === on) return; PAD.on = on; document.body.classList.toggle('pad', on); tcDrop(); PAD.run = 0; mouse.down = mouse.aim = false; for (const k in PAD.held) if (PAD.held[k]) { PAD.held[k] = 0; tcKey(k, 0); } if (on) { PAD.hp = ME.hp; PAD.sh = cam.shake; $('rumrow').hidden = false; } else keys[' '] = false;
  drawKeys(); padKbd(); FUN.b = ''; if (mode === 'pause') drawPause(); else hooks.changed();
}
function padFind() { // the controller you touched last
  let l = []; try { l = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected !== false && p.buttons.length >= 10); } catch (e) { return null; } if (!l.length) return null;
  const busy = p => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => Math.abs(a) > .5), cur = l.find(p => p.index === PAD.i); if (cur && (PAD.on || !l.some(p => p !== cur && busy(p)))) return cur; return l.find(busy) || cur || l[0];
}
const padKind = id => /playstation|dualsense|dualshock|054c|^wireless controller|sony/i.test(id) ? 'ps' : /nintendo|057e|switch|joy-?con|pro controller/i.test(id) ? 'nin' : 'xbox';
function padShake(a, b, ms) { if (!PAD.on || OPT.rumble === false || !PAD.gp) return; const v = PAD.gp.vibrationActuator; try { if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(a, 0, 1), weakMagnitude: clamp(b, 0, 1) }).catch(() => { }); else if (v && v.pulse) v.pulse(Math.max(a, b), ms); } catch (e) { } }

/* ---------- every frame ---------- */
const padStick = (x, y) => { const m = hyp(x, y), d = .17; return m < d ? [0, 0, 0] : [x / m, y / m, Math.min(1, (m - d) / (.94 - d))]; };
function padTick(dt) {
  const p = padFind(); if (!p) { if (PAD.on) { padSet(false); if (mode === 'play') { pause(); hooks.toast('The controller got disconnected.'); } } PAD.i = -1; PAD.gp = null; return; }
  if (p.index !== PAD.i) { PAD.i = p.index; PAD.kind = padKind(p.id || ''); PAD.w = p.buttons.map(b => b.pressed ? 1 : 0); PAD.b = PAD.w.slice(); } PAD.gp = p; PAD.w = PAD.b; PAD.b = p.buttons.map((b, i) => i === 6 || i === 7 ? b.value > .22 || b.pressed ? 1 : 0 : b.pressed ? 1 : 0); PAD.a = [0, 1, 2, 3].map(i => p.axes[i] || 0); PAD.lt = p.buttons[6] ? Math.max(p.buttons[6].value, p.buttons[6].pressed ? .01 : 0) : 0; PAD.rt = p.buttons[7] ? Math.max(p.buttons[7].value, p.buttons[7].pressed ? .01 : 0) : 0;
  if (!PAD.on) { if (document.hidden || !(PAD.b.some((b, i) => b && !PAD.w[i]) || PAD.a.some(a => Math.abs(a) > .6))) return; padSet(true); snd.start(); }
  PAD.L = padStick(PAD.a[0], PAD.a[1]); PAD.R = padStick(PAD.a[2], PAD.a[3]); const hit = i => PAD.b[i] && !PAD.w[i], off = i => !PAD.b[i] && PAD.w[i]; if (mode !== PAD.fm) { PAD.fm = mode; PAD.held = {}; PAD.dir = ''; PAD.rep = .25; PAD.run = 0; if (mode !== 'play') { TC.mv = TC.mag = TC.run = 0; mouse.aim = false; } }
  if (PAD.b.some((b, i) => b && !PAD.w[i])) { snd.start(); if (snd.ctx && snd.ctx.state === 'suspended' && !PAD.quiet) { PAD.quiet = 1; setTimeout(() => { if (snd.ctx && snd.ctx.state === 'suspended') { $('padsnd').hidden = false; } }, 500); } }
  if (!$('padsnd').hidden && (!snd.ctx || snd.ctx.state !== 'suspended')) $('padsnd').hidden = true; if ((PAD.kt -= dt) < 0) { PAD.kt = .12; padKbd(); }
  const key = (i, k) => { if (hit(i)) { PAD.held[k] = 1; tcKey(k, 1); } else if (off(i) && PAD.held[k]) { PAD.held[k] = 0; tcKey(k, 0); } }, tapK = k => { tcKey(k, 1); tcKey(k, 0); };
  if (mode === 'play') padPlay(dt, hit, off, key, tapK); else { for (const k in PAD.held) if (PAD.held[k] && mode !== 'fun') PAD.held[k] = 0; if (mode === 'cut') { if (hit(0) || hit(2)) tapK(' '); else if (hit(1) || hit(9)) tapK('Escape'); } else if (mode === 'fun') padFun(dt, hit, off, key, tapK); else padMenu(dt, hit, tapK); }
  if (mode === 'play') { if (ME.hp < PAD.hp - 1.5) padShake(.7, .4, 160); else if (cam.shake > PAD.sh + 1.4) padShake(clamp(cam.shake / 9, .2, 1), clamp(cam.shake / 14, .1, .8), 130); else if (mouse.hit && ME.gun !== 'fists' && !G0().melee && (st.mags[G0().id] || 0) > 0 && !(P.reload > 0)) padShake(.1, .3, 55); } PAD.hp = ME.hp; PAD.sh = cam.shake;
}

/* ---------- playing ---------- */
function padPlay(dt, hit, off, key, tapK) {
  const [lx, ly, lm] = PAD.L, [rx, ry, rm] = PAD.R, car = ME.car, drv = car && !ME.pass, m = mini, k = m ? m.k || 'dial' : ''; if (hit(9)) { if (m) tapK('Escape'); else { pause(); return; } }
  if (WATCH || ME.dead) { TC.mv = TC.mag = 0; key(2, 'x'); if (hit(4) || hit(14)) tapK('a'); if (hit(5) || hit(15)) tapK('d'); mouse.down = false; return; }
  if (m) { // a lock, a vault, a cable, a keypad or a fishing rod
    TC.mv = TC.mag = TC.run = 0; mouse.down = false; if (hit(1)) { tapK('Escape'); keys.escape = false; return; } const go = hit(0) || hit(2) || hit(7); if (k === 'pick') { if (lm || rm) mouse.y = clamp(mouse.y + (lm ? ly * lm : ry * rm) * dt * view.h * .62, view.h * .12, view.h * .72); if (go) m.tap = 1; } else if (k === 'lift') mouse.x = view.w / 2 + (lx * lm || rx * rm) * 175;
    else if (k === 'code') { const d = PAD.b[12] ? 'w' : PAD.b[13] ? 's' : PAD.b[14] ? 'a' : PAD.b[15] ? 'd' : lm > .6 ? Math.abs(lx) > Math.abs(ly) ? lx > 0 ? 'd' : 'a' : ly > 0 ? 's' : 'w' : ''; for (const q of 'wasd') keys[q] = q === d; } else if (k === 'fish') { if (rm || lm) tcPoint(rm ? Math.atan2(ry, rx) : Math.atan2(ly, lx), 130); keys.f = !!(PAD.b[7] || PAD.b[0] || PAD.b[2]); } else if (go) m.tap = 1; return;
  }
  if (P.cuff > 0) { if (hit(0) || hit(2)) tapK('f'); TC.mv = lm > 0 ? 1 : 0; TC.mx = lx; TC.my = ly; TC.mag = lm; return; }
  TC.mx = lx; TC.my = ly; TC.mag = lm; TC.mv = lm > 0 ? 1 : 0; if (hit(10)) PAD.run = PAD.run ? 0 : 1; if (lm < .35 || P.spent || car) PAD.run = 0; TC.run = PAD.run;
  // aiming: the right stick, with a little help, like on a phone
  const aim = !car && PAD.b[6], sh = car ? PAD.b[5] || ME.pass && PAD.b[7] : PAD.b[7], shN = car ? hit(5) || ME.pass && hit(7) : hit(7); mouse.aim = !!aim;
  if (rm > .12) { TC.aa = Math.atan2(ry, rx); const q = tcHelp(TC.aa); let a = TC.aa, d = (74 + rm * (casing() ? 250 : 150)) * (1 + .6 * aimK()); if (q && !casing()) { a += angd(a, Math.atan2(q.y - P.y, q.x - P.x)) * .7; d = clamp(hyp(q.x - P.x, q.y - P.y) * cam.z, 40, 380); } tcPoint(a, d); TC.keep = 1.3; }
  else { if (shN && !G0().melee) { const q = tcHelp(TC.ka); if (q) { TC.ka = Math.atan2(q.y - P.y, q.x - P.x); TC.kd = clamp(hyp(q.x - P.x, q.y - P.y) * cam.z, 40, 380); TC.keep = 1.1; } } if (aim) TC.keep = Math.max(TC.keep, .2); if (TC.keep > 0) TC.keep -= dt; else if (car) TC.ka = car.a; else if (lm > 0) TC.ka = Math.atan2(ly, lx); tcPoint(TC.ka, TC.keep > 0 ? TC.kd : 92 * (1 + 1.2 * aimK())); }
  mouse.down = !!sh; if (shN) mouse.hit = true;
  key(0, 'e'); key(2, 'f'); key(3, 'q'); if (hit(8)) tapK('t'); if (hit(12)) tapK('8'); if (hit(13)) tapK('9'); if (car) { if (hit(4)) tapK('r'); if (hit(14)) tapK('z'); if (hit(15)) tapK('x'); if (ME.pass && hit(1)) tapK('g'); } else { key(1, 'g'); key(4, 'h'); if (hit(5)) tapK('r'); if (hit(11)) tapK('1'); if (hit(14)) tapK('6'); if (hit(15)) tapK('7'); }
  if (!st.tips.pad && st.played > 3 && quietNow() && !hunted()) { st.tips.pad = 1; hooks.tip(`Click the left stick to run. The right stick aims, ${pb(7)} shoots and ${pb(6)} looks farther ahead. ${pb(0)} uses things and ${pb(2)} smashes them or gets in a car. Every button is on the pause screen.`); }
}
function padDrive(c) { // triggers for gas and brake, the stick steers
  const x = PAD.L ? PAD.L[0] * PAD.L[2] : 0, t = v => clamp((v - .06) / .84, 0, 1); c.thr = t(PAD.rt || 0) - t(PAD.lt || 0); c.st = Math.sign(x) * Math.abs(x) ** 1.35; c.brake = !!PAD.b[1];
}

/* ---------- pool, the machines, the ring ---------- */
function padFun(dt, hit, off, key, tapK) {
  const G = FUN.on; if (!G) return; if (hit(9) || hit(1) && G.k !== 'fight') { tapK('Escape'); return; } const [lx, ly, lm] = PAD.L, [rx, ry, rm] = PAD.R;
  if (G.k === 'fight') { key(2, 'j'); key(3, 'k'); key(0, ' '); if (hit(1)) tapK(' '); for (const i of [4, 6, 7]) key(i, 'l'); if (hit(5)) tapK('k'); return; }
  const w = { a: PAD.b[14] || lm > .4 && lx < -.5, d: PAD.b[15] || lm > .4 && lx > .5, w: PAD.b[12] || lm > .4 && ly < -.5, s: PAD.b[13] || lm > .4 && ly > .5 };
  if (G.k === 'pool' || G.q !== undefined && G.shot) { const s = lm > .3 ? [lx, ly] : rm > .3 ? [rx, ry] : null; if (s && G.s === 'aim' && G.mine() && !G.chg) G.a += angd(G.a, Math.atan2(s[1], s[0])) * Math.min(1, dt * 6); w.a = PAD.b[14]; w.d = PAD.b[15]; w.w = w.s = 0; }
  for (const k in w) { const n = w[k] ? 1 : 0; if (n !== (PAD.held[k] || 0)) { PAD.held[k] = n; tcKey(k, n); } } key(0, ' '); if (hit(2)) tapK(' ');
}

/* ---------- menus ---------- */
const padRoot = () => mode === 'files' ? $('fpop').hidden ? $('files') : $('fpop') : $(mode === 'choice' ? 'choice' : mode);
const padSees = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'; };
const padList = r => [...r.querySelectorAll('button:not(:disabled),input:not([type=file]):not(:disabled)')].filter(padSees);
const padMid = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
function padFocus(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); PAD.fr = padMid(e); }
function padNow(r) { // what's lit up. If the menu got drawn again, whatever is closest to where you were
  const e = document.activeElement; if (e && e !== document.body && r.contains(e) && padSees(e) && !e.disabled) { PAD.fr = padMid(e); return e; } const l = padList(r); if (!l.length) return null; let b = null; if (PAD.fr && PAD.fm0 === mode) { let bd = 1e9; for (const q of l) { const m = padMid(q), d = hyp(m.x - PAD.fr.x, m.y - PAD.fr.y); if (d < bd) { bd = d; b = q; } } } else b = l.find(q => q.classList.contains('go')) || l.find(q => !q.closest('nav,#ptabs,.tabs')) || l[0]; PAD.fm0 = mode; padFocus(b); return b;
}
function padMove(r, dx, dy) {
  const c = padNow(r); if (!c) return; if (c.type === 'range' && dx) { c.value = +c.value + dx * Math.max(+c.step || 1, (c.max - c.min) / 20); c.dispatchEvent(new Event('input', { bubbles: true })); return; } if (mode === 'shop') { tcKey(dx ? dx > 0 ? 'ArrowRight' : 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp', 1); const e = document.activeElement; if (e && r.contains(e)) PAD.fr = padMid(e); return; }
  const a = c.getBoundingClientRect(), x = a.x + a.width / 2, y = a.y + a.height / 2; let best = null, bd = 1e9; for (const q of padList(r)) { if (q === c) continue; const b = q.getBoundingClientRect(), f = dx ? dx > 0 ? b.left - a.right : a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom, u = b.x + b.width / 2 - x, v = b.y + b.height / 2 - y; if ((dx ? u * dx : v * dy) < 6 || f < -Math.min(dx ? a.width : a.height, dx ? b.width : b.height) * .5) continue; const gap = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), n = Math.max(0, f) + gap * 2.4 + Math.abs(dx ? v : u) * .22; if (n < bd) { bd = n; best = q; } } if (best) { padFocus(best); snd.play('click'); }
}
function padTabs(d) { const l = [...document.querySelectorAll(mode === 'shop' ? '#stabs [data-tab]' : '#ptabs button')].filter(padSees); if (l.length < 2) return; const i = l.findIndex(q => q.getAttribute('aria-pressed') === 'true'); l[(i + d + l.length) % l.length].click(); if (mode === 'shop') focusPick(); else { const o = $('ptabs').querySelector('[aria-pressed=true]'); padFocus(o); } }
function padScroll(r, e, v) { let q = e; const can = q => q.scrollHeight > q.clientHeight + 6 && /auto|scroll/.test(getComputedStyle(q).overflowY); while (q && q !== r.parentNode && !can(q)) q = q.parentNode === document ? null : q.parentNode; if (!q || q === r.parentNode) q = [...r.querySelectorAll('*')].find(q => padSees(q) && can(q)); if (q) q.scrollTop += v; return !!q; }
function padMenu(dt, hit, tapK) {
  const r = padRoot(); if (!r) return; if (mode === 'payday') { if (hit(0) || hit(1) || hit(9)) tapK('Enter'); return; } if (mode === 'cards') { if (hit(0) || hit(1) || hit(9)) tapK('Enter'); return; }
  const [lx, ly, lm] = PAD.L, [rx, ry, rm] = PAD.R, d = PAD.b[14] ? 'l' : PAD.b[15] ? 'r' : PAD.b[12] ? 'u' : PAD.b[13] ? 'd' : lm > .45 ? Math.abs(lx) > Math.abs(ly) ? lx > 0 ? 'r' : 'l' : ly > 0 ? 'd' : 'u' : ''; if (d !== PAD.dir) { PAD.dir = d; PAD.rep = .36; if (d) padMove(r, d === 'r' ? 1 : d === 'l' ? -1 : 0, d === 'd' ? 1 : d === 'u' ? -1 : 0); } else if (d && (PAD.rep -= dt) < 0) { PAD.rep = .11; padMove(r, d === 'r' ? 1 : d === 'l' ? -1 : 0, d === 'd' ? 1 : d === 'u' ? -1 : 0); }
  const e = padNow(r); if (hit(0)) { if (e) { if (e.tagName === 'INPUT') { if (e.type !== 'range') e.focus(); } else e.click(); } return; } if (hit(1)) { if (mode !== 'title' && mode !== 'dead') tapK('Escape'); return; } if (hit(9)) { if (mode === 'pause' || mode === 'shop') tapK('Escape'); return; }
  if (mode === 'pause' || mode === 'shop') { if (hit(4)) { padTabs(-1); return; } if (hit(5)) { padTabs(1); return; } } if (mode === 'shop' && hit(2)) { const b = [...r.querySelectorAll('#slist .acts .go:not(:disabled),#slist .acts button:not(:disabled),#slist button.go:not(:disabled)')].find(padSees); if (b) b.click(); return; }
  if (mode === 'pause' && pTab === 'go') { const z = (PAD.rt || 0) - (PAD.lt || 0); if (Math.abs(z) > .1) { const k = clamp(BM.k * Math.exp(z * dt * 1.7), 1, BM.top), was = BM.k, cx = was < 1.04 ? P.x / T : BM.x + MW / was / 2, cy = was < 1.04 ? P.y / T : BM.y + CITYH / was / 2; bmSet(bmMid(k, cx, cy)); } if (rm) bmSet(bmFit(BM.k, BM.x + rx * rm * dt * MW / BM.k * .8, BM.y + ry * rm * dt * CITYH / BM.k * .8)); if (hit(2)) { const q = $('bigmap').getBoundingClientRect(); BM.skip = 0; $('bigmap').onclick({ clientX: q.x + q.width / 2, clientY: q.y + q.height / 2 }); } }
  else if (rm) padScroll(r, e, ry * rm * dt * 900);
}

/* ---------- the page that shows what everything does ---------- */
function padKeys() {
  const K = PAD.kind, C = PADC[K], dot = (i, x, y) => { const q = K === 'ps'; return `<circle cx="${x}" cy="${y}" r="11" fill="${q ? '#1b1c22' : C[i]}"/>` + (!q ? `<text x="${x}" y="${y + 5.5}" text-anchor="middle" font-family="Saira Condensed" font-weight="800" font-size="16" fill="#14141a">${pb(i)}</text>` : `<g fill="none" stroke="${C[i]}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${[`<path d="M${x - 5} ${y - 5}l10 10m0-10l-10 10"/>`, `<circle cx="${x}" cy="${y}" r="5.500"/>`, `<rect x="${x - 5}" y="${y - 5}" width="10" height="10"/>`, `<path d="M${x} ${y - 6}l6 10h-12z"/>`][i]}</g>`); };
  const st0 = (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="#121318"/><circle cx="${x}" cy="${y}" r="16" fill="#33363f"/><circle cx="${x}" cy="${y}" r="11" fill="#23252c"/>`, dp = (x, y) => `<path d="M${x - 7} ${y - 21}h14v14h14v14h-14v14h-14v-14h-14v-14h14z" fill="#121318" stroke="#4a4e59" stroke-width="1.500"/>`, ps = K === 'ps';
  const art = `<svg viewBox="0 0 340 214" aria-hidden="true"><path d="M70 34q4-14 24-14h22q8 0 10 8h88q2-8 10-8h22q20 0 24 14" fill="#121318"/><path d="M92 28h156q34 0 46 34 22 62 24 104 1 34-24 34-18 0-34-24-14-22-34-22H114q-20 0-34 22-16 24-34 24-25 0-24-34Q24 124 46 62 58 28 92 28z" fill="#2b2e36" stroke="#4a4e59" stroke-width="2"/><path d="M92 31h156q30 0 42 30H50q12-30 42-30z" fill="#fff" opacity=".05"/>${ps ? '<rect x="128" y="36" width="84" height="44" rx="8" fill="#1b1c22"/>' : ''}<rect x="${ps ? 112 : 146}" y="${ps ? 40 : 66}" width="${ps ? 7 : 14}" height="${ps ? 16 : 7}" rx="3.500" fill="#121318"/><rect x="${ps ? 221 : 180}" y="${ps ? 40 : 66}" width="${ps ? 7 : 14}" height="${ps ? 16 : 7}" rx="3.500" fill="#121318"/>${ps ? dp(84, 78) + st0(128, 118) : st0(84, 78) + dp(128, 118)}${st0(212, 118)}${dot(0, 256, 102)}${dot(1, 280, 78)}${dot(2, 232, 78)}${dot(3, 256, 54)}</svg>`;
  const w = s => `<kbd class="pw">${s}</kbd>`, r = (k, t) => `<li><span>${k}</span>${t}</li>`; $('p-keys').innerHTML = `<div class="padart">${art}</div><h3>On foot</h3><ul class="two">${r(w('Left stick'), 'Walk. Click it to run')}${r(w('Right stick'), 'Aim. Click it for fists or melee')}${r(w(pb(7)), 'Shoot or hit')}${r(w(pb(6)), 'Hold to aim and see farther')}${r(padChip(0), 'Use, buy, sell, stow')}${r(padChip(2), 'Smash, get in, break free')}${r(padChip(1), 'Drop a bag, hold to throw')}${r(padChip(3), 'Next weapon')}${r(w(pb(5)), 'Reload')}${r(w(pb(4)), 'Mask, hold to change clothes')}${r(w('◀ ▶'), 'Smoke bomb, flashbang')}${r(w('▲ ▼'), 'Crooked dispatcher, fake plates')}</ul><h3>In a car or on a bike</h3><ul class="two">${r(w(pb(7)), 'Gas')}${r(w(pb(6)), 'Brake, then back up')}${r(w('Left stick'), 'Steer')}${r(padChip(1), 'Handbrake')}${r(w('Right stick'), 'Aim')}${r(w(pb(5)), 'Shoot')}${r(w(pb(4)), 'Reload')}${r(padChip(2), 'Get out')}${r(w('◀ ▶'), 'Radio station')}${r(w(pb(8)), 'Next GPS place')}</ul>`;
}
{ // it goes away when you use something else
  const away = e => { if (e.isTrusted && PAD.on) { if (e.type === 'mousemove') { if ((PAD.mv = Math.min(60, PAD.mv + hyp(e.movementX || 0, e.movementY || 0))) < 24) return; } PAD.mv = 0; padSet(false); } }; for (const k of ['keydown', 'pointerdown', 'mousemove', 'wheel']) addEventListener(k, away, { capture: true, passive: true }); setInterval(() => { PAD.mv = 0; }, 700);
  addEventListener('gamepadconnected', () => { PAD.seen = true; }); const s = document.createElement('div'); s.id = 'padsnd'; s.hidden = true; s.textContent = 'Click the screen once to turn the sound on'; document.body.append(s);
}
