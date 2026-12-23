// REDLINE - police try to arrest you before they shoot, and once they lose you they forget you.
'use strict';
let force = 0, tazeT = 0, shoutT = 0, calmT = 0; // force: 0 = they want you alive, 1 = they're shooting
const zaps = [];
const deadly = () => force || level() >= 4; // at heat 4 they stop asking
function goDeadly(why) { if (deadly()) { force = 1; return; } force = 1; if (heat > 0) { hooks.both(why); snd.shout('shots', P.x, P.y); } }
function shout(p, k, words) { if (shoutT > 0) return; shoutT = 2.6 + R() * 1.6; floatText(p.x, p.y - 12, words, '#cfe0ff'); floats[floats.length - 1].slow = 1; snd.shout(k, p.x, p.y); NET.ev('sh', p.nid, k, words); }

const winded = (p, dt) => { p.run = ((p.run === undefined ? R() * 4 : p.run) + dt) % 11; return p.run < 7 ? 80 : 58; }; // cops can't sprint forever either: 7 seconds on, 4 off
function chaseStep(p, s, sp, dt) { // walk there, and step around whatever is in the way instead of pushing against it
  p.ck = (p.ck || 0) + dt; if (p.ck > .35) { if (p.qx !== undefined && hyp(p.x - p.qx, p.y - p.qy) < sp * .1) { p.dodge = .5 + R() * .5; p.side = -(p.side || 1); } p.qx = p.x; p.qy = p.y; p.ck = 0; }
  if (p.dodge > 0) { p.dodge -= dt; const a = Math.atan2(s.y - p.y, s.x - p.x) + p.side * 1.35; move(p, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, sp, dt); } else move(p, s.x, s.y, sp, dt);
}
/* ---------- a cop on foot who wants you in cuffs ---------- */
function arrestAI(p, dt, D) {
  const c = P.car, v = c ? hyp(c.vx, c.vy) : 0, to = Math.atan2(P.y - p.y, P.x - p.x), clear = los(p.x, p.y, P.x, P.y, blocksWalk);
  const aimed = !c && P.gun !== 'fists' && D < 210 && Math.abs(angd(P.a, to + Math.PI)) < .2;
  p.warn = Math.max(0, (p.warn || 0) + (aimed ? dt : -dt * .7)); if (p.warn > .15) shout(p, 'gun', 'Drop the gun!'); if (p.warn > 1.5) { goDeadly('You pointed a gun at a cop. They’re shooting now.'); return; }
  shout(p, ...pick([['stop', 'Police! Stop right there!'], ['hands', 'Hands up! Now!'], ['ground', 'Get on the ground!']]));
  if (p.zap > 0) { // lining up the taser. Get out of reach or behind something
    p.a += clamp(angd(p.a, to), -6 * dt, 6 * dt); p.zap -= dt; if (p.zap > 0) return;
    zaps.push({ p, t: .35, q: P }); NET.ev('za', p.nid, P === ME ? 1 : 0); snd.play('zap', p.x, p.y); tazeT = 5.5; if (!c && D < 118 && clear && !(P.safe > 0)) { P.stun = 1.3; P.hurt = .6; if (P !== ME) NET.tell('st'); else cam.shake = Math.max(cam.shake, 4); if (!st.tips.taser) { st.tips.taser = 1; hooks.tip('That was a taser. Back off or get behind something when a cop raises one.'); } } return;
  }
  if (tazeT <= 0 && !c && !(P.stun > 0) && D < 104 && D > 30 && clear && !people.some(q => q.zap > 0)) { p.zap = .6; return; }
  if (c && v > 60) { // don't stand in front of a moving car
    const f = (p.x - c.x) * c.vx + (p.y - c.y) * c.vy; if (f > 0 && D < 170) { const s = Math.sign(-(p.x - c.x) * c.vy + (p.y - c.y) * c.vx) || 1, a = Math.atan2(c.vy, c.vx) + s * Math.PI / 2; move(p, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, 95, dt); return; }
    p.a += clamp(angd(p.a, to), -4 * dt, 4 * dt); return;
  }
  if (D < (c ? 27 : 14)) { p.a += clamp(angd(p.a, to), -8 * dt, 8 * dt); return; }
  const s = clear || D < 24 ? P : footStep(p) || P; chaseStep(p, s, winded(p, dt), dt);
}
function cuffTick(dt) { // cops close enough to grab you fill the bar. Tapping F fills yours
  tazeT -= dt; shoutT -= dt; P.stun = Math.max(0, (P.stun || 0) - dt); for (const z of zaps) z.t -= dt; while (zaps.length && zaps[0].t <= 0) zaps.shift();
  let n = 0; if (heat > 0 && !deadly() && !(P.safe > 0) && (!P.car || hyp(P.car.vx, P.car.vy) < 40)) for (const p of people) if (p.kind === 'cop' && !p.dead && !(p.down > 0) && hyp(p.x - P.x, p.y - P.y) < (P.car ? 36 : 21) && los(p.x, p.y, P.x, P.y, blocksWalk)) n++;
  P.held = n; if (!n) { P.cuff = Math.max(0, (P.cuff || 0) - dt * .7); P.strug = Math.max(0, (P.strug || 0) - dt * .4); return; }
  if (!P.cuff && !st.tips.cuff) { st.tips.cuff = 1; hooks.tip('They’re trying to arrest you. Tap F fast to break free. Shoot or hurt a cop and they stop being nice.'); }
  P.cuff = (P.cuff || 0) + dt * (.2 + .07 * Math.min(n, 3)); P.strug = Math.max(0, (P.strug || 0) - dt * .12);
  if (P.car && P.cuff > .5) { if (!P.pass) { P.car.thr = 0; P.car.brake = 1; } exitCar(true); P.stun = .5; hooks.toast('They pulled you out of the car.'); snd.play('door'); }
  if (P.cuff >= 1) busted();
}
function struggle() { // one tap of F while they have hold of you
  if (P.stun > 0 || !(P.cuff > 0) || P.dead) return; P.strug = (P.strug || 0) + 1 / (8 + 2 * Math.min(4, P.broke || 0)); P.cuff = Math.max(.03, P.cuff - .02); cam.shake = Math.max(cam.shake, 2); snd.play('swing'); if (P.strug < 1) return;
  P.strug = P.cuff = 0; P.broke = (P.broke || 0) + 1; P.stam = 1; P.spent = 0; P.freeT = time + .8; tazeT = Math.max(tazeT, 2.5); snd.play('thud'); hooks.toast('You broke free. Run.'); shoveCops();
}
function shoveCops() {
  if (NET.guest) NET.tell('bk'); heatGoal = Math.min(100, Math.max(heat, heatGoal) + 3);
  for (const p of people) if (p.kind === 'cop' && !p.dead) { const dx = p.x - P.x, dy = p.y - P.y, d = hyp(dx, dy) || 1; if (d < 46) { p.x += dx / d * 14; p.y += dy / d * 14; p.down = 2.8; p.zap = 0; } }
}
function busted() { P.bust = 1; P.dead = 1; P.stun = 0; P.cuff = 0; mini = null; P.car = null; P.pass = 0; const bail = Math.round(st.cash * .05); st.cash -= bail; st.lostBags = st.bags.length; st.bags = []; leaveCase(ME); heistDown(); louNews('bust'); snd.play('cuffs'); snd.shout('cuffs', P.x, P.y); hooks.dead(bail); }

