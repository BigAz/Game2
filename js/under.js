// REDLINE - what's under the city. The prison called Redline, the door nobody talks about, and the radio station.
// Redline sits below a different building in every save. Nothing in the game ever tells you which one: you work it out.
'use strict';
const TINOK = { shirt: '#c86a2a', hair: '#1d1714', skin: '#c99773' }, KEVINK = { shirt: '#7d8a94', hair: '#5a4632', skin: '#e0b48f' }, LOUK = { shirt: '#4a2f3a', hair: '#8c8478', skin: '#a87050', cap: '#2b2d31' };
const RL = { s: 0, al: 0, key: 0, t: 0, n: 0, seen: 0, yell: 3, here: 0 }; // s: 0 he's in his cell, 1 he's with you downstairs, 2 you're both back on the street
const markOf = (b, c) => { for (let y = 0; y < b.h; y++) { const x = (b.rows[y] || '').indexOf(c); if (x >= 0) return { x: (b.x + x + .5) * T, y: (b.y + y + .5) * T }; } return null; }, marksOf = (b, c) => { const o = []; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.rows[y][x] === c) o.push({ x: (b.x + x + .5) * T, y: (b.y + y + .5) * T }); return o; };
const deepAt = q => q.y > CITYH * T, inRed = q => bAt(q.x, q.y) === world.red.id, inStudio = q => bAt(q.x, q.y) === world.studio.id;

/* ---------- the doors ---------- */
const distOf = b => districtAt(Math.floor((b.x + b.w / 2 - MX - 3) / PITCH), Math.floor((b.y + b.h / 2 - MX - 3) / PITCH));
function doorSpots(b) { // places along a plain stretch of outside wall, with a clear way to the sidewalk
  const o = []; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = dx ? b.h : b.w; if (n < 6) continue;
    for (const f of [0, 1, -1, 2, -2, 3, -3]) { const m = (n >> 1) + f; if (m < 2 || m > n - 3) continue; const x0 = dx ? dx > 0 ? b.x + b.w : b.x - 1 : b.x + m, y0 = dx ? b.y + m : dy > 0 ? b.y + b.h : b.y - 1; let ok = true, k = 0; for (let a = -1; a <= 1; a++) if (solid0[idx(x0 - dx + (dx ? 0 : a), y0 - dy + (dx ? a : 0))] !== S.WALL) ok = false;
      for (; ok && k < 16; k++) { const x = x0 + dx * k, y = y0 + dy * k; for (let a = -1; a <= 1; a++) { const q = idx(x + (dx ? 0 : a), y + (dx ? a : 0)); if (solid0[q] || bmap[q] || ground[q] === G.ROAD || ground[q] === G.WATER) ok = false; } if (ground[idx(x, y)] === G.WALK && k > 1) break; }
      if (ok && k < 16) { o.push({ b, x: (x0 + .5) * T, y: (y0 + .5) * T, dx, dy, r: Math.atan2(dy, dx) - Math.PI / 2, len: (k + 1.5) * T }); break; } } } return o;
}
world.radio = buildings.filter(b => b && b.tower && !b.street && !b.plain && distOf(b) === 'The Flats' && b.w * b.h >= 40).sort((a, b) => b.w * b.h - a.w * a.h).map(b => doorSpots(b)[0]).find(Boolean); world.radio.b.name = 'Redeye 88.1'; world.radio.b.radio = 1;
let RSITE = null;
function site() { // decided by the save, so it's never in the same place twice, and everybody has the same one online
  if (RSITE && RSITE.seed === st.seed) return RSITE; const l0 = {}; for (const b of buildings) { if (!b || b.street || b.home || b.shop || b.job || b.den || b.mob || b.safe || b.radio || b.deep || b.plain || ['jewelry', 'bank', 'museum', 'laundry', 'hideout', 'club', 'mansion'].includes(b.plan)) continue; const d = distOf(b); if (!DIST.includes(d)) continue; const o = doorSpots(b).filter(q => world.homes.every(h => hyp(q.x - h.park.x, q.y - h.park.y) > 420) && hyp(q.x - world.radio.x, q.y - world.radio.y) > 300); if (o.length) (l0[d] = l0[d] || []).push(o[mixN(st.seed || 1, b.id) % o.length]); }
  const D = DIST.filter(d => l0[d] && l0[d].length > 2), d = D[mixN(st.seed || 1, 4242) % D.length], q = l0[d][mixN(st.seed || 1, 4243) % l0[d].length]; return RSITE = { ...q, d, n: D.map(d => l0[d].length), seed: st.seed };
}
const tinoCell = () => { const l = marksOf(world.red, '4'); return l[mixN(st.seed || 1, 77) % l.length]; }, cellDoor = c => doors.filter(d => d.b === world.red.id && d.kind === 'J').sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y))[0];
function underReset() { Object.assign(RL, { s: 0, al: 0, key: 0, t: 0, n: 0, seen: 0, yell: 3, here: 0, late: 0, done: 0, up: 0, all: 0, out: 0, who: null, lift: 0, y1: 0, lost: 0 }); TL.fade = 0; TL.scene = null; }
const tellRL = () => { if (NET.live) NET.all('rl', { s: RL.s, al: RL.al, all: RL.all, key: RL.key }); };
function takeRL(m) { // from the other device
  if (m.home) { homeScene(); return; } if (m.back) { redBack(1); return; } if (m.s === 1 && !RL.s) outCell(m.all, 1); if (m.al && !RL.al) RL.al = 1; RL.key = Math.max(RL.key, m.key || 0); if (m.s === 2 && RL.s < 2) RL.who = NET.from || MATE; RL.s = Math.max(RL.s, m.s || 0); hooks.changed();
}
function warp(q, words, a = Math.PI / 2) { if (ME.car) return; ME.x = q.x; ME.y = q.y; ME.vx = ME.vy = 0; ME.a = ME.w = a; cam.x = ME.x; cam.y = ME.y; cam.z = 2.6 * view.s; near.t = 1e9; TL.fade = 1.9; TL.fadeS = words; snd.play('lift'); hooks.changed(); }

