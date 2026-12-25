// REDLINE - how the police think. Cars plan a route, slow down for corners, cut you off and split up to search.
// Officers on foot surround you, watch the back door, look around where they lost you, and run for their car when you drive off.
'use strict';
/* ---------- routes for cars ---------- */
const cellCost = new Uint8Array(CW * CH), BUCK = 16, buckets = Array.from({ length: BUCK }, () => []);
function costCells() { // streets are cheap, yards cost more, and squeezing past a wall costs the most
  for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) { const i = idx(x * 2, y * 2); let c = ground[i] === G.ROAD ? 2 : ground[i] === G.WALK ? 3 : 5; for (const [a, b] of [[-1, 0], [2, 0], [0, -1], [0, 2], [-1, 1], [2, 1], [1, -1], [1, 2]]) { const s = solid0[i + a + b * MW]; if (s && s !== S.FENCE && s !== S.GATE) { c += 5; break; } } cellCost[y * CW + x] = c; }
}
carField = function (F, gx, gy, far = 420) { // how far every spot is from there, for a car
  if (!cellCost[CW + 1]) costCells(); F.fill(-1); let sx = clamp(gx / T / 2 | 0, 2, CW - 3), sy = clamp(gy / T / 2 | 0, 2, CH - 3);
  out: for (let r = 0; r < 20; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (sx + i > 0 && sy + j > 0 && sx + i < CW && sy + j < CH && carOK(sx + i, sy + j)) { sx += i; sy += j; break out; }
  for (const b of buckets) b.length = 0; F[sy * CW + sx] = 0; buckets[0].push(sy * CW + sx); let left = 1;
  for (let d = 0; left > 0 && d < far; d++) { const b = buckets[d % BUCK]; while (b.length) { const i = b.pop(); left--; if (F[i] !== d) continue; const x = i % CW, y = i / CW | 0; for (let k = 0; k < 4; k++) { const a = x + (k === 0) - (k === 1), c = y + (k === 2) - (k === 3); if (a < 1 || c < 1 || a >= CW - 1 || c >= CH - 1) continue; const j = c * CW + a, n = d + cellCost[j]; if (F[j] >= 0 && F[j] <= n || !carOK(a, c)) continue; F[j] = n; buckets[n % BUCK].push(j); left++; } } }
};
const freeAt = (x, y) => { const a = x / T | 0, b = y / T | 0; if (!inMap(a, b)) return false; const s = solid[b * MW + a]; return !s || s === S.FENCE || s === S.OPEN; };
function carClear(x, y, u, v) { // could a car drive straight from here to there?
  const d = hyp(u - x, v - y), n = Math.ceil(d / 13), dx = (u - x) / (d || 1), dy = (v - y) / (d || 1); for (let i = 1; i <= n; i++) { const a = x + (u - x) * i / n, b = y + (v - y) * i / n; if (!freeAt(a - dy * 14, b + dx * 14) || !freeAt(a + dy * 14, b - dx * 14) || !freeAt(a, b)) return false; } return true;
}
function routeAhead(c, F) { // the furthest point on the route it can drive straight to, and how sharp the turn after that is
  if (c.rp && time < c.rt && c.rF === F) return c.rp; c.rt = time + .1; c.rF = F; let x = c.x / T / 2 | 0, y = c.y / T / 2 | 0; const f = (a, b) => { const v = F[b * CW + a]; return v === undefined || v < 0 ? 1e6 : v; }, path = [];
  if (f(x, y) > 1e5) out: for (let r = 1; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (f(x + i, y + j) < 1e5) { x += i; y += j; break out; }
  for (let n = 0; n < 20; n++) { let best = f(x, y), bx = 0, by = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j || i && j && (f(x + i, y) > 1e5 || f(x, y + j) > 1e5)) continue; const v = f(x + i, y + j); if (v < best) { best = v; bx = i; by = j; } } if (!bx && !by) break; x += bx; y += by; path.push([(x + .5) * 2 * T, (y + .5) * 2 * T]); }
  if (!path.length) return c.rp = { x: lk.x, y: lk.y, d: 0, bend: 0 }; let k = Math.min(1, path.length - 1); for (let i = 2; i < path.length; i++) { if (!carClear(c.x, c.y, path[i][0], path[i][1])) break; k = i; }
  const p = path[k], q = path[Math.min(path.length - 1, k + 4)], d = hyp(p[0] - c.x, p[1] - c.y); return c.rp = { x: p[0], y: p[1], d, bend: q === p ? 0 : Math.abs(angd(Math.atan2(p[1] - c.y, p[0] - c.x), Math.atan2(q[1] - p[1], q[0] - p[0]))) };
}
/* ---------- where you're going to be ---------- */
function roadAhead(x, y, vx, vy, dist) { // follow the street the way you're going
  const o = onRoad(x, y, 90); if (!o) return { x: x + vx * 2, y: y + vy * 2 }; let e = o.e, dir = o.tx * vx + o.ty * vy >= 0 ? 1 : -1, s = (dir > 0 ? o.s : e.len - o.s) + dist;
  for (let k = 0; k < 5 && s > e.len; k++) { const n = endOf(e, dir), h = roadP(e, dir, e.len, 0); let b = null, bc = -2; for (const p of n.arms) { const c = Math.cos(p.a) * h.tx + Math.sin(p.a) * h.ty; if (p.e !== e && edgeOpen(p.e) && c > bc) { bc = c; b = p.e; } } if (!b) { s = e.len; break; } s -= e.len; dir = b.a === n.id ? 1 : -1; e = b; }
  return roadP(e, dir, Math.min(s, e.len), 0);
}
function cutOff() { // the spot the second car heads for: up the road from you, or the far side of you if you're on foot
  const v = mark.car && lastSeen < 6 ? mark.car : null, sp = v ? hyp(v.vx, v.vy) : 0; if (v && sp > 60) { const p = roadAhead(lk.x, lk.y, v.vx, v.vy, clamp(sp * 3, 380, 850)); lk.ix = p.x; lk.iy = p.y; } else { const a = Math.atan2(mark.vy || Math.sin(mark.a || 0), mark.vx || Math.cos(mark.a || 0)); lk.ix = lk.x + Math.cos(a) * 170; lk.iy = lk.y + Math.sin(a) * 170; } return lk;
}
/* ---------- behind the wheel ---------- */
function dodgeCars(c, g, v) { // go round whatever is in the way instead of through it
  const a = Math.atan2(g.y - c.y, g.x - c.x), ca = Math.cos(a), sa = Math.sin(a), far = Math.min(58 + v * .6, hyp(g.x - c.x, g.y - c.y)); let hit = null, hf = far;
  const test = (o, w) => { const dx = o.x - c.x, dy = o.y - c.y, f = dx * ca + dy * sa, l = -dx * sa + dy * ca; if (f > 14 && f < hf && Math.abs(l) < w && (o.vx || 0) * ca + (o.vy || 0) * sa < v - 25) { hf = f; hit = l || .01; } };
  for (const o of cars) if (o !== c && o !== P.car && !(MATE && ALL.some(q => q.car === o))) test(o, 27); for (const p of people) if (!p.dead) test(p, 20); if (hit === null) return g;
  const s = hit > 0 ? -1 : 1, at = s => ({ x: c.x + ca * hf - sa * (hit + s * 42), y: c.y + sa * hf + ca * (hit + s * 42) }); let q = at(s); if (!freeAt(q.x, q.y)) { q = at(-s); if (!freeAt(q.x, q.y)) return { ...g, want: Math.min(g.want === undefined ? 1e9 : g.want, 60) }; } return { ...g, x: q.x, y: q.y };
}
copCarAI = function (c, dt) {
  c.rail = 0;
  if (c.block) { c.thr = 0; c.st = 0; c.brake = 1; const D = hyp(P.x - c.x, P.y - c.y); if (spots(c, D, 330) && los(c.x, c.y, P.x, P.y)) see(); if (level() === 0 ? D > viewR() + 100 : D > viewR() + 260) c.gone = 1; return; }
  const D = hyp(P.x - c.x, P.y - c.y), v = hyp(c.vx, c.vy), clear = spots(c, D, 300) && los(c.x, c.y, P.x, P.y, s => blocksWalk(s));
  if (c.crew && (clear || (!unseen && lastSeen < 2.5 && D < 320 * fogK() && P.car && los(c.x, c.y, P.x, P.y)))) see(); // an empty cop car can't see you
  if (level() === 0) { c.hunting = 0; if (c.crew && !people.some(p => p.car0 === c && !p.dead && !p.gone) && backOnPatrol(c)) return; c.thr = 0; c.brake = v > 20; if (v < 10 && D > viewR() + 100) c.gone = 1; return; }
  const slow = !P.car || hyp(P.car.vx, P.car.vy) < 45, near = hyp(lk.x - c.x, lk.y - c.y), cell = carF[(c.y / T / 2 | 0) * CW + (c.x / T / 2 | 0)], there = unseen && (hyp(lost.x - c.x, lost.y - c.y) < 150 || (cell >= 0 && cell < 9 && hyp(lost.x - c.x, lost.y - c.y) < 420));
  if (c.crew && (unseen ? there : slow && near < 175 && lastSeen < 6)) { c.hunting = 0; c.out = 1; c.thr = v > 25 ? -1 : 0; c.brake = 1; c.st = 0; if (v < 45) { let n = Math.min(c.crew, COPFOOT[level()] - onFoot()); for (; n > 0; n--) { const s = c.crew-- > 1 ? 1 : -1; mkCop(c.x - Math.sin(c.a) * s * 20, c.y + Math.cos(c.a) * s * 20, c); } } return; }
  if (!c.crew) { // nobody in it right now
    c.thr = 0; c.brake = 1; c.st = 0; const mine = people.filter(p => p.car0 === c && !p.dead); if (D > viewR() + 120 && !mine.length) c.gone = 1; c.callT = !slow && !unseen && mine.length && D > 220 ? (c.callT || 0) + dt : 0; if (c.callT > 3 || c.callT && D > viewR()) { mine.forEach(p => p.gone = 1); c.crew = mine.length; c.callT = 0; } return;
  }
  // lost you: check the street they last saw you on, then split up and drive the streets around it
  if (!unseen && lastSeen > 2.6 && !clear && (c.hunting || near < 260 || lastSeen > 5)) { if (!c.hunting) { c.f = v; c.e = undefined; if (takeLane(c)) c.hunting = 1; } if (c.hunting) { c.sp = 175; trafficAI(c, dt); c.rail = 1; c.brake = 0; return; } } else c.hunting = 0;
  if (c.miss > 0) { // took the corner too fast: skids past it before turning back
    c.miss -= dt; const o = onRoad(c.x, c.y, 120), t = o ? Math.atan2(o.ty, o.tx) : c.a, q = angd(c.a, Math.abs(angd(c.a, t)) > Math.PI / 2 ? t + Math.PI : t); c.st = clamp(q * 2.4, -1, 1); c.brake = c.miss > c.missN - .5; c.thr = v < 120 ? .6 : 0; return;
  }
  const cut = P.car && !unseen && D < 330 && hyp(P.car.vx, P.car.vy) > 70 && Math.abs(angd(c.a, Math.atan2(P.car.vy, P.car.vx))) > .8; // you're turning off
  if (cut && !c.cutY && time > (c.missT || 0)) { c.missT = time + 4; if (R() < MISSED[level()] + (P.car.max < 230 ? .3 : .03)) { c.miss = c.missN = MISS + (P.car.max < 250 ? 1.2 : 0); if (D < 500) snd.play('skid', c.x, c.y); } } c.cutY = cut;
  const flank = c.role && level() >= 2 && !unseen && lk.ix !== undefined && D > 230, at = flank ? hyp(lk.ix - c.x, lk.iy - c.y) : 1e9;
  if (flank && at < 95 && P.car && lastSeen < 3 && (c.hold = (c.hold || 0) + dt) < 5) { c.thr = 0; c.brake = 1; c.st = .5; return; } if (!flank) c.hold = 0; // waiting up the road for you
  const direct = clear && !flank; let g = direct && P.car ? tail(c, D) : direct ? { x: P.x, y: P.y, want: clamp((D - 60) * 1.6, 0, 300) } : routeAhead(c, flank && at > 60 ? carG : carF);
  const rush = unseen && c.crew && respond > 0, top = rush ? 430 : (CARS.police.max + level() * 14) * (clear || unseen ? 1 : lastSeen > 1.4 ? .7 : .92) * (P.car && !unseen && P.car.max < 230 && level() < 3 ? .9 : 1); c.max = top; c.acc = rush ? 480 : CARS.police.acc; // racing to the scene, timed to arrive when the clock runs out
  let want = g.want === undefined ? 1e9 : g.want; if (!direct) { const vb = clamp(390 - (level() < 3 ? 255 : 215) * g.bend, 90, 390); want = Math.min(want, Math.sqrt(vb * vb + 460 * Math.max(0, g.d - 26))); } // slow down in time for the corner
  if (rush && cell >= 0) want = Math.min(want, clamp((cell * 14 - 120) / Math.max(.35, respond), 100, 410)); if (P.car && !unseen && D < GAP[level()] * .8) want = Math.min(want, Math.max(0, hyp(P.car.vx, P.car.vy) - 30)); // don't climb into your back seat
  if (c !== rammer) g = dodgeCars(c, g, v); if (g.want !== undefined) want = Math.min(want, g.want); const da = angd(c.a, Math.atan2(g.y - c.y, g.x - c.x)); if (Math.abs(da) > .9) want = Math.min(want, 150); c.brake = 0;
  if (c.rev > 0) { c.rev -= dt; c.thr = -1; c.st = -Math.sign(da || 1); } else {
    c.st = clamp(da * 2.6, -1, 1); c.thr = v > want + 45 ? -1 : v > want + 8 ? 0 : v > want - 10 ? .35 : Math.abs(da) > 1 ? .5 : 1; c.brake = v > want + 120;
    c.stuck = v < 18 && want > 40 ? (c.stuck || 0) + dt : 0; if (c.stuck > .7) { c.rev = .7 + R() * .4; c.stuck = 0; c.rt = 0; }
  }
  if (deadly() && clear && D < 230) { c.cool = (c.cool || 1) - dt; if (c.cool < 0) { c.cool = .55 + R() * .5; const a = Math.atan2(P.y - c.y, P.x - c.x) + (R() - .5) * .22; shoot({ x: c.x, y: c.y, car: c }, a, 0, 7, 1); snd.play('pistol', c.x, c.y); } }
};
function huntStreet(c, n, arms, h) { // which way to go while searching: the way you were headed, and not where another car is already looking
  const a = lost.va === undefined ? 0 : lost.va, k = ((c.id * 1e4 | 0) % 5 - 2) * .55, r = 260 + lastSeen * 60, tx = lost.x + Math.cos(a + k) * r, ty = lost.y + Math.sin(a + k) * r; let b = null, bs = -1e9;
  for (const p of arms) { const dx = tx - n.x, dy = ty - n.y, d = hyp(dx, dy) || 1, s = (Math.cos(p.a) * dx + Math.sin(p.a) * dy) / d + .35 * (Math.cos(p.a) * h.tx + Math.sin(p.a) * h.ty) - (cars.some(q => q !== c && q.hunting && q.e === p.e.id) ? 1.1 : 0) - (c.lastE === p.e.id ? .8 : 0) + R() * .4; if (s > bs) { bs = s; b = p.e; } } c.lastE = c.e; return b;
}
/* ---------- on foot ---------- */
function exitsOf(b) { // the ways out of a building
  if (b.ex && b.exN === layN) return b.ex; b.exN = layN; b.ex = []; for (const d of doors) if (d.b === b.id) for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const u = d.x + x * (d.w / 2 + 14), v = d.y + y * (d.h / 2 + 14), k = idx(u / T | 0, v / T | 0); if (!bmap[k] && !blocksWalk(solid[k])) { b.ex.push({ x: d.x + x * (d.w / 2 + 20), y: d.y + y * (d.h / 2 + 20), dx: d.x, dy: d.y }); break; } } return b.ex;
}
const FR2 = 34, FW2 = FR2 * 2 + 1, q2 = new Int32Array(FW2 * FW2);
function goTo(p, x, y, sp, dt) { // walk there, round corners and through doors
  if (hyp(x - p.x, y - p.y) < 260 && los(p.x, p.y, x, y, blocksWalk)) { chaseStep(p, { x, y }, sp, dt); return; }
  if (!p.fd || hyp(x - p.fgx, y - p.fgy) > 24 || time > p.fdT) { p.fdT = time + 2.5; p.fgx = x; p.fgy = y; const F = p.fd = p.fd || new Int16Array(FW2 * FW2); F.fill(-1); const X = p.fdx = (x / T | 0) - FR2, Y = p.fdy = (y / T | 0) - FR2; let h = 0, t = 0; const c = FR2 * FW2 + FR2; F[c] = 0; q2[t++] = c; while (h < t) { const i = q2[h++], a = i % FW2, b = i / FW2 | 0; for (let k = 0; k < 4; k++) { const u = a + (k === 0) - (k === 1), v = b + (k === 2) - (k === 3); if (u < 0 || v < 0 || u >= FW2 || v >= FW2) continue; const j = v * FW2 + u; if (F[j] >= 0 || !inMap(X + u, Y + v) || !footOK(solid[idx(X + u, Y + v)])) continue; F[j] = F[i] + 1; q2[t++] = j; } } }
  const a = (p.x / T | 0) - p.fdx, b = (p.y / T | 0) - p.fdy, f = (u, v) => u < 0 || v < 0 || u >= FW2 || v >= FW2 || p.fd[v * FW2 + u] < 0 ? 9999 : p.fd[v * FW2 + u]; let best = f(a, b), bx = 0, by = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j || i && j && (f(a + i, b) > 9998 || f(a, b + j) > 9998)) continue; const v = f(a + i, b + j) + (i && j ? .4 : 0); if (v < best) { best = v; bx = i; by = j; } }
  chaseStep(p, bx || by ? { x: (a + p.fdx + bx + .5) * T, y: (b + p.fdy + by + .5) * T } : { x, y }, sp, dt);
}
function rideBack(p, dt) { // you drove off: back in the car, fast
  const c = p.car0; if (!c || c.boom || c === P.car || c.taken || !cars.includes(c) || hyp(p.x - c.x, p.y - c.y) > 380) return false; if (hyp(p.x - c.x, p.y - c.y) < 32) { p.gone = 1; c.crew = (c.crew || 0) + 1; return true; } goTo(p, c.x, c.y, 112, dt); return true;
}
function lookAround(p, dt) { // where did he go? Check the corners, look both ways, try the next spot
  if (p.look2 > 0) { p.look2 -= dt; p.a += Math.sin(time * 2.4 + p.nid) * dt * 2.6; return; } const d = p.hq ? hyp(p.hq.x - p.x, p.hq.y - p.y) : 0; if (!p.hq || d < 13 || (p.hqT -= dt) < 0) { if (p.hq && d < 13) p.look2 = .6 + R(); p.hq = null; p.hqT = 6; for (let k = 0; k < 14 && !p.hq; k++) { const a = (lost.va || 0) + (R() - .5) * (k < 7 ? 2.4 : TAU), r = 40 + R() * (90 + lastSeen * 22), x = lost.x + Math.cos(a) * r, y = lost.y + Math.sin(a) * r, i = idx(x / T | 0, y / T | 0); if (inMap(x / T | 0, y / T | 0) && allow[i] && !blocksWalk(solid[i]) && ground[i] !== G.WATER && hyp(x - p.x, y - p.y) < 420 && !people.some(q => q !== p && q.hq && hyp(q.hq.x - x, q.hq.y - y) < 70)) p.hq = { x, y }; } if (!p.hq) { p.look2 = 1; } return; }
  goTo(p, p.hq.x, p.hq.y, 66, dt);
}
function clearShot(p) { // don't shoot through your partner
  const dx = P.x - p.x, dy = P.y - p.y, D = hyp(dx, dy) || 1; return !people.some(q => { if (q === p || q.kind !== 'cop' || q.dead) return false; const f = ((q.x - p.x) * dx + (q.y - p.y) * dy) / D, l = Math.abs(-(q.x - p.x) * dy + (q.y - p.y) * dx) / D; return f > 10 && f < D - 8 && l < 11; });
}
function surround(p, D) { // everybody comes from a different side
  const l = people.filter(q => q.kind === 'cop' && !q.dead && ours(q) && hyp(q.x - P.x, q.y - P.y) < 260); if (l.length < 2 || D < 46 || P.car) return P; const base = Math.atan2(l[0].y - P.y, l[0].x - P.x), k = l.indexOf(p), a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.min(1.5, TAU / l.length), r = clamp(D * .5 - 14, 0, 74), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; return los(p.x, p.y, x, y, blocksWalk) ? { x, y } : P;
}
copAI = function (p, dt, D) {
  p.muz -= dt; if (p.down > 0) { p.down -= dt; return; } if (level() === 0) { if (backToCar(p, dt)) return; move(p, p.x + Math.cos(p.a) * 9, p.y + Math.sin(p.a) * 9, 30, dt); return; }
  if (p.side === undefined) { p.side = copN++ % 2 ? 1 : -1; p.hold = copN % 2 === 0; }
  if (P.car && !P.dead && D > 120 && hyp(P.car.vx, P.car.vy) > 70 && rideBack(p, dt)) { if (p.sees && spots(p, D, 420)) see(); return; }
  if (p.sees && !P.dead && spots(p, D, P.car ? 420 : 300)) {
    see(); p.hq = null; if (D < 265 && !deadly()) { arrestAI(p, dt, D); return; } p.zap = 0; if (D < 265) {
      const ok = clearShot(p); if (ok) fireAt(p, D, dt); else p.a += clamp(angd(p.a, Math.atan2(P.y - p.y, P.x - p.x)), -4 * dt, 4 * dt); const to = Math.atan2(P.y - p.y, P.x - p.x), aimed = P.gun !== 'fists' && !P.car && Math.abs(angd(P.a, to + Math.PI)) < .22;
      const go = (a, v) => { const x = p.x + Math.cos(a) * 12, y = p.y + Math.sin(a) * 12; if (blocksWalk(tileAt(x, y))) { p.side = -p.side; return; } p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; p.walk += v * dt; };
      if (p.hp < 25 && D < 170) go(to + Math.PI, 70); // hurt: back off, keep shooting
      else if (aimed || !ok) go(to + p.side * 1.45, 74); // you're aiming at them, or a partner's in the way: step aside
      else if (D > 130) go(to + p.side * .65, 58); // spread out and close in from the sides
      else go(to + p.side * Math.PI / 2, 26); return;
    }
  }
  const b = buildings[bAt(lk.x, lk.y)]; // you're inside: half of them take a door each, the rest come in
  if (b && !b.tower && p.hold && bAt(p.x, p.y) !== b.id && lastSeen < 16) { const l = exitsOf(b), taken = i => people.some(q => q !== p && q.post === i && q.postB === b.id && !q.dead && !q.gone); if (p.postB !== b.id || !l[p.post]) { const o = l.map((e, i) => [hyp(e.x - p.x, e.y - p.y), i]).filter(e => !taken(e[1])).sort((a, c) => c[0] - a[0]); p.postB = b.id; p.post = o.length ? o[0][1] : -1; } const e = l[p.post]; if (e) { if (hyp(e.x - p.x, e.y - p.y) < 13) p.a += clamp(angd(p.a, Math.atan2(e.dy - p.y, e.dx - p.x)), -4 * dt, 4 * dt); else goTo(p, e.x, e.y, 88, dt); return; } }
  if (!unseen && lastSeen > 4 && hyp(lost.x - p.x, lost.y - p.y) < 520) { lookAround(p, dt); return; }
  const s = footStep(p); if (s) chaseStep(p, s, unseen ? 88 : winded(p, dt), dt);
};
