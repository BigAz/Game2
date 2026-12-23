// REDLINE - which parts of the city are open, and buying homes and cars.
'use strict';
const blockTier = new Uint8Array(NBX * NBY); for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) blockTier[j * NBX + i] = tierAt(i, j);
const openTier = () => st.hm; // online you both live in the same place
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
  const h = nextHome(); if (!h || st.stash.cash < h.price) return false; st.stash.cash -= h.price; // homes are paid for out of the safe
  st.hm++; applyGates(); snd.play('win'); gpsPick = st.met ? 1 : 2; gpsT = 0; save();
  louNews('home'); hooks.opened(h, st.hm === HOMES.length - 1); hooks.changed(); return true;
}

/* ---------- cars you own ---------- */
const myCar = () => st.cars[st.car], saleCol = {}, colorFor = t => saleCol[t] || (saleCol[t] = pick(NICE[t] || PAINT)), fixPrice = q => Math.round(CARS[q.t].price * .08 / 10) * 10;
const spawnHomeCar = () => { if (!(P.car && P.car.mine)) carHome(); }, friendHasCar = () => MATE && MATE.car && MATE.car.mine && !MATE.pass;
function buyCar(t, out) {
  const k = CARS[t], busy = friendHasCar(); if (st.cash < k.price) return; if (!busy && st.trunk.length > k.trunk) { hooks.toast('Too many bags for that trunk. Sell some first.'); return; }
  st.cash -= k.price; st.cars.push({ t, c: colorFor(t) }); delete saleCol[t]; snd.play('win'); if (busy) { hooks.toast(k.name + ' is yours. It’s at home, because ' + MATE.name + ' has your other car out.'); hooks.changed(); save(); return; } st.car = st.cars.length - 1;
  if (P.car && P.car.mine) { P.x = P.car.x; P.y = P.car.y; P.car = null; P.pass = 0; } carAt(out); hooks.toast(k.name + ' is yours. It’s parked by the street.'); hooks.changed(); save();
}
function useCar(i) { const q = st.cars[i], k = CARS[q.t]; if (friendHasCar()) { hooks.toast(MATE.name + ' is driving your car. You can only have one out.'); return; } if (st.trunk.length > trunkHas(q)) { hooks.toast('That trunk is too small for your bags.'); return; } st.car = i; if (P.car && P.car.mine) { P.car = null; P.pass = 0; } carHome(1); hooks.toast(k.name + ' is out front.'); }
