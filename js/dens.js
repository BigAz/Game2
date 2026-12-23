// REDLINE - gang hideouts. Each gang has one, with guards out front, a stash inside and a boss in the back room.
// What you know lives in the save as st.dens[g]: { f: found it, n: times you've cleaned it out, out: when they're back (in seconds played) }.
'use strict';
const DENOUT = 1200; // how long a gang stays gone after you drop its boss
const BOSSES = [{ hp: 235, gun: 'fang', shirt: '#6d1f1a', cap: '#d8d2c2', skin: '#c99773' }, { hp: 360, gun: 'harpoon', shirt: '#1f5f68', cap: '#e8e4d8', skin: '#8d5a3c' }, { hp: 480, gun: 'pin', shirt: '#4d2f6b', cap: '#1b1622', skin: '#e0b48f' }];
const DENKIT = [{ G: ['bat', 'std', 'bat'], g: 'std' }, { G: ['std', 'bat'], g: 'shield' }, { G: ['rush', 'bat', 'std'], g: 'shield' }];
const denOf = g => (st.dens && st.dens[g]) || {}, gangOut = g => denOf(g).out > st.played, setDen = (g, o) => { st.dens = { ...(st.dens || {}), [g]: { ...denOf(g), ...o } }; }, bossHp = g => BOSSES[g].hp * (1 + .2 * Math.min(4, denOf(g).n || 0));
const denYard = (x, y) => [...world.dens, ...world.mobs].some(b => x > (b.x - 4) * T && x < (b.x + 26) * T && y > (b.y - 7) * T && y < (b.y + 24) * T);
const denMad = p => p.kind === 'gang' && p.mad && !p.dead;

/* ---------- who's inside ---------- */
function denFill(b) { // called when somebody gets close
  const g = b.den - 1; if (gangOut(g)) { if (!b.shut) { b.shut = 1; for (const o of objects) if (o.b === b.id && !o.got) { o.got = true; NET.obj(o); } } return; } // they're gone, and so is their stuff
  let n = 0; for (const s of b.spawns) {
    const i = s.k === 'G' ? n++ : 0; if (s.dead || (s.k === 'G' && g === 0 && !s.out && i % 3 === 2)) continue; const o = { b: b.id, den: g + 1, sp: s, hx: s.x, hy: s.y, a: Math.PI / 2, out: s.out || 0 };
    if (s.k === 'B') { const B = BOSSES[g]; mkP('gang', s.x, s.y, { ...o, role: 'boss', gun: B.gun, hp: bossHp(g), shirt: B.shirt, cap: B.cap, skin: B.skin, name: GANGS[g].boss }); continue; }
    const role = s.out ? ['std', 'bat'][i & 1] : s.k === 'g' ? DENKIT[g].g : DENKIT[g].G[i % DENKIT[g].G.length], k = ROLES[role]; mkP('gang', s.x, s.y, { ...o, role, gun: k.gun, hp: k.hp - 15 + g * 12 + Math.min(4, denOf(g).n || 0) * 8, shirt: pick(['#33302e', '#3a3a40', '#4a4138']), cap: GANGS[g].c });
  }
}

/* ---------- before they notice you ---------- */
function denCalm(p, dt, D, b) {
  const to = Math.atan2(P.y - p.y, P.x - p.x), front = Math.abs(angd(p.a, to)) < 1.15, inside = bAt(P.x, P.y) === b.id && !P.dead;
  if (threat(p) && front) { riled(p, 'He’s got a gun!'); return; }
  const pal = people.some(q => q !== p && q.den === p.den && denMad(q) && hyp(q.x - p.x, q.y - p.y) < 180 && los(q.x, q.y, p.x, p.y)); // somebody next to them is already fighting
  if (pal || (inside && p.sees && D < 260 && (front || D < 40))) p.sus = (p.sus || 0) + dt * (pal ? 2.4 : D < 90 ? 3 : 1.5); else p.sus = Math.max(0, (p.sus || 0) - dt * .5);
  if (p.sus >= 1) { p.sus = 0; riled(p, pal ? '' : p.role === 'boss' ? 'Who let you in here?' : pick(['Who’s that?', 'Hey! Wrong house!', 'Intruder!'])); return; }
  if (p.out) loiter(p, dt, D, b.front.x, b.front.y + 90); else roam(p, dt, p.role === 'boss' ? 26 : 34);
}

