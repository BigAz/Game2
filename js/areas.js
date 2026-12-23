// REDLINE - which parts of the city are open, and buying homes and cars.
'use strict';
const blockTier = new Uint8Array(NBX * NBY); for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) blockTier[j * NBX + i] = tierAt(i, j);
const openTier = () => MATE ? Math.max(st.hm, MATE.hm || 0) : st.hm; // online, whoever got further opens the city for both
const blockOpen = (i, j) => i >= 0 && j >= 0 && i < NBX && j < NBY && blockTier[j * NBX + i] <= openTier();
function segOpen(i, j, d) { // is the street from this junction in this direction drivable? It is if either side of it is open
  const [dx, dy] = DIRS[d]; if (!okN(i, j) || !okN(i + dx, j + dy)) return false;
  if (dx) { const a = dx > 0 ? i : i - 1; return blockOpen(a, j - 1) || blockOpen(a, j); } const b = dy > 0 ? j : j - 1; return blockOpen(i - 1, b) || blockOpen(i, b);
}
const allow = new Uint8Array(MW * MH); let gates = [];
function applyGates() { // put barriers around everything that isn't open yet
  for (const k of gates) if (solid[k] === S.GATE) solid[k] = 0; gates = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const cx = clamp(x - MX, 0, NBX * PITCH + 5), cy = clamp(y - MX, 0, NBY * PITCH + 5), i = cx / PITCH | 0, j = cy / PITCH | 0, u = cx % PITCH < 6, v = cy % PITCH < 6;
    allow[idx(x, y)] = u && v ? +(segOpen(i, j, 0) || segOpen(i, j, 1) || segOpen(i, j, 2) || segOpen(i, j, 3)) : u ? +segOpen(i, j, 1) : v ? +segOpen(i, j, 0) : +blockOpen(i, j);
  }
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const k = idx(x, y); if (allow[k] || solid[k]) continue; for (let q = 0; q < 9; q++) if (allow[k + (q % 3 - 1) + ((q / 3 | 0) - 1) * MW]) { solid[k] = S.GATE; gates.push(k); break; } }
  const c = lockC.getContext('2d'), d = c.createImageData(MW, MH); for (let k = 0; k < MW * MH; k++) if (!allow[k]) { d.data[k * 4] = 10; d.data[k * 4 + 1] = 9; d.data[k * 4 + 2] = 14; d.data[k * 4 + 3] = 188; } c.putImageData(d, 0, 0);
  chunks.clear();
}
const isOpenAt = (x, y) => { const a = x / T | 0, b = y / T | 0; return inMap(a, b) && !!allow[idx(a, b)]; };
const areaAt = (x, y) => clamp(blockTier[clamp((y / T - MX) / PITCH | 0, 0, NBY - 1) * NBX + clamp((x / T - MX) / PITCH | 0, 0, NBX - 1)], 0, TRAFFIC.length - 1);
const randType = (x, y) => pick(TRAFFIC[areaAt(x, y)]);

let gateT = 0;
function gateTick(dt) { // bump into a barrier and it tells you what opens it
  if ((gateT -= dt) > 0) return; gateT = .25; const r = P.car ? 3 : 1, a = P.x / T | 0, b = P.y / T | 0;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (solid[idx(a + x, b + y)] === S.GATE) {
    let n = 99; for (const [i, j] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [9, 0], [-9, 0], [0, 9], [0, -9]]) { const u = a + x + i, v = b + y + j; if (inMap(u, v) && !allow[idx(u, v)]) n = Math.min(n, blockTier[clamp((v - MX - 3) / PITCH | 0, 0, NBY - 1) * NBX + clamp((u - MX - 3) / PITCH | 0, 0, NBX - 1)]); }
    if (n > openTier() && HOMES[n]) { hooks.toast('Closed. The ' + HOMES[n].name + ' opens this area.'); gateT = 6; } return;
  }
}

/* ---------- homes ---------- */
const homeNow = () => world.homes[st.hm], nextHome = () => HOMES[st.hm + 1];
function buyHome() {
  const h = nextHome(); if (!h || st.cash < h.price) return false;
  st.cash -= h.price; st.hm++; applyGates(); snd.play('win'); gpsPick = st.met ? 1 : 2; gpsT = 0; save();
  hooks.opened(h, st.hm === HOMES.length - 1); hooks.changed(); return true;
}

/* ---------- cars you own ---------- */
const myCar = () => st.cars[st.car], saleCol = {}, colorFor = t => saleCol[t] || (saleCol[t] = pick(NICE[t] || PAINT)), fixPrice = q => Math.round(CARS[q.t].price * .08 / 10) * 10;
function spawnHomeCar() { // your car waits outside your place, with whatever is in its trunk
  if (P.car && P.car.mine) return; if (myCar().w) { if (CARS[myCar().t].price === 0) myCar().w = 0; else { st.car = 0; st.cars[0].w = 0; } }
  const h = { ...homeNow().park }, q = myCar(); if (MATE && cars.some(c => c.mates && hyp(c.x - h.x, c.y - h.y) < 48)) { const s = h.a ? [38, -38, 76] : [60, -60], k = s.find(d => !pushOut({ x: h.x + d, y: h.y }, 12, blocksWalk)); h.x += k || 38; } // your friend parked there first
  cars = cars.filter(c => !c.mine && (c.mates || hyp(c.x - h.x, c.y - h.y) > 34)); mkCar(q.t, h.x, h.y, h.a, { mine: 1, col: q.c });
}
function buyCar(t, out) {
  const k = CARS[t]; if (st.cash < k.price) return; if (st.trunk.length > k.trunk) { hooks.toast('Too many bags for that trunk. Sell some first.'); return; }
  st.cash -= k.price; st.cars.push({ t, c: colorFor(t) }); delete saleCol[t]; st.car = st.cars.length - 1; snd.play('win');
  if (P.car && P.car.mine) { P.x = P.car.x; P.y = P.car.y; P.car = null; } cars = cars.filter(c => !c.mine && (c.mates || hyp(c.x - out.x, c.y - out.y) > 50)); mkCar(t, out.x, out.y, out.a, { mine: 1, col: myCar().c }); hooks.toast(k.name + ' is yours. It’s parked by the street.'); hooks.changed(); save();
}
function useCar(i) { const q = st.cars[i], k = CARS[q.t]; if (st.trunk.length > k.trunk) { hooks.toast('That trunk is too small for your bags.'); return; } st.car = i; if (P.car && P.car.mine) P.car = null; spawnHomeCar(); hooks.toast(k.name + ' is out front.'); }
