// REDLINE - which parts of the city are open, and buying homes and cars.
'use strict';
const blockTier = new Uint8Array(NBX * NBY); for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) blockTier[j * NBX + i] = tierAt(i, j);
const blockNice = blockTier.map(t => HOMES[t] ? HOMES[t].nice : 5);
const openTier = () => st.hm; // online you all live in the same place
const blockOpen = (i, j) => i >= 0 && j >= 0 && i < NBX && j < NBY && blockTier[j * NBX + i] <= openTier();
const tileTier = k => { const b = blockTile(k % MW, k / MW | 0), e = owner[k] >= 0 && edges[owner[k]]; return b >= 0 ? blockTier[b] : e ? Math.min(...e.blocks.map(([i, j]) => blockTier[j * NBX + i])) : 99; }; // which home opens this spot. A street is open if either side of it is
const allow = new Uint8Array(MW * MH); let gates = []; const gateWas = new Map(); // what stood where a barrier is now
function applyGates() { // put barriers around everything that isn't open yet
  for (const k of gates) if (solid[k] === S.GATE) solid[k] = gateWas.get(k) || 0; gates = []; gateWas.clear();
  const eo = edges.map(e => +(e.blocks.length > 0 && edgeOpen({ ...e, gone: 0 }))), no = nodes.map(n => n.arms.some(p => eo[p.e.id]));
  for (let k = 0, y = 0; y < MH; y++) for (let x = 0; x < MW; x++, k++) {
    if (y >= CITYH) { allow[k] = 1; continue; }
    const b = blockTile(x, y); if (b >= 0) { allow[k] = +(blockTier[b] <= openTier()); continue; } const o = owner[k]; allow[k] = o < 0 ? 0 : eo[o]; if (o >= 0 && !eo[o]) { const e = edges[o]; for (const n of [e.a, e.b]) if (no[n] && hyp(nodes[n].x - x * T - 8, nodes[n].y - y * T - 8) < (nodes[n].ring ? RING + 44 : 118)) allow[k] = 1; }
  }
  tidyEdge(); for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const k = idx(x, y); if (allow[k] || solid[k] && solid[k] !== S.TREE && solid[k] !== S.FENCE) continue; for (let q = 0; q < 9; q++) if (allow[k + (q % 3 - 1) + ((q / 3 | 0) - 1) * MW]) { if (solid[k]) gateWas.set(k, solid[k]); solid[k] = S.GATE; gates.push(k); break; } }
  const c = lockC.getContext('2d'), d = c.createImageData(MW, MH); for (let k = 0; k < MW * MH; k++) if (!allow[k] && ground[k] !== G.WATER) { d.data[k * 4] = 10; d.data[k * 4 + 1] = 9; d.data[k * 4 + 2] = 14; d.data[k * 4 + 3] = 160; } c.putImageData(d, 0, 0);
  lineUp(); chunks.clear();
}
/* The barriers stand on tiles, so along a curved street they'd climb it like stairs. This follows them from tile to
   tile, smooths the line out, keeps real corners sharp, and sets the blocks down end to end along it. */
