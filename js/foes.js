// REDLINE - different kinds of trouble. Gangs hold spots in the rough areas. Rich places hire private security.
//   std    walks up and shoots            bat    runs at you and swings
//   shield bullets bounce off the front   sharp  lines up one big shot, watch for the laser
//   rush   circles you with an SMG
'use strict';
const ROLES = {
  std: { hp: 65, gun: 'pistol' }, bat: { hp: 75, gun: 'bat' }, shield: { hp: 95, gun: 'pistol', shirt: '#23303a', cap: '#11161b' }, sharp: { hp: 55, gun: 'rifle', shirt: '#2f2a3a', cap: '#17141d' }, rush: { hp: 85, gun: 'smg', shirt: '#3a2422', cap: '#1a1a1d' } };
function guardKit(b, s) { // who works here: the richer the place, the better the security
  const n = b.spawns.filter(q => q.k === 'G').indexOf(s), t = Math.min(7, b.tier), role = s.k !== 'G' ? 'rush' : t <= 2 ? 'std' : t === 3 ? ['std', 'bat', 'std', 'shield'][n & 3] : ['shield', 'std', 'sharp', 'rush'][(n + b.id) & 3], k = ROLES[role];
  return { role, hp: k.hp + (b.mob ? -8 : (t - 1) * 5) + (s.k !== 'G' ? 45 : 0), gun: k.gun, shirt: b.mob ? '#37474a' : k.shirt || '#2b2b30', cap: b.mob ? GANGS[1].c : k.cap || '#1a1a1d' };
}
const blocked = (p, d, a, x) => p.role === 'shield' && !p.dead && !(p.down > 0) && !(x && (x.p || x.b)) && Math.abs(angd(p.a, a + Math.PI)) < 1.05; // hit on the shield side
function hitPlayer(d, why) { if (P === ME) hurtP(d, why); else NET.tell('ow', d, why); }

function foeFight(p, D, dt) { // they can see you and want you gone
  const to = Math.atan2(P.y - p.y, P.x - p.x), turn = v => p.a += clamp(angd(p.a, to), -v * dt, v * dt), step = (a, v) => { const x = p.x + Math.cos(a) * 12, y = p.y + Math.sin(a) * 12; if (blocksWalk(tileAt(x, y))) { p.side = -(p.side || 1); return; } p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; p.walk += v * dt; }; p.side = p.side || (p.nid % 2 ? 1 : -1);
  if (p.role === 'bat') {
    p.cool -= dt; if (p.wind > 0) { turn(5); if ((p.wind -= dt) <= 0) { p.sw = 1; p.cool = .8; snd.play('swing', p.x, p.y); if (D < 27 && !P.dead) { if (P.car) { hurtCar(P.car, 5, 1); snd.play('crash', p.x, p.y); } else { hitPlayer(17, 'You got beat down.'); snd.play('thud', p.x, p.y); } } } return; }
    turn(9); if (D < (P.car ? 34 : 21)) { if (p.cool <= 0) p.wind = .34; } else { const s = los(p.x, p.y, P.x, P.y, blocksWalk) ? P : footStep(p) || P; move(p, s.x, s.y, 92, dt); } return;
  }
  if (p.role === 'shield') { turn(1.9); if (D > 62) step(to, 36); p.cool -= dt; if (p.cool < 0 && Math.abs(angd(p.a, to)) < .22) { p.cool = .85 + R() * .5; shoot(p, p.a + (R() - .5) * .1, 0, 9, 1); p.muz = .05; snd.play('pistol', p.x, p.y); } return; }
  if (p.role === 'sharp') {
    if (p.aim > 0) { turn(1.35); if ((p.aim -= dt) <= 0) { p.aim = 0; p.cool = 1.9 + R(); shoot(p, p.a, { far: 1.5 }, 36, 1); p.muz = .06; snd.play('revolver', p.x, p.y); } return; }
    turn(4); p.cool -= dt; if (p.cool < 0 && Math.abs(angd(p.a, to)) < .2) { p.aim = 1.15; snd.play('click', p.x, p.y); } else if (D < 110) step(to + Math.PI, 52); return;
  }
  fireAt(p, D, dt); if (p.role === 'rush') { if ((p.flip = (p.flip || 1 + R()) - dt) < 0) { p.flip = 1 + R() * 1.4; p.side = -p.side; } step(to + p.side * (D > 140 ? .7 : D < 70 ? 2.2 : 1.5), 76); } else if (D > 150) move(p, P.x, P.y, 55, dt);
}

