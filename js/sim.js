// REDLINE - the rules: aiming, guns, cars, people, police, robberies.
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const angd = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const R = Math.random, pick = a => a[(R() * a.length) | 0], hyp = Math.hypot;

const FRESH = () => ({ v: 1, map: 3, seed: 1 + (Math.random() * 1e9 | 0), lay: [], cash: 40, hm: 0, cars: [{ t: 'junker', c: '#6b4a34' }], car: 0, guns: { fists: 1, pistol: 1 }, carry: ['pistol'], ammo: { pistol: 36 }, mags: { pistol: 12 }, tools: {}, gear: {}, mods: {}, mel: 'hands', job: {}, did: {}, dens: {}, met: 0, crew: [], paid: {}, bags: [], trunk: [], stash: { cash: 0, bags: [] }, tips: {}, armor: 0, clock: 21.05, played: 0 });
let st = FRESH();
let P = { x: 0, y: 0, a: -Math.PI / 2, ma: 0, w: 0, ad: 100, md: 100, hp: 100, stam: 1, gun: 'fists', cool: 0, reload: 0, flash: 0, walk: 0, car: null, dead: 0, hurt: 0, swing: 0, player: 1, shirt: '#3c4048', hair: '#1d1714', skin: '#8d5a3c' };
const ME = P; let MATE = null; // ME is you. MATE is your friend, when you play online
const as = (q, f) => q === P && !held ? f() : asCase(q, null, f); // run a rule as if this player was "you"
const duo = () => MATE ? [ME, MATE] : [ME], nearD = (x, y) => MATE ? Math.min(hyp(x - ME.x, y - ME.y), hyp(x - MATE.x, y - MATE.y)) : hyp(x - P.x, y - P.y); // how far the closest player is
const closest = (x, y) => MATE && !MATE.dead && (ME.dead || hyp(x - MATE.x, y - MATE.y) < hyp(x - ME.x, y - ME.y)) ? MATE : ME;
let mark = ME; // the player police saw last
const viewOf = q => q === ME ? viewR() : q.vr || 700, seenBy = (x, y, m) => duo().some(q => hyp(x - q.x, y - q.y) < viewOf(q) + m);
const cam = { x: 0, y: 0, z: 2.3, shake: 0 };
const keys = {}, mouse = { x: 640, y: 360, down: false, hit: false };
let people = [], cars = [], bullets = [], parts = [], decals = [], pickups = [];
let lost = { x: 0, y: 0 }; // where they last saw you
const MAXHP = 150; // your full health
const RESPOND = 5; // seconds until police reach the crime scene
const HOT = 180; // seconds a stolen car stays on the police list
let unseen = false; // true while police only know where the crime was, not where you are
let respond = 0, onWay = 0, heatGoal = 0; // heat climbs toward heatGoal a little at a time
let heat = 0, lastSeen = 99, lk = { x: 0, y: 0 }, time = 0, mode = 'title', act = null, mini = null, copT = 0, noiseT = 0;
const level = () => heat <= 0 ? 0 : Math.min(5, Math.ceil(heat / 20));
const gunOf = id => GUNS.find(g => g.id === id), G0 = () => P.gun === 'fists' ? fistGun() : modGun(P.gun);
const inB = () => buildings[bAt(P.x, P.y)];
const hooks = { toast() { }, say() { }, radio() { }, shop() { }, cards() { }, changed() { }, dead() { }, tip() { }, trunk() { }, opened() { }, both(s) { hooks.toast(s); NET.ev('to', s); } }; // both = a message for everyone playing
let SLOT = -1; // which of the 3 save files is open, -1 on the title screen, or 'online' for the one you share with a friend
const SLOTKEY = i => typeof i === 'string' ? 'redline-' + i : 'redline-file' + (i + 1);
const save = () => { if (SLOT < 0) return; try { localStorage.setItem(SLOTKEY(SLOT), JSON.stringify(st)); } catch (e) { } };

/* ---------- bodies vs tiles ---------- */
function pushOut(o, r, test) {
  let hit = 0;
  const x0 = (o.x - r) / T | 0, x1 = (o.x + r) / T | 0, y0 = (o.y - r) / T | 0, y1 = (o.y + r) / T | 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inMap(x, y) || !test(solid[idx(x, y)], x, y)) continue;
    const nx = clamp(o.x, x * T, x * T + T), ny = clamp(o.y, y * T, y * T + T), dx = o.x - nx, dy = o.y - ny, d = hyp(dx, dy);
    if (d >= r) continue; hit = 1;
    if (d > .01) { o.x = nx + dx / d * r; o.y = ny + dy / d * r; }
    else { const l = o.x - x * T, rr = x * T + T - o.x, t = o.y - y * T, b = y * T + T - o.y, m = Math.min(l, rr, t, b); if (m === l) o.x -= l + r; else if (m === rr) o.x += rr + r; else if (m === t) o.y -= t + r; else o.y += b + r; }
  }
  return hit;
}
function carPush(o, r) { // keep people out of cars
  for (const c of cars) {
    const dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy > 1500) continue;
    const ca = Math.cos(c.a), sa = Math.sin(c.a), lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, hx = c.L / 2 + r, hy = c.W / 2 + r;
    if (Math.abs(lx) < hx && Math.abs(ly) < hy) { let nx = lx, ny = ly; if (hx - Math.abs(lx) < hy - Math.abs(ly)) nx = Math.sign(lx) * hx; else ny = Math.sign(ly || 1) * hy; o.x = c.x + nx * ca - ny * sa; o.y = c.y + nx * sa + ny * ca; return c; }
  }
}

/* ---------- path fields (everyone hunting you shares one) ---------- */
const FR = 56, FW = FR * 2 + 1, fq = new Int32Array(FW * FW); let foot = new Int16Array(FW * FW), fx = 0, fy = 0;
const footOK = s => s === 0 || s === S.OPEN || s === S.DOOR || s === S.BROKEN;
function footField() {
  fx = (lk.x / T | 0) - FR; fy = (lk.y / T | 0) - FR; foot.fill(-1); let h = 0, t = 0;
  const c = FR * FW + FR; foot[c] = 0; fq[t++] = c;
  while (h < t) { const i = fq[h++], x = i % FW, y = i / FW | 0, d = foot[i] + 1; for (let k = 0; k < 4; k++) { const a = x + (k === 0) - (k === 1), b = y + (k === 2) - (k === 3); if (a < 0 || b < 0 || a >= FW || b >= FW) continue; const j = b * FW + a; if (foot[j] >= 0 || !inMap(fx + a, fy + b) || !footOK(solid[idx(fx + a, fy + b)])) continue; foot[j] = d; fq[t++] = j; } }
}
function footStep(p) {
  const x = (p.x / T | 0) - fx, y = (p.y / T | 0) - fy; if (x < 1 || y < 1 || x >= FW - 1 || y >= FW - 1) return null;
  const f = (a, b) => { const v = foot[b * FW + a]; return v < 0 ? 9999 : v; }; let best = f(x, y), bx = 0, by = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; if (i && j && (f(x + i, y) > 9998 || f(x, y + j) > 9998)) continue; const v = f(x + i, y + j) + (i && j ? .4 : 0); if (v < best) { best = v; bx = i; by = j; } }
  return bx || by ? { x: (x + fx + bx + .5) * T, y: (y + fy + by + .5) * T } : null;
}
const CW = MW >> 1, CH = MH >> 1, cq = new Int32Array(CW * CH); let carF = new Int16Array(CW * CH);
const carOK = (x, y) => { const i = idx(x * 2, y * 2); return !(solid[i] && solid[i] !== S.FENCE) && !solid[i + 1] && !solid[i + MW] && !solid[i + MW + 1] && !bmap[i]; };
let carG = new Int16Array(CW * CH); // second route map: cuts you off instead of following
function carField(carF, gx, gy) {
  carF.fill(-1); let sx = clamp(gx / T / 2 | 0, 2, CW - 3), sy = clamp(gy / T / 2 | 0, 2, CH - 3), h = 0, t = 0;
  out: for (let r = 0; r < 20; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (sx + i > 0 && sy + j > 0 && sx + i < CW && sy + j < CH && carOK(sx + i, sy + j)) { sx += i; sy += j; break out; }
  carF[sy * CW + sx] = 0; cq[t++] = sy * CW + sx;
  while (h < t) { const i = cq[h++], x = i % CW, y = i / CW | 0, d = carF[i] + 1; for (let k = 0; k < 4; k++) { const a = x + (k === 0) - (k === 1), b = y + (k === 2) - (k === 3); if (a < 1 || b < 1 || a >= CW - 1 || b >= CH - 1) continue; const j = b * CW + a; if (carF[j] >= 0 || !carOK(a, b)) continue; carF[j] = d; cq[t++] = j; } }
}
function carStep(c, carF) {
  let x = c.x / T / 2 | 0, y = c.y / T / 2 | 0; const f = (a, b) => { const v = carF[b * CW + a]; return v === undefined || v < 0 ? 9999 : v; };
  for (let n = 0; n < 4; n++) { let best = f(x, y), bx = 0, by = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (i && j && (f(x + i, y) > 9998 || f(x, y + j) > 9998)) continue; const v = f(x + i, y + j); if (v < best) { best = v; bx = i; by = j; } } if (!bx && !by) break; x += bx; y += by; }
  return { x: (x + .5) * 2 * T, y: (y + .5) * 2 * T };
}

