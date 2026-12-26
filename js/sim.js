// REDLINE - the rules: aiming, guns, cars, people, police, robberies.
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const angd = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const R = Math.random, pick = a => a[(R() * a.length) | 0], hyp = Math.hypot;

const FRESH = () => ({ v: 1, map: 4, seed: 1 + (Math.random() * 1e9 | 0), lay: [], cash: 40, hm: 0, cars: [{ t: 'junker', c: '#6b4a34' }], car: 0, pock: {}, guns: { fists: 1, pistol: 1 }, carry: ['pistol'], ammo: { pistol: 36 }, mags: { pistol: 12 }, tools: {}, gear: {}, mods: {}, mel: 'hands', job: {}, did: {}, dens: {}, work: { v: 0, on: null, fav: {}, n: {}, cool: {} }, met: 0, tale: NEWTALE(), crew: [], paid: {}, bags: [], trunk: [], stash: { cash: 0, bags: [] }, tips: {}, armor: 0, clock: 21.05, played: 0, race: { w: 0, sl: 0, d: 0, n: 0, at: 0, j: 0 }, hunt: null, favor: 0, fam: 0, fans: 0, fun: null, fit: { own: {}, top: 'old', hat: '', mask: '', spare: '', on: 0 } });
let st = FRESH();
let P = { x: 0, y: 0, a: -Math.PI / 2, ma: 0, w: 0, ad: 100, md: 100, hp: 100, stam: 1, gun: 'fists', cool: 0, reload: 0, flash: 0, walk: 0, car: null, dead: 0, hurt: 0, swing: 0, player: 1, shirt: '#3c4048', hair: '#1d1714', skin: '#8d5a3c' };
const ME = P; let MATES = [], MATE = null, ALL = [ME]; // ME is you. MATES are the others, when you play online. MATE is the first of them: if you're not the host, it's the host. ALL is everybody
let WATCH = null; // the friend you're watching while you're out of a heist
const setAll = () => { MATE = MATES[0] || null; ALL = [ME, ...MATES]; }, nameOf = q => q === ME ? NET.myName() : q.name;
const as = (q, f) => q === P && !held ? f() : asCase(q, null, f); // run a rule as if this player was "you"
const duo = () => ALL, nearD = (x, y) => { if (!MATE) return hyp(x - P.x, y - P.y); let d = 1e9; for (const q of ALL) d = Math.min(d, hyp(x - q.x, y - q.y)); return d; }; // how far the closest player is
const closest = (x, y) => { let b = ME, bd = ME.dead ? 1e9 : hyp(x - ME.x, y - ME.y); for (const q of MATES) { const d = q.dead ? 1e9 : hyp(x - q.x, y - q.y); if (d < bd) { bd = d; b = q; } } return b; };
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
const hooks = { toast() { }, say() { }, radio() { }, shop() { }, cards() { }, changed() { }, dead() { }, tip() { }, trunk() { }, opened() { }, feed() { }, others() { }, line(w, s) { msgs.push([w, s]); }, both(s) { hooks.toast(s); }, each(f) { hooks.toast(f(ME)); } }; // others = tell your friends what you just did. line = somebody talking to all of you.
// // both = a message for everyone who's in on it. each = the same, but worded for each of them
let SLOT = -1; // which of the 3 save files is open, -1 on the title screen, or 'online' for the one you share with friends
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
  if (hushIn(x, y)) r *= .22;
  const hush = denYard(x, y); // nobody calls the cops about noise from a gang hideout
  for (const p of people) { if (p.dead) continue; const d = hyp(p.x - x, p.y - y); if (d > r) continue; if (p.kind === 'guard') { if (d < r * .8 && bAt(p.x, p.y) === bAt(x, y)) { p.mad = 1; } } else if (p.kind === 'cop') { see(); } else if (p.kind === 'gang') { if (d < r * .55) riled(p); } else if (hush && p.kind === 'ped') { if (p.st !== 'up') { p.st = 'run'; p.t = 5; p.told = 1; } } else if (p.st !== 'up') scare(p); }
}
function scare(p) { p.who = P; if (!p.at) p.at = { x: P.x, y: P.y }; if (p.kind === 'ped') { p.st = 'run'; p.t = 5 + R() * 4; if (!p.told) { p.told = 1; p.call = 2 + R() * 2; } } else if (p.kind === 'clerk' || p.kind === 'res') { if (p.st !== 'up') { p.st = 'run'; if (!p.call) p.call = 2.2; } } }
const patrolSees = (r, z = r * fogK()) => cars.some(c => c.patrol && hyp(c.x - P.x, c.y - P.y) < z && los(c.x, c.y, P.x, P.y, s => isOpaque(s)));
const seen = p => MATE && !NET.guest ? !!(p.eyes && p.eyes[P.pid || 0]) : p.sees; // can this person and the current player see each other?
const copEyes = () => cars.some(c => c.cop && hyp(c.x - P.x, c.y - P.y) < 340 * fogK() && los(c.x, c.y, P.x, P.y, isOpaque)) || people.some(p => p.kind === 'cop' && !p.dead && seen(p) && hyp(p.x - P.x, p.y - P.y) < 340);
const isHot = c => !!c && c.hot > time; // driving a car that's been reported stolen
// can this cop pick you out? Easy in a chase or in a stolen car, hard if they never saw you
function spots(o, D, far) {
  if (inSmoke(P) || P.fresh > time && wearHides(o, D)) return false;
  D /= fogK(); if (lastSeen < 4 && !unseen) return D < far; const hot = isHot(P.car), r = P.car ? hot ? 330 : unseen ? 110 : 270 : 190;
  return D < r && Math.abs(angd(o.a, Math.atan2(P.y - o.y, P.x - o.x))) < (hot ? 1.5 : 1.1);
}
function see() { if (holding() || inSmoke(P)) return; P.seenT = time; if (unseen && heat > 0) { unseen = false; onWay = 0; if (isHot(P.car)) hooks.both('They spotted the stolen car.'); else { const who = P; hooks.each(q => 'They spotted ' + (q === who ? 'you.' : nameOf(who) + '.')); } snd.play('up'); hooks.changed(); } rope(1); if (P !== mark && lastSeen < 1 && !mark.dead && MATE) return; mark = P; lost.x = lk.x = P.x; lost.y = lk.y = P.y; lastSeen = 0; const m = P.car || P; if (hyp(m.vx || 0, m.vy || 0) > 20) lost.va = Math.atan2(m.vy, m.vx); }
function guardSee() { lk.x = P.x; lk.y = P.y; if (heat <= 0) lastSeen = 0; } // guards aren't police
function crime(n, at) { // police get sent to where it happened. They only come after you if they see you
  P.fresh = 0;
  if (deepAt(P)) return; // nobody up there can hear it
  if (holding()) { if (heat > 0) heatGoal = clamp(Math.max(heatGoal, heat) + n, 0, 100); return; } // on a heist only the alarm brings them, and never early
  const seen = copEyes(), x = at ? at.x : P.x, y = at ? at.y : P.y; HUNT.saw(n, x, y);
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
  const l = level(); if (l > lastLevel && lastLevel) { hooks.changed(); snd.play('up'); hooks.both('Heat level ' + l + '. More police coming.'); if (R() < .5) hooks.radio(nextLine(RADIO_HOT)); } lastLevel = l;
}
function alarm(b, why) { if (!b || b.alarm > 0 || xtJam(b)) return; if (b.op) { opAlarm(b, why); return; } if (b.deep) { deepAlarm(b); return; } if (holding() && b !== H.b) return; if (!b.mob && noPower(b)) { if (b.pw !== WX.out) { b.pw = WX.out; hooks.both('The power’s out. No alarm.'); } return; } if (P === ME) rep('loud', 2.5); if (b.mob) { mobAlarm(b, why); return; } b.alarm = 40; b.who = P; H.calling = 1; crime(18 + Math.min(6, b.tier) * 7, bAt(P.x, P.y) === b.id ? null : { x: (b.x + b.w / 2) * T, y: (b.flip ? b.y - 1 : b.y + b.h + 1) * T }); H.calling = 0; hooks.both(why || 'The alarm is going off. Grab what you can.'); heistAlarm(b); }

/* ---------- scenery that breaks ---------- */
function breakTree(t, a) { if (t.down) return; NET.ev('tr', trees.indexOf(t), a); t.down = time || .01; t.a = a; t.fall = 0; if (solid[t.i] === S.TREE) solid[t.i] = 0; else gateWas.delete(t.i); snd.play('smash', t.x, t.y); part(t.x, t.y, 18, { v: 110, c: '#46532f', r: 3, life: .9, k: 1 }); part(t.x, t.y, 8, { v: 80, c: '#7a5b3c', r: 2, life: .6, k: 1 }); }
function breakProp(p, a) { if (p.down) return; NET.ev(p.k === 'lamp' ? 'la' : 'pr', (p.k === 'lamp' ? lamps : props).indexOf(p), a); p.down = time || .01; p.a = a; p.fall = 0; if (p.k === 'pump') { if (!NET.rx) blast(p); return; } snd.play(p.k === 'lamp' ? 'crash' : 'thud', p.x, p.y); part(p.x, p.y, p.k === 'lamp' ? 12 : 7, { v: 130, c: p.k === 'lamp' ? '#ffd98a' : p.k === 'bin' ? '#8f8a7c' : p.k === 'bench' ? '#7a5b3c' : '#b0453a', r: 1.8, life: .5, k: 1 }); if (p.k === 'lamp') snd.play('glass', p.x, p.y); }
const scenery = () => [lamps, props];
function hitScenery(c) {
  const sp = hyp(c.vx, c.vy); if (sp < 45) return; const a = Math.atan2(c.vy, c.vx), ca = Math.cos(c.a), sa = Math.sin(c.a);
  for (const list of scenery()) for (const p of list) { const dx = p.x - c.x, dy = p.y - c.y; if (p.down || dx > 32 || dx < -32 || dy > 32 || dy < -32) continue; if (Math.abs(dx * ca + dy * sa) < c.L / 2 + 3 && Math.abs(-dx * sa + dy * ca) < c.W / 2 + 3) { if (c.bike && sp > 170 && /lamp|bench|hydrant|planter|mail|pump/.test(p.k)) { bikeHit(c, sp * .9); if (p.k !== 'pump') { p.k === 'lamp' ? 0 : breakProp(p, a); continue; } } breakProp(p, a); const k = p.k === 'lamp' ? .78 : .92; c.vx *= k; c.vy *= k; if (p.k === 'lamp') hurtCar(c, 5); if (c === P.car) { cam.shake = Math.max(cam.shake, p.k === 'lamp' ? 5 : 2); if (patrolSees(300)) { if (p.k === 'pump') crime(8); else copWarn(); } } } }
}
function ramStreet(o, c) { // run over a parking meter and the change goes everywhere
  solid[o.tile] = 0; snd.play('crash', o.x, o.y); part(o.x, o.y, 9, { v: 110, c: '#b9b4a4', r: 1.6, life: .5, k: 1 }); c.vx *= .82; c.vy *= .82; hurtCar(c, 3); if (P.car === c) cam.shake = Math.max(cam.shake, 4);
  if (!o.got && LOOT[o.t].pocket) { const v = lootValue(o, buildings[o.b], LOOT[o.t]); for (let i = 0; i < 3; i++) drop('cash', o.x + (R() - .5) * 46, o.y + (R() - .5) * 46, Math.max(1, Math.round(v / 3))); }
  o.got = true; o.back = time + 240; NET.obj(o); if (P.car === c && copEyes()) { if (o.t === 'atm') crime(8); else copWarn(); }
}
let regT = 0;
function sceneryTick(dt) {
  for (const list of [trees, lamps, props]) for (const p of list) if (p.down) { if (p.fall < 1) p.fall = Math.min(1, p.fall + dt * 3); if (p.k === 'hydrant' && time - p.down < 30 && Math.abs(p.x - P.x) < 500 && Math.abs(p.y - P.y) < 400) part(p.x, p.y, 1, { v: 75, c: '#cfe0ea', r: 2.6, life: .55, grow: 5, k: 2 }); }
  if ((regT -= dt) > 0 || NET.guest) return; regT = 3; for (const o of streetAt.values()) if (o.got && time > o.back && nearD(o.x, o.y) > 900) { resetO(o); NET.obj(o); } for (const list of [trees, lamps, props]) for (const p of list) if ((p.down && time - p.down > 100 || p.out) && nearD(p.x, p.y) > 1200) { fixOne(p); NET.ev('fx', [trees, lamps, props].indexOf(list), list.indexOf(p)); }
}
function fixOne(p) { p.down = 0; p.out = 0; p.fall = 0; if (p.r && p.i !== undefined) { p.hp = 220; if (solid[p.i] === S.GATE) gateWas.set(p.i, S.TREE); else solid[p.i] = S.TREE; } }
/* ---------- glass and doors ---------- */
function breakGlass(i, ang) { const g = glassAt.get(i); if (!g) return; let any = 0; for (const k of g.tiles) if (solid[k] === S.GLASS) { if (!any) NET.ev('gl', i, ang); any = 1; solid[k] = S.BROKEN; const x = (k % MW + .5) * T, y = ((k / MW | 0) + .5) * T; part(x, y, 9, { v: 90, a: ang, arc: 2.4, c: '#bfe0e4', r: 1.5, life: .6, k: 1 }); decal({ k: 'glass', x, y, a: R() * TAU }); } if (any) { snd.play('pane', (i % MW) * T, (i / MW | 0) * T); b_hot(buildings[g.b]); } }
function b_hot(b) { if (!b) return; b.hot = 1; b.who = P; for (const p of people) if (p.b === b.id && !p.dead) { if (p.kind === 'guard') p.mad = 1; else if (p.st !== 'up') scare(p); } }
function doorsTick(dt) {
  for (const d of doors) {
    if (nearD(d.x, d.y) > 1100) continue;
    const near = (o, r) => Math.abs(o.x - d.x) < d.w / 2 + r && Math.abs(o.y - d.y) < d.h / 2 + r;
    if (d.shut) continue; if (d.kind === 'J') { d.s = lerp(d.s || 0, d.open ? 1 : 0, Math.min(1, dt * 7)); continue; } if (d.down) { d.s = 1; continue; } // somebody drove through it
    let want = !d.lock && duo().some(q => q.car ? !!buildings[d.b].home && near(q, 46) : near(q, 15));
    if (!want) for (const p of people) if (!p.dead && near(p, 11) && d.kind !== 'V' && !(d.xm && d.lock) && !(d.lock && p.kind === 'ally')) { want = true; break; }
    if (want) { if (!d.open) { d.open = true; for (const k of d.tiles) solid[k] = S.OPEN;  if (hyp(d.x - P.x, d.y - P.y) < 260) snd.play('door', d.x, d.y); } d.t = .5; }
    else if (d.open && (d.t -= dt) < 0 && !cars.some(c => Math.abs(c.x - d.x) < d.w / 2 + 24 && Math.abs(c.y - d.y) < d.h / 2 + 24)) { d.open = false; for (const k of d.tiles) solid[k] = S.DOOR; }
    d.s = lerp(d.s || 0, d.open ? 1 : 0, Math.min(1, dt * 12));
  }
}

