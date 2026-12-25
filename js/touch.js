// REDLINE - playing on a phone or tablet. Left thumb moves (or steers), right thumb aims, and pushing the aim stick all
// the way out shoots. The buttons only show up when they'd do something. It turns on by itself when you touch the screen,
// and goes away again if you use a keyboard. Buttons press the same keys a keyboard would, so the rules are all in one place.
'use strict';
const TC = { on: false, phone: false, mv: 0, mx: 0, my: 0, mag: 0, run: 0, id: { m: null, a: null, l: null }, aa: 0, am: 0, fire: 0, keep: 0, ka: 0, kd: 90, auto: null, look: null, br: 0, hb: 0, rev: 0, el: {}, was: {}, snd: null, w: 0 };
const TR = 60, tcTop = (() => { try { return window.self === window.top; } catch (e) { return false; } })();

/* ---------- the words on the screen: no keys to press on a phone ---------- */
const TTAB = [[/Hold H to change/g, 'Hold the mask button to change'], [/hold H to change/g, 'hold the mask button to change'], [/Tap H to/g, 'Tap the mask button to'], [/Tap F fast to break free/g, 'Tap Break free fast'], [/Tap F fast when/g, 'Tap Break free fast when'], [/Tap F in the red/g, 'Tap in the red'], [/Tap F to clean it out/g, 'Tap the red button to clean it out'], [/Tap F for that/g, 'Tap the red button'], [/Smash it with F, then keep tapping F till it’s empty/g, 'Tap the red button to smash it, then keep tapping till it’s empty'], [/ with G\b/g, ''], [/Hold G to throw one/g, 'Hold the bag button to throw one'], [/Press 1 for melee/g, 'Tap your gun to switch'], [/Press 1 to swing it/g, 'Tap your gun to switch to it'], [/Press 1 to use it/g, 'Tap your gun in the game to use it'], [/when you press 1/g, 'for melee'], [/ Press 1$/g, ''], [/X and Z change the station/g, 'The radio button changes the station'], [/A and D to switch\. /g, ''], [/Hold X to give up/g, ''], [/then hold E to/g, 'then hold the button to'], [/Hold E next to them to help/g, 'Get next to them and hold the button to help'], [/hold E\b/g, 'hold the button'], [/Hold E\b/g, 'Hold the button'], [/, then click$/g, ', then tap Set'], [/Move the mouse up and down, or use W and S\. Esc stops\./g, 'Slide your finger up and down'], [/Move the mouse left and right, or A and D\. Esc lets go\./g, 'Use the arrows to lean'], [/Point your mouse/g, 'Point'], [/Click the map/g, 'Tap the map'], [/Click somewhere/g, 'Tap somewhere'], [/Click anything/g, 'Tap anything'], [/Everybody needs to refresh the page \(Ctrl\+Shift\+R\)/g, 'Everybody needs to refresh the page'], [/Pull up and talk/g, 'Pull up and talk']], ttSeen = new Map();
function tt(s) { if (PAD.on) return padWords(s); if (!TC.on || typeof s !== 'string' || s.length < 7) return s; let r = ttSeen.get(s); if (r === undefined) { r = s; for (const [a, b] of TTAB) r = r.replace(a, b); if (ttSeen.size > 3000) ttSeen.clear(); ttSeen.set(s, r); } return r; }