/* ---------- effects ---------- */
function part(x, y, n, o) { for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + (R() - .5) * (o.arc || 1) : R() * TAU, v = (o.v || 60) * (.3 + R()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: (o.life || .5) * (.6 + R() * .6), r: (o.r || 2) * (.6 + R() * .7), c: o.c || '#fff', k: o.k || 0, grow: o.grow || 0 }); } if (parts.length > 420) parts.splice(0, parts.length - 420); }
function decal(d) { decals.push(d); if (decals.length > 260) decals.shift(); }
function noise(x, y, r) { // a loud sound: guards and police come looking, everyone else runs
  const hush = denYard(x, y); // nobody calls the cops about noise from a gang hideout
  for (const p of people) { if (p.dead) continue; const d = hyp(p.x - x, p.y - y); if (d > r) continue; if (p.kind === 'guard') { if (d < r * .8 && bAt(p.x, p.y) === bAt(x, y)) { p.mad = 1; } } else if (p.kind === 'cop') { see(); } else if (p.kind === 'gang') { if (d < r * .55) riled(p); } else if (hush && p.kind === 'ped') { if (p.st !== 'up') { p.st = 'run'; p.t = 5; p.told = 1; } } else if (p.st !== 'up') scare(p); }
}
function scare(p) { p.who = P; if (!p.at) p.at = { x: P.x, y: P.y }; if (p.kind === 'ped') { p.st = 'run'; p.t = 5 + R() * 4; if (!p.told) { p.told = 1; p.call = 2 + R() * 2; } } else if (p.kind === 'clerk' || p.kind === 'res') { if (p.st !== 'up') { p.st = 'run'; if (!p.call) p.call = 2.2; } } }
const patrolSees = r => cars.some(c => c.patrol && hyp(c.x - P.x, c.y - P.y) < r && los(c.x, c.y, P.x, P.y, s => isOpaque(s)));
const seen = p => MATE && !NET.guest ? P === ME ? p.meSees : p.maSees : p.sees; // can this person and the current player see each other?
const copEyes = () => cars.some(c => c.cop && hyp(c.x - P.x, c.y - P.y) < 340 && los(c.x, c.y, P.x, P.y, isOpaque)) || people.some(p => p.kind === 'cop' && !p.dead && seen(p) && hyp(p.x - P.x, p.y - P.y) < 340);
const isHot = c => !!c && c.hot > time; // driving a car that's been reported stolen
// can this cop pick you out? Easy in a chase or in a stolen car, hard if they never saw you
function spots(o, D, far) {
  if (lastSeen < 4 && !unseen) return D < far; const hot = isHot(P.car), r = P.car ? hot ? 330 : unseen ? 110 : 270 : 190;
  return D < r && Math.abs(angd(o.a, Math.atan2(P.y - o.y, P.x - o.x))) < (hot ? 1.5 : 1.1);
}
function see() { P.seenT = time; if (unseen && heat > 0) { unseen = false; onWay = 0; if (isHot(P.car)) hooks.both('They spotted the stolen car.'); else hooks.both('They spotted ' + (P === ME ? 'you.' : MATE.name + '.'), 'They spotted ' + (P === ME ? NET.myName() + '.' : 'you.')); snd.play('up'); hooks.changed(); } rope(1); if (P !== mark && lastSeen < 1 && !mark.dead && MATE) return; mark = P; lost.x = lk.x = P.x; lost.y = lk.y = P.y; lastSeen = 0; }
function guardSee() { lk.x = P.x; lk.y = P.y; if (heat <= 0) lastSeen = 0; } // guards aren't police
function crime(n, at) { // police get sent to where it happened. They only come after you if they see you
  const seen = copEyes(), x = at ? at.x : P.x, y = at ? at.y : P.y;
  if (heat <= 0) { heat = Math.min(n, 12); heatGoal = n; respond = RESPOND; onWay = 0; unseen = !seen; hooks.changed(); snd.play('up'); }
  else { heatGoal = clamp(Math.max(heatGoal, heat) + n, 0, 100); if (!seen && unseen && hyp(x - lost.x, y - lost.y) > 300) respond = RESPOND; }
  if (seen) see(); else if (unseen || lastSeen > 4) { lost.x = lk.x = x; lost.y = lk.y = y; if (unseen) lastSeen = 5; cT = fT = 0; cTurn = false; }
  rope();
}
let lastLevel = 0;
function heatTick(dt) {
  if (heat <= 0) { heatGoal = respond = onWay = 0; lastLevel = 0; unseen = false; return; }
  if (respond > 0) { const a = Math.ceil(respond); respond -= dt; if (Math.ceil(respond) < a) snd.play('click'); if (respond <= 0) { respond = 0; if (unseen) onWay = 9; } }
  if (unseen) { // they're at the scene, looking around
    if (respond > 0 || onWay > 0) { lastSeen = 5; onWay = Math.max(0, onWay - dt); if (cars.some(c => c.cop && !c.patrol && ours(c) && (c.out || hyp(c.x - lost.x, c.y - lost.y) < 170))) { respond = onWay = 0; } }
  } else {
    if (lastSeen < 1.5 && chasing()) heatGoal = Math.max(heatGoal, Math.min(75, Math.max(heatGoal, heat) + dt * .35)); // the longer they chase you, the more they send
    if (lastSeen < 6 && heat < heatGoal) heat = Math.min(heatGoal, heat + dt * .8); if (lastSeen >= 6) heatGoal = heat;
  }
  const l = level(); if (l > lastLevel && lastLevel) { hooks.changed(); snd.play('up'); hooks.both('Heat level ' + l + '. More police coming.'); if (R() < .5 && inOn(ME)) hooks.radio(nextLine(RADIO_HOT)); } lastLevel = l;
}
function alarm(b, why) { if (!b || b.alarm > 0) return; if (b.mob) { mobAlarm(b, why); return; } b.alarm = 40; b.who = P; crime(18 + b.tier * 7, bAt(P.x, P.y) === b.id ? null : { x: (b.x + b.w / 2) * T, y: (b.flip ? b.y - 1 : b.y + b.h + 1) * T }); hooks.both(why || 'The alarm is going off. Grab what you can.'); heistAlarm(b); }

/* ---------- scenery that breaks ---------- */
function breakTree(t, a) { if (t.down) return; NET.ev('tr', trees.indexOf(t), a); t.down = time || .01; t.a = a; t.fall = 0; solid[t.i] = 0; snd.play('crash', t.x, t.y); part(t.x, t.y, 18, { v: 110, c: '#46532f', r: 3, life: .9, k: 1 }); part(t.x, t.y, 8, { v: 80, c: '#7a5b3c', r: 2, life: .6, k: 1 }); }
function breakProp(p, a) { if (p.down) return; NET.ev(p.k === 'lamp' ? 'la' : 'pr', (p.k === 'lamp' ? lamps : props).indexOf(p), a); p.down = time || .01; p.a = a; p.fall = 0; if (p.k === 'pump') { if (!NET.rx) blast(p); return; } snd.play(p.k === 'lamp' ? 'crash' : 'thud', p.x, p.y); part(p.x, p.y, p.k === 'lamp' ? 12 : 7, { v: 130, c: p.k === 'lamp' ? '#ffd98a' : p.k === 'bin' ? '#8f8a7c' : p.k === 'bench' ? '#7a5b3c' : '#b0453a', r: 1.8, life: .5, k: 1 }); if (p.k === 'lamp') snd.play('glass', p.x, p.y); }
const scenery = () => [lamps, props];
function hitScenery(c) {
  const sp = hyp(c.vx, c.vy); if (sp < 45) return; const a = Math.atan2(c.vy, c.vx), ca = Math.cos(c.a), sa = Math.sin(c.a);
  for (const list of scenery()) for (const p of list) { const dx = p.x - c.x, dy = p.y - c.y; if (p.down || dx > 32 || dx < -32 || dy > 32 || dy < -32) continue; if (Math.abs(dx * ca + dy * sa) < c.L / 2 + 3 && Math.abs(-dx * sa + dy * ca) < c.W / 2 + 3) { breakProp(p, a); const k = p.k === 'lamp' ? .78 : .92; c.vx *= k; c.vy *= k; if (p.k === 'lamp') hurtCar(c, 5); if (c === P.car) { cam.shake = Math.max(cam.shake, p.k === 'lamp' ? 5 : 2); if (patrolSees(300)) crime(8); } } }
}
function ramStreet(o, c) { // run over a parking meter and the change goes everywhere
  solid[o.tile] = 0; snd.play('crash', o.x, o.y); part(o.x, o.y, 9, { v: 110, c: '#b9b4a4', r: 1.6, life: .5, k: 1 }); c.vx *= .82; c.vy *= .82; hurtCar(c, 3); if (P.car === c) cam.shake = Math.max(cam.shake, 4);
  if (!o.got && LOOT[o.t].pocket) { const v = lootValue(o, buildings[o.b], LOOT[o.t]); for (let i = 0; i < 3; i++) drop('cash', o.x + (R() - .5) * 46, o.y + (R() - .5) * 46, Math.max(1, Math.round(v / 3))); }
  o.got = true; o.back = time + 240; NET.obj(o); if (P.car === c && copEyes()) crime(8);
}
let regT = 0;
function sceneryTick(dt) {
  for (const list of [trees, lamps, props]) for (const p of list) if (p.down) { if (p.fall < 1) p.fall = Math.min(1, p.fall + dt * 3); if (p.k === 'hydrant' && time - p.down < 30 && Math.abs(p.x - P.x) < 500 && Math.abs(p.y - P.y) < 400) part(p.x, p.y, 1, { v: 75, c: '#cfe0ea', r: 2.6, life: .55, grow: 5, k: 2 }); }
  if ((regT -= dt) > 0 || NET.guest) return; regT = 3; for (const o of streetAt.values()) if (o.got && time > o.back && nearD(o.x, o.y) > 900) { resetO(o); NET.obj(o); } for (const list of [trees, lamps, props]) for (const p of list) if ((p.down && time - p.down > 100 || p.out) && nearD(p.x, p.y) > 1200) { fixOne(p); NET.ev('fx', [trees, lamps, props].indexOf(list), list.indexOf(p)); }
}
function fixOne(p) { p.down = 0; p.out = 0; p.fall = 0; if (p.r && p.i !== undefined) { p.hp = 220; solid[p.i] = S.TREE; } }
/* ---------- glass and doors ---------- */
function breakGlass(i, ang) { const g = glassAt.get(i); if (!g) return; let any = 0; for (const k of g.tiles) if (solid[k] === S.GLASS) { if (!any) NET.ev('gl', i, ang); any = 1; solid[k] = S.BROKEN; const x = (k % MW + .5) * T, y = ((k / MW | 0) + .5) * T; part(x, y, 9, { v: 90, a: ang, arc: 2.4, c: '#bfe0e4', r: 1.5, life: .6, k: 1 }); decal({ k: 'glass', x, y, a: R() * TAU }); } if (any) { snd.play('glass', (i % MW) * T, (i / MW | 0) * T); b_hot(buildings[g.b]); } }
function b_hot(b) { if (!b) return; b.hot = 1; b.who = P; for (const p of people) if (p.b === b.id && !p.dead) { if (p.kind === 'guard') p.mad = 1; else if (p.st !== 'up') scare(p); } }
function doorsTick(dt) {
  for (const d of doors) {
    if (nearD(d.x, d.y) > 1100) continue;
    const near = (o, r) => Math.abs(o.x - d.x) < d.w / 2 + r && Math.abs(o.y - d.y) < d.h / 2 + r;
    if (d.down) { d.s = 1; continue; } // somebody drove through it
    let want = !d.lock && duo().some(q => q.car ? !!buildings[d.b].home && near(q, 46) : near(q, 15));
    if (!want) for (const p of people) if (!p.dead && near(p, 11) && d.kind !== 'V') { want = true; break; }
    if (want) { if (!d.open) { d.open = true; for (const k of d.tiles) solid[k] = S.OPEN; if (hyp(d.x - P.x, d.y - P.y) < 200) snd.play('door'); } d.t = .5; }
    else if (d.open && (d.t -= dt) < 0 && !cars.some(c => Math.abs(c.x - d.x) < d.w / 2 + 24 && Math.abs(c.y - d.y) < d.h / 2 + 24)) { d.open = false; for (const k of d.tiles) solid[k] = S.DOOR; }
    d.s = lerp(d.s || 0, d.open ? 1 : 0, Math.min(1, dt * 12));
  }
}

