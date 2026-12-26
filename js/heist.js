// REDLINE - Gerald's big scores, the part they all share: where things are in the building, looking around, the alarm, your crew and the money.
// The job lives in the save as st.job: { id, s: stage, p: setups done, f: what you've spotted, way: 'quiet' or 'loud', run: how the night is going }.
// Stages: prep (getting ready), ready (go see Gerald), live (the night itself), done. What each job is lives in scores.js, the setups in setups.js, the nights in night.js.
'use strict';
const GRACE = { quiet: 25, loud: 45 }; // how long cops take once the alarm goes off
const SITES = {}, jobId = () => (st.job && JOBS[st.job.id] ? st.job.id : 'jewel'), jobNow = () => JOBS[jobId()], didOf = id => (st.did && st.did[id]) || {};
const H = { id: '', b: null, cams: [], box: null, back: null, front: null, vault: null, t: 0, seen: 0, prog: 0, sus: 0, ban: 0, on: null, was: '', away: 0, ph: -1, pt: 0, mul: 1, snap: null, pics: {} };
const useSite = () => { const q = SITES[jobId()]; if (q && H.site !== q) Object.assign(H, { safe: null, inner: null, star: null, drain: null, b: null, cams: [], box: null, back: null, front: null, vault: null }, q, { site: q }); };
const job = () => { useSite(); return st.job && st.job.s ? st.job : null; }, live = b => !!st.job && st.job.s === 'live' && (b === undefined || !!b && (b === (SITES[jobId()] || H).b || b.op === jobId() || b.side === jobId())), jobRun = () => (st.job && st.job.run) || {}, setJob = o => { st.job = { ...(st.job || {}), ...o }; hooks.changed(); }, setRun = o => setJob({ run: { ...jobRun(), ...o } });
const mergeRun = (a, b) => { const o = { ...a }; for (const k in b) o[k] = k[1] === '_' && k[0] === 'm' ? (a[k] || 0) | (b[k] || 0) : Array.isArray(b[k]) ? [0, 1, 2, 3].map(i => (a[k] || [])[i] || b[k][i] || 0) : typeof b[k] === 'number' ? Math.max(a[k] || 0, b[k]) : b[k]; return o; }; // one night for everybody: whatever any of you did counts
const crewWith = j => jobNow().solo ? undefined : st.crew.map(crewOf).filter(c => c.job === j).sort((a, b) => b.price - a.price)[0], hackT = () => { const c = crewWith('Hacker'); return c ? c.id === 'ines' ? 70 : 40 : 0; }, perk = id => !!((st.job && st.job.p) || {})[id];

