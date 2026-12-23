// REDLINE - Gerald's jobs. First you case the place, then you plan it, then you do it.
// The job lives in the save as st.job: { s: stage, f: what you've spotted, way: 'quiet' or 'loud', run: what's happened so far }.
'use strict';
const TAKE = 1.6, GRACE = { quiet: 25, loud: 45 }; // the job's loot is worth more, and how long cops take once the alarm goes off
// Each job belongs to a chapter. solo = no crew and no cut. picks = the safe needs lock picks from the black market
const JOBS = {
  laundry: { hm: 1, place: 'Squeaky Clean Laundromat', name: 'Squeaky Clean, the laundromat', short: 'Squeaky Clean', kind: 'laundromat', solo: 1, picks: 1, cams: 2, box: 'Phone box', cut: 'Cut the phone line', intro: WASH_INTRO, plan: WASH_PLAN, done: WASH_DONE, news: 'laundry', text: 'A front for Tidewater’s money. You go in alone, and nobody takes a cut.' },
  jewel: { hm: 2, place: 'Sterling & Sons', name: 'Sterling & Sons, the jewelry store', short: 'Sterling & Sons', kind: 'jewelry store', cams: 3, box: 'Alarm box', cut: 'Cut the alarm', intro: JOB_INTRO, plan: JOB_PLAN, done: JOB_DONE, news: 'heist', text: 'Case it, plan it, clean it out. Bring your crew.' },
};
const SITES = {}, jobId = () => (st.job && JOBS[st.job.id] ? st.job.id : 'jewel'), jobNow = () => JOBS[jobId()], didOf = id => (st.did && st.did[id]) || {};
const H = { id: '', b: null, cams: [], box: null, back: null, front: null, vault: null, t: 0, seen: 0, prog: 0, sus: 0, ban: 0, on: null, was: '', away: 0 };
const useSite = () => { const q = SITES[jobId()]; if (q && H.site !== q) Object.assign(H, { safe: null }, q, { site: q }); };
const job = () => { useSite(); return st.job && st.job.s ? st.job : null; }, live = b => !!st.job && st.job.s === 'live' && (!b || b === (SITES[jobId()] || H).b), jobRun = () => (st.job && st.job.run) || {}, setJob = o => { st.job = { ...(st.job || {}), ...o }; hooks.changed(); }, setRun = o => setJob({ run: { ...jobRun(), ...o } });
const crewWith = j => jobNow().solo ? undefined : st.crew.map(crewOf).filter(c => c.job === j).sort((a, b) => b.price - a.price)[0], hackT = () => { const c = crewWith('Hacker'); return c ? c.id === 'ines' ? 70 : 40 : 0; };
const HELP = { Driver: 'Leaves a fast van out back, with room for bags.', Shooter: 'Goes in with you and covers you.', Hacker: 'Cameras start off, and cops take longer.', Safecracker: 'Opens the vault while you clean out the cases.' };