/* ---------- bullets and damage ---------- */
function shoot(o, a, g, dmg, team) { const v = g && g.blast ? 460 : 860, b = { x: o.x + Math.cos(a) * 13, y: o.y + Math.sin(a) * 13, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: g && g.blast ? Math.min(.8, Math.max(.16, P.md / 460)) : .62 * (g && g.far || 1), dmg, team, own: o.car || o }; if (g && g.ap) b.ap = 1; if (g && g.thru) b.thru = 1; if (g && g.blast) b.blast = 1; bullets.push(b); NET.shot(b, o, g); }
function bulletsTick(dt) {
  for (const b of bullets) {
    b.t -= dt; const n = 3;
    for (let k = 0; k < n && b.t > 0; k++) {
      b.x += b.vx * dt / n; b.y += b.vy * dt / n; const tx = b.x / T | 0, ty = b.y / T | 0, i = idx(tx, ty), s = tileAt(b.x, b.y), back = Math.atan2(-b.vy, -b.vx);
      if (s === S.GLASS) { if (!b.ghost) breakGlass(i, back + Math.PI); b.dmg *= .85; }
      else if (blocksShot(s)) { b.t = 0; if (s === S.TREE) { const t = treeAt.get(i); if (t && !b.ghost && (t.hp -= b.dmg) <= 0) breakTree(t, Math.atan2(b.vy, b.vx)); } part(b.x, b.y, 4, { v: 70, a: back, arc: 1.6, c: '#d8c9a6', r: 1.2, life: .25, k: 1 }); break; }
      if (b.team === 0 && !b.ghost) { for (const l of props) if (l.k === 'pump' && !l.down && Math.abs(l.x - b.x) < 8 && Math.abs(l.y - b.y) < 8) { b.t = 0; breakProp(l, 0); crime(15, l); break; } for (const l of lamps) if (!l.down && !l.out && Math.abs(l.x - b.x) < 5 && Math.abs(l.y - b.y) < 5) { l.out = 1; NET.ev('lo', lamps.indexOf(l)); snd.play('glass', l.x, l.y); part(l.x, l.y, 6, { v: 80, c: '#ffd98a', r: 1.4, k: 1 }); } for (const o of objects) if (!o.got && o.t === 'C' && Math.abs(o.x - b.x) < 8 && Math.abs(o.y - b.y) < 8 && !o.cracked) { o.cracked = 1; NET.obj(o); snd.play('glass', o.x, o.y); part(o.x, o.y, 6, { v: 60, c: '#bfe0e4', r: 1.3, k: 1 }); b_hot(buildings[o.b]); } }
      for (const c of cars) { if (c === b.own) continue; const dx = b.x - c.x, dy = b.y - c.y; if (dx * dx + dy * dy > 900) continue; const ca = Math.cos(c.a), sa = Math.sin(c.a); if (Math.abs(dx * ca + dy * sa) < c.L / 2 && Math.abs(-dx * sa + dy * ca) < c.W / 2) { b.t = 0; if (!b.ghost && (b.team === 0 || mineCar(c))) hurtCar(c, b.dmg * .8, b.team === 0); if (P.car === c && b.team) hurtP(b.dmg * .45); part(b.x, b.y, 4, { v: 90, a: back, arc: 1.6, c: '#ffcf7a', r: 1.1, life: .2, k: 1 }); break; } }
      if (b.t <= 0) break;
      if (b.team && !P.car && !P.dead && hyp(b.x - P.x, b.y - P.y) < 8) { b.t = 0; hurtP(b.dmg, b.own.kind === 'guard' ? 'A guard shot you.' : b.own.kind === 'gang' ? (b.own.name || 'One of the gang') + ' shot you.' : 'The police shot you.'); break; }
      if (b.team && MATE && !MATE.car && !MATE.dead && hyp(b.x - MATE.x, b.y - MATE.y) < 8) { b.t = 0; break; }
      for (const p of people) if (!p.dead && (b.team === 0 || p.kind === 'ped') && b.own !== p && b.last !== p && hyp(b.x - p.x, b.y - p.y) < (p.role === 'boss' ? 10.5 : 8.5)) { if (b.thru) b.last = p; else b.t = 0; if (!b.ghost && (b.team === 0 || !NET.guest)) hurt(p, b.dmg, Math.atan2(b.vy, b.vx), b.team === 0, b.ap ? { p: 1 } : 0); break; }
    }
  }
  for (const b of bullets) if (b.t <= 0 && b.blast && !b.ghost) { blast({ x: b.x, y: b.y }); crime(25, { x: b.x, y: b.y }); } bullets = bullets.filter(b => b.t > 0);
}
function hurt(p, d, a, mine, x) {
  if (p.kind === 'ally') return; if (p.kind === 'pal') { if (mine && !(p.mad > time)) { p.mad = time + 4; hooks.toast(p.name + ' ducked. Quit it.'); } return; } // your own people
  if (blocked(p, d, a, x)) { d *= .1; part(p.x + Math.cos(p.a) * 9, p.y + Math.sin(p.a) * 9, 4, { v: 80, a: p.a, arc: 1.6, c: '#ffe2a0', r: 1, life: .2, k: 1 }); snd.play('clang', p.x, p.y); } if (x && x.s && !p.dead) { p.down = Math.max(p.down || 0, p.role === 'boss' ? .35 : x.s); p.wind = p.aim = 0; }
  p.hp -= d; p.flash = .12; part(p.x, p.y, 5, { v: 60, a, arc: 1.2, c: '#7d1a17', r: 1.6, life: .35 });
  if (mine) { if (p.kind === 'guard') { p.mad = 1; } else if (p.kind === 'cop') { if (split() && heatOf(root(p.cs)) > 0) joinCase(P, p.cs); if (heat <= 0) crime(14); goDeadly('You hurt a cop. They’re shooting now.'); } else if (p.kind === 'gang') riled(p); else scare(p); }
  if (p.hp > 0) return;
  p.dead = 1; p.t = 30; p.a = a; p.fall = 0; if (p.sp) p.sp.dead = true; if (p.role === 'boss' && p.den) denDown(p);
  decal({ k: 'pool', x: p.x, y: p.y, a: R() * TAU });
  if (mine) {
    const wit = patrolSees(340) || !p.den && !p.mob && !(buildings[p.b] || {}).mob && people.some(q => !q.dead && q !== p && q.kind !== 'pal' && q.kind !== 'ally' && q.kind !== 'gang' && hyp(q.x - p.x, q.y - p.y) < 240 && los(q.x, q.y, p.x, p.y));
    if (p.kind === 'cop') crime(16, p); else if (wit) crime(p.kind === 'guard' || p.kind === 'gang' ? 8 : 18, p); if (p.kind === 'gang') { drop('cash', p.x, p.y, (15 + R() * 45) * WORTH[p.mob ? 1 : p.den ? p.den - 1 : world.hangs[p.h - 1] ? world.hangs[p.h - 1].g : 0] | 0); if (R() < .3 && !p.den && !p.mob) louNews('gang'); }
    if (p.kind === 'ped' || p.kind === 'clerk') drop('cash', p.x, p.y, 10 + R() * 40 | 0);
    if (p.kind === 'cop' || p.kind === 'guard' || p.kind === 'gang') { drop('ammo', p.x + 6, p.y, 12); if (R() < .35) drop('med', p.x - 8, p.y + 4, 30); }
  }
}
function dropPick(k) { k.id = k.id || NET.id(); pickups.push(k); NET.ev('pk', k); return k; }
function drop(k, x, y, v) { dropPick({ k, x: Math.round(x), y: Math.round(y), v, t: 60 }); }
function hurtP(d, why) { P.why = why || 'You got shot.'; if (P.dead || P.safe > 0) return; if (st.armor > 0) { const a = Math.min(st.armor, d * .6); st.armor -= a; d -= a; } P.hp -= d; P.hurt = 1; P.rest = 0; cam.shake = Math.max(cam.shake, 3); snd.play('hit'); if (P.hp <= 0) die(); }
function die() { P.hp = 0; P.dead = 1; mini = null; P.car = null; P.pass = 0; snd.play('kia'); const lost = Math.round(st.cash * .5); st.cash -= lost; st.lostBags = st.bags.length; spillBags(); leaveCase(ME); heistDown(); if (lost > 50 || R() < .5) louNews('kia'); hooks.dead(lost); }
function freshStreets() { forget(); P.dead = 0; P.bust = 0; P.fall = 0; P.hurt = 0; P.car = null; P.pass = 0; P.safe = 2; heat = heatGoal = respond = onWay = 0; unseen = false; lastSeen = 99; mini = null; act = null; bullets = []; people = []; pickups = pickups.filter(k => k.k === 'bag'); zaps.length = 0; cars = cars.filter(c => !c.cop && !c.boom && !c.fire); gpsT = 0; buildings.forEach(b => { if (b) { b.live = false; b.alarm = 0; if (b.hot || b.hit) resetB(b); } }); }
function respawn() { if (NET.live) { NET.respawn(); return; } freshStreets(); P.hp = MAXHP; const h = homeNow().spot; P.x = h.x; P.y = h.y; cam.x = P.x; cam.y = P.y; spawnHomeCar(); save(); }