/* ---------- bullets and damage ---------- */
const dress = (b, g) => { for (const k of ['ap', 'thru', 'blast', 'burn', 'stun', 'bn', 'sm', 'pc', 'wl', 'fx', 'big', 'pow']) if (g[k]) b[k] = g[k]; b.t0 = b.t; b.x0 = b.x; b.y0 = b.y; return b; }; // everything special about a gun's bullets
function steer(b, dt) { // smart rounds turn toward the nearest person who wants to hurt you
  if (!(b.look > 0)) { b.look = .05; b.tg = null; let bd = 300; const a = Math.atan2(b.vy, b.vx); for (const p of people) { if (p.dead || !['cop', 'guard', 'gang'].includes(p.kind)) continue; const d = hyp(p.x - b.x, p.y - b.y); if (d < bd && Math.abs(angd(a, Math.atan2(p.y - b.y, p.x - b.x))) < 1.1 && los(b.x, b.y, p.x, p.y)) { bd = d; b.tg = p; } } } b.look -= dt;
  if (b.tg && !b.tg.dead) { const v = hyp(b.vx, b.vy), a = Math.atan2(b.vy, b.vx), n = a + clamp(angd(a, Math.atan2(b.tg.y - b.y, b.tg.x - b.x)), -11 * dt, 11 * dt); b.vx = Math.cos(n) * v; b.vy = Math.sin(n) * v; }
}
function bounce(b, x, y) { // off the wall it just hit
  const h = blocksShot(tileAt(b.x, y)), v = blocksShot(tileAt(x, b.y)); if (h || !v) b.vx = -b.vx; if (v || !h) b.vy = -b.vy; b.x = x; b.y = y; b.bn--; snd.near('ricochet', x, y, .8); part(x, y, 3, { v: 60, c: '#ffb46a', r: 1.1, life: .2, k: 1 });
}
function shoot(o, a, g, dmg, team) { const v = g && g.v || (g && g.blast ? 460 : 860), b = { x: o.x + Math.cos(a) * 13, y: o.y + Math.sin(a) * 13, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: g && g.blast && !g.big ? Math.min(.8, Math.max(.16, P.md / 460)) : .62 * (g && g.far || 1), dmg, team, own: o.car || o }; if (g) dress(b, g); bullets.push(b); NET.shot(b, o, g); }
function bulletsTick(dt) {
  for (const p of people) if (p.burn > 0 && !p.dead) { if (R() < dt * 24) part(p.x + (R() - .5) * 8, p.y + (R() - .5) * 8, 1, { v: 24, c: R() < .5 ? '#ff9a3c' : '#ffd27a', r: 2.6, life: .35, grow: 5, k: 3 }); if (NET.guest) p.burn -= dt; }
  for (const b of bullets) {
    b.t -= dt; const n = 3; if (b.sm) steer(b, dt); if (b.fx === 'rocket' || b.fx === 'flare') part(b.x, b.y, 1, { v: 14, c: b.fx === 'flare' ? '#ff8a6a' : '#a8a49c', r: b.fx === 'flare' ? 2 : 3.4, life: .5, grow: 8, k: 2 });
    for (let k = 0; k < n && b.t > 0; k++) {
      const px = b.x, py = b.y; b.x += b.vx * dt / n; b.y += b.vy * dt / n; const tx = b.x / T | 0, ty = b.y / T | 0, i = idx(tx, ty), s = tileAt(b.x, b.y), back = Math.atan2(-b.vy, -b.vx);
      if (s === S.GLASS) { if (!b.ghost) breakGlass(i, back + Math.PI); b.dmg *= .85; }
      else if (b.bn > 0 && blocksShot(s)) { bounce(b, px, py); continue; }
      else if (b.wl > 0 && s === S.WALL) { if (b.wi !== i) { b.wi = i; b.wl--; part(b.x, b.y, 4, { v: 90, c: '#cfeaff', r: 1.4, life: .3, k: 1 }); } }
      else if (blocksShot(s)) { b.t = 0; if (s === S.TREE) { const t = treeAt.get(i); if (t && !b.ghost && (t.hp -= b.dmg) <= 0) breakTree(t, Math.atan2(b.vy, b.vx)); } part(b.x, b.y, 4, { v: 70, a: back, arc: 1.6, c: '#d8c9a6', r: 1.2, life: .25, k: 1 }); if (b.fx !== 'flame' && !b.blast) snd.near(Math.random() < .12 ? 'ricochet' : 'hitwall', b.x, b.y); break; }
      if (b.team === 0 && !b.ghost) { for (const l of props) if (l.k === 'pump' && !l.down && Math.abs(l.x - b.x) < 8 && Math.abs(l.y - b.y) < 8) { b.t = 0; breakProp(l, 0); crime(15, l); break; } for (const l of lamps) if (!l.down && !l.out && Math.abs(l.x - b.x) < 5 && Math.abs(l.y - b.y) < 5) { l.out = 1; NET.ev('lo', lamps.indexOf(l)); snd.play('glass', l.x, l.y); part(l.x, l.y, 6, { v: 80, c: '#ffd98a', r: 1.4, k: 1 }); } for (const o of objects) if (!o.got && o.t === 'C' && Math.abs(o.x - b.x) < 8 && Math.abs(o.y - b.y) < 8 && !o.cracked) { o.cracked = 1; NET.obj(o); snd.play('glass', o.x, o.y); part(o.x, o.y, 6, { v: 60, c: '#bfe0e4', r: 1.3, k: 1 }); b_hot(buildings[o.b]); } }
      for (const c of cars) { if (c === b.own || c === b.lc) continue; const dx = b.x - c.x, dy = b.y - c.y; if (dx * dx + dy * dy > 900) continue; const ca = Math.cos(c.a), sa = Math.sin(c.a); if (Math.abs(dx * ca + dy * sa) < c.L / 2 && Math.abs(-dx * sa + dy * ca) < c.W / 2) { if (b.pc) b.lc = c; else b.t = 0; if (!b.ghost && b.team === 0) convoyHit(c, b.dmg, 'bullet'); if (!b.ghost && (b.team === 0 || mineCar(c))) hurtCar(c, b.dmg * (b.burn ? 1.5 : .8), b.team === 0); if (P.car === c && b.team) hurtP(b.dmg * .45 * (c.bp || 1)); part(b.x, b.y, 4, { v: 90, a: back, arc: 1.6, c: '#ffcf7a', r: 1.1, life: .2, k: 1 }); if (b.fx !== 'flame') snd.near('hitcar', b.x, b.y); break; } }
      if (b.t <= 0) break;
      if (b.team && !b.whiz && !P.dead && hyp(b.x - P.x, b.y - P.y) < 38) { b.whiz = 1; snd.near('whiz', b.x, b.y); }
      if (b.team && !P.car && !P.dead && hyp(b.x - P.x, b.y - P.y) < 8) { b.t = 0; hurtP(b.dmg * cover(), b.own.kind === 'guard' ? 'A guard shot you.' : b.own.ai === 'goon' ? 'They shot you from the car.' : b.own.kind === 'gang' ? (b.own.name || 'One of the gang') + ' shot you.' : 'The police shot you.'); break; }
      if (b.team && MATES.some(q => !q.car && !q.dead && hyp(b.x - q.x, b.y - q.y) < 8)) { b.t = 0; break; }
      for (const p of people) if (!p.dead && (b.team === 0 || p.kind === 'ped') && b.own !== p && b.last !== p && hyp(b.x - p.x, b.y - p.y) < (p.role === 'boss' ? 10.5 : 8.5)) { if (b.thru) b.last = p; else b.t = 0; if (!b.ghost && (b.team === 0 || !NET.guest)) hurt(p, b.dmg, Math.atan2(b.vy, b.vx), b.team === 0, b.ap || b.stun || b.burn ? { p: b.ap, s: b.stun, b: b.burn } : 0); break; }
    }
  }
  for (const b of bullets) if (b.t <= 0 && b.blast && !b.ghost) { blast({ x: b.x, y: b.y, big: b.big, pow: b.pow }); crime(25, { x: b.x, y: b.y }); } bullets = bullets.filter(b => b.t > 0);
}
function hurt(p, d, a, mine, x) {
  if (p.kind === 'dog') { dogScare(p); return; } // nobody hurts the dog. It just runs off for a bit
  if (p.kind === 'ally') return; if (p.kind === 'pal') { if (mine && !(p.mad > time)) { p.mad = time + 4; hooks.toast(p.name + ' ducked. Quit it.'); } return; } // your own people
  if (blocked(p, d, a, x)) { d *= .1; part(p.x + Math.cos(p.a) * 9, p.y + Math.sin(p.a) * 9, 4, { v: 80, a: p.a, arc: 1.6, c: '#ffe2a0', r: 1, life: .2, k: 1 }); snd.play('clang', p.x, p.y); } if (x && x.s && !p.dead) { p.down = Math.max(p.down || 0, p.role === 'boss' ? .35 : x.s); p.wind = p.aim = 0; } if (x && x.b && !p.dead) { if (NET.live && !NET.guest && !(p.burn > x.b - 1)) NET.ev('bu', p.nid, x.b); p.burn = Math.max(p.burn || 0, x.b); p.lit = P; }
  if (d > 3 && !(p.burn > 0 && d < 7)) snd.near('hitbody', p.x, p.y); p.hp -= d; p.flash = .12; part(p.x, p.y, 5, { v: 60, a, arc: 1.2, c: '#7d1a17', r: 1.6, life: .35 });
  if (mine) { p.byYou = 1; if (p.kind === 'guard') { p.mad = 1; } else if (p.kind === 'cop') { if (split() && heatOf(root(p.cs)) > 0) joinCase(P, p.cs); if (heat <= 0) crime(14); goDeadly('You hurt a cop. They’re shooting now.'); } else if (p.kind === 'gang') riled(p); else scare(p); }
  if (p.hp > 0) return;
  p.dead = 1; p.t = 30; p.a = a; p.fall = 0; snd.near('fall', p.x, p.y, 1, 1, .22); if (p.sp) p.sp.dead = true; if (p.role === 'boss' && p.den) denDown(p); if (mine) taleKill(p);
  decal({ k: 'pool', x: p.x, y: p.y, a: R() * TAU });
  if (mine) {
    const wit = patrolSees(340) || !p.den && !p.mob && !(buildings[p.b] || {}).mob && people.some(q => !q.dead && q !== p && q.kind !== 'pal' && q.kind !== 'ally' && q.kind !== 'gang' && q.kind !== 'dog' && hyp(q.x - p.x, q.y - p.y) < 240 && los(q.x, q.y, p.x, p.y));
    if (p.kind === 'cop') crime(16, p); else if (wit) crime(p.kind === 'guard' || p.kind === 'gang' ? 8 : 18, p); if (p.kind === 'gang') { drop('cash', p.x, p.y, (15 + R() * 45) * WORTH[p.mob ? 1 : p.den ? p.den - 1 : world.hangs[p.h - 1] ? world.hangs[p.h - 1].g : 0] | 0); if (R() < .3 && !p.den && !p.mob) louNews('gang'); }
    if (p.kind === 'ped' || p.kind === 'clerk') drop('cash', p.x, p.y, 10 + R() * 40 | 0);
    if (p.kind === 'cop' || p.kind === 'guard' || p.kind === 'gang') { drop('ammo', p.x + 6, p.y, 12); if (R() < .35) drop('med', p.x - 8, p.y + 4, 30); }
  }
}
function dropPick(k) { k.id = k.id || NET.id(); pickups.push(k); NET.ev('pk', k); return k; }
function drop(k, x, y, v) { dropPick({ k, x: Math.round(x), y: Math.round(y), v, t: 60 }); }
function hurtP(d, why) { P.why = why || 'You got shot.'; if (P.dead || P.safe > 0) return; if (topIs('kev')) d *= .85; if (st.armor > 0) { const a = Math.min(st.armor, d * .6); st.armor -= a; d -= a; } P.hp -= d; P.hurt = 1; P.rest = 0; cam.shake = Math.max(cam.shake, 3); snd.play('hit'); if (P.hp <= 0 && !lastChance()) die(); }
const DOWNT = 30; // how long a friend has to get you back up
function die() {
  P.hp = 0; P.dead = 1; P.fly = null; mini = act = null; P.car = null; P.pass = 0; P.diedT = time; P.cuff = 0; snd.play('kia'); if (NET.live && MATES.some(q => !q.dead)) { P.down = DOWNT; hooks.changed(); return; } loseIt(); // online you're only down at first
}
function loseIt() { P.down = 0; P.diedT = time; outOfIt(); const lost = Math.round(st.cash * .5), off = live() && ALL.every(q => q.dead || q === ME) ? -1 : 1; st.cash -= lost; st.lostBags = st.bags.length * off; spillBags(); leaveCase(ME); heistDown(); if (lost > 50 || R() < .5) louNews('kia'); hooks.dead(lost); }
function freshStreets() { streetReset(); forget(); P.dead = 0; P.bust = 0; P.fall = 0; P.hurt = 0; P.car = null; P.pass = 0; P.safe = 2; heat = heatGoal = respond = onWay = 0; unseen = false; lastSeen = 99; mini = null; act = null; bullets = []; people = []; pickups = pickups.filter(k => k.k === 'bag'); zaps.length = 0; cars = cars.filter(c => !c.cop && !c.boom && !c.fire); gpsT = 0; buildings.forEach(b => { if (b) { b.live = false; b.alarm = 0; if (b.hot || b.hit) resetB(b); } }); }
function respawn() { if (NET.live) { NET.respawn(); return; } freshStreets(); P.hp = MAXHP; const h = homeNow().spot; P.x = h.x; P.y = h.y; cam.x = P.x; cam.y = P.y; spawnHomeCar(); save(); }