function setupSite(id) { // work out where the cameras, the alarm box and the doors are in this floor plan
  const b = buildings.find(q => q && q.name === JOBS[id].place), Z = { id, b }; if (!b) return null; Z.cx = (b.x + b.w / 2) * T; Z.cy = (b.y + b.h / 2) * T; const mine = doors.filter(d => d.b === b.id), inside = k => bmap[k] === b.id, F = new Set(), seed = (st.seed || 1) + (didOf(id).n || 0) * 97;
  Z.front = mine.find(d => d.kind !== 'V' && (d.y / T | 0) === b.y + b.h - 1); Z.back = mine.find(d => d.kind === 'L' && (d.y / T | 0) === b.y); Z.vault = mine.find(d => d.kind === 'V');
  const flood = (k0, set, pass) => { const Q = [k0]; set.add(k0); while (Q.length) { const k = Q.pop(); for (const d of [1, -1, MW, -MW]) { const n = k + d; if (set.has(n) || !inside(n) || !(solid0[n] === S.NONE || pass && solid0[n] === S.DOOR && doorAt.get(n).kind === 'D')) continue; set.add(n); Q.push(n); } } return set; };
  flood(Z.front.tiles[0] - MW, F, true); const V = new Set(); { const x = b.score || Z.back, k = idx(x.x / T | 0, x.y / T | 0); for (let j = -2; j <= 2 && !V.size; j++) for (let i = -2; i <= 2; i++) if (inside(k + i + j * MW) && solid0[k + i + j * MW] === S.NONE) { flood(k + i + j * MW, V); break; } }
  const B = []; for (let y = 1; y < b.h - 1; y++) for (let x = 1; x < b.w - 1; x++) { const k = idx(b.x + x, b.y + y); if (solid0[k] === S.NONE && !F.has(k) && !V.has(k)) B.push(k); }
  const wall = k => [1, -1, MW, -MW].find(d => solid0[k + d] === S.WALL), good = l => [...l].filter(k => solid0[k] === S.NONE && wall(k) !== undefined && ![1, -1, MW, -MW].some(d => solid0[k + d] === S.DOOR || solid0[k + d] === S.VAULT)), pos = k => { const d = wall(k); return { x: (k % MW + .5) * T + (d === 1 ? 6 : d === -1 ? -6 : 0), y: ((k / MW | 0) + .5) * T + (d === MW ? 6 : d === -MW ? -6 : 0) }; };
  const mid = l => { let x = 0, y = 0; for (const k of l) { x += k % MW; y += k / MW | 0; } return { x: (x / l.length + .5) * T, y: (y / l.length + .5) * T }; }, fl = good(F), far = [fl[mixN(seed, 3) % fl.length]]; while (far.length < JOBS[id].cams + 1) far.push(fl.reduce((m, k) => { const d = Math.min(...far.map(q => hyp(q % MW - k % MW, (q / MW | 0) - (k / MW | 0)))); return d > m[1] ? [k, d] : m; }, [fl[0], -1])[0]);
  const c0 = mid([...F]), face = (p, c) => Math.atan2(c.y - p.y, c.x - p.x); Z.cams = far.slice(0, JOBS[id].cams).map(pos); Z.box = pos(far[JOBS[id].cams]); const bl = good(B); if (bl.length) Z.cams.push({ ...pos(bl[mixN(seed, 9) % bl.length]), back: 1 }); Z.cams.forEach(c => c.a = face(c, c.back ? mid(B) : c0));
  Z.inner = Z.vault || mine.find(d => d.kind === 'L' && d.tiles.some(k => [1, -1, MW, -MW].some(q => V.has(k + q))));  { let bd = -1; if (id === 'bank') for (const k of V) { if (solid0[k] !== S.NONE) continue; const x = (k % MW + .5) * T, y = ((k / MW | 0) + .5) * T, d = hyp(x - Z.vault.x, y - Z.vault.y) - (b.score && hyp(x - b.score.x, y - b.score.y) < 34 ? 500 : 0) - (objects.some(o => o.b === b.id && hyp(o.x - x, o.y - y) < 22) ? 90 : 0); if (d > bd) { bd = d; Z.drain = { x, y }; } } }
  Z.star = JOBS[id].star && b.score ? { x: b.score.x, y: b.score.y } : null;
  if (b.mob) { // the phone box is on the wall out back, and the safe is behind a window
    Z.safe = b.score; const x0 = Z.back.x / T | 0, on = [3, -3, 4, -4, 5, -5, 6, -6].map(d => x0 + d).find(x => x > b.x && x < b.x + b.w - 1 && solid0[idx(x, b.y)] === S.WALL && solid0[idx(x - 1, b.y)] !== S.GLASS); Z.box = { x: ((on || x0 + 3) + .5) * T, y: b.y * T - 5 };
  }
  return Z;
}
function heistSetup() { for (const id in JOBS) SITES[id] = JOBS[id].place ? setupSite(id) : { id, b: null, cams: [] }; SITES.prison = { id: 'prison', b: null, cams: [] }; H.site = null; useSite(); }
const camA = (c, i) => c.a + Math.sin(st.clock * 45 * .85 + i * 2.1) * .8, camOff = i => !live() || !!jobRun().cut && !(jobRun().pw) || (jobRun().off || [])[i] || H.ph < 1 || H.t < hackT() + (gearOn('ge') ? 60 : 0), CAMR = 150, CAMW = .4;
const camSees = (c, i, q) => { const d = hyp(q.x - c.x, q.y - c.y); return d < CAMR && Math.abs(angd(camA(c, i), Math.atan2(q.y - c.y, q.x - c.x))) < CAMW && los(c.x, c.y, q.x, q.y); };

/* ---------- looking around ---------- */
const casing = () => !!st.job && st.job.s === 'prep' && !(st.job.p || {}).case && setupsOf(jobId()).some(q => q.type === 'case') && !!H.b;
const SPOTS = () => [...H.cams.slice(0, jobNow().cams).map((c, i) => ({ id: 'c' + i, l: 'Camera', x: c.x, y: c.y })), { id: 'box', l: jobNow().box, ...H.box }, ...(H.safe ? [{ id: 'safe', l: 'The safe', x: H.safe.x, y: H.safe.y }] : []), ...(H.back && jobNow().back ? [{ id: 'back', l: 'Back door', x: H.back.x, y: H.back.y - 12 }] : []),
  ...(() => { const wx = cam.x + (mouse.x - view.w / 2) / cam.z, wy = cam.y + (mouse.y - view.h / 2) / cam.z, g = people.filter(p => p.kind === 'guard' && p.b === H.b.id && !p.dead).sort((a, b) => hyp(a.x - wx, a.y - wy) - hyp(b.x - wx, b.y - wy))[0]; return [{ id: 'guard', l: 'Guard', x: g ? g.x : -1e6, y: g ? g.y : 0, who: g }]; })()];