/* ---------- fitting the game on a small screen ---------- */
const tcK = (h, w) => Math.min(clamp(h / 430, .66, Math.max(.9, h / 478)), w / 861); // how much to shrink. A short screen gets its own smaller layout, so the words can stay big enough to read
function tcFit() { // a phone lays the page out like a small laptop, and shows all of it at once
  const m = document.querySelector('meta[name=viewport]'), sw = screen.width, sh = screen.height, long = Math.max(sw, sh), a = innerWidth / innerHeight; TC.phone = Math.min(sw, sh) < 600; const e = document.activeElement; if (e && e.tagName === 'INPUT') return; // the phone's keyboard is up
  const up = TC.on && TC.phone && a < 1; $('tturn').hidden = !up; if (up && mode === 'play' && !window.RLtest) pause();
  const vv = window.visualViewport, w0 = vv && vv.scale > 0 ? vv.width * vv.scale : 0, rw = w0 > long * .6 && w0 < long * 1.03 ? w0 : long, W = TC.on && TC.phone && a > 1 ? Math.round(rw / tcK(rw / a, rw)) : 0; if (tcTop && !TC.nometa && Math.abs(W - TC.w) > 6) { TC.w = W; m.content = W ? 'width=' + W + ',user-scalable=no' : 'width=device-width,initial-scale=1' + (TC.on ? ',user-scalable=no' : ''); }
  clearTimeout(TC.chk); TC.chk = setTimeout(tcShrink, 60); if (window.FIT || !tcTop) tcShrink();
}
function tcShrink() { // some places (full screen, or inside another page) don't listen to that. Then shrink the page ourselves
  const b = document.body.style, H = innerHeight, heard = TC.w && Math.abs(innerWidth - TC.w) < 30, k = TC.on && !heard && innerWidth > H && H < 470 && Math.min(screen.width, screen.height) < 600 ? tcK(H, innerWidth) : 1, was = window.FIT; window.FIT = k < 1 ? { w: Math.round(innerWidth / k), h: Math.round(H / k), k } : null; if (!FIT && !was || FIT && was && FIT.w === was.w && FIT.h === was.h) return;
  b.position = FIT ? 'absolute' : ''; b.width = FIT ? FIT.w + 'px' : ''; b.height = FIT ? FIT.h + 'px' : ''; b.transform = FIT ? 'scale(' + k + ')' : ''; b.transformOrigin = '0 0'; tcSizes(); resize(); for (const e of ['tmove', 'taim']) if (TC.el[e]) TC.el[e].home = 0;
}
function tcWatch() { // iPhones change the size of the page without telling anybody. So look for ourselves, a few times a second
  const w = innerWidth, h = innerHeight; if (w !== TC.iw || h !== TC.ih) { TC.iw = w; TC.ih = h; tcFit(); tcShrink(); }
  if (view.w !== (window.FIT ? FIT.w : innerWidth) || view.h !== (window.FIT ? FIT.h : innerHeight)) { resize(); for (const e of ['tmove', 'taim']) if (TC.el[e]) TC.el[e].home = 0; }
}
let tcRules = null;
function tcSizes() { // when we shrink the page ourselves, the menus have to go by our size too, not by the phone's
  const e = document.documentElement.style; for (const [k, v] of [['--vh', 'h'], ['--vw', 'w']]) if (window.FIT) e.setProperty(k, FIT[v] / 100 + 'px'); else e.removeProperty(k);
  if (!tcRules) { tcRules = []; for (const q of document.styleSheets) try { for (const r of q.cssRules) if (r.media && /width|height/.test(r.media.mediaText)) tcRules.push([r, r.media.mediaText]); } catch (x) { } }
  for (const [r, was] of tcRules) { let t = was; if (window.FIT) { t = 'all'; for (const [, m, d, n] of was.matchAll(/\((max|min)-(width|height):\s*([\d.]+)px\)/g)) { const v = d === 'width' ? FIT.w : FIT.h; if (m === 'max' ? v > +n : v < +n) t = 'not all'; } } if (r.media.mediaText !== t) r.media.mediaText = t; }
}
const tcXY = e => { const k = window.FIT ? FIT.k : 1; return [e.clientX / k, e.clientY / k]; };
function tcSet(on) {
  if (TC.on === on) return; TC.on = on; document.body.classList.toggle('touch', on); tcDrop(); tcFit(); resize(); hooks.changed(); if (typeof drawKeys === 'function') drawKeys(); if (!on) { mouse.down = false; TC.el.touch = false; $('touch').hidden = true; }
}
function tcDrop() { TC.id = { m: null, a: null, l: null }; TC.mv = TC.mx = TC.my = TC.mag = TC.run = TC.am = TC.fire = TC.br = TC.hb = TC.rev = 0; TC.look = TC.auto = null; for (const k of ['tmove', 'taim']) { const e = TC.el[k]; if (e) { e.classList.remove('on', 'hot'); e.firstElementChild.style.transform = ''; e.home = 0; } } for (const b of document.querySelectorAll('#touch .dn')) b.classList.remove('dn'); }
const tcKey = (k, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k }));