/* ---------- cars ---------- */
const mineCar = c => !NET.live || (c.own ? 1 : 0) === (NET.guest ? 1 : 0); // is this device in charge of this car?
function mkCar(type, x, y, a, o) { const c = Object.assign({ nid: NET.id(), own: NET.guest ? 1 : 0, cs: cur, x, y, a, vx: 0, vy: 0, st: 0, thr: 0, col: pick(PAINT), dent: 0, t: 0, id: R() }, CARS[type], { type, trunk: null }, o); c.max0 = c.hp; if (c.mine) tune(c); cars.push(c); return c; }
const backMax = c => c.bike ? 46 : clamp(c.max * .34, 72, 115); // top speed in reverse: about as fast as you can run
function drive(c, dt) {
  const ca = Math.cos(c.a), sa = Math.sin(c.a); let f = c.vx * ca + c.vy * sa, l = -c.vx * sa + c.vy * ca;
  const E = evenOut(c), sl = slip(c, E.grip), wet = (c.brake ? 1.3 : 4.6) * (E.hold || 1) * (E.grip || 1) * (1 - .64 * sl); // wet road: the back end slides
  const rm = backMax(E); f += c.thr * E.acc * (c.thr < 0 && f > 0 ? 2.2 : c.thr < 0 ? .6 * Math.max(0, 1 + f / rm) : 1 - Math.max(0, f) / E.max) * dt; if (c.thr < 0 && f < -rm) f = lerp(f, -rm, 1 - Math.exp(-2 * dt)); f *= Math.exp(-(c.thr ? .15 : .9) * dt); if (c.brake) f *= Math.exp(-1.6 * (1 - .5 * sl) * dt);
  l *= Math.exp(-wet * dt); c.steer = lerp(c.steer || 0, c.st, Math.min(1, dt * 7));
  c.a += c.steer * E.turn * clamp(f / 110, -1, 1) * (1 - .3 * clamp(Math.abs(f) / 340, 0, 1)) * (c.brake ? 1.35 : 1) * dt;
  const cb = Math.cos(c.a), sb = Math.sin(c.a); c.slip = Math.abs(l); c.f = f;
  // most of the old velocity carries on, so the car turns before it changes direction
  const ox = f * ca - l * sa, oy = f * sa + l * ca, nx = f * cb - l * sb, ny = f * sb + l * cb; c.vx = lerp(ox, nx, .72); c.vy = lerp(oy, ny, .72);
  c.x += c.vx * dt; c.y += c.vy * dt;
  if (c.slip > 45 && hyp(c.x - P.x, c.y - P.y) < 600) { for (const s of c.bike ? [0] : [-1, 1]) decal({ k: 'skid', x: c.x - cb * c.L * .35 - sb * s * 7, y: c.y - sb * c.L * .35 + cb * s * 7, a: Math.atan2(c.vy, c.vx) }); if (R() < .3) part(c.x - cb * 18, c.y - sb * 18, 1, { v: 20, c: '#b9c4c8', r: 4, life: .6, grow: 10, k: 2 }); }
  hitScenery(c); wallCar(c);
}
function wallCar(c) {
  const cb = Math.cos(c.a), sb = Math.sin(c.a), r = c.W / 2 - .5;
  for (const k of [-1, 0, 1]) {
    const q = { x: c.x + cb * k * (c.L / 2 - r), y: c.y + sb * k * (c.L / 2 - r) }, ax = q.x, ay = q.y, sp = hyp(c.vx, c.vy);
    pushOut(q, r, (s, x, y) => { if (s === S.BROKEN || s === S.OPEN) return false; if (sp > 55 && s === S.GLASS && ramGlass(idx(x, y), c, sp)) return false; if (sp > 55 && s === S.DOOR && !c.bike && ramDoor(doorAt.get(idx(x, y)), c, sp)) return false; if (s === S.PROP && bmap[idx(x, y)]) ramCase(idx(x, y), c, sp); if (s === S.PROP && sp > 70 && streetAt.has(idx(x, y)) && !(c.bike && streetAt.get(idx(x, y)).t !== 'm')) { ramStreet(streetAt.get(idx(x, y)), c); return false; } if (s === S.TREE && sp > 105 && !c.bike) { breakTree(treeAt.get(idx(x, y)), Math.atan2(c.vy, c.vx)); c.vx *= .6; c.vy *= .6; hurtCar(c, sp * .06); if (P.car === c) cam.shake = 7; return false; } if (s === S.FENCE && sp > 60 && !c.bike) { solid[idx(x, y)] = 0; NET.ev('fe', idx(x, y)); dirty(x, y); part((x + .5) * T, (y + .5) * T, 5, { v: 80, c: '#8a8f8f', r: 1.5, k: 1 }); c.vx *= .9; c.vy *= .9; return false; } return blocksWalk(s); }); offBlocks(q, r);
    const dx = q.x - ax, dy = q.y - ay, d = hyp(dx, dy); if (d < .02) continue;
    c.x += dx; c.y += dy; const nx = dx / d, ny = dy / d, vn = c.vx * nx + c.vy * ny;
    if (vn < 0) { c.vx -= vn * nx * 1.3; c.vy -= vn * ny * 1.3; c.vx *= .97; c.vy *= .97; if (vn < -70) { hurtCar(c, -vn * .09, 0); snd.play(vn < -190 ? 'crash' : 'bump', c.x, c.y); part(c.x + cb * k * 20, c.y + sb * k * 20, 6, { v: 110, c: '#ffcf7a', r: 1.2, life: .3, k: 1 }); if (P.car === c) cam.shake = Math.min(8, -vn * .03); if (c.bike) { bikeHit(c, -vn); if (c.down) return; } } }
  }
}
function carsHit(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy > 2600) return;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const ax = a.x + Math.cos(a.a) * i * (a.L / 2 - 9), ay = a.y + Math.sin(a.a) * i * (a.L / 2 - 9), bx = b.x + Math.cos(b.a) * j * (b.L / 2 - 9), by = b.y + Math.sin(b.a) * j * (b.L / 2 - 9);
    const ex = bx - ax, ey = by - ay, d = hyp(ex, ey) || 1, m = (a.W + b.W) / 2; if (d >= m) continue;
    const nx = ex / d, ny = ey / d, p = (m - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
    if (v < 0) { const J = -v * .62, ma = a.mass || 1, mb = b.mass || 1, wa = 2 * mb / (ma + mb), wb = 2 - wa; a.vx -= nx * J * wa; a.vy -= ny * J * wa; b.vx += nx * J * wb; b.vy += ny * J * wb; const tw = J * .004; a.a += (i * ny * Math.cos(a.a) - i * nx * Math.sin(a.a)) * -tw * .3; b.a += (j * ny * Math.cos(b.a) - j * nx * Math.sin(b.a)) * tw * .3; if (J > 28) { for (const [q, o] of [[a, b], [b, a]]) if (q.type === 'armor' && duo().some(z => z.car === o)) convoyHit(q, J, o.type); a.knock = b.knock = 1; if (a.bike && mineCar(a)) bikeHit(a, J * wa * .8); if (b.bike && mineCar(b)) bikeHit(b, J * wb * .8); hurtCar(a, J * .08 * wa * (b.crush || 1)); hurtCar(b, J * .08 * wb * (a.crush || 1)); snd.play(J > 95 ? 'crash' : 'bump', ax, ay); part((ax + bx) / 2, (ay + by) / 2, 5, { v: 100, c: '#ffcf7a', r: 1.2, life: .3, k: 1 }); if (a === P.car || b === P.car) { cam.shake = Math.min(7, J * .05); const o = a === P.car ? b : a; const mine = a === P.car ? va : -vb, his = a === P.car ? -vb : va; if (o.cop && mine > 90 && mine > his * 1.2 && time > (P.ramT || 0)) { P.ramT = time + 3; crime(6); } } } }
  }
}
function hurtCar(c, d, src) { if (c.boom) return; if (!mineCar(c)) { if (src) NET.hit(c, Math.round(d)); return; } if (RACE.on && RACE.on.s === 'go' && (c.evn && c.evn.startsWith('rk') || ALL.some(q => q.car === c))) c.hp = Math.max(Math.min(c.hp, c.max0 * .15), c.hp - d * .35); else c.hp -= d; if (tough(c)) c.hp = Math.max(c.max0 * .15, c.hp); c.dent = clamp(1 - c.hp / c.max0, 0, 1); if (c.hp <= 0 && !c.fire) c.fire = 3.2; }
const tough = c => c.type === 'armor' && !c.mine; // the money truck gets beat up and smokes, but it never burns: the money's in it
function boom(c) {
  c.boom = 1; c.fire = 0; c.t = 40; c.ai = null; c.cop = 0; const t = trunkOf(c); if (t.length) { const s = plural(t.length, 'bag') + ' burned up in that trunk.'; hooks.toast(s); if (c.mine) NET.all('to', s); t.length = 0; } if (c.mine) { myCar().w = 1; hooks.changed(); }
  if (P.car === c) { exitCar(true); hurtP(95, c.bike ? 'Your motorcycle blew up.' : 'Your car blew up.'); blast(c, true); } else blast(c);
}
function blast(c, safe) {
  const Z = c.big || 1; NET.ev('bl', Math.round(c.x), Math.round(c.y), Z); snd.play('boom', c.x, c.y); cam.shake = Math.max(cam.shake, 12 * clamp(1 - hyp(c.x - P.x, c.y - P.y) / 500, 0, 1));
  part(c.x, c.y, 26 * Z | 0, { v: 170 * Z, c: '#ff9a3c', r: 7 * Z, life: .55, grow: 14, k: 3 }); part(c.x, c.y, 22, { v: 70, c: '#2a2624', r: 9, life: 1.6, grow: 16, k: 2 }); decal({ k: 'burn', x: c.x, y: c.y, a: R() * TAU });
  for (const l of [trees, lamps, props]) for (const p of l) if (!p.down && hyp(p.x - c.x, p.y - c.y) < 75 * Z) (l === trees ? breakTree : breakProp)(p, Math.atan2(p.y - c.y, p.x - c.x));
  const hitD = (o, f) => { const d = hyp(o.x - c.x, o.y - c.y); if (d < 90 * Z) f(110 * (o === P ? Z : c.pow || Z) * (1 - d / (100 * Z))); };
  if (!safe && !P.car) hitD(P, d => hurtP(d, 'You stood too close to an explosion.')); for (const p of people) if (!p.dead) hitD(p, d => hurt(p, d, Math.atan2(p.y - c.y, p.x - c.x), 0)); for (const q of cars) if (q !== c) hitD(q, d => hurtCar(q, d, 1)); xtBlast(c, Z);
}
function enterCar(c) {
  if (c.boom) return; if (c.evn && c.evn.startsWith('rk') || c.glw) { hooks.toast('That’s somebody’s race car. Win it.'); return; }
  const drv = MATES.find(q => q.car === c && !q.pass); if (drv && c.bike && (MATES.some(q => q.car === c && q.pass))) { hooks.toast('There’s only room for two.'); return; } if (drv) { P.car = c; P.pass = 1; P.reload = 0; snd.play(c.bike ? 'grab' : 'cardoor'); if (!gunFits()) setGun(carried().find(g => g.car)?.id || 'fists'); hooks.toast('You’re riding with ' + drv.name + '. You can still shoot.'); hooks.changed(); return; }
  if (!mineCar(c)) NET.take(c); else stealCar(c);
  P.car = c; P.pass = 0; P.reload = 0; c.down = 0; snd.play(c.bike ? 'grab' : 'cardoor'); if (!c.quiet) snd.near('carstart', c.x, c.y, 1, c.bike ? 1.5 : c.max > 400 ? 1.15 : 1, c.bike ? .1 : .3); if (c.bike && !st.tips.bike) { st.tips.bike = 1; hooks.tip('Motorcycles fit between cars and anywhere you can walk. There’s room for one bag and a friend. Hit something hard and you’re coming off.'); } if (!gunFits()) setGun(carried().find(g => g.car)?.id || 'fists'); hooks.changed();
}
function stealCar(c) { // throw the driver out and call it in
  const driver = c.ai === 'traffic' && !c.cop; if (driver) { const p = mkPed(c.x - Math.sin(c.a) * -22, c.y + Math.cos(c.a) * -22); if (c.bike) { const q = riderLook(c); Object.assign(p, { skin: q.skin, hair: q.hair, shirt: q.shirt, cap: q.hel || undefined, hood: false, umb: false }); } p.st = 'run'; p.t = 8; p.told = 1; }
  if (!c.mine && !c.taken) { // every stolen car gets called in, and police go to where you took it
    c.taken = 1; const police = c.cop || c.type === 'police' || c.type === 'swat', saw = copEyes(); crime(c.type === 'swat' ? 46 : police ? 20 : 12, { x: c.x, y: c.y }); c.hot = time + HOT; if (!driver && !police) snd.play('alarm');
    hooks.toast(police ? c.type === 'swat' ? 'You stole a SWAT van. They really want it back.' : 'You stole a police car.' : saw ? 'A cop saw you take it.' : 'Reported stolen. Cops are headed to this spot.');
  }
  c.ai = null; c.cop = c.patrol = c.block = 0; c.spot = null;
}
const gunFits = () => P.gun === 'fists' || G0().car;
function exitCar(force) {
  const c = P.car; if (!c) return; if (!force && hyp(c.vx, c.vy) > 140) { hooks.toast('Slow down first.'); return; }
  for (const [s, k] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = { x: c.x + Math.sin(c.a) * -s * (c.W / 2 + 9) + Math.cos(c.a) * k * (c.L / 2 + 9), y: c.y + Math.cos(c.a) * s * (c.W / 2 + 9) + Math.sin(c.a) * k * (c.L / 2 + 9) }; const x = q.x, y = q.y; if (!pushOut(q, 7, blocksWalk) || force) { P.x = x; P.y = y; P.car = null; if (!P.pass) c.thr = c.st = 0; P.pass = 0; snd.play(c.bike ? 'click' : 'cardoor'); hooks.changed(); return; } }
  hooks.toast('No room to get out here.');
}
// traffic follows a lane along the street, then a curve through the junction into the next one
const NC = (i, j) => nodeOf.get(i + ',' + j), DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], streets = edges.filter(e => !e.gone && !e.cut);
const streetsNear = (x, y, r) => streets.filter(e => e.bb[0] < x + r && e.bb[2] > x - r && e.bb[1] < y + r && e.bb[3] > y - r && edgeOpen(e));
const BACKUP = 150; // in a chase, how far past the edge of your screen the next police car starts
function spawnTraffic(cop) { const pat = cop === 'patrol', chase = cop === true && !unseen, off = chase ? BACKUP : 60, o = cop === true ? lk : P, near = streetsNear(o.x, o.y, chase ? 1100 : cop === true ? 950 : 1150); if (!near.length) return;
  for (let k = 0; k < 14; k++) {
    const e = pick(near), dir = R() < .5 ? 1 : -1, n0 = endOf(e, -dir), n1 = endOf(e, dir), s = lerp(armR(e, n0), e.len - armR(e, n1), R()), p = roadP(e, dir, s, LANE), D = hyp(p.x - P.x, p.y - P.y), lead = cop === true && !unseen && P.car ? 2.8 : 0, far = cop === true ? hyp(p.x - lk.x - (lead && P.car.vx * lead), p.y - lk.y - (lead && P.car.vy * lead)) : D; if (D < viewR() + off || (MATE && seenBy(p.x, p.y, off)) || far > (cop === true ? unseen ? 780 : 1050 : 1150) || (cop === true && unseen && far < 380) || (cop === true && p.tx * (lk.x - p.x) + p.ty * (lk.y - p.y) < 0) || // backup comes from the way you're heading
      cars.some(c => hyp(c.x - p.x, c.y - p.y) < 80)) continue;
    const lane = { ai: 'traffic', e: e.id, dir, s, f: 60 }; return mkCar(cop ? 'police' : randType(p.x, p.y), p.x, p.y, Math.atan2(p.ty, p.tx), pat ? { cop: 1, patrol: 1, col: '#22262b', sp: 92, ...lane } : cop ? { cop: 1, ai: 'cop', crew: 2, col: '#22262b', role: copN++ % 2, vx: p.tx * 230, vy: p.ty * 230 } : { sp: 98 + R() * 46, ...lane });
  }
}
let copN = 0;
const COPCARS = [0, 1, 2, 3, 4, 5], COPFOOT = [0, 2, 3, 5, 7, 9]; // most police cars and officers on foot at each heat level
const onFoot = () => people.reduce((n, p) => n + (p.kind === 'cop' && !p.dead && ours(p)), 0), chasing = () => cars.reduce((n, c) => n + (c.cop && !c.patrol && !c.boom && ours(c) ? 1 : 0), 0);
const viewR = () => view.w / 2 / cam.z * 1.15 + (AIM.k ? hyp(cam.x - ME.x, cam.y - ME.y) : 0); // aiming lets you see farther, so nobody shows up out of thin air there
function nextStreet(c) { // pick where to go at the end of this street, and the line to take through the junction
  const e = edges[c.e], n = endOf(e, c.dir), h = roadP(e, c.dir, e.len, 0), o = n.arms.filter(p => p.e !== e && edgeOpen(p.e)), L = c.lead && c.lead.went && c.lead.went.slice().reverse().find(q => q[0] === n.id && q[2] === e.id); let w = 0, f = L ? edges[L[1]] : c.hunting && o.length ? huntStreet(c, n, o, h) : null; if (!f) for (const p of o) { const k = .5 + Math.max(0, Math.cos(p.a) * h.tx + Math.sin(p.a) * h.ty) * 1.2; w += k; if (R() * w < k) f = p.e; } f = f || e; if (c.esc || c.cvoy || c.type === 'armor') { c.went = c.went || []; c.went.push([n.id, f.id, e.id]); if (c.went.length > 9) c.went.shift(); } // the rest of the convoy takes the same turn
  const dir = f === e ? -c.dir : f.a === n.id ? 1 : -1; c.nx = { e: f, dir }; c.nt = turnPath(n, e, c.dir, f, dir);
}
function pathAt(c, d) { // where this car's line is, d ahead of it
  let o = d; const e = edges[c.e]; if (!c.tn) { const end = e.len - armR(e, endOf(e, c.dir)); if (c.s + d <= end) return roadP(e, c.dir, c.s + d, LANE + (c.pull || 0)); if (!c.nx) nextStreet(c); o = c.s + d - end; } else o = c.ts + d;
  const t = c.nt; if (o <= t.len) return alongPts(t, Math.max(0, o)); const q = c.nx; return roadP(q.e, q.dir, armR(q.e, endOf(q.e, -q.dir)) + o - t.len, LANE);
}
function takeLane(c) { // get on the closest street, going whichever way the car is pointing
  const r = onRoad(c.x, c.y, 420); if (!r || !edgeOpen(r.e)) return false; c.dir = r.tx * Math.cos(c.a) + r.ty * Math.sin(c.a) >= 0 ? 1 : -1; c.e = r.e.id; c.s = c.dir > 0 ? r.s : r.e.len - r.s; c.tn = c.nx = c.nt = null; c.ts = 0; return true;
}
function trafficAI(c, dt) {
  let at = c.e === undefined ? null : pathAt(c, 0); if (!at || hyp(at.x - c.x, at.y - c.y) > 78) { if (!takeLane(c)) { c.f = Math.max(0, (c.f || 0) - 200 * dt); c.vx = Math.cos(c.a) * c.f; c.vy = Math.sin(c.a) * c.f; c.x += c.vx * dt; c.y += c.vy * dt; return; } at = pathAt(c, 0); }
  const e = edges[c.e], n = endOf(e, c.dir), end = e.len - armR(e, n), left = c.tn ? 0 : end - c.s, f = c.f || 0, panic = c.panic > 0; if (!c.nx && left < 230) nextStreet(c); if (panic) c.panic -= dt;
  let v = (panic ? c.cvoy ? 152 : c.pv || 210 : (c.lead || c.tail) && escSpeed(c) || c.sp || 118) * (1 - .24 * WX.snow) * (1 - .14 * wxA('fog')); const p1 = pathAt(c, 14), p2 = pathAt(c, 62), p3 = pathAt(c, 112), curve = Math.abs(angd(Math.atan2(p2.y - p1.y, p2.x - p1.x), Math.atan2(p3.y - p2.y, p3.x - p2.x))); v = Math.min(v, (panic || c.lead ? 220 : 158) - 95 * Math.min(1, curve * 1.3)); // ease off before a bend
  if (c.nt) { const vt = panic ? 130 : n.ring ? 82 : 128 - 66 * clamp(c.nt.bend / 1.5, 0, 1); v = Math.min(v, Math.sqrt(vt * vt + 170 * Math.max(0, left))); }
  if ((c.sirT = (c.sirT || R() * .3) - dt) < 0) { c.sirT = .3; c.sir = !c.cop && cars.some(o => o.ai === 'cop' && !o.block && o.crew && hyp(o.x - c.x, o.y - c.y) < 240 && hyp(o.vx, o.vy) > 90 && o.vx * (c.x - o.x) + o.vy * (c.y - o.y) > 0); } c.pull = lerp(c.pull || 0, c.sir && !c.tn ? 12 : evPull(c), Math.min(1, dt * 3)); if (c.sir && !panic) v = Math.min(v, c.tn ? 70 : 42); // a siren behind you: pull over
  // whatever is on the line ahead: slow down behind it instead of slamming on the brakes
  let gap = 1e9, ov = 0; const reach = 58 + f * .75, hx = Math.cos(c.a), hy = Math.sin(c.a), look = [30, 48, 66, 90, 120, 150].filter(d => d <= reach).map(d => [d, pathAt(c, d)]);
  const block = (o, r, z) => { if (Math.abs(o.x - c.x) > 190 || Math.abs(o.y - c.y) > 190) return; for (const [d, q] of look) if (d < gap && hyp(o.x - q.x, o.y - q.y) < r) { gap = d - z; ov = Math.max(0, (o.vx || 0) * hx + (o.vy || 0) * hy); break; } };
  for (const o of cars) if (o !== c && !(o.wait > 2 && c.id > o.id)) block(o, 23, 0); for (const q of duo()) if (!q.car && !q.dead) block(q, 17, -8); for (const p of people) if (!p.dead) block(p, 16, -8);
  if (gap < 1e9 && !(c.wait > 7)) v = Math.min(v, Math.max(0, (gap - 44) * 1.5 + ov * .92));
  if (!c.tn && !n.ring && left < 30 && left > -5 && !panic && (c.hold || 0) < 2.6 && cars.some(o => o !== c && o.tn && o.at === n.id && o.e !== c.e && o.ts < o.tn.len * .8)) { v = 0; c.hold = (c.hold || 0) + dt; } // somebody's in the junction: let them through
  const stop = v < 5; c.wait = stop && gap < 1e9 ? (c.wait || 0) + dt : 0; if (c.wait > 2 && c.wait < 2.02 && c === cars.find(q => q.ai === 'traffic')) snd.play('horn', c.x, c.y);
  c.f = v > f ? Math.min(v, f + 105 * dt) : Math.max(v, f - (gap < 60 ? 420 : 230) * dt);
  const q = pathAt(c, 20 + c.f * .26), da = angd(c.a, Math.atan2(q.y - c.y, q.x - c.x)), yaw = clamp(da * 5.5, -3, 3) * clamp(c.f / 42, 0, 1); c.yr = lerp(c.yr || 0, yaw, Math.min(1, dt * 9)); c.a += c.yr * dt; c.steer = clamp(c.yr / 1.6, -1, 1);
  c.vx = Math.cos(c.a) * c.f; c.vy = Math.sin(c.a) * c.f; c.x += c.vx * dt; c.y += c.vy * dt; c.slip = 0; if (panic) hitScenery(c);
  const go = c.f * dt * Math.max(.2, Math.cos(da)); if (!c.tn) { c.s += go; if (c.s >= end) { if (!c.nx) nextStreet(c); c.tn = c.nt; c.ts = c.s - end; c.at = n.id; c.hold = 0; } } else { c.ts += go; if (c.ts >= c.tn.len) { const x = c.nx; c.e = x.e.id; c.dir = x.dir; c.s = armR(x.e, endOf(x.e, -x.dir)) + c.ts - c.tn.len; c.tn = c.nx = c.nt = null; } }
}
function patrolTick(c, dt) { // lights on, cruising, looking for trouble
  if (holding()) return;
  const D = hyp(c.x - P.x, c.y - P.y), join = () => { c.cs = cur; c.patrol = 0; c.ai = 'cop'; c.crew = 2; c.role = copN++ % 2; }; if ((c.eye = (c.eye || 0) - dt) > 0) return; c.eye = .25;
  const eyes = D < 340 * fogK() && !P.dead && los(c.x, c.y, P.x, P.y, isOpaque);
  if (level() > 0) { if (eyes && spots(c, D, 340)) { join(); see(); } else if (hyp(c.x - lost.x, c.y - lost.y) < 600 && (unseen ? respond <= 3 : lastSeen < 5) && chasing() < COPCARS[level()]) join(); return; }
  const kn = HUNT.knows(P.car); if (eyes && (isHot(P.car) || kn && !(P.safe > 0))) { c.spot0 = (c.spot0 || 0) + .25; if (c.spot0 > (isHot(P.car) ? .45 : 2.2)) { heat = 12; heatGoal = 22; respond = RESPOND; unseen = false; join(); see(); hooks.toast(isHot(P.car) ? 'They spotted the stolen car.' : 'They know your car. Vance gave everybody the plate.'); hooks.changed(); rope(); snd.play('up'); } return; }
  if (eyes && D < 230 && !P.car && P.gun !== 'fists' && !topIs('trench') && time > calmT && !bAt(P.x, P.y)) { c.spot0 = (c.spot0 || 0) + .25; if (c.spot0 > .8) { crime(18); hooks.toast('A patrol saw your gun.'); } return; }
  if (eyes && D < 190 && !P.car && P.mk && time > calmT && !bAt(P.x, P.y)) { c.spot0 = (c.spot0 || 0) + .25; if (c.spot0 === .5) hooks.toast('A patrol is looking at your mask.'); if (c.spot0 > 2.4) { crime(8); hooks.toast('They want to know who’s under the mask.'); } return; }
  c.spot0 = 0;
}
let blockT = 6;
function roadblock(dt) { // at high heat they shut the road ahead of you
  if (level() < 3 || !P.car || cars.some(c => c.block && ours(c)) || chasing() >= COPCARS[level()] || (blockT -= dt) > 0 || lastSeen > 4) return; const v = P.car, sp = hyp(v.vx, v.vy); if (sp < 120) return; blockT = 1;
  const o = onRoad(v.x, v.y, 62); if (!o) return; let e = o.e, dir = o.tx * v.vx + o.ty * v.vy >= 0 ? 1 : -1, u = (dir > 0 ? o.s : e.len - o.s) + viewR() + 220;
  for (let k = 0; k < 4 && u > e.len - armR(e, endOf(e, dir)) - 40; k++) { const n = endOf(e, dir), h = roadP(e, dir, e.len, 0); let b = null, bc = .3; for (const p of n.arms) { const c = Math.cos(p.a) * h.tx + Math.sin(p.a) * h.ty; if (p.e !== e && edgeOpen(p.e) && c > bc) { bc = c; b = p.e; } } if (!b) return; u -= e.len; dir = b.a === n.id ? 1 : -1; e = b; }
  if (u < armR(e, endOf(e, -dir)) + 40) return; const mid = roadP(e, dir, u, 0), a0 = Math.atan2(mid.ty, mid.tx); if (hyp(mid.x - P.x, mid.y - P.y) < viewR() + 130) return;
  for (const o of [-1, 1]) { const x = mid.x - mid.ty * o * 25, y = mid.y + mid.tx * o * 25; for (const q of cars) if (q !== P.car && hyp(q.x - x, q.y - y) < 50) q.gone = 1; const c = mkCar('police', x, y, a0 + Math.PI / 2 + o * .12, { cop: 1, block: 1, ai: 'cop', crew: 0, col: '#22262b', role: 0 }); if (onFoot() < COPFOOT[level()]) mkCop(x + mid.tx * 26, y + mid.ty * 26, c); }
  blockT = 40; hooks.both('Roadblock ahead.');
}
let copCarAI = () => { }, copAI = () => { }; // see cops.js
const MISS = 1.7, MISSED = [0, .24, .22, .19, .16, .13]; // seconds a cop car loses by missing your turn, and how often that happens at each heat level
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
  const pack = cars.filter(q => q.ai === 'cop' && ours(q) && q.crew && !q.block && !q.hunting && q !== rammer).sort((a, b) => a.id - b.id), n = Math.max(0, pack.indexOf(c)), gap = GAP[level()] + Math.sin(time * .8 + c.id * 40) * 8 + sp * .04 + (n % 2) * 14 + (n >> 1) * 66, lane = (n % 2 ? 1 : -1) * (pack.length > 1 ? 23 : 0), slowing = Math.max(0, (v.spWas || 0) - sp); // the gap drifts a little so it feels like a person driving
  if (ahead > 20) return { x: v.x + ca * 60 - sa * 70 * (Math.sign(-rx * sa + ry * ca) || 1), y: v.y + sa * 60 + ca * 70 * (Math.sign(-rx * sa + ry * ca) || 1), want: 90 }; // in front of you: swing wide and fall in behind
  const t = clamp(D / 420, .1, .7); let want = sp + (D - gap) * (D < gap ? 2.4 : 1.5) - slowing * 1.2; for (const q of cars) if (q !== c && q.cop) { const f = (q.x - c.x) * Math.cos(c.a) + (q.y - c.y) * Math.sin(c.a), l = Math.abs(-(q.x - c.x) * Math.sin(c.a) + (q.y - c.y) * Math.cos(c.a)); if (f > 0 && f < 75 && l < 20) want = Math.min(want, hyp(q.vx, q.vy) - 20); } // don't rear-end each other
  return { x: v.x + v.vx * t - sa * lane, y: v.y + v.vy * t + ca * lane, want: Math.max(0, want) };
}
let NOWCAR = null; // whose turn it is, so a broken car can be found
function carsTick(dt) {
  for (const c of cars) {
    NOWCAR = c; mendCar(c);
    if (!mineCar(c)) { NET.glide(c, dt); continue; } if (c.patrol) as(duo().find(q => split() && !q.dead && heatOf(root(q.cs)) > 0 && hyp(q.x - c.x, q.y - c.y) < 700) || closest(c.x, c.y), () => patrolTick(c, dt));
    if (c.knock > 0) c.knock -= dt;
    if (c.boom) { c.t -= dt; c.vx *= .94; c.vy *= .94; c.x += c.vx * dt; c.y += c.vy * dt; wallCar(c); if (R() < .15) part(c.x, c.y, 1, { v: 12, c: '#1f1d1c', r: 5, life: 1.4, grow: 9, k: 2 }); continue; }
    if (c.fire) { c.fire -= dt; part(c.x + Math.cos(c.a) * 14, c.y + Math.sin(c.a) * 14, 1, { v: 24, c: '#ff8b2e', r: 4, life: .4, grow: 4, k: 3 }); if (c.fire <= 0) { boom(c); continue; } } else if (c.hp < c.max0 * .4 && R() < .2) part(c.x + Math.cos(c.a) * 15, c.y + Math.sin(c.a) * 15, 1, { v: 12, c: '#77797a', r: 3, life: .8, grow: 8, k: 2 });
    if (c === P.car && !P.pass) drive(c, dt); else if (c.ai === 'traffic' && !(c.knock > 0)) trafficAI(c, dt); else if (c.ai === 'script') scriptCar(c, dt); else if (c.ai === 'goon') { goonAI(c, dt); drive(c, dt); } else { if (c.ai === 'cop') { if (split()) { const l = suspects(c); asCase(l.length === 1 ? l[0] : closest(c.x, c.y), c.cs, () => copCarAI(c, dt)); } else copCarAI(c, dt); } else { c.thr = 0; c.st = 0; } if (!c.rail && (c.ai || Math.abs(c.vx) + Math.abs(c.vy) > 2)) drive(c, dt); }
    const v = hyp(c.vx, c.vy);
    if (v > 60) { const run = (o, f) => { const dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy > 1100) return; const ca = Math.cos(c.a), sa = Math.sin(c.a); if (Math.abs(dx * ca + dy * sa) < c.L / 2 + 5 && Math.abs(-dx * sa + dy * ca) < c.W / 2 + 4) f(v * .55); }; for (const p of people) if (!p.dead && !(p.kind === 'cop' && c.cop)) run(p, d => { if (p.runT > time) return; p.runT = time + .5; hurt(p, d, Math.atan2(c.vy, c.vx), c === P.car); snd.play('thud', c.x, c.y); }); if (!P.car && !P.dead && P.runT !== c) run(P, d => { if (time > (P.runAt || 0)) { P.runAt = time + 1; hurtP(d * .5, 'You got run over.'); } }); }
  }
  for (const c of cars) mendCar(c); for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) carsHit(cars[i], cars[j]);
  cars = cars.filter(c => { const D = nearD(c.x, c.y); if (c === P.car || MATE && (MATES.some(q => q.car === c) || !mineCar(c))) return true; const out = c.gone || (c.boom && c.t < 0) || (!c.mine && !c.keep && !(c.trunk && c.trunk.length) && D > (c.cop && !c.patrol ? 1900 : 1250)) || (c.ai === 'traffic' && !c.keep && c.wait > 9 && D > viewR()); if (out && c.spot) c.spot.used = 0; return !out; });
  if (!NET.guest) for (const s of parkSpots) { if (s.used || !isOpenAt(s.x, s.y)) continue; const D = nearD(s.x, s.y); if (D < 1100 && D > (MATE ? Math.max(...ALL.map(viewOf)) : viewR()) * .9 || (D < 1100 && time < .5)) { s.used = 1; mkCar(s.type || randType(s.x, s.y), s.x, s.y, s.a, s.type ? { spot: s, col: '#22262b' } : { spot: s }); } }
}