/* ---------- things to press ---------- */
function underAct() {
  if (P.car) return null; const at = (q, r) => q && hyp(q.x - P.x, q.y - P.y) < r, t = tale(), one = (w, q, hold, label) => ({ k: 'tale', w, x: q.x, y: q.y, hold, label });
  if (!deepAt(P)) {
    const s = site(), r = world.radio; if (redOpen() && at(s, 30)) return t.out ? one('no', s, 0, 'It’s empty down there now') : hunted() ? one('no', s, 0, 'Lose the cops first') : one('down', s, 1.3, 'Use the card and the code');
    if (at(r, 30)) return !t.solved ? one('no', r, 0, 'The radio station. It’s locked, and he’s on the air') : hunted() ? one('no', r, 0, 'Lose the cops first') : one('studio', r, .7, kevin() ? 'Go inside' : 'Go up and see Lou'); return null;
  }
  if (inStudio(P)) { if (at(markOf(world.studio, '1'), 26)) return one('leave', markOf(world.studio, '1'), .5, 'Leave'); const c = markOf(world.studio, '5'); if (!deadAir() && at(c, 40)) return one(kevin() ? 'kevin' : 'lou', c, 0, kevin() ? 'Talk to Kevin' : 'Talk to Lou'); return null; }
  if (!inRed(P)) return null; const L = markOf(world.red, '1'), sw = markOf(world.red, '2'); if (at(L, 28)) return one('up', L, .8, RL.s ? 'Take the elevator up' : 'Leave without him'); if (at(sw, 30) && !RL.s) return one('open', sw, 1.6, 'Open every cell'); if (RL.s) return null;
  const w = !RL.key && wardenHere(); if (w && at(w, 27)) return Math.abs(angd(w.a, Math.atan2(P.y - w.y, P.x - w.x))) > 1.250 ? one('key', w, .9, 'Take the key off his belt') : one('no', w, 0, 'He’s looking right at you');
  const d = doors.find(d => d.b === world.red.id && d.kind === 'J' && d.lock && at(d, 26)); if (!d) return null; if (d !== cellDoor(tinoCell())) return one('no', d, 0, 'Not him. Keep looking'); return RL.key ? one('cell', d, 1.1, 'Let Tino out') : one('no', d, 0, 'Locked. The warden has the key, or find the switch');
}
function underDo(a) {
  const w = a.w; if (w === 'no') { hooks.toast(a.label); snd.play('click'); if (!deepAt(ME) && redOpen() && !tale().door && hyp(site().x - ME.x, site().y - ME.y) < 40) { tale().door = 1; save(); } return; }
  if (w === 'down') { if (st.bags.length) { hooks.toast('Put your bags away first. You’ll need your hands.'); return; } tale().door = 1; hooks.others('went down into Redline.'); warp(markOf(world.red, '1'), codeText(), 0); hooks.stage('Redline', 'He’s in one of these cells'); P.gun = 'fists'; msgs.push(['Tip', 'You came in with a card, so they think you work here. Walk, and keep your hands empty.']); return; }
  if (w === 'key') { RL.key = 1; snd.play('grab'); hooks.toast('Got it. Now find Tino’s cell.'); hooks.others('got the key to the cells.'); tellRL(); hooks.changed(); return; } if (w === 'up') { goUp(); return; } if (w === 'open') { outCell(1); return; } if (w === 'cell') { outCell(0); return; }
  if (w === 'studio') { warp(markOf(world.studio, '1'), '', -Math.PI / 2); return; } if (w === 'leave') { warp({ x: world.radio.x + world.radio.dx * 10, y: world.radio.y + world.radio.dy * 10 }, ''); return; }
  if (w === 'kevin') { cards([['Kevin', KEVIN_HI]], () => setMode('play')); return; } if (w === 'lou') louTalk();
}