const needN = () => H.b ? jobNow().cams + 2 + (H.safe ? 1 : 0) + (jobNow().back && H.back ? 1 : 0) : 0, foundN = () => Object.keys((st.job && st.job.f) || {}).length;
function takeSnap(l) { // a little photo of what you just spotted
  H.want = { w: 380, h: 260, sw: 190, sh: 130, x: mouse.x, y: mouse.y, f: c => { H.snap = { c, l, t: 0 }; } }; snd.play('click'); snd.play('reload');
}
function lookTick(dt) { // point at something and hold still long enough to remember it
  const z = cam.z, wx = cam.x + (mouse.x - view.w / 2) / z, wy = cam.y + (mouse.y - view.h / 2) / z, f = st.job.f || {}; H.on = null; H.sus = Math.max(0, H.sus - dt * .25); if (P.car || P.dead || time < H.ban || hyp(P.x - H.cx, P.y - H.cy) > 460) { H.prog = 0; return; }
  const q = SPOTS().find(s => !f[s.id] && hyp(wx - s.x, wy - s.y) < 28 && hyp(P.x - s.x, P.y - s.y) < 250 && los(P.x, P.y, s.x, s.y)); if (!q) { H.prog = Math.max(0, H.prog - dt * 2); return; }
  H.on = q; if (P.gun !== 'fists') { H.prog = 0; return; } if (H.last !== q.id) { H.last = q.id; H.prog = 0; } H.prog += dt / .85;
  if (people.some(p => p.b === H.b.id && p !== q.who && !p.dead && p.sees && hyp(p.x - P.x, p.y - P.y) < 180 && Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1)) H.sus += dt * .55;
  if (H.sus >= 1) { H.sus = H.prog = 0; H.ban = time + 14; snd.play('fail'); hooks.toast('They noticed you staring. Act normal for a bit.'); return; }
  if (H.prog >= 1) { H.prog = 0; takeSnap(q.l); st.job = { ...st.job, f: { ...f, [q.id]: 1 } }; const n = foundN(); if (n >= needN()) setupDone('case'); else { hooks.toast(q.l + ' spotted. ' + n + ' of ' + needN() + '.'); hooks.others('spotted this: ' + q.l + '. ' + n + ' of ' + needN() + '.'); } hooks.changed(); save(); }
}
/* ---------- the money ---------- */
const hot = l => l.reduce((s, b) => s + b.items.reduce((n, i) => n + (i.h ? i.v : 0), 0), 0), crewBag = () => live() ? jobRun().cv || 0 : 0, takeHere = () => hot(sellable()) + crewBag() + (live() ? bankAll() : 0), gotBy = q => jobRun()['b' + (q.pid || 0)] || 0, gotList = () => [...ALL.slice().sort((a, b) => (a.pid || 0) - (b.pid || 0)).map(q => [MATE ? nameOf(q) : 'You', gotBy(q), MATE ? PCOL[q.pid || 0] : '#f3ead4']), ...(jobRun().cv ? [['The crew', jobRun().cv, '#cfc5b0']] : [])], gotAll = () => [0, 1, 2, 3].reduce((n, i) => n + (jobRun()['b' + i] || 0), 0) + (jobRun().cv || 0), takeAll = () => hot([...st.bags, ...MATES.flatMap(q => (kitAt(q) || {}).bags || []), ...st.trunk, ...st.stash.bags, ...cars.filter(c => !c.mine && c.trunk).flatMap(c => c.trunk), ...pickups.filter(k => k.k === 'bag').map(k => k.bag)]) + crewBag() + (live() ? bankAll() : 0);
const lootMul = (o, L) => (o.t === 'X' ? jobNow().heap ? 9000 : 2340 : o.t === 'U' ? 3600 : L.cash ? (L.cash[0] + L.cash[1]) / 2 : L.val || 0); // how much of the job's money this thing is worth
const canGrab = o => { // a crate in the middle of a big stack can't be reached, so it doesn't count
  if ('XU'.includes(o.t) || !(buildings[o.b] || {}).op) return true; if (o.cgN !== layN) { o.cgN = layN; o.cg = [-1, 0, 1].some(j => [-1, 0, 1].some(i => { const s = solid0[idx((o.x / T | 0) + i, (o.y / T | 0) + j)]; return !blocksWalk(s) || s === S.DOOR; })); } return o.cg;
};
function countLoot() { // everything in the building that you can get to adds up to what the job pays
  let n = 0; for (const o of objects) if ((H.b && o.b === H.b.id || [buildings[o.b].op, buildings[o.b].side].includes(jobId())) && canGrab(o) && LOOT[o.t] && !LOOT[o.t].guns && o.t !== 'Q' && !(o.t === 'X' && H.star)) n += lootMul(o, LOOT[o.t]); H.mul = n ? jobNow().pay * (1 - (jobNow().star || 0)) / n : 1;
}
const jobLoot = (o, L) => Math.round(lootMul(o, L) * H.mul * (.9 + R() * .2));
/* ---------- the alarm ---------- */
const grace = () => GRACE[st.job.way || 'loud'] + (crewWith('Hacker') ? 12 : 0) + (perk('lines') || perk('radio') || perk('power') ? 30 : 0) + (gearOn('gj') ? 20 : 0);
/* the cops' clock. On the night nobody gets there before it runs out, whatever anybody saw, heard or called in */
const holding = () => live() && !jobRun().lo && !H.calling;
function startClock(n) { // everybody on the job is in on it, so you all see the same countdown
  if (split()) for (const q of others()) if (!q.dead) joinCase(q, cur, 1); H.cdT = n; if (heat > 0) { unseen = true; respond = n; } }