/* ---------- people ---------- */
const SKIN = ['#8d5a3c', '#c99773', '#e0b48f', '#6b4329', '#a87050'], HAIR = ['#1d1714', '#3b2a1c', '#6d5236', '#8c8478', '#15151a'], SHIRT = ['#5a4b3d', '#3f4e57', '#6b5a52', '#4a5140', '#6a3f39', '#77716a', '#373a4a'];
function mkP(kind, x, y, o) { const p = Object.assign({ nid: NET.id(), cs: cur, kind, x, y, a: R() * TAU, hp: 40, walk: 0, t: 0, st: 'idle', skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), cool: 1, vis: 0 }, o); people.push(p); return p; }
const mkPed = (x, y) => mkP('ped', x, y, { d: R() * 4 | 0, shirt: shirtAt(x, y), hood: R() < .34 * (1 - sunAt(x, y)) + .5 * WX.snow, umb: R() < .34 * (1 - 1.6 * sunAt(x, y)) * (1 - WX.snow) + .4 * wxA('storm') && pick(['#2b2d31', '#5a2826', '#2f4a55']), ...fanLook() });
// regular cops only ever carry pistols. SWAT shows up at heat 5, about one in three, and they bring rifles
const mkCop = (x, y, c) => { const swat = level() >= 5 && copN % 3 === 0; return mkP('cop', x, y, { hp: swat ? 110 : 60, shirt: swat ? '#1d2126' : '#26364c', cap: '#161c26', car0: c, swat, gun: swat ? 'rifle' : 'pistol', cool: .7 }); };
function activate(b) {
  b.live = true; dogOut(b); if (b.plan === 'hall') hallFolk(b); if (b.den) { denFill(b); return; }
  for (const s of b.spawns) { if (s.dead) continue; const o = { b: b.id, sp: s, hx: s.x, hy: s.y, a: Math.PI / 2 }; if (b.op && s.k === 'h') mkP('ped', s.x, s.y, { ...o, st: 'stand', hood: false, umb: false, told: 0, shirt: pick(b.op === 'casino' || b.op === 'yacht' ? ['#1d1f24', '#7a1f3a', '#e8e4da', '#2f3f6a', '#c9a24a'] : ['#4a5a6a', '#6a5a4a', '#8f8a80']) }); else if (s.k === 'N') { if (!b.closed) mkP('clerk', s.x, s.y, o); } else if (s.k === 'h') mkP('res', s.x, s.y, o); else if (s.k === 'q') mkP('ped', s.x, s.y, Object.assign(o, { st: 'dance', shirt: pick(['#7a3b5c', '#2f6a70', '#8a6a2c', '#4a3f7a', '#8f8a80']) })); else mkP('guard', s.x, s.y, Object.assign(o, guardKit(b, s))); }
}
function resetB(b) { NET.ev('rb', b.id); b.mobT = b.mobN = 0; b.hot = b.alarm = b.trespass = b.quiet = b.hit = 0; for (const s of b.spawns) s.dead = false; for (const o of objects) if (o.b === b.id) resetO(o); for (const d of doors) if (d.b === b.id) { d.lock = d.lock0; d.sm = 0; if (d.kind === 'J') { d.open = false; for (const k of d.tiles) solid[k] = S.BARS; } if (d.down) { d.down = 0; d.open = false; d.s = 0; for (const k of d.tiles) solid[k] = S.DOOR; } } for (const [k, g] of glassAt) if (g.b === b.id) solid[k] = S.GLASS; xtAgain(b); }
function resetO(o) { o.got = false; o.dy = o.dm = 0; o.cracked = o.sm = o.gr = o.open = o.touched = o.val = 0; if (o.tile) solid[o.tile] = S.PROP; }
function buildingsTick(dt) {
  for (const b of buildings) {
    if (!b || b.tower || b.op && !(live() && b.op === jobId())) continue; const D = nearD((b.x + b.w / 2) * T, (b.y + b.h / 2) * T);
    if (!b.live && D < 760) activate(b); else if (b.live && D > 1050) { b.live = false; people = people.filter(p => p.b !== b.id); }
    if ((b.hot || b.hit) && !(b.den && gangOut(b.den - 1))) { b.quiet = D > 700 ? (b.quiet || 0) + dt : 0; if (b.quiet > 420) resetB(b); }
    if (b.alarm > 0) { b.alarm -= dt; }
  }
}
function move(p, tx, ty, sp, dt) { const a = Math.atan2(ty - p.y, tx - p.x), da = angd(p.a, a); p.a += clamp(da, -8 * dt, 8 * dt); p.x += Math.cos(a) * sp * dt; p.y += Math.sin(a) * sp * dt; p.walk += sp * dt; }
const threat = p => !P.car && !P.dead && P.gun !== 'fists' && hyp(p.x - P.x, p.y - P.y) < 190 && Math.abs(angd(P.a, Math.atan2(p.y - P.y, p.x - P.x))) < .3 && p.sees;
const calm = b => !(b && (b.hot || b.trespass || !b.open));
const chased = p => { // which player this person cares about: whoever they can see, then whoever is closer
  if (!MATE || p.kind === 'pal') return ME; if (p.kind !== 'cop' && p.kind !== 'guard' && p.kind !== 'gang') return closest(p.x, p.y); let l = ALL; if (p.kind === 'cop' && split()) { l = suspects(p); if (l.length < 2) return l[0] || closest(p.x, p.y); } if (p.tgT > time && p.tg && !p.tg.dead) return p.tg; p.tgT = time + .4;
  const w = q => q.dead ? 1e9 : hyp(q.x - p.x, q.y - p.y) + (los(p.x, p.y, q.x, q.y) ? 0 : 300) - (p.tg === q ? 60 : 0); return p.tg = l.reduce((a, b) => w(b) < w(a) ? b : a);
};
function peopleTick(dt) {
  for (const p of people) { const q = chased(p); try { if (p.kind === 'cop' && split()) asCase(q, p.cs, () => personTick(p, dt)); else as(q, () => personTick(p, dt)); } catch (e) { oops(p.kind + ' ' + (p.ev || p.role || p.st || ''), e); strikeOut(p); } } // one broken person can't stop the city
  for (const p of people) if (p.sw > 0) p.sw -= dt * 4;
  for (const p of people) for (const q of people) if (p !== q && !p.dead && !q.dead) { const dx = q.x - p.x, dy = q.y - p.y, d = dx * dx + dy * dy; if (d < 144 && d > .01) { const e = Math.sqrt(d), m = (12 - e) * .25; p.x -= dx / e * m; p.y -= dy / e * m; } }
  people = people.filter(p => !p.gone);
  for (const w of duo()) if (people.reduce((n, p) => n + (p.kind === 'ped' && !p.b && (!MATE || hyp(p.x - w.x, p.y - w.y) < 1000)), 0) < (ALL.length > 2 ? 11 : 15) && R() < dt * 5) { const a = R() * TAU, r = viewOf(w) + 40 + R() * 300, x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r, tx = x / T | 0, ty = y / T | 0; if (inMap(tx, ty) && ground[idx(tx, ty)] === G.WALK && !solid[idx(tx, ty)] && !bmap[idx(tx, ty)] && allow[idx(tx, ty)] && !(MATE && seenBy(x, y, 20))) mkPed(x, y); }
}
function personTick(p, dt) {
  const D = hyp(p.x - P.x, p.y - P.y); p.flash -= dt; if (p.dead) { p.t -= dt; p.fall = Math.min(1, p.fall + dt * 5); if (p.t < 0 || D > 900) p.gone = 1; return; }
  if (p.burn > 0) { p.burn -= dt; if ((p.bt = (p.bt || 0) - dt) < 0) { p.bt = .3; const w = p.lit && !p.lit.dead ? p.lit : P; as(w, () => hurt(p, p.role === 'boss' ? 3 : 6, p.a, 1)); if (p.dead) return; } }
  p.lt = (p.lt || R() * .15) - dt; if (p.lt < 0) { p.lt = .12; p.sees = D < 520 * fogK() && !inSmoke(P) && los(p.x, p.y, P.x, P.y); if (MATE) { const eye = q => P === q ? p.sees : hyp(p.x - q.x, p.y - q.y) < 520 * fogK() && !inSmoke(q) && los(p.x, p.y, q.x, q.y); p.eyes = [0, 0, 0, 0]; for (const q of ALL) p.eyes[q.pid || 0] = eye(q); } }
  const ox = p.x, oy = p.y, b = buildings[p.b];
  if (p.call > 0 && p.st !== 'up') { p.call -= dt; if (p.call <= 0) as(culprit(p), () => { if (b && !noPower(b)) alarm(b); else if (!holding()) { crime(14, p.at || p); hooks.both('Someone called the police.'); } }); }
  if (p.con) conAI(p, dt); else if (p.ev && evAI(p, dt, D)) { /* busy with something in the street */ } else if (p.kind === 'ped') pedAI(p, dt, D); else if (p.kind === 'clerk' || p.kind === 'res') clerkAI(p, dt, D, b); else if (p.kind === 'guard') guardAI(p, dt, D, b); else if (p.kind === 'pal') palAI(p, dt, D); else if (p.kind === 'gang') gangAI(p, dt, D); else if (p.kind === 'ally') allyAI(p, dt); else if (p.kind === 'dog') dogAI(p, dt, D, b); else copAI(p, dt, D);
  pushOut(p, 6.4, (s) => blocksWalk(s) && s !== S.DOOR); carPush(p, 5); if (hyp(p.x - ox, p.y - oy) > .1) p.moved = time;
  if (p.kind === 'ped' && D > 1000 && p.ev !== 'fight') p.gone = 1; if (p.kind === 'cop' && !p.ev && (D > 1250 || (level() === 0 && D > viewOf(P) + 80))) p.gone = 1;
}
function pedAI(p, dt, D) {
  if (p.down > 0) { p.down -= dt; if (p.down <= 0) { p.st = 'run'; p.t = 4; } return; }
  if (threat(p) && p.st !== 'run2') { p.st = 'up'; p.up = 1.2; if (!p.robbed && D < 110) { p.robT = (p.robT || 0) + dt; if (p.robT > .9) { p.robbed = 1; p.at = { x: P.x, y: P.y }; drop('cash', p.x + Math.cos(p.a) * 10, p.y + Math.sin(p.a) * 10, 15 + R() * 60 | 0); p.st = 'run2'; p.t = 9; p.call = p.told === 2 ? 0 : 3.5; p.who = P; return; } } }
  if (p.st === 'up') { p.a += angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)) * dt * 6; if ((p.up -= dt) < 0) { p.st = 'run'; p.t = 6; if (!p.told) { p.told = 1; p.call = 3; p.who = P; } } return; }
  if (p.st === 'stand') { p.a += Math.sin(time * .7 + p.hx) * dt * .8; if ((buildings[p.b] || {}).hot || jobRun().alarm) as(culprit(buildings[p.b]), () => scare(p)); return; }
  if (p.st === 'dance') { p.a += Math.sin(time * 6 + p.hx) * dt * 3; p.walk += dt * 90; p.moved = time; if (buildings[p.b].hot) as(culprit(buildings[p.b]), () => scare(p)); return; } if (p.st === 'cower') return;
  if (p.st === 'run' || p.st === 'run2') { p.t -= dt; const a = Math.atan2(p.y - P.y, p.x - P.x) + Math.sin(p.x * .05 + p.t) * .5; move(p, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, 92, dt); if (p.t < 0) p.st = p.b ? 'cower' : 'idle'; return; }
  if (p.role === 'mark') { markAI(p, dt); return; } if (p.fm && fameAI(p, dt)) return; strollAI(p, dt, D);
}
function strollAI(p, dt, D) { // walk along the sidewalk, round the corner or over the crossing, and on down the next street
  if (p.e === undefined || (p.lostT = (p.lostT || 0) - dt) < 0) { p.lostT = 6; const r = onRoad(p.x, p.y, 230, 1); if (!r) { p.e = null; } else if (p.e !== r.e.id || !p.e2) { p.e = r.e.id; const ang = r.tx * Math.cos(p.a) + r.ty * Math.sin(p.a); p.dir = ang >= 0 ? 1 : -1; p.s = p.dir > 0 ? r.s : r.e.len - r.s; const lat = -(r.tx * p.dir) * (r.y - p.y) + (r.ty * p.dir) * (r.x - p.x); p.sd = lat >= 0 ? 1 : -1; p.off = 56 + (p.nid % 5) * 3; } }
  if (p.e === null) { p.t -= dt; if (p.t < 0) { p.t = 2 + R() * 4; p.go2 = R() * TAU; } const x = p.x + Math.cos(p.go2 || 0) * 16, y = p.y + Math.sin(p.go2 || 0) * 16; if (blocksWalk(tileAt(x, y))) { p.t = 0; if (R() < .02) p.gone = D > viewR(); return; } move(p, x, y, 30, dt); return; }
  const e = edges[p.e], off = e.cut ? 8 : p.off, n = endOf(e, p.dir), end = e.len - Math.max(60, armR(e, n) || 70) + 6; let q = roadP(e, p.dir, Math.min(end, p.s + 22), off * p.sd); const d = hyp(q.x - p.x, q.y - p.y);
  if (d < 26 || p.s < end) p.s += 36 * dt * (d > 46 ? .2 : 1);
  if (p.s >= end && d < 24) { // at the corner: round it, or straight over
    const l = edges.filter(f => !f.gone && (f.a === n.id || f.b === n.id) && edgeOpen(f)).map(f => ({ f, a: Math.atan2(f.a === n.id ? f.ty[3] : -f.ty[f.n - 3], f.a === n.id ? f.tx[3] : -f.tx[f.n - 3]) })), h = Math.atan2(-roadP(e, p.dir, e.len - 24, 0).ty, -roadP(e, p.dir, e.len - 24, 0).tx), o = l.filter(q => q.f !== e).map(q => [p.sd > 0 ? (h - q.a + TAU * 2) % TAU : (q.a - h + TAU * 2) % TAU, q.f]).sort((a, b) => a[0] - b[0]); // the first one is round the corner without crossing
    const f = !o.length ? e : o[R() < .62 ? 0 : R() * o.length | 0][1]; p.dir = f === e ? -p.dir : f.a === n.id ? 1 : -1; if (f === e) p.sd = -p.sd; p.e = f.id; p.s = Math.max(60, armR(f, n) || 70) - 6; p.lostT = 20; return;
  }
  move(p, q.x, q.y, 36, dt); if (time - (p.stk || 0) > 1.4) { if (p.sx !== undefined && hyp(p.x - p.sx, p.y - p.sy) < 8) { p.off = 50 + R() * 26; if (R() < .4) p.s += 20; } p.stk = time; p.sx = p.x; p.sy = p.y; }
}
function clerkAI(p, dt, D, b) {
  if (!b.shop && (threat(p) || maskScare(p, D))) { if (p.st !== 'up') { p.st = 'up'; b.hot = 1; b.who = p.who = P; } p.up = 5; p.call = p.call || 4; }
  if (p.st === 'up') { clerkCode(p, dt, b); p.a += angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)) * Math.min(1, dt * 6); if ((p.up -= dt) < 0) { p.st = 'run'; p.call = 1.6; } return; }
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
    if (b.deep && (!b.op || b.soft && !jobRun().alarm)) { redEyes(p, dt, D, inside); return; }
    const front = Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1.05, bad = !calm(b) || P.gun !== 'fists' || P.mk;
    if (p.sees && front && inside && bad && D < 260) p.sus = (p.sus || 0) + dt * (D < 70 ? 3 : 1.25) * sneaky(b, D) * (topIs('suit') ? .6 : 1); else p.sus = Math.max(0, (p.sus || 0) - dt * .4);
    if (p.sus >= 1) { p.mad = 1; p.cool = .5; b.hot = 1; p.call = 3; b.who = p.who = P; snd.play('static'); }
    roam(p, dt, 40); return;
  }
  if (b.mob && !p.told && !(b.alarm > 0)) { p.told = 1; p.call = 3.5; p.who = P; } // he gets on the phone
  if (p.sees && D < 320 && !P.dead) { guardSee(); foeFight(p, D, dt); return; }
  if (D < 520) { const s = footStep(p); if (s) move(p, s.x, s.y, 70, dt); }
}
/* ---------- the player ---------- */
function setGun(id) { if ((id !== 'fists' && !st.carry.includes(id)) || P.gun === id) return; if (handsFull() && isLong(gunOf(id)) && id !== 'fists') { hooks.toast('You need both hands for that. Stow a bag, or drop it with G.'); return; } if (P.car && id !== 'fists' && !gunOf(id).car) { hooks.toast('Too big to use from a car.'); return; } P.gun = id; P.reload = 0; P.cool = .15; snd.play('click'); }
function reload() { const g = G0(); if (g.melee || P.reload > 0 || (st.mags[g.id] || 0) >= g.mag || !st.ammo[g.id]) return; P.reload = g.reload; snd.play('reload'); }
function aimTick(dt) { // the fast crosshair is the mouse; the slow one is where the gun points
  const z = cam.z, wx = cam.x + (mouse.x - view.w / 2) / z, wy = cam.y + (mouse.y - view.h / 2) / z; P.ma = Math.atan2(wy - P.y, wx - P.x); P.md = Math.max(18, hyp(wx - P.x, wy - P.y));
  const max = G0().turn * (P.sprint ? .75 : 1), want = clamp(angd(P.a, P.ma) * 7, -max, max); P.w = lerp(P.w, want, 1 - Math.exp(-dt * 9)); P.a += P.w * dt; P.ad = lerp(P.ad, P.md, 1 - Math.exp(-dt * 7));
}
function playerTick(dt) {
  if (P.fly) { P.cool = .2; P.hurt = Math.max(0, P.hurt - dt); P.rest = 0; flyTick(dt); return; }
  P.cool -= dt; P.flash -= dt; P.swing = Math.max(0, P.swing - dt * 4); P.hurt = Math.max(0, P.hurt - dt * 2); P.safe = (P.safe || 0) - dt; P.rest = (P.rest || 0) + dt; if (P.rest > 6 && P.hp < 75) P.hp = Math.min(75, P.hp + dt * 5);
  if (P.stun > 0) { P.vx = P.vy = 0; if (P.car && !P.pass) { P.car.thr = 0; P.car.st = 0; } aimTick(dt * .25); return; }
  const th = (TC.on || PAD.on) && !mini, ix = th ? TC.mx * TC.mv : (keys.d ? 1 : 0) - (keys.a ? 1 : 0), iy = th ? TC.my * TC.mv : (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
  if (P.car) { const c = P.car; if (!P.pass) { if (PAD.on) padDrive(c); else if (TC.on) tcDrive(c); else { c.thr = -iy; c.st = ix; c.brake = !!keys[' ']; } } P.x = c.x; P.y = c.y; P.vx = c.vx; P.vy = c.vy; }
  else {
    const n = hyp(ix, iy) || 1; P.sprint = (TC.on || PAD.on ? TC.run : keys.shift) && (ix || iy) && P.stam > .02 && !P.spent && !P.aim; P.stam = clamp(P.stam + (P.sprint ? topIs('track') ? -.14 : -.2 : .3) * dt, 0, 1); if (P.stam <= .03) P.spent = 1; if (P.stam > .35) P.spent = 0;
    const sp = (P.sprint ? 112 : TC.on || PAD.on ? 60 * clamp(TC.mag * 1.5, .3, 1) : 60) * (1 - [0, .04, .13][st.bags.length]) * (mini ? 0 : 1) * (P.aim ? .65 : 1) * (P.held && P.cuff > .06 ? .22 : 1); P.vx = lerp(P.vx || 0, ix / n * sp, Math.min(1, dt * 12)); P.vy = lerp(P.vy || 0, iy / n * sp, Math.min(1, dt * 12));
    P.x += P.vx * dt; P.y += P.vy * dt; P.walk += hyp(P.vx, P.vy) * dt; for (const p of props) if (!p.down && Math.abs(p.x - P.x) < 12 && Math.abs(p.y - P.y) < 12) { const dx = P.x - p.x, dy = P.y - p.y, d = hyp(dx, dy) || 1; if (d < 11) { P.x = p.x + dx / d * 11; P.y = p.y + dy / d * 11; } } offBlocks(P, 6.8); pushOut(P, 6.8, blocksWalk); carPush(P, 6);
  }
  aimTick(dt);
  const g = G0(); burstTick(dt, g); if (P.reload > 0 && (P.reload -= dt) <= 0) { const need = Math.min(g.mag - (st.mags[g.id] || 0), st.ammo[g.id]); st.mags[g.id] = (st.mags[g.id] || 0) + need; st.ammo[g.id] -= need; }
  if (g.spin) { const on = mouse.down && !(P.reload > 0) && st.mags[g.id] > 0; P.spun = clamp((P.spun || 0) + (on ? dt / g.spin : -dt * 1.4), 0, 1); if (on && (P.spT = (P.spT || 0) - dt) < 0) { P.spT = .09; snd.play('spin'); } } else P.spun = 0;
  const fire = mouse.down && (g.auto || mouse.hit) && !(g.spin && P.spun < 1); if (mini && mini.k === 'pick' && mouse.hit) mini.tap = 1; mouse.hit = false;
  if (fire && P.cool <= 0 && !mini) {
    if (g.melee) { if (!P.car) swing(g); }
    else if (P.reload > 0) { } else if (!(st.mags[g.id] > 0)) { P.cool = .25; snd.play('dry'); reload(); if (!st.ammo[g.id]) hooks.toast('Out of ammo. Press 1 for melee.'); }
    else { P.cool = g.rate; if (g.burst) { P.bq = g.burst - 1; P.bt = .07; } fireGun(g); }
  }
  for (const k of pickups) { k.t -= dt; if (k.k !== 'bag' && !P.car && hyp(k.x - P.x, k.y - P.y) < 15) { k.t = -1; NET.ev('px', k.id); if (k.k === 'cash') { st.cash += k.v; hooks.toast('+$' + k.v); snd.play('coin'); } else if (k.k === 'med') { P.hp = Math.min(MAXHP, P.hp + k.v); hooks.toast('Patched up'); snd.play('click'); } else { const q = P.gun !== 'fists' ? P.gun : st.carry[0] || 'pistol'; st.ammo[q] = (st.ammo[q] || 0) + k.v; hooks.toast('+' + k.v + ' ' + gunOf(q).name + ' ammo'); snd.play('click'); } } } pickups = pickups.filter(k => k.t > 0);
}

/* ---------- things you can do with E, or smash with F ---------- */
function reviveAct() { if (!MATE || P !== ME || P.car) return null; const q = MATES.find(q => q.dead && q.down > 0 && hyp(q.x - P.x, q.y - P.y) < 34); return q ? { k: 'revive', o: q, x: q.x, y: q.y, hold: 2.5, label: 'Get ' + q.name + ' up' } : null; }
function findAct() {
  if (P.dead || mini) return null; const rv = reviveAct(); if (rv) return rv; const xa = xtAct(); if (xa) return xa; const at = (p, r) => hyp(P.x - p.x, P.y - p.y) < r;
  const va = HUNT.act(); if (va) return va; const ra0 = raceAct(); if (ra0) return ra0; const sa = streetAct(); if (sa) return sa; const fa = fameAct(); if (fa) return fa; const B = buyerAt(); if (B) return sellAct(B); const ta = taleAct(); if (ta) return ta; if (canTune()) return { k: 'shop', b: { shop: 'tune' }, x: P.x, y: P.y, label: 'Upgrade this car', hold: 0 }; const ha = heistAct(); if (ha) return ha; const fu = funAct(); if (fu) return fu; const cl = world.carlots.find(l => at(l, 60)); if (cl) return { k: 'shop', b: { shop: storeOf(cl.id).look, store: cl.id }, x: P.x, y: P.y, label: 'Buy a car', hold: 0 };
  if (world.blacks.some(q => at(q, 46))) return { k: 'shop', b: { shop: 'black' }, x: P.x, y: P.y, label: 'Black market', hold: 0 };
  if (P.car) return atChop() ? { k: 'chop', x: P.x, y: P.y, label: trunkOf(P.car).length ? 'Take your bags out of the trunk first' : 'Sell this car for $' + chopVal().toLocaleString('en-US'), hold: trunkOf(P.car).length ? 0 : 1 } : null;
  const gd = geraldAct() || riderAct(); if (gd) return gd; let best = null, bd = 30; const tryIt = (x, y, o, r) => { const d = hyp(x - P.x, y - P.y); if (d < (r || bd) && (d < bd || r)) { best = Object.assign({ x, y }, o); bd = d; } };
  for (const o of objects) {
    if (o.got || Math.abs(o.x - P.x) > 40 || Math.abs(o.y - P.y) > 40) continue; const b = buildings[o.b];
    if (b.home || b.safe) continue; if (!los(P.x, P.y, o.x, o.y, isOpaque)) continue;
    const L = lootOf(o); tryIt(o.x, o.y, { k: 'loot', o, b, L, mash: 1, pick: o.t === 'C' && !o.cracked && !b.cq && hasIt('cutter') ? 'cut the glass quietly' + leftOf1('cutter') : 0 });
  }
  for (const d of doors) if (d.lock && !d.xm && !d.shut && !d.open && d.kind !== 'J' && Math.abs(d.x - P.x) < d.w / 2 + 16 && Math.abs(d.y - P.y) < d.h / 2 + 16) { if (buildings[d.b].op && 'VK'.includes(d.kind)) best = { k: 'no', x: d.x, y: d.y, label: d.kind === 'K' ? 'It needs a card' : 'It won’t open by hand', hold: 0 }; else if (d.kind === 'V') best = { k: 'no', x: d.x, y: d.y, label: Object.values(SITES).some(z => z && z.b && z.b.id === d.b && JOBS[z.id].hm <= st.hm) ? 'The vault. You need a plan for this, talk to Gerald' : 'A vault. That’s a bigger job than you’re ready for', hold: 0 }; else best = { k: 'door', o: d, x: d.x, y: d.y, mash: 1, pick: hasIt('picks') ? 'pick it quietly' + leftOf1('picks') : 0 }; bd = 5; }
  for (const b of near.buildings) if (b.spot && at(b.spot, 34)) {
    if (b.home) { if (b.home - 1 <= st.hm) best = { k: 'shop', b, x: b.spot.x, y: b.spot.y, label: 'Home menu', hold: 0 }; }
    else if (b.hot && !b.safe) best = { k: 'no', x: b.spot.x, y: b.spot.y, label: 'They won’t deal with you right now', hold: 0 };
    else if (P.mk) best = { k: 'mask', b, x: b.spot.x, y: b.spot.y, label: 'Take your mask off first', hold: 0 };
    else if (b.shop === 'wear') best = { k: 'shop', b, x: b.spot.x, y: b.spot.y, label: 'Buy clothes', hold: 0 };
    else best = b.shop === 'pawn' ? sellAct(world.buyers[0]) : { k: 'shop', b, x: b.spot.x, y: b.spot.y, label: b.shop === 'guns' ? 'Buy guns' : 'Buy tools', hold: 0 };
  }
  return safeAct() || best || trunkAct();
}
const atChop = () => world.chop && hyp(P.x - world.chop.x, P.y - world.chop.y) < 60 && P.car && !P.car.mine, chopVal = () => Math.round((P.car.val || 60) * (1 - P.car.dent * .6) / 10) * 10;
let holdT = 0, holdK = null;
function actTick(dt) {
  if (mini) return miniTick(dt); act = findAct(); const key = act && (act.o || act.k); if (key !== holdK) { holdK = key; holdT = 0; }
  if (!act) return; const down = keys.e && !keys.eUsed;
  if (act.mash) { Object.assign(act, smashInfo(act)); if (act.pick) { if (down) { holdT += dt; if (holdT >= PICKTIME) { holdT = 0; keys.eUsed = 1; altDo(act); } } else holdT = Math.max(0, holdT - dt * 2); act.p = holdT / PICKTIME; return; } if (down && act.k === 'loot' && act.L.pick && !act.o.open) { keys.eUsed = 1; smashTap(); return; } if (down) { keys.eUsed = 1; hooks.toast('Tap F for that.'); } return; }
  if (!act.hold) { if (down) { keys.eUsed = 1; if (act.k === 'trunk') hooks.trunk(act.c); else if (act.k === 'gerald') hooks.gerald(); else if (act.k === 'heist') heistDo(act); else if (act.k === 'tale') taleDo(act); else if (act.k === 'street') streetDo(act); else if (act.k === 'fame') fameDo(act); else if (act.k === 'fun') funDo(act); else if (act.k === 'race') raceTalk(); else if (act.k === 'xt') xtDo(act); else if (act.k === 'vance') HUNT.do(act); else if (act.k === 'mask') maskTap(); else if (act.k === 'shop') hooks.shop(act.b.shop, '', act.b.store); else hooks.toast(act.label); } return; }
  if (down) {
    holdT += dt; if (act.k === 'revive' && time - (act.o.helpT || -9) > .3) { act.o.helpT = time; NET.to(act.o, 'rh'); } if (holdT >= act.hold) { holdT = 0; keys.eUsed = 0; finish(act); }
  } else holdT = Math.max(0, holdT - dt * 2); act.p = holdT / act.hold;
}
function b_seen(b) { if (split() && b.who && b.who !== P && b.hot && !b.who.dead && heatOf(root(b.who.cs)) > 0) joinCase(P, b.who.cs); b.hot = 1; b.who = P; for (const p of people) if (p.b === b.id && !p.dead && seen(p)) { if (p.kind === 'guard') p.mad = 1; else scare(p); } }
function finish(a) {
  if (a.k === 'revive') { keys.eUsed = 1; NET.to(a.o, 'rv', ME.pid || 0); snd.play('up'); return; }
  if (a.k === 'heist') { heistDo(a); return; } if (a.k === 'tale') { keys.eUsed = 1; taleDo(a); return; } if (a.k === 'street') { keys.eUsed = 1; streetDo(a); return; } if (a.k === 'vance') { keys.eUsed = 1; HUNT.do(a); return; } if (a.k === 'xt') { keys.eUsed = 1; xtDo(a); return; } if (a.k === 'stow') { stowBags(a.c); return; }
  if (a.k === 'bag') { if (st.bags.length < BAGS) { st.bags.push(a.o.bag); a.o.t = -1; NET.ev('px', a.o.id); if (handsFull() && isLong(G0())) P.gun = 'fists'; snd.play('click'); hooks.changed(); } return; }
  if (a.k === 'chop') { const v = chopVal(), c = P.car; exitCar(true); cars.splice(cars.indexOf(c), 1); st.cash += v; hooks.toast('+$' + v + ' for the car'); snd.play('cash'); hooks.changed(); return; }
}
function miniTick(dt) { // safe dial: hit F while the needle is in the red
  const m = mini; if (m.k === 'fish') { fishTick(dt, m); return; } if (m.k === 'pick') { pickTick(dt, m); return; } if (m.k === 'lift') { liftTick(dt, m); return; } if (m.k === 'code') { codeTick(dt, m); return; } if (hyp(m.o.x - P.x, m.o.y - P.y) > 40 || keys.escape) { mini = null; return; }
  m.p += m.d * dt * (.85 + m.hits * .3); if (m.p > 1) { m.p = 1; m.d = -1; } if (m.p < 0) { m.p = 0; m.d = 1; } m.f = Math.max(0, (m.f || 0) - dt * 3);
  if (m.tap || (keys.e && !keys.eUsed)) { m.tap = 0; keys.eUsed = 1; if (Math.abs(m.p - m.z) < m.w) { m.hits++; m.f = 1; m.good = 1; snd.play('up'); m.z = .15 + R() * .7; if (m.hits >= (m.need || 3)) { mini = null; if (m.vault) { openVault(); return; } m.o.open = 1; NET.obj(m.o); snd.play('door'); hooks.toast('It’s open. Tap F to clean it out.'); } } else { m.hits = Math.max(0, m.hits - 1); m.f = 1; m.good = 0; snd.play('thud'); noise(P.x, P.y, 130); } }
}
/* ---------- one step of everything ---------- */
let louNews = () => { }; // Late Lou hears about what you did
let cTurn = false, fT = 0, cT = 0, sT = 0, huntT = 0;
function step(dt) {
  time += dt; st.played += dt; st.clock = (st.clock + dt / 45) % 24;
  if (NET.guest) { lastSeen += dt; NET.guestStep(dt); return; }
  safe('ways to you', () => eachCase(() => fieldTick(dt))); stepRest(dt);
}
function fieldTick(dt) { // the maps cops follow to get to you
  lastSeen += dt;
  if ((fT -= dt) < 0) { fT = .3; if (heat > 0 || people.some(p => p.mad && !p.dead)) footField(); } if ((cT -= dt) < 0 && heat > 0) { cT = .45; if (cTurn = !cTurn) { carField(carF, lk.x, lk.y); return; } const o = cutOff(); carField(carG, o.ix, o.iy); }
}
const townTick = dt => { safe('buyers', buyersTick); safe('hideouts', () => turfTick(dt)); safe('bowling balls', () => ballsTick(dt)); safe('heist', () => { heistTick(dt); OOPS.ev = 0; }, () => { if ((OOPS.ev = (OOPS.ev || 0) + 1) === 40 && !live()) { EV.on = EV.T = null; EV.next = 90; streetReset(); } }); };
function fxTick(dt) {
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } parts = parts.filter(p => p.t < p.life);
  for (const d of decals) d.t = (d.t || 0) + dt; decals = decals.filter(d => d.t < 45);
}
function stepRest(dt) {
  for (const q of duo()) if (q.car) { const k = q.car, w = hyp(k.vx, k.vy); k.spWas = (k.spWas === undefined ? w : k.spWas) + (w - (k.spWas || 0)) * Math.min(1, dt * 5); } // lets the cops behind you see you brake
  if (!P.dead) { safe('you', () => { playerTick(dt); gateTick(dt); }); if (mode === 'play') safe('things to use', () => actTick(dt)); if (mode !== 'play' && !NET.live) return; } if (MATE) safe('friends', () => NET.mateStep(dt)); safe('buildings', () => buildingsTick(dt)); safe('crew', palsTick); safe('the red door', () => redHost(dt)); safe('doors', () => doorsTick(dt)); safe('people', () => peopleTick(dt)); if (!P.dead) safe('cuffs', () => cuffTick(dt));
  safe('cars', () => carsTick(dt), () => strikeOut(NOWCAR)); if (P.car) { P.x = P.car.x; P.y = P.car.y; } safe('bullets', () => bulletsTick(dt), () => bullets.shift()); safe('bags', () => bagsTick(dt)); safe('gangs', gangsTick); townTick(dt); safe('store tricks', () => xtTick(dt)); checkUp();
  safe('police', () => eachCase(() => wantedTick(dt)));
  safe('traffic', () => { for (const q of duo()) if (!deepAt(q)) as(q, () => { const by = c => !MATE || hyp(c.x - q.x, c.y - q.y) < 1300; if (heat === 0 && !holding() && R() < dt * .5 && cars.filter(c => c.patrol && by(c)).length < 2) spawnTraffic('patrol'); if (cars.reduce((n, c) => n + (c.ai === 'traffic' && !c.patrol && by(c)), 0) < (RACE.on ? 4 : ALL.length > 2 ? 9 : 13) && R() < dt * 4) spawnTraffic(); }); });
  safe('scenery', () => sceneryTick(dt)); safe('GPS', () => gpsTick(dt));
  safe('sparks', () => fxTick(dt), () => { parts = []; });
  if (heat === 0 && (sT += dt) > 12) { sT = 0; save(); }
}
function wantedTick(dt) { // one manhunt. Heat only drops while nobody can see you
  slipAway();
  if (heat > 0 && !unseen && lastSeen > 0 && lastSeen < 1.1) { lk.x = lost.x = mark.x; lk.y = lost.y = mark.y; } // they saw which way you turned
  if (heat > 0 && unseen && (respond > 0 || onWay > 0)) { lk.x = lost.x; lk.y = lost.y; huntT = 2; } else if (heat > 0 && lastSeen > 4 && (huntT -= dt) < 0) { huntT = 3.5; const r = unseen ? 30 + R() * 110 : Math.min(620, 160 + lastSeen * 26), a = R() < .6 && lost.va !== undefined ? lost.va + (R() - .5) * 2 : R() * TAU; lk.x = clamp(lost.x + Math.cos(a) * r, 300, MW * T - 300); lk.y = clamp(lost.y + Math.sin(a) * r, 300, MH * T - 300); } // then they search block by block
  if (heat > 0 && lastSeen > (unseen ? 10 : 4.5) / lieK()) { heat = Math.max(0, heat - dt * lieK() * ((buildings[bAt(mark.x, mark.y)] || {}).home ? 9 : 5)); if (heat === 0) { hooks.both(unseen ? 'They gave up looking.' : 'You lost them. They forgot all about you.'); forget(); hooks.changed(); } }
  heatTick(dt); if (!deepAt(mark) && (copT -= dt) < 0 && heat > 0 && respond <= (unseen ? 3.6 : 3.1) && chasing() < COPCARS[level()] && lastSeen < (unseen ? 9 : 4) && as(mark, () => spawnTraffic(true))) copT = 5;
  if (!deepAt(mark)) as(mark, () => { roadblock(dt); ramTick(dt); });
}

