// REDLINE - menus, messages, input and the main loop.
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPT = { vol: .7, voice: true, hi: true }; try { Object.assign(OPT, JSON.parse(localStorage.getItem('redline-opt') || '{}')); } catch (e) { }
const applyOpt = () => { snd.setVol(OPT.vol); snd.voice = OPT.voice; if (quality !== +OPT.hi) { quality = +OPT.hi; resize(); } try { localStorage.setItem('redline-opt', JSON.stringify(OPT)); } catch (e) { } };
const SLOTS = 3, readSlot = i => { try { const s = JSON.parse(localStorage.getItem(SLOTKEY(i))); return s && s.v === 1 ? Object.assign(FRESH(), fixSave(s)) : null; } catch (e) { return null; } };
try { const old = localStorage.getItem('redline1'); if (old) { if (!localStorage.getItem(SLOTKEY(0))) localStorage.setItem(SLOTKEY(0), old); localStorage.removeItem('redline1'); } } catch (e) { } // the single save from before becomes file 1
const playedFor = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + 'h ' + m % 60 + 'm' : m + 'm'; };
const show = id => { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.classList.toggle('playing', mode === 'play'); $('hudtext').hidden = mode !== 'play'; };
const setMode = (m, id) => { mode = m; mouse.down = false; for (const k in keys) keys[k] = false; show(id || ''); if (m !== 'play') { const b = id && ($(id).querySelector('button.go:not([hidden])') || $(id).querySelector('button')); if (b) b.focus({ preventScroll: true }); } };

/* ---------- messages ---------- */
let toastT = 0; hooks.toast = s => { const e = $('toast'); e.textContent = s; e.classList.add('on'); toastT = 3.2; };
const msgs = []; let msgT = 0, radioT = 14, radioI = 0, radioOn = 0, lastR = -1;
const nines = s => msgs.push(['Nines', s]); hooks.nines = nines;
hooks.radio = s => { if (radioOn > 0) { rq.push(s); return; } $('radio').hidden = false; $('rtext').textContent = s; radioOn = Math.max(snd.dur(s) + 1, 2.5 + s.length * .05); snd.talk = 1; snd.play('static'); snd.say(s); }; const rq = [];
function talkTick(dt) {
  const w = M && M.warn > 0 && !P.dead; $('away').hidden = !w; if (w) $('awayn').textContent = Math.ceil(AWAY - M.warn); if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on'); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if (msgT > 0) { if ((msgT -= dt) <= 0) $('msg').hidden = true; } else if (msgs.length) { const [w, s] = msgs.shift(); $('mwho').textContent = w; $('mtext').textContent = s; $('msg').hidden = false; msgT = 3 + s.length * .055; snd.play('msg'); }
  if (radioOn > 0) { if ((radioOn -= dt) <= 0) { $('radio').hidden = true; snd.talk = 0; radioT = 16 + R() * 12; if (rq.length) hooks.radio(rq.shift()); } }
  else if (P.car && msgT <= 0 && (radioT -= dt) < 0) { if (!st.home && radioI < RADIO_FIRST.length) { hooks.radio(RADIO_FIRST[radioI++]); } else { let i; do i = R() * RADIO.length | 0; while (i === lastR); lastR = i; hooks.radio(RADIO[i]); } }
}
hooks.changed = () => {
  const j = JOBS[st.job]; let t, s;
  if (!st.home) { t = 'Go home'; s = P.car ? 'Follow the red dot to your garage. Go in and use the marked spot.' : 'Get in the car by the gate. Press F.'; }
  else if (st.key) { t = 'Get back to the garage'; s = heat > 0 ? unseen ? 'Cops are going to the store. Get out before they see you.' : 'Shake the cops first if you can.' : 'Drop off ' + (JOBS.find(q => q.id === st.key) || j).grab + '.'; }
  else if (M) { t = 'Rob ' + j.place; s = 'Grab ' + j.grab + '. ' + j.tip; }
  else if (j) { t = 'Free roam'; s = 'Do what you want. Nines has a job for you at ' + j.meet.name + '. Drive there to start it. T changes where the GPS points.'; } else { t = 'Lay low, stack money'; s = 'Chapter one is done. The whole city is open.'; }
  $('otitle').textContent = t; $('otext').textContent = s;
};
let seq = null; // story cards
function cards(list, then) { seq = { list, i: 0, then }; setMode('cards', 'cards'); card(); }
function card() { const c = seq.list[seq.i]; $('ctitle').textContent = c[0]; $('ctext').textContent = c[1]; $('cnum').textContent = (seq.i + 1) + ' of ' + seq.list.length; $('cnext').textContent = seq.i === seq.list.length - 1 ? 'Go' : 'Next'; snd.play('static'); snd.say(c[1]); }
$('cnext').onclick = () => { if (++seq.i >= seq.list.length) { snd.hush(); const f = seq.then; seq = null; f(); } else card(); };
$('cskip').onclick = () => { snd.hush(); const f = seq.then; seq = null; f(); };

