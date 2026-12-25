// REDLINE - stores that fight back, and the black market. Some stores put in a keypad door, a steel door, cameras, dye packs or a
// guard dog. It changes from day to day. The black market sells something for every one of them, and almost all of it works one time.
'use strict';
/* ---------- your pockets ---------- */
const POCKMAX = 5, hasIt = id => (st.pock && st.pock[id]) || 0, bmOf = id => BLACK.find(q => q.id === id), bmLow = id => { const n = bmOf(id).name; return /^[A-Z]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1); }, leftOf1 = id => ' (' + hasIt(id) + ' left)';
function useIt(id) { if (!hasIt(id)) return false; st.pock = { ...st.pock, [id]: st.pock[id] - 1 }; if (!st.pock[id]) delete st.pock[id]; hooks.changed(); return true; }
const bmRound = v => { const s = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 100 : 500; return Math.max(5, Math.round(v / s) * s); }, bmPrice = q => q.keep ? q.price : bmRound(q.base * WORTH[clamp(st.hm - 1, 0, WORTH.length - 1)] ** .92); // he charges what the neighborhood can pay
const gearFor = q => { if (q.only || !q.gear) return false; const t = bmOf(q.gear); if (!t) return false; if (t.keep) return !!st.gear[t.id]; if (!useIt(t.id)) return false; hooks.toast('You put your ' + bmLow(t.id) + ' in the pile for the job.'); return true; }; // getting ready for a heist uses one up
const blackNear = () => world.blacks.filter(q => isOpenAt(q.x, q.y)).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0];
const bmWords = q => TC.on ? q.text.replace(/Press \d([^.]*)\./, (m, r) => 'Tap its picture on the screen' + (r.includes('driving') ? r : '') + '.') : q.text;
const MOTH = ['You didn’t get it from me.', 'It works one time. That’s how I stay in business.', 'No refunds. No receipts. No names.', 'Somebody put a keypad on their door? That’s sweet.', 'The goggles are forever. Everything else is once.'];