/* ---------- inside Redline ---------- */
function outCell(loud, told) { // his door opens. With the switch, so does everybody else's
  if (RL.s) return; RL.s = 1; RL.who = told ? NET.from || MATE : ME; if (loud) RL.all = 1; const cell = tinoCell(), D = cellDoor(cell); for (const d of doors) if (d.b === world.red.id && d.kind === 'J' && (loud || d === D)) { d.lock = 0; d.open = true; for (const k of d.tiles) solid[k] = S.OPEN; }
  snd.play(loud ? 'alarm' : 'door'); people = people.filter(p => p.buyer !== 'tino'); if (!NET.guest) mkTino(cell.x, cell.y); if (loud) wakeRed(); msgs.length = 0; msgT = Math.min(msgT, .01); msgs.push(['Tino', TINO_OUT.out]); if (!told) tellRL(); hooks.changed();
}
const mkTino = (x, y) => mkP('ally', x, y, { ...TINOK, name: 'Tino', gun: 'pistol', dmg: 24, hp: 999, cool: .6, tino: 1 });
function wakeRed() { if (RL.al) return; RL.al = 1; RL.t = 0; RL.n = 0; const b = world.red; b.alarm = 1e9; b.hot = 1; for (const p of people) if (p.b === b.id && p.kind === 'guard') p.mad = 1; hooks.both('The whole place is awake.'); tellRL(); }
function redEyes(p, dt, D, inside) { // the red card gets you in, so they think you work here. Until you run, pull a gun, stand too close, or walk by with a prisoner
  const front = Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1.050, gun = P.gun !== 'fists', out = RL.s > 0, k = !p.sees || !front || !inside ? 0 : gun ? D < 260 ? D < 80 ? 3 : 1.400 : 0 : out ? D < 230 ? D < 70 ? 1.800 : .550 : 0 : P.sprint && D < 200 ? .7 : D < 34 ? .4 : 0;
  p.sus = k ? (p.sus || 0) + dt * k : Math.max(0, (p.sus || 0) - dt * .35); if (p.sus >= 1) { p.mad = 1; p.cool = .6; p.call = 2.500; p.who = P; snd.play('gasp'); } roam(p, dt, 40);
}
const wardenHere = () => people.find(p => p.kind === 'guard' && p.sp && p.sp.k === 'B' && p.b === world.red.id && !p.dead && !p.mad);
function deepAlarm(b) { if (b === world.red) wakeRed(); else b.alarm = 0; }
function redHost(dt) { // the host runs the guards, the other prisoners and Tino
  const b = world.red, near0 = duo().some(q => !q.dead && inRed(q)); if (near0) RL.here = 1;
  if (near0 && b.live && !b.cons) { b.cons = 1; const mine = tinoCell(); for (const c of marksOf(b, '4')) if (hyp(c.x - mine.x, c.y - mine.y) > 8 && !RL.al) mkP('ped', c.x, c.y, { b: b.id, con: 1, told: 1, st: 'dance', shirt: '#c86a2a', hood: 0, umb: false, cool: R() * 2 }); }
  if (near0 && !RL.key && b.spawns.some(s => s.k === 'B' && s.dead)) { RL.key = 1; hooks.both('The warden had the key to the cells.'); tellRL(); }
  if (RL.al && near0) { RL.t += dt; if (RL.n < 3 && RL.t > [18, 45, 78][RL.n]) { RL.n++; const l = marksOf(b, '2').concat([[38, 27], [40, 6], [22, 26]].map(([x, y]) => ({ x: (b.x + x) * T, y: (b.y + y) * T }))).filter(q => duo().every(w => w.dead || hyp(w.x - q.x, w.y - q.y) > 210 && !los(w.x, w.y, q.x, q.y))), q = l[R() * l.length | 0]; if (q) for (let i = 0; i < 3; i++) { const s = { k: 'G', x: q.x, y: q.y, dead: false }; mkP('guard', q.x - 10 + i * 10, q.y + (i % 2) * 9, { b: b.id, sp: s, hx: q.x, hy: q.y, ...guardKit(b, s), mad: 1 }); } } }
  if (RL.s && !tale().out) { // Tino keeps up with whoever is closest, and gets in the car with you
    let p = people.find(p => p.tino && !p.gone); const q = duo().filter(q => !q.dead && !q.car && (RL.s === 2) !== deepAt(q)).sort((a, c) => p ? hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y) : 0)[0]; if (p && q && (deepAt(p) !== deepAt(q) || hyp(p.x - q.x, p.y - q.y) > 700)) { p.gone = 1; people = people.filter(z => z !== p); p = null; } const w = RL.who && !RL.who.dead ? RL.who : q; if (!p && w && !w.car && (RL.s === 2) !== deepAt(w)) mkTino(w.x - Math.cos(w.a) * 16, w.y - Math.sin(w.a) * 16);
  } else if (people.some(p => p.tino)) people = people.filter(p => !p.tino);
  if (RL.s === 2 && !tale().out) { // home is where the one he's with lives. Whoever he's walking next to, or whose car he got into
    const p = people.find(p => p.tino && !p.gone); if (p) RL.who = duo().filter(q => !q.dead).sort((x, y) => hyp(x.x - p.x, x.y - p.y) - hyp(y.x - p.x, y.y - p.y))[0]; const q = RL.who; RL.out = (RL.out || 0) + dt;
    if (q && !q.dead && RL.out > 5 && !as(q, hunted) && world.homes.slice(0, st.hm + 1).some(h => hyp(h.spot.x - q.x, h.spot.y - q.y) < 150 || hyp(h.park.x - q.x, h.park.y - q.y) < 90)) { if (NET.live) NET.all('rl', { home: 1 }); homeScene(); }
  }
  if (!near0 && RL.here && !duo().some(q => !q.dead && deepAt(q))) { RL.here = 0; b.cons = 0; if (RL.s < 2) redBack(); else resetB(b); }
  if (RL.s && duo().every(q => q.dead)) redBack();
}
function redBack(told) { // it didn't work out. He's back in there, and so is everybody else
  const had = RL.s; if (!RL.done) underReset(); resetB(world.red); world.red.cons = 0; people = people.filter(p => p.b !== world.red.id && !p.tino && p.buyer !== 'tino'); world.red.live = false; if (had && !tale().out) hooks.toast('They put Tino back in his cell.'); if (!told && NET.live) NET.all('rl', { back: 1 }); hooks.changed();
}
function conAI(p, dt) { // the other prisoners: once the doors open, they want out, and they've got opinions about the guards
  if (!RL.al) return; const b = world.red, g = people.find(q => q.kind === 'guard' && q.b === b.id && !q.dead && hyp(q.x - p.x, q.y - p.y) < 60); p.cool -= dt;
  if (g) { if (hyp(g.x - p.x, g.y - p.y) > 15) move(p, g.x, g.y, 96, dt); else if (p.cool <= 0) { p.cool = .8 + R() * .5; p.sw = 1; p.a = Math.atan2(g.y - p.y, g.x - p.x); g.down = Math.max(g.down || 0, .9); snd.play('hit', p.x, p.y); hurt(g, 9, p.a, false); } return; }
  const L = markOf(b, '1'); if (hyp(L.x - p.x, L.y - p.y) < 26) { p.gone = 1; return; } if ((p.pt = (p.pt || 0) - dt) <= 0) { p.pt = .3 + R() * .1; p.nx = insidePath(p, L.x, L.y, b); } if (p.nx) move(p, p.nx.x, p.nx.y, 92, dt);
}
function goUp() {
  const s = site(), was = RL.s; if (was === 1 && !NET.guest) { const p = people.find(p => p.tino); if (p && hyp(p.x - ME.x, p.y - ME.y) > 190) { hooks.toast('Wait for Tino.'); return; } }
  warp({ x: s.x + s.dx * 8, y: s.y + s.dy * 8 }, 'Up'); if (!was) return; if (RL.s < 2) RL.who = ME; RL.s = 2; RL.up = 5; tellRL(); msgs.length = 0; msgs.push(['Tino', TINO_OUT.air], ['Tino', TINO_OUT.here]); if (RL.al) { crime(100); heat = Math.max(heat, 62); } else RL.late = 14; hooks.stage('Take him home', 'Get Tino to your place');
}
function lastMission() { // you have everything. Only now does the place exist: a door somewhere, a red line on the ground, and radios that go dead near it
  TL.open = true; if (tale().out) return; if (!tale().calls.where) TL.next = Math.min(TL.next, st.played + 18); snd.play('go'); hooks.stage('Redline', 'The last job. Find the door and get Tino out'); msgs.push(['Gerald', TINO_OUT.start]); wallMap.k = ''; hooks.changed(); save();
}
function underTick(dt) { // once a frame, on both devices
  if (TL.scene) sceneTick(dt); const t = tale(); if (redOpen() && !TL.open && !live() && !hunted() && !ME.dead && quietNow()) lastMission(); if (redOpen() && !t.door && !ME.car && !deepAt(ME) && hyp(site().x - ME.x, site().y - ME.y) < 46) { t.door = 1; if (!t.out) hooks.toast(hasClue('line') ? 'A red line, and it goes right under this door.' : 'Somebody painted a red line on the ground here. It goes right under this door.'); if (!t.out) hooks.others('found a door with a red line going under it.'); save(); } if (RL.late > 0 && (RL.late -= dt) <= 0 && RL.s === 2) { hooks.toast('They found the empty cell.'); NET.all('to', 'They found the empty cell.'); crime(80); }
  const red = inRed(ME), stu = inStudio(ME); if (red !== TL.red) { TL.red = red; if (!red && !live()) snd.score(0); hooks.changed(); } if (red && !live()) snd.score(RL.al ? 3 : 1);
  if (red && !RL.s && !t.out) { const c = tinoCell(), D = hyp(c.x - ME.x, c.y - ME.y); if (!people.some(p => p.buyer === 'tino')) mkP('pal', c.x, c.y, { buyer: 'tino', name: 'Tino', hx: c.x, hy: c.y, ...TINOK }); if (D < 330 && (RL.yell -= dt) < 0) { RL.yell = 6; floatText(c.x, c.y - 14, TINO_OUT.yell[RL.al], '#ffd9a0'); floats[floats.length - 1].slow = 1; if (!RL.y1) { RL.y1 = 1; snd.say(TINO_OUT.yell[RL.al]); } } if (D < 62 && !RL.seen) { RL.seen = 1; msgs.push(['Tino', TINO_OUT.found]); } } else if (people.some(p => p.buyer === 'tino')) people = people.filter(p => p.buyer !== 'tino');
  if (red && RL.s === 1 && !RL.lift && hyp(markOf(world.red, '1').x - ME.x, markOf(world.red, '1').y - ME.y) < 190) { RL.lift = 1; msgs.push(['Tino', TINO_OUT.lift]); }
  const who = stu ? kevin() ? deadAir() ? '' : 'Kevin' : 'Late Lou' : '', now = people.find(p => p.buyer === 'dj'); if (now && now.name !== who) people = people.filter(p => p.buyer !== 'dj'); if (who && !(now && now.name === who)) { const c = markOf(world.studio, '5'); mkP('pal', c.x + 9, c.y, { buyer: 'dj', name: who, hx: c.x + 9, hy: c.y, a: 0, ...(who === 'Kevin' ? KEVINK : LOUK) }); }
  if (RL.up > 0) RL.up -= dt;
}
const redGoal = () => tale().out ? null : inRed(ME) ? ['Redline', RL.s ? 'Get Tino to the elevator.' : RL.key ? 'You have the key. Find Tino’s cell.' : 'Find Tino. The warden has a key on his belt. There’s also a switch that opens every cell, but everybody will hear it.'] : RL.s === 2 ? ['Take Tino home', hunted() ? 'Lose the cops first.' : 'Any place you own will do.'] : null;