function setupSite(id) { // work out where the cameras, the alarm box and the doors are in this floor plan
  const b = buildings.find(q => q && q.name === JOBS[id].place), Z = { id, b }; if (!b) return null; Z.cx = (b.x + b.w / 2) * T; Z.cy = (b.y + b.h / 2) * T; const mine = doors.filter(d => d.b === b.id), inside = k => bmap[k] === b.id, F = new Set(), seed = (st.seed || 1) + (didOf(id).n || 0) * 97;
  Z.front = mine.find(d => d.kind === 'D' && (d.y / T | 0) === b.y + b.h - 1); Z.back = mine.find(d => d.kind === 'L' && (d.y / T | 0) === b.y); Z.vault = mine.find(d => d.kind === 'V');
  const flood = (k0, set, pass) => { const Q = [k0]; set.add(k0); while (Q.length) { const k = Q.pop(); for (const d of [1, -1, MW, -MW]) { const n = k + d; if (set.has(n) || !inside(n) || !(solid0[n] === S.NONE || pass && solid0[n] === S.DOOR && doorAt.get(n).kind === 'D')) continue; set.add(n); Q.push(n); } } return set; };
  flood(Z.front.tiles[0] - MW, F, true); const V = new Set(); { const x = b.score || Z.back, k = idx(x.x / T | 0, x.y / T | 0); for (let j = -2; j <= 2 && !V.size; j++) for (let i = -2; i <= 2; i++) if (inside(k + i + j * MW) && solid0[k + i + j * MW] === S.NONE) { flood(k + i + j * MW, V); break; } }
  const B = []; for (let y = 1; y < b.h - 1; y++) for (let x = 1; x < b.w - 1; x++) { const k = idx(b.x + x, b.y + y); if (solid0[k] === S.NONE && !F.has(k) && !V.has(k)) B.push(k); }
  const wall = k => [1, -1, MW, -MW].find(d => solid0[k + d] === S.WALL), good = l => [...l].filter(k => solid0[k] === S.NONE && wall(k) !== undefined && ![1, -1, MW, -MW].some(d => solid0[k + d] === S.DOOR || solid0[k + d] === S.VAULT)), pos = k => { const d = wall(k); return { x: (k % MW + .5) * T + (d === 1 ? 6 : d === -1 ? -6 : 0), y: ((k / MW | 0) + .5) * T + (d === MW ? 6 : d === -MW ? -6 : 0) }; };
  const mid = l => { let x = 0, y = 0; for (const k of l) { x += k % MW; y += k / MW | 0; } return { x: (x / l.length + .5) * T, y: (y / l.length + .5) * T }; }, fl = good(F), far = [fl[mixN(seed, 3) % fl.length]]; while (far.length < JOBS[id].cams + 1) far.push(fl.reduce((m, k) => { const d = Math.min(...far.map(q => hyp(q % MW - k % MW, (q / MW | 0) - (k / MW | 0)))); return d > m[1] ? [k, d] : m; }, [fl[0], -1])[0]);
  const c0 = mid([...F]), face = (p, c) => Math.atan2(c.y - p.y, c.x - p.x); Z.cams = far.slice(0, JOBS[id].cams).map(pos); Z.box = pos(far[JOBS[id].cams]); const bl = good(B); if (bl.length) Z.cams.push({ ...pos(bl[mixN(seed, 9) % bl.length]), back: 1 }); Z.cams.forEach(c => c.a = face(c, c.back ? mid(B) : c0));
  if (b.mob) { // the phone box is on the wall out back, and the safe is behind a window
    Z.safe = b.score; const x0 = Z.back.x / T | 0, on = [3, -3, 4, -4, 5, -5, 6, -6].map(d => x0 + d).find(x => x > b.x && x < b.x + b.w - 1 && solid0[idx(x, b.y)] === S.WALL && solid0[idx(x - 1, b.y)] !== S.GLASS); Z.box = { x: ((on || x0 + 3) + .5) * T, y: b.y * T - 5 };
  }
  return Z;
}
function heistSetup() { for (const id in JOBS) SITES[id] = setupSite(id); H.site = null; useSite(); }
const camA = (c, i) => c.a + Math.sin(st.clock * 45 * .85 + i * 2.1) * .8, camOff = i => !live() || !!jobRun().cut || (jobRun().off || [])[i] || H.t < hackT(), CAMR = 150, CAMW = .4;
const camSees = (c, i, q) => { const d = hyp(q.x - c.x, q.y - c.y); return d < CAMR && Math.abs(angd(camA(c, i), Math.atan2(q.y - c.y, q.x - c.x))) < CAMW && los(c.x, c.y, q.x, q.y); };