function clockTick(dt) { // host
  if (guest() || !holding() || !(H.cdT > 0)) return; H.cdT -= dt; if (H.cdT > 0) { eachCase(() => { if (heat > 0) { unseen = true; respond = H.cdT + dt; } }); return; }
  setRun({ lo: 1 }); const q = duo().find(inside); if (q && !ALL.some(w => as(w, () => heat > 0))) as(q, () => crime(40)); // whoever set it off is gone, but they still come
}
function heistAlarm(b) { // cops need longer to get to this one, and they come in force
  if (!live(b) || jobRun().alarm) return; setRun({ alarm: 1 }); b.alarm = 300; if (!jobRun().lo) startClock(grace()); heatGoal = Math.max(heatGoal, gearOn('gc') ? 46 : 58); hooks.both('Alarm! Cops in ' + Math.round(respond) + ' seconds.');
}
function openVault() { const v = H.vault; if (!v || !v.lock) return; v.lock = 0; NET.ev('do', v.id, 0, 0); setRun({ vo: 1 }); snd.play('door', v.x, v.y); snd.play('win'); hooks.toast('The vault’s open.'); NET.all('to', 'The vault’s open.'); }
function goLive() { // host: get the building ready for the night
  opReset(jobId(), 1); const b = H.b; if (!b) return; resetB(b); people = people.filter(p => p.b !== b.id); b.live = false; b.closed = st.job.way === 'quiet' ? 1 : 0; if (b.closed) for (const d of doors) if (d.b === b.id && d.kind === 'D' && (d.y / T | 0) === b.y + b.h - 1) { d.lock = 1; if (d.open) { d.open = false; for (const k of d.tiles) solid[k] = S.DOOR; } NET.ev('do', d.id, 1, 0); }
  if (H.star) for (const o of objects) if (o.b === b.id && o.t === 'X') { o.got = true; NET.obj(o); } // the prize sits there instead
  if (b.mob) mkP('guard', H.back.x + 62, H.back.y - 44, { b: b.id, hx: H.back.x + 62, hy: H.back.y - 44, a: Math.PI / 2, ...guardKit(b, { k: 'G' }), smoke: 1 }); // somebody's out back on a break
}
function endLive() { nightOver(); opReset(jobId()); if (H.b) { H.b.closed = 0; resetB(H.b); } people = people.filter(p => p.kind !== 'ally' && !p.job); for (const c of cars) if (c.ai === 'goon' || c.esc) c.gone = 1; }
function noHot(all) { // the job's over, one way or another, and nobody keeps the bags. all: whatever's in your hands goes too. It also runs every second in between, for bags that were still in the air
  const ok = i => !!i.h, lost = all ? st.bags.length : 0; if (all) st.bags.length = 0; else strip(st.bags, ok); for (const c of cars) if (!c.mine && c.trunk && c.trunk.length) strip(c.trunk, ok); pickups = pickups.filter(k => !(k.k === 'bag' && k.bag.items.some(ok)));
  if (!guest()) { strip(st.trunk, ok); strip(st.stash.bags, ok); for (const k of Object.values(st.kits || {})) if (k && k.bags) strip(k.bags, ok); } if (lost) hooks.changed();
}
function heistTick(dt) {
  workTick(dt); streetTick(dt); fameTick(dt); fightNight(dt); favorTick(dt); raceTick(dt); HUNT.tick(dt); mobTick(dt); const J = job(), s = J ? J.s : ''; if (s !== H.was) { const w = H.was; H.was = s; H.t = H.seen = H.prog = H.sus = H.away = 0; H.ph = -1; H.on = null; if (s === 'live') { countLoot(); if (!NET.guest) goLive(); nightStart(); } else { if (w === 'live') { if (!NET.guest) endLive(); else nightOver(); } noHot(w === 'live'); } if (s === 'done' && w === 'live') louNews(jobNow().news); hooks.changed(); gpsT = 0; }
  if (H.snap && (H.snap.t += dt) > 2.4) H.snap = null; if (s !== 'live') { setupsTick(dt); if ((H.nhT = (H.nhT || 0) - dt) < 0) { H.nhT = 1; noHot(); } } if (s === 'prep') { if (casing() && foundN() >= needN()) setupDone('case'); if (casing()) { openHouse(); lookTick(dt); } return; } shutHouse(); if (s !== 'live') return; if (MATE && ALL.every(q => q.dead) && !NET.guest) { heistDown(); return; } H.t += dt; clockTick(dt); const r = jobRun();
  if (H.b) {
    let eye = 0; if (!P.dead && !P.car) H.cams.forEach((c, i) => { if (!camOff(i) && camSees(c, i, P)) eye = 1; }); H.seen = clamp(H.seen + (eye ? dt / .75 : -dt * .8), 0, 1); if (H.seen >= 1 && !r.alarm) { H.seen = 0; alarm(H.b, 'A camera caught you.'); }
    H.cams.forEach((c, i) => { if ((r.off || [])[i]) return; let hit = bullets.some(b => b.team === 0 && !b.ghost && hyp(b.x - c.x, b.y - c.y) < 13); if (!hit && P.swing > .85 && P.gun === 'fists' && !P.car && hyp(P.x + Math.cos(P.a) * 14 - c.x, P.y + Math.sin(P.a) * 14 - c.y) < 20) hit = true; if (hit) { const off = [...(r.off || [0, 0, 0, 0])]; off[i] = 1; setRun({ off }); part(c.x, c.y, 9, { v: 90, c: '#bfe0e4', r: 1.3, life: .5, k: 1 }); snd.play('glass', c.x, c.y); } });
  }
  nightTick(dt);
}
function heistDown() { if (!live() || MATE && !ALL.every(q => q.dead)) return; if (NET.guest) return; const pri = inPrison(); setJob({ s: 'ready', over: jobRun().id, run: null }); setTimeout(() => hooks.line('Tip', pri ? 'They put Tino back in his cell. Go back to the red door and try again.' : 'That one went bad, and the bags are gone. Everything you set up still counts, so talk to Gerald and go again.'), 3500); }
/* ---------- your crew on the night ---------- */
function crewTeam() { // who comes in with you
  const l = st.crew.map(crewOf).filter(c => c.job !== 'Driver').map(c => ({ name: c.name, gun: c.id === 'sloane' ? 'rifle' : 'pistol', dmg: c.id === 'sloane' ? 34 : c.job === 'Shooter' ? 24 : 12, shirt: c.shirt, hair: c.hair || '#1d1714', cap: c.cap, skin: c.skin })); if (jobNow().tino) l.push({ name: 'Tino', gun: 'rifle', dmg: 27, shirt: '#3f6a4a', hair: '#1d1714', skin: '#c99773' }); return jobNow().solo ? [] : l;
}
function crewIn() { // host: they climb out with you
  if (P.dead || P.car) return; crewTeam().forEach((o, i) => { if (!people.some(p => p.kind === 'ally' && p.name === o.name)) mkP('ally', P.x - 14 - i % 2 * 12, P.y - 10 + i * 7, { ...o, hp: 999, cool: .4 + i * .2, job: 1 }); });
}
const cover = () => inRed(P) ? RL.s === 1 ? .5 : .7 : live() && people.some(p => p.kind === 'ally' && hyp(p.x - P.x, p.y - P.y) < 230) ? crewWith('Shooter') ? .5 : .68 : 1; // with your people around, not everybody is aiming at you
function insidePath(p, x, y, b0) { // the next step towards something in the same building
  const b = b0 || H.b; if (!b) return null; const w = b.w + 4, h = b.h + 4, x0 = b.x - 2, y0 = b.y - 2, at = (X, Y) => (Y - y0) * w + (X - x0), tx = clamp(x / T | 0, x0, x0 + w - 1), ty = clamp(y / T | 0, y0, y0 + h - 1), sx = p.x / T | 0, sy = p.y / T | 0; if (sx < x0 || sy < y0 || sx >= x0 + w || sy >= y0 + h) return null;
  const F = new Int16Array(w * h).fill(-1), Q = [[tx, ty]]; F[at(tx, ty)] = 0; for (let i = 0; i < Q.length; i++) { const [a, c] = Q[i], n = F[at(a, c)]; for (const [u, v] of DIRS) { const X = a + u, Y = c + v; if (X < x0 || Y < y0 || X >= x0 + w || Y >= y0 + h || F[at(X, Y)] >= 0) continue; const k = idx(X, Y), q = solid[k]; if (blocksWalk(q) && !(q === S.DOOR && !doorAt.get(k).lock)) continue; F[at(X, Y)] = n + 1; Q.push([X, Y]); } }
  let best = null, bd = 1e9; for (const [u, v] of DIRS) { const X = sx + u, Y = sy + v; if (X < x0 || Y < y0 || X >= x0 + w || Y >= y0 + h) continue; const f = F[at(X, Y)]; if (f >= 0 && f < bd) { bd = f; best = { x: (X + .5) * T, y: (Y + .5) * T, n: f }; } } return best;
}
function allyLoot(p, dt) { // your crew fills bags too
  const LB = lvAt(p) || H.b; if (!LB || !H.crewLoot && !(nightNowPh() || {}).loot || bAt(p.x, p.y) !== LB.id) return false; if (p.ob && (p.ob.got || p.obT < time)) p.ob = null;
  if (!p.ob) { if ((p.obW = (p.obW || 0) - dt) > 0) return false; p.obW = .8; const l = objects.filter(o => o.b === LB.id && !o.got && LOOT[o.t] && !'QXUAM'.includes(o.t) && (o.t !== 'S' || o.open) && !people.some(q => q !== p && q.ob === o) && hyp(o.x - P.x, o.y - P.y) > 34).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)); for (const o of l.slice(0, 5)) { const s = insidePath(p, o.x, o.y + (solid[idx(o.x / T | 0, (o.y / T | 0) + 1)] ? 0 : T), LB); if (s) { p.ob = o; p.obT = time + 14; p.obG = 0; break; } } if (!p.ob) return false; }
  const o = p.ob, d = hyp(o.x - p.x, o.y - p.y); if (d < 25) { p.a += clamp(angd(p.a, Math.atan2(o.y - p.y, o.x - p.x)), -9 * dt, 9 * dt); if ((p.obG += dt) > .3 && p.obG % .55 < dt) { o.shake = time + .14; p.sw = 1; part(o.x, o.y, 3, { v: 60, c: '#bfe0e4', r: 1.2, life: .3, k: 1 }); snd.play(o.t === 'C' ? 'glass' : 'grab', o.x, o.y); } if (p.obG > 2.9) { const v = jobLoot(o, LOOT[o.t]); o.got = true; o.cracked = 1; o.back = time + 400; if (o.tile) solid[o.tile] = S.PROP; NET.obj(o); p.ob = null; setRun({ cv: crewBag() + v }); floatText(o.x, o.y, '+$' + v, '#8fd0ff'); } return true; }
  const s = insidePath(p, o.x, o.y, LB) || (d < 60 ? o : null); if (!s) { p.ob = null; return false; } move(p, s.x, s.y, 88, dt); return true;
}
function allyAI(p, dt) { // your shooter: stays close, shoots whoever is shooting at you
  p.muz -= dt; const D = hyp(p.x - P.x, p.y - P.y); if (P.car && D < 200) { p.gone = 1; return; } if (D < 420 && !people.some(q => !q.dead && (((q.kind === 'guard' || q.kind === 'gang') && q.mad) || (q.kind === 'cop' && deadly())) && (hyp(q.x - P.x, q.y - P.y) < 300 || hyp(q.x - p.x, q.y - p.y) < 230)) && allyLoot(p, dt)) return; if (D > 460 || (D > 90 && (p.far = (p.far || 0) + dt) > 5)) { p.x = P.x - Math.cos(P.a) * 14; p.y = P.y - Math.sin(P.a) * 14; p.far = 0; } else if (D <= 90) p.far = 0;
  const t = people.filter(q => !q.dead && (((q.kind === 'guard' || q.kind === 'gang') && q.mad) || (q.kind === 'cop' && deadly())) && hyp(q.x - p.x, q.y - p.y) < 290 && los(p.x, p.y, q.x, q.y)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; p.cool -= dt;
  if (t) { const a = Math.atan2(t.y - p.y, t.x - p.x); p.a += clamp(angd(p.a, a), -7 * dt, 7 * dt); if (p.cool < 0 && Math.abs(angd(p.a, a)) < .15) { p.cool = p.gun === 'rifle' ? .32 : .42; shoot(p, a + (R() - .5) * .07, 0, p.dmg, 0); p.muz = .05; snd.play('pistol', p.x, p.y); } }
  if (D > 34 && (!t || D > 150)) { if (los(p.x, p.y, P.x, P.y, blocksWalk)) move(p, P.x, P.y, Math.min(118, 40 + D), dt); else { const dr = doors.filter(d => !d.lock && hyp(d.x - p.x, d.y - p.y) < 200).sort((a, b) => hyp(a.x - p.x, a.y - p.y) + hyp(a.x - P.x, a.y - P.y) - hyp(b.x - p.x, b.y - p.y) - hyp(b.x - P.x, b.y - P.y))[0]; if (dr) move(p, dr.x, dr.y, 96, dt); } } else if (!t) p.a += clamp(angd(p.a, P.a), -3 * dt, 3 * dt);
}
/* ---------- getting paid ---------- */
const nearMates = () => MATES.filter(q => !q.dead && hyp(q.x - P.x, q.y - P.y) < 420), mateHot = () => nearMates().reduce((n, q) => n + hot((kitAt(q) || {}).bags || []), 0);
function payAct(p) { if (!live()) return null; const N = nightNowPh(); if (!N || !N.pay) return null; const v = takeHere() + mateHot(), l = nearMates(), far = MATES.filter(q => !q.dead && !l.includes(q) && hot((kitAt(q) || {}).bags || [])).map(q => q.name); if (!v) return { k: 'heist', w: 'lost', x: p.x, y: p.y, hold: hunted() || far.length ? 0 : takeAll() > 0 ? 2.5 : 1, label: hunted() ? 'Lose the cops first' : far.length ? 'Wait for ' + listOf(far) + ', the bags are over there' : takeAll() > 0 ? 'The bags aren’t here. Call it off' : 'Tell Gerald it’s all gone' }; return { k: 'heist', w: 'pay', x: p.x, y: p.y, hold: hunted() ? 0 : far.length ? 2 : .8, label: hunted() ? 'Lose the cops first' : 'Hand over the take, ' + usd(v) + (far.length ? '. ' + listOf(far) + ' still ' + (far.length > 1 ? 'have' : 'has') + ' bags, so wait for them' : '') }; }
function endJob(won, stars, prize) { if (won) HUNT.did(jobId(), jobRun().alarm); if (won) rep(jobRun().alarm ? 'loud' : 'quiet', jobRun().alarm ? 6 : 9); const id = jobId(), d = didOf(id), n = (d.n || 0) + (won || 0), cool = st.played + 900; st.did = { ...(st.did || {}), [id]: { n, cool, s: Math.max(d.s || 0, stars || 0), p: d.p || prize ? 1 : 0 } }; setJob({ s: 'done', cool, n, f: {}, p: {}, c: 0, cg: 0, run: null }); }
/* ---------- Gerald's side of it ---------- */
const toJob = () => { gpsHold = null; gpsPick = Math.max(0, GPSTO().findIndex(m => m && m.job)); gpsT = 0; };
function jobClick(w) {
  let [b, id] = w.split('-');
  if (b === 'start') { const q = id || scoreNow(), J = JOBS[q], p = {}, again = didOf(q).n || 0; for (const s of J.setups) if (s.type === 'fetch' && gearFor(s) || s.type === 'case' && again) p[s.id] = 1; setJob({ id: q, s: 'prep', f: {}, p, c: 0, cg: 0, way: J.ways ? 'loud' : { laundry: 'quiet', museum: 'quiet' }[q] || 'loud', run: null }); H.was = ''; useSite(); suReset(); save(); hooks.others('started on the next score: ' + J.title + '.'); cardsAll(again ? GO_AGAIN : J.pitch, () => { NET.all('sg', J.title, 'Get ready for it'); setMode('play'); toJob(); hooks.stage(J.title, 'Get ready for it'); }); return; }
  if (b === 'drop') { setJob({ s: '', run: null, p: {}, f: {} }); hooks.others('called off the job.'); save(); setMode('play'); return; }
  if (b === 'gps') { const k = GPSTO().findIndex(m => m && m.su === id); if (k >= 0) { gpsHold = null; gpsPick = k; gpsT = 0; snd.play('click'); setMode('play'); } return; }
  if (b === 'night') { if (hunted()) { hooks.toast('Lose the cops first.'); return; } if (st.bags.length) { hooks.toast('You’re already carrying ' + (st.bags.length > 1 ? 'bags' : 'a bag') + '. Put ' + (st.bags.length > 1 ? 'them' : 'it') + ' away first, you’ll need your hands.'); return; } const go = o => { setJob({ s: 'live', run: { id: 1 + (R() * 1e9 | 0), ph: 0, off: [0, 0, 0, 0], tw: R() * 1e6 | 0, ...o } }); save(); setMode('play'); }; if (Object.keys(BRING).some(hasIt)) bringAsk(go); else go({}); return; }
  setJob({ way: b }); hooks.others('picked the ' + b + ' way in.'); snd.play('click'); drawShop();
}
function heistGoal() { // what the corner of the screen says during a job: a title, a line, and maybe a list to tick off
  const rg = redGoal(); if (rg) return rg;
  const J = job(), s = J ? J.s : ''; if (!s || s === 'done') return null; const q = jobNow(), p = J.p || {};
  if (s === 'prep') { const n = casing() && foundN() ? ' ' + foundN() + ' of ' + needN() : ''; return [q.title, '', q.setups.map(z => [z.name + (z.id === 'case' && !p.case ? n : '') + (z.must ? '' : ' (extra)'), !!p[z.id]])]; } if (s === 'ready' && jobId() === 'prison') return ['Redline', 'Go back to the red door.']; if (s === 'ready') { const l = q.setups.filter(z => !p[z.id]); return ['Tonight: ' + q.title, 'Go see Gerald when you’re ready.' + (l.length ? ' You can still do: ' + l.map(z => z.name.toLowerCase()).join(', ') + '.' : '')]; }
  const N = nightNowPh(); return N ? [N.t, N.x ? N.x() : ''] : null;
}
const jobMarks = () => { // where to go, for the map and the GPS
  const J = job(); if (!J || J.s === 'done' || J.s === 'prep') return setupMarks(); if (J.s === 'ready' && jobId() === 'prison') return []; if (J.s === 'ready') return [{ ...geraldAt(), c: '#f0a35a', l: 'Gerald', job: 1, low: 1 }, ...setupMarks()]; const N = nightNowPh(), a0 = N && N.at && N.at(), a = a0 && deepAt(a0) && !deepAt(P) ? { ...(linkTo(a0) || opDoor()), l: a0.l } : a0; return a ? [{ x: a.x, y: a.y, c: '#ff6a58', l: a.l || jobNow().short, job: 1 }] : [];
};

/* ---------- drawing ---------- */
function drawHeist(on) { for (const id in SITES) if (SITES[id] && SITES[id].b) drawSite(on, SITES[id]); drawSetups(on); drawWork(on); drawStreet(on); drawRace(on); HUNT.draw(on); if (live()) drawNight(on); }
function drawSite(on, Z) {
  if (!on(Z.cx, Z.cy, 420)) return; const J = job() && jobId() === Z.id ? st.job : null, s = J ? J.s : '', f = (J && J.f) || {}, off = J ? jobRun().off || [] : [];
  Z.cams.forEach((c, i) => { const a = camA(c, i), hot = s === 'live' && !camOff(i) && !jobRun().alarm; if (hot) { g.beginPath(); g.moveTo(c.x, c.y); for (let k = 0; k <= 10; k++) { const q = a - CAMW + k / 10 * CAMW * 2, d = ray(c.x, c.y, Math.cos(q), Math.sin(q), CAMR, isOpaque); g.lineTo(c.x + Math.cos(q) * d, c.y + Math.sin(q) * d); } g.closePath(); g.fillStyle = `rgba(255,70,50,${.16 + H.seen * .2})`; g.fill(); g.strokeStyle = 'rgba(255,90,70,.4)'; g.lineWidth = .8; g.stroke(); }
    g.save(); g.translate(c.x, c.y); g.rotate(off[i] ? a + 1.1 : a); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-5, -2, 12, 7); g.fillStyle = off[i] ? '#4a4c4e' : '#d8dcde'; g.fillRect(-6, -3.2, 11, 6.4); g.fillStyle = '#15181a'; g.fillRect(4.4, -2.2, 3, 4.4); if (!off[i]) { g.fillStyle = hot || s !== 'live' ? '#ff4a38' : '#556'; g.beginPath(); g.arc(-3.6, -1.4, 1.1, 0, TAU); g.fill(); } g.restore(); if (s !== 'live' && f['c' + i]) mark2(c.x, c.y); });
  const b = Z.box; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(b.x - 5, b.y - 5, 12, 12); g.fillStyle = '#c9c3b2'; g.fillRect(b.x - 6, b.y - 6, 12, 12); g.fillStyle = '#23262a'; g.fillRect(b.x - 4, b.y - 4, 8, 4); g.fillStyle = s === 'live' && jobRun().cut ? '#666' : jobRun().alarm ? Math.sin(blink * 12) > 0 ? '#ff3b2a' : '#5a1a14' : '#6fdc7a'; g.fillRect(b.x - 3, b.y - 3, 3, 2); if (s !== 'live' && f.box) mark2(b.x, b.y); if (s !== 'live' && f.safe && Z.safe) mark2(Z.safe.x, Z.safe.y); if (s !== 'live' && f.back) mark2(Z.back.x, Z.back.y - 12);
}
const mark2 = (x, y) => { g.strokeStyle = 'rgba(159,224,138,.95)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x - 4, y - 12); g.lineTo(x - 1, y - 9); g.lineTo(x + 5, y - 16); g.stroke(); };
function heistHud(F) { // rings around the mouse while you look around, and a warning when a camera is on you
  const J = job(); safe('store tags', () => xtHud(F)); safe('clothes', () => wearHud(F)); if (H.snap) drawSnap(F); if (!J || J.s !== 'live') { if (RACE.on) raceHud(F); else { workHud(F); if (!HUNT.hud(F)) streetHud(F); } } if (!J) { setupHud(F); drawStage(F); return; } if (J.s === 'ready' || J.s === 'done') setupHud(F); if (J.s === 'prep') { setupHud(F); if (H.on && casing()) { const x = mouse.x, y = mouse.y; g.lineWidth = 5; g.strokeStyle = 'rgba(14,13,16,.7)'; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.stroke(); g.strokeStyle = '#9fe08a'; g.beginPath(); g.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(H.prog, 0, 1)); g.stroke(); tx2(P.gun !== 'fists' ? 'Put the gun away first. Press 1' : H.on.l, x, y - 38, F(19), '#f3ead4'); if (H.sus > .05) { g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - 42, y + 36, 84, 9); g.fillStyle = H.sus > .6 ? '#ff4a38' : '#e8c14f'; g.fillRect(x - 40, y + 38, 80 * H.sus, 5); tx2('Being watched', x, y + 62, F(15), '#e8c14f'); } } }
  if (J.s === 'live' && H.seen > .02 && !jobRun().alarm) { const x = (P.x - cam.x) * cam.z + view.w / 2, y = (P.y - cam.y) * cam.z + view.h / 2; g.textAlign = 'center'; g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - 46, y - 74, 92, 11); g.fillStyle = '#ff4a38'; g.fillRect(x - 44, y - 72, 88 * H.seen, 7); tx2('Camera', x, y - 82, F(17), '#ff8a78'); }
  if (J.s === 'live') nightHud(F); drawStage(F);
}
function drawSnap(F) { // the photo drops in from the top
  const q = H.snap, a = Math.min(1, q.t * 5), out = clamp((q.t - 1.9) * 3, 0, 1), w = 190, h = 130, x = view.w / 2 - w / 2 - 8, y = lerp(-190, 74, 1 - (1 - a) ** 3) - out * 240; if (q.t < .12) { g.fillStyle = `rgba(255,255,255,${.6 * (1 - q.t / .12)})`; g.fillRect(0, 0, view.w, view.h); }
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-.045); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-w / 2 - 5, -h / 2 - 4, w + 18, h + 46); g.fillStyle = '#f6f1e3'; g.fillRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + 46); g.drawImage(q.c, -w / 2, -h / 2, w, h); g.fillStyle = '#241f17'; g.textAlign = 'center'; g.font = '400 23px "Sedgwick Ave Display",cursive'; g.fillText(q.l, 0, h / 2 + 26); g.restore();
}