/* ---------- what a store can have ---------- */
const XTRA = { key: { n: 'Keypad door', need: 'cracker' }, steel: { n: 'Steel door', need: 'charges' }, cams: { n: 'Cameras', need: 'jammer' }, dye: { n: 'Dye packs', need: 'ink' }, dog: { n: 'Guard dog', need: 'steak' }, load: { n: 'Big delivery', good: 1 } };
const XPLAN = new Set(['shop', 'store', 'liquor', 'mart', 'warehouse', 'office']), XT = { day: -1, on: false, t: 0, fuse: [], crack: [], smoke: [], white: 0, n: 0 };
function backRoom(b) { // the room worth locking: no windows, no clerk, something good inside. Also finds the front door and the corners for cameras
  if (b.brN === layN) return b.br; b.brN = layN; b.br = b.mainR = b.fd = b.abox = null; b.cam2 = []; const w = b.w, h = b.h, at = (x, y) => (b.rows[y] || '')[x] || ' ', wall = c => '#WDLKVHJ'.includes(c), seen = new Uint8Array(w * h), rooms = [];
  for (let y0 = 0; y0 < h; y0++) for (let x0 = 0; x0 < w; x0++) {
    if (seen[y0 * w + x0] || wall(at(x0, y0)) || at(x0, y0) === ' ') continue; const r = { cells: [], doors: new Set(), win: 0, n: 0, v: 0 }, Q = [[x0, y0]]; seen[y0 * w + x0] = 1;
    while (Q.length) { const [x, y] = Q.pop(), c = at(x, y); r.cells.push([x, y]); if (c === 'N' || c === 'Y') r.n++; r.v += { S: 3, X: 1.2, m: 1, l: 1, T: 1, j: 1, P: 2 }[c] || 0; for (const [i, j] of DIRS) { const X = x + i, Y = y + j, q = at(X, Y); if (q === 'W') r.win++; else if ('DLKVH'.includes(q)) { const d = doorAt.get(idx(b.x + X, b.y + Y)); if (d) r.doors.add(d); } if (X < 0 || Y < 0 || X >= w || Y >= h || wall(q) || q === ' ' || seen[Y * w + X]) continue; seen[Y * w + X] = 1; Q.push([X, Y]); } } rooms.push(r);
  }
  const outside = d => { for (const k of d.tiles) for (const [i, j] of DIRS) { const x = k % MW - b.x + i, y = (k / MW | 0) - b.y + j; if (at(x, y) === ' ') return [i, j]; } return null; };
  const main = ['D', 'L'].map(k => rooms.filter(r => [...r.doors].some(d => d.kind === k && outside(d))).sort((a, c) => c.cells.length - a.cells.length)[0]).find(Boolean); if (!main) return null; b.mainR = main; const fd = [...main.doors].filter(outside).sort((a, c) => (a.kind === 'D' ? 0 : 1) - (c.kind === 'D' ? 0 : 1))[0], o = outside(fd); b.fd = { x: fd.x, y: fd.y, ox: o[0], oy: o[1] };
  if (o[1]) { const y = (fd.y / T | 0) - b.y, x1 = (fd.x / T) - b.x; for (const s of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) { const x = Math.floor(x1 + s * 1 + Math.sign(s) * fd.w / T / 2), k = idx(b.x + x, b.y + y + o[1]); if (at(x, y) === '#' && !solid0[k] && !bmap[k]) { b.abox = { x: (b.x + x + .5) * T, y: (b.y + y + .5) * T + o[1] * 10, oy: o[1] }; break; } } }
  { const l = main.cells.filter(([x, y]) => at(x, y) === '.').map(([x, y]) => { const L = wall(at(x - 1, y)), Rr = wall(at(x + 1, y)), U = wall(at(x, y - 1)), Dn = wall(at(x, y + 1)); return (L || Rr) && (U || Dn) ? { x: (b.x + x + .5) * T + (L ? -5 : 5), y: (b.y + y + .5) * T + (U ? -5 : 5) } : null; }).filter(Boolean); let bd = -1; for (const p of l) for (const q of l) { const d = hyp(p.x - q.x, p.y - q.y); if (d > bd) { bd = d; b.cam2 = d > 60 ? [p, q] : [p]; } }
    const cx = main.cells.reduce((s, c) => s + c[0], 0) / main.cells.length, cy = main.cells.reduce((s, c) => s + c[1], 0) / main.cells.length; b.cam2 = b.cam2.map(p => ({ ...p, a: Math.atan2((b.y + cy + .5) * T - p.y, (b.x + cx + .5) * T - p.x) })); }
  const best = rooms.filter(r => r !== main && !r.n && !r.win && r.doors.size && r.v >= 1.5).sort((a, c) => c.v - a.v)[0]; if (!best) return null;
  const cx = best.cells.reduce((s, c) => s + c[0], 0) / best.cells.length, cy = best.cells.reduce((s, c) => s + c[1], 0) / best.cells.length, fl = best.cells.filter(([x, y]) => at(x, y) === '.').sort((p, q) => hyp(p[0] - cx, p[1] - cy) - hyp(q[0] - cx, q[1] - cy))[0]; if (!fl) return null;
  const inR = new Set(best.cells.map(([x, y]) => idx(b.x + x, b.y + y))); return b.br = { doors: [...best.doors], in: inR, x: (b.x + fl[0] + .5) * T, y: (b.y + fl[1] + .5) * T, objs: objects.filter(o => o.b === b.id && inR.has(idx(o.x / T | 0, o.y / T | 0))) };
}
const xtDice = (b, k) => mixN((st.seed || 1) + (b.mn || 0) * 7919, b.id * 32 + k) / 4294967296;
function xtRoll(b, on) { // decided by the save file and the day, so everybody online gets the same store
  if (!XPLAN.has(b.plan)) return; if (b.br) for (const d of b.br.doors) if (d.xm) { d.xm = 0; if (!d.down) d.lock = d.lock0; } if (b.xt) for (const o of objects) if (o.b === b.id) o.mx = 0; b.xt = null; b.code = b.cq = b.fed = b.jam = b.cse = b.dyed = 0;
  if (!on || b.home || b.op || b.mob || b.den || b.safe || b.shop) return; const R0 = k => xtDice(b, k); if (R0(0) < .45) return; const rm = backRoom(b), x = {}, big = b.tier > 2; if (!b.fd) return;
  if (rm && R0(1) < .66) x[R0(2) < (big ? .5 : .4) ? 'steel' : 'key'] = 1; if (R0(3) < .3 && b.cam2.length) x.cams = 1; if (R0(4) < .28) x.dye = 1; if (rm && R0(5) < .3) x.dog = 1; if (R0(6) < .12) x.load = 1; if (!Object.keys(x).length) x[R0(7) < .5 ? 'load' : 'cams'] = 1;
  const l = Object.keys(x), max = big ? 3 : 2; while (l.length > max) delete x[l.splice(1 + (R0(8 + l.length) * (l.length - 1) | 0), 1)[0]]; b.xt = x;
  if (x.key || x.steel) for (const d of rm.doors) { d.xm = x.key ? 'key' : 'steel'; d.lock = 1; d.sm = 0; if (d.open && !d.down) { d.open = false; d.s = 0; for (const k of d.tiles) solid[k] = S.DOOR; } }
  const inR = new Set(rm ? rm.objs : []), V = [...inR].reduce((n, o) => { const L = LOOT[o.t] || {}; return n + (L.cash ? (L.cash[0] + L.cash[1]) / 2 : L.val || 0); }, 1), kM = Math.min(9, Math.max(1.7, 620 / V)), sM = Math.min(12, Math.max(2.3, 1050 / V)); for (const o of objects) if (o.b === b.id) o.mx = (x.load ? 1.6 : 1) * (x.cams ? 1.2 : 1) * (x.dye && o.t === 'S' ? 1.4 : 1) * (inR.has(o) ? (x.steel ? sM : x.key ? kM : 1) * (x.dog ? 1.25 : 1) : 1); // the harder it is to get in, the more there is
}
const xtStores = () => buildings.filter(b => b && XPLAN.has(b.plan));
function xtBegin() { XT.fuse.length = XT.crack.length = XT.smoke.length = 0; XT.white = 0; XT.day = raceSt().d; XT.on = st.hm > 0; for (const b of xtStores()) { b.mn = XT.day * 7 % 1e6; xtRoll(b, XT.on); } } // you just sat down, or somebody joined
function xtAgain(b) { if (!time || !XPLAN.has(b.plan)) return; b.mn = (b.mn || 0) + 1; xtRoll(b, XT.on); } // they cleaned up after you, and maybe learned something
function xtDaily(ids, on) { XT.on = !!on; const l = new Set(ids); for (const b of xtStores()) if (l.has(b.id)) { b.mn = (b.mn || 0) + 1; xtRoll(b, on); } }
const xtCity = () => [XT.on ? 1 : 0, xtStores().map(b => [b.id, b.mn || 0, b.code ? 1 : 0, b.fed ? 1 : 0])], xtArrive = a => { if (!a) return; XT.on = !!a[0]; XT.day = raceSt().d; for (const [id, n, code, fed] of a[1]) { const b = buildings[id]; if (!b) continue; b.mn = n; xtRoll(b, XT.on); b.code = code; b.fed = fed; } };
const xtJam = b => !!b && b.jam > time, codeOf = b => [0, 1, 2, 3].map(i => mixN(b.id * 13 + (b.mn || 0), 700 + i) % 10).join('-');