/* ---------- they forget you ---------- */
function forget() { // nobody remembers your face, your car, or the place you just robbed
  const all = !split() || inOn(other()) || heatOf(root(other().cs)) <= 0, mine = o => all || !o.who || o.who === P; if (!split() || P === MATE || inOn(MATE)) NET.ev('fg');
  heat = heatGoal = respond = onWay = 0; unseen = false; lastSeen = 99; lastLevel = 0; force = 0; rammer = null; calmT = time + 45; P.cuff = P.strug = P.broke = P.stun = P.held = P.freeT = 0;
  for (const c of cars) if (all || c === P.car) { c.hot = 0; c.spot0 = 0; }
  for (const p of people) if (mine(p)) { p.call = 0; p.at = null; p.told = 0; p.warn = p.zap = 0; if (p.kind === 'guard') p.mad = p.sus = 0; else if (p.kind !== 'cop' && (p.st === 'run' || p.st === 'run2' || p.st === 'up')) p.st = 'idle'; }
  for (const b of buildings) if (b && (b.hot || b.alarm > 0) && mine(b)) { b.hit = 1; b.hot = b.alarm = b.trespass = 0; }
}
function backToCar(p, dt) { // chase is over: walk back to the car and go
  const c = p.car0; if (!c || c.boom || c === P.car || !cars.includes(c) || (p.lv = (p.lv || 0) + dt) > 14) return false;
  if (hyp(p.x - c.x, p.y - c.y) < 30) { p.gone = 1; c.crew = (c.crew || 0) + 1; return true; } move(p, c.x, c.y, 58, dt); return true;
}
function backOnPatrol(c) { // chase is over: drive off like any other patrol car
  const o = onRoad(c.x, c.y); if (hyp(o.x - c.x, o.y - c.y) > 92) return false; const [a, b] = o.n; if (a[0] === b[0] && a[1] === b[1]) return false;
  const na = NC(...a), nb = NC(...b), fwd = (nb.x - na.x) * Math.cos(c.a) + (nb.y - na.y) * Math.sin(c.a) > 0, [f, t] = fwd ? [a, b] : [b, a], d = DIRS.findIndex(q => q[0] === t[0] - f[0] && q[1] === t[1] - f[1]);
  if (d < 0 || !segOpen(f[0], f[1], d)) return false; Object.assign(c, { ai: 'traffic', patrol: 1, out: 0, crew: 0, i: t[0], j: t[1], d, stage: 0, sp: 95, f: hyp(c.vx, c.vy), brake: 0, thr: 0, wait: 0, wp: laneP(t[0], t[1], d, -52) }); return true;
}