/* ---------- the bosses ---------- */
function bossFight(p, D, dt) {
  const g = p.den - 1, to = Math.atan2(P.y - p.y, P.x - p.x), turn = v => p.a += clamp(angd(p.a, to), -v * dt, v * dt), step = (a, v) => { const x = p.x + Math.cos(a) * 15, y = p.y + Math.sin(a) * 15; if (blocksWalk(tileAt(x, y))) { p.side = -(p.side || 1); return; } p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; p.walk += v * dt; }, aimed = Math.abs(angd(p.a, to)) < .2;
  p.side = p.side || 1; if ((p.flip = (p.flip || 1.5) - dt) < 0) { p.flip = 1.2 + R() * 1.4; p.side = -p.side; } p.big = (p.big === undefined ? [2.2, 2.2, .4][g] : p.big) - dt;
  if (g === 0) { // Fang: three quick shots, then he lowers his head and charges. Get him to hit a wall
    if (p.wind > 0) { turn(2.6); if ((p.wind -= dt) <= 0) { p.wind = 0; p.dash = .8; snd.play('swing', p.x, p.y); } return; }
    if (p.big < 0 && D > 46 && D < 280 && los(p.x, p.y, P.x, P.y, blocksWalk)) { p.big = 5 + R() * 2; p.wind = .65; bossSay(p, 'Here I come!'); return; }
    turn(4.6); step(to + p.side * (D > 150 ? .8 : D < 95 ? 2.5 : 1.6), 60); p.cool -= dt; if (p.cool < 0 && aimed) { p.vol = (p.vol || 3) - 1; p.cool = p.vol > 0 ? .19 : 1.35; shoot(p, p.a + (R() - .5) * .12, 0, 11, 1); p.muz = .05; snd.play('revolver', p.x, p.y); } return;
  }
  if (g === 1) { // Riptide: rapid fire, and now and then one big harpoon. Watch the laser. He calls for help when he's hurt
    if (!p.called && p.hp < bossHp(g) * .5) { p.called = 1; bossSay(p, 'Get in here!'); const b = buildings[p.b], d = b.back; for (const s of [-1, 1]) mkP('gang', d.x + s * 11, b.y * T - 14, { b: b.id, den: g + 1, role: 'rush', gun: 'smg', hp: 70, hx: d.x, hy: d.y + 30, shirt: '#33302e', cap: GANGS[g].c, mad: 1, madT: time + 20 }); }
    if (p.aim > 0) { turn(1.5); if ((p.aim -= dt) <= 0) { p.aim = 0; p.cool = .8; shoot(p, p.a, { far: 1.6 }, 38, 1); p.muz = .06; snd.play('twang', p.x, p.y); } return; }
    if (p.big < 0 && aimed) { p.big = 4.2 + R() * 1.6; p.aim = 1.05; snd.play('click', p.x, p.y); return; } turn(4.2); p.cool -= dt; if (p.cool < 0 && aimed) { p.vol = (p.vol || 5) - 1; p.cool = p.vol > 0 ? .1 : 1.25; shoot(p, to + (R() - .5) * .19, 0, 7, 1); p.muz = .05; snd.play('smg', p.x, p.y); } step(to + p.side * (D > 170 ? .7 : D < 80 ? 2.3 : 1.5), 68); return;
  }
  if (p.wind > 0) { turn(p.ball ? 2 : 3.4); if ((p.wind -= dt) <= 0) { p.wind = 0; p.sw = 1; p.cool = .9; snd.play('swing', p.x, p.y); if (p.ball) rollBall(p); else if (D < 38 && !P.dead) { if (P.car) hurtCar(P.car, 9, 1); else hitPlayer(30, 'The Kingpin bowled you over.'); snd.play('thud', p.x, p.y); } } return; } // Kingpin: rolls bowling balls that bounce off walls, and swings a giant pin up close
  turn(5); p.cool -= dt; if (D < 32) { if (p.cool < 0) { p.ball = 0; p.wind = .5; } return; } step(to, D > 200 ? 78 : 54); if (p.big < 0 && D > 48 && aimed) { p.big = 2.5; p.ball = 1; p.wind = .55; }
}
const bossSay = (p, s) => { floatText(p.x, p.y - 16, s, '#ffb09a'); floats[floats.length - 1].slow = 1; NET.ev('bs0', p.nid, s); };
function bossDash(p, dt) { // running flat out in one direction
  p.dash -= dt; const c = Math.cos(p.a), s = Math.sin(p.a), v = 285 * dt; p.x += c * v; p.y += s * v; p.walk += v; if (R() < .5) part(p.x - c * 10, p.y - s * 10, 1, { v: 20, c: '#6f675b', r: 2.4, life: .4, grow: 5, k: 2 });
  for (const q of duo()) if (!q.dead && !q.car && hyp(q.x - p.x, q.y - p.y) < 20) { as(q, () => hitPlayer(30, 'Fang ran you down.')); p.dash = 0; p.cool = 1; snd.play('thud', p.x, p.y); return; }
  if (blocksWalk(tileAt(p.x + c * 15, p.y + s * 15))) { p.dash = 0; p.down = 1.9; snd.play('crash', p.x, p.y); cam.shake = Math.max(cam.shake, 5); part(p.x + c * 14, p.y + s * 14, 12, { v: 90, a: p.a + Math.PI, arc: 2.4, c: '#b9b2a2', r: 1.8, life: .5, k: 1 }); bossSay(p, 'Ow!'); }
}
/* bowling balls: each device moves its own copy and checks its own player */
let balls = [];
function rollBall(p) { const b = { x: p.x + Math.cos(p.a) * 16, y: p.y + Math.sin(p.a) * 16, vx: Math.cos(p.a) * 240, vy: Math.sin(p.a) * 240, t: 2.6, n: 0, r: 0 }; balls.push(b); snd.play('thud', p.x, p.y); NET.ev('ba', Math.round(b.x), Math.round(b.y), +p.a.toFixed(3)); }
function ballsTick(dt) {
  for (const b of balls) {
    b.t -= dt; b.r += dt * 9; for (let k = 0; k < 3; k++) { const u = b.x + b.vx * dt / 3, v = b.y + b.vy * dt / 3, hx = blocksWalk(tileAt(u + Math.sign(b.vx) * 5, b.y)), hy = blocksWalk(tileAt(b.x, v + Math.sign(b.vy) * 5)); if (hx) b.vx = -b.vx; else b.x = u; if (hy) b.vy = -b.vy; else b.y = v; if ((hx || hy) && ++b.n > 4) b.t = 0; else if (hx || hy) SFX('thud', b.x, b.y); }
    if (!ME.dead && !ME.car && hyp(ME.x - b.x, ME.y - b.y) < 13) { b.t = 0; hurtP(24, 'A bowling ball took you out.'); cam.shake = Math.max(cam.shake, 6); }
  } balls = balls.filter(b => b.t > 0);
}