/* ---------- he's home ---------- */
function homeScene() {
  const t = tale(); if (t.out) return; RL.done = 1; t.out = 1; t.outT = st.played; t.loud = RL.all ? 2 : RL.al; const q = TINO_OUT.end[t.end || (t.solved ? 'know' : '')]; talkReset(); people = people.filter(p => !p.tino); louNews('free'); save(); snd.play('win'); snd.score(0); RL.s = 3; palKey = '';
  cards([['Tino', TINO_OUT.home[0]], ['Tino', TINO_OUT.home[1]], ['Tino', q], ['Gerald', TINO_OUT.gerald]], () => paper(PAPER_OUT.head, [PAPER_OUT.quiet, PAPER_OUT.shots, PAPER_OUT.loud][t.loud], () => { setMode('play'); hooks.stage('Tino’s home', 'The city’s still yours'); if (VOICE[TINO_OUT.nar]) snd.say(TINO_OUT.nar); hooks.tip('Tino’s out front with Gerald and the crew. Ask him to ride along. He’ll come on the bank job now, too.'); hooks.changed(); }));
}
function paper(head, sub, then) { // the last front page, and how it all went
  const el = $('payday'), n = nickName(), t = tale(), row = (a, b) => `<li><span>${a}</span><b>${b}</b></li>`, stars = Object.values(st.did || {}).reduce((q, d) => q + (d.s || 0), 0), gangs = Object.values(st.dens || {}).filter(d => d.n).length; el.classList.add('solo');
  el.innerHTML = `<article class="paper"><header><b>The Inner City Post</b><span>Morning edition</span><span>50 cents</span></header><h2>${esc(head)}</h2><h3>${esc(sub)}</h3>${mugshot(n, 0)}<div class="cols"><i></i><i></i><i></i></div></article><section class="count"><h2>The end</h2><ul>${row('Played for', playedFor(st.played))}${row('They call you', n || 'Nothing yet')}${row('Big scores', '5 of 5')}${row('Stars', stars + ' of 15')}${row('Gangs beaten', gangs + ' of 3')}${row('In the safe', usd(st.stash.cash))}${row('The snitch', t.solved ? { go: 'You let him go', scare: 'Scared out of town', work: 'Works for you', kill: 'Dead' }[t.end] || 'You know. He doesn’t' : 'Still out there')}${row('Redline', t.loud === 2 ? 'Empty' : 'Short one man')}</ul><button class="go" id="payok">Keep playing</button></section>`;
  setMode('payday', 'payday'); snd.play('win'); TL.paper = () => { TL.paper = null; el.classList.remove('solo'); then(); }; $('payok').onclick = () => TL.paper && TL.paper();
}

