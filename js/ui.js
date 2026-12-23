// REDLINE - menus, messages, input and the main loop.
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPT = { vol: .7, voice: true, hi: true }; try { Object.assign(OPT, JSON.parse(localStorage.getItem('redline-opt') || '{}')); } catch (e) { }
const applyOpt = () => { snd.setVol(OPT.vol); snd.voice = OPT.voice; if (quality !== +OPT.hi) { quality = +OPT.hi; resize(); } try { localStorage.setItem('redline-opt', JSON.stringify(OPT)); } catch (e) { } };
const loadSave = () => { try { const s = JSON.parse(localStorage.getItem('redline1')); return s && s.v === 1 ? Object.assign(FRESH(), s) : null; } catch (e) { return null; } };
const show = id => { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.classList.toggle('playing', mode === 'play'); $('hudtext').hidden = mode !== 'play'; };
const setMode = (m, id) => { mode = m; mouse.down = false; for (const k in keys) keys[k] = false; show(id || ''); if (m !== 'play') { const b = id && ($(id).querySelector('button.go:not([hidden])') || $(id).querySelector('button')); if (b) b.focus({ preventScroll: true }); } };

/* ---------- messages ---------- */
let toastT = 0; hooks.toast = s => { const e = $('toast'); e.textContent = s; e.classList.add('on'); toastT = 3.2; };
const msgs = []; let msgT = 0, radioT = 14, radioI = 0, radioOn = 0, lastR = -1;
const nines = s => msgs.push(['Nines', s]);
hooks.radio = s => { if (radioOn > 0) { rq.push(s); return; } $('radio').hidden = false; $('rtext').textContent = s; radioOn = 2.5 + s.length * .062; snd.talk = 1; snd.play('static'); snd.say(s); }; const rq = [];
function talkTick(dt) {
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if (msgT > 0) { if ((msgT -= dt) <= 0) $('msg').hidden = true; } else if (msgs.length) { const [w, s] = msgs.shift(); $('mwho').textContent = w; $('mtext').textContent = s; $('msg').hidden = false; msgT = 3 + s.length * .055; snd.play('msg'); }
  if (radioOn > 0) { if ((radioOn -= dt) <= 0) { $('radio').hidden = true; snd.talk = 0; radioT = 16 + R() * 12; if (rq.length) hooks.radio(rq.shift()); } }
  else if (P.car && msgT <= 0 && (radioT -= dt) < 0) { if (!st.home && radioI < RADIO_FIRST.length) { hooks.radio(RADIO_FIRST[radioI++]); } else { let i; do i = R() * RADIO.length | 0; while (i === lastR); lastR = i; hooks.radio(RADIO[i]); } }
}
hooks.changed = () => {
  const j = JOBS[st.job]; let t, s;
  if (!st.home) { t = 'Go home'; s = P.car ? 'Follow the red dot to your garage. Go in and use the marked spot.' : 'Get in the car by the gate. Press F.'; }
  else if (st.key) { t = 'Get back to the garage'; s = heat > 0 ? 'Shake the cops first if you can.' : 'Drop off ' + (JOBS.find(q => q.id === st.key) || j).grab + '.'; }
  else if (j) { t = 'Rob ' + j.place; s = 'Grab ' + j.grab + '. ' + j.tip; } else { t = 'Lay low, stack money'; s = 'Chapter one is done. The whole city is open.'; }
  $('otitle').textContent = t; $('otext').textContent = s;
};
let seq = null; // story cards
function cards(list, then) { seq = { list, i: 0, then }; setMode('cards', 'cards'); card(); }
function card() { const c = seq.list[seq.i]; $('ctitle').textContent = c[0]; $('ctext').textContent = c[1]; $('cnum').textContent = (seq.i + 1) + ' of ' + seq.list.length; $('cnext').textContent = seq.i === seq.list.length - 1 ? 'Go' : 'Next'; snd.play('static'); snd.say(c[1]); }
$('cnext').onclick = () => { if (++seq.i >= seq.list.length) { snd.hush(); const f = seq.then; seq = null; f(); } else card(); };
$('cskip').onclick = () => { snd.hush(); const f = seq.then; seq = null; f(); };

