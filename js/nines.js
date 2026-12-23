// REDLINE - what Nines does: waits for you, drives ahead, watches the street, then goes home.
'use strict';
const NB = { st: 'off', x: 0, y: 0, a: 1.2, walk: 0, moved: 0, car: null, told: {}, say: '', sayT: 0, key: '', shirt: '#2c2a30', skin: '#6b4329', hair: '#1d1714', cap: '#7e2620' };
const ninesSay = (s, t) => { NB.say = s; NB.sayT = t || 2.2 + s.length * .06; };
const blockOf = b => [(b.x - MX) / PITCH | 0, (b.y - MX) / PITCH | 0];
const offScreen = (x, y, r) => Math.abs(x - cam.x) > view.w / 2 / cam.z + r || Math.abs(y - cam.y) > view.h / 2 / cam.z + r;
const kerbs = {}, frontDoor = d => { const b = buildings[d.b]; return d.y > (b.y + b.h - 1) * T; };
function kerbAt(bi, bj) { // a spot on the south kerb that's clear of every door, lamp and hydrant
  const k = bi + ',' + bj; if (kerbs[k]) return kerbs[k]; const x0 = (MX + bi * PITCH + 8) * T, y = (MX + bj * PITCH + 39) * T; let best = 11, bs = 1e9;
  for (let o = 2; o <= 28; o++) { const x = x0 + o * T; let s = Math.abs(o - 11); for (const d of doors) if (frontDoor(d) && y - d.y > 0 && y - d.y < 180 && Math.abs(d.x - x) < 74 + d.w / 2) s += 100; for (const l of [lamps, props, trees]) for (const p of l) if (Math.abs(p.x - x) < 34 && Math.abs(p.y - y) < 22) s += 20; if (s < bs) { bs = s; best = o; } }
  return kerbs[k] = { x: x0 + best * T, y };
}
function ninesCar(bi, bj) { // parked facing the way that lane runs
  if (NB.car) cars = cars.filter(c => c !== NB.car); const { x, y } = kerbAt(bi, bj); cars = cars.filter(c => c === P.car || hyp(c.x - x, c.y - y) > 50);
  NB.car = mkCar('sedan', x, y, Math.PI, { nines: 1, col: '#a3772c', road: [bi, bj + 1] });
}
function ninesGo() { const c = NB.car; if (!c) { NB.st = 'gone'; return; } const [i, j] = c.road; Object.assign(c, { ai: 'traffic', i, j, d: 2, wp: laneP(i, j, 2, -52), stage: 0, sp: 165, wait: 0 }); NB.st = 'drive'; snd.play('door', c.x, c.y); }
function ninesMeet(j) { const m = meetOf(j); ninesCar(...j.meet.block); Object.assign(NB, { st: 'wait', x: m.x, y: m.y, key: j.id, told: {} }); }
function ninesReset() { if (NB.car) cars = cars.filter(c => c !== NB.car); NB.car = null; NB.st = 'off'; NB.sayT = 0; NB.key = ''; }
function ninesStart(j) { ninesMeet(j); NB.st = 'walk'; ninesSay('I’ll drive ahead and watch the street.'); }
const homeBlock = () => blockOf(world.home), homeStand = () => ({ x: world.home.spot.x + 46, y: world.home.spot.y + 18 });
function ninesTick(dt) {
  if (NB.sayT > 0) NB.sayT -= dt; if (!st.home) { if (NB.st !== 'off') ninesReset(); return; }
  const j = JOBS[st.job], c = NB.car, onFoot = NB.st === 'wait' || NB.st === 'walk' || NB.st === 'home', D = hyp(NB.x - P.x, NB.y - P.y), hidden = onFoot ? offScreen(NB.x, NB.y, 60) && (!c || offScreen(c.x, c.y, 60)) : !c || offScreen(c.x, c.y, 60);
  if (c && NB.st !== 'walk' && !onFoot) { NB.x = c.x; NB.y = c.y; }
  if (NB.st === 'drive') { if (hidden) { cars = cars.filter(q => q !== c); NB.car = null; NB.st = 'gone'; } else if (c.wait > 5) c.wait = 0; return; }
  if (NB.st === 'walk') { const gx = c.x + 4, gy = c.y - 17, d = hyp(gx - NB.x, gy - NB.y); if (d < 5 || !c) ninesGo(); else { NB.a = Math.atan2(gy - NB.y, gx - NB.x); NB.x += Math.cos(NB.a) * 62 * dt; NB.y += Math.sin(NB.a) * 62 * dt; NB.walk += 62 * dt; NB.moved = time; } return; }
  if (!M) { // free roam: be at the next meet, but never pop in or out while you can see it
    if (!j) { if (NB.st === 'off' || NB.st === 'gone') ninesHome(); }
    else if ((NB.st !== 'wait' || NB.key !== j.id) && hidden && !(NB.st === 'home' && D < 700)) { const m = meetOf(j); if (offScreen(m.x, m.y, 90) || NB.st === 'off') ninesMeet(j); }
  } else {
    const b = jobB[M.j.id], [bi, bj] = blockOf(b), { x: lx, y: ly } = kerbAt(bi, bj);
    if (NB.st === 'gone' || NB.st === 'off') { if (st.key) ninesHome(); else if (heat === 0 && offScreen(lx, ly, 90)) { ninesCar(bi, bj); NB.st = 'lookout'; NB.told = {}; NB.out = 0; } }
    if (NB.st === 'lookout') {
      if (D < 360 && !NB.told.near) { NB.told.near = 1; ninesSay(M.j.lookout); }
      if (b.alarm > 0 || heat > 0 || st.key) { const w = st.key ? 'go' : 'run'; if (!NB.told[w]) { NB.told[w] = 1; ninesSay(st.key ? 'You got it. Go, go! I’ll meet you at the garage.' : 'Cops are coming! You got fifteen seconds!'); hooks.nines(st.key ? 'You got it. Get home. I’ll be there.' : 'Somebody called it in. You got about fifteen seconds. Move.'); } if (st.key && (NB.out += dt) > 1.6) ninesGo(); }
    }
  }
  if (onFoot && D < 260) { NB.a += clamp(angd(NB.a, Math.atan2(P.y - NB.y, P.x - NB.x)), -4 * dt, 4 * dt); if (NB.st === 'wait' && !NB.told.hi && D < 150 && !M) { NB.told.hi = 1; ninesSay(P.car ? 'Pull up. I got something for you.' : 'There you are. I got something for you.'); } }
  if (onFoot && NB.sayT <= 0 && !P.car && P.gun !== 'fists' && D < 130 && time > (NB.mad || 0) && Math.abs(angd(P.a, Math.atan2(NB.y - P.y, NB.x - P.x))) < .25) { NB.mad = time + 9; ninesSay(pick(['Point that somewhere else.', 'We’re on the same side, remember?', 'Put that away before somebody sees.'])); }
}
function ninesHome() { const h = homeStand(); if (!offScreen(h.x, h.y, 60) && NB.st !== 'off') return; ninesCar(...homeBlock()); Object.assign(NB, { st: 'home', x: h.x, y: h.y, a: Math.PI, told: {} }); }