/* ---------- finding them, and winning ---------- */
function findDen(g) { if (!denOf(g).f) setDen(g, { f: 1 }); }
function denDown(p) { // the boss is down: the whole gang leaves for a while
  const g = p.den - 1, W = WORTH[g]; setDen(g, { f: 1, n: (denOf(g).n || 0) + 1, out: st.played + DENOUT }); buildings[p.b].shut = 1; for (const h of world.hangs) if (h.g === g) h.cd = 0; for (let i = 0; i < 4; i++) drop('cash', p.x + (R() - .5) * 44, p.y + (R() - .5) * 44, Math.round((70 + R() * 50) * W));
}
let knew = {}; const denKnow = () => { knew = JSON.parse(JSON.stringify(st.dens || {})); balls = []; for (const b of world.dens) b.shut = 0; };
function denWatch() { // runs on both devices, so both of you hear about it
  for (const b of world.dens) {
    const g = b.den - 1, N = GANGS[g], d = denOf(g), k = knew[g] || {}, F = b.front; if (!d.f && F && isOpenAt(F.x, F.y) && hyp(F.x - ME.x, F.y - ME.y) < 330) findDen(g); const e = denOf(g);
    if (e.f && !k.f) { snd.play('up'); gpsT = 0; if (hyp(F.x - ME.x, F.y - ME.y) < 420) hooks.toast('You found the ' + N.name + ' hideout.'); else hooks.tip('One of them had an address in his pocket. The ' + N.name + ' hideout is on your map now.'); if (!st.tips.den) { st.tips.den = 1; hooks.tip('Take a hideout slow. Hit them from behind before they see you, or shoot quiet. Drop the boss and the whole gang leaves for a while.'); } hooks.changed(); }
    if ((e.n || 0) > (k.n || 0)) { snd.play('win'); hooks.toast(N.boss + ' is down. ' + N.name + ' is gone for a while. Take what you want.'); if (!k.n) denPrize(g); louNews('den' + g); gpsT = 0; hooks.changed(); save(); }
    knew[g] = { ...e }; if (NET.guest) continue; if (gangOut(g)) b.shut = 1; else if (b.shut && !b.live && nearD(F.x, F.y) > 800) { b.shut = 0; resetB(b); }
  }
}
function denPrize(g) { // the first time, you get the boss's own weapon
  const id = GANGS[g].prize; if (id === 'pin') { st.tools.pin = 1; st.mel = 'pin'; hooks.tip('You got the Kingpin’s pin. It’s in your melee now. Press 1 to swing it.'); return; }
  const q = gunOf(id); st.mags[id] = q.mag; st.ammo[id] = (st.ammo[id] || 0) + q.ammo; const on = gainGun(id); hooks.tip('You got ' + (g ? 'Riptide’s harpoon gun. It goes through people, quietly.' : 'Fang’s revolver. Fast, and it hits hard.') + (on ? '' : ' It’s in storage at home, your hands are full.') + ' The gun shop sells ammo for it.');
}
function lockerGrab(last) { // a gun locker: ammo for what you're carrying, and a vest at the bottom
  const l = st.carry.length ? st.carry : ['pistol']; for (const id of l) { const q = gunOf(id), n = Math.max(1, Math.round(q.ammo * (last ? .5 : .3))); st.ammo[id] = (st.ammo[id] || 0) + n; } hooks.toast(last && st.armor < 100 ? 'Ammo, and a fresh vest' : 'Ammo for your guns'); if (last) st.armor = 100; snd.play('reload');
}
const denMarks = pt => { for (const b of world.dens) if (denOf(b.den - 1).f && !gangOut(b.den - 1)) pt({ x: b.front.x, y: b.front.y + 26 }, GANGS[b.den - 1].l, GANGS[b.den - 1].name + ' hideout'); };
function denRows(line, done) { // the list in the home menu
  GANGS.forEach((N, g) => { const d = denOf(g), a = AREANAME[g], open = g <= openTier(); line(N.name, !open ? 'They run ' + a + '. Not open yet.' : gangOut(g) ? 'Gone for now. Their spots in ' + a + ' are empty.' : d.f ? 'Their hideout in ' + a + ' is on your map.' + (d.n ? ' ' + N.boss + ' is back, and tougher.' : ' ' + N.boss + ' runs it.') : 'They have a hideout somewhere in ' + a + '. Beat one of their street crews and you’ll find out where.', gangOut(g) ? done('Back in ' + Math.max(1, Math.ceil((d.out - st.played) / 60)) + ' min') : d.n ? done('Beaten ' + (d.n > 1 ? d.n + ' times' : 'once')) : '', open ? {} : { dim: 1 }); });
}