/* ---------- starting ---------- */
function begin(s) {
  st = s; people = []; cars = []; bullets = []; parts = []; decals = []; pickups = []; heat = 0; time = 0; solid.set(solid0); chunks.clear(); parkSpots.forEach(p => p.used = 0); buildings.forEach(b => { if (b) { b.live = false; if (!b.tower) resetB(b); } });
  JOBS.forEach((j, i) => { if (i < st.job) jobB[j.id].score.got = true; }); if (st.key) jobB[st.key].score.got = true;
  P.car = null; P.dead = 0; P.hp = 100; P.gun = st.guns.pistol ? 'pistol' : 'fists'; P.a = P.w = 0; const h = st.home ? world.home.spot : world.start; P.x = st.home && st.x ? st.x : h.x; P.y = st.home && st.y ? st.y : h.y; if (blocksWalk(tileAt(P.x, P.y))) { P.x = h.x; P.y = h.y; }
  lk.x = P.x; lk.y = P.y; cam.x = P.x; cam.y = P.y; spawnHomeCar(); radioT = 1.5; radioI = 0; msgs.length = 0; hooks.changed();
}
$('new').onclick = () => { snd.start(); if (loadSave() && !$('new').dataset.sure) { $('new').dataset.sure = 1; $('new').textContent = 'Erase my save and start over'; return; } begin(FRESH()); cards(INTRO, () => { setMode('play'); nines('You’re out. Car’s by the gate. Come to the garage, I left you something.'); }); };
$('cont').onclick = () => { snd.start(); const s = loadSave(); if (!s) return; begin(s); setMode('play'); };
hooks.firstHome = () => { st.home = 1; st.guns.pistol = 1; st.mags.pistol = 12; st.ammo.pistol = 36; setGun('pistol'); nines('Table’s got a pistol and three mags. Press 1 to put it away, 2 to pull it out. People get nervous when it’s out.'); nines(JOBS[0].brief); hooks.toast('Got a pistol'); };
hooks.jobDone = j => {
  hooks.toast(j.title + ' done. +$' + j.pay); nines(j.done); const n = JOBS[st.job];
  if (n) { nines(n.brief); setTimeout(() => hooks.radio(j.radio), 1500); } else cards(CHAPTER_END, () => { setMode('play'); hooks.radio(j.radio); });
};
hooks.dead = lost => { snd.hush(); setTimeout(() => { const b = level(); $('dtext').textContent = 'You lost everything in your bag' + (lost ? ' and $' + lost + ' in hospital bills.' : '.'); $('dtip').textContent = P.car ? '' : pick(['Shoot from doorways. They can’t hit what they can’t see.', 'Police heat drops once nobody can see you. Indoors works.', 'Heavier guns swing slower. Line up before you step out.', 'Look through a window before you kick a door.']); setMode('dead', 'dead'); }, 1500); };
$('again').onclick = () => { respawn(); hooks.changed(); setMode('play'); };

