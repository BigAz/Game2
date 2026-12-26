// REDLINE - what you do before the big night. Each setup is its own little job somewhere in town: steal a certain
// ride, pick a pocket, follow a truck, break a few boxes against the clock, or take gear off the people who have it.
// Where things are comes from the save's seed, so two players online see them in the same place.
'use strict';
const SU = { t: 0, mk: 0, mkS: 0, mkB: 0, tp: 0, ts: 0, tw: 0, tb: 0, cl: 0, cg: 0, key: '', at: {} };
const suReset = () => Object.assign(SU, { t: 0, mk: 0, mkS: 0, mkB: 0, tp: 0, ts: 0, tw: 0, tb: 0, cl: 0, cg: 0, key: '', at: {} });
const suBase = () => { const J = st.job; return J && JOBS[J.id] && (J.s === 'prep' || J.s === 'ready') ? JOBS[J.id].setups.filter(q => !(J.p || {})[q.id]) : []; }, suOn = () => [...suBase(), ...workOn()], suGet = id => suOn().find(q => q.id === id), CUTT = 90;
function suSpot(n, off, min = 700, max = 3000, from) { // a spot along a street in the open part of town, not too close to home
  const s0 = (st.seed || 1) + (didOf(jobId()).n || 0) * 131 + Object.keys(JOBS).indexOf(jobId()) * 17, o = from || (H.b ? { x: H.cx, y: H.cy } : homeNow().park), hm = homeNow().park; let best = null, bs = 1e9;
  for (let k = 0; k < 60; k++) { const m = mixN(s0 + n * 53, k), e = streets[m % streets.length]; if (!e || !edgeOpen(e) || e.len < 220) continue; const p = roadP(e, m & 1024 ? 1 : -1, e.len * (.3 + .4 * ((m >> 12) % 100) / 100), off), k0 = idx(p.x / T | 0, p.y / T | 0), D = hyp(p.x - o.x, p.y - o.y); if (!isOpenAt(p.x, p.y) || solid[k0] || bmap[k0] || doors.some(d => hyp(d.x - p.x, d.y - p.y) < 40)) continue; const w = (D < min ? (min - D) * 3 : D > max ? D - max : 0) + (hyp(p.x - hm.x, p.y - hm.y) < 420 ? 2000 : 0) + (blockTier[blockTile(p.x / T | 0, p.y / T | 0)] === st.hm ? 0 : 300); if (w < bs) { bs = w; best = { ...p, a: Math.atan2(p.ty, p.tx) }; if (w <= 0) break; } }
  return best || { ...hm, a: 0 };
}
const suAt = id => { if (id === 'work') return WK.at; const k = jobId() + (didOf(jobId()).n || 0) + st.hm; if (SU.key !== k) { SU.key = k; SU.at = {}; } if (SU.at[id]) return SU.at[id]; const q = JOBS[jobId()].setups.find(z => z.id === id), i = JOBS[jobId()].setups.indexOf(q); return SU.at[id] = q.type === 'cut' ? (() => { const l = []; for (let j = 0; l.length < q.n && j < 40; j++) { const s = suSpot(i * 9 + j * 5 + 40, 62, 260, 900 + j * 25); if (!l.some(z => hyp(z.x - s.x, z.y - s.y) < 170) || j > 36) l.push(s); } return l; })() : q.type === 'fetch' ? suSpot(i * 9 + 5, 70, 600, 2200) : suSpot(i * 9 + 3, q.type === 'mark' ? 60 : LANE, 500, 2200); };
const suCar = q => cars.find(c => c.type === q.car && !c.boom && !c.mine && (!q.col || c.col === q.col)), suMan = () => people.find(p => p.role === 'mark' && !p.dead);