/* ---------- GPS ---------- */
let gps = { pts: [], len: 0 }, gpsT = 0, gpsPick = 0, gpsHold = null, gpsEnd = 0, myPin = null; // T cycles through these; the last one is off. gpsHold: the place it's set to, whatever its spot in the list. gpsEnd: how long "You're here" stays up
const GPSTO = () => { const l = []; for (const m of marks()) { const k = l.findIndex(q => q.l === m.l && q.pal === m.pal); if (k < 0) l.push(m); else if (hyp(m.x - P.x, m.y - P.y) < hyp(l[k].x - P.x, l[k].y - P.y)) l[k] = m; } return [...l, null]; }, // the nearest one of each kind
  gpsSet = i => { gpsHold = null; gpsPick = i; gpsT = gpsEnd = 0; };
function gpsKeep() { // places come and go, so find the one it's set to again. Gives back that place, or nothing when it's off
  const l = GPSTO(), off = l.length - 1, h = gpsHold, find = f => l.findIndex(m => m && f(m)); if (h) {
    let k = h.off || h.job && !live() ? off : h.job ? find(m => m.job) : h.pin ? find(m => m.pin) : h.pal ? find(m => m.pal === h.pal) : find(m => m.l === h.l && m.su === h.su);
    if (k < 0 && h.su) { k = find(m => m.su === h.su); if (k < 0) k = find(m => m.job || m.su); } // that part's done, so on to the next one
    if (k < 0 && h.job) { gpsPick = off; return null; } gpsPick = k < 0 ? off : k; } // in a heist it waits for the next thing to do
  gpsPick = gpsPick < 0 ? off : gpsPick % l.length; const m = l[gpsPick]; gpsHold = !m ? { off: 1 } : m.job && live() ? { job: 1 } : { l: m.l, su: m.su, pal: m.pal, pin: m.pin }; return m;
}
const gpsThere = (o, B) => { // close, in or right up against the building, or on the street out front
    const d = hyp(o.x - P.x, o.y - P.y); if (d < 130) return true; const b = buildings[bAt(o.x, o.y)]; if (b && hyp(Math.max(b.x * T - P.x, 0, P.x - (b.x + b.w) * T), Math.max(b.y * T - P.y, 0, P.y - (b.y + b.h) * T)) < 64) return true;
    return hyp(B.x - P.x, B.y - P.y) < 100 && (B.d < 310 || ground[(o.y / T | 0) * MW + (o.x / T | 0)] === G.WATER); },
  gpsDone = o => { if (o.pin) myPin = null; gpsSet(GPSTO().length - 1); gpsT = .3; gpsEnd = time + 2.6; gps = { pts: [], len: 0 }; };