/* ---------- shops ---------- */
hooks.shop = k => { shopK = k; drawShop(); setMode('shop', 'shop'); }; let shopK = '';
function drawShop() {
  const rows = [], row = (name, text, price, id, have, no) => rows.push(`<li><div><b>${esc(name)}</b><span>${esc(text)}</span></div>${have ? `<em>${esc(have)}</em>` : `<button data-buy="${id}" ${no || st.cash < price ? 'disabled' : ''}>${price ? '$' + price.toLocaleString('en-US') : 'Use'}</button>`}</li>`);
  if (shopK === 'guns') { $('stitle').textContent = 'Loud & Clear Guns'; for (const q of GUNS) if (!q.melee) { const heavy = q.turn > 4 ? 'Swings fast.' : q.turn > 3 ? 'Swings quick, kicks a little.' : q.turn > 2.3 ? 'Heavy. Slow to swing.' : 'Heaviest. Aim early.'; if (st.guns[q.id]) row(q.name + ' ammo', `${q.ammo} rounds. You have ${(st.ammo[q.id] || 0) + (st.mags[q.id] || 0)}.`, q.ammoCost, 'a:' + q.id); else row(q.name, heavy + (q.car ? ' Works from a car.' : ' Too big for a car.'), q.price, 'g:' + q.id); } row('Vest', 'Soaks up over half of each hit until it wears out.', 400, 'vest', st.armor >= 100 ? 'Wearing it' : ''); }
  else if (shopK === 'tools') { $('stitle').textContent = 'Hank’s Hardware'; for (const t of TOOLS) row(t.name, t.text, t.price, 't:' + t.id, st.tools[t.id] ? 'Got it' : t.after && !st.tools[t.after] ? 'Buy the gym bag first' : ''); }
  else { $('stitle').textContent = 'Your garage'; row('Rest and patch up', 'Full health.', 0, 'heal', P.hp >= 100 ? 'Healthy' : ''); row('Sleep', 'Skip ahead six hours. Saves the game.', 0, 'sleep'); }
  $('scash').textContent = '$' + st.cash.toLocaleString('en-US'); $('slist').innerHTML = rows.join('');
}
$('slist').onclick = e => { const id = e.target.dataset && e.target.dataset.buy; if (!id) return; const [a, b] = id.split(':'), pay = n => { if (st.cash < n) return false; st.cash -= n; snd.play('cash'); return true; };
  if (a === 'g') { const q = gunOf(b); if (pay(q.price)) { st.guns[b] = 1; st.mags[b] = q.mag; st.ammo[b] = (st.ammo[b] || 0) + q.ammo; P.gun = b; } } else if (a === 'a') { const q = gunOf(b); if (pay(q.ammoCost)) st.ammo[b] = (st.ammo[b] || 0) + q.ammo; } else if (a === 't') { if (pay(TOOLS.find(t => t.id === b).price)) st.tools[b] = 1; } else if (id === 'vest') { if (pay(400)) st.armor = 100; } else if (id === 'heal') P.hp = 100; else if (id === 'sleep') { st.clock = (st.clock + 6) % 24; P.hp = 100; heat = 0; hooks.toast('Saved.'); }
  save(); drawShop(); };
$('sclose').onclick = () => setMode('play');

/* ---------- pause and map ---------- */
function pause() { save(); drawBig(); setMode('pause', 'pause'); snd.hush(); }
$('resume').onclick = () => setMode('play'); $('quit').onclick = () => { save(); toTitle(); };
$('vol').value = OPT.vol * 100; $('vol').oninput = e => { OPT.vol = e.target.value / 100; applyOpt(); };
const tog = (id, k) => { const f = () => { $(id).setAttribute('aria-pressed', OPT[k]); $(id).textContent = OPT[k] ? 'On' : 'Off'; }; f(); $(id).onclick = () => { OPT[k] = !OPT[k]; f(); applyOpt(); if (k === 'voice') snd.hush(); }; }; tog('voice', 'voice'); tog('hi', 'hi');
function drawBig() { const c = $('bigmap'), s = 2; c.width = MW * s; c.height = MH * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(mapC, 0, 0, MW * s, MH * s); x.font = '700 15px "Saira Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; for (const m of marks()) { const X = m.x / T * s, Y = m.y / T * s; x.fillStyle = '#0d0c0e'; x.beginPath(); x.arc(X, Y, m.big ? 9 : 7, 0, TAU); x.fill(); x.fillStyle = m.c; x.beginPath(); x.arc(X, Y, m.big ? 6 : 4.4, 0, TAU); x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(10,9,12,.9)'; x.strokeText(m.l, X, Y - 13); x.fillStyle = '#f3ead4'; x.fillText(m.l, X, Y - 13); } x.save(); x.translate(P.x / T * s, P.y / T * s); x.rotate(P.car ? P.car.a : P.a); x.fillStyle = '#fff'; x.strokeStyle = '#0d0c0e'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, -7); x.lineTo(-4, 0); x.lineTo(-8, 7); x.closePath(); x.stroke(); x.fill(); x.restore(); }

/* ---------- input ---------- */
const KEY = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' };
addEventListener('keydown', e => {
  const k = KEY[e.key.toLowerCase()] || e.key.toLowerCase(); if (mode === 'cards' && (k === 'enter' || k === ' ') && !e.repeat) { e.preventDefault(); $('cnext').click(); return; }
  if (mode === 'pause' || mode === 'shop') { if ((k === 'escape' || k === 'm' || k === 'p' || (k === 'e' && mode === 'shop')) && !e.repeat) { e.preventDefault(); setMode('play'); keys.eUsed = 1; } return; } if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['w', 'a', 's', 'd', ' ', 'tab', '/', "'"].includes(k)) e.preventDefault(); if (k === 'e' && !keys.e) keys.eUsed = 0; keys[k] = true; if (e.shiftKey) keys.shift = true; if (e.repeat || P.dead) return;
  if (k === ' ' && !P.car) { mouse.down = mouse.hit = true; } if (k === 'escape' && mini) { mini = null; keys.escape = false; return; } if (k === 'escape' || k === 'p' || k === 'm') { keys[k] = false; pause(); return; } if (k === 'r') reload();
  if (k >= '1' && k <= '5') { const q = GUNS[k - 1]; if (q && st.guns[q.id]) setGun(q.id); } if (k === 'q') cycle(1);
  if (k === 'f') { mini = null; if (P.car) exitCar(); else { let b = null, bd = 44; for (const c of cars) { const d = hyp(c.x - P.x, c.y - P.y) - 8; if (!c.boom && d < bd && los(P.x, P.y, c.x, c.y, blocksWalk)) { bd = d; b = c; } } if (b) enterCar(b); else hooks.toast('No car close enough.'); } hooks.changed(); }
});
addEventListener('keyup', e => { const k = KEY[e.key.toLowerCase()] || e.key.toLowerCase(); keys[k] = false; if (k === ' ') mouse.down = false; if (k === 'shift') keys.shift = false; });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }); cv.addEventListener('mousedown', e => { if (mode === 'play' && e.button === 0) { mouse.down = mouse.hit = true; snd.start(); } }); addEventListener('mouseup', () => mouse.down = false);
cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; if (mode === 'play' && !window.RLtest) pause(); });
const cycle = d => { const o = GUNS.filter(q => st.guns[q.id] && (!P.car || q.melee || q.car)), i = o.findIndex(q => q.id === P.gun); setGun(o[(i + d + o.length) % o.length].id); }; let wheelT = 0; addEventListener('wheel', e => { if (mode === 'play' && time - wheelT > .12 && Math.abs(e.deltaY) > 3) { wheelT = time; cycle(e.deltaY > 0 ? 1 : -1); } }, { passive: true });