/* ---------- what's on the glass ---------- */
const TI = { // little pictures, 24 by 24
  mask: 'M2 6q10-4.500 20 0 1.500 7-2 11.500Q17.500 21 12 21t-8-3.500Q.5 13 2 6zM5 10.200q3.500-2 5.500 1.300-3 2.300-5.500-1.300zM19 10.200q-3.500-2-5.500 1.300 3 2.300 5.500-1.300zM8.500 16.200q3.500 1.600 7 0v1.500q-3.500 1.600-7 0z',
  aim: 'M10.700 1h2.600v3.200a8 8 0 0 1 6.500 6.500H23v2.600h-3.200a8 8 0 0 1-6.500 6.500V23h-2.600v-3.200a8 8 0 0 1-6.500-6.500H1v-2.600h3.200a8 8 0 0 1 6.500-6.500zM12 6.700a5.300 5.300 0 1 0 0 10.600a5.300 5.300 0 1 0 0-10.600zM12 10.200a1.800 1.800 0 1 1 0 3.600a1.800 1.800 0 1 1 0-3.600z',
  reload: 'M12 4a8 8 0 1 0 7.700 5.800l-2.600.8A5.300 5.300 0 1 1 12 6.700V10l6-4.600L12 1z', swap: 'M3 8h12V4l6 5.500-6 5.500v-4H3zM21 16H9v-3.500L3 17.500 9 22.500V19h12z', bag: 'M8 8V6a4 4 0 0 1 8 0v2h4l1 13H3L4 8zM10 8h4V6a2 2 0 0 0-4 0z', car: 'M3 13l2-6q.6-2 3-2h8q2.400 0 3 2l2 6v6h-3v-2H6v2H3zM6 11h12l-1.300-3.600H7.300z', out: 'M3 3h11v4h-2.500V5.500h-6v13h6V17H14v4H3zM15 7l6 5-6 5v-3.500H9v-3h6z', brake: 'M4 4h16v4H4zM4 10h16v4H4zM4 16h16v4H4z', slide: 'M4 20q0-9 9-9h2V7l6 5.500-6 5.500v-4h-2q-6 0-6 6z', note: 'M9 3l11-2v14.500a3.500 3.500 0 1 1-2.500-3.300V6L11.500 7v11a3.500 3.500 0 1 1-2.500-3.300z', x: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z', hand: 'M8 11V4.500a1.500 1.500 0 0 1 3 0V10h.6V3a1.500 1.500 0 0 1 3 0v7h.6V5a1.500 1.500 0 0 1 3 0v9.500q0 7-6 7-4 0-6-3.500l-3-5a1.500 1.500 0 0 1 2.500-1.600z', up: 'M12 4l8 9h-5v7H9v-7H4z', fist: 'M5 9q0-3 2-3 1-2 3-1 1-2 3-.8 1.500-1.200 3 .6 2.500-.4 2.500 2.200V14q0 6-6 6-7.500 0-7.500-6z',
};
const tcIco = (n, r = 0) => `<svg viewBox="0 0 24 24" aria-hidden="true"${r ? ` style="transform:rotate(${r}deg)"` : ''}><path d="${TI[n]}" fill="currentColor" fill-rule="evenodd"/></svg>`;
const TB = { // name: [picture, what it's called, press, let go]
  aim: ['aim', 'Aim', () => { TC.aim = TC.aim ? 0 : 1; snd.play('click'); }], reload: ['reload', 'Reload', () => tcKey('r', 1), () => tcKey('r', 0)], swap: ['swap', 'Switch weapon', () => cycle(1)], bag: ['bag', 'Drop bag, hold to throw', () => tcKey('g', 1), () => tcKey('g', 0)], ride: ['car', 'Get in or out', () => tcKey('f', 1), () => tcKey('f', 0)],
  wear: ['mask', 'Mask on or off, hold to change clothes', () => tcKey('h', 1), () => tcKey('h', 0)],
  brake: ['Brake', 'Brake', () => TC.br = 1, () => TC.br = 0], slide: ['Drift', 'Handbrake', () => TC.hb = 1, () => TC.hb = 0], note: ['note', 'Next station', () => tcKey('x', 1), () => tcKey('x', 0)], stop: ['x', 'Stop', () => tcKey('Escape', 1), () => tcKey('Escape', 0)],
  w: ['up', 'Up', () => tcKey('w', 1), () => tcKey('w', 0)], a: ['up', 'Left', () => tcKey('a', 1), () => tcKey('a', 0), -90], s: ['up', 'Down', () => tcKey('s', 1), () => tcKey('s', 0), 180], d: ['up', 'Right', () => tcKey('d', 1), () => tcKey('d', 0), 90],
};
function tcBuild() {
  const t = document.createElement('div'); t.id = 'touch'; t.hidden = true; t.innerHTML = `<div id="tpad"></div><div class="thumb" id="tmove"><i></i></div><div class="thumb" id="taim"><i></i></div><button id="tmap" aria-label="Pause and map"></button><button id="tgun" aria-label="Switch weapon"></button><button id="tact"><i></i><span></span></button><button id="tact2"><i></i><span></span></button>` + Object.entries(TB).map(([k, [i, l, , , r]]) => `<button class="tb" id="tb-${k}" aria-label="${l}">${TI[i] ? tcIco(i, r) : i}</button>`).join('');
  document.body.append(t); const u = document.createElement('div'); u.id = 'tturn'; u.hidden = true; u.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="38" y="16" width="44" height="80" rx="7" fill="none" stroke="#f3ead4" stroke-width="5"/><path d="M52 24h16" stroke="#f3ead4" stroke-width="4" stroke-linecap="round"/></svg><b>Turn your phone sideways</b><p>If it won’t turn, check that rotation isn’t locked.</p>'; document.body.append(u);
  for (const e of t.querySelectorAll('[id]')) { TC.el[e.id] = e; if (e.tagName === 'BUTTON') e.tabIndex = -1; }
  const hold = (e, dn, up) => { let id = null; e.addEventListener('pointerdown', v => { v.preventDefault(); if (id !== null) return; id = v.pointerId; try { e.setPointerCapture(id); } catch (x) { } e.classList.add('dn'); tcWake(); dn(); }); const off = v => { if (v.pointerId !== id) return; id = null; e.classList.remove('dn'); if (up) up(); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(k, off); };
  for (const k in TB) hold(TC.el['tb-' + k], TB[k][2], TB[k][3]); hold(TC.el.tgun, () => cycle(1)); hold(TC.el.tmap, () => { }, () => { if (mode === 'play') pause(); });
  hold(TC.el.tact, () => { TC.ak = TC.want; tcKey(TC.ak, 1); }, () => tcKey(TC.ak, 0)); hold(TC.el.tact2, () => tcKey(TC.want2, 1), () => tcKey(TC.want2, 0));
  const pad = TC.el.tpad; pad.addEventListener('pointerdown', tcDown); pad.addEventListener('pointermove', tcMove); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, tcUp); for (const k of ['touchstart', 'touchmove']) t.addEventListener(k, e => e.preventDefault(), { passive: false }); t.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- thumbs ---------- */
const tcHome = k => k === 'm' ? view.h < 486 ? [112, view.h - 100] : [128, view.h - 118] : ME.car ? [view.w - 78, view.h - (view.h < 486 ? 164 : 176)] : [view.w - 112, view.h - (view.h < 486 ? 100 : 112)];
function tcPut(k, x, y, dx, dy, on) { const e = TC.el[k === 'm' ? 'tmove' : 'taim'], d = hyp(dx, dy), c = d > TR ? TR / d : 1; e.classList.toggle('on', !!on); e.style.left = x + 'px'; e.style.top = y + 'px'; e.firstElementChild.style.transform = `translate(${dx * c}px,${dy * c}px)`; }
function tcDown(v) {
  v.preventDefault(); tcWake(); if (mode !== 'play') return; const [x, y] = tcXY(v), I = TC.id; try { TC.el.tpad.setPointerCapture(v.pointerId); } catch (e) { }
  if (mini || WATCH) { if (I.l === null) { I.l = v.pointerId; TC.look = { x, y }; } return; }
  if (x < view.w * .43 && y > view.h * .28 && I.m === null) { I.m = v.pointerId; TC.m0 = [clamp(x, 70, view.w), clamp(y, 70, view.h - 70)]; tcPut('m', ...TC.m0, 0, 0, 1); }
  else if (x > view.w * .6 && y > view.h * .36 && I.a === null) { I.a = v.pointerId; TC.a0 = [clamp(x, 0, view.w - 66), clamp(y, 0, view.h - 66)]; TC.at = performance.now(); TC.far = 0; TC.am = 0; tcPut('a', ...TC.a0, 0, 0, 1); }
  else if (I.l === null && y > 60) { I.l = v.pointerId; TC.look = { x, y }; }
}
function tcMove(v) {
  const I = TC.id, [x, y] = tcXY(v); if (v.pointerId === I.l) { TC.look = { x, y }; return; }
  if (v.pointerId === I.m) { const dx = x - TC.m0[0], dy = y - TC.m0[1], d = hyp(dx, dy); tcPut('m', ...TC.m0, dx, dy, 1); TC.mag = d < 9 ? 0 : Math.min(1, d / TR); TC.mv = TC.mag > 0 ? 1 : 0; TC.mx = dx / (d || 1); TC.my = dy / (d || 1); TC.run = d > TR * 1.18 ? 1 : 0; TC.el.tmove.classList.toggle('hot', !!TC.run && !P.car); return; }
  if (v.pointerId === I.a) { const dx = x - TC.a0[0], dy = y - TC.a0[1], d = hyp(dx, dy); TC.far = Math.max(TC.far, d); tcPut('a', ...TC.a0, dx, dy, 1); TC.am = d < 10 ? 0 : Math.min(1, d / TR); if (TC.am) TC.aa = Math.atan2(dy, dx); TC.fire = d > TR * .84 ? 1 : 0; TC.el.taim.classList.toggle('hot', !!TC.fire); }
}
function tcUp(v) {
  const I = TC.id; if (v.pointerId === I.l) { I.l = null; TC.look = null; }
  if (v.pointerId === I.m) { I.m = null; TC.mv = TC.mag = TC.mx = TC.my = TC.run = 0; TC.el.tmove.classList.remove('on', 'hot'); }
  if (v.pointerId === I.a) { I.a = null; TC.am = TC.fire = 0; TC.el.taim.classList.remove('on', 'hot'); if (TC.far < 14 && performance.now() - TC.at < 260 && !mini) TC.auto = { p: tcFoe(400), t: 0 }; } // a tap shoots at whoever's closest
}

/* ---------- a little help with aiming ---------- */
const tcBad = p => !p.dead && (p.mad || p.kind === 'cop' && heat > 0 && !p.ev || p.kind === 'gang' && p.mad), tcLot = p => p.kind === 'guard' || p.kind === 'gang' || p.kind === 'cop' || p.kind === 'clerk';
function tcFoe(r) { let b = null, bd = r; for (const p of people) if (tcBad(p) && seen(p)) { const d = hyp(p.x - P.x, p.y - P.y) + Math.abs(angd(P.a, Math.atan2(p.y - P.y, p.x - P.x))) * 40; if (d < bd) { bd = d; b = p; } } return b; }
function tcHelp(a) { let b = null, bs = 1; for (const p of people) { if (p.dead || !tcLot(p) || !seen(p)) continue; const D = hyp(p.x - P.x, p.y - P.y); if (D > 460 || D < 8) continue; const w = (tcBad(p) ? .3 : .11) + 6 / D, k = Math.abs(angd(a, Math.atan2(p.y - P.y, p.x - P.x))) / w + D / 1600; if (k < bs) { bs = k; b = p; } } return b; }
function tcPoint(a, d) { TC.ka = a; TC.kd = d; mouse.x = (P.x - cam.x) * cam.z + view.w / 2 + Math.cos(a) * d; mouse.y = (P.y - cam.y) * cam.z + view.h / 2 + Math.sin(a) * d; }

/* ---------- every frame ---------- */
function tcTick(dt) {
  if (PAD.on) { if (TC.el.touch) { TC.el.touch = false; $('touch').hidden = true; } return; } if (!TC.on) return; const E = TC.el, on = mode === 'play' && $('tturn').hidden; if (E.touch !== on) { E.touch = on; $('touch').hidden = !on; if (!on) tcDrop(); } if (!on) return;
  mouse.down = false; if (TC.look) { mouse.x = TC.look.x; mouse.y = TC.look.y; TC.keep = 0; } else if (mini) { if (mini.k === 'lift') mouse.x = view.w / 2; }
  else if (TC.id.a !== null && TC.am > 0) { const q = tcHelp(TC.aa); let a = TC.aa, d = (74 + TC.am * (casing() ? 250 : 150)) * (1 + .6 * aimK()); if (q) { a += angd(a, Math.atan2(q.y - P.y, q.x - P.x)) * .85; d = clamp(hyp(q.x - P.x, q.y - P.y) * cam.z, 40, 380); } tcPoint(a, d); TC.keep = 1.3; if (TC.fire) mouse.down = mouse.hit = true; }
  else if (TC.auto) { const A = TC.auto, q = A.p && !A.p.dead ? A.p : null; if (q) tcPoint(Math.atan2(q.y - P.y, q.x - P.x), clamp(hyp(q.x - P.x, q.y - P.y) * cam.z, 40, 380)); else tcPoint(TC.ka, TC.kd); TC.keep = 1.2; A.t += dt; if (!q || Math.abs(angd(P.a, TC.ka)) < .075 || A.t > .8) { mouse.down = mouse.hit = true; TC.auto = null; } }
  else { if (TC.keep > 0) TC.keep -= dt; else if (P.car) TC.ka = P.car.a; else if (TC.mv) TC.ka = Math.atan2(TC.my, TC.mx); tcPoint(TC.ka, TC.keep > 0 ? TC.kd : 92 * (1 + 1.2 * aimK())); }
  if (st.tips && !st.tips.touch && st.played > 3 && quietNow() && !hunted()) { st.tips.touch = 1; hooks.tip('Left thumb walks, and pushing further runs. Right thumb aims, and pushing all the way out shoots. Tap the small map to pause.'); }
  tcButtons();
}
function tcShow(k, on) { const e = TC.el[k]; if (e.on1 !== on) { e.on1 = on; e.style.display = on ? '' : 'none'; if (!on) e.classList.remove('dn'); } }
function tcWord(e, s, v, red) { if (e.s1 !== s) { e.s1 = s; e.lastElementChild.textContent = tt(s); } const w = Math.round(clamp(v || 0, 0, 1) * 100); if (e.w1 !== w) { e.w1 = w; e.firstElementChild.style.width = w + '%'; } if (e.r1 !== red) { e.r1 = red; e.classList.toggle('red', !!red); } }
function tcButtons() {
  const car = ME.car, dead = ME.dead, m = mini, k = m ? m.k || 'dial' : '', free = !dead && !m, G1 = G0(), E = TC.el; let a = '', b = '', av = 0, red = 0; TC.want = 'e'; TC.want2 = 'e';
  if (m) { if (k === 'pick') a = 'Set'; else if (k === 'dial') a = 'Tap'; if (a) { TC.want = 'f'; red = 1; } } else if (dead) { if (ME.down > 0) { a = 'Give up'; TC.want = 'x'; av = quitT; } } else if (P.cuff > 0) { a = 'Break free'; TC.want = 'f'; red = 1; av = P.strug || 0; }
  else if (act && act.mash) { a = act.label || 'Smash it'; TC.want = 'f'; red = 1; av = act.n ? act.done / act.n : 0; if (act.pick) b = act.pick; } else if (act) { a = act.label; av = act.p || 0; }
  let near0 = 0; if (free && !car) for (const c of cars) if (!c.boom && hyp(c.x - P.x, c.y - P.y) < 52) { near0 = 1; break; }
  tcShow('tact', !!a); if (a) tcWord(E.tact, a, av, red); tcShow('tact2', !!b); if (b) tcWord(E.tact2, b, act.p, 0);
  const st0 = free && !WATCH; tcShow('tmove', st0 && !(car && ME.pass)); tcShow('taim', st0); tcShow('tgun', st0); tcShow('tb-swap', st0); tcShow('tb-aim', st0 && !car); tcShow('tb-reload', st0 && !G1.melee && (st.mags[G1.id] || 0) < G1.mag && (st.ammo[G1.id] || 0) > 0); tcShow('tb-bag', st0 && !car && st.bags.length > 0); tcShow('tb-wear', st0 && !car && !!(st.fit.mask || st.fit.spare)); { const on = !!(st.fit.on && st.fit.mask) || !!WT.can; if (E.wr1 !== on) { E.wr1 = on; E['tb-wear'].classList.toggle('lit', on); } } tcShow('tb-ride', st0 && !(P.cuff > 0) && (!!car || !!near0) && !(act && act.mash)); if (E.car1 !== !!car) { E.car1 = !!car; E['tb-ride'].innerHTML = tcIco(car ? 'out' : 'car'); }
  const dr = st0 && !!car && !ME.pass; tcShow('tb-brake', dr); tcShow('tb-slide', dr); tcShow('tb-note', st0 && !!car && !live()); tcShow('tb-stop', !!m); for (const q of ['w', 's']) tcShow('tb-' + q, k === 'code'); for (const q of ['a', 'd']) tcShow('tb-' + q, k === 'code' || k === 'lift' || !!WATCH);
  const c = (car && !dead ? 'car' : '') + (k ? ' tmini m-' + k : '') + (WATCH ? ' watch' : ''); if (E.c1 !== c) { E.c1 = c; $('touch').className = c; E.tmove.home = E.taim.home = 0; } for (const [n, q] of [['tmove', 'm'], ['taim', 'a']]) if (TC.id[q] === null && (E[n].hx !== view.w || !E[n].home)) { const [x, y] = tcHome(q); tcPut(q, x, y, 0, 0, 0); E[n].hx = view.w; E[n].home = 1; } else if (TC.id[q] !== null) E[n].home = 0;
}
function tcDrive(c) { // point the stick where you want to go, and the car turns that way
  const f = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a); let thr = 0, s = 0; c.brake = !!TC.hb;
  if (TC.mv) { let to = Math.atan2(TC.my, TC.mx); if (f > 70 && !TC.hb) { if ((TC.rt = (TC.rt || 0) - 1) < 0) { TC.rt = 3; TC.road = onRoad(c.x + c.vx * .3, c.y + c.vy * .3, 58); } const o = TC.road; if (o) { const d = angd(to, Math.atan2(o.ty, o.tx)), e = Math.abs(d) > Math.PI / 2 ? d - Math.sign(d) * Math.PI : d; if (Math.abs(e) < .6) to += e * .6; } } // thumbs aren't rulers: close enough to the way the street goes means along the street
    const da = angd(c.a, to), A = Math.abs(da), safe = Math.max(120, 330 - A * 170); TC.rev = TC.rev ? A > 1.75 && f < 60 : A > 2.4 && f < 40 && !TC.br;
    if (TC.rev) { thr = -1; s = -clamp(angd(c.a + Math.PI, to) * 2.2, -1, 1); } else { s = clamp(da * 2.7, -1, 1); const top = c.max * .82; thr = TC.mag > .72 || f < top * TC.mag ? 1 : 0; if (A > 1.9 && f > 90) { c.brake = true; thr = .25; } else if (A > .35 && f > safe && !TC.hb) thr = -.7; if (f < -8) s = -s; } } else TC.rev = 0;
  if (TC.br) { thr = -1; if (f < -8 && !TC.rev && TC.mv) s = -clamp(angd(c.a, Math.atan2(TC.my, TC.mx)) * 2.2, -1, 1); } c.thr = thr; c.st = s;
}