function edgePts(e, s0, s1) { const o = [], n = Math.max(1, Math.round(Math.abs(s1 - s0) / 48)); for (let i = 0; i <= n; i++) o.push(edgeAt(e, lerp(s0, s1, i / n))); return o; }
function gpsTick(dt) {
  if ((gpsT -= dt) > 0) return; gpsT = .3; if (deepAt(P)) { gps = { pts: [], len: 0 }; return; } if (myPin && mode === 'play' && hyp(myPin.x - P.x, myPin.y - P.y) < 130) { const o = gpsKeep(); if (o && o.pin) gpsDone(o); else myPin = null; }
  if (raceGps()) return; const o = gpsKeep(); if (!o || !P.car && o.job && lvAt(P)) { gps = { pts: [], len: 0 }; return; }
  const A = onRoad(P.x, P.y), B = onRoad(o.x, o.y), pts = [{ x: P.x, y: P.y }], turns = []; if (mode === 'play' && !(o.su || o.pal || o.job && live()) && gpsThere(o, B)) { gpsDone(o); return; } // you made it, so it turns off
  if (A.e === B.e) pts.push(...edgePts(A.e, A.s, B.s)); else { // shortest way over the junctions
    const N = nodes.length, D = new Float64Array(N).fill(1e9), F = new Array(N).fill(null), done = new Uint8Array(N), back = s => P.car && hyp(P.car.vx, P.car.vy) > 40 && (A.tx * P.car.vx + A.ty * P.car.vy) * s < 0 ? 260 : 0; D[A.e.a] = A.s + back(-1); D[A.e.b] = A.e.len - A.s + back(1);
    for (;;) { let b = -1; for (let q = 0; q < N; q++) if (!done[q] && D[q] < 1e9 && (b < 0 || D[q] < D[b])) b = q; if (b < 0) break; done[b] = 1; for (const p of nodes[b].arms) if (edgeOpen(p.e)) { const q = p.e.a === b ? p.e.b : p.e.a, w = D[b] + p.e.len + 30; if (w < D[q]) { D[q] = w; F[q] = [b, p.e]; } } }
    const a1 = D[B.e.a] + B.s, b1 = D[B.e.b] + B.e.len - B.s, way = []; let q = a1 < b1 ? B.e.a : B.e.b; const last = q; while (F[q]) { way.unshift([F[q][1], F[q][0], q]); q = F[q][0]; }
    pts.push(...edgePts(A.e, A.s, q === A.e.a ? 0 : A.e.len)); for (const [e, a] of way) { turns.push(pts.length - 1); pts.push(...edgePts(e, e.a === a ? 0 : e.len, e.a === a ? e.len : 0).slice(1)); } turns.push(pts.length - 1); pts.push(...edgePts(B.e, last === B.e.a ? 0 : B.e.len, B.s).slice(1));
  }
  pts.push({ x: o.x, y: o.y }); let len = 0; for (let i = 1; i < pts.length; i++) len += hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let turn = null, run = 0; for (let i = 1; i < pts.length - 1; i++) { run += hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); if (!turns.includes(i) || run < 40) continue; const a = pts[Math.max(0, i - 3)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 3)], q = angd(Math.atan2(b.y - a.y, b.x - a.x), Math.atan2(c.y - b.y, c.x - b.x)); if (Math.abs(q) > .62) { turn = { d: run, s: Math.sign(q) }; break; } } // only junctions count as a turn, not bends in the road
  gps = { pts, len, turn, o }; if (len < 700) gpsT = .1;
}