function tidyEdge() { // no one-tile spikes or notches along the edge of what's open: each street tile goes with most of the ground around it
  const own = k => owner[k] >= 0 && blockTile(k % MW, k / MW | 0) < 0, land = k => owner[k] >= 0 || blockTile(k % MW, k / MW | 0) >= 0; let edge = []; for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) { const k = idx(x, y); if (allow[k] !== allow[k + 1]) edge.push(k, k + 1); if (allow[k] !== allow[k + MW]) edge.push(k, k + MW); }
  const near = new Set(); for (const k of edge) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (own(k + i + j * MW)) near.add(k + i + j * MW);
  for (let n = 0; n < 4; n++) { const flip = []; for (const k of near) { const x = k % MW, y = k / MW | 0; if (x < 3 || y < 3 || x > MW - 4 || y > MH - 4) continue; let a = 0, c = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = k + i + j * MW; if (!land(q)) continue; c++; a += allow[q]; } if (allow[k] ? a * 2 < c : a * 2 > c) flip.push(k); } if (!flip.length) break; for (const k of flip) allow[k] = allow[k] ? 0 : 1; }
}
let blockades = new Map(); // which pieces to draw in each chunk of ground
function lineUp() {
  const on = k => solid[k] === S.GATE, N4 = [1, MW, -1, -MW], link = new Map(), P0 = k => ({ x: (k % MW + .5) * T, y: ((k / MW | 0) + .5) * T, k }); blockades = new Map();
  for (const k of gates) { const l = N4.filter(d => on(k + d)).map(d => k + d); for (const a of [1, -1]) for (const b of [MW, -MW]) if (on(k + a + b) && !on(k + a) && !on(k + b)) l.push(k + a + b); link.set(k, l); }
  const arm = (k, d) => { let n = 0; while (n < 4 && on(k + d * (n + 1))) n++; return n; }, stop = new Set(); // where a line starts or ends: loose ends, three-way joins and square corners
  for (const [k, l] of link) if (l.length !== 2) stop.add(k); else { const [a, b] = l.map(q => q - k); if (a !== -b && N4.includes(a) && N4.includes(b) && arm(k, a) > 3 && arm(k, b) > 3) stop.add(k); }
  const put = b => { const r = b.l / 2 + 20; for (const cx of new Set([(b.x - r) / T / CS | 0, (b.x + r) / T / CS | 0])) for (const cy of new Set([(b.y - r) / T / CS | 0, (b.y + r) / T / CS | 0])) { const q = cx * 1000 + cy; blockades.has(q) ? blockades.get(q).push(b) : blockades.set(q, [b]); } };
  const done = new Set(), key = (a, b) => a < b ? a + '-' + b : b + '-' + a, lay = (l, loop) => {
    const p = l.map(P0), n = p.length - 1, q = p.map((o, i) => { let x = 0, y = 0, c = 0; const r = loop ? 5 : Math.min(5, i, n - i); for (let j = i - r; j <= i + r; j++) { const z = p[loop ? (j + n) % n : j]; x += z.x; y += z.y; c++; } return { x: x / c, y: y / c, r: ground[o.k] === G.ROAD ? 1 : 0 }; });
    if (n < 1) { put({ x: p[0].x, y: p[0].y, a: 0, l: 15, r: q[0].r }); return; }
    if (!loop) for (const [i, j] of [[0, 1], [n, n - 1]]) if (link.get(l[i]).length === 1) { const dx = q[i].x - q[j].x, dy = q[i].y - q[j].y, d = hyp(dx, dy) || 1; q[i].x += dx / d * 8; q[i].y += dy / d * 8; } // reach the far edge of the last tile
    for (let i = 0; i < n;) { // a stretch on the road, or a stretch off it
      let e = i + 1; while (e < n && q[e].r === q[i].r) e++; const s = [0]; for (let j = i + 1; j <= e; j++) s.push(s[s.length - 1] + hyp(q[j].x - q[j - 1].x, q[j].y - q[j - 1].y)); const len = s[s.length - 1], m = Math.max(1, Math.round(len / 32)), at = u => { let j = 1; while (j < s.length - 1 && s[j] < u) j++; const t = (u - s[j - 1]) / (s[j] - s[j - 1] || 1), a = q[i + j - 1], b = q[i + j]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
      for (let j = 0; j < m; j++) { const a = at(len * j / m), b = at(len * (j + 1) / m); put({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, a: Math.atan2(b.y - a.y, b.x - a.x), l: hyp(b.x - a.x, b.y - a.y), r: q[i].r }); } i = e;
    }
  };
  const walk = (a, b) => { const l = [a]; let p = a, k = b; for (;;) { done.add(key(p, k)); l.push(k); if (stop.has(k) || k === a) return l; const n = link.get(k).find(q => q !== p); p = k; k = n; } };
  for (const k of stop) { const l = link.get(k); if (!l.length) lay([k]); for (const n of l) if (!done.has(key(k, n))) lay(walk(k, n)); if (l.length > 1) { const o = P0(k); put({ x: o.x, y: o.y, a: 0, l: 0, r: 0 }); } } // a post where lines meet
  for (const [k, l] of link) if (l.length === 2 && !done.has(key(k, l[0]))) lay(walk(k, l[0]), 1);
}
function offBlocks(o, r) { // the solid part of a barrier is the line you can see
  const l = blockades.get((o.x / T / CS | 0) * 1000 + (o.y / T / CS | 0)); if (!l) return; r += 3.9;
  for (const b of l) { const dx = o.x - b.x, dy = o.y - b.y, R0 = b.l / 2 + r; if (dx > R0 || dx < -R0 || dy > R0 || dy < -R0) continue; const c = Math.cos(b.a), s = Math.sin(b.a), u = clamp(dx * c + dy * s, -b.l / 2, b.l / 2), nx = dx - u * c, ny = dy - u * s, d = hyp(nx, ny); if (d >= r || d < .01) continue; o.x += nx / d * (r - d); o.y += ny / d * (r - d); }
}
const isOpenAt = (x, y) => { const a = x / T | 0, b = y / T | 0; return inMap(a, b) && !!allow[idx(a, b)]; };
const areaAt = (x, y) => { const [i, j] = cellOf(x / T, y / T); return clamp(blockNice[clamp(j, 0, NBY - 1) * NBX + clamp(i, 0, NBX - 1)], 0, TRAFFIC.length - 1); };
const randType = (x, y) => pick(TRAFFIC[areaAt(x, y)]);

let gateT = 0;
function gateTick(dt) { // bump into a barrier and it tells you what opens it
  if ((gateT -= dt) > 0) return; gateT = .25; const r = P.car ? 3 : 1, a = P.x / T | 0, b = P.y / T | 0;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (solid[idx(a + x, b + y)] === S.GATE) {
    let n = 99; for (const [i, j] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [9, 0], [-9, 0], [0, 9], [0, -9]]) { const u = a + x + i, v = b + y + j; if (inMap(u, v) && !allow[idx(u, v)]) n = Math.min(n, tileTier(idx(u, v))); }
    if (n > openTier() && n < 99 && HOMES[n]) { hooks.toast('Closed. The ' + HOMES[n].name + ' opens this area.'); gateT = 6; } return;
  }
}