/* ---------- cars ---------- */
const mineCar = c => !NET.live || (c.own ? 1 : 0) === (NET.guest ? 1 : 0); // is this device in charge of this car?
function mkCar(type, x, y, a, o) { const c = Object.assign({ nid: NET.id(), own: NET.guest ? 1 : 0, cs: cur, x, y, a, vx: 0, vy: 0, st: 0, thr: 0, col: pick(PAINT), dent: 0, t: 0, id: R() }, CARS[type], { type, trunk: null }, o); c.max0 = c.hp; if (c.mine) tune(c); cars.push(c); return c; }
function drive(c, dt) {
  const ca = Math.cos(c.a), sa = Math.sin(c.a); let f = c.vx * ca + c.vy * sa, l = -c.vx * sa + c.vy * ca;
  const wet = (c.brake ? 1.3 : 4.6) * (c.hold || 1); // wet road: the back end slides
  f += c.thr * c.acc * (c.thr < 0 && f > 0 ? 2.2 : c.thr < 0 ? .6 : 1 - Math.max(0, f) / c.max) * dt; f *= Math.exp(-(c.thr ? .15 : .9) * dt); if (c.brake) f *= Math.exp(-1.6 * dt);
  l *= Math.exp(-wet * dt); c.steer = lerp(c.steer || 0, c.st, Math.min(1, dt * 7));
  c.a += c.steer * c.turn * clamp(f / 110, -1, 1) * (1 - .3 * clamp(Math.abs(f) / 340, 0, 1)) * (c.brake ? 1.35 : 1) * dt;
  const cb = Math.cos(c.a), sb = Math.sin(c.a); c.slip = Math.abs(l); c.f = f;
  // most of the old velocity carries on, so the car turns before it changes direction
  const ox = f * ca - l * sa, oy = f * sa + l * ca, nx = f * cb - l * sb, ny = f * sb + l * cb; c.vx = lerp(ox, nx, .72); c.vy = lerp(oy, ny, .72);
  c.x += c.vx * dt; c.y += c.vy * dt;
  if (c.slip > 45 && hyp(c.x - P.x, c.y - P.y) < 600) { for (const s of [-1, 1]) decal({ k: 'skid', x: c.x - cb * c.L * .35 - sb * s * 7, y: c.y - sb * c.L * .35 + cb * s * 7, a: Math.atan2(c.vy, c.vx) }); if (R() < .3) part(c.x - cb * 18, c.y - sb * 18, 1, { v: 20, c: '#b9c4c8', r: 4, life: .6, grow: 10, k: 2 }); }
  hitScenery(c); wallCar(c);
}
function wallCar(c) {
  const cb = Math.cos(c.a), sb = Math.sin(c.a), r = c.W / 2 - .5;
  for (const k of [-1, 0, 1]) {
    const q = { x: c.x + cb * k * (c.L / 2 - r), y: c.y + sb * k * (c.L / 2 - r) }, ax = q.x, ay = q.y, sp = hyp(c.vx, c.vy);
    pushOut(q, r, (s, x, y) => { if (s === S.BROKEN || s === S.OPEN) return false; if (sp > 55 && s === S.GLASS && ramGlass(idx(x, y), c, sp)) return false; if (sp > 55 && s === S.DOOR && ramDoor(doorAt.get(idx(x, y)), c, sp)) return false; if (s === S.PROP && bmap[idx(x, y)]) ramCase(idx(x, y), c, sp); if (s === S.PROP && sp > 70 && streetAt.has(idx(x, y))) { ramStreet(streetAt.get(idx(x, y)), c); return false; } if (s === S.TREE && sp > 105) { breakTree(treeAt.get(idx(x, y)), Math.atan2(c.vy, c.vx)); c.vx *= .6; c.vy *= .6; hurtCar(c, sp * .06); if (P.car === c) cam.shake = 7; return false; } if (s === S.FENCE && sp > 60) { solid[idx(x, y)] = 0; NET.ev('fe', idx(x, y)); dirty(x, y); part((x + .5) * T, (y + .5) * T, 5, { v: 80, c: '#8a8f8f', r: 1.5, k: 1 }); c.vx *= .9; c.vy *= .9; return false; } return blocksWalk(s); });
    const dx = q.x - ax, dy = q.y - ay, d = hyp(dx, dy); if (d < .02) continue;
    c.x += dx; c.y += dy; const nx = dx / d, ny = dy / d, vn = c.vx * nx + c.vy * ny;
    if (vn < 0) { c.vx -= vn * nx * 1.3; c.vy -= vn * ny * 1.3; c.vx *= .97; c.vy *= .97; if (vn < -70) { hurtCar(c, -vn * .09, 0); snd.play('crash', c.x, c.y); part(c.x + cb * k * 20, c.y + sb * k * 20, 6, { v: 110, c: '#ffcf7a', r: 1.2, life: .3, k: 1 }); if (P.car === c) cam.shake = Math.min(8, -vn * .03); } }
  }
}
function carsHit(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy > 2600) return;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const ax = a.x + Math.cos(a.a) * i * (a.L / 2 - 9), ay = a.y + Math.sin(a.a) * i * (a.L / 2 - 9), bx = b.x + Math.cos(b.a) * j * (b.L / 2 - 9), by = b.y + Math.sin(b.a) * j * (b.L / 2 - 9);
    const ex = bx - ax, ey = by - ay, d = hyp(ex, ey) || 1, m = (a.W + b.W) / 2; if (d >= m) continue;
    const nx = ex / d, ny = ey / d, p = (m - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
    if (v < 0) { const J = -v * .62; a.vx -= nx * J; a.vy -= ny * J; b.vx += nx * J; b.vy += ny * J; const tw = J * .004; a.a += (i * ny * Math.cos(a.a) - i * nx * Math.sin(a.a)) * -tw * .3; b.a += (j * ny * Math.cos(b.a) - j * nx * Math.sin(b.a)) * tw * .3; if (J > 28) { a.knock = b.knock = 1; hurtCar(a, J * .08); hurtCar(b, J * .08); snd.play('crash', ax, ay); part((ax + bx) / 2, (ay + by) / 2, 5, { v: 100, c: '#ffcf7a', r: 1.2, life: .3, k: 1 }); if (a === P.car || b === P.car) { cam.shake = Math.min(7, J * .05); const o = a === P.car ? b : a; const mine = a === P.car ? va : -vb, his = a === P.car ? -vb : va; if (o.cop && mine > 90 && mine > his * 1.2 && time > (P.ramT || 0)) { P.ramT = time + 3; crime(6); } } } }
  }
}
function hurtCar(c, d, src) { if (c.boom) return; if (!mineCar(c)) { if (src) NET.tell('hc', c.nid, Math.round(d)); return; } c.hp -= d; c.dent = clamp(1 - c.hp / c.max0, 0, 1); if (c.hp <= 0 && !c.fire) c.fire = 3.2; }
function boom(c) {
  c.boom = 1; c.fire = 0; c.t = 40; c.ai = null; c.cop = 0; const t = trunkOf(c); if (t.length) { hooks.toast(plural(t.length, 'bag') + ' burned up in that trunk.'); t.length = 0; } if (c.mine) { myCar().w = 1; hooks.changed(); }
  if (P.car === c) { exitCar(true); hurtP(95, 'Your car blew up.'); blast(c, true); } else blast(c);
}
function blast(c, safe) {
  NET.ev('bl', Math.round(c.x), Math.round(c.y)); snd.play('boom', c.x, c.y); cam.shake = Math.max(cam.shake, 12 * clamp(1 - hyp(c.x - P.x, c.y - P.y) / 500, 0, 1));
  part(c.x, c.y, 26, { v: 170, c: '#ff9a3c', r: 7, life: .55, grow: 14, k: 3 }); part(c.x, c.y, 22, { v: 70, c: '#2a2624', r: 9, life: 1.6, grow: 16, k: 2 }); decal({ k: 'burn', x: c.x, y: c.y, a: R() * TAU });
  for (const l of [trees, lamps, props]) for (const p of l) if (!p.down && hyp(p.x - c.x, p.y - c.y) < 75) (l === trees ? breakTree : breakProp)(p, Math.atan2(p.y - c.y, p.x - c.x));
  const hitD = (o, f) => { const d = hyp(o.x - c.x, o.y - c.y); if (d < 90) f(110 * (1 - d / 100)); };
  if (!safe && !P.car) hitD(P, d => hurtP(d, 'You stood too close to an explosion.')); for (const p of people) if (!p.dead) hitD(p, d => hurt(p, d, Math.atan2(p.y - c.y, p.x - c.x), 0)); for (const q of cars) if (q !== c) hitD(q, d => hurtCar(q, d, 1));
}
function enterCar(c) {
  if (c.boom) return;
  if (MATE && MATE.car === c && !MATE.pass) { P.car = c; P.pass = 1; P.reload = 0; snd.play('door'); if (!gunFits()) setGun(carried().find(g => g.car)?.id || 'fists'); hooks.toast('You’re riding with ' + MATE.name + '. You can still shoot.'); hooks.changed(); return; }
  if (!mineCar(c)) NET.take(c); else stealCar(c);
  P.car = c; P.pass = 0; P.reload = 0; snd.play('door'); if (!gunFits()) setGun(carried().find(g => g.car)?.id || 'fists'); hooks.changed();
}
function stealCar(c) { // throw the driver out and call it in
  const driver = c.ai === 'traffic' && !c.cop; if (driver) { const p = mkPed(c.x - Math.sin(c.a) * -22, c.y + Math.cos(c.a) * -22); p.st = 'run'; p.t = 8; p.told = 1; }
  if (!c.mine && !c.taken) { // every stolen car gets called in, and police go to where you took it
    c.taken = 1; const police = c.cop || c.type === 'police', saw = copEyes(); crime(police ? 20 : 12, { x: c.x, y: c.y }); c.hot = time + HOT; if (!driver && !police) snd.play('alarm');
    hooks.toast(police ? 'You stole a police car.' : saw ? 'A cop saw you take it.' : 'Reported stolen. Cops are headed to this spot.');
  }
  c.ai = null; c.cop = c.patrol = c.block = 0; c.spot = null;
}
const gunFits = () => P.gun === 'fists' || G0().car;
function exitCar(force) {
  const c = P.car; if (!c) return; if (!force && hyp(c.vx, c.vy) > 140) { hooks.toast('Slow down first.'); return; }
  for (const [s, k] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = { x: c.x + Math.sin(c.a) * -s * (c.W / 2 + 9) + Math.cos(c.a) * k * (c.L / 2 + 9), y: c.y + Math.cos(c.a) * s * (c.W / 2 + 9) + Math.sin(c.a) * k * (c.L / 2 + 9) }; const x = q.x, y = q.y; if (!pushOut(q, 7, blocksWalk) || force) { P.x = x; P.y = y; P.car = null; if (!P.pass) c.thr = c.st = 0; P.pass = 0; snd.play('door'); hooks.changed(); return; } }
  hooks.toast('No room to get out here.');
}
// traffic drives a lane from junction to junction
const NC = (i, j) => ({ x: (MX + i * PITCH + 3) * T, y: (MX + j * PITCH + 3) * T }), DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const okN = (i, j) => i >= 0 && j >= 0 && i <= NBX && j <= NBY;
const laneP = (i, j, d, along) => { const n = NC(i, j), [dx, dy] = DIRS[d]; return { x: n.x + dx * along - dy * 23, y: n.y + dy * along + dx * 23 }; };
function spawnTraffic(cop) { const pat = cop === 'patrol';
  for (let k = 0; k < 12; k++) {
    const o = cop === true ? lk : P, i = Math.round((o.x / T - MX - 3) / PITCH) + (R() * 5 | 0) - 2, j = Math.round((o.y / T - MX - 3) / PITCH) + (R() * 5 | 0) - 2, d = R() * 4 | 0, [dx, dy] = DIRS[d]; if (!segOpen(i, j, (d + 2) % 4)) continue;
    const p = laneP(i, j, d, -(70 + R() * 480)), D = hyp(p.x - P.x, p.y - P.y), lead = cop === true && !unseen && P.car ? 2.8 : 0, far = cop === true ? hyp(p.x - lk.x - (lead && P.car.vx * lead), p.y - lk.y - (lead && P.car.vy * lead)) : D; if (D < viewR() + 60 || (MATE && seenBy(p.x, p.y, 60)) || far > (cop === true ? unseen ? 780 : 950 : 1150) || (cop === true && unseen && far < 380) || (cop === true && dx * (lk.x - p.x) + dy * (lk.y - p.y) < 0) || // backup comes from the way you're heading
      cars.some(c => hyp(c.x - p.x, c.y - p.y) < 80)) continue;
    const c = mkCar(cop ? 'police' : randType(p.x, p.y), p.x, p.y, d * Math.PI / 2, pat ? { cop: 1, patrol: 1, ai: 'traffic', col: '#22262b', i, j, d, wp: laneP(i, j, d, -52), stage: 0, sp: 88 } : cop ? { cop: 1, ai: 'cop', crew: 2, col: '#22262b', role: copN++ % 2, vx: dx * 230, vy: dy * 230 } : { ai: 'traffic', i, j, d, wp: laneP(i, j, d, -52), stage: 0, sp: 95 + R() * 45 }); return c;
  }
}
let copN = 0;
const COPCARS = [0, 1, 2, 3, 4, 5], COPFOOT = [0, 2, 3, 5, 7, 9]; // most police cars and officers on foot at each heat level
const onFoot = () => people.reduce((n, p) => n + (p.kind === 'cop' && !p.dead && ours(p)), 0), chasing = () => cars.reduce((n, c) => n + (c.cop && !c.patrol && !c.boom && ours(c) ? 1 : 0), 0);
const viewR = () => view.w / 2 / cam.z * 1.15;
function trafficAI(c, dt) {
  const D = hyp(c.wp.x - c.x, c.wp.y - c.y);
  if (D < 16) {
    if (c.stage === 0) { const o = [0, 1, 3].map(k => (c.d + k) % 4).filter(d => segOpen(c.i, c.j, d)); c.nd = pick(o.length ? o : [(c.d + 2) % 4]); c.wp = laneP(c.i, c.j, c.nd, 52); c.stage = 1; }
    else { c.d = c.nd; c.i += DIRS[c.d][0]; c.j += DIRS[c.d][1]; c.wp = laneP(c.i, c.j, c.d, -52); c.stage = 0; }
  }
  const want = Math.atan2(c.wp.y - c.y, c.wp.x - c.x), da = angd(c.a, want); let sp = c.stage === 1 ? 62 : D < 80 ? 78 : c.sp; if (c.panic > 0) { c.panic -= dt; sp = 210; }
  const ca = Math.cos(c.a), sa = Math.sin(c.a), block = o => { const dx = o.x - c.x, dy = o.y - c.y, f = dx * ca + dy * sa, l = Math.abs(-dx * sa + dy * ca); return f > 8 && f < 62 + (c.f || 0) * .25 && l < 15; };
  let stop = false; for (const o of cars) if (o !== c && block(o) && !(o.wait > 2 && c.id > o.id)) { stop = true; break; } if (!stop && duo().some(q => !q.car && !q.dead && block(q))) stop = true; if (!stop) for (const p of people) if (!p.dead && block(p)) { stop = true; break; }
  c.wait = stop ? (c.wait || 0) + dt : 0; if (stop && c.wait < 7) sp = 0; if (stop && c.wait > 2 && c.wait < 2.02 && c === cars.find(q => q.ai === 'traffic')) snd.play('horn', c.x, c.y);
  c.f = lerp(c.f || 0, sp, Math.min(1, dt * (sp < (c.f || 0) ? 5 : 1.4))); c.a += clamp(da, -3.2 * dt, 3.2 * dt) * clamp((c.f || 0) / 40, 0, 1); c.steer = clamp(da * 2, -1, 1);
  c.vx = Math.cos(c.a) * c.f; c.vy = Math.sin(c.a) * c.f; c.x += c.vx * dt; c.y += c.vy * dt; c.slip = 0; if (c.panic > 0) hitScenery(c);
}
function patrolTick(c, dt) { // lights on, cruising, looking for trouble
  const D = hyp(c.x - P.x, c.y - P.y), join = () => { c.cs = cur; c.patrol = 0; c.ai = 'cop'; c.crew = 2; c.role = copN++ % 2; }; if ((c.eye = (c.eye || 0) - dt) > 0) return; c.eye = .25;
  const eyes = D < 340 && !P.dead && los(c.x, c.y, P.x, P.y, isOpaque);
  if (level() > 0) { if (eyes && spots(c, D, 340)) { join(); see(); } else if (hyp(c.x - lost.x, c.y - lost.y) < 600 && (unseen ? respond <= 3 : lastSeen < 5) && chasing() < COPCARS[level()]) join(); return; }
  if (eyes && isHot(P.car)) { c.spot0 = (c.spot0 || 0) + .25; if (c.spot0 > .45) { heat = 12; heatGoal = 22; respond = RESPOND; unseen = false; join(); see(); hooks.toast('They spotted the stolen car.'); hooks.changed(); rope(); snd.play('up'); } return; }
  if (eyes && D < 230 && !P.car && P.gun !== 'fists' && time > calmT && !bAt(P.x, P.y)) { c.spot0 = (c.spot0 || 0) + .25; if (c.spot0 > .8) { crime(18); hooks.toast('A patrol saw your gun.'); } return; }
  c.spot0 = 0;
}
let blockT = 6;
function roadblock(dt) { // at high heat they shut the road ahead of you
  if (level() < 3 || !P.car || cars.some(c => c.block && ours(c)) || chasing() >= COPCARS[level()] || (blockT -= dt) > 0 || lastSeen > 4) return; const v = P.car, sp = hyp(v.vx, v.vy); if (sp < 120) return; blockT = 1;
  const hz = Math.abs(v.vx) > Math.abs(v.vy), s = Math.sign(hz ? v.vx : v.vy), ahead = viewR() + 130, along = (hz ? P.x : P.y) + s * ahead, u = ((along / T - MX) % PITCH + PITCH) % PITCH, n = Math.round(((hz ? P.y : P.x) / T - MX - 3) / PITCH), across = (MX + n * PITCH + 3) * T;
  if (Math.abs((hz ? P.y : P.x) - across) > 60 || u < 10 || u > 36 || along < MX * T || along > (hz ? MW : MH) * T - MX * T || !isOpenAt(hz ? along : across, hz ? across : along)) return;
  for (const o of [-1, 1]) { const x = hz ? along : across + o * 25, y = hz ? across + o * 25 : along; for (const q of cars) if (q !== P.car && hyp(q.x - x, q.y - y) < 50) q.gone = 1; const c = mkCar('police', x, y, (hz ? Math.PI / 2 : 0) + o * .12, { cop: 1, block: 1, ai: 'cop', crew: 0, col: '#22262b', role: 0 }); if (onFoot() < COPFOOT[level()]) mkCop(x + (hz ? s * 26 : 0), y + (hz ? 0 : s * 26), c); }
  blockT = 40; hooks.both('Roadblock ahead.');
}
function copCarAI(c, dt) {
  if (c.block) { c.thr = 0; c.st = 0; c.brake = 1; const D = hyp(P.x - c.x, P.y - c.y); if (spots(c, D, 330) && los(c.x, c.y, P.x, P.y)) see(); if (level() === 0 ? D > viewR() + 100 : D > viewR() + 260) c.gone = 1; return; }
  const D = hyp(P.x - c.x, P.y - c.y), v = hyp(c.vx, c.vy), clear = spots(c, D, 300) && los(c.x, c.y, P.x, P.y, s => blocksWalk(s));
  if (c.crew && (clear || (!unseen && lastSeen < 2.5 && D < 320 && P.car && los(c.x, c.y, P.x, P.y)))) see(); // an empty cop car can't see you
  if (level() === 0) { if (c.crew && !people.some(p => p.car0 === c && !p.dead && !p.gone) && backOnPatrol(c)) return; c.thr = 0; c.brake = v > 20; if (v < 10 && D > viewR() + 100) c.gone = 1; return; }
  const slow = !P.car || hyp(P.car.vx, P.car.vy) < 45, near = hyp(lk.x - c.x, lk.y - c.y);
  const cell = carF[(c.y / T / 2 | 0) * CW + (c.x / T / 2 | 0)], there = unseen && (hyp(lost.x - c.x, lost.y - c.y) < 150 || (cell >= 0 && cell < 4 && hyp(lost.x - c.x, lost.y - c.y) < 420));
  if (c.crew && (unseen ? there : slow && near < 175 && lastSeen < 6)) { c.out = 1; c.thr = v > 25 ? -1 : 0; c.brake = 1; c.st = 0; if (v < 45) { let n = Math.min(c.crew, COPFOOT[level()] - onFoot()); for (; n > 0; n--) { const s = c.crew-- > 1 ? 1 : -1; mkCop(c.x - Math.sin(c.a) * s * 20, c.y + Math.cos(c.a) * s * 20, c); } } return; }
  if (!c.crew) { c.thr = 0; c.brake = 1; c.st = 0; if (D > viewR() + 120 && !people.some(p => p.car0 === c && !p.dead)) c.gone = 1; // nobody left to drive it
    const mine = people.filter(p => p.car0 === c && !p.dead); if (!slow && !unseen && mine.length && D > 260) { mine.forEach(p => p.gone = 1); c.crew = mine.length; } return; }
  if (c.miss > 0) { // took the corner too fast: skids past it before turning back
    c.miss -= dt; const q = angd(c.a, Math.round(c.a / (Math.PI / 2)) * Math.PI / 2); c.st = clamp(q * 2.4, -1, 1); c.brake = c.miss > c.missN - .5; c.thr = v < 120 ? .6 : 0; return;
  }
  const cut = P.car && !unseen && D < 330 && hyp(P.car.vx, P.car.vy) > 70 && Math.abs(angd(c.a, Math.atan2(P.car.vy, P.car.vx))) > .5; // you're turning off
  if (cut && !c.cutY && time > (c.missT || 0)) { c.missT = time + 2.5; if (R() < MISSED[level()] + (P.car.max < 200 ? .15 : .04)) { c.miss = c.missN = MISS + (P.car.max < 250 ? .9 : 0); if (D < 500) snd.play('skid', c.x, c.y); } } c.cutY = cut;
  const g = clear && P.car ? tail(c, D) : clear ? P : carStep(c, c.role && near > 260 ? carG : carF), da = angd(c.a, Math.atan2(g.y - c.y, g.x - c.x));
  c.brake = 0; const rush = unseen && c.crew && respond > 0; c.max = rush ? 430 : (CARS.police.max + level() * 14) * (clear || unseen ? 1 : lastSeen > 1.4 ? .68 : .92); c.acc = rush ? 480 : CARS.police.acc; // racing to the scene, timed to arrive when the clock runs out
  if (c.rev > 0) { c.rev -= dt; c.thr = -1; c.st = -Math.sign(da); } else { c.st = clamp(da * 2.4, -1, 1); c.thr = Math.abs(da) > 1 ? .45 : 1; if (rush && cell >= 0) { const want = clamp((cell * 32 - 150) / Math.max(.35, respond), 90, 410); c.thr = v < want ? c.thr : 0; c.brake = v > want * 1.35; }
    else if (g.want !== undefined) { if (v > g.want + 12) { c.thr = v > g.want + 40 ? -1 : 0; } else if (v > g.want - 8) c.thr = .3; } else if (P.car && !unseen && D < GAP[level()] * .8 && v > hyp(P.car.vx, P.car.vy)) c.thr = -.6; // same rule around corners
    c.stuck = v < 18 && !(g.want < 30) ? (c.stuck || 0) + dt : 0; if (c.stuck > .9) { c.rev = .8; c.stuck = 0; } }
  if (deadly() && clear && D < 230) { c.cool = (c.cool || 1) - dt; if (c.cool < 0) { c.cool = .55 + R() * .5; const a = Math.atan2(P.y - c.y, P.x - c.x) + (R() - .5) * .22; shoot({ x: c.x, y: c.y, car: c }, a, 0, 7, 1); snd.play('pistol', c.x, c.y); } }
}
const MISS = 1.7, MISSED = [0, .32, .3, .28, .24, .2]; // seconds a cop car loses by missing your turn, and how often that happens at each heat level
const GAP = [0, 94, 88, 84, 80, 78]; // how far back police cars hang at each heat level, middle of car to middle of car (a car is 45 long)
let rammer = null, ramT = 6; // at heat 3 and up, one car at a time may try a bump, then it backs off
function ramTick(dt) {
  if (rammer && ((rammer.ramFor -= dt) < 0 || !cars.includes(rammer) || rammer.boom)) { rammer = null; ramT = 9 - level() + R() * 4; }
  if (rammer || level() < 3 || !P.car || unseen || (ramT -= dt) > 0) return; const l = cars.filter(c => c.ai === 'cop' && ours(c) && c.crew && !c.block && hyp(c.x - P.x, c.y - P.y) < 260);
  if (l.length) { rammer = pick(l); rammer.ramFor = 1.5; } else ramT = 1;
}
function tail(c, D) { // where to point the car, and how fast to go, to follow without sitting on your bumper
  const v = P.car, sp = hyp(v.vx, v.vy), ca = Math.cos(v.a), sa = Math.sin(v.a), rx = c.x - v.x, ry = c.y - v.y, ahead = rx * ca + ry * sa;
  if (c === rammer) { const side = Math.sign(-rx * sa + ry * ca) || 1; return { x: v.x - ca * 12 - sa * side * 5 + v.vx * .2, y: v.y - sa * 12 + ca * side * 5 + v.vy * .2, want: sp + 95 }; }
  const pack = cars.filter(q => q.ai === 'cop' && ours(q) && q.crew && !q.block && q !== rammer).sort((a, b) => a.id - b.id), n = Math.max(0, pack.indexOf(c)), gap = GAP[level()] + Math.sin(time * .8 + c.id * 40) * 8 + sp * .04 + (n % 2) * 14 + (n >> 1) * 66, lane = (n % 2 ? 1 : -1) * (pack.length > 1 ? 23 : 0), slowing = Math.max(0, (v.spWas || 0) - sp); // the gap drifts a little so it feels like a person driving
  if (ahead > 20) return { x: v.x + ca * 60 - sa * 70 * (Math.sign(-rx * sa + ry * ca) || 1), y: v.y + sa * 60 + ca * 70 * (Math.sign(-rx * sa + ry * ca) || 1), want: 90 }; // in front of you: swing wide and fall in behind
  const t = clamp(D / 420, .1, .7); let want = sp + (D - gap) * (D < gap ? 2.4 : 1.5) - slowing * 1.2; for (const q of cars) if (q !== c && q.cop) { const f = (q.x - c.x) * Math.cos(c.a) + (q.y - c.y) * Math.sin(c.a), l = Math.abs(-(q.x - c.x) * Math.sin(c.a) + (q.y - c.y) * Math.cos(c.a)); if (f > 0 && f < 75 && l < 20) want = Math.min(want, hyp(q.vx, q.vy) - 20); } // don't rear-end each other
  return { x: v.x + v.vx * t - sa * lane, y: v.y + v.vy * t + ca * lane, want: Math.max(0, want) };
}
function carsTick(dt) {
  for (const c of cars) {
    if (!mineCar(c)) { NET.glide(c, dt); continue; } if (c.patrol) as(duo().find(q => split() && !q.dead && heatOf(root(q.cs)) > 0 && hyp(q.x - c.x, q.y - c.y) < 700) || closest(c.x, c.y), () => patrolTick(c, dt));
    if (c.knock > 0) c.knock -= dt;
    if (c.boom) { c.t -= dt; c.vx *= .94; c.vy *= .94; c.x += c.vx * dt; c.y += c.vy * dt; wallCar(c); if (R() < .15) part(c.x, c.y, 1, { v: 12, c: '#1f1d1c', r: 5, life: 1.4, grow: 9, k: 2 }); continue; }
    if (c.fire) { c.fire -= dt; part(c.x + Math.cos(c.a) * 14, c.y + Math.sin(c.a) * 14, 1, { v: 24, c: '#ff8b2e', r: 4, life: .4, grow: 4, k: 3 }); if (c.fire <= 0) { boom(c); continue; } } else if (c.hp < c.max0 * .4 && R() < .2) part(c.x + Math.cos(c.a) * 15, c.y + Math.sin(c.a) * 15, 1, { v: 12, c: '#77797a', r: 3, life: .8, grow: 8, k: 2 });
    if (c === P.car && !P.pass) drive(c, dt); else if (c.ai === 'traffic' && !(c.knock > 0)) trafficAI(c, dt); else { if (c.ai === 'cop') { if (split()) { const l = suspects(c); asCase(l.length === 1 ? l[0] : closest(c.x, c.y), c.cs, () => copCarAI(c, dt)); } else copCarAI(c, dt); } else { c.thr = 0; c.st = 0; } if (c.ai || Math.abs(c.vx) + Math.abs(c.vy) > 2) drive(c, dt); }
    const v = hyp(c.vx, c.vy);
    if (v > 60) { const run = (o, f) => { const dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy > 1100) return; const ca = Math.cos(c.a), sa = Math.sin(c.a); if (Math.abs(dx * ca + dy * sa) < c.L / 2 + 5 && Math.abs(-dx * sa + dy * ca) < c.W / 2 + 4) f(v * .55); }; for (const p of people) if (!p.dead && !(p.kind === 'cop' && c.cop)) run(p, d => { if (p.runT > time) return; p.runT = time + .5; hurt(p, d, Math.atan2(c.vy, c.vx), c === P.car); snd.play('thud', c.x, c.y); }); if (!P.car && !P.dead && P.runT !== c) run(P, d => { if (time > (P.runAt || 0)) { P.runAt = time + 1; hurtP(d * .5, 'You got run over.'); } }); }
  }
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) carsHit(cars[i], cars[j]);
  cars = cars.filter(c => { const D = nearD(c.x, c.y); if (c === P.car || (MATE && (MATE.car === c || !mineCar(c)))) return true; const out = c.gone || (c.boom && c.t < 0) || (!c.mine && !(c.trunk && c.trunk.length) && D > (c.cop && !c.patrol ? 1900 : 1250)) || (c.ai === 'traffic' && c.wait > 9 && D > viewR()); if (out && c.spot) c.spot.used = 0; return !out; });
  if (!NET.guest) for (const s of parkSpots) { if (s.used || !isOpenAt(s.x, s.y)) continue; const D = nearD(s.x, s.y); if (D < 1100 && D > (MATE ? Math.max(viewOf(ME), viewOf(MATE)) : viewR()) * .9 || (D < 1100 && time < .5)) { s.used = 1; mkCar(s.type || randType(s.x, s.y), s.x, s.y, s.a, s.type ? { spot: s, col: '#22262b' } : { spot: s }); } }
}