/* ---------- starting ---------- */
function begin(s) {
  st = s; people = []; cars = []; bullets = []; parts = []; decals = []; pickups = []; heat = 0; time = 0; floats.length = 0; heatGoal = respond = onWay = 0; unseen = false; solid.set(solid0); for (const l of [trees, lamps, props]) for (const p of l) fixOne(p); gpsPick = 0; gpsT = 0; chunks.clear(); parkSpots.forEach(p => p.used = 0); buildings.forEach(b => { if (b) { b.live = false; if (!b.tower) resetB(b); } });
  M = null; st.key = null; JOBS.forEach((j, i) => { if (i < st.job) jobB[j.id].score.got = true; });
  P.car = null; P.dead = 0; P.hp = MAXHP; P.gun = st.carry[0] && !(handsFull() && isLong(gunOf(st.carry[0]))) ? st.carry[0] : 'fists'; NB.car = null; NB.st = 'off'; NB.sayT = 0; P.a = P.w = 0; const h = st.home ? world.home.spot : world.start; P.x = st.home && st.x ? st.x : h.x; P.y = st.home && st.y ? st.y : h.y; if (blocksWalk(tileAt(P.x, P.y)) || (bAt(P.x, P.y) && bAt(P.x, P.y) !== world.home.id)) { P.x = h.x; P.y = h.y; }
  lk.x = P.x; lk.y = P.y; cam.x = P.x; cam.y = P.y; spawnHomeCar(); radioT = 1.5; radioI = 0; msgs.length = 0; hooks.changed();
}
/* ---------- save files ---------- */
$('play').onclick = () => { snd.start(); openFiles(0); };
$('fback').onclick = () => setMode('title', 'title');
const miniTach = v => { const A = q => Math.PI * (.75 + 1.5 * q), p = (q, r) => (50 + Math.cos(A(q)) * r).toFixed(1) + ' ' + (50 + Math.sin(A(q)) * r).toFixed(1); let h = `<path d="M${p(0, 42)}A42 42 0 1 1 ${p(.7, 42)}" fill="none" stroke="#6b655c" stroke-width="5"/><path d="M${p(.7, 42)}A42 42 0 0 1 ${p(1, 42)}" fill="none" stroke="#e0382a" stroke-width="5"/>`; return `<svg viewBox="0 0 100 92" aria-hidden="true">${h}<path d="M50 50L${p(v, 34)}" stroke="#ff5a48" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="5.5" fill="#d8cfba"/></svg>`; };
function openFiles(at) {
  $('fpop').hidden = true; $('slots').innerHTML = Array.from({ length: SLOTS }, (_, i) => { const s = readSlot(i), n = JOBS.length; return `<button data-slot="${i}"><b>File ${i + 1}</b>${miniTach(s ? Math.min(1, s.job / n) : 0)}${s ? `<i>${s.job >= n ? 'Chapter one done' : s.job + ' of ' + n + ' jobs done'}</i><span>$${Number(s.cash).toLocaleString('en-US')}</span><span>${playedFor(s.played)} played</span>` : '<i>New game</i><span>Empty</span>'}</button>`; }).join('');
  setMode('files', 'files'); $('slots').children[at].focus({ preventScroll: true });
}
$('slots').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.slot, s = readSlot(i); if (s) filePop(i, s); else newFile(i); };
function newFile(i) { SLOT = i; document.body.classList.remove('killed'); begin(FRESH()); save(); cards(INTRO, () => { setMode('play'); nines('You’re out. Car’s by the gate. Come to the garage, I left you something.'); }); }
let popI = 0;
function filePop(i, s) { popI = i;
  const ask = (h, a, fa, b, fb) => { $('fph').textContent = h; $('fp1').textContent = a; $('fp1').onclick = fa; $('fp2').textContent = b; $('fp2').onclick = fb; $('fpop').hidden = false; $('fp1').focus(); };
  ask('File ' + (i + 1), 'Continue', () => { SLOT = i; $('fpop').hidden = true; begin(s); setMode('play'); }, 'Delete file', () =>
    ask('Delete file ' + (i + 1) + ' forever?', 'No, keep it', () => openFiles(i), 'Yes, delete it', () => { try { localStorage.removeItem(SLOTKEY(i)); } catch (e) { } snd.play('fail'); openFiles(i); }));
}
$('fp3').onclick = () => openFiles(popI);
hooks.firstHome = () => { st.home = 1; gainGun('pistol'); st.mags.pistol = 12; st.ammo.pistol = 36; setGun('pistol'); nines('Table’s got a pistol and three mags. Press 1 to put it away, 2 to pull it out. People get nervous when it’s out.'); nines('Then come see me at ' + JOBS[0].meet.name + '. I don’t talk jobs on the phone.'); hooks.toast('Got a pistol'); };
hooks.jobDone = j => { gpsPick = 0; gpsT = 0;
  hooks.toast(j.title + ' done. +$' + j.pay); nines(j.done); if (NB.st === 'home') ninesSay(pick(['There he is. Let me see it.', 'You made it. Good work.', 'I heard it on the radio already.'])); const n = JOBS[st.job];
  if (n) { nines('Take a breath. When you want the next one, I’ll be at ' + n.meet.name + '.'); setTimeout(() => hooks.radio(j.radio), 1500); } else cards(CHAPTER_END, () => { setMode('play'); hooks.radio(j.radio); });
};
let bannerT = 0, autoT = 0, endAt = 0;
hooks.started = j => { $('bname').textContent = j.title; $('bsub').textContent = 'Rob ' + j.place; $('banner').classList.add('on'); bannerT = 3.6; talkReset(); nines(j.brief); };
const talkReset = () => { msgs.length = 0; msgT = 0; $('msg').hidden = true; radioOn = 0; rq.length = 0; $('radio').hidden = true; snd.talk = 0; snd.hush(); toastT = 0; $('toast').classList.remove('on'); };
function endScreen(kia, why, tip) {
  talkReset(); $('away').hidden = true; $('banner').classList.remove('on'); $('dhead').textContent = kia ? 'KIA' : 'Mission failed'; $('dead').classList.toggle('kia', kia); $('dfail').hidden = !(kia && M); $('dtext').textContent = why; $('dtip').textContent = tip || '';
  $('again').textContent = M ? 'Restart mission' : 'Get back up'; $('droam').hidden = !M; endAt = performance.now(); setMode('dead', 'dead'); autoT = M ? 8 : 0; autoTick(0);
}
function autoTick(dt) { if (!autoT) { $('dauto').textContent = ''; return; } autoT = Math.max(.001, autoT - dt); $('dauto').textContent = 'Restarting in ' + Math.ceil(autoT); if (autoT <= .001) $('again').click(); }
hooks.dead = lost => {
  document.body.classList.add('killed'); $('banner').classList.remove('on'); talkReset(); const on = M, why = P.why || 'You got shot.';
  setTimeout(() => { if (!P.dead || mode !== 'play') return; endScreen(true, why + (on ? '' : ' ' + (st.lostBags ? 'You lost the ' + (st.lostBags > 1 ? 'bags' : 'bag') + ' you were carrying' : 'You lost nothing') + (lost ? (st.lostBags ? ' and' : ' but') + ' paid $' + lost + ' to the hospital.' : '.')), pick(['Shoot from doorways. They can’t hit what they can’t see.', 'Police heat drops once nobody can see you. Indoors works.', 'Heavier guns swing slower. Line up before you step out.', 'Look through a window before you kick a door.', 'A vest from Loud & Clear soaks up over half of each hit.'])); }, 2200);
};
hooks.failed = why => endScreen(false, why, 'Stay inside the dashed ring on the map while you’re on a job.');
$('again').onclick = () => { if (performance.now() - endAt < 700) return; autoT = 0; // ignore keys you were still mashing
  document.body.classList.remove('killed'); if (M) restartJob(); else respawn(); hooks.changed(); setMode('play'); };