/* ---------- gangs ---------- */
function gangsTick() { // members are only there while somebody is near
  for (const [n, h] of world.hangs.entries()) {
    if (gangOut(h.g) && !h.live) continue; // their boss is down, so nobody's here
    const D = nearD(h.x, h.y); if (h.live && D > 1150) { h.live = 0; people = people.filter(p => p.h !== n + 1); } if (h.live && !people.some(p => p.h === n + 1 && !p.dead)) { h.live = 0; h.cd = time + 260; findDen(h.g); for (const p of people) if (p.h === n + 1) p.h = 0; }
    if (!h.live && D < 850 && D > (time < 1 ? 0 : 420) && time > (h.cd || 0)) { h.live = 1; const kit = [['bat', 'std', 'bat'], ['bat', 'std', 'bat', 'std'], ['bat', 'rush', 'std', 'bat']][h.g]; kit.forEach((role, i) => { const a = i / kit.length * TAU + .6, x = h.x + Math.cos(a) * 26, y = h.y + Math.sin(a) * 26; if (blocksWalk(tileAt(x, y))) return; mkP('gang', x, y, { h: n + 1, hx: x, hy: y, role, gun: ROLES[role].gun, hp: ROLES[role].hp - 15 + h.g * 12, shirt: pick(['#33302e', '#3a3a40', '#4a4138']), cap: GANGS[h.g].c, a: a + Math.PI }); }); }
  }
}
function riled(p, all) { if (p.kind !== 'gang' || !(p.h || p.den || p.su)) return; for (const q of people) if (!q.dead && (p.den ? q.den === p.den && (q === p || (hyp(q.x - p.x, q.y - p.y) < 230 && los(q.x, q.y, p.x, p.y))) : p.su ? q.su === p.su : p.h && q.h === p.h)) { q.mad = 1; q.madT = time + 14; q.cool = Math.max(q.cool, .25 + R() * .5); } if (all) { floatText(p.x, p.y - 12, all, GANGS[p.den ? p.den - 1 : p.su ? p.su.g : world.hangs[p.h - 1].g].l); floats[floats.length - 1].slow = 1; } }
function gangAI(p, dt, D) {
  p.muz -= dt; if (p.down > 0) { p.down -= dt; return; } if (p.dash > 0) { bossDash(p, dt); return; } const den = p.den && buildings[p.b], h = den || world.hangs[p.h - 1] || p.su; if (!h && !(p.mob && p.mad)) { move(p, p.x + Math.cos(p.a) * 9, p.y + Math.sin(p.a) * 9, 30, dt); return; }
  if (p.mad) { if (p.sees && D < 340 && !P.dead) { p.madT = time + 9; guardSee(); if (p.role === 'boss') bossFight(p, D, dt); else foeFight(p, D, dt); return; } p.wind = p.aim = 0; if (time > p.madT || D > 620) { p.mad = 0; p.warnT = p.sus = 0; return; } if (p.role === 'boss' && bAt(P.x, P.y) !== p.b) { if (hyp(p.x - p.hx, p.y - p.hy) > 14 && los(p.x, p.y, p.hx, p.hy, blocksWalk)) move(p, p.hx, p.hy, 60, dt); return; } const s = footStep(p); if (s) move(p, s.x, s.y, 84, dt); return; }
  if (!h) return; if (den) { denCalm(p, dt, D, den); return; }
  const poked = h.stash && !h.stash.got && (h.stash.touched || h.stash.sm || h.stash.cracked); if (poked && !h.stash.wasMad) { h.stash.wasMad = 1; riled(p, 'Hey! That’s ours!'); return; } if (!poked && h.stash && !h.stash.got) h.stash.wasMad = 0;
  if (threat(p)) { riled(p, 'He’s got a gun!'); return; } loiter(p, dt, D, h.x, h.y);
}
function loiter(p, dt, D, cx, cy) { // stand around, and warn off anyone who hangs about
  if (D < 84 && p.sees && !P.dead) { p.a += clamp(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)), -6 * dt, 6 * dt); const w = p.warnT = (p.warnT || 0) + dt * (P.car ? .5 : 1); if (w > .5 && w - dt * 1.01 <= .5 && p.nid % 2) { floatText(p.x, p.y - 12, pick(['Keep walking.', 'You lost?', 'Wrong block.']), '#e8dfc9'); floats[floats.length - 1].slow = 1; } if (w > 4.5 && D < 60) riled(p, 'I said walk.'); return; }
  p.warnT = Math.max(0, (p.warnT || 0) - dt); if (hyp(p.x - p.hx, p.y - p.hy) > 8) { move(p, p.hx, p.hy, 44, dt); return; } p.a += clamp(angd(p.a, Math.atan2(cy - p.y, cx - p.x) + Math.sin(time * .4 + p.hx) * .7), -2 * dt, 2 * dt);
}
function roam(p, dt, sp) { // wander around the room, stop and look about
  if (!p.go || p.wait > 0) { p.wait = (p.wait || 0) - dt; if (p.look === undefined || R() < dt * .5) p.look = R() * TAU; p.a += clamp(angd(p.a, p.look), -1.6 * dt, 1.6 * dt); if (p.wait <= 0) { for (let k = 0; k < 6; k++) { const a = R() * TAU, r = 40 + R() * 130, x = p.hx + Math.cos(a) * r, y = p.hy + Math.sin(a) * r; if (bAt(x, y) === p.b && los(p.x, p.y, x, y, blocksWalk) && !blocksWalk(tileAt(x, y))) { p.go = { x, y }; break; } } p.wait = 0; } }
  else { move(p, p.go.x, p.go.y, sp, dt); p.gt = (p.gt || 0) + dt; if (hyp(p.go.x - p.x, p.go.y - p.y) < 8 || p.gt > 5) { p.go = null; p.gt = 0; p.wait = 1.5 + R() * 3; } }
}
let turfT = 0, turf = null;
function turfTick(dt) { // tells you whose block you just walked into
  if ((turfT -= dt) > 0) return; turfT = .5; denWatch(); const h = world.hangs.find(h => hyp(h.x - P.x, h.y - P.y) < 330); if (h && !gangOut(h.g) && h !== turf && !(h.toldT > time)) { h.toldT = time + 90; hooks.toast(GANGS[h.g].name + ' turf. Watch yourself.'); } turf = h || null;
}