/* ---------- people ---------- */
const SKIN = ['#8d5a3c', '#c99773', '#e0b48f', '#6b4329', '#a87050'], HAIR = ['#1d1714', '#3b2a1c', '#6d5236', '#8c8478', '#15151a'], SHIRT = ['#5a4b3d', '#3f4e57', '#6b5a52', '#4a5140', '#6a3f39', '#77716a', '#373a4a'];
function mkP(kind, x, y, o) { const p = Object.assign({ nid: NET.id(), cs: cur, kind, x, y, a: R() * TAU, hp: 40, walk: 0, t: 0, st: 'idle', skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), cool: 1, vis: 0 }, o); people.push(p); return p; }
const mkPed = (x, y) => mkP('ped', x, y, { d: R() * 4 | 0, shirt: shirtAt(x, y), hood: R() < .34 * (1 - sunAt(x, y)), umb: R() < .34 * (1 - 1.6 * sunAt(x, y)) && pick(['#2b2d31', '#5a2826', '#2f4a55']) });
// regular cops only ever carry pistols. SWAT shows up at heat 5, about one in three, and they bring rifles
const mkCop = (x, y, c) => { const swat = level() >= 5 && copN % 3 === 0; return mkP('cop', x, y, { hp: swat ? 110 : 60, shirt: swat ? '#1d2126' : '#26364c', cap: '#161c26', car0: c, swat, gun: swat ? 'rifle' : 'pistol', cool: .7 }); };
function activate(b) {
  b.live = true; if (b.den) { denFill(b); return; }
  for (const s of b.spawns) { if (s.dead) continue; const o = { b: b.id, sp: s, hx: s.x, hy: s.y, a: Math.PI / 2 }; if (s.k === 'N') { if (!b.closed) mkP('clerk', s.x, s.y, o); } else if (s.k === 'h') mkP('res', s.x, s.y, o); else if (s.k === 'q') mkP('ped', s.x, s.y, Object.assign(o, { st: 'dance', shirt: pick(['#7a3b5c', '#2f6a70', '#8a6a2c', '#4a3f7a', '#8f8a80']) })); else mkP('guard', s.x, s.y, Object.assign(o, guardKit(b, s))); }
}
function resetB(b) { NET.ev('rb', b.id); b.mobT = b.mobN = 0; b.hot = b.alarm = b.trespass = b.quiet = b.hit = 0; for (const s of b.spawns) s.dead = false; for (const o of objects) if (o.b === b.id) resetO(o); for (const d of doors) if (d.b === b.id) { d.lock = d.lock0; d.sm = 0; if (d.down) { d.down = 0; d.open = false; d.s = 0; for (const k of d.tiles) solid[k] = S.DOOR; } } for (const [k, g] of glassAt) if (g.b === b.id) solid[k] = S.GLASS; }
function resetO(o) { o.got = false; o.cracked = o.sm = o.gr = o.open = o.touched = o.val = 0; if (o.tile) solid[o.tile] = S.PROP; }
function buildingsTick(dt) {
  for (const b of buildings) {
    if (!b || b.tower) continue; const D = nearD((b.x + b.w / 2) * T, (b.y + b.h / 2) * T);
    if (!b.live && D < 760) activate(b); else if (b.live && D > 1050) { b.live = false; people = people.filter(p => p.b !== b.id); }
    if ((b.hot || b.hit) && !(b.den && gangOut(b.den - 1))) { b.quiet = D > 700 ? (b.quiet || 0) + dt : 0; if (b.quiet > 150) resetB(b); }
    if (b.alarm > 0) { b.alarm -= dt; }
  }
}
function move(p, tx, ty, sp, dt) { const a = Math.atan2(ty - p.y, tx - p.x), da = angd(p.a, a); p.a += clamp(da, -8 * dt, 8 * dt); p.x += Math.cos(a) * sp * dt; p.y += Math.sin(a) * sp * dt; p.walk += sp * dt; }
const threat = p => !P.car && !P.dead && P.gun !== 'fists' && hyp(p.x - P.x, p.y - P.y) < 190 && Math.abs(angd(P.a, Math.atan2(p.y - P.y, p.x - P.x))) < .3 && p.sees;
const calm = b => !(b && (b.hot || b.trespass || !b.open));
const chased = p => { // which player this person cares about: whoever they can see, then whoever is closer
  if (!MATE || p.kind === 'pal') return ME; if (p.kind !== 'cop' && p.kind !== 'guard' && p.kind !== 'gang') return closest(p.x, p.y); if (p.kind === 'cop' && split()) { const l = suspects(p); if (l.length < 2) return l[0] || closest(p.x, p.y); } if (p.tgT > time && !p.tg.dead) return p.tg; p.tgT = time + .4;
  const w = q => q.dead ? 1e9 : hyp(q.x - p.x, q.y - p.y) + (los(p.x, p.y, q.x, q.y) ? 0 : 300) - (p.tg === q ? 60 : 0); return p.tg = w(MATE) < w(ME) ? MATE : ME;
};
function peopleTick(dt) {
  for (const p of people) { const q = chased(p); if (p.kind === 'cop' && split()) asCase(q, p.cs, () => personTick(p, dt)); else as(q, () => personTick(p, dt)); }
  for (const p of people) if (p.sw > 0) p.sw -= dt * 4;
  for (const p of people) for (const q of people) if (p !== q && !p.dead && !q.dead) { const dx = q.x - p.x, dy = q.y - p.y, d = dx * dx + dy * dy; if (d < 144 && d > .01) { const e = Math.sqrt(d), m = (12 - e) * .25; p.x -= dx / e * m; p.y -= dy / e * m; } }
  people = people.filter(p => !p.gone);
  for (const w of duo()) if (people.reduce((n, p) => n + (p.kind === 'ped' && !p.b && (!MATE || hyp(p.x - w.x, p.y - w.y) < 1000)), 0) < 15 && R() < dt * 5) { const a = R() * TAU, r = viewOf(w) + 40 + R() * 300, x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r, tx = x / T | 0, ty = y / T | 0; if (inMap(tx, ty) && ground[idx(tx, ty)] === G.WALK && !solid[idx(tx, ty)] && !bmap[idx(tx, ty)] && allow[idx(tx, ty)] && !(MATE && seenBy(x, y, 20))) mkPed(x, y); }
}
function personTick(p, dt) {
  const D = hyp(p.x - P.x, p.y - P.y); p.flash -= dt; if (p.dead) { p.t -= dt; p.fall = Math.min(1, p.fall + dt * 5); if (p.t < 0 || D > 900) p.gone = 1; return; }
  p.lt = (p.lt || R() * .15) - dt; if (p.lt < 0) { p.lt = .12; p.sees = D < 520 && los(p.x, p.y, P.x, P.y); if (MATE) { const eye = q => P === q ? p.sees : hyp(p.x - q.x, p.y - q.y) < 520 && los(p.x, p.y, q.x, q.y); p.meSees = eye(ME); p.maSees = eye(MATE); } }
  const ox = p.x, oy = p.y, b = buildings[p.b];
  if (p.call > 0 && p.st !== 'up') { p.call -= dt; if (p.call <= 0) as(culprit(p), () => { if (b) alarm(b); else { crime(14, p.at || p); hooks.both('Someone called the police.'); } }); }
  if (p.kind === 'ped') pedAI(p, dt, D); else if (p.kind === 'clerk' || p.kind === 'res') clerkAI(p, dt, D, b); else if (p.kind === 'guard') guardAI(p, dt, D, b); else if (p.kind === 'pal') palAI(p, dt, D); else if (p.kind === 'gang') gangAI(p, dt, D); else if (p.kind === 'ally') allyAI(p, dt); else copAI(p, dt, D);
  pushOut(p, 6.4, (s) => blocksWalk(s) && s !== S.DOOR); carPush(p, 5); if (hyp(p.x - ox, p.y - oy) > .1) p.moved = time;
  if (p.kind === 'ped' && D > 1000) p.gone = 1; if (p.kind === 'cop' && (D > 1250 || (level() === 0 && D > viewOf(P) + 80))) p.gone = 1;
}
function pedAI(p, dt, D) {
  if (threat(p) && p.st !== 'run2') { p.st = 'up'; p.up = 1.2; if (!p.robbed && D < 110) { p.robT = (p.robT || 0) + dt; if (p.robT > .9) { p.robbed = 1; p.at = { x: P.x, y: P.y }; drop('cash', p.x + Math.cos(p.a) * 10, p.y + Math.sin(p.a) * 10, 15 + R() * 60 | 0); p.st = 'run2'; p.t = 9; p.call = 3.5; p.who = P; return; } } }
  if (p.st === 'up') { p.a += angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)) * dt * 6; if ((p.up -= dt) < 0) { p.st = 'run'; p.t = 6; if (!p.told) { p.told = 1; p.call = 3; p.who = P; } } return; }
  if (p.st === 'dance') { p.a += Math.sin(time * 6 + p.hx) * dt * 3; p.walk += dt * 90; p.moved = time; if (buildings[p.b].hot) as(culprit(buildings[p.b]), () => scare(p)); return; } if (p.st === 'cower') return;
  if (p.st === 'run' || p.st === 'run2') { p.t -= dt; const a = Math.atan2(p.y - P.y, p.x - P.x) + Math.sin(p.x * .05 + p.t) * .5; move(p, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, 92, dt); if (p.t < 0) p.st = p.b ? 'cower' : 'idle'; return; }
  const ok = d => { const x = p.x + DIRS[d][0] * 22, y = p.y + DIRS[d][1] * 22, i = idx(x / T | 0, y / T | 0); return (ground[i] === G.WALK) && !solid[i] && !bmap[i]; };
  p.t -= dt; if (!ok(p.d) || p.t < 0) { p.t = 3 + R() * 8; const o = [0, 1, 2, 3].filter(ok), f = o.filter(d => d !== (p.d + 2) % 4); if (o.length) p.d = pick(f.length ? f : o); else { if (R() < .02) p.gone = D > viewR(); p.d = (p.d + 1) % 4; return; } }
  move(p, p.x + DIRS[p.d][0] * 20, p.y + DIRS[p.d][1] * 20, 36, dt);
}
function clerkAI(p, dt, D, b) {
  if (!b.shop && threat(p)) { if (p.st !== 'up') { p.st = 'up'; b.hot = 1; b.who = p.who = P; if (p.kind === 'clerk') snd.play('gasp'); } p.up = 5; p.call = p.call || 4; }
  if (p.st === 'up') { p.a += angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)) * Math.min(1, dt * 6); if ((p.up -= dt) < 0) { p.st = 'run'; p.call = 1.6; } return; }
  if (p.kind === 'res' && p.sees && bAt(P.x, P.y) === p.b && p.st === 'idle') { p.st = 'run'; p.call = 4; b.hot = 1; b.who = p.who = P; hooks.toast('They saw you. They’re calling the cops.'); }
  if (b.hot && p.st === 'idle') as(culprit(b), () => scare(p));
  if (p.st === 'run') { const a = Math.atan2(p.y - P.y, p.x - P.x); if (D < 160) move(p, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, 70, dt); else p.a += Math.sin(time * 9) * dt * 4; return; }
  if (p.sees && D < 170) p.a += angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)) * Math.min(1, dt * 4); else p.a = Math.PI / 2 + Math.sin(time * .6 + p.hx) * .7;
}
function fireAt(p, D, dt) {
  const a = Math.atan2(P.y - p.y, P.x - p.x); p.a += clamp(angd(p.a, a), -4.2 * dt, 4.2 * dt); p.cool -= dt;
  if (p.cool < 0 && Math.abs(angd(p.a, a)) < .25) { const g = p.gun; if (!(p.burst > 0)) p.burst = g === 'pistol' ? 1 : 4; p.burst--; p.cool = p.burst > 0 ? .1 : g === 'pistol' ? .55 + R() * .5 : 1 + R() * .6; const sp = .07 + (P.car ? .06 : hyp(P.vx || 0, P.vy || 0) * .0007); shoot(p, a + (R() - .5) * 2 * sp, 0, g === 'pistol' ? 8 : g === 'smg' ? 7 : 9, 1); p.muz = .05; snd.play(g === 'pistol' ? 'pistol' : 'smg', p.x, p.y); }
}
function guardAI(p, dt, D, b) {
  p.muz -= dt; if (p.down > 0) { p.down -= dt; return; } const inside = bAt(P.x, P.y) === p.b && !P.car && !P.dead;
  if (!p.mad) {
    const front = Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1.05, bad = !calm(b) || P.gun !== 'fists';
    if (p.sees && front && inside && bad && D < 260) p.sus = (p.sus || 0) + dt * (D < 70 ? 3 : 1.25); else p.sus = Math.max(0, (p.sus || 0) - dt * .4);
    if (p.sus >= 1) { p.mad = 1; p.cool = .5; b.hot = 1; p.call = 3; b.who = p.who = P; snd.play('gasp'); }
    roam(p, dt, 40); return;
  }
  if (b.mob && !p.told && !(b.alarm > 0)) { p.told = 1; p.call = 3.5; p.who = P; } // he gets on the phone
  if (p.sees && D < 320 && !P.dead) { guardSee(); foeFight(p, D, dt); return; }
  if (D < 520) { const s = footStep(p); if (s) move(p, s.x, s.y, 70, dt); }
}
function copAI(p, dt, D) {
  p.muz -= dt; if (p.down > 0) { p.down -= dt; return; } if (level() === 0) { if (backToCar(p, dt)) return; move(p, p.x + Math.cos(p.a) * 9, p.y + Math.sin(p.a) * 9, 30, dt); return; }
  if (p.side === undefined) { p.side = copN++ % 2 ? 1 : -1; p.hold = copN % 3 === 0; }
  if (p.sees && !P.dead && spots(p, D, P.car ? 420 : 300)) {
    see(); if (D < 265 && !deadly()) { arrestAI(p, dt, D); return; } p.zap = 0; if (D < 265) {
      fireAt(p, D, dt); const to = Math.atan2(P.y - p.y, P.x - p.x), aimed = P.gun !== 'fists' && !P.car && Math.abs(angd(P.a, to + Math.PI)) < .22;
      const go = (a, v) => { const x = p.x + Math.cos(a) * 12, y = p.y + Math.sin(a) * 12; if (blocksWalk(tileAt(x, y))) { p.side = -p.side; return; } p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; p.walk += v * dt; };
      if (p.hp < 25 && D < 170) go(to + Math.PI, 70); // hurt: back off, keep shooting
      else if (aimed) go(to + p.side * 1.45, 74); // you're aiming at them: get out of the way
      else if (D > 130) go(to + p.side * .65, 58); // spread out and close in from the sides
      else go(to + p.side * Math.PI / 2, 26); return;
    }
  }
  const f = foot[((p.y / T | 0) - fy) * FW + (p.x / T | 0) - fx]; // some of them watch the door instead of walking in one by one
  if (p.hold && bAt(P.x, P.y) && !bAt(p.x, p.y) && f > 0 && f < 13 && lastSeen < 16) { p.a += clamp(angd(p.a, Math.atan2(lk.y - p.y, lk.x - p.x)), -4 * dt, 4 * dt); return; }
  const s = footStep(p); if (s) chaseStep(p, s, unseen ? 88 : winded(p, dt), dt);
}