$('droam').onclick = () => { autoT = 0; document.body.classList.remove('killed'); if (P.dead) respawn(); else quitJob(); hooks.changed(); setMode('play'); };

/* ---------- shops ---------- */
hooks.shop = k => { shopK = k; drawShop(); setMode('shop', 'shop'); }; let shopK = '';
let trunkCar = null; hooks.trunk = c => { trunkCar = c; hooks.shop('trunk'); };
function drawShop() {
  const rows = [], btn = (id, label, off) => `<button data-buy="${id}" ${off ? 'disabled' : ''}>${label}</button>`, usd = n => '$' + n.toLocaleString('en-US');
  const line = (name, text, right, bar) => rows.push(`<li><div><b>${esc(name)}</b>${text ? `<span>${esc(text)}</span>` : ''}${bar === undefined ? '' : `<i class="fill"><i style="width:${Math.round(bar * 100)}%"></i></i>`}</div><div class="rb">${right}</div></li>`), done = t => `<em>${esc(t)}</em>`;
  const swap = q => st.carry.includes(q.id) ? btn('gs:' + q.id, 'Stow') : btn('gc:' + q.id, 'Carry', !canCarry(q.id)), where = q => st.carry.includes(q.id) ? 'On you.' : canCarry(q.id) ? 'In storage.' : `In storage. You’re already carrying two ${isLong(q) ? 'long guns' : 'handguns'}.`;
  const owned = GUNS.filter(q => !q.melee && st.guns[q.id]); let note = '';
  if (shopK === 'guns') {
    $('stitle').textContent = 'Loud & Clear Guns'; note = 'You carry two handguns and two long guns. The rest wait in your trunk, your garage or here.';
    for (const q of GUNS) if (!q.melee) { const feel = q.turn > 4 ? 'Swings fast.' : q.turn > 3.6 ? 'Slow to fire, hits hard.' : q.turn > 3 ? 'Swings quick, kicks a little.' : q.turn > 2.3 ? 'Heavy. Slow to swing.' : 'Heaviest. Aim early.'; if (st.guns[q.id]) line(q.name, `${where(q)} ${(st.ammo[q.id] || 0) + (st.mags[q.id] || 0)} rounds.`, swap(q) + btn('a:' + q.id, `+${q.ammo} for ${usd(q.ammoCost)}`, st.cash < q.ammoCost)); else line(q.name, `${feel} ${isLong(q) ? 'Long gun.' : 'Handgun.'}${q.car ? ' Works from a car.' : ''}`, btn('g:' + q.id, usd(q.price), st.cash < q.price)); }
    line('Vest', 'Soaks up over half of each hit until it wears out.', st.armor >= 100 ? done('Wearing it') : btn('vest', usd(400), st.cash < 400));
  } else if (shopK === 'tools') { $('stitle').textContent = 'Hank’s Hardware'; for (const t of TOOLS) line(t.name, t.text, st.tools[t.id] ? done('Got it') : btn('t:' + t.id, usd(t.price), st.cash < t.price)); }
  else if (shopK === 'trunk') {
    const c = trunkCar, t = trunkOf(c), cap = trunkCap(c); $('stitle').textContent = c.mine ? 'Your trunk' : 'Trunk'; note = `${t.length} of ${cap} bag spaces used. ` + (c.mine ? 'This car is yours, so bags stay in it. If it blows up, they’re gone.' : 'This isn’t your car. If you lose it, you lose the bags.');
    st.bags.forEach((b, i) => line('Bag on you, ' + usd(bagWorth(b)), bagText(b), btn('bs:' + i, 'Stow', t.length >= cap), bagFill(b) / BAGMAX)); t.forEach((b, i) => line('Bag in trunk, ' + usd(bagWorth(b)), bagText(b), btn('bt:' + i, 'Take', st.bags.length >= BAGS), bagFill(b) / BAGMAX));
    if (!st.bags.length && !t.length) line('No bags', 'Rob something and it goes in a bag.', ''); if (c.mine) for (const q of owned) line(q.name, where(q), swap(q));
  } else {
    $('stitle').textContent = 'Your garage'; if (!cars.some(c => c.mine && !c.boom && hyp(c.x - world.homePark.x, c.y - world.homePark.y) < 900)) { spawnHomeCar(); note = 'Your car’s out front.'; }
    line('Rest and patch up', 'Full health.', P.hp >= MAXHP ? done('Healthy') : btn('heal', 'Use')); if (!M) line('Sleep', 'Skip ahead six hours. Saves the game.', btn('sleep', 'Use')); for (const q of owned) line(q.name, where(q), swap(q)); if (st.bags.length) line('Got bags?', 'Nobody buys them here. Marlo does, at the scrapyard.', '');
  }
  $('snote').textContent = note; $('snote').hidden = !note; $('scash').textContent = usd(st.cash); $('slist').innerHTML = rows.join('');
}
$('slist').onclick = e => { const id = e.target.dataset && e.target.dataset.buy; if (!id) return; const [a, b] = id.split(':'), pay = n => { if (st.cash < n) return false; st.cash -= n; snd.play('cash'); return true; };
  if (a === 'g') { const q = gunOf(b); if (pay(q.price)) { st.mags[b] = q.mag; st.ammo[b] = (st.ammo[b] || 0) + q.ammo; if (gainGun(b) && !(handsFull() && isLong(q))) P.gun = b; } } else if (a === 'a') { const q = gunOf(b); if (pay(q.ammoCost)) st.ammo[b] = (st.ammo[b] || 0) + q.ammo; }
  else if (a === 'gc') { if (canCarry(b)) st.carry.push(b); snd.play('reload'); } else if (a === 'gs') { stowGun(b); snd.play('click'); }
  else if (a === 'bs') { const t = trunkOf(trunkCar); if (t.length < trunkCap(trunkCar)) t.push(...st.bags.splice(+b, 1)); snd.play('door'); } else if (a === 'bt') { if (st.bags.length < BAGS) { st.bags.push(...trunkOf(trunkCar).splice(+b, 1)); if (handsFull() && isLong(G0())) P.gun = 'fists'; } snd.play('door'); }
  else if (a === 't') { if (pay(TOOLS.find(t => t.id === b).price)) st.tools[b] = 1; } else if (id === 'vest') { if (pay(400)) st.armor = 100; } else if (id === 'heal') P.hp = MAXHP; else if (id === 'sleep') { st.clock = (st.clock + 6) % 24; P.hp = MAXHP; heat = 0; hooks.toast('Saved.'); }
  save(); drawShop(); hooks.changed(); const f = $('slist').querySelector('button:not(:disabled)') || $('sclose'); f.focus({ preventScroll: true }); };