/* ---------- sound on a phone: nothing plays until you touch the screen, and only on players that were started by a touch ---------- */
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
function tcWake() { snd.start(); if (TC.snd || !TC.on) return; TC.snd = [0, 1, 2].map(() => { const a = new Audio(SILENCE); a.volume = .5; if (a.volume !== .5 && snd.ctx) try { const g0 = snd.ctx.createGain(); snd.ctx.createMediaElementSource(a).connect(g0).connect(snd.ctx.destination); let v = 1; Object.defineProperty(a, 'volume', { get: () => v, set: n => { v = n; g0.gain.value = n; } }); } catch (e) { } const p = a.play(); if (p) p.then(() => { if (a.src === SILENCE) a.pause(); }).catch(() => { }); return a; }); } // an iPhone won't let a page turn a player down, so that goes through the mixer
const tcBox = (i, src) => { const a = TC.on && TC.snd && TC.snd[i]; if (!a) return src ? new Audio(src) : null; a.pause(); a.ontimeupdate = null; if (src) a.src = src; return a; };
const tcFull = () => { if (!TC.on || !TC.phone || !tcTop || document.fullscreenElement || !document.documentElement.requestFullscreen) return; const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { }); };

function tcInit() {
  tcBuild(); const T0 = hooks.toast; hooks.toast = s => T0(P === ME ? tt(s) : s); const ft = g.fillText.bind(g), sk = g.strokeText.bind(g), mt = g.measureText.bind(g); g.fillText = (s, x, y) => ft(TC.on || PAD.on ? tt(s) : s, x, y); g.strokeText = (s, x, y) => sk(TC.on || PAD.on ? tt(s) : s, x, y); g.measureText = s => mt(TC.on || PAD.on ? tt(s) : s);
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tcSet(true); else if (e.pointerType === 'mouse' && e.isTrusted && TC.on && mode === 'play') tcSet(false); }, true); addEventListener('keydown', e => { if (e.isTrusted && TC.on && mode === 'play' && !e.isComposing) tcSet(false); }, true);
  for (const k of ['touchend', 'click']) addEventListener(k, () => { if (TC.on) tcWake(); }, true); addEventListener('resize', tcFit); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (TC.on) tcWatch(); }); setInterval(() => { if (TC.on) tcWatch(); }, 200); addEventListener('orientationchange', () => setTimeout(tcFit, 250)); document.addEventListener('visibilitychange', () => { if (document.hidden && TC.on && mode === 'play') pause(); });
  for (const k of ['play', 'online_', 'resume']) $(k).addEventListener('click', tcFull); if (matchMedia('(pointer:coarse)').matches && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)) tcSet(true);
  if (TC.on && tcTop && /iPhone/.test(navigator.userAgent) && !navigator.standalone) { const p = document.createElement('small'); p.id = 'thome'; p.textContent = 'For full screen, tap Share, then Add to Home Screen.'; $('titlein').append(p); }
}
addEventListener('DOMContentLoaded', tcInit); // once the rest of the game is there