/* ---------- the player ---------- */
function setGun(id) { if ((id !== 'fists' && !st.carry.includes(id)) || P.gun === id) return; if (handsFull() && isLong(gunOf(id)) && id !== 'fists') { hooks.toast('You need both hands for that. Stow a bag, or drop it with G.'); return; } if (P.car && id !== 'fists' && !gunOf(id).car) { hooks.toast('Too big to use from a car.'); return; } P.gun = id; P.reload = 0; P.cool = .15; snd.play('click'); }
function reload() { const g = G0(); if (g.melee || P.reload > 0 || (st.mags[g.id] || 0) >= g.mag || !st.ammo[g.id]) return; P.reload = g.reload; snd.play('reload'); }
function aimTick(dt) { // the fast crosshair is the mouse; the slow one is where the gun points
  const z = cam.z, wx = cam.x + (mouse.x - view.w / 2) / z, wy = cam.y + (mouse.y - view.h / 2) / z; P.ma = Math.atan2(wy - P.y, wx - P.x); P.md = Math.max(18, hyp(wx - P.x, wy - P.y));
  const max = G0().turn * (P.sprint ? .75 : 1), want = clamp(angd(P.a, P.ma) * 7, -max, max); P.w = lerp(P.w, want, 1 - Math.exp(-dt * 9)); P.a += P.w * dt; P.ad = lerp(P.ad, P.md, 1 - Math.exp(-dt * 7));
}
function playerTick(dt) {
  P.cool -= dt; P.flash -= dt; P.swing = Math.max(0, P.swing - dt * 4); P.hurt = Math.max(0, P.hurt - dt * 2); P.safe = (P.safe || 0) - dt; P.rest = (P.rest || 0) + dt; if (P.rest > 6 && P.hp < 75) P.hp = Math.min(75, P.hp + dt * 5);
  if (P.stun > 0) { P.vx = P.vy = 0; if (P.car && !P.pass) { P.car.thr = 0; P.car.st = 0; } aimTick(dt * .25); return; }
  const ix = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), iy = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
  if (P.car) { const c = P.car; if (!P.pass) { c.thr = -iy; c.st = ix; c.brake = !!keys[' ']; } P.x = c.x; P.y = c.y; P.vx = c.vx; P.vy = c.vy; }
  else {
    const n = hyp(ix, iy) || 1; P.sprint = keys.shift && (ix || iy) && P.stam > .02 && !P.spent; P.stam = clamp(P.stam + (P.sprint ? -.2 : .3) * dt, 0, 1); if (P.stam <= .03) P.spent = 1; if (P.stam > .35) P.spent = 0;
    const sp = (P.sprint ? 112 : 60) * (1 - [0, .04, .13][st.bags.length]) * (mini ? 0 : 1) * (P.held && P.cuff > .06 ? .22 : 1); P.vx = lerp(P.vx || 0, ix / n * sp, Math.min(1, dt * 12)); P.vy = lerp(P.vy || 0, iy / n * sp, Math.min(1, dt * 12));
    P.x += P.vx * dt; P.y += P.vy * dt; P.walk += hyp(P.vx, P.vy) * dt; for (const p of props) if (!p.down && Math.abs(p.x - P.x) < 12 && Math.abs(p.y - P.y) < 12) { const dx = P.x - p.x, dy = P.y - p.y, d = hyp(dx, dy) || 1; if (d < 11) { P.x = p.x + dx / d * 11; P.y = p.y + dy / d * 11; } } pushOut(P, 6.8, blocksWalk); carPush(P, 6);
  }
  aimTick(dt);
  const g = G0(); burstTick(dt, g); if (P.reload > 0 && (P.reload -= dt) <= 0) { const need = Math.min(g.mag - (st.mags[g.id] || 0), st.ammo[g.id]); st.mags[g.id] = (st.mags[g.id] || 0) + need; st.ammo[g.id] -= need; }
  const fire = mouse.down && (g.auto || mouse.hit); if (mini && mini.k === 'pick' && mouse.hit) mini.tap = 1; mouse.hit = false;
  if (fire && P.cool <= 0 && !mini) {
    if (g.melee) { if (!P.car) swing(g); }
    else if (P.reload > 0) { } else if (!(st.mags[g.id] > 0)) { P.cool = .25; snd.play('click'); reload(); if (!st.ammo[g.id]) hooks.toast('Out of ammo. Press 1 for melee.'); }
    else { P.cool = g.rate; if (g.burst) { P.bq = g.burst - 1; P.bt = .07; } fireGun(g); }
  }
  for (const k of pickups) { k.t -= dt; if (k.k !== 'bag' && !P.car && hyp(k.x - P.x, k.y - P.y) < 15) { k.t = -1; NET.ev('px', k.id); if (k.k === 'cash') { st.cash += k.v; hooks.toast('+$' + k.v); snd.play('cash'); } else if (k.k === 'med') { P.hp = Math.min(MAXHP, P.hp + k.v); hooks.toast('Patched up'); snd.play('click'); } else { const q = P.gun !== 'fists' ? P.gun : st.carry[0] || 'pistol'; st.ammo[q] = (st.ammo[q] || 0) + k.v; hooks.toast('+' + k.v + ' ' + gunOf(q).name + ' ammo'); snd.play('click'); } } } pickups = pickups.filter(k => k.t > 0);
}