$('sclose').onclick = () => setMode('play');

/* ---------- pause and map ---------- */
function pause() { save(); $('prestart').hidden = $('pquit').hidden = !M; $('pfile').textContent = 'File ' + (SLOT + 1) + ', ' + playedFor(st.played) + ' played'; $('quit').textContent = M ? 'Quit to title' : 'Save and quit'; drawBig(); setMode('pause', 'pause'); snd.hush(); }
$('prestart').onclick = () => { talkReset(); restartJob(); setMode('play'); }; $('pquit').onclick = () => { talkReset(); $('banner').classList.remove('on'); quitJob(); setMode('play'); hooks.toast('Job dropped. Free roam.'); };
$('resume').onclick = () => setMode('play'); $('quit').onclick = () => { save(); toTitle(); };
$('vol').value = OPT.vol * 100; $('vol').oninput = e => { OPT.vol = e.target.value / 100; applyOpt(); };
const tog = (id, k) => { const f = () => { $(id).setAttribute('aria-pressed', OPT[k]); $(id).textContent = OPT[k] ? 'On' : 'Off'; }; f(); $(id).onclick = () => { OPT[k] = !OPT[k]; f(); applyOpt(); if (k === 'voice') snd.hush(); }; }; tog('voice', 'voice'); tog('hi', 'hi');
function drawBig() { gpsT = 0; gpsTick(0); const c = $('bigmap'), s = 2; c.width = MW * s; c.height = MH * s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(mapC, 0, 0, MW * s, MH * s); if (gps.pts.length) { x.beginPath(); for (const p of gps.pts) x.lineTo(p.x / T * s, p.y / T * s); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = 'rgba(20,10,24,.8)'; x.lineWidth = 11; x.stroke(); x.strokeStyle = GPSC; x.lineWidth = 6; x.stroke(); } x.save(); x.textAlign = 'center'; x.font = '600 27px "Saira Condensed","Arial Narrow",sans-serif'; x.fillStyle = 'rgba(243,234,212,.6)'; for (const [n, i, q] of DISTRICTS) x.fillText(n, (MX + i * PITCH + 3) * s, (MX + q * PITCH + 9) * s); x.restore(); x.font = '700 21px "Saira Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; for (const m of marks()) { const X = m.x / T * s, Y = m.y / T * s; x.fillStyle = '#0d0c0e'; x.beginPath(); x.arc(X, Y, m.big ? 12 : 9, 0, TAU); x.fill(); x.fillStyle = m.c; x.beginPath(); x.arc(X, Y, m.big ? 8 : 6, 0, TAU); x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(10,9,12,.9)'; x.strokeText(m.l, X, Y - 17); x.fillStyle = '#f3ead4'; x.fillText(m.l, X, Y - 17); } if (M) { const o = goal(); x.setLineDash([8, 7]); x.lineWidth = 2; x.strokeStyle = 'rgba(255,74,56,.75)'; x.beginPath(); x.arc(o.x / T * s, o.y / T * s, M.lim / T * s, 0, TAU); x.stroke(); x.setLineDash([]); } x.save(); x.translate(P.x / T * s, P.y / T * s); x.rotate(P.car ? P.car.a : P.a); x.fillStyle = '#fff'; x.strokeStyle = '#0d0c0e'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, -7); x.lineTo(-4, 0); x.lineTo(-8, 7); x.closePath(); x.stroke(); x.fill(); x.restore(); }

/* ---------- input ---------- */
const KEY = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' };
addEventListener('keydown', e => {
  if (mode === 'title' || mode === 'files') { // arrows move, Enter picks, Esc goes back
    const box = mode === 'title' ? $('title') : $('fpop').hidden ? $('files') : $('fpop'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { const b = [...box.querySelectorAll('button')].filter(q => q.offsetParent); e.preventDefault(); b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); }
    if (e.key === 'Escape' && mode === 'files') { if ($('fpop').hidden) setMode('title', 'title'); else openFiles(0); } return;
  }
  const k = KEY[e.key.toLowerCase()] || e.key.toLowerCase(); if (mode === 'cards' && (k === 'enter' || k === ' ') && !e.repeat) { e.preventDefault(); $('cnext').click(); return; }
  if (mode === 'pause' || mode === 'shop') { if ((k === 'escape' || k === 'm' || k === 'p' || (k === 'e' && mode === 'shop')) && !e.repeat) { e.preventDefault(); setMode('play'); keys.eUsed = 1; } return; } if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['w', 'a', 's', 'd', ' ', 'tab', '/', "'"].includes(k)) e.preventDefault(); if (k === 'e' && !keys.e) keys.eUsed = 0; keys[k] = true; if (e.shiftKey) keys.shift = true; if (e.repeat || P.dead) return;
  if (k === ' ' && !P.car) { mouse.down = mouse.hit = true; } if (k === 'escape' && mini) { mini = null; keys.escape = false; return; } if (k === 'escape' || k === 'p' || k === 'm') { keys[k] = false; pause(); return; } if (k === 'r') reload(); if (k === 't') { if (M || !st.home) hooks.toast('The GPS is already set for the job.'); else { const n = GPSTO().length; do gpsPick = (gpsPick + 1) % n; while (gpsPick === 0 && !ninesAt()); gpsT = 0; const o = GPSTO()[gpsPick]; hooks.toast(o ? 'GPS: ' + o.l : 'GPS off'); } }
  if (k >= '1' && k <= '5') { const q = carried()[k - 1]; if (q) setGun(q.id); } if (k === 'g') dropBag(); if (k === 'q') cycle(1);
  if (k === 'f' && mini) { mini.tap = 1; return; }
  if (k === 'f' && !P.car && act && act.mash) { smashTap(); return; }
  if (k === 'f') { if (P.car) exitCar(); else { let b = null, bd = 44; for (const c of cars) { const d = hyp(c.x - P.x, c.y - P.y) - 8; if (!c.boom && d < bd && los(P.x, P.y, c.x, c.y, blocksWalk)) { bd = d; b = c; } } if (b) enterCar(b); else hooks.toast('No car close enough.'); } hooks.changed(); }
});
addEventListener('keyup', e => { const k = KEY[e.key.toLowerCase()] || e.key.toLowerCase(); keys[k] = false; if (k === ' ') mouse.down = false; if (k === 'shift') keys.shift = false; });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }); cv.addEventListener('mousedown', e => { if (mode === 'play' && e.button === 0) { mouse.down = mouse.hit = true; snd.start(); } }); addEventListener('mouseup', () => mouse.down = false);
cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; if (mode === 'play' && !window.RLtest) pause(); });
const cycle = d => { const o = carried().filter(q => (!P.car || q.melee || q.car) && !(handsFull() && isLong(q))), i = o.findIndex(q => q.id === P.gun); setGun(o[(i + d + o.length) % o.length].id); }; let wheelT = 0; addEventListener('wheel', e => { if (mode === 'play' && time - wheelT > .12 && Math.abs(e.deltaY) > 3) { wheelT = time; cycle(e.deltaY > 0 ? 1 : -1); } }, { passive: true });