/* ---------- things to press ---------- */
function xtAct() {
  if (P !== ME || P.dead || P.car || live()) return null; const w = (k, x, y, label, o) => ({ k: 'xt', w: k, x, y, label, hold: 0, ...o }), no = (x, y, label) => ({ k: 'no', x, y, label, hold: 0 });
  if (hasIt('steak')) { const p = people.find(p => p.kind === 'dog' && p.st !== 'up' && hyp(p.x - P.x, p.y - P.y) < (p.mad ? 110 : 62) && los(P.x, P.y, p.x, p.y, blocksWalk)); if (p) return w('steak', p.x, p.y, 'Throw it the steak' + leftOf1('steak'), { b: buildings[p.b] }); }
  for (const b of near.buildings) {
    if (!XPLAN.has(b.plan) || b.home || b.op || b.shop) continue; if (b.brN !== layN) backRoom(b); const q = b.abox;
    if (q && hyp(q.x - P.x, q.y - P.y) < 25) { if (xtJam(b)) return no(q.x, q.y, 'Jammed for ' + Math.ceil(b.jam - time) + ' more seconds'); if (hasIt('jammer')) return w('jam', q.x, q.y, 'Put a signal jammer on it' + leftOf1('jammer'), { b, hold: .9 }); if (b.xt && b.xt.cams && !b.hot) return no(q.x, q.y, 'The alarm box. A signal jammer would shut it up'); }
    if (!b.xt || !b.br || !(b.xt.key || b.xt.steel)) continue;
    for (const d of b.br.doors) if (d.xm && d.lock && !d.down && Math.abs(d.x - P.x) < d.w / 2 + 17 && Math.abs(d.y - P.y) < d.h / 2 + 17) {
      if (XT.fuse.some(f => f.d === d)) return no(d.x, d.y, 'Get back!'); if (XT.crack.some(f => f.d === d)) return no(d.x, d.y, 'Finding the code');
      if (d.xm === 'steel') return hasIt('charges') ? w('charge', d.x, d.y, 'Put a charge on the steel door' + leftOf1('charges'), { b, o: d, hold: 1 }) : no(d.x, d.y, 'A steel door. You need a breaching charge');
      if (b.code) return w('code', d.x, d.y, 'Punch in the code', { b, o: d, hold: .7 }); if (hasIt('cracker')) return w('crack', d.x, d.y, 'Stick a code cracker on it' + leftOf1('cracker'), { b, o: d, hold: .8 });
      return no(d.x, d.y, people.some(p => p.kind === 'clerk' && p.b === b.id && !p.dead) ? 'A keypad. You need a code cracker, or a clerk who talks' : 'A keypad. You need a code cracker');
    }
  } return null;
}
function xtDo(a) {
  const b = a.b, d = a.o; if (a.w === 'steak') { if (!useIt('steak')) return; snd.play('whoosh', P.x, P.y); xtSay('fed', b.id); hooks.toast('Good dog.'); }
  else if (a.w === 'jam') { if (!useIt('jammer')) return; snd.play('zap', a.x, a.y); xtSay('jam', b.id); hooks.toast('No cameras, no calls, no alarm. You’ve got 75 seconds.'); hooks.others('jammed the alarm at ' + (b.name || 'a store') + '. 75 seconds.'); }
  else if (a.w === 'charge') { if (XT.fuse.some(f => f.d === d) || !useIt('charges')) return; snd.play('click', d.x, d.y); xtSay('fuse', d.id); hooks.toast('Three seconds. Get back!'); hooks.others('put a charge on the steel door. Get back!'); }
  else if (a.w === 'crack') { if (XT.crack.some(f => f.d === d) || !useIt('cracker')) return; snd.play('click', d.x, d.y); xtSay('crack', d.id); }
  else if (a.w === 'code') keyOpen(d);
}
function xtSay(w, id, x, y) { NET.ev('mv', w, id, x, y); xtGot(w, id, x, y, 1); }
function xtGot(w, id, x, y, mine) { // everybody's game hears about it. mine: you're the one who did it
  const b = buildings[id], d = doors[id]; if (w === 'fed') { b.fed = 1; for (const p of people) if (p.kind === 'dog' && p.b === id) { p.st = 'up'; p.mad = 0; p.fear = 0; } } else if (w === 'jam') { b.jam = time + 75; b.alarm = 0; b.cse = 0; } else if (w === 'code') b.code = 1;
  else if (w === 'fuse') XT.fuse.push({ d, t: 3.1, k: 0, mine }); else if (w === 'crack') XT.crack.push({ d, t: 0, n: 5, k: 0, mine }); else if (w === 'smoke') XT.smoke.push({ x: id, y: x, t: 0 }); else if (w === 'bang') bangAt(id, x);
  else if (w === 'dye') { b.dyed = x; } else if (w === 'cop') { floatText(id, x, COPSAY[y] || COPSAY[0], '#cfe0ff'); floats[floats.length - 1].slow = 1; }
}
function keyOpen(d) { const b = buildings[d.b]; for (const q of b.br ? b.br.doors : [d]) if (q.xm === 'key' && q.lock) { q.lock = 0; NET.ev('do', q.id, 0, 0); } snd.play('up'); snd.play('open', d.x, d.y); hooks.toast('It’s open'); doorIn(d); }
function steelBlow(d, bare) { // the door goes, and so does the quiet
  if (d.down || !d.lock) return; const b = buildings[d.b], a = d.hz ? d.y > P.y ? Math.PI / 2 : -Math.PI / 2 : d.x > P.x ? 0 : Math.PI; d.down = 1; d.open = true; d.lock = 0; d.sm = 0; d.s = 1; d.a = a; d.bits = [0, 1, 2, 3].map(() => [Math.round((R() - .5) * 22), Math.round(9 + R() * 30), Math.round(R() * 628) / 100]); NET.ev('dd', d.id, a, d.bits); for (const k of d.tiles) solid[k] = S.OPEN;
  part(d.x, d.y, 18, { v: 190, a, arc: 1.7, c: '#aab3ba', r: 2, life: .6, k: 1 }); if (!bare) blast({ x: d.x, y: d.y, big: .62, pow: .6 }); b.trespass = 1; b_hot(b); noise(d.x, d.y, 420); alarm(b, 'The whole street heard that. Grab it and go.');
}
function xtBlast(c, Z) { for (const d of doors) if (d.xm === 'steel' && d.lock && !d.down && hyp(d.x - c.x, d.y - c.y) < 66 * Z) steelBlow(d, 1); } // a rocket works too