/* ---------- things you can do with E, or smash with F ---------- */
function findAct() {
  if (P.dead || mini) return null; const at = (p, r) => hyp(P.x - p.x, P.y - p.y) < r;
  const B = buyerAt(); if (B) return sellAct(B); if (canTune()) return { k: 'shop', b: { shop: 'tune' }, x: P.x, y: P.y, label: 'Upgrade this car', hold: 0 }; const ha = heistAct(); if (ha) return ha; if (at(world.used, 60)) return { k: 'shop', b: { shop: 'used' }, x: P.x, y: P.y, label: 'Buy a car', hold: 0 }; if (at(world.apex, 60)) return { k: 'shop', b: { shop: 'apex' }, x: P.x, y: P.y, label: 'Buy a car', hold: 0 };
  if (at(world.black, 46)) return { k: 'shop', b: { shop: 'black' }, x: P.x, y: P.y, label: 'Black market', hold: 0 };
  if (P.car) return atChop() ? { k: 'chop', x: P.x, y: P.y, label: trunkOf(P.car).length ? 'Take your bags out of the trunk first' : 'Sell this car for $' + chopVal().toLocaleString('en-US'), hold: trunkOf(P.car).length ? 0 : 1 } : null;
  const gd = geraldAct(); if (gd) return gd; let best = null, bd = 30; const tryIt = (x, y, o, r) => { const d = hyp(x - P.x, y - P.y); if (d < (r || bd) && (d < bd || r)) { best = Object.assign({ x, y }, o); bd = d; } };
  for (const o of objects) {
    if (o.got || Math.abs(o.x - P.x) > 40 || Math.abs(o.y - P.y) > 40) continue; const b = buildings[o.b];
    if (b.home || b.safe) continue; if (!los(P.x, P.y, o.x, o.y, isOpaque)) continue;
    const L = LOOT[o.t]; tryIt(o.x, o.y, { k: 'loot', o, b, L, mash: 1 });
  }
  for (const d of doors) if (d.lock && !d.open && Math.abs(d.x - P.x) < d.w / 2 + 16 && Math.abs(d.y - P.y) < d.h / 2 + 16) { if (d.kind === 'V') best = { k: 'no', x: d.x, y: d.y, label: d.b === (SITES.jewel && SITES.jewel.b.id) ? 'The vault. You need a plan for this, talk to Gerald' : 'A vault. That’s a bigger job than you’re ready for', hold: 0 }; else best = { k: 'door', o: d, x: d.x, y: d.y, mash: 1, pick: st.gear.picks ? 1 : 0 }; bd = 5; }
  for (const b of near.buildings) if (b.spot && at(b.spot, 34)) {
    if (b.home) { if (b.home - 1 <= st.hm) best = { k: 'shop', b, x: b.spot.x, y: b.spot.y, label: 'Home menu', hold: 0 }; }
    else if (b.hot && !b.safe) best = { k: 'no', x: b.spot.x, y: b.spot.y, label: 'They won’t deal with you right now', hold: 0 };
    else best = b.shop === 'pawn' ? sellAct(world.buyers[0]) : { k: 'shop', b, x: b.spot.x, y: b.spot.y, label: b.shop === 'guns' ? 'Buy guns' : 'Buy tools', hold: 0 };
  }
  return safeAct() || best || trunkAct();
}
const atChop = () => world.chop && hyp(P.x - world.chop.x, P.y - world.chop.y) < 60 && P.car && !P.car.mine, chopVal = () => Math.round((P.car.val || 60) * (1 - P.car.dent * .6) / 10) * 10;
let holdT = 0, holdK = null;
function actTick(dt) {
  if (mini) return miniTick(dt); act = findAct(); const key = act && (act.o || act.k); if (key !== holdK) { holdK = key; holdT = 0; }
  if (!act) return; const down = keys.e && !keys.eUsed;
  if (act.mash) { Object.assign(act, smashInfo(act)); if (act.pick) { if (down) { holdT += dt; if (holdT >= PICKTIME) { holdT = 0; keys.eUsed = 1; pickDoor(act.o); } } else holdT = Math.max(0, holdT - dt * 2); act.p = holdT / PICKTIME; return; } if (down && act.k === 'loot' && act.L.pick && !act.o.open) { keys.eUsed = 1; smashTap(); return; } if (down) { keys.eUsed = 1; hooks.toast('Tap F for that.'); } return; }
  if (!act.hold) { if (down) { keys.eUsed = 1; if (act.k === 'trunk') hooks.trunk(act.c); else if (act.k === 'gerald') hooks.gerald(); else if (act.k === 'heist') heistDo(act); else if (act.k === 'shop') hooks.shop(act.b.shop); else hooks.toast(act.label); } return; }
  if (down) {
    holdT += dt; if (holdT >= act.hold) { holdT = 0; keys.eUsed = 0; finish(act); }
  } else holdT = Math.max(0, holdT - dt * 2); act.p = holdT / act.hold;
}
function b_seen(b) { if (split() && b.who && b.who !== P && b.hot && !b.who.dead && heatOf(root(b.who.cs)) > 0) joinCase(P, b.who.cs); b.hot = 1; b.who = P; for (const p of people) if (p.b === b.id && !p.dead && seen(p)) { if (p.kind === 'guard') p.mad = 1; else scare(p); } }
function finish(a) {
  if (a.k === 'heist') { heistDo(a); return; } if (a.k === 'stow') { stowBags(a.c); return; }
  if (a.k === 'bag') { if (st.bags.length < BAGS) { st.bags.push(a.o.bag); a.o.t = -1; NET.ev('px', a.o.id); if (handsFull() && isLong(G0())) P.gun = 'fists'; snd.play('click'); hooks.changed(); } return; }
  if (a.k === 'chop') { const v = chopVal(), c = P.car; exitCar(true); cars.splice(cars.indexOf(c), 1); st.cash += v; hooks.toast('+$' + v + ' for the car'); snd.play('cash'); hooks.changed(); return; }
}
function miniTick(dt) { // safe dial: hit F while the needle is in the red
  const m = mini; if (m.k === 'pick') { pickTick(dt, m); return; } if (hyp(m.o.x - P.x, m.o.y - P.y) > 40 || keys.escape) { mini = null; return; }
  m.p += m.d * dt * (.85 + m.hits * .3); if (m.p > 1) { m.p = 1; m.d = -1; } if (m.p < 0) { m.p = 0; m.d = 1; } m.f = Math.max(0, (m.f || 0) - dt * 3);
  if (m.tap || (keys.e && !keys.eUsed)) { m.tap = 0; keys.eUsed = 1; if (Math.abs(m.p - m.z) < m.w) { m.hits++; m.f = 1; m.good = 1; snd.play('up'); m.z = .15 + R() * .7; if (m.hits >= (m.need || 3)) { mini = null; if (m.vault) { openVault(); return; } m.o.open = 1; NET.obj(m.o); snd.play('door'); hooks.toast('It’s open. Tap F to clean it out.'); } } else { m.hits = Math.max(0, m.hits - 1); m.f = 1; m.good = 0; snd.play('thud'); noise(P.x, P.y, 130); } }
}
/* ---------- one step of everything ---------- */
let louNews = () => { }; // Late Lou hears about what you did
let cTurn = false, fT = 0, cT = 0, sT = 0, huntT = 0;
function step(dt) {
  time += dt; st.played += dt; st.clock = (st.clock + dt / 45) % 24;
  if (NET.guest) { lastSeen += dt; NET.guestStep(dt); return; }
  eachCase(() => fieldTick(dt)); stepRest(dt);
}
function fieldTick(dt) { // the maps cops follow to get to you
  lastSeen += dt;
  if ((fT -= dt) < 0) { fT = .3; if (heat > 0 || people.some(p => p.mad && !p.dead)) footField(); } if ((cT -= dt) < 0 && heat > 0) { cT = .45; if (cTurn = !cTurn) { carField(carF, lk.x, lk.y); return; } const v = mark.car && lastSeen < 6 ? mark.car : { vx: 0, vy: 0 }; carField(carG, lk.x + v.vx * 2.6, lk.y + v.vy * 2.6); }
}
const townTick = dt => { buyersTick(); turfTick(dt); ballsTick(dt); heistTick(dt); };
function fxTick(dt) {
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } parts = parts.filter(p => p.t < p.life);
  for (const d of decals) d.t = (d.t || 0) + dt; decals = decals.filter(d => d.t < 45);
}
function stepRest(dt) {
  for (const q of duo()) if (q.car) { const k = q.car, w = hyp(k.vx, k.vy); k.spWas = (k.spWas === undefined ? w : k.spWas) + (w - (k.spWas || 0)) * Math.min(1, dt * 5); } // lets the cops behind you see you brake
  if (!P.dead) { playerTick(dt); gateTick(dt); if (mode === 'play') actTick(dt); if (mode !== 'play' && !NET.live) return; } if (MATE) NET.mateStep(dt); buildingsTick(dt); palsTick(); doorsTick(dt); peopleTick(dt); if (!P.dead) cuffTick(dt); carsTick(dt); if (P.car) { P.x = P.car.x; P.y = P.car.y; } bulletsTick(dt); bagsTick(dt); gangsTick(); townTick(dt);
  eachCase(() => wantedTick(dt));
  for (const q of duo()) as(q, () => { const by = c => !MATE || hyp(c.x - q.x, c.y - q.y) < 1300; if (heat === 0 && R() < dt * .5 && cars.filter(c => c.patrol && by(c)).length < 2) spawnTraffic('patrol'); if (cars.reduce((n, c) => n + (c.ai === 'traffic' && !c.patrol && by(c)), 0) < 13 && R() < dt * 4) spawnTraffic(); });
  sceneryTick(dt); gpsTick(dt);
  fxTick(dt);
  if (heat === 0 && (sT += dt) > 12) { sT = 0; save(); }
}
function wantedTick(dt) { // one manhunt. Heat only drops while nobody can see you
  slipAway();
  if (heat > 0 && !unseen && lastSeen > 0 && lastSeen < 1.1) { lk.x = lost.x = mark.x; lk.y = lost.y = mark.y; } // they saw which way you turned
  if (heat > 0 && unseen && (respond > 0 || onWay > 0)) { lk.x = lost.x; lk.y = lost.y; huntT = 2; } else if (heat > 0 && lastSeen > 4 && (huntT -= dt) < 0) { huntT = 3.5; const r = unseen ? 30 + R() * 110 : Math.min(620, 160 + lastSeen * 26), a = R() * TAU; lk.x = clamp(lost.x + Math.cos(a) * r, 300, MW * T - 300); lk.y = clamp(lost.y + Math.sin(a) * r, 300, MH * T - 300); } // then they search block by block
  if (heat > 0 && lastSeen > (unseen ? 10 : 4.5)) { heat = Math.max(0, heat - dt * ((buildings[bAt(mark.x, mark.y)] || {}).home ? 9 : 5)); if (heat === 0) { hooks.both(unseen ? 'They gave up looking.' : 'You lost them. They forgot all about you.'); forget(); hooks.changed(); } }
  heatTick(dt); if ((copT -= dt) < 0 && heat > 0 && respond <= (unseen ? 3.6 : 2.6) && chasing() < COPCARS[level()] && lastSeen < (unseen ? 9 : 4) && as(mark, () => spawnTraffic(true))) copT = 5;
  as(mark, () => { roadblock(dt); ramTick(dt); });
}