/* ---------- loop ---------- */
function toTitle() { M = null; talkReset(); document.body.classList.remove('killed'); P.dead = 0; P.hurt = 0; P.hp = MAXHP; SLOT = -1; st = FRESH(); people = []; cars = []; time = 0; P.car = null; P.x = NC(6, 4).x + 330; P.y = NC(6, 4).y; cam.x = P.x; cam.y = P.y; NB.st = 'off'; NB.car = null; setMode('title', 'title'); }
let last = 0, slow = 0, acc = 0;
function loop(t) {
  const raw = Math.min(.1, (t - last) / 1000 || .016); last = t; if (!window.RLtest) tick(raw); requestAnimationFrame(loop);
  if (mode === 'play' && quality && !OPT.tuned) { slow = raw > .034 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 5) { OPT.hi = false; OPT.tuned = 1; $('hi').textContent = 'Off'; applyOpt(); } }
}
function tick(raw) {
  if (P.dead) raw *= .35;
  if (mode === 'play') { for (let r = raw; r > 0; r -= 1 / 60) step(Math.min(r, 1 / 60)); talkTick(raw); if (mode !== 'play') return; if (heat > 0 !== tick.h) { tick.h = heat > 0; hooks.changed(); } }
  else if (mode === 'title' || mode === 'files') { time += raw; blink += 0; cam.x = NC(6, 4).x + 330 + Math.sin(time * .05) * 420; cam.y = NC(6, 4).y + Math.sin(time * .037) * 60; P.x = cam.x; P.y = cam.y; const v = view.w; for (const c of cars) if (c.ai === 'traffic') trafficAI(c, raw); if (cars.length < 16 && R() < .2) spawnTraffic(); cars = cars.filter(c => hyp(c.x - P.x, c.y - P.y) < 1300); }
  if (mode === 'dead') autoTick(P.dead ? raw / .35 : raw);
  snd.tick(raw, mode === 'play'); frame(raw);
}
applyOpt(); toTitle(); document.fonts && document.fonts.load('800 italic 20px "Saira Condensed"').then(() => buildings.forEach(b => b && (b.rc = null))).catch(() => { });
requestAnimationFrame(loop);