/* ---------- things you use with 6, 7, 8 and 9 ---------- */
const POCKKEY = { 6: 'smoke', 7: 'bang', 8: 'caller', 9: 'plates' }, SMOKER = 84, inSmoke = q => XT.smoke.some(s => s.t < 7 && hyp(q.x - s.x, q.y - s.y) < SMOKER * Math.min(1, .35 + s.t * 1.6)), carKnown = c => !!c && (isHot(c) || HUNT.knows(c));
function pockKey(k) { const id = POCKKEY[k]; if (id && (hasIt(id) || ['6', '7'].includes(k))) pockUse(id); }
function pockUse(id) {
  if (mode !== 'play' || ME.dead || P !== ME || mini || ME.stun > 0) return; if (!hasIt(id)) { hooks.toast('You don’t have a ' + bmLow(id) + '. The black market sells them.'); return; }
  if (id === 'smoke') { useIt(id); snd.play('spray', P.x, P.y); snd.play('hush', P.x, P.y); xtSay('smoke', Math.round(P.x), Math.round(P.y)); if (heat > 0) hooks.toast('They can’t see you in there. Move.'); }
  else if (id === 'bang') { useIt(id); xtSay('bang', Math.round(P.x), Math.round(P.y)); }
  else if (id === 'plates') { const c = P.car; if (!c || P.pass) { hooks.toast('Do that while you’re driving.'); return; } if (!carKnown(c)) { hooks.toast('Nobody’s looking for this car.'); return; } useIt(id); c.hot = 0; if (NET.guest) NET.tell('mk', 'plates', c.nid); else platesOff(c); snd.play('reload'); hooks.toast('New plates. Nobody’s looking for this car anymore.'); }
  else if (id === 'caller') { if (heat <= 0) { hooks.toast('Nobody’s after you.'); return; } if (live()) { hooks.toast('He won’t touch a job this big.'); return; } if (!unseen && lastSeen < 1.5) { hooks.toast('Not while they can see you. Get out of sight first.'); return; } useIt(id); snd.play('static'); if (NET.guest) NET.tell('mk', 'call'); else callOff(); }
}
function callOff() { if (heat <= 0) return; heat = 0; hooks.toast('He sent them all home.'); forget(); hooks.changed(); } // host, as whoever paid for it
function platesOff(c) { c.hot = 0; if (HUNT.knows(c)) st.hunt.car = null; }
function xtAsk(w, a) { if (w === 'call') callOff(); else if (w === 'plates') { const c = cars.find(c => c.nid === a); if (c) platesOff(c); } else if (w === 'warn') copWarn(); else if (w === 'wear') wearSlip(a); }
function bangAt(x, y) { // white light, and everybody close by goes down
  snd.play('boom', x, y); part(x, y, 26, { v: 200, c: '#fff6d8', r: 3, life: .35, k: 3 }); if (hyp(ME.x - x, ME.y - y) < 420 && los(ME.x, ME.y, x, y)) XT.white = 1; if (NET.guest) return;
  for (const p of people) { if (p.dead || p.kind === 'pal' || p.kind === 'ally' || hyp(p.x - x, p.y - y) > 150 || !los(x, y, p.x, p.y)) continue; if (p.kind === 'dog') dogScare(p); else if (p.kind === 'clerk' || p.kind === 'res' || p.kind === 'ped') { p.st = 'up'; p.up = 6; p.call = 0; } else p.down = Math.max(p.down || 0, p.role === 'boss' ? 1.2 : 5); }
}
function lastChance() { // the shot keeps you on your feet, once
  if (P !== ME || !hasIt('shot') || !useIt('shot')) return false; P.hp = 65; P.safe = 1.6; P.hurt = 0; XT.white = .5; snd.play('heart'); snd.play('up'); hooks.toast('The adrenaline shot kept you up.'); return true;
}
/* bring something for the heist: one use, for one night */
const BRING = { jammer: 'gj', emp: 'ge', crew: 'gc' }, gearOn = k => !!jobRun()[k];
function bringAsk(go) {
  const l = Object.keys(BRING).filter(hasIt), t = { jammer: 'The cops take 20 seconds longer.', emp: 'The cameras stay off for the first minute.', crew: 'When the alarm goes off, fewer cops come.' }, L = l.map(id => ({ k: id, b: 'Bring the ' + bmLow(id), t: t[id] + leftOf1(id) })); if (l.length > 1) L.unshift({ k: 'all', b: 'Bring all of it', t: l.map(id => bmOf(id).name).join(', ') + '. One of each.' });
  setMode('play'); ask('Gerald', 'Bringing anything?', [...L, { k: 'no', b: 'Save it for later', t: 'We’ll do it with what we’ve got.' }], k => { const o = {}; for (const id of k === 'all' ? l : k === 'no' || !k ? [] : [k]) if (useIt(id)) o[BRING[id]] = 1; go(o); });
}