/* ---------- the man on the radio ---------- */
function louTalk() {
  const t = tale(); if (t.end) { cards([['Late Lou', LOU_AFTER[t.end]]], () => setMode('play')); return; } const first = !t.metLou; t.metLou = 1; cards((first ? LOU_ENDS.meet : LOU_ENDS.again).map(s => ['Late Lou', s]), () => { setMode('choice', 'choice'); $('clist').innerHTML = ['go', 'scare', 'work', 'kill'].map(k => `<button data-end="${k}" class="${k === 'kill' ? 'bad' : ''}"><b>${LOU_ENDS[k].b}</b><span>${LOU_ENDS[k].t}</span></button>`).join('') + '<button data-end=""><b>Walk out</b><span>Decide some other time, or never.</span></button>'; $('cwho').innerHTML = faceOf('Late Lou'); $('clist').firstElementChild.focus({ preventScroll: true }); });
}
function louPick(k) {
  if (!k) { setMode('play'); return; } const t = tale(); if (t.end) { setMode('play'); return; }
  cards(LOU_ENDS[k].l.map(s => ['Late Lou', s]), () => { setMode('play'); if (k === 'kill') { TL.scene = { t: 0 }; return; } louDone(k); });
}
function sceneTick(dt) { // the screen goes black before anything happens
  const q = TL.scene; q.t += dt; TL.fade = 1.2; TL.fadeS = ''; if (q.t > 1.1 && !q.a) { q.a = 1; snd.play('revolver'); } if (q.t > 3.2) { TL.scene = null; TL.fade = 2.4; TL.fadeS = 'The radio goes quiet.'; louDone('kill'); }
}
function louDone(k) {
  const t = tale(); t.end = k; t.endT = st.played; rq.length = 0; if (k === 'scare') { st.stash.cash += 25000; hooks.toast('$25,000 from behind the gold record. It’s in your safe.'); } hooks.others({ go: 'let Late Lou go.', scare: 'ran Late Lou out of town.', work: 'put Late Lou to work for you.', kill: 'killed Late Lou.' }[k]); people = people.filter(p => p.buyer !== 'dj'); addClue('card', 'From Lou'); TL.last = 's'; save(); hooks.changed();
}