/* ---------- drawing ---------- */
function gangTag(c, g, s) { // spray paint: a fang, a wave or a bowling pin
  c.save(); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = GANGS[g].l; c.lineWidth = 3.4;
  if (g === 0) { for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 4, -13); c.quadraticCurveTo(k * 12, -16, k * 19, -12); c.quadraticCurveTo(k * 17, 5, k * 9, 16); c.quadraticCurveTo(k * 7, 0, k * 4, -13); c.closePath(); c.stroke(); } c.beginPath(); c.moveTo(-24, -16); c.quadraticCurveTo(0, -24, 24, -16); c.stroke(); }
  else if (g === 1) for (const k of [-10, 1, 12]) { c.beginPath(); c.moveTo(-24, k + 3); for (let i = 0; i < 3; i++) c.bezierCurveTo(-24 + i * 16 + 4, k - 9, -24 + i * 16 + 12, k - 9, -24 + i * 16 + 16, k + 3); c.stroke(); }
  else { for (const [x, y, q] of [[-15, 3, .8], [15, 3, .8], [0, 0, 1.1]]) { c.save(); c.translate(x, y); c.scale(q, q); c.beginPath(); c.moveTo(-4, -8); c.bezierCurveTo(-7, -20, 7, -20, 4, -8); c.bezierCurveTo(4, -3, 9, 2, 8, 9); c.lineTo(5, 17); c.lineTo(-5, 17); c.lineTo(-8, 9); c.bezierCurveTo(-9, 2, -4, -3, -4, -8); c.closePath(); c.stroke(); c.restore(); } }
  c.restore();
}
function denRoof(b, x, w, h) { // their name across the roof, so you know whose place it is
  const g = b.den - 1; x.save(); x.translate(w / 2, h * .42); x.rotate(-.05); x.globalAlpha = .82; x.shadowColor = GANGS[g].c; x.shadowBlur = 9; gangTag(x, g, 2.1); x.font = '800 italic 34px "Saira Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.fillStyle = GANGS[g].l; x.fillText(GANGS[g].name.toUpperCase(), 0, 78); x.shadowBlur = 0; x.globalAlpha = .5; x.fillStyle = GANGS[g].l; for (const [a, c] of [[-62, 84], [-20, 86], [31, 84], [58, 85]]) x.fillRect(a, c, 1.6, 8 + Math.abs(a) % 13); x.restore();
}
function drawDens(on) {
  if (titleish()) return; for (const h of world.hangs) if (on(h.x, h.y, 70) && isOpenAt(h.x, h.y)) { g.save(); g.translate(h.x + 8, h.y + 34); g.rotate(-.12); g.globalAlpha = .34; gangTag(g, h.g, 1); g.restore(); }
  for (const p of people) if (p.role === 'boss' && !p.dead && p.vis > .1 && p.wind > 0 && p.gun !== 'harpoon') { // about to charge, roll or swing
    if (p.gun === 'pin' && hyp(p.x - P.x, p.y - P.y) < 48) { g.fillStyle = `rgba(255,70,50,${.16 + .1 * Math.sin(blink * 22)})`; g.strokeStyle = 'rgba(255,90,70,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, 38, 0, TAU); g.fill(); g.stroke(); continue; }
    const L = p.gun === 'fang' ? 230 : 190, a = p.a, d = ray(p.x, p.y, Math.cos(a), Math.sin(a), L, blocksWalk), w = p.gun === 'fang' ? 12 : 6; g.save(); g.translate(p.x, p.y); g.rotate(a); g.fillStyle = `rgba(255,70,50,${.16 + .1 * Math.sin(blink * 22)})`; g.fillRect(10, -w, Math.max(0, d - 10), w * 2); g.strokeStyle = 'rgba(255,90,70,.6)'; g.lineWidth = 1; g.strokeRect(10, -w, Math.max(0, d - 10), w * 2); g.restore(); }
  for (const p of people) if (p.role === 'boss' && p.down > 0 && !p.dead && p.vis > .1) for (let i = 0; i < 4; i++) { const a = blink * 5 + i * TAU / 4; g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(p.x + Math.cos(a) * 11, p.y - 15 + Math.sin(a) * 4, 1.7, 0, TAU); g.fill(); }
  for (const b of balls) if (on(b.x, b.y, 12)) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(b.x + 2, b.y + 3, 7, 5.4, 0, 0, TAU); g.fill(); g.fillStyle = '#5b2f86'; g.beginPath(); g.arc(b.x, b.y, 6.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(b.x - 2, b.y - 2.4, 2, 0, TAU); g.fill(); g.fillStyle = '#150b20'; for (const [u, v] of [[0, -2.4], [2.2, .4], [-1.6, .8]]) { const c = Math.cos(b.r), s = Math.sin(b.r); g.beginPath(); g.arc(b.x + u * c - v * s, b.y + u * s + v * c, .95, 0, TAU); g.fill(); } }
}
function denHud(F) { // the boss's health across the top
  const p = people.find(p => p.role === 'boss' && !p.dead && p.mad && hyp(p.x - P.x, p.y - P.y) < 560); if (!p) return; const G0 = (buildings[p.b] || {}).den - 1; if (!(G0 >= 0)) return; const w = Math.min(340, view.w * .27), x = view.w / 2 - w / 2, y = NET.live ? 80 : 70, k = clamp(p.hp / bossHp(G0), 0, 1); p.bar = p.bar === undefined ? k : lerp(p.bar, k, .08);
  g.textAlign = 'center'; tx2(GANGS[G0].boss + ', ' + GANGS[G0].name + ' boss', view.w / 2, y - 8, F(21), '#f3ead4'); g.fillStyle = 'rgba(14,13,16,.85)'; g.fillRect(x - 3, y - 3, w + 6, 16); g.fillStyle = 'rgba(243,234,212,.55)'; g.fillRect(x, y, w * p.bar, 10); g.fillStyle = GANGS[G0].l; g.fillRect(x, y, w * k, 10);
}