/* ---------- casing ---------- */
const SPOTS = () => [...H.cams.slice(0, jobNow().cams).map((_, i) => ({ id: 'c' + i, l: 'Camera', x: H.cams[i].x, y: H.cams[i].y })), { id: 'box', l: jobNow().box, ...H.box }, ...(H.safe ? [{ id: 'safe', l: 'The safe', x: H.safe.x, y: H.safe.y }] : []), { id: 'back', l: 'Back door', x: H.back.x, y: H.back.y - 12 }, ...(() => { const wx = cam.x + (mouse.x - view.w / 2) / cam.z, wy = cam.y + (mouse.y - view.h / 2) / cam.z, g = people.filter(p => p.kind === 'guard' && p.b === H.b.id && !p.dead).sort((a, b) => hyp(a.x - wx, a.y - wy) - hyp(b.x - wx, b.y - wy))[0]; return [{ id: 'guard', l: 'Guard', x: g ? g.x : -1e6, y: g ? g.y : 0, who: g }]; })()];
const needN = () => jobNow().cams + 3 + (jobNow().picks ? 1 : 0), foundN = () => Object.keys((st.job && st.job.f) || {}).length;
function lookTick(dt) { // point at something and hold still long enough to remember it
  const z = cam.z, wx = cam.x + (mouse.x - view.w / 2) / z, wy = cam.y + (mouse.y - view.h / 2) / z, f = st.job.f || {}; H.on = null; H.sus = Math.max(0, H.sus - dt * .25); if (P.car || P.dead || time < H.ban || hyp(P.x - H.cx, P.y - H.cy) > 420) { H.prog = 0; return; }
  const q = SPOTS().find(s => !f[s.id] && hyp(wx - s.x, wy - s.y) < 26 && hyp(P.x - s.x, P.y - s.y) < 240 && los(P.x, P.y, s.x, s.y)); if (!q) { H.prog = Math.max(0, H.prog - dt * 2); return; }
  H.on = q; if (P.gun !== 'fists') { H.prog = 0; return; } if (H.last !== q.id) { H.last = q.id; H.prog = 0; } H.prog += dt / 1.3;
  if (people.some(p => p.b === H.b.id && p !== q.who && !p.dead && p.sees && hyp(p.x - P.x, p.y - P.y) < 180 && Math.abs(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1)) H.sus += dt * .62;
  if (H.sus >= 1) { H.sus = H.prog = 0; H.ban = time + 18; snd.play('gasp'); hooks.toast('They noticed you staring. Act normal for a bit.'); return; }
  if (H.prog >= 1) { H.prog = 0; st.job = { ...st.job, f: { ...f, [q.id]: 1 } }; snd.play('up'); const n = foundN(); if (n >= needN()) { setJob({ s: 'plan' }); hooks.toast('That’s everything. Go see Gerald.'); } else hooks.toast(q.l + ' spotted. ' + n + ' of ' + needN() + '.'); hooks.changed(); save(); }
}
/* ---------- the job ---------- */
const hot = l => l.reduce((s, b) => s + b.items.reduce((n, i) => n + (i.h ? i.v : 0), 0), 0), takeHere = () => hot(sellable()), takeAll = () => hot([...st.bags, ...((st.mate && MATE && st.mate.bags) || []), ...st.trunk, ...st.stash.bags, ...cars.filter(c => !c.mine && c.trunk).flatMap(c => c.trunk), ...pickups.filter(k => k.k === 'bag').map(k => k.bag)]);
function heistAct() {
  const J = job(); if (!J || !H.b || P.car) return null; const d = J.way === 'quiet' ? H.back : H.front, at = (x, y, r) => hyp(P.x - x, P.y - y) < r;
  if (J.s === 'ready' && at(d.x, d.y + (J.way === 'quiet' ? -24 : 24), 34)) return { k: 'heist', w: 'go', x: d.x, y: d.y, hold: hunted() ? 0 : .8, label: hunted() ? 'Lose the cops first' : J.way === 'quiet' ? 'Start the job, quiet, through the back' : 'Start the job, loud, through the front' };
  if (J.s !== 'live') return null; const r = jobRun(); if (!r.cut && !r.alarm && at(H.box.x, H.box.y, 27)) return { k: 'heist', w: 'cut', x: H.box.x, y: H.box.y, hold: 2.4, label: jobNow().cut };
  const v = H.vault; if (v && v.lock && at(v.x, v.y, 30)) { const c = crewWith('Safecracker'); if (r.vAt) return { k: 'heist', w: 'wait', x: v.x, y: v.y, hold: 0, label: c.name + ' is on it. ' + Math.max(0, Math.ceil(r.vAt - H.t)) + ' seconds' }; return c ? { k: 'heist', w: 'man', x: v.x, y: v.y, hold: .5, label: 'Put ' + c.name + ' on the vault' } : { k: 'heist', w: 'dial', x: v.x, y: v.y, hold: 0, label: 'Crack the vault yourself' }; }
  return null;
}
function heistDo(a) {
  if (a.w === 'go') { setJob({ s: 'live', run: { off: [0, 0, 0, 0] } }); hooks.toast(jobNow().picks ? 'They’re closed. Stay out of sight and get to that safe.' : st.job.way === 'quiet' ? 'Store’s closed. Get past the guards and the cameras.' : 'Once somebody hits the alarm you’ve got ' + grace() + ' seconds.'); snd.play('go'); }
  else if (a.w === 'cut') { setRun({ cut: 1 }); snd.play('up'); hooks.toast(H.b.mob ? 'Phone’s dead. Nobody’s calling for help now.' : 'Alarm’s dead. The cameras can’t do anything now.'); }
  else if (a.w === 'man') { const c = crewWith('Safecracker'); setRun({ vAt: H.t + (c.id === 'fitz' ? 9 : 18) }); hooks.toast(c.name + ' starts on the vault.'); }
  else if (a.w === 'dial') { mini = { o: { x: a.x, y: a.y }, b: H.b, vault: 1, need: 5, p: 0, d: 1, hits: 0, z: .55 + R() * .3, w: st.tools.gloves ? .16 : .085 }; }
  else if (a.w === 'pay') payDay(); else if (a.label) hooks.toast(a.label);
}
function openVault() { const v = H.vault; if (!v.lock) return; v.lock = 0; NET.ev('do', v.id, 0, 0); setRun({ vo: 1 }); snd.play('door', v.x, v.y); hooks.toast('The vault’s open.'); NET.tell('to', 'The vault’s open.'); }
const grace = () => GRACE[st.job.way || 'loud'] + (crewWith('Hacker') ? 15 : 0);
function heistAlarm(b) { // cops need longer to get to this one, and they come in force
  if (!live(b) || jobRun().alarm) return; setRun({ alarm: 1 }); b.alarm = 300; if (unseen) respond = grace(); heatGoal = Math.max(heatGoal, 58); hooks.both('Alarm! Cops in ' + Math.round(respond) + ' seconds. Grab and go.');
}
function goLive() { // host: get the store ready
  const b = H.b; resetB(b); people = people.filter(p => p.b !== b.id); b.live = false; b.closed = st.job.way === 'quiet' ? 1 : 0; if (b.closed) for (const d of doors) if (d.b === b.id && d.kind === 'D' && (d.y / T | 0) === b.y + b.h - 1) { d.lock = 1; if (d.open) { d.open = false; for (const k of d.tiles) solid[k] = S.DOOR; } NET.ev('do', d.id, 1, 0); }
  if (b.mob) mkP('guard', H.back.x + 62, H.back.y - 44, { b: b.id, hx: H.back.x + 62, hy: H.back.y - 44, a: Math.PI / 2, ...guardKit(b, { k: 'G' }), smoke: 1 }); // somebody's out back on a break
  const dr = crewWith('Driver'); if (dr) for (const [x, y] of [[0, -62], [60, -62], [-60, -62], [120, -62], [0, -100], [80, -100]]) { const q = { x: H.back.x + x, y: H.back.y + y }; if (cars.some(c => hyp(c.x - q.x, c.y - q.y) < 52) || pushOut({ ...q }, 13, blocksWalk) || pushOut({ x: q.x - 20, y: q.y }, 13, blocksWalk) || pushOut({ x: q.x + 20, y: q.y }, 13, blocksWalk)) continue; const c = mkCar('van', q.x, q.y, 0, { taken: 1, crewvan: 1, col: '#2b2e33' }), k = dr.id === 'marcy' ? 1.7 : 1.35; c.acc *= k; c.max *= 1 + (k - 1) * .5; hooks.toast(dr.name + ' left a van out back.'); break; }
}
function endLive() { if (H.b) { H.b.closed = 0; resetB(H.b); } people = people.filter(p => p.kind !== 'ally'); }
function heistTick(dt) {
  mobTick(dt); const J = job(), s = J ? J.s : ''; if (!H.b) return; if (s !== H.was) { const w = H.was; H.was = s; H.t = H.seen = H.prog = H.sus = H.away = 0; H.on = null; if (!NET.guest) { if (s === 'live') goLive(); else if (w === 'live') endLive(); } if (s === 'done' && w === 'live') louNews(jobNow().news); if (s === 'case') heistSetup(); hooks.changed(); gpsT = 0; }
  if (s === 'gear' && st.gear.picks) { setJob({ s: 'ready' }); hooks.toast('Got the lock picks. Meet at the back door.'); return; }
  if (s === 'case') { lookTick(dt); return; } if (s !== 'live') return; H.t += dt; const r = jobRun();
  let eye = 0; if (!P.dead && !P.car) H.cams.forEach((c, i) => { if (!camOff(i) && camSees(c, i, P)) eye = 1; }); H.seen = clamp(H.seen + (eye ? dt / .75 : -dt * .8), 0, 1); if (H.seen >= 1 && !r.alarm) { H.seen = 0; alarm(H.b, 'A camera caught you.'); }
  H.cams.forEach((c, i) => { if ((r.off || [])[i]) return; let hit = bullets.some(b => b.team === 0 && !b.ghost && hyp(b.x - c.x, b.y - c.y) < 13); if (!hit && P.swing > .85 && P.gun === 'fists' && !P.car && hyp(P.x + Math.cos(P.a) * 14 - c.x, P.y + Math.sin(P.a) * 14 - c.y) < 20) hit = true; if (hit) { const off = [...(r.off || [])]; off[i] = 1; setRun({ off }); part(c.x, c.y, 9, { v: 90, c: '#bfe0e4', r: 1.3, life: .5, k: 1 }); snd.play('glass', c.x, c.y); } });
  if (NET.guest) return; if (r.vAt && !r.vo && H.t >= r.vAt) openVault();
  const sh = crewWith('Shooter'); if (sh && !people.some(p => p.kind === 'ally') && !P.dead && !P.car && hyp(P.x - H.cx, P.y - H.cy) < 700) mkP('ally', P.x - 16, P.y - 10, { name: sh.name, gun: sh.id === 'sloane' ? 'rifle' : 'pistol', dmg: sh.id === 'sloane' ? 34 : 24, shirt: sh.shirt, hair: sh.hair || '#1d1714', cap: sh.cap, skin: sh.skin, hp: 999, cool: .4 });
  if (nearD(H.cx, H.cy) > 2200 && !takeAll() && heat <= 0) { if ((H.away += dt) > 12) { setJob({ s: 'ready', run: null }); hooks.both('You walked away from the job. It’s still there when you’re ready.'); } } else H.away = 0;
}
function heistDown() { if (!live() || (MATE && !(ME.dead && MATE.dead))) return; if (NET.guest) return; setJob({ s: 'ready', run: null }); setTimeout(() => hooks.tip('That one went bad. You know the place now, so you can go straight back in.'), 3500); }
function allyAI(p, dt) { // your shooter: stays close, shoots whoever is shooting at you
  p.muz -= dt; const D = hyp(p.x - P.x, p.y - P.y); if (P.car && D < 200) { p.gone = 1; return; } if (D > 460 || (D > 90 && (p.far = (p.far || 0) + dt) > 5)) { p.x = P.x - Math.cos(P.a) * 14; p.y = P.y - Math.sin(P.a) * 14; p.far = 0; } else if (D <= 90) p.far = 0;
  const t = people.filter(q => !q.dead && (((q.kind === 'guard' || q.kind === 'gang') && q.mad) || (q.kind === 'cop' && deadly())) && hyp(q.x - p.x, q.y - p.y) < 290 && los(p.x, p.y, q.x, q.y)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; p.cool -= dt;
  if (t) { const a = Math.atan2(t.y - p.y, t.x - p.x); p.a += clamp(angd(p.a, a), -7 * dt, 7 * dt); if (p.cool < 0 && Math.abs(angd(p.a, a)) < .15) { p.cool = p.gun === 'rifle' ? .32 : .42; shoot(p, a + (R() - .5) * .07, 0, p.dmg, 0); p.muz = .05; snd.play('pistol', p.x, p.y); } }
  if (D > 34 && (!t || D > 150)) { if (los(p.x, p.y, P.x, P.y, blocksWalk)) move(p, P.x, P.y, Math.min(118, 40 + D), dt); else { const dr = doors.filter(d => !d.lock && hyp(d.x - p.x, d.y - p.y) < 200).sort((a, b) => hyp(a.x - p.x, a.y - p.y) + hyp(a.x - P.x, a.y - P.y) - hyp(b.x - p.x, b.y - p.y) - hyp(b.x - P.x, b.y - P.y))[0]; if (dr) move(p, dr.x, dr.y, 96, dt); } } else if (!t) p.a += clamp(angd(p.a, P.a), -3 * dt, 3 * dt);
}
/* ---------- getting paid ---------- */
function payAct(p) { const v = takeHere(); return v ? { k: 'heist', w: 'pay', x: p.x, y: p.y, hold: hunted() ? 0 : .8, label: hunted() ? 'Lose the cops first' : 'Hand over the take, $' + Math.round(v * 1.15).toLocaleString('en-US') } : null; }
function endJob(won) { const id = jobId(), n = (didOf(id).n || 0) + (won || 0), cool = st.played + 900; st.did = { ...(st.did || {}), [id]: { n, cool } }; setJob({ s: 'done', cool, n, f: {}, run: null }); }
function payDay() {
  const gross = Math.round(takeHere() * 1.15), pct = jobNow().solo ? 0 : st.crew.reduce((n, id) => n + crewOf(id).cut, 0), cut = Math.round(gross * pct / 100), ok = i => !!i.h; if (!gross) return; strip(st.bags, ok); for (const c of nearCars()) { strip(trunkOf(c), ok); NET.trunk(c); } st.cash += gross - cut; const won = live(), J = jobNow(); if (won) endJob(1);
  snd.play('win'); save(); hooks.changed(); const sum = 'The take was ' + usd(gross) + '. ' + (cut ? 'The crew took ' + usd(cut) + '. ' : '') + (cut ? 'You keep ' + usd(gross - cut) + '.' : 'All of it’s yours.'); if (won) cards([...J.done, [J.solo ? 'The take' : 'The split', sum]], () => setMode('play')); else hooks.toast(sum);
}
/* ---------- Gerald's side of it ---------- */
function jobRows(line, btn, head, done) {
  const J = job(), cur = J && J.s !== 'done' ? jobId() : ''; head('Jobs');
  for (const [id, q] of Object.entries(JOBS)) {
    const d = didOf(id), ch = 'Chapter ' + (q.hm + 1) + '. '; if (st.hm < q.hm) { line(q.name, ch + 'Gerald wants you living in the ' + HOMES[q.hm].name.replace(/^The /, '') + ' before he talks about this one.', done('Later'), { dim: 1 }); continue; }
    if (id !== cur) { if (d.cool > st.played) line(q.name, ch + 'Too hot right now. They’re restocking.', done('Back in ' + Math.max(1, Math.ceil((d.cool - st.played) / 60)) + ' min')); else line(q.name, ch + q.text + (d.n ? ' Done ' + (d.n > 1 ? d.n + ' times.' : 'once.') : ''), cur ? done('One job at a time') : btn('jb:start-' + id, 'I’m in')); continue; }
    if (J.s === 'case') line('Case the ' + q.kind, `Walk in like a customer and look around. ${foundN()} of ${needN()} spotted.`, btn('jb:drop', 'Call it off'));
    else if (J.s === 'gear') line('Get lock picks', 'The black market on the docks sells them.', btn('jb:drop', 'Call it off'));
    else if (q.solo && J.s === 'ready') line(q.name, 'Go in the back after closing. The back door’s on your GPS.', btn('jb:drop', 'Call it off'));
    else if (J.s === 'plan' || J.s === 'ready') { line('Quiet', 'After closing, in through the back. No clerk, but cameras and guards. A suppressor or something you can swing helps.' + (J.way === 'quiet' ? ' This is the plan.' : ''), J.way === 'quiet' ? done('Picked') : btn('jb:quiet', 'Quiet')); line('Loud', 'In through the front. Everybody screams, the alarm goes off, and you race the cops.' + (J.way === 'loud' ? ' This is the plan.' : ''), J.way === 'loud' ? done('Picked') : btn('jb:loud', 'Loud')); }
    else line('The job is on', 'Go.', btn('jb:drop', 'Call it off'));
  }
}
const toJob = () => { gpsPick = Math.max(0, GPSTO().findIndex(m => m && m.job)); gpsT = 0; };
function jobClick(w) {
  const [b, id] = w.split('-');
  if (b === 'start') { const q = id || 'jewel'; setJob({ id: q, s: 'case', f: {}, way: '', run: null, told: 0, n: didOf(q).n || 0 }); H.was = ''; useSite(); save(); cards(JOBS[q].intro, () => { setMode('play'); toJob(); hooks.tip('Fists only while you look around. Point at a camera and hold it there till the ring fills.'); }); return; }
  if (b === 'drop') { const v = takeAll(); for (const l of [st.bags, st.trunk, st.stash.bags]) for (const q of l) for (const i of q.items) if (i.h) { delete i.h; i.v = Math.round(i.v / TAKE); } if (v) endJob(0); else setJob({ s: '', run: null }); }
  else { setJob({ s: 'ready', way: b }); toJob(); hooks.toast(b === 'quiet' ? 'Meet at the back door.' : 'Meet at the front door.'); }
  save(); setMode('play');
}
function planTalk() { // what Gerald says once you've seen everything
  const q = jobNow(); cards(q.plan, () => { if (q.picks) { setJob({ told: 1, way: 'quiet', s: st.gear.picks ? 'ready' : 'gear' }); toJob(); save(); setMode('play'); hooks.toast(st.gear.picks ? 'You’ve got picks already. Meet at the back door.' : 'Get lock picks from the black market.'); } else { setJob({ told: 1 }); setMode('play'); hooks.shop('crew'); } });
}
function heistGoal() { // what the corner of the screen says during a job
  const J = job(), s = J ? J.s : ''; if (!s || s === 'done') return null; const f = J.f || {}, q = jobNow(), c = [0, 1, 2].filter(i => f['c' + i]).length, left = [c < q.cams && 'cameras ' + c + ' of ' + q.cams, !f.box && 'the ' + q.box.toLowerCase() + (q.picks ? ' out back' : ''), q.picks && !f.safe && 'the safe, through the back window', !f.guard && 'a guard', !f.back && 'the back door'].filter(Boolean);
  if (s === 'case') return ['Case ' + q.short, 'Still need: ' + left.join(', ') + '.']; if (s === 'plan') return ['Talk to Gerald', q.picks ? 'Tell him what you saw.' : 'Pick how you want to do it.']; if (s === 'gear') return ['Get lock picks', 'The black market on the docks sells them for ' + usd(BLACK[0].price) + '.']; if (s === 'ready') return ['Rob ' + q.short, J.way === 'quiet' ? 'Start at the back door.' : 'Start at the front door.'];
  const v = takeAll(), r = jobRun(); return [heat > 0 && v ? 'Lose the cops' : v && nearD(H.cx, H.cy) > 400 ? 'Bring it to Gerald' : 'Clean them out', (v ? 'Take so far: ' + usd(v * 1.15) + '. ' : '') + (v && nearD(H.cx, H.cy) > 400 ? '' : (q.picks && !r.so ? 'Pick the safe. ' : '') + (r.alarm ? H.b.mob ? 'Their guys are coming.' : 'Alarm’s going.' : r.cut ? H.b.mob ? 'Phone’s cut.' : 'Alarm’s cut.' : J.way === 'quiet' ? 'Don’t let a camera see you.' : ''))];
}
const jobMark = () => { const J = job(); if (!J || !H.b || !isOpenAt(H.b.x * T, H.b.y * T)) return null; const s = J.s, f = J.f || {}; if (s === 'gear') return { x: world.black.x, y: world.black.y, c: '#c9a0ff', l: 'Lock picks', job: 1 }; if (s === 'case' || s === 'ready' || (s === 'live' && !takeAll())) { const rear = J.way === 'quiet' || (s === 'case' && H.safe && f.c0 && f.c1 && f.guard), d = rear ? H.back : H.front; return { x: d.x, y: d.y + (rear ? -30 : 30), c: '#ff6a58', l: jobNow().short, job: 1 }; } return s === 'plan' || s === 'live' ? { ...geraldAt(), c: '#f0a35a', l: 'Gerald', job: 1, low: 1 } : null; };

/* ---------- drawing ---------- */
function drawHeist(on) { for (const id in SITES) if (SITES[id]) drawSite(on, SITES[id]); }
function drawSite(on, Z) {
  if (!on(Z.cx, Z.cy, 420)) return; const J = job() && jobId() === Z.id ? st.job : null, s = J ? J.s : '', f = (J && J.f) || {}, off = J ? jobRun().off || [] : [];
  Z.cams.forEach((c, i) => { const a = camA(c, i), hot = s === 'live' && !camOff(i); if (hot) { g.beginPath(); g.moveTo(c.x, c.y); for (let k = 0; k <= 10; k++) { const q = a - CAMW + k / 10 * CAMW * 2, d = ray(c.x, c.y, Math.cos(q), Math.sin(q), CAMR, isOpaque); g.lineTo(c.x + Math.cos(q) * d, c.y + Math.sin(q) * d); } g.closePath(); g.fillStyle = `rgba(255,70,50,${.16 + H.seen * .2})`; g.fill(); g.strokeStyle = 'rgba(255,90,70,.4)'; g.lineWidth = .8; g.stroke(); }
    g.save(); g.translate(c.x, c.y); g.rotate(off[i] ? a + 1.1 : a); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-5, -2, 12, 7); g.fillStyle = off[i] ? '#4a4c4e' : '#d8dcde'; g.fillRect(-6, -3.2, 11, 6.4); g.fillStyle = '#15181a'; g.fillRect(4.4, -2.2, 3, 4.4); if (!off[i]) { g.fillStyle = hot || s !== 'live' ? '#ff4a38' : '#556'; g.beginPath(); g.arc(-3.6, -1.4, 1.1, 0, TAU); g.fill(); } g.restore(); if (s === 'case' && f['c' + i]) mark2(c.x, c.y); });
  const b = Z.box; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(b.x - 5, b.y - 5, 12, 12); g.fillStyle = '#c9c3b2'; g.fillRect(b.x - 6, b.y - 6, 12, 12); g.fillStyle = '#23262a'; g.fillRect(b.x - 4, b.y - 4, 8, 4); g.fillStyle = s === 'live' && jobRun().cut ? '#666' : jobRun().alarm ? Math.sin(blink * 12) > 0 ? '#ff3b2a' : '#5a1a14' : '#6fdc7a'; g.fillRect(b.x - 3, b.y - 3, 3, 2); if (s === 'case' && f.box) mark2(b.x, b.y); if (s === 'case' && f.safe && Z.safe) mark2(Z.safe.x, Z.safe.y); if (s === 'case' && f.back) mark2(Z.back.x, Z.back.y - 12);
  if (s === 'ready') { const d = J.way === 'quiet' ? Z.back : Z.front, y = d.y + (J.way === 'quiet' ? -24 : 24); g.strokeStyle = `rgba(255,106,88,${.55 + Math.sin(blink * 4) * .3})`; g.lineWidth = 2; g.beginPath(); g.arc(d.x, y, 15 + Math.sin(blink * 4) * 1.5, 0, TAU); g.stroke(); }
}
const mark2 = (x, y) => { g.strokeStyle = 'rgba(159,224,138,.95)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x - 4, y - 12); g.lineTo(x - 1, y - 9); g.lineTo(x + 5, y - 16); g.stroke(); };
function heistHud(F) { // rings around the mouse while you case the place, and a warning when a camera is on you
  const J = job(); if (!J) return; if (J.s === 'case' && H.on) { const x = mouse.x, y = mouse.y; g.lineWidth = 5; g.strokeStyle = 'rgba(14,13,16,.7)'; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.stroke(); g.strokeStyle = '#9fe08a'; g.beginPath(); g.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(H.prog, 0, 1)); g.stroke(); tx2(P.gun !== 'fists' ? 'Put the gun away first. Press 1' : H.on.l, x, y - 38, F(19), '#f3ead4'); if (H.sus > .05) { g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - 42, y + 36, 84, 9); g.fillStyle = H.sus > .6 ? '#ff4a38' : '#e8c14f'; g.fillRect(x - 40, y + 38, 80 * H.sus, 5); tx2('Being watched', x, y + 62, F(15), '#e8c14f'); } }
  if (J.s === 'live' && H.seen > .02 && !jobRun().alarm) { const x = (P.x - cam.x) * cam.z + view.w / 2, y = (P.y - cam.y) * cam.z + view.h / 2; g.textAlign = 'center'; g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - 46, y - 74, 92, 11); g.fillStyle = '#ff4a38'; g.fillRect(x - 44, y - 72, 88 * H.seen, 7); tx2('Camera', x, y - 82, F(17), '#ff8a78'); }
  if (J.s === 'live' && H.t < hackT()) { g.textAlign = 'center'; tx2('Cameras off for ' + Math.ceil(hackT() - H.t) + ' s', view.w / 2, 62, F(20), '#9fe08a'); }
}