/* ---------- homes ---------- */
const homeNow = () => world.homes[st.hm], nextHome = () => HOMES[st.hm + 1];
function buyHome() {
  const h = nextHome(); if (!h || st.stash.cash < h.price) return false; st.stash.cash -= h.price; // homes are paid for out of the safe
  st.hm++; applyGates(); snd.play('win'); gpsHold = null; gpsPick = Math.max(0, GPSTO().findIndex(m => m && m.l === (st.met ? 'Home' : 'Gerald'))); gpsT = 0; save();
  louNews('home'); hooks.opened(h, st.hm === HOMES.length - 1); hooks.changed(); return true;
}

/* ---------- cars you own ---------- */
const myCar = () => st.cars[st.car], saleCol = {}, colorFor = t => saleCol[t] || (saleCol[t] = pick(NICE[t] || PAINT)), fixPrice = q => Math.round(Math.min(CARS[q.t].price, 900000) * .08 / 10) * 10;
const spawnHomeCar = () => { if (!(P.car && P.car.mine)) carHome(); }, friendHasCar = () => MATES.find(q => q.car && q.car.mine && !q.pass);
function buyCar(t, out) {
  const k = CARS[t], busy = friendHasCar(); if (st.cash < k.price) return; if (!busy && st.trunk.length > k.trunk) { hooks.toast('Too many bags for that trunk. Sell some first.'); return; }
  st.cash -= k.price; st.cars.push({ t, c: colorFor(t) }); delete saleCol[t]; snd.play('win'); hooks.others('bought a new car: ' + k.name + '.'); if (busy) { hooks.toast(k.name + ' is yours. It’s at home, because ' + busy.name + ' has your other car out.'); hooks.changed(); save(); return; } st.car = st.cars.length - 1;
  if (P.car && P.car.mine) { P.x = P.car.x; P.y = P.car.y; P.car = null; P.pass = 0; } carAt(out); hooks.toast(k.name + ' is yours. It’s parked by the street.'); hooks.changed(); save();
}
function useCar(i) { const q = st.cars[i], k = CARS[q.t]; const fr = friendHasCar(); if (fr) { hooks.toast(fr.name + ' is driving your car. You can only have one out.'); return; } if (st.trunk.length > trunkHas(q)) { hooks.toast('That trunk is too small for your bags.'); return; } st.car = i; if (P.car && P.car.mine) { P.car = null; P.pass = 0; } carHome(1); hooks.toast(k.name + ' is out front.'); hooks.others('got the ' + k.name + ' out.'); }