/* ---------- finishing one ---------- */
function setupDone(id) {
  if (id === 'work') { workGot(); return; }
  const J = st.job, q = JOBS[J.id].setups.find(z => z.id === id); if (!q || (J.p || {})[id]) return; const p = { ...(J.p || {}), [id]: 1 }, l = JOBS[J.id].setups, ok = l.filter(z => z.must).every(z => p[z.id]), was = J.s; setJob({ p, s: ok ? 'ready' : 'prep' });
  suBanner(q); NET.all('su', 'ok', id); if (ok && was !== 'ready') hooks.line('Gerald', JOBS[J.id].ready); gpsT = 0; if (ok && was !== 'ready') { gpsHold = null; gpsPick = Math.max(0, GPSTO().findIndex(m => m && m.l === 'Gerald')); } save();
}
function suBanner(q) { snd.play('win'); hooks.stage(q.name, 'Done. ' + q.perk, 1); hooks.changed(); }

/* ---------- every frame while you're getting ready ---------- */
function setupsTick(dt) {
  const l = suOn(); if (!l.length) return; SU.t -= dt; const beat = SU.t <= 0; if (beat) SU.t = .5;
  for (const q of l) {
    if (q.type === 'fetch') { if (gearFor(q)) { setupDone(q.id); return; } if (beat && !NET.guest) crateGuards(q); }
    else if (q.type === 'steal') { if (beat && !NET.guest) rideOut(q); }
    else if (q.type === 'tail') { if (beat && !NET.guest) rideOut(q); tailTick(q, dt); }
    else if (q.type === 'mark') { if (beat && !NET.guest) markOut(q); markTick(q, dt); }
    else if (q.type === 'cut') cutTick(q, dt);
  }
}
/* a certain ride, driving around or parked somewhere */
function rideOut(q) {
  if (suCar(q)) return; if (q.type === 'steal' && (SU.rideT || 0) > time) return; const s = suAt(q.id), park = q.car === 'swat' || q.car === 'tow'; if (nearD(s.x, s.y) < viewR() + 40 && time > 2) return; const e = onRoad(s.x, s.y); for (const c of cars) if (!c.mine && c !== P.car && hyp(c.x - s.x, c.y - s.y) < 60) c.gone = 1; SU.rideT = time + 6;
  if (park) { const p = roadP(e.e, 1, clamp(e.s, 30, e.e.len - 30), 38); mkCar(q.car, p.x, p.y, Math.atan2(p.ty, p.tx), { col: rideCol(q.car), keep: 1 }); if (q.car === 'tow') { const G = { x: p.x + 20, y: p.y + 26, g: 0, id: 's' + q.id }; people = people.filter(z => !z.su || z.su.id !== G.id); for (const [i, r] of ['bat', 'std'].entries()) suGuard(G, p.x - p.ty * 30 + i * 26 - 13, p.y + p.tx * 30, r, '#8a5a24'); } return; }
  const c = mkCar(q.car, s.x, s.y, s.a, { col: q.col || rideCol(q.car), ai: 'traffic', sp: q.side ? 105 : q.car === 'armor' ? 118 : q.car === 'garbage' ? 66 : 88, keep: 1 }); takeLane(c);
}
const rideCol = t => ({ washvan: '#dfe7ea', tow: '#c9822b', garbage: '#4f7a4a', armor: '#6c747a', swat: '#1f252b', gold1: '#d9a93a', iron: '#23272b', limo: '#8a1420', bus: '#e4e0d4', stunt: '#e07a1f', jet: '#dfe5ea', sport: '#f0f0ea', police: '#22262b', sedan: '#4a5a6a' }[t] || '#3a3a40');
function suGuard(G, x, y, role, shirt) { const k = ROLES[role], q = { x, y }; pushOut(q, 8, blocksWalk); return mkP('gang', q.x, q.y, { su: G, hx: q.x, hy: q.y, role, gun: k.gun, hp: k.hp - 10 + G.g * 12, shirt: shirt || pick(['#33302e', '#3a3a40', '#4a4138']), cap: GANGS[G.g].c, a: Math.atan2(G.y - y, G.x - x) }); }
/* gear in a crate, with people around it */
function crateGuards(q) {
  const s = suAt(q.id), D = nearD(s.x, s.y), G = s.G = s.G || { x: s.x, y: s.y, g: q.g || 0, id: 'c' + q.id }; if (D > 1250) { if (G.on) { G.on = 0; people = people.filter(p => p.su !== G); } return; } if (G.on || D > 850 || G.done) return; G.on = 1;
  const kit = ['std', 'bat', 'std', 'rush', 'bat'].slice(0, q.n); kit.forEach((r, i) => { const a = i / kit.length * TAU + .5; suGuard(G, s.x + Math.cos(a) * 32, s.y + Math.sin(a) * 32, r); });
}
/* somebody with something in his pocket */
function markOut(q) {
  const s = suAt(q.id); let p = suMan(); if (p) return; if (SU.mkB > time || nearD(s.x, s.y) > 900) return; if (nearD(s.x, s.y) < viewR() * .9 && SU.mkS) return; SU.mkS = 1;
  mkP('ped', s.x, s.y, { role: 'mark', name: q.who, shirt: q.shirt || jobId() === 'museum' ? '#2b3550' : '#5b3a63', cap: !q.side && jobId() === 'museum' ? '#1b2236' : undefined, hood: false, umb: false, hair: '#8c8478', a: s.a, look: 0, nx: 4 });
}
function markAI(p, dt) { // host: walks along and looks over his shoulder now and then
  p.nx -= dt; if (p.look > 0) { p.look -= dt; p.a += clamp(angd(p.a, p.la), -9 * dt, 9 * dt); if (p.look <= 0) p.nx = 2.6 + R() * 3.4; return; }
  if (p.nx < .55 && !p.hm) { p.hm = 1; floatText(p.x, p.y - 14, 'Hm?', '#ffe08a'); floats[floats.length - 1].slow = 1; NET.ev('bs0', p.nid, 'Hm?'); } if (p.nx <= 0) { p.hm = 0; p.look = 1.15; p.la = p.a + Math.PI; return; } if (p.nx < .55) return; strollAI(p, dt, 200);
}
function markTick(q, dt) { // each player: is he looking at you, and are you doing something you shouldn't?
  const p = suMan(); if (!p || P.dead || p.st === 'run' || p.st === 'run2' || p.st === 'up') { SU.ms = 0; return; } const D = hyp(p.x - P.x, p.y - P.y), f = Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1.15, busy = act && act.w === 'lift' && holdT > .08; SU.ms = clamp((SU.ms || 0) + (f && D < 80 && !P.car ? dt * (busy ? 9 : .55) : -dt * .3), 0, 1); p.sus = SU.ms;
  if (SU.ms >= 1) { SU.ms = 0; snd.play('fail'); hooks.toast(busy ? 'He felt your hand. He’s gone, try again in a minute.' : 'He got nervous and left. Try again in a minute.'); hooks.others('got noticed. The mark took off, so give it a minute.'); if (NET.guest) NET.all('su', 'spook'); else spook(); }
}
function spook() { const p = suMan(); if (!p) return; p.role = ''; p.st = 'run2'; p.t = 12; p.told = 1; p.name = ''; SU.mkB = time + 25; }
function liftDone(q) { const p = suMan(); if (p) floatText(p.x, p.y - 14, 'Got it', '#9fe08a'); if (NET.guest) NET.all('su', 'lift'); else if (p) { p.role = ''; p.name = ''; } snd.play('grab'); setupDone(q.id); }
/* a truck to follow */
function tailTick(q, dt) {
  const c = suCar(q); SU.td = 0; if (!c) return; const D = hyp(c.x - P.x, c.y - P.y); SU.td = D; if (SU.tw > 0) { SU.tw -= dt; return; } if (!P.car || P.dead) { SU.ts = Math.max(0, SU.ts - dt * .2); return; }
  const near0 = D < 135, far0 = D > 470, v = P.car && isHot(P.car) ? 1.8 : 1; if (near0) SU.ts += dt * .42 * v; else SU.ts = Math.max(0, SU.ts - dt * .22); if (!near0 && !far0) SU.tp += dt / 38; else if (far0) SU.tp = Math.max(0, SU.tp - dt / 60);
  const l = [[.08, 'There it is. Hang back a little.'], [.36, 'Two guards inside, never stops for anything. Remember that corner.'], [.7, 'Same way every night. They got lazy.']]; while (SU.tb < l.length && SU.tp > l[SU.tb][0]) hooks.line('Gerald', l[SU.tb++][1]);
  if (SU.ts >= 1) { SU.ts = 0; SU.tp = Math.max(0, SU.tp - .5); SU.tw = 6; snd.play('horn', c.x, c.y); hooks.toast('They saw you. Back off for a second.'); if (!NET.guest) c.panic = 7; } if (SU.tp >= 1) { SU.tp = 0; if (!NET.guest) c.keep = 0; setupDone(q.id); }
}
/* boxes to break before somebody comes to fix them */
const cutBits = () => (st.job && st.job.c) || 0, cutN = () => { let n = 0; for (let b = cutBits(); b; b >>= 1) n += b & 1; return n; };
function cutTick(q, dt) {
  if ((st.job.cg || 0) !== SU.cg) { SU.cg = st.job.cg || 0; SU.cl = 0; } if (!cutBits()) { SU.cl = 0; return; } if (!SU.cl) SU.cl = CUTT; const a = Math.ceil(SU.cl); SU.cl -= dt; if (SU.cl < 10 && Math.ceil(SU.cl) < a) snd.play('click');
  if (cutN() >= q.n) { setupDone(q.id); return; } if (SU.cl <= 0 && !NET.guest) { setJob({ c: 0, cg: (st.job.cg || 0) + 1 }); hooks.both('Somebody fixed the first box. Start over.'); snd.play('fail'); }
}
/* ---------- things to press ---------- */
function setupAct() {
  for (const q of suOn()) {
    if (q.type === 'steal' && !q.side && P.car && P.car.type === q.car && !P.car.mine && !P.pass) { const g0 = geraldAt(); if (hyp(g0.x - P.x, g0.y - P.y) < 130) return { k: 'heist', w: 'ride', q, x: P.x, y: P.y, hold: hunted() ? 0 : .7, label: hunted() ? 'Lose the cops first' : 'Give it to Gerald' }; }
    if (P.car) continue; const s = suAt(q.id);
    if (q.type === 'fetch' && hyp(s.x - P.x, s.y - P.y) < 27) return { k: 'heist', w: 'crate', q, x: s.x, y: s.y, hold: 1.4, label: q.label ? q.label : q.gear === 'fake' ? 'Take the fake crown' : 'Take the ' + BLACK.find(b => b.id === q.gear).name.toLowerCase() };
    if (q.type === 'cut') for (const [i, b] of s.entries()) if (!(cutBits() & 1 << i) && hyp(b.x - P.x, b.y - P.y) < 26) return { k: 'heist', w: 'line', q, i, x: b.x, y: b.y, hold: 1.5, label: 'Break this box' };
    if (q.type === 'mark') { const p = suMan(); if (p && !(p.look > 0) && p.st !== 'run2' && hyp(p.x - P.x, p.y - P.y) < 27 && Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) > 1.5) return { k: 'heist', w: 'lift', q, x: p.x, y: p.y, hold: 1.5, label: 'Reach into his pocket' }; }
  } return null;
}
function setupDo(a) {
  const q = a.q; if (!suGet(q.id)) return; if (a.w === 'ride') { const c = P.car, k = 1 - c.dent * .5; exitCar(true); unmake(z => z === c); if (q.side) workDone(k); else setupDone(q.id); }
  else if (a.w === 'crate') { if (!q.only && (bmOf(q.gear) || {}).keep) st.gear[q.gear] = 1; snd.play('grab'); part(a.x, a.y, 10, { v: 80, c: '#b08a5a', r: 1.6, life: .5, k: 1 }); setupDone(q.id); }
  else if (a.w === 'line') { snd.play('zap', a.x, a.y); part(a.x, a.y, 16, { v: 120, c: '#ffd98a', r: 1.4, life: .5, k: 1 }); if (!cutBits()) { hooks.toast(CUTT + ' seconds before they fix it. Go.'); hooks.others('broke the first box. ' + CUTT + ' seconds to get the rest.'); } setJob({ c: cutBits() | 1 << a.i }); if (copEyes()) crime(8); }
  else if (a.w === 'lift') liftDone(q);
}
/* ---------- the map ---------- */
function setupMarks() {
  const o = [], add = (p, l, q) => { if (p && isOpenAt(p.x, p.y)) o.push({ x: p.x, y: p.y, c: q.side ? '#ffd24a' : '#ff6a58', l, job: q.side ? 0 : 1, su: q.id }); };
  for (const q of suOn()) {
    if (q.type === 'case') { if (H.b) add({ x: H.front.x, y: H.front.y + 26 }, 'Look around ' + jobNow().short, q); } else if (q.type === 'fetch') { add(suAt(q.id), q.side ? q.name : q.only ? q.mk || 'The fake crown' : 'A crate of ' + (q.gear === 'nvg' ? 'night vision' : q.gear === 'drill' ? 'drills' : q.gear === 'charges' ? 'charges' : 'lock picks'), q); }
    else if (q.type === 'steal') { const c = suCar(q), g0 = geraldAt(); if (c && duo().some(z => z.car === c)) add(q.side ? buyerOf(work().on.by) : g0, 'Bring it to ' + (q.side ? buyerOf(work().on.by).name : 'Gerald'), q); else add(c || suAt(q.id), q.side ? q.name : CARS[q.car].name, q); }
    else if (q.type === 'tail') add(suCar(q) || suAt(q.id), 'The money truck', q); else if (q.type === 'mark') add(suMan() || suAt(q.id), q.who, q); else if (q.type === 'cut') suAt(q.id).forEach((b, i) => { if (!(cutBits() & 1 << i)) add(b, q.name, q); });
  } return [...o, ...workMarks()];
}
/* ---------- drawing ---------- */
function drawSetups(on) {
  for (const q of suOn()) {
    if (q.type === 'fetch') { const s = suAt(q.id); if (on(s.x, s.y, 30)) { const p = .5 + .5 * Math.sin(blink * 4); g.save(); g.translate(s.x, s.y); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-10, -7, 24, 19); g.fillStyle = '#6b5433'; g.fillRect(-12, -10, 24, 19); g.fillStyle = '#8a6f47'; g.fillRect(-12, -10, 24, 3); g.strokeStyle = '#3f311d'; g.lineWidth = 1.2; g.strokeRect(-12, -10, 24, 19); g.beginPath(); g.moveTo(-12, -10); g.lineTo(12, 9); g.moveTo(12, -10); g.lineTo(-12, 9); g.stroke(); g.strokeStyle = `rgba(255,140,90,${.4 + p * .5})`; g.lineWidth = 1.8; g.strokeRect(-14.5, -12.5, 29, 24); g.restore(); } }
    else if (q.type === 'cut') suAt(q.id).forEach((b, i) => { if (!on(b.x, b.y, 24)) return; const off = cutBits() & 1 << i; g.save(); g.translate(b.x, b.y); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-6, -5, 16, 14); g.fillStyle = '#3d5a4c'; g.fillRect(-8, -8, 16, 14); g.fillStyle = '#56796a'; g.fillRect(-8, -8, 16, 3); g.fillStyle = off ? '#1b1b1d' : '#7fe0a0'; g.fillRect(-5, -2, 3, 2); g.fillRect(-1, -2, 3, 2); if (off) { if (R() < .06) part(b.x, b.y, 2, { v: 50, c: '#ffd98a', r: 1, life: .3, k: 1 }); } else { g.strokeStyle = `rgba(255,140,90,${.45 + Math.sin(blink * 4) * .35})`; g.lineWidth = 1.8; g.strokeRect(-10.5, -10.5, 21, 19); } g.restore(); });
    else if (q.type === 'mark') { const p = suMan(); if (p && on(p.x, p.y, 30)) { g.strokeStyle = `rgba(255,140,90,${.5 + Math.sin(blink * 4) * .35})`; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); g.arc(p.x, p.y, 15, 0, TAU); g.stroke(); g.setLineDash([]); } }
    else if (q.type === 'steal' || q.type === 'tail') { const c = suCar(q); if (c && c !== P.car && on(c.x, c.y, 50)) { g.strokeStyle = `rgba(255,140,90,${.5 + Math.sin(blink * 4) * .35})`; g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -blink * 14; g.beginPath(); g.ellipse(c.x, c.y, c.L * .72, c.L * .72, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; } }
  }
}
const barHud = (F, y, k, col, s) => { const w = 220, x = view.w / 2 - w / 2; g.textAlign = 'center'; g.fillStyle = 'rgba(14,13,16,.85)'; g.fillRect(x - 3, y - 3, w + 6, 15); g.fillStyle = col; g.fillRect(x, y, w * clamp(k, 0, 1), 9); tx2(s, view.w / 2, y - 9, F(19), '#f3ead4'); };
function setupHud(F) {
  for (const q of suOn()) {
    if (q.type === 'tail' && SU.td && SU.td < 900 && P.car) { const D = SU.td, s = SU.tw > 0 ? 'They’re watching you. Back off' : D < 135 ? 'Too close' : D > 470 ? 'You’re losing it' : 'Good, stay there'; barHud(F, 96, SU.tp, D < 135 || SU.tw > 0 ? '#ff5a44' : D > 470 ? '#e8c14f' : '#9fe08a', s); if (SU.ts > .03) { g.fillStyle = '#ff5a44'; g.fillRect(view.w / 2 - 110, 110, 220 * Math.min(1, SU.ts), 4); } return; }
    if (q.type === 'cut' && SU.cl > 0) { barHud(F, 96, SU.cl / CUTT, SU.cl < 20 ? '#ff5a44' : '#e8c14f', cutN() + ' of ' + q.n + ' boxes, ' + Math.ceil(SU.cl) + ' seconds left'); return; }
    if (q.type === 'mark') { const p = suMan(); if (p && hyp(p.x - P.x, p.y - P.y) < 130) { const x = (p.x - cam.x) * cam.z + view.w / 2, y = (p.y - cam.y) * cam.z + view.h / 2; g.textAlign = 'center'; tx2(p.look > 0 || Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1.15 ? 'He can see you' : 'Get right behind him', x, y - 52, F(18), p.look > 0 ? '#ff8a78' : '#f3ead4'); if (SU.ms > .02) { g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - 42, y - 46, 84, 9); g.fillStyle = SU.ms > .6 ? '#ff4a38' : '#e8c14f'; g.fillRect(x - 40, y - 44, 80 * SU.ms, 5); } } }
  }
}
/* the museum lets people in while you're taking the tour */
let opened = 0; function openHouse() { const b = H.b; if (!b || opened === b.id && !(H.front && H.front.lock) || b.open && !b.wasShut) return; opened = b.id; b.open = true; b.wasShut = 1; if (H.front && H.front.lock) { H.front.lock = 0; H.front.tour = 1; } }
function shutHouse() { if (!opened) return; const b = buildings[opened]; opened = 0; if (b) { b.open = false; b.wasShut = 0; for (const d of doors) if (d.b === b.id && d.tour) { d.tour = 0; d.lock = d.lock0; if (d.open) { d.open = false; for (const k of d.tiles) solid[k] = S.DOOR; } } } }