/* ---------- the laundromat can't call the cops, so it calls its own people ---------- */
function mobAlarm(b, why) {
  if (live(b) && jobRun().cut) return; b.alarm = 60; b.who = P; b.mobN = 0; b.mobT = live(b) ? 15 : 9; if (live(b)) setRun({ alarm: 1 });
  hooks.both((why ? why + ' ' : '') + 'They can’t call the cops, so they called their own guys.');
}
let mobK = 0;
function mobTick(dt) { // they come running in from down the street, a few at a time
  if (NET.guest || titleish()) return; if ((mobK -= dt) < 0) { mobK = .6; if (people.some(p => p.mob && p.mad && !p.dead)) for (const b of world.mobs) for (const q of duo()) if (!q.dead && hyp(q.x - (b.x + b.w / 2) * T, q.y - (b.y + b.h / 2) * T) < 190) as(q, () => { if (heat <= 0) guardSee(); }); } // they know which building you're in
  for (const p of people) if (p.mob && !p.dead && nearD(p.x, p.y) > (p.mad ? 760 : 520)) p.gone = 1;
  for (const b of world.mobs) {
    if (!(b.mobT > 0) || (b.mobT -= dt) > 0) continue; b.mobT = 0; const x = (b.x + b.w / 2) * T, y = (b.y + b.h / 2) * T; if (nearD(x, y) > 700) continue; const kit = [['bat', 'std'], ['std', 'std'], ['rush', 'std', 'bat']][Math.min(2, b.mobN)], q = duo().filter(q => !q.dead).sort((a, c) => hyp(a.x - x, a.y - y) - hyp(c.x - x, c.y - y))[0]; if (!q) continue;
    let s = null; for (let k = 0; k < 160 && !s; k++) { const a = R() * TAU, r = 400 + R() * 90, u = q.x + Math.cos(a) * r, v = q.y + Math.sin(a) * r, t = idx(u / T | 0, v / T | 0); if (inMap(u / T | 0, v / T | 0) && !solid[t] && !bmap[t] && allow[t] && ground[t] !== G.WATER && nearD(u, v) > 380) s = [u, v]; }
    if (!s) { b.mobT = .4; continue; } kit.forEach((role, i) => { const k = ROLES[role], u = s[0] + (i % 2 ? 13 : -13), v = s[1] + (i > 1 ? 13 : -13); if (!blocksWalk(tileAt(u, v))) mkP('gang', u, v, { mob: 1, mad: 1, madT: time + 45, role, gun: k.gun, hp: k.hp - 10, shirt: pick(['#33302e', '#37474a', '#4a4138']), cap: GANGS[1].c }); });
    if (!b.mobN) hooks.both('Their guys are here.'); if (++b.mobN < (live(b) && !gangOut(1) ? 3 : 2)) b.mobT = 24; // fewer show up if you've cleaned out Tidewater's hideout
  }
}