/* ---------- GPS ---------- */
let gps = { pts: [], len: 0 }, gpsT = 0, gpsPick = 0; // T cycles through these; the last one is off
const GPSTO = () => { const l = []; for (const m of marks()) { const k = l.findIndex(q => q.l === m.l); if (k < 0) l.push(m); else if (hyp(m.x - P.x, m.y - P.y) < hyp(l[k].x - P.x, l[k].y - P.y)) l[k] = m; } return [...l, null]; }, // the nearest one of each kind
  gpsGoal = () => { const l = GPSTO(); return l[gpsPick % l.length]; };
function onRoad(x, y) { // closest point on the street grid, and the two junctions it sits between
  const u = clamp((x / T - MX - 3) / PITCH, 0, NBX), v = clamp((y / T - MX - 3) / PITCH, 0, NBY), ru = Math.round(u), rv = Math.round(v), w = q => (MX + q * PITCH + 3) * T;
  return Math.abs(u - ru) < Math.abs(v - rv) ? { x: w(ru), y: w(v), n: [[ru, Math.floor(v)], [ru, Math.ceil(v)]] } : { x: w(u), y: w(rv), n: [[Math.floor(u), rv], [Math.ceil(u), rv]] };
}
function gpsTick(dt) {
  if ((gpsT -= dt) > 0) return; gpsT = .3; const o = gpsGoal(); if (!o) { gps = { pts: [], len: 0 }; return; }
  const A = onRoad(P.x, P.y), B = onRoad(o.x, o.y), pts = [{ x: P.x, y: P.y }, A], same = A.n.some(a => B.n.some(b => a[0] === b[0] && a[1] === b[1])) && (Math.abs(A.x - B.x) < 2 || Math.abs(A.y - B.y) < 2);
  if (!same) { // shortest way over the junctions
    const id = (i, j) => j * (NBX + 1) + i, N = (NBX + 1) * (NBY + 1), D = new Float64Array(N).fill(1e9), F = new Int16Array(N).fill(-1), done = new Uint8Array(N); for (const [i, j] of A.n) { const c = NC(i, j); D[id(i, j)] = hyp(c.x - A.x, c.y - A.y) + (P.car && hyp(P.car.vx, P.car.vy) > 40 && (c.x - A.x) * P.car.vx + (c.y - A.y) * P.car.vy < 0 ? 260 : 0); }
    for (let k = 0; k < N; k++) { let b = -1; for (let q = 0; q < N; q++) if (!done[q] && (b < 0 || D[q] < D[b])) b = q; done[b] = 1; const i = b % (NBX + 1), j = b / (NBX + 1) | 0; for (let w = 0; w < 4; w++) if (segOpen(i, j, w)) { const [dx, dy] = DIRS[w], q = id(i + dx, j + dy), turn = F[b] >= 0 && (Math.abs(q - b) === 1) !== (Math.abs(b - F[b]) === 1) ? 40 : 0; if (D[b] + PITCH * T + turn < D[q]) { D[q] = D[b] + PITCH * T + turn; F[q] = b; } } }
    let e = -1, be = 1e9; for (const [i, j] of B.n) { const c = NC(i, j), d = D[id(i, j)] + hyp(c.x - B.x, c.y - B.y); if (d < be) { be = d; e = id(i, j); } } const way = []; for (; e >= 0; e = F[e]) way.unshift(NC(e % (NBX + 1), e / (NBX + 1) | 0)); pts.push(...way);
  }
  pts.push(B, { x: o.x, y: o.y }); let len = 0; for (let i = 1; i < pts.length; i++) len += hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let turn = null, run = 0; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], l1 = hyp(b.x - a.x, b.y - a.y), l2 = hyp(c.x - b.x, c.y - b.y); run += l1; if (l1 < 12 || l2 < 12 || (i === 1 && l1 < 60)) continue; const q = ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) / l1 / l2; if (Math.abs(q) > .5) { turn = { d: run, s: Math.sign(q) }; break; } }
  gps = { pts, len, turn, o };
}