/* ---------- dye packs ---------- */
const dyeIn = (o, b) => b.xt && b.xt.dye && !live(b) && (o.t === 'S' || o.t === 'R' && !objects.some(q => q.b === b.id && q.t === 'S'));
function dyePop(o, b) { // the first bundle you pull sets it off
  if (o.dy || !dyeIn(o, b)) return; o.dy = 1; if (!b.dyed) { part(o.x, o.y, 34, { v: 90, c: '#ff5fb8', r: 5, life: 1.3, grow: 16, k: 2 }); part(o.x, o.y, 18, { v: 130, c: '#ff8ad0', r: 1.8, life: .7, k: 1 }); snd.play('spray', o.x, o.y); snd.play('thump', o.x, o.y); const ok = useIt('ink'); xtSay('dye', b.id, ok ? 1 : 2); if (!ok) P.pink = time + 40; hooks.toast(ok ? 'Dye pack! You cleaned it off in time.' + leftOf1('ink') : 'Dye pack! The money’s pink, so it’s worth a lot less.'); } o.dm = b.dyed === 2 ? .35 : 1;
}

/* ---------- the clerk knows the code ---------- */
function clerkCode(p, dt, b) { if (!b || !b.xt || !b.xt.key || b.code || !threat(p) || (p.cd = (p.cd || 0) + dt) < 1.5) return; xtSay('code', b.id); evSay(p, 'Okay! It’s ' + codeOf(b) + '!', '#ffe08a'); hooks.toast('You got the code to the keypad.'); }

/* ---------- the guard dog ---------- */
const DOGC = [['#2a2320', '#9a6a3a'], ['#6a4a2e', '#2a211b'], ['#4a4c52', '#8a8c92']];
function dogOut(b) { if (b.xt && b.xt.dog && b.br) { const c = DOGC[xtDice(b, 20) * 3 | 0]; mkP('dog', b.br.x, b.br.y, { b: b.id, hx: b.br.x, hy: b.br.y, shirt: c[0], hair: c[1], hood: false, umb: false, st: b.fed ? 'up' : 'idle', a: R() * TAU }); } }
function dogScare(p) { if (p.st === 'up') return; p.fear = 11; p.mad = 0; p.bk = 0; snd.play('dogs', p.x, p.y); }
function dogAI(p, dt, D, b) { // host. It naps in the back room until somebody shows up who shouldn't be there
  if (!b || !b.xt || !b.xt.dog) { p.gone = 1; return; } const home = sp => { if (hyp(p.x - p.hx, p.y - p.hy) > 9) { const s = insidePath(p, p.hx, p.hy, b); if (s) move(p, s.x, s.y, sp, dt); else move(p, p.hx, p.hy, sp, dt); } };
  if (p.st === 'up') { p.mad = 0; return; } if (p.fear > 0) { p.fear -= dt; home(118); return; } const inside = bAt(P.x, P.y) === p.b && !P.dead && !P.car, K = idx(P.x / T | 0, P.y / T | 0);
  if (!p.mad) { home(60); if (inside && p.sees && D < 190 && (!calm(b) || b.br.in.has(K))) { p.mad = 1; p.bk = p.bt0 = p.cool = 0; } return; }
  p.bk += dt; if ((p.bt0 -= dt) < 0) { p.bt0 = .42 + R() * .5; snd.play('dogs', p.x, p.y); if (R() < .45) evSay(p, pick(['WOOF!', 'WOOF! WOOF!', 'GRRR'])); } if (p.bk > 7 && !(b.alarm > 0)) { p.bk = -40; alarm(b, 'The barking gave you away.'); }
  if (!inside) { p.lose = (p.lose || 0) + dt; if (p.lose > 2.5 || hyp(p.x - p.hx, p.y - p.hy) > 340) { p.mad = 0; p.lose = 0; } home(90); return; } p.lose = 0; if (P.gun !== 'fists' && P.flash > 0 && D < 150) { dogScare(p); return; }
  p.cool -= dt; if (D < 14) { const u = D > .1 ? Math.atan2(p.y - P.y, p.x - P.x) : p.a + Math.PI; p.x += Math.cos(u) * 46 * dt; p.y += Math.sin(u) * 46 * dt; } if (D < 20) { p.a += angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)) * Math.min(1, dt * 12); if (p.cool <= 0) { p.cool = .85; p.sw = 1; snd.play('hitbody', p.x, p.y); hurtP(9, 'The guard dog got you.'); } }
  else { const s = los(p.x, p.y, P.x, P.y, blocksWalk) ? P : insidePath(p, P.x, P.y, b); if (s) move(p, s.x, s.y, 99, dt); }
}
function drawDog(c, p, o) {
  c.save(); c.translate(p.x, p.y); c.fillStyle = 'rgba(0,0,0,.36)'; c.beginPath(); c.ellipse(1.4, 2.2, 10, 5.4, p.a, 0, TAU); c.fill(); c.rotate(p.a); const mv = o.moving ? 1 : 0, k = Math.sin(p.walk * .2) * 3 * mv, lie = p.st === 'up' || !mv && !p.mad, B = p.shirt || '#2a2320', F = p.hair || '#9a6a3a', wag = p.st === 'up' ? Math.sin(blink * 16) * .7 : p.mad ? Math.sin(blink * 22) * .15 : Math.sin(blink * 1.6) * .12, ro = (x, y, a, b, r, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  if (lie) for (const s of [-1, 1]) { ro(6.5, s * 3.2, 3.6, 1.2, s * .15, F); ro(-5, s * 4.4, 3, 1.4, s * .5, B); } else for (const s of [-1, 1]) { ro(5 + k * s, s * 3, 3, 1.3, 0, F); ro(-6 - k * s, s * 3.1, 3, 1.4, 0, B); }
  c.strokeStyle = B; c.lineWidth = 1.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-12, wag * 5, -14.5, wag * 11); c.stroke(); ro(-3.6, 0, 6.4, 4.1, 0, B); ro(3, 0, 5, 4.4, 0, B); ro(3.6, 0, 3, 2.5, 0, F); c.fillStyle = '#b3261e'; c.fillRect(6.4, -3.2, 1.7, 6.4); ro(9.8, 0, 3.7, 3.3, 0, B); ro(13, 0, 2.7, 1.7, 0, F); ro(15.3, 0, .9, .9, 0, '#0d0c0d'); for (const s of [-1, 1]) { c.fillStyle = shade(B, .7); c.beginPath(); c.moveTo(7.6, s * 1.6); c.lineTo(9.6, s * 5.1); c.lineTo(11, s * 2.4); c.fill(); }
  if (p.mad) { c.fillStyle = '#fff'; c.fillRect(13.2, -1.5, 1.7, .8); c.fillRect(13.2, .7, 1.7, .8); c.fillStyle = '#ff4a38'; for (const s of [-1, 1]) { c.beginPath(); c.arc(11, s * 1.5, .7, 0, TAU); c.fill(); } } if (p.st === 'up') { ro(17, 2.4, 3.3, 2.3, .4, '#a8382f'); ro(17.6, 2.2, 1.1, .9, .4, '#f3e6d4'); } c.restore();
}