/* ---------- the laundromat can't call the cops, so it calls its own people ---------- */
function mobAlarm(b, why) {
  if (live(b) && jobRun().cut) return; b.alarm = 60; b.who = P; b.mobN = 0; b.mobT = live(b) ? 15 : 9; if (live(b)) setRun({ alarm: 1 });
  hooks.both((why ? why + ' ' : '') + 'They can’t call the cops, so they called their own guys.');
}
let mobK = 0;
function mobTick(dt) { // they come running in from down the street, a few at a time
  if (NET.guest || titleish()) return; if ((mobK -= dt) < 0) { mobK = .6; if (people.some(p => p.mob && p.mad && !p.dead)) for (const b of world.mobs) for (const q of duo()) if (!q.dead && hyp(q.x - (b.x + b.w / 2) * T, q.y - (b.y + b.h / 2) * T) < 190) as(q, () => { if (heat <= 0) guardSee(); }); } // they know which building you're in
  for (const p of people) if (p.mob && !p.ev && !p.dead && nearD(p.x, p.y) > (p.mad ? 760 : 520)) p.gone = 1;
  for (const b of world.mobs) {
    if (!(b.mobT > 0) || (b.mobT -= dt) > 0) continue; b.mobT = 0; const x = (b.x + b.w / 2) * T, y = (b.y + b.h / 2) * T; if (nearD(x, y) > 700) continue; const kit = [['bat', 'std'], ['std', 'std'], ['rush', 'std', 'bat']][Math.min(2, b.mobN)], q = duo().filter(q => !q.dead).sort((a, c) => hyp(a.x - x, a.y - y) - hyp(c.x - x, c.y - y))[0]; if (!q) continue;
    let s = null; for (let k = 0; k < 160 && !s; k++) { const a = R() * TAU, r = 400 + R() * 90, u = q.x + Math.cos(a) * r, v = q.y + Math.sin(a) * r, t = idx(u / T | 0, v / T | 0); if (inMap(u / T | 0, v / T | 0) && !solid[t] && !bmap[t] && allow[t] && ground[t] !== G.WATER && nearD(u, v) > 380) s = [u, v]; }
    if (!s) { b.mobT = .4; continue; } kit.forEach((role, i) => { const k = ROLES[role], u = s[0] + (i % 2 ? 13 : -13), v = s[1] + (i > 1 ? 13 : -13); if (!blocksWalk(tileAt(u, v))) mkP('gang', u, v, { mob: 1, mad: 1, madT: time + 45, role, gun: k.gun, hp: k.hp - 10, shirt: pick(['#33302e', '#37474a', '#4a4138']), cap: GANGS[1].c }); });
    if (!b.mobN) hooks.both('Their guys are here.'); if (++b.mobN < (live(b) && !gangOut(1) ? 3 : 2)) b.mobT = 24; // fewer show up if you've cleaned out Tidewater's hideout
  }
}