/* ---------- loop ---------- */
function toTitle() { snd.hush(); $('cont').hidden = !loadSave(); $('new').textContent = 'New game'; delete $('new').dataset.sure; st = FRESH(); people = []; cars = []; time = 0; P.car = null; P.x = NC(4, 3).x + 330; P.y = NC(4, 3).y; cam.x = P.x; cam.y = P.y; setMode('title', 'title'); }
let last = 0, slow = 0, acc = 0;
function loop(t) {
  const raw = Math.min(.1, (t - last) / 1000 || .016); last = t; if (!window.RLtest) tick(raw); requestAnimationFrame(loop);
  if (mode === 'play' && quality && !OPT.tuned) { slow = raw > .034 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 5) { OPT.hi = false; OPT.tuned = 1; $('hi').textContent = 'Off'; applyOpt(); } }
}
function tick(raw) {
  if (mode === 'play') { for (let r = raw; r > 0; r -= 1 / 60) step(Math.min(r, 1 / 60)); talkTick(raw); if (mode !== 'play') return; if (heat > 0 !== tick.h) { tick.h = heat > 0; hooks.changed(); } }
  else if (mode === 'title') { time += raw; blink += 0; cam.x = NC(4, 3).x + 330 + Math.sin(time * .05) * 420; cam.y = NC(4, 3).y + Math.sin(time * .037) * 60; P.x = cam.x; P.y = cam.y; const v = view.w; for (const c of cars) if (c.ai === 'traffic') trafficAI(c, raw); if (cars.length < 16 && R() < .2) spawnTraffic(); cars = cars.filter(c => hyp(c.x - P.x, c.y - P.y) < 1300); }
  snd.tick(raw, mode === 'play'); frame(raw);
}
applyOpt(); toTitle(); document.fonts && document.fonts.load('800 italic 20px "Saira Condensed"').then(() => buildings.forEach(b => b && (b.rc = null))).catch(() => { });
requestAnimationFrame(loop);