/* ---------- a warning is all you get for a trash can ---------- */
const COPSAY = ['Hey! Watch it!', 'Slow down!', 'Eyes on the road!', 'Really? The light post?', 'I saw that!'];
function copWarn() { // knocking over street stuff in front of a patrol car
  if (heat > 0 || holding() || time < (P.warnT || 0)) return; P.warnT = time + 5; if (NET.guest) { NET.tell('mk', 'warn'); return; } const c = cars.filter(c => c.patrol).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0]; P.warnN = (P.warnN || 0) + 1;
  if (c) { if (!c.evs) { c.evs = 1; c.wl = 1.1; } xtSay('cop', Math.round(c.x), Math.round(c.y - 16), R() * COPSAY.length | 0); } hooks.toast(P.warnN === 1 ? 'The cops let you off with a warning.' : pick(['Just a warning. Watch the road.', 'They let that one go.', 'Another warning.']));
}

/* ---------- every frame ---------- */
const CAMR2 = 132, CAMW2 = .36, camA2 = (b, c, i) => c.a + Math.sin(time * .6 + i * 2.4 + b.id) * .72;
function xtTick(dt) {
  if (titleish()) return; XT.white = Math.max(0, XT.white - dt * 1.1); for (const s of XT.smoke) { s.t += dt; if (s.t < 5.6 && R() < dt * 26) { const a = R() * TAU, r = Math.sqrt(R()) * SMOKER * .8 * Math.min(1, .3 + s.t); PARTS(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 1, { v: 9, c: R() < .5 ? '#b9bbb8' : '#8f9290', r: 11, life: 1.7, grow: 15, k: 2 }); } } XT.smoke = XT.smoke.filter(s => s.t < 7.5);
  for (const f of XT.fuse) { f.t -= dt; if ((f.k -= dt) < 0) { f.k = f.t > 1.4 ? .5 : .16; snd.near('pip', f.d.x, f.d.y, 1); } if (f.t <= 0 && f.mine) steelBlow(f.d); } XT.fuse = XT.fuse.filter(f => f.t > (f.mine ? 0 : -1) && !f.d.down);
  for (const f of XT.crack) { f.t += dt; if ((f.k -= dt) < 0) { f.k = .22; snd.near('click', f.d.x, f.d.y, .6); } if (f.t >= f.n && f.mine) keyOpen(f.d); } XT.crack = XT.crack.filter(f => f.t < f.n + (f.mine ? 0 : 1) && f.d.lock);
  if (P.pink > time && R() < dt * 5) PARTS(P.x, P.y, 1, { v: 16, c: '#ff5fb8', r: 1.8, life: .8, k: 1 });
  if (!NET.guest) { for (const c of cars) if (c.wl > 0 && (c.wl -= dt) <= 0) c.evs = 0; if ((XT.t -= dt) < 0) { XT.t = 1; const on = st.hm > 0; if (on !== XT.on || XT.day !== raceSt().d) { XT.day = raceSt().d; const ids = xtStores().filter(b => !b.live && !b.hot && !b.hit && nearD((b.x + b.w / 2) * T, (b.y + b.h / 2) * T) > 900).map(b => b.id); NET.ev('md', ids, on ? 1 : 0); xtDaily(ids, on); } } }
  if (P.dead || P.car || live()) return; for (const b of near.buildings) {
    if (!b.xt) continue; const D = hyp(b.fd.x - P.x, b.fd.y - P.y); if (D < 230 && !st.tips.xt && quietNow() && !hunted()) { st.tips.xt = 1; hooks.tip('Some stores got smarter. The tags over the door say what they’ve got: keypads, steel doors, cameras, dye packs, dogs. The black market sells something for every one of them, and there’s more inside.'); }
    if (!b.xt.cams || b.alarm > 0 || xtJam(b) || noPower(b)) { b.cse = 0; continue; } const on = bAt(P.x, P.y) === b.id && !calm(b) && b.cam2.some((c, i) => { const d = hyp(P.x - c.x, P.y - c.y); return d < CAMR2 && Math.abs(angd(camA2(b, c, i), Math.atan2(P.y - c.y, P.x - c.x))) < CAMW2 && los(c.x, c.y, P.x, P.y); }) && !inSmoke(P); b.cse = clamp((b.cse || 0) + (on ? dt / .7 : -dt * .6), 0, 1); if (b.cse >= 1) { b.cse = 0; snd.play('fail'); alarm(b, 'A camera saw you.'); }
  }
}