/* ---------- driving through windows and doors ---------- */
function ramGlass(k, c, sp) {
  const g = glassAt.get(k), b = g && buildings[g.b]; if (!g || b.home) return false;
  breakGlass(k, Math.atan2(c.vy, c.vx)); ramHit(c, sp, .8, 5); if (c === P.car) ramIn(b); return true;
}
function ramDoor(d, c, sp) {
  const b = buildings[d.b]; if (d.kind === 'V' || b.home) return false; d.down = 1; d.open = true; d.lock = 0; d.sm = 0; d.s = 1; d.a = Math.atan2(c.vy, c.vx); d.bits = [0, 1, 2, 3].map(() => [(R() - .5) * 26, 8 + R() * 26, R() * TAU]);
  NET.ev('dd', d.id, d.a, d.bits.map(q => q.map(v => Math.round(v * 100) / 100))); for (const k of d.tiles) solid[k] = S.OPEN; part(d.x, d.y, 16, { v: 150, a: d.a, arc: 1.8, c: '#8a6a48', r: 2.2, life: .7, k: 1 }); snd.play('crash', d.x, d.y); ramHit(c, sp, .82, 6); if (c === P.car) ramIn(b); return true;
}
function ramHit(c, sp, k, d) { c.vx *= k; c.vy *= k; hurtCar(c, d + sp * .012); if (c === P.car) cam.shake = Math.max(cam.shake, 7); }
function ramIn(b) { b.trespass = 1; b_hot(b); noise(P.x, P.y, 260); if (b.safe) return; if (/^(house|villa|trailer)/.test(b.plan)) { if (heat <= 0 || copEyes()) { crime(12); hooks.toast('The whole street heard that. Somebody called the police.'); } } else if (b.den) { for (const p of people) if (p.den === b.den && !p.dead) { p.mad = 1; p.madT = time + 14; } } else alarm(b); }
function ramCase(k, c, sp) { // hit a glass case or a register and it pops open
  if (c !== P.car || sp < 70) return; const o = objects.find(o => !o.got && !o.cracked && !o.tile && idx(o.x / T | 0, o.y / T | 0) === k); if (!o || buildings[o.b].home || buildings[o.b].safe || !LOOT[o.t].smash || LOOT[o.t].crack) return;
  o.cracked = 1; o.touched = 1; NET.obj(o); snd.play(o.t === 'C' ? 'glass' : 'cash', o.x, o.y); part(o.x, o.y, 9, { v: 90, c: o.t === 'C' ? '#bfe0e4' : '#b08a5a', r: 1.5, life: .5, k: 1 });
}