/* ---------- drawing ---------- */
function drawDark(on) {
  for (const b of near.buildings) {
    if (!XPLAN.has(b.plan) || b.home || b.op || b.shop) continue; if (b.brN !== layN) backRoom(b); const q = b.abox; if (q && on(q.x, q.y, 20)) { const j = xtJam(b), al = b.alarm > 0; g.save(); g.translate(q.x, q.y); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-5, -2, 12, 6); g.fillStyle = '#c9ccc6'; g.fillRect(-6, -3.4, 12, 6.2); g.fillStyle = '#8f958f'; g.fillRect(-6, 1.6, 12, 1.2); g.fillStyle = j ? '#3a3c3e' : al ? Math.sin(blink * 18) > 0 ? '#ff3b2a' : '#5a1812' : Math.sin(blink * 2.4) > .2 ? '#ff5a48' : '#7a2018'; g.beginPath(); g.arc(0, -.6, 1.7, 0, TAU); g.fill(); if (j) { g.fillStyle = '#2c3036'; g.fillRect(-3.6, -4.6, 7.2, 6.6); g.fillStyle = '#67e08a'; g.fillRect(-2.4, -3.4, 4.8 * clamp((b.jam - time) / 75, 0, 1), 1.6); g.strokeStyle = '#17191c'; g.lineWidth = 1; for (const s of [-2, 2]) { g.beginPath(); g.moveTo(s, -4.6); g.lineTo(s, -9); g.stroke(); } } g.restore(); }
    const x = b.xt; if (!x) continue;
    if (x.cams && on((b.x + b.w / 2) * T, (b.y + b.h / 2) * T, 260)) { const off = xtJam(b) || noPower(b); b.cam2.forEach((c, i) => { const a = off ? c.a + .9 : camA2(b, c, i); if (!off && !(b.alarm > 0)) { g.beginPath(); g.moveTo(c.x, c.y); for (let k = 0; k <= 8; k++) { const z = a - CAMW2 + k / 8 * CAMW2 * 2, d = ray(c.x, c.y, Math.cos(z), Math.sin(z), CAMR2, isOpaque); g.lineTo(c.x + Math.cos(z) * d, c.y + Math.sin(z) * d); } g.closePath(); g.fillStyle = calm(b) ? 'rgba(255,255,255,.05)' : `rgba(255,70,50,${.14 + (b.cse || 0) * .3})`; g.fill(); } g.save(); g.translate(c.x, c.y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-4, -1.6, 10, 6); g.fillStyle = off ? '#55585b' : '#d8dcde'; g.fillRect(-5, -2.8, 9.4, 5.6); g.fillStyle = '#15181a'; g.fillRect(4, -1.9, 2.6, 3.8); if (!off) { g.fillStyle = Math.sin(blink * 5) > 0 ? '#ff4a38' : '#6a1c14'; g.beginPath(); g.arc(-3, -1.2, 1, 0, TAU); g.fill(); } g.restore(); }); }
    if (b.br && (x.key || x.steel)) for (const d of b.br.doors) if (d.xm && d.lock && !d.down && on(d.x, d.y, 30)) { const w = d.hz ? d.w : d.h, F = XT.fuse.find(f => f.d === d), C = XT.crack.find(f => f.d === d); g.save(); g.translate(d.x, d.y); if (!d.hz) g.rotate(Math.PI / 2);
      if (d.xm === 'steel') { g.fillStyle = '#7f8a90'; g.fillRect(-w / 2, -4.4, w, 8.8); g.fillStyle = '#a9b3b8'; g.fillRect(-w / 2, -4.4, w, 1.5); g.fillStyle = '#5b656b'; g.fillRect(-w / 2, 2.9, w, 1.5); g.fillStyle = '#d9b31e'; for (let i = -w / 2 + 1; i < w / 2 - 3; i += 6) { g.beginPath(); g.moveTo(i, 1.4); g.lineTo(i + 3, -1.4); g.lineTo(i + 5, -1.4); g.lineTo(i + 2, 1.4); g.fill(); } g.fillStyle = '#434b50'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * (w / 2 - 2.2), 0, 1.1, 0, TAU); g.fill(); } }
      else { g.fillStyle = '#4c5f72'; g.fillRect(-w / 2, -3.6, w, 7.2); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-w / 2, -3.6, w, 1.2); g.fillStyle = '#15181c'; g.fillRect(-4.6, -5, 9.2, 10); g.fillStyle = '#c9ccc6'; for (let i = 0; i < 9; i++) g.fillRect(-3.2 + i % 3 * 2.4, -1.6 + (i / 3 | 0) * 2, 1.6, 1.3); g.fillStyle = b.code || C && C.t % .4 < .2 ? '#7fe08a' : '#ff4a38'; g.fillRect(-3.2, -4, 6.4, 1.5); }
      if (F) { g.fillStyle = '#b5432f'; g.fillRect(-5, -3, 10, 6); g.fillStyle = '#17191c'; g.fillRect(-5, -.8, 10, 1.6); g.fillStyle = F.k > .08 ? '#ff3b2a' : '#4a100a'; g.beginPath(); g.arc(0, 0, 1.6, 0, TAU); g.fill(); } g.restore(); }
  }
  for (const q of world.blacks) if (on(q.x, q.y, 130)) { // his van, with the back open, and him next to it
    const a = Math.atan2(P.y - q.y + 26, P.x - q.x - 46); if (q.van) { g.save(); g.translate(q.x - 6, q.y - 40); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(-24, -8, 54, 22); g.fillStyle = '#17181c'; rr(g, -27, -11.5, 50, 23, 4); g.fill(); g.fillStyle = '#23252b'; rr(g, -20, -9.4, 34, 18.8, 3); g.fill(); g.fillStyle = '#0c0d10'; g.fillRect(-25, -8, 4, 16); g.fillStyle = '#e08a2c'; g.fillRect(17, -8.6, 7, 17.2); g.fillStyle = '#26282d'; g.fillRect(18.2, -7.2, 4.8, 14.4); g.fillStyle = '#17181c'; g.save(); g.translate(23, -11.5); g.rotate(-.5); g.fillRect(0, -1.6, 11, 2.4); g.restore(); g.save(); g.translate(23, 11.5); g.rotate(.5); g.fillRect(0, -.8, 11, 2.4); g.restore(); g.fillStyle = '#8a1f18'; g.fillRect(-27, -9.6, 1.6, 4); g.fillRect(-27, 5.6, 1.6, 4); g.restore(); }
    person(g, { x: q.x + 46, y: q.y - 26, a, walk: 0, shirt: '#2a2330', hood: true, skin: '#c99773', hair: '#17181c', st: 'idle', kind: 'pal' }, {});
  }
}
function drawSmoke(on) { for (const s of XT.smoke) if (on(s.x, s.y, 140)) { const k = clamp(Math.min(s.t * 2.2, (7.5 - s.t) / 1.6), 0, 1), r = SMOKER * 1.25 * Math.min(1, .35 + s.t * 1.6), q = g.createRadialGradient(s.x, s.y, 4, s.x, s.y, r); q.addColorStop(0, `rgba(170,172,168,${.8 * k})`); q.addColorStop(.6, `rgba(150,152,150,${.62 * k})`); q.addColorStop(1, 'rgba(140,142,140,0)'); g.fillStyle = q; g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fill(); } }
function xtHud(F) { // tags over the front door, the jammer clock, and the flash
  const Wd = view.w, H0 = view.h, scr = (x, y) => [(x - cam.x) * cam.z + Wd / 2, (y - cam.y) * cam.z + H0 / 2]; if (XT.white > 0) { g.fillStyle = `rgba(255,252,240,${Math.min(1, XT.white * 1.2)})`; g.fillRect(0, 0, Wd, H0); }
  if (live()) return; for (const b of near.buildings) {
    if (!b.xt || !b.fd || !isOpenAt((b.x + b.w / 2) * T, (b.y + b.h / 2) * T)) continue; const inB = bAt(P.x, P.y) === b.id, D = hyp(b.fd.x - P.x, b.fd.y - P.y), l = Object.keys(b.xt).filter(k => k !== 'dog' || !b.fed); if (b.cse > .02 && inB) { const [x, y] = scr(P.x, P.y), n = 46; g.fillStyle = 'rgba(14,13,16,.8)'; g.fillRect(x - n / 2 - 2, y - 40, n + 4, 9); g.fillStyle = '#ff5a48'; g.fillRect(x - n / 2, y - 38, n * b.cse, 5); }
    if (inB || b.hot || D > 330 || !l.length) continue; const al = clamp((330 - D) / 90, 0, 1); const sd = b.abox && b.abox.x > b.fd.x ? -1 : 1; let [x, y] = b.fd.oy ? scr(b.fd.x + sd * 74, b.fd.y + b.fd.oy * 27) : scr(b.fd.x + b.fd.ox * 60, b.fd.y + 40); y -= b.fd.oy < 0 ? (l.length - 1) * 25 : 0; /* on the sidewalk, next to the door */ g.save(); g.globalAlpha = al; g.font = F(16, 800); g.textAlign = 'left';
    for (const k of l) { const q = XTRA[k], ok = q.good || hasIt(q.need) || k === 'key' && b.code || k === 'cams' && xtJam(b), c = q.good ? '#ffd24a' : ok ? '#9fe08a' : '#ff8a78', w = g.measureText(q.n).width + 34; g.fillStyle = 'rgba(14,13,16,.88)'; g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 22, 5); g.fill(); g.fillStyle = c; g.beginPath(); if (q.good) { g.arc(x - w / 2 + 14, y - 1, 5, 0, TAU); g.fill(); } else if (ok) { g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.moveTo(x - w / 2 + 9, y - 1); g.lineTo(x - w / 2 + 13, y + 3.5); g.lineTo(x - w / 2 + 20, y - 5.5); g.stroke(); } else { g.lineWidth = 2; g.strokeStyle = c; g.strokeRect(x - w / 2 + 9, y - 2, 10, 7); g.beginPath(); g.arc(x - w / 2 + 14, y - 2, 3.4, Math.PI, 0); g.stroke(); } g.fillStyle = '#f3ead4'; g.fillText(q.n, x - w / 2 + 25, y + 4.6); y += 25; } g.restore();
  }
}
let pockK = null; const pockEl = document.createElement('div'); pockEl.id = 'pock'; document.body.appendChild(pockEl); pockEl.onclick = e => { const b = e.target.closest('button'); if (b) pockUse(b.dataset.u); };
function pockHud() { // small buttons for what you can use right now
  const on = mode === 'play' && !ME.dead && !WATCH && !mini, l = on ? Object.entries(POCKKEY).filter(([, id]) => hasIt(id) && (id !== 'plates' || ME.car && !ME.pass && carKnown(ME.car)) && (id !== 'caller' || heat > 0 && !live())) : [], k = l.map(q => q[1] + hasIt(q[1])).join(); if (k === pockK) return; pockK = k;
  pockEl.innerHTML = l.map(([n, id]) => `<button data-u="${id}" aria-label="${bmOf(id).name}" tabindex="-1">${LOOK.thing(id)}<kbd>${n}</kbd><b>${hasIt(id)}</b></button>`).join('');
}
