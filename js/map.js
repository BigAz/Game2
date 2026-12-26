// REDLINE - the world: tiles, buildings, rooms, windows, doors.
'use strict';
const T = 16;                      // tile size in world pixels
const NBX = 28, NBY = 23, MX = 14, PITCH = 52; // blocks across and down, the edge, and how far apart they are. A block is 30 tiles, the rest is street
/* The city is planned on a straight grid and then bent, so it doesn't look like a box. SWAY pushes each row of blocks to the
   right and LIFT pushes each column down, smoothly, so every street, the river and the railroad curve along with it. [row or column, how many tiles] */
const SWAY = [[0, 46], [5.5, 88], [14, 24], [23, 70]], LIFT = [[0, 72], [9, 16], [19.6, 88], [28, 88]];
const BO = 3 + (PITCH - 30) / 2, MW = MX + NBX * PITCH + 124, CITYH = MX + NBY * PITCH + 106, MH = CITYH + 150; // where a block starts, and the map size in tiles. The rows below CITYH aren't part of the city, see under() in under.js
const bendy = P => { const t = new Float32Array(2200); for (let k = 0; k < 2200; k++) { const q = clampN((k - 200 - MX - 3) / PITCH, 0, P[P.length - 1][0]); let i = 1; while (i < P.length - 1 && P[i][0] < q) i++; const [a, u] = P[i - 1], [b, v] = P[i]; t[k] = u + (v - u) * (1 - Math.cos(Math.PI * (q - a) / (b - a))) / 2; } return n => { const f = Math.max(0, Math.min(2198, n + 200)), i = f | 0; return t[i] + (t[i + 1] - t[i]) * (f - i); }; }, clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const sway = bendy(SWAY), lift = bendy(LIFT);
const unbend = (x, y) => { let u = x - sway(y - 50), v = y - lift(u); u = x - sway(v); v = y - lift(u); u = x - sway(v); return [u, y - lift(u)]; }; // from a tile on the map back to the straight plan
const cellOf = (x, y) => { const [u, v] = unbend(x, y); return [Math.floor((u - MX - 3) / PITCH), Math.floor((v - MX - 3) / PITCH)]; }; // which block a tile is in, or next to
const bX = (i, j) => Math.round(MX + i * PITCH + BO + sway(MX + j * PITCH + BO + 15)), bY = (i, j) => Math.round(MX + j * PITCH + BO + lift(MX + i * PITCH + BO + 15)); // the top left corner of a block
const railX = y => { const c = MX + 5 * PITCH + BO + 15; return (c + sway(y / 16 - lift(c))) * 16; }, railA = y => Math.atan2(16, railX(y + 8) - railX(y - 8)); // the railroad, by how far down you are

// ground kinds
const G = { GRASS: 0, ROAD: 1, WALK: 2, LOT: 3, WATER: 4, SAND: 5, MOON: 6, WOOD: 10, TILE: 11, RED: 12, MARBLE: 13, CONC: 14, BLUE: 15, STEEL: 16, OAK: 17, WHITE: 18, SLATE: 19 };
// what stands on a tile
const S = { NONE: 0, WALL: 1, GLASS: 2, BROKEN: 3, DOOR: 4, OPEN: 5, PROP: 6, TREE: 7, VAULT: 8, FENCE: 9, ROCK: 10, GATE: 11, BARS: 12 }; // GATE = the barriers around parts of the city you haven't unlocked

const ground = new Uint8Array(MW * MH), solid = new Uint8Array(MW * MH), furn = new Uint8Array(MW * MH), bmap = new Uint16Array(MW * MH);
const treeAt = new Map(), props = []; // props: hydrants, bins, mailboxes, benches
const doorAt = new Map(), glassAt = new Map();
const wrecks = [], canopies = [], courts = [], pitches = []; // junked cars, gas station roofs, basketball courts
const buildings = [null], objects = [], doors = [], lasers = [], trees = [], lamps = [], parkSpots = [];
const idx = (x, y) => y * MW + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const isOpaque = s => s === S.WALL || s === S.DOOR || s === S.VAULT || s === S.ROCK;
const blocksWalk = s => s === S.WALL || s === S.GLASS || s === S.DOOR || s >= S.PROP;
const blocksShot = s => s === S.WALL || s === S.DOOR || s === S.VAULT || s === S.TREE || s === S.ROCK;

let seed = 77;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rpick = a => a[(rnd() * a.length) | 0];

const FLOORS = { // [run-down areas, nice areas]
  house: [G.WOOD, G.OAK], villa: [G.OAK, G.OAK], trailer: [G.WOOD, G.WOOD], shop: [G.TILE, G.WHITE], store: [G.WHITE, G.WHITE], mart: [G.TILE, G.WHITE], ammo: [G.CONC, G.SLATE], hardware: [G.CONC, G.CONC], pawnshop: [G.WOOD, G.WOOD], warehouse: [G.CONC, G.CONC], office: [G.BLUE, G.SLATE], mansion: [G.RED, G.RED],
  redline: [G.STEEL, G.STEEL], studio: [G.BLUE, G.BLUE], garage: [G.CONC, G.CONC], hometrailer: [G.WOOD, G.WOOD], apartment: [G.WOOD, G.WOOD], rowhouse: [G.OAK, G.OAK], hillhouse: [G.OAK, G.OAK], condo: [G.WHITE, G.WHITE], jewelry: [G.MARBLE, G.MARBLE], bank: [G.MARBLE, G.MARBLE], museum: [G.MARBLE, G.MARBLE], florist: [G.OAK, G.OAK], liquor: [G.WOOD, G.OAK], motel: [G.BLUE, G.OAK], club: [G.CONC, G.SLATE], laundry: [G.TILE || G.CONC, G.CONC], hideout: [G.CONC, G.CONC], hall: [G.WOOD, G.BLUE] };
for (const k in FLOORS_X) FLOORS['lv_' + k] = [G[FLOORS_X[k]], G[FLOORS_X[k]]];

// what each lootable thing is worth, multiplied by the building's tier
// smash = taps of F to break it open, grabs = taps to empty it, pull = taps to rip it loose
const LOOT = {
  R: { name: 'register', smash: 3, grabs: 4, w: 1, cash: [60, 130] },
  C: { name: 'display case', smash: 2, grabs: 3, val: 75, w: 1, item: 'jewelry' },
  S: { name: 'safe', crack: 1, grabs: 5, val: 340, w: 2, item: 'safe bundle' },
  l: { name: 'laptop', pull: 2, val: 90, w: 1, item: 'laptop' },
  T: { name: 'TV', pull: 4, val: 140, w: 3, item: 'TV' },
  j: { name: 'dresser', smash: 1, grabs: 3, val: 110, w: 1, item: 'jewelry box' },
  m: { name: 'crate', smash: 3, grabs: 2, val: 90, w: 2, item: 'crate goods' },
  P: { name: 'artwork', pull: 4, val: 260, w: 2, item: 'artwork' },
  X: { name: 'strongbox', smash: 3, grabs: 5, val: 900, w: 3 },
  meter: { name: 'parking meter', smash: 4, grabs: 2, cash: [10, 26], pocket: 1 }, // pocket = loose change, no bag needed
  stash: { name: 'gang stash', smash: 3, grabs: 6, val: 460, w: 2 },
  A: { name: 'gun locker', smash: 4, grabs: 3, guns: 1, w: 0 }, // ammo and a vest, only in gang hideouts
  Q: { name: 'washer', smash: 3, grabs: 2, cash: [8, 20], pocket: 1 },
  E: { name: 'dryer', smash: 1, grabs: 3, val: 110, w: 1 },
  U: { name: 'safe', pick: 1, grabs: 6, val: 800, w: 2 }, // needs lock picks, see locks.js
  M: { name: 'cash table', smash: 0, grabs: 5, cash: [90, 150], pocket: 1 },
  vend: { name: 'vending machine', smash: 4, grabs: 3, cash: [35, 80], pocket: 1 },
  atm: { name: 'ATM', smash: 10, grabs: 6, val: 520, w: 2 },
};

let BT = 0; // how nice the block being built is: 0 is The Flats, 5 is Downtown
function stamp(plan, ox, oy, o) { // claim the ground. The rooms come later, in layOut
  const h = PLANS[plan][0].length, w = PLANS[plan][0][0].length, id = buildings.length;
  const b = { id, plan, flip: !!o.flip, x: ox, y: oy, w, h, name: o.name || '', roof: o.roof || '#7a4a44', sign: o.sign, job: o.job, tier: o.tier || 1, area: BT, open: !!o.open, home: o.home, store: o.store, spawns: [], live: false, alarm: 0, resetAt: 0, shop: o.shop, hf: o.hf, safe: o.safe };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = idx(ox + x, oy + y); bmap[i] = id; ground[i] = FLOORS[plan][BT > 2 ? 1 : 0]; }
  buildings.push(b); return b;
}
function fillPlan(b, v, mirror) { // put one of the floor plans into a building
  let rows = PLANS[b.plan][v]; if (mirror) rows = rows.map(r => [...r].reverse().join('')); if (b.flip) rows = rows.slice().reverse();
  const h = b.h, w = b.w, id = b.id, ox = b.x, oy = b.y; b.lay = v; b.rows = rows; b.spawns = []; b.spot = b.box = b.score = b.dance = undefined;
  const at = (x, y) => (rows[y] || '')[x] || ' ';
  const seen = new Set(), key = (x, y) => x + ',' + y;
  const group = (x, y) => { // connected run of the same character
    const c = at(x, y), out = [], st = [[x, y]];
    while (st.length) { const [a, d] = st.pop(), k = key(a, d); if (seen.has(k) || at(a, d) !== c) continue; seen.add(k); out.push([a, d]); st.push([a + 1, d], [a - 1, d], [a, d + 1], [a, d - 1]); }
    return out;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y); if (c === ' ') continue;
    const tx = ox + x, ty = oy + y, i = idx(tx, ty);
    solid[i] = S.NONE; furn[i] = 0;
    const cx = (tx + .5) * T, cy = (ty + .5) * T;
    if (c === '#') solid[i] = S.WALL; else if (c === '%' || b.plan === 'hall' && (c === '1' || c === '2')) solid[i] = S.PROP;
    else if (c === 'W') { solid[i] = S.GLASS; if (!seen.has(key(x, y))) { const g = group(x, y).map(([a, d]) => idx(ox + a, oy + d)); const rec = { tiles: g, b: id }; g.forEach(k => glassAt.set(k, rec)); } }
    else if ('DLKVHJ'.includes(c)) {
      solid[i] = c === 'V' ? S.VAULT : c === 'J' ? S.BARS : S.DOOR;
      if (!seen.has(key(x, y))) {
        const g = group(x, y), xs = g.map(q => q[0]), ys = g.map(q => q[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const d = { id: doors.length, kind: c, lock: c === 'D' ? 0 : 1, lock0: c === 'D' ? 0 : 1, open: false, t: 0, b: id, tiles: g.map(([a, e]) => idx(ox + a, oy + e)), x: (ox + (x0 + x1 + 1) / 2) * T, y: (oy + (y0 + y1 + 1) / 2) * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T, prog: 0, heat: 0 };
        doors.push(d); d.tiles.forEach(k => doorAt.set(k, d));
      }
    }
    else if ('csbtokdpF'.includes(c)) { solid[i] = S.PROP; furn[i] = c.charCodeAt(0); }
    else if (LOOT[c] && c !== 'X' && c !== 'U') {
      solid[i] = S.PROP; furn[i] = 0;
      objects.push({ t: c, x: cx, y: cy, b: id, got: false, prog: 0 });
    }
    else if (c === 'X' || c === 'U') {
      if (!seen.has(key(x, y))) {
        const g = group(x, y), mx = g.reduce((s, q) => s + q[0], 0) / g.length, my = g.reduce((s, q) => s + q[1], 0) / g.length;
        const ob = { t: c, x: (ox + mx + .5) * T, y: (oy + my + .5) * T, b: id, got: false, prog: 0 };
        objects.push(ob); b.score = ob;
      }
      solid[i] = S.PROP;
    }
    else if (c === ',' || (c === 'q' && b.plan === 'club')) { const d = b.dance = b.dance || { x: ox + x, y: oy + y, w: 1, h: 1 }; d.w = Math.max(d.w, ox + x + 1 - d.x); if (ox + x < d.x) { d.w += d.x - ox - x; d.x = ox + x; } d.h = Math.max(d.h, oy + y + 1 - d.y); if (c === 'q') b.spawns.push({ k: c, x: cx, y: cy, dead: false }); }
    else if (c === 'v') { solid[i] = S.PROP; b.box = { x: cx, y: cy }; }
    else if (c === 'Y') b.spot = { x: cx, y: cy };
    else if ('NGgBhq'.includes(c)) b.spawns.push({ k: c, x: cx, y: cy, dead: false });
    else if (c === 'z' && !seen.has(key(x, y))) {
      const g = group(x, y), xs = g.map(q => q[0]);
      lasers.push({ b: id, x0: (ox + Math.min(...xs)) * T, x1: (ox + Math.max(...xs) + 1) * T, y: cy, ph: rnd() * 3 });
    }
  }
  if (b.dance) { b.dance.x *= T; b.dance.y *= T; } if (b.shop === 'wear') wearRoom(b);
}
function solidBlock(x, y, w, h, roof, name, o) {
  const id = buildings.length;
  buildings.push({ id, plan: 'tower', x, y, w, h, name: name || '', roof, spawns: [], tier: 1, area: BT, live: false, alarm: 0, tower: true, ...o });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = idx(x + i, y + j); solid[k] = S.WALL; bmap[k] = id; ground[k] = G.CONC; }
  return buildings[id];
}
const fillG = (x, y, w, h, g) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inMap(i, j)) ground[idx(i, j)] = g; };
function tree(x, y) { const i = idx(x, y); if (solid[i] || bmap[i] || ground[i] === G.ROAD) return; solid[i] = S.TREE; const t = { x: (x + .5) * T, y: (y + .5) * T, r: 24 + rnd() * 14, h: (rnd() * 3) | 0, i, hp: 220, down: 0, a: 0 }; trees.push(t); treeAt.set(i, t); }
function fence(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (!solid[i] && !bmap[i]) solid[i] = S.FENCE; } }
const park = (x, y, a) => parkSpots.push({ x: x * T, y: y * T, a });

const ROOFS = ['#6b443b', '#4e5a61', '#665a44', '#495c53', '#705a50', '#564d62'];
const CITY = [ // one letter per block, see BLOCK below for what each letter builds. ~ is the sea. 1 to 5 and ! # $ % ^ & + = are the homes you can buy, 6 to 8 the gang hideouts, 9 the laundromat, @ and A gun stores, * u and v car lots
  '~~~~q-R~~ssk~~~~~hOVWooooo~~',
  '~~PxH-R~HsSsk~~cOVDPGoooooo~',
  '~qHql-RdkkskF~~VzVOVWpppppi~',
  'qErFq-RHDkkNH~DOPcVDG^twtWG~',
  'Hx!*q-RkM#@DZ~V%VPOhN*WGDFWN',
  '~lqHE_RsskHkEkO@PVDPIWDNGWIG',
  '~~~qD-Rs~~OPkHPDOVPVWGNFWDGW',
  '~~~Hq-RkHFkkHDVOcO~~NDWGIW~~',
  '~~qxq-RDkZHkkPhPVDO~GWFND~~~',
  'qrHxP-RHPkMHDHVDPOVZVNVjD~~~',
  'QwYmy9RMPH4HlHUHIwDyIVjNGj~~',
  'wKyX7wRHHMHPHHMaOI$wKD&*jVN~',
  'T1C@KyRPHHf~~PHHwY@DO~VDPjVN',
  '~TDEFTRVOVVD~aHNEwOI~~jVNDV~',
  '~DAHDPROVBVVGHvDIDwyFVDNjGN~',
  'TSHdWHRD*5PJOHHFwOIPDDVGP~~~',
  'DuFPTDRVOPVOVnEaNwEIOZNDHH@=',
  'HeD6HERcVODVhDHZHDYwHNHDH~~~',
  '~NFODHRODVPOVHAHDHHYDwHlHH~~',
  '~JPEfCRHODZHHCHDHFPHHZHH~~~~',
  '~2*DcHRD3@ED~~ZPYHD+*HH~~~~~',
  '~~wN8ORHFCH~~~wHwYHHP~~~~~~~',
  '~~~bbbRbbbb~~~~bbbbgg~~~~~~~',
];
// neighbourhood names, by block
const seaAt = (i, j) => i < 0 || j < 0 || i >= NBX || j >= NBY || CITY[j][i] === '~';
const districtAt = (i, j) => i < 0 || j < 0 || i >= NBX || j >= NBY ? '' : i === 6 ? 'The Cut' : j < 10 ? i < 6 ? 'Millbrook' : i < 14 ? 'Silver Canyon' : i < 20 ? 'Civic Center' : j < 9 ? 'Skyport' : i > 20 ? 'The Strip' : 'Civic Center'
  : i > 15 ? j > 16 ? 'Harbor Point' : i < 21 ? 'Paper Row' : i > 23 && j > 14 ? 'The Point' : 'The Strip' : j === 22 ? 'Sundown Beach' : i < 6 ? j < 13 ? 'Northside Yards' : j < 18 ? 'The Flats' : 'Southgate' : j < 13 ? 'Founders Hill' : i > 12 ? 'Eastbank' : j < 19 ? 'Downtown' : 'Lower East';
const labAt = (i, j, a, b) => { const u = MX + i * PITCH + a, v = MX + j * PITCH + b; return [u + sway(v), v + lift(u)]; }; // where a name goes on the map
const DISTRICTS = [['Millbrook', 2.5, 5], ['Silver Canyon', 10, 4.400], ['Civic Center', 16.500, 5], ['Skyport', 23.500, 4.500], ['The Strip', 24, 12], ['Paper Row', 18, 13.500], ['Harbor Point', 21.500, 19.500], ['The Point', 25.500, 16], ['Northside Yards', 2.400, 11.400], ['The Flats', 3.500, 16.600], ['Southgate', 3, 20], ['The Cut', 6.500, 17], ['Founders Hill', 11, 11.200], ['Downtown', 9.600, 16.700], ['Eastbank', 14.400, 15.200], ['Lower East', 10.400, 20.500], ['Sundown Beach', 8.800, 22.150]];
const BLOCK = {
  H(x, y) { // four houses, each with a yard
    fillG(x, y, 30, 30, G.GRASS);
    if (BT > 2) { nice(x, y); return; }
    [[1, 2, 1], [16, 2, 1], [1, 16, 0], [16, 16, 0]].forEach(([a, b, f]) => stamp('house', x + a, y + b, { flip: !!f, roof: rpick(ROOFS), tier: 1 }));
    fence(x, y + 15, x + 29, y + 15); fence(x + 15, y + 3, x + 15, y + 26);
    fillG(x + 7, y, 2, 2, G.WALK); fillG(x + 22, y, 2, 2, G.WALK); fillG(x + 7, y + 28, 2, 2, G.WALK); fillG(x + 22, y + 28, 2, 2, G.WALK);
    [[0, 0], [14, 0], [29, 0], [0, 29], [14, 29], [29, 29]].forEach(([a, b]) => rnd() < .75 && tree(x + a, y + b));
  },
  Q(x, y) { // county jail
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 2, y + 2, 26, 16, '#5b5d58', 'County jail'); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 1, y + 20, x + 11, y + 20); fence(x + 18, y + 20, x + 28, y + 20);
  },
  M(x, y) {
    fillG(x, y, 30, 30, G.GRASS); fillG(x + 6, y + 21, 5, 9, G.LOT);
    stamp('mansion', x + 1, y + 2, { name: 'Hargrove Manor', roof: '#54433f', tier: 3 });
    fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); fence(x, y + 29, x + 4, y + 29); fence(x + 13, y + 29, x + 29, y + 29);
    for (let i = 0; i < 6; i++) tree(x + 14 + i * 3 - (i > 4 ? 1 : 0), y + 26);
    park(x + 8.5, y + 25, -Math.PI / 2);
  },
  U(x, y) { fillG(x, y, 30, 30, G.WALK); stamp('museum', x + 1, y + 1, { name: 'City Museum', roof: '#8d8674', tier: 6 }); for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) tree(x + 1 + i * 4, y + 28); },
  J(x, y) { fillG(x, y, 30, 30, G.LOT); const b = stamp('jewelry', x + 3, y + 10, { name: BT > 3 ? 'Lumen Jewelers' : 'Sterling & Sons', roof: '#3f6470', tier: 4, open: true }); lot(x + 1, y + 1, 28); if (BT < 4) { world.sterling = b; b.still = 1; } }, // there's a flower shop behind Sterling & Sons, see florist()
  B(x, y) { fillG(x, y, 30, 30, G.WALK); stamp('bank', x + 1, y + 3, { name: 'First Meridian Bank', roof: '#6d7d78', tier: 5, open: true }); tree(x + 1, y + 28); tree(x + 28, y + 28); },
  Z(x, y) {
    fillG(x, y, 30, 30, G.LOT);
    stamp('mart', x + 5, y + 1, { name: 'Zippy Mart', roof: '#c1622f', tier: 2, open: true });
    lot(x + 2, y + 21, 26);
  },
  W(x, y) { // the pawn shop: the one place that buys your bags
    fillG(x, y, 30, 30, G.LOT);
    stamp('pawnshop', x + 1, y + 19, { name: 'Second Chance Pawn', roof: '#a03b33', open: true, shop: 'pawn', safe: 1 }); world.fence = { x: (x + 24.5) * T, y: (y + 25) * T };
    stamp('shop', x + 2, y + 1, { flip: true, name: 'Suds Laundry', roof: '#4b7f86', open: true });
    solidBlock(x + 20, y + 1, 9, 13, '#6b5b4e'); lot(x + 1, y + 13, 18); tree(x + 1, y + 12);
  },
  1(x, y) { fillG(x, y, 30, 30, G.SAND); home(1, 'hometrailer', x + 9, y + 15, '#8d8f8a', x + 5, y + 24, .05); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 26, y + 6, x + 26, y + 24); for (const [a, b] of [[3, 4], [22, 5], [12, 7], [23, 26]]) tree(x + a, y + b); props.push({ k: 'barrel', x: (x + 18) * T, y: (y + 25) * T, r: 0, down: 0, a: 0 }); },
  2(x, y) { fillG(x, y, 30, 30, G.LOT); home(2, 'apartment', x + 10, y + 16, '#6b443b', x + 5, y + 24, .12); solidBlock(x + 1, y + 1, 13, 11, '#6d5a4e'); solidBlock(x + 16, y + 1, 13, 11, '#5d5560'); lot(x + 1, y + 13, 8); },
  3(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x + 1, y + 15, 7, 15, G.LOT); home(3, 'rowhouse', x + 8, y + 15, '#495c53', x + 4, y + 24, .1); stamp('house', x + 1, y + 2, { flip: true, roof: rpick(ROOFS) }); stamp('house', x + 16, y + 2, { flip: true, roof: rpick(ROOFS) }); fillG(x + 17, y + 28, 4, 2, G.WALK); for (const a of [9, 13, 24, 28]) tree(x + a, y + 28); },
  4(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x, y + 14, 6, 16, G.LOT); home(5, 'hillhouse', x + 3, y + 4, '#54433f', x + 3, y + 24, .1); fillG(x + 14, y + 18, 4, 12, G.WALK); fillG(x + 20, y + 20, 8, 6, G.WATER); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); for (const a of [8, 11, 19, 23, 27]) tree(x + a, y + 28); },
  5(x, y) { fillG(x, y, 30, 30, G.WALK); solidBlock(x + 1, y + 1, 28, 9, '#4e6570', 'Meridian Heights', { hf: .3 }); home(12, 'condo', x + 1, y + 12, '#3d4a55', x + 26, y + 28.6, .16, 0); tree(x + 2, y + 28); tree(x + 9, y + 28); },
  9(x, y) { // the laundromat, with an alley round the back
    fillG(x, y, 30, 30, G.LOT); fillG(x, y + 24, 30, 6, G.WALK); const b = stamp('laundry', x + 5, y + 7, { name: 'Squeaky Clean Laundromat', roof: '#4f6f7a', tier: 2, open: true }); b.mob = 1; world.mobs.push(b);
    fence(x, y, x + 10, y); fence(x + 19, y, x + 29, y); fence(x, y, x, y + 20); for (const [a, c] of [[2, 3], [26.5, 2.5], [27.6, 5]]) props.push({ k: 'trash', x: (x + a) * T, y: (y + c) * T, r: 0, down: 0, a: 0 }); park(x + 27.5, y + 14, -Math.PI / 2); tree(x + 1, y + 28); tree(x + 28, y + 28);
  },
  6(x, y) { den(0, x, y); }, 7(x, y) { den(1, x, y); }, 8(x, y) { den(2, x, y); },
  A(x, y) {
    fillG(x, y, 30, 30, G.LOT);
    gunStore(x + 1, y + 20);
    stamp('hardware', x + 12, y + 1, { flip: true, name: "Hank's Hardware", roof: '#b08434', open: true, shop: 'tools' });
    lot(x + 1, y + 13, 28); lot(x + 19, y + 24, 10);
  },
  D(x, y) {
    fillG(x, y, 30, 30, G.WALK); const roof = () => rpick(['#a34e4a', '#3f7a78', '#c18a3a', '#5c6f97', '#7d5a7a']), big = (b, f) => stamp('store', x + 1, y + b, { flip: f, name: BIGSTORES[(bigN++) % BIGSTORES.length], roof: roof(), open: true });
    if (BT > 3) { big(1, true); big(17, false); fillG(x, y + 13, 30, 4, G.WALK); for (const a of [3, 8, 14, 20, 25]) tree(x + a, y + 14); return; }
    const n = BT > 2 ? NICESHOPS : ['Dot’s Diner', 'Quick Loans', 'Vinyl Hour', 'Noodle Bar', 'Dollar Bin', 'Corner Books', 'Tony’s Slice', 'Fade Barbers', 'Ink & Iron', 'Phone Fix', 'Second Spin', 'Lucky Nails'];
    if (BT === 3) big(17, false);
    [[0, 1, 1], [16, 1, 1], [0, 19, 0], [16, 19, 0]].slice(0, BT === 3 ? 2 : 4).forEach(([a, b, f]) => stamp('shop', x + a, y + b, { flip: !!f, name: n[(shopN++) % n.length], roof: roof(), open: true }));
    fillG(x, y + 12, 30, BT === 3 ? 5 : 6, G.LOT); tree(x + 14, y + 12); tree(x + 15, y + 17);
  },
  O(x, y) {
    fillG(x, y, 30, 30, G.WALK);
    if (BT > 4) { const t = () => ({ hf: .3 + rnd() * .12 }); if (rnd() < .6) { stamp('office', x + 1, y + 12, { name: rpick(['Harlow & Pike', 'Dataworks', 'Pacific Mutual', 'Northstar', 'Vantage']), roof: rpick(['#566a78', '#6d6f7c', '#5b7770']), tier: 2, hf: .2 }); solidBlock(x + 1, y + 1, 28, 10, rpick(GLASSY), '', t()); } else { solidBlock(x + 1, y + 1, 28, 12, rpick(GLASSY), rpick(['Pike Tower', 'Halcyon', 'Union Trust']), t()); solidBlock(x + 1, y + 16, 17, 13, rpick(GLASSY), '', t()); for (const [a, b] of [[21, 18], [26, 18], [21, 26], [26, 26]]) tree(x + a, y + b); } return; }
    if (rnd() < .55) { stamp('office', x + 1, y + 12, { name: rpick(['Harlow & Pike', 'Dataworks', 'Pacific Mutual']), roof: rpick(['#566a78', '#6d6f7c', '#5b7770']), tier: 2 }); solidBlock(x + 1, y + 1, 13, 9, '#67707c'); solidBlock(x + 16, y + 1, 13, 9, '#7b6f6a'); }
    else { solidBlock(x + 1, y + 1, 13, 14, '#67707c'); solidBlock(x + 16, y + 1, 13, 18, '#4e6570'); solidBlock(x + 1, y + 17, 13, 12, '#80685a'); lot(x + 16, y + 21, 13); }
  },
  P(x, y) {
    fillG(x, y, 30, 30, G.GRASS); fillG(x + 14, y, 3, 30, G.WALK); fillG(x, y + 14, 30, 3, G.WALK);
    for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) if (i * i / 25 + j * j / 16 <= 1) ground[idx(x + 22 + i, y + 7 + j)] = G.WATER;
    for (let k = 0; k < 26; k++) { const a = (rnd() * 30) | 0, b = (rnd() * 30) | 0; if (ground[idx(x + a, y + b)] === G.GRASS) tree(x + a, y + b); }
  },
  f(x, y) { fillG(x, y, 30, 30, G.GRASS); pitches.push([x + 2, y + 5]); solidBlock(x + 6, y + 1, 18, 2, '#7a7f82', '', { plain: 1, hf: .04 }); for (const a of [1, 8, 21, 28]) tree(x + a, y + 28); street('vend', x + 3, y + 2); park(x + 26, y + 2, 0); }, // football field
  l(x, y) { // a lake with a path around it
    fillG(x, y, 30, 30, G.GRASS); for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const r = i * i / 121 + j * j / 100; if (r <= 1) ground[idx(x + 15 + i, y + 15 + j)] = G.WATER; else if (r < 1.42) ground[idx(x + 15 + i, y + 15 + j)] = G.WALK; }
    for (const [a, b] of [[1, 1], [4, 2], [2, 5], [27, 1], [28, 5], [1, 27], [4, 28], [27, 27], [24, 28], [28, 24]]) tree(x + a, y + b); world.boats.push({ x: (x + 15) * T, y: (y + 14) * T, a: .5, c: '#d8d3c6' });
  },
  d(x, y) { // drive-in movies
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 4, y + 1, 22, 2, '#d8d5cc', '', { plain: 1, hf: .16 }); solidBlock(x + 12, y + 25, 6, 4, '#8c3a30', 'Snacks', { hf: .07 }); lot(x + 1, y + 7, 28); lot(x + 1, y + 13, 28); lot(x + 1, y + 19, 28); street('vend', x + 11, y + 26); street('vend', x + 19, y + 26);
  },
  y(x, y) { // rail yard: freight cars, some with crates left beside them
    fillG(x, y, 30, 30, G.SAND); const c = ['#6e3b2c', '#4a5a50', '#5c564c', '#3f4f5c'];
    for (let i = 0; i < 5; i++) { fillG(x + 2 + i * 6, y, 3, 30, G.CONC); for (let j = 0; j < 3; j++) if (rnd() < .72) solidBlock(x + 2 + i * 6, y + 1 + j * 10 + (rnd() * 2 | 0), 3, 7, rpick(c), '', { plain: 1, hf: .06 }); }
    for (const [a, b] of [[6, 9], [12, 19], [18, 10], [24, 20]]) street('m', x + a, y + b); props.push({ k: 'barrel', x: (x + 18.5) * T, y: (y + 20) * T, r: 0, down: 0, a: 0 });
  },
  e(x, y) { // empty lot nobody looks after
    fillG(x, y, 30, 30, G.SAND); for (let k = 0; k < 14; k++) { const a = rnd() * 24 | 0, b = rnd() * 24 | 0; fillG(x + a, y + b, 3 + rnd() * 4 | 0, 2 + rnd() * 4 | 0, G.GRASS); }
    for (const [a, b] of [[4, 5], [22, 8], [9, 20], [25, 23]]) tree(x + a, y + b); for (const [a, b] of [[12, 9], [19, 18]]) { wrecks.push({ x: (x + a + .8) * T, y: (y + b + 1) * T, a: rnd() - .5, type: rpick(['sedan', 'van']), col: '#5a4636' }); for (let q = 0; q < 6; q++) solid[idx(x + a + q % 3 - (q % 3 === 2 ? 2 : 0), y + b + (q > 2 ? 1 : 0))] = S.PROP; }
    fence(x, y, x + 12, y); fence(x + 20, y, x + 29, y); props.push({ k: 'barrel', x: (x + 15.5) * T, y: (y + 14) * T, r: 0, down: 0, a: 0 });
  },
  G(x, y) { fillG(x, y, 30, 30, G.LOT); lot(x + 1, y + 2, 28); lot(x + 1, y + 11, 28); lot(x + 1, y + 20, 28); },
  X(x, y) {
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 1, y + 1, 16, 10, '#7a4a2f', 'Chop shop');
    world.chop = { x: (x + 9) * T, y: (y + 16) * T }; lot(x + 19, y + 2, 10); fence(x, y, x + 29, y);
    solidBlock(x + 18, y + 18, 11, 11, '#5d6b74');
  },
  I(x, y) {
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 1, y + 1, 18, 12, rpick(['#66706c', '#7a6552'])); solidBlock(x + 1, y + 17, 12, 12, rpick(['#5a6470', '#80735c']));
    solidBlock(x + 22, y + 2, 7, 7, '#8b8f8a'); lot(x + 16, y + 20, 12);
  },
  '~'() {},
  R(x, y) { // the river. The water itself is in apron() in roads.js
    for (let k = 0; k < 2; k++) if (rnd() < .7) world.boats.push({ x: (x + 6 + rnd() * 18) * T, y: (y + 6 + k * 13 + rnd() * 6) * T, a: rnd() < .5 ? Math.PI / 2 : -Math.PI / 2 + .1, c: rpick(['#7a3b32', '#d8d3c6', '#3f5a68']) });
  },
  T(x, y) { // trailer park
    fillG(x, y, 30, 30, G.SAND); [[1, 2, 1], [16, 2, 1], [1, 12, 0], [16, 12, 0], [1, 22, 0], [16, 22, 0]].forEach(([a, b, f]) => stamp('trailer', x + a, y + b, { flip: !!f, roof: rpick(['#8d8f8a', '#7f8b8c', '#8c7f6a', '#6f7a72']), hf: .05 }));
    fence(x, y + 10, x + 5, y + 10); fence(x + 22, y + 10, x + 29, y + 10); tree(x + 15, y + 20); tree(x, y + 29); tree(x + 29, y + 20); park(x + 9, y + 10.5, 0); park(x + 20, y + 20.4, 0);
    props.push({ k: 'barrel', x: (x + 14.5) * T, y: (y + 10.5) * T, r: 0, down: 0, a: 0 });
  },
  N(x, y) { fillG(x, y, 30, 30, G.LOT); stamp('motel', x, y + 2, { name: BT > 3 ? 'Palm Court Hotel' : rpick(['Starlite Motel', 'The Palms Motel']), roof: '#7a5548', tier: 1, open: true }); lot(x + 1, y + 14, 28); lot(x + 1, y + 22, 28); tree(x, y + 29); tree(x + 29, y + 29); },
  F(x, y) { // gas station: don't shoot the pumps
    fillG(x, y, 30, 30, G.LOT); stamp('shop', x + 8, y + 1, { name: 'Gas & Go', roof: '#8c3a30', open: true }); canopies.push({ x: (x + 5) * T, y: (y + 15) * T, w: 20 * T, h: 8 * T });
    for (const a of [9, 15, 21]) for (const b of [17, 21]) props.push({ k: 'pump', x: (x + a) * T, y: (y + b) * T, r: 0, down: 0, a: 0 });
    park(x + 3, y + 4, Math.PI / 2); park(x + 26, y + 4, -Math.PI / 2);
  },
  V(x, y) { // downtown towers
    fillG(x, y, 30, 30, G.WALK); const c = GLASSY, t = () => ({ hf: .32 + rnd() * .13 }), k = rnd();
    if (k < .34) { solidBlock(x + 2, y + 2, 26, 22, rpick(c), rpick(['Meridian One', 'The Spire', 'Aurora Tower', 'Sky Harbor']), { hf: .42 + rnd() * .06, pad: 1 }); for (const a of [3, 9, 15, 21, 27]) tree(x + a, y + 27); }
    else if (k < .67) { solidBlock(x + 1, y + 1, 13, 28, rpick(c), '', t()); solidBlock(x + 17, y + 1, 12, 13, rpick(c), '', t()); solidBlock(x + 17, y + 17, 12, 12, rpick(c), '', t()); tree(x + 15, y + 8); tree(x + 15, y + 22); }
    else { solidBlock(x + 1, y + 1, 28, 13, rpick(c), rpick(['Pike Tower', 'Halcyon', 'Union Trust']), t()); solidBlock(x + 1, y + 17, 13, 12, rpick(c), '', t()); solidBlock(x + 17, y + 17, 12, 12, rpick(c), '', t()); tree(x + 15, y + 15); tree(x + 15, y + 27); }
  },
  Y(x, y, deal) { // docks: a maze of shipping containers, some crates left out
    fillG(x, y, 30, 30, G.LOT); const c = ['#8a3f35', '#3f6470', '#a0702e', '#4d6248', '#5a5f68'];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if (rnd() < .78 && !(j === 2 && (i === 2 || i === 3 || (deal && i > 2)))) solidBlock(x + 1 + i * 5, y + 1 + j * 9 + (i % 2), 3, 7, rpick(c), '', { plain: 1, hf: .06 + (rnd() < .3 ? .06 : 0) });
    for (const [a, b] of [[4.5, 10], [14.5, 9], [24.5, 18], [9.5, 18], [19.5, 9]]) street('m', x + a, y + b); if (!deal) park(x + 14, y + 25, -Math.PI / 2);
  },
  C(x, y) { // construction site
    fillG(x, y, 30, 30, G.SAND); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); fence(x, y + 29, x + 10, y + 29); fence(x + 18, y + 29, x + 29, y + 29); fillG(x + 4, y + 4, 20, 14, G.CONC);
    for (const [a, b, w, h] of [[4, 4, 20, 1], [4, 5, 1, 12], [23, 5, 1, 6], [4, 17, 8, 1], [15, 17, 9, 1], [12, 5, 1, 6]]) solidBlock(x + a, y + b, w, h, '#8f8a7d', '', { plain: 1, hf: .04 });
    solidBlock(x + 21, y + 21, 6, 4, '#b08434', '', { plain: 1, hf: .06 }); solidBlock(x + 3, y + 22, 5, 5, '#6f6248', '', { plain: 1, hf: .05 }); park(x + 14, y + 23, 0);
    for (const [a, b] of [[10, 22], [17, 13], [8, 9]]) props.push({ k: 'barrel', x: (x + a) * T, y: (y + b) * T, r: 0, down: 0, a: 0 });
  },
  u(x, y) { // the used car lot
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 1, y + 1, 12, 7, '#a0702e', 'Used cars', { hf: .1 }).lot = 1; fence(x, y, x + 29, y); world.lots.push([x + 1, y + 11, 27], [x + 1, y + 18, 27]);
    ['hatch', 'sedan', 'wagon', 'pickup', 'van', 'pip', 'sedan', 'hatch', 'wagon'].forEach((t, i) => showCar(t, x + 2.5 + i * 3, y + 13)); carLot('used', x + 20, y + 6, x + 15, y + 25);
  },
  '@'(x, y) { // a gun store. What's behind it depends on the part of town
    const s = storeHere('guns', x, y).id; fillG(x, y, 30, 30, s === 'props' ? G.SAND : s === 'last' ? G.GRASS : s === 'shield' ? G.WALK : G.LOT); fillG(x + 6, y + 18, 18, 12, G.LOT);
    if (s === 'dock') { for (const [a, c] of [[1, '#4d6248'], [6, '#8a3f35'], [18, '#3f6470'], [25, '#a0702e']]) solidBlock(x + a, y + 2, 3, 7, c, '', { plain: 1, hf: .06 }); street('m', x + 12, y + 6); street('m', x + 15, y + 4); lot(x + 1, y + 12, 28); }
    else if (s === 'sonny') { stamp('shop', x + 1, y + 1, { flip: true, name: 'Bait & Tackle', roof: '#3f7a78', open: true }); solidBlock(x + 17, y + 1, 12, 9, '#6b4a36'); lot(x + 1, y + 13, 28); tree(x + 2, y + 27); tree(x + 27, y + 27); }
    else if (s === 'foundry') { solidBlock(x + 1, y + 1, 28, 14, '#6d4a3a', 'The Foundry', { hf: .2 }); solidBlock(x + 25, y + 19, 4, 4, '#8a5a44', '', { plain: 1, hf: .34 }); props.push({ k: 'barrel', x: (x + 4) * T, y: (y + 22) * T, r: 0, down: 0, a: 0 }); }
    else if (s === 'props') { solidBlock(x + 1, y + 1, 28, 13, '#c9b48a', 'Prop House', { hf: .18 }); for (const [a, b] of [[2, 18], [27, 18], [2, 27], [27, 27]]) palm(x + a, y + b); }
    else if (s === 'shield') { solidBlock(x + 1, y + 1, 28, 14, '#5f7488', 'Shield Supply', { hf: .3 }); for (const [a, b] of [[2, 19], [2, 26], [27, 19], [27, 26]]) tree(x + a, y + b); }
    else { solidBlock(x + 9, y + 3, 12, 10, '#4a535e', '', { hf: .16 }); for (const [a, b] of [[2, 3], [5, 9], [25, 4], [27, 11], [2, 20], [27, 22], [3, 27]]) tree(x + a, y + b); }
    gunStore(x + 7, y + 20);
  },
  '*'(x, y) { // a car lot
    const s = storeHere('cars', x, y), rough = s.look === 'used', fl = G[s.floor || (rough ? 'LOT' : 'MARBLE')], n = s.stock.length; fillG(x, y, 30, 30, rough ? fl : G.WALK); if (!rough) fillG(x + 2, y + 11, 26, 11, fl);
    const b = rough ? solidBlock(x + 1, y + 1, 14, 7, s.roof, s.name, { hf: .1 }) : solidBlock(x + 2, y + 1, 26, 8, s.roof, s.name, { hf: s.hf || .16 }); b.lot = 1; if (s.neon) b.neon = 1; if (rough) { fence(x, y, x + 29, y); world.lots.push([x + 1, y + 11, 27]); }
    s.stock.forEach((t, i) => showCar(t, x + 15 + (i - (n - 1) / 2) * Math.min(6, 25 / n), y + (rough ? 13 : 14))); carLot(s.id, x + (rough ? 21 : 15), y + (rough ? 6 : 19.500), x + 15, y + (rough ? 25 : 26)); if (!rough) for (const a of [1, 28]) (s.palms ? palm : tree)(x + a, y + 28);
  },
  v(x, y) { // the expensive one
    fillG(x, y, 30, 30, G.WALK); fillG(x + 2, y + 11, 26, 11, G.MARBLE); solidBlock(x + 2, y + 1, 26, 8, '#23272c', 'Apex Motors', { hf: .16 }).lot = 1;
    storeOf('apex').stock.forEach((t, i) => showCar(t, x + 5 + i * 5, y + 14)); carLot('apex', x + 15, y + 19.5, x + 15, y + 26); tree(x + 1, y + 28); tree(x + 28, y + 28);
  },
  w(x, y) { fillG(x, y, 30, 30, G.LOT); stamp('warehouse', x + 1, y + 2, { name: rpick(['Harbor Freight', 'Northline Storage', 'Cold Storage 9']), roof: rpick(['#5a6470', '#66706c', '#7a6552']) }); lot(x + 1, y + 19, 28); lot(x + 1, y + 25, 12); },
  m(x, y) { // docks, with the black market tucked in the back
    BLOCK.Y(x, y, 1); solidBlock(x + 20, y + 21, 7, 3, '#2f3a35', '', { plain: 1, hf: .07 }); world.black = { x: (x + 23.5) * T, y: (y + 26) * T }; props.push({ k: 'barrel', x: (x + 19) * T, y: (y + 26.5) * T, r: 0, down: 0, a: 0 });
  },
  K(x, y) { // scrapyard
    fillG(x, y, 30, 30, G.SAND); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); fence(x, y + 29, x + 8, y + 29); fence(x + 21, y + 29, x + 29, y + 29);
    solidBlock(x + 11, y + 6, 9, 6, '#6d5a3c', 'Scrap', { hf: .09, plain: 1 });
    for (let j = 0; j < 6; j++) for (const i of [2, 6, 22, 26]) if (rnd() < .85) { const wx = x + i, wy = y + 2 + j * 4; wrecks.push({ x: (wx + .8) * T, y: (wy + 1) * T, a: rnd() * .5 - .25 + (rnd() < .5 ? Math.PI : 0), type: rpick(['sedan', 'hatch', 'van', 'pickup']), col: rpick(['#5a4636', '#4a4c4e', '#5f3a30', '#3f4a4a']) }); for (let q = 0; q < 6; q++) solid[idx(wx - 0 + q % 3 - (q % 3 === 2 ? 2 : 0), wy + (q > 2 ? 1 : 0))] = S.PROP; }
  },
  c(x, y) { fillG(x, y, 30, 30, G.LOT); solidBlock(x + 2, y + 2, 26, 13, '#4a5563', 'Police department', { hf: .13 }); for (let i = 0; i < 5; i++) parkSpots.push({ x: (x + 5 + i * 5) * T, y: (y + 21) * T, a: -Math.PI / 2, type: 'police' }); world.lots.push([x + 3.5, y + 18.7, 24]); },
  h(x, y) { fillG(x, y, 30, 30, G.WALK); solidBlock(x + 2, y + 2, 26, 17, '#8f9694', 'Mercy Hospital', { hf: .18 }); fillG(x + 4, y + 21, 22, 6, G.LOT); lot(x + 5, y + 21, 20); },
  a(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x + 3, y + 3, 24, 10, G.CONC); fillG(x + 3, y + 16, 24, 10, G.CONC); courts.push([x + 3, y + 3], [x + 3, y + 16]); fence(x + 2, y + 2, x + 27, y + 2); for (let i = 0; i < 5; i++) tree(x + 3 + i * 6, y + 28); },
  '!'(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x, y + 14, 7, 16, G.SAND); home(4, 'rowhouse', x + 8, y + 15, '#8d4f3c', x + 4, y + 24, .1); solidBlock(x + 16, y + 1, 12, 10, '#8a2f26', '', { hf: .14 }); solidBlock(x + 11, y + 2, 4, 4, '#b9bdc0', '', { plain: 1, hf: .26 }); fence(x, y, x + 9, y); for (const [a, b] of [[2, 3], [5, 8], [26, 14], [28, 22]]) tree(x + a, y + b); },
  '$'(x, y) { fillG(x, y, 30, 30, G.LOT); home(6, 'apartment', x + 10, y + 16, '#5c5148', x + 5, y + 24, .12); solidBlock(x + 1, y + 1, 28, 12, '#7a4a38', 'Row Paper Co.', { hf: .16 }); for (const [a, b] of [[24, 27], [27, 25]]) tree(x + a, y + b); },
  '&'(x, y) { fillG(x, y, 30, 30, G.WALK); solidBlock(x + 1, y + 1, 28, 9, '#8a3a6a', 'Hotel Mirabel', { hf: .4 }); home(7, 'condo', x + 1, y + 12, '#53314a', x + 26, y + 28.600, .16, 0); palm(x + 2, y + 28); palm(x + 9, y + 28); },
  '#'(x, y) { fillG(x, y, 30, 30, G.SAND); fillG(x, y + 14, 6, 16, G.LOT); home(8, 'hillhouse', x + 3, y + 4, '#c98f6a', x + 3, y + 24, .1); fillG(x + 14, y + 18, 4, 12, G.WALK); fillG(x + 20, y + 20, 8, 6, G.WATER); for (const a of [8, 11, 19, 23, 27]) palm(x + a, y + 28); },
  '+'(x, y) { fillG(x, y, 30, 30, G.WOOD); fillG(x + 7, y + 11, 22, 16, G.WATER); home(9, 'hometrailer', x + 9, y + 15, '#3f6a8a', x + 3, y + 24, .06); fillG(x + 7, y + 11, 2, 16, G.WOOD); fillG(x + 9, y + 22, 14, 2, G.WOOD); fillG(x + 14, y + 24, 3, 3, G.WOOD); world.boats.push({ x: (x + 26) * T, y: (y + 8) * T, a: 0, c: '#d8d3c6' }); for (const [a, b] of [[2, 3], [12, 5], [22, 4]]) palm(x + a, y + b); },
  '%'(x, y) { fillG(x, y, 30, 30, G.WALK); fillG(x + 1, y + 15, 7, 15, G.LOT); home(10, 'rowhouse', x + 8, y + 15, '#6d6a62', x + 4, y + 24, .14); solidBlock(x + 1, y + 1, 28, 11, '#8f8a7d', 'Hall of Records', { hf: .2 }); for (const a of [9, 13, 24, 28]) tree(x + a, y + 28); },
  '^'(x, y) { fillG(x, y, 30, 30, G.CONC); home(11, 'garage', x + 11, y + 18, '#6d7d86', x + 5, y + 25, .12); solidBlock(x + 1, y + 1, 28, 13, '#8b969c', 'Hangar 14', { hf: .16 }); },
  '='(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x + 20, y, 10, 30, G.WATER); fillG(x, y + 14, 6, 16, G.LOT); home(13, 'hillhouse', x + 1, y + 4, '#e8e4da', x + 3, y + 24, .1); solidBlock(x + 15, y + 22, 4, 4, '#f2efe6', '', { hf: .6 }); for (const [a, b] of [[12, 28], [8, 27]]) tree(x + a, y + b); },
  '-'(x, y) { fillG(x, y, 30, 30, G.GRASS); for (const [a, b] of [[1, 4], [27, 9], [2, 20], [28, 25]]) if (rnd() < .6) tree(x + a, y + b); }, // fields, with the railroad through the middle
  _(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x + 19, y + 3, 5, 24, G.CONC); solidBlock(x + 24, y + 9, 5, 12, '#8a5a3a', 'Millbrook Station', { hf: .1 }); street('vend', x + 24, y + 7); street('vend', x + 24, y + 22); }, // the station
  q(x, y) { // corn, in rows
    fillG(x, y, 30, 30, G.GRASS); for (let j = 1; j < 29; j += 3) fillG(x + 1, y + j, 28, 1, G.SAND); if (rnd() < .4) { fillG(x + 19, y + 18, 11, 12, G.GRASS); solidBlock(x + 20, y + 19, 8, 8, '#8a2f26', '', { hf: .13 }); street('m', x + 18, y + 24); } if (rnd() < .5) { const a = 4 + rnd() * 10 | 0; wrecks.push({ x: (x + a + .8) * T, y: (y + 9) * T, a: .1, type: 'pickup', col: '#3f7a3a' }); for (let q = 0; q < 6; q++) solid[idx(x + a + q % 3 - (q % 3 === 2 ? 2 : 0), y + 8 + (q > 2 ? 1 : 0))] = S.PROP; }
  },
  x(x, y) { // a farm: a house, a barn, a silo and a fence
    fillG(x, y, 30, 30, G.GRASS); stamp('house', x + 1, y + 16, { roof: rpick(ROOFS), tier: 1 }); solidBlock(x + 16, y + 2, 12, 11, '#8a2f26', '', { hf: .15 }); solidBlock(x + 11, y + 3, 4, 4, '#b9bdc0', '', { plain: 1, hf: .28 }); fillG(x + 16, y + 14, 13, 14, G.SAND); fence(x + 15, y + 28, x + 28, y + 28); fence(x + 29, y + 14, x + 29, y + 28); for (const [a, b] of [[2, 2], [6, 5], [3, 10]]) tree(x + a, y + b); street('m', x + 20, y + 15); if (rnd() < .6) street('m', x + 25, y + 22); fillG(x + 7, y + 28, 2, 2, G.WALK);
  },
  r(x, y) { fillG(x, y, 30, 30, G.GRASS); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (rnd() < .9) tree(x + 3 + i * 6, y + 3 + j * 6); }, // an orchard
  k(x, y) { // dry hills
    fillG(x, y, 30, 30, G.SAND); for (let k = 0; k < 7; k++) { const a = 2 + rnd() * 24 | 0, b = 2 + rnd() * 24 | 0, r = 1 + rnd() * 2.500; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= r * r && inMap(x + a + i, y + b + j)) solid[idx(x + a + i, y + b + j)] = S.ROCK; } for (let k = 0; k < 6; k++) palm(x + (rnd() * 30 | 0), y + (rnd() * 30 | 0)); if (rnd() < .3) street('m', x + 15, y + 15);
  },
  s(x, y) { // a sound stage with trailers behind it
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 2, y + 2, 26, 15, rpick(['#c9b48a', '#b9a07a', '#a9b0a8']), 'Stage ' + (1 + (stageN++) % 9), { hf: .2 }); stamp('trailer', x + 1, y + 20, { roof: '#d8d5cc', hf: .05 }); stamp('trailer', x + 16, y + 20, { roof: '#d8d5cc', hf: .05 }); street('m', x + 14, y + 18); street('vend', x + 27, y + 18);
  },
  S(x, y) { // Silverline Studios: the big stage
    fillG(x, y, 30, 30, G.LOT); if (BT === 0) { home(0, 'garage', x + 11, y + 18, '#5a4a3f', x + 5, y + 25); solidBlock(x + 1, y + 1, 12, 12, '#6a5572'); solidBlock(x + 16, y + 2, 13, 10, '#7b6a4c'); props.push({ k: 'barrel', x: (x + 9) * T, y: (y + 20) * T, r: 0, down: 0, a: 0 }); return; }
    world.big.movie = solidBlock(x + 1, y + 1, 28, 19, '#d8c08a', 'Silverline Studios', { hf: .26 }); palm(x + 2, y + 28); palm(x + 27, y + 28); lot(x + 5, y + 23, 18);
  },
  z(x, y) { fillG(x, y, 30, 30, G.WALK); solidBlock(x + 2, y + 1, 26, 15, '#cfc9ba', 'City Hall', { hf: .3 }); fillG(x + 6, y + 19, 18, 8, G.GRASS); for (const a of [1, 5, 24, 28]) tree(x + a, y + 26); },
  t(x, y) { // the airport terminal
    fillG(x, y, 30, 30, G.WALK); solidBlock(x + 1, y + 1, 28, 14, '#a9b7bd', 'Skyport Terminal', { hf: .22 }); lot(x + 1, y + 17, 28); lot(x + 1, y + 24, 28); },
  o(x, y) { fillG(x, y, 30, 30, G.CONC); fillG(x, y + 8, 30, 14, G.LOT); world.runway.push([x, y]); }, // runway
  p(x, y) { fillG(x, y, 30, 30, G.CONC); if (rnd() < .8) plane(x + 15, y + 14, rpick([0, 1, 2])); }, // parked planes
  i(x, y) { fillG(x, y, 30, 30, G.CONC); world.big.airport = solidBlock(x + 1, y + 1, 28, 15, '#7d8a92', 'Skyport Cargo', { hf: .18 }); lot(x + 2, y + 20, 24); },
  j(x, y) { // casinos, with palms out front. The first one is the big one
    fillG(x, y, 30, 30, G.WALK); const big = !world.big.casino, b = solidBlock(x + 1, y + 2, 28, big ? 19 : 17, big ? '#b3202c' : rpick(['#7a3f8a', '#2f6a8a', '#c98a2a', '#3f8a6a']), big ? 'The Lucky Nine' : rpick(['Golden Fox', 'Silver Spoon', 'The Pharaoh', 'Wild Card', 'Big Top']), { hf: .34 + rnd() * .1 }); if (big) world.big.casino = b; b.neon = 1; for (const a of [2, 7, 12, 17, 22, 27]) palm(x + a, y + 26);
  },
  g(x, y) { // the marina, at the end of the beach
    fillG(x - 12, y, 54, 30, G.WATER); fillG(x - 12, y, 54, 6, G.WOOD); for (const a of [-6, 4, 14, 24, 34]) { fillG(x + a, y + 6, 3, 15, G.WOOD); if (rnd() < .9) world.boats.push({ x: (x + a - 3) * T, y: (y + 12) * T, a: Math.PI / 2, c: rpick(['#d8d3c6', '#e8e4da', '#3f5a68', '#7a3b32']) }); } world.pier = world.pier || { x: (x + 15.500) * T, y: (y + 18.500) * T };
  },
  b(x, y) { // beach
    fillG(x, y + 4, 30, 14, G.SAND); // the boardwalk and the shore are in apron() in roads.js
    for (let k = 0; k < 7; k++) { const a = 1 + k * 4 + (rnd() * 2 | 0), b = 4 + (rnd() * 4 | 0); if (ground[idx(x + a, y + b)] === G.SAND && !solid[idx(x + a, y + b)]) { tree(x + a, y + b); const t = trees[trees.length - 1]; t.h = 3; t.r = 26; } }
    for (let k = 0; k < 5; k++) props.push({ k: 'umbrella', x: (x + 3 + k * 6 + rnd() * 2) * T, y: (y + 11 + rnd() * 2) * T, r: 0, down: 0, a: 0, c: rpick(['#a33d33', '#3f7a78', '#c18a3a', '#5c6f97']) });
  },
  n(x, y) { fillG(x, y, 30, 30, G.LOT); stamp('club', x + 2, y + 3, { name: 'Club Velvet', roof: '#3a2440', tier: 3, open: true }); lot(x + 1, y + 23, 28); },
  L(x, y) { fillG(x, y, 30, 30, G.LOT); solidBlock(x + 5, y + 5, 20, 20, '#3f4240', 'State property'); fence(x, y, x + 29, y); fence(x, y + 29, x + 29, y + 29); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); },
  E(x, y) {
    fillG(x, y, 30, 30, G.LOT);
    stamp('liquor', x + 5, y + 14, { name: BT > 2 ? 'Vine & Co' : 'Lucky Liquor', roof: '#4d5a3c', tier: 2, open: true });
    stamp('shop', x + 1, y + 1, { flip: true, name: BT > 2 ? 'Juice Bar' : 'Check Cashing', roof: '#6b5a3a', open: true }); solidBlock(x + 17, y + 1, 12, 9, '#5a4a45');
    lot(x + 1, y + 11, 20);
  },
};
let shopN = 0, bigN = 0, stageN = 0;
const NICESHOPS = ['Kinfolk Coffee', 'Aster & Co', 'Orbit Audio', 'Nori', 'Field Goods', 'Petal Florist', 'Stitch Clothing', 'Halden Optics'], BIGSTORES = ['Maison Vero', 'Volt Electronics', 'Atelier 9', 'Harbor Market', 'Lumen House', 'Oak & Iron', 'The Edit', 'Greenway Foods'], GLASSY = ['#7fa0b2', '#8aa7a8', '#93a3b8', '#a3aeb0', '#7592ab', '#b0a896'];
function nice(x, y) { // where the money lives: bigger houses, gardens, pools
  const v = (b, f) => stamp('villa', x + 1, y + b, { flip: f, roof: rpick(ROOFS), tier: 1 }), pool = (a, b, w, h) => { fillG(x + a - 1, y + b - 1, w + 2, h + 2, G.MARBLE); fillG(x + a, y + b, w, h, G.WATER); }, k = rnd();
  if (BT === 3 && k < .6) { const f = rnd() < .5; [1, 16].forEach(a => stamp('house', x + a, y + (f ? 2 : 16), { flip: f, roof: rpick(ROOFS), tier: 1 })); v(f ? 16 : 1, !f); fence(x, y + 14 + (f ? 0 : 1), x + 29, y + 14 + (f ? 0 : 1)); }
  else if (k < .5) { v(1, true); v(16, false); }
  else { const f = k < .75; v(f ? 1 : 16, f); const b = f ? 18 : 3; pool(5, b + 1, 11, 5); fillG(x + 20, y + b, 6, 7, G.CONC); for (const [a, c] of [[2, 0], [18, -1], [28, 0], [2, 8], [12, 9], [18, 8], [28, 8]]) tree(x + a, y + b + c); fence(x, y + (f ? 15 : 14), x, y + (f ? 29 : 0)); }
  fillG(x + 14, y + 28, 3, 2, G.WALK); fillG(x + 14, y, 3, 1, G.WALK); for (const [a, b] of [[0, 0], [29, 0], [0, 29], [29, 29]]) tree(x + a, y + b);
}
function palm(x, y) { const n = trees.length; tree(x, y); if (trees.length > n) { const t = trees[trees.length - 1]; t.h = 3; t.r = 26; } }
function plane(x, y, k) { world.planes.push({ x: x * T, y: y * T, k }); for (let j = -11; j <= 11; j++) for (let i = -1; i <= 1; i++) solid[idx(x + i, y + j)] = S.PROP; for (let i = -10; i <= 10; i++) for (let j = 0; j < 3; j++) { const v = y - 1 + j + (Math.abs(i) >> 2); solid[idx(x + i, v)] = S.PROP; } }
function home(n, plan, x, y, roof, px, py, hf, pa) { const b = stamp(plan, x, y, { name: '', roof, home: n + 1, open: true, shop: 'home', hf: hf || .09 }); world.homes[n] = { b, get spot() { return b.spot; }, park: { x: px * T, y: py * T, a: pa === undefined ? Math.PI / 2 : pa } }; }
function den(g, x, y) { // a gang hideout: a fenced yard with junk cars, a fire going, and one way in at the front
  fillG(x, y, 30, 30, g === 1 ? G.SAND : G.LOT); const b = stamp('hideout', x + 4, y + 7, { roof: ['#4e3a34', '#38474a', '#443a50'][g], hf: .1 }); b.den = g + 1; world.dens[g] = b;
  fence(x, y, x + 19, y); fence(x + 25, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); fence(x, y + 29, x + 9, y + 29); fence(x + 20, y + 29, x + 29, y + 29);
  for (const [a, c, t] of [[2, 25, 'sedan'], [25, 25, 'van']]) { wrecks.push({ x: (x + a + .8) * T, y: (y + c + 1) * T, a: (a < 9 ? .2 : -.15), type: t, col: ['#5a3a30', '#3f5658', '#4a3f5a'][g] }); for (let q = 0; q < 6; q++) solid[idx(x + a + q % 3 - (q % 3 === 2 ? 2 : 0), y + c + (q > 2 ? 1 : 0))] = S.PROP; }
  props.push({ k: 'barrel', x: (x + 9) * T, y: (y + 25.5) * T, r: 0, down: 0, a: 0 }, { k: 'barrel', x: (x + 21) * T, y: (y + 25.5) * T, r: 0, down: 0, a: 0 }, { k: 'trash', x: (x + 2) * T, y: (y + 9) * T, r: 0, down: 0, a: 0 }, { k: 'trash', x: (x + 27.4) * T, y: (y + 16) * T, r: 0, down: 0, a: 0 }); tree(x + 1, y + 2); street('m', x + 27, y + 10); street('m', x + 2, y + 17);
}
const storeHere = (k, x, y) => storesOf(k).find(s => s.hm === tierAt(...cellOf(x + 15, y + 15)));
function gunStore(x, y) { const s = storeHere('guns', x, y); stamp('ammo', x, y, { name: s.name, roof: s.roof, open: true, shop: 'guns', store: s.id, tier: 2 }); }
function carLot(id, x, y, ox, oy) { world.carlots.push({ id, name: storeOf(id).name, x: x * T, y: y * T, out: { x: ox * T, y: oy * T, a: Math.PI / 2 } }); }
function showCar(type, x, y) { wrecks.push({ x: x * T, y: y * T, a: -Math.PI / 2, type, col: rpick(NICE[type] || PAINT), clean: 1 }); for (let j = -1; j <= 1; j++) solid[idx(x | 0, (y + j) | 0)] = S.PROP; }
const streetAt = new Map();
function street(t, x, y) { const i = idx(x | 0, y | 0); if (solid[i] || bmap[i] || ground[i] === G.ROAD) return; solid[i] = S.PROP; const o = { t, x: ((x | 0) + .5) * T, y: ((y | 0) + .5) * T, b: STREET, got: false, tile: i, tier: 1 + tierAt(...cellOf(x, y)) }; objects.push(o); streetAt.set(i, o); }
function lot(x, y, w) { for (let i = 0; i + 2 < w; i += 3) if (rnd() < .5) park(x + i + 1.5, y + 2, rnd() < .5 ? Math.PI / 2 : -Math.PI / 2); world.lots.push([x, y, w]); }

const world = { carlots: [], big: {}, runway: [], planes: [], lots: [], boats: [], homes: [], buyers: [], hangs: [], dens: [], mobs: [] };
const niceAt = (i, j) => { const h = HOMES[tierAt(i, j)]; return h ? h.nice : 5; };
const tierAt = (i, j) => { const d = districtAt(i, j), n = HOMES.findIndex(h => h.opens.includes(d)); return n < 0 ? HOMES.length : n; }; // which home opens this block
const PAINT = ['#6e2a27', '#2e4656', '#54564f', '#7a745f', '#26282b', '#8b8d8a', '#3a4b3a', '#7d5a2e', '#4a3a55'];
const NICE = { junker: ['#6b4a34', '#5a5a4a', '#4f4038'], muscle: ['#8a2620', '#1d2a44', '#c0692a', '#23252a'], suv: ['#1f2226', '#d8d5cc', '#3f4a3a'], coupe: ['#a32c26', '#dcd9d0', '#27435c'], sport: ['#c22a20', '#d9a520', '#1f5f7a', '#e8e4da'], lux: ['#17181c', '#dedbd2', '#3a2a30'], super: ['#d6b11e', '#c8361f', '#2a7a5c', '#d9dde0'], hyper: ['#d3231b', '#12141a', '#e6e6e6'],
  pip: ['#7fb0a8', '#d98a5a', '#d8c25a', '#b8c4cc'], taxi: ['#d9a21e'], low: ['#6a2a7a', '#1f6a6a', '#a8352b', '#2a3f8a'], camper: ['#d8d2c0', '#c9d0c4'], drift: ['#e8e4da', '#2f5fa8', '#c9ced1', '#d9541e'], buggy: ['#d9541e', '#d9b31e', '#4f9a3f'], crew: ['#23405a', '#7a2620', '#e4e1d8', '#1f2226'], jeep: ['#5a6a3a', '#b8a070', '#a8451e', '#23282c'], mover: ['#e4e1d8'], monster: ['#c22a20', '#5a2a8a', '#1f6a3a'],
  conv: ['#d8e0e4', '#b3202c', '#2f8a9a', '#e8c25a'], rs: ['#4a5560', '#1f3f7a', '#7a7f84', '#a8201c'], gt: ['#1f4a3a', '#5a1a24', '#c9ced1', '#1b2a44'], viper: ['#8ac22a', '#e2772b', '#6a2ad0', '#e8e4da'], rally: ['#1f4fb0', '#e8e4da'], roadster: ['#c8361f', '#e2b13c', '#3a6a4a', '#d9dde0'], hush: ['#e6e9ea', '#2a2f36', '#7f9fb0'], nomad: ['#3f4a3a', '#1f2226', '#b8a070'], pursuit: ['#15181c'], apc: ['#3a4148', '#4a5138'], lm: ['#f0ede4', '#1f3fa0'], king: ['#1a1016', '#101a2a', '#e8e4da'], eclipse: ['#0f1014'], zero: ['#f2f2ee', '#c9ced1'] };
buildings.push({ id: 1, plan: 'street', x: -999, y: -999, w: 1, h: 1, name: '', tower: 1, street: 1, tier: 1, spawns: [], roof: '#000', live: false, alarm: 0 }); // stands in for loot that isn't inside anything
const STREET = 1;
const STREETKIT = [['hydrant', 'bin', 'trash', 'trash', 'mail'], ['hydrant', 'bin', 'trash', 'trash', 'mail'], ['hydrant', 'bin', 'trash', 'mail', 'bench'], ['hydrant', 'bin', 'mail', 'bench', 'planter'], ['planter', 'planter', 'bench', 'mail', 'hydrant'], ['planter', 'planter', 'bench', 'planter', 'bin']];
function florist() { // it shares its back wall with Sterling & Sons, and the door is on the other street. side: which job goes through it
  const s = world.sterling, x = s.x + 8, y = s.y - PLANS.florist[0].length; BT = s.area; const b = stamp('florist', x, y, { name: 'Rose’s Flower Shop', roof: '#5b7a58', flip: true, open: true }); Object.assign(b, { side: 'jewel', key: 'jew1', still: 1 });
  for (let i = parkSpots.length; i--;) { const p = parkSpots[i]; if (p.x > (x - 2.5) * T && p.x < (x + b.w + 1) * T && p.y > (y - 3) * T && p.y < (s.y + 1) * T) parkSpots.splice(i, 1); }
  fillG(x, y - 4, b.w, 4, G.WALK); for (const i of [2, 4.5, 11.5, 14]) props.push({ k: 'planter', x: (x + i) * T, y: (y - .7) * T, r: 0, down: 0, a: 0 }); return b;
}
(function build() {
  ground.fill(G.WATER);
  planRoads(); markBlocks();
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) { BT = niceAt(i, j); BLOCK[CITY[j][i]](bX(i, j), bY(i, j)); }
  layRoads(); clearRoadside();
  // street lamps, and the things that stand along the kerb
  const side = (e, t) => Math.max(...e.blocks.map(([a, b]) => niceAt(a, b)));
  for (const e of edges) {
    if (e.gone) continue; if (e.cut) { for (const f of [.3, .7]) { const p = roadP(e, 1, e.len * f, 30); lamps.push({ x: p.x, y: p.y }); } for (const f of [.42, .58]) if (rnd() < .7) { const p = roadP(e, rnd() < .5 ? 1 : -1, e.len * f, 32); props.push({ k: 'bench', x: p.x, y: p.y, r: 0, rot: Math.atan2(p.ty, p.tx), down: 0, a: 0 }); } continue; }
    const span = e.len - e.ra - e.rb, n = Math.max(1, Math.round(span / 235)), t = side(e), water = e.d === 0 && e.i === 6; for (let k = 0; k < n; k++) { const p = kerbSpot(e, k % 2 ? -1 : 1, 0, 0), s = k % 2 ? -1 : 1, q = kerbSpot(e, s, e.ra + span * (k + .5) / n, KERB + 9); lamps.push({ x: q.x, y: q.y }); }
    if (!water) for (const s of [1, -1]) for (let u = e.ra + 40; u < e.len - e.rb - 20; u += 150) if (rnd() < (t > 3 ? .8 : .6)) { const q = kerbSpot(e, s, u + rnd() * 60, KERB + 11); if (!lamps.some(l => Math.abs(l.x - q.x) < 22 && Math.abs(l.y - q.y) < 22)) props.push({ k: rpick(STREETKIT[t]), x: q.x, y: q.y, r: 0, rot: q.a, down: 0, a: 0 }); }
  }
  for (const n of nodes) if (n.ring) { const t = niceAt(Math.min(n.i, NBX - 1), n.j); tree(n.x / T | 0, n.y / T | 0); for (const [a, b] of t > 2 ? [[-1.7, 0], [1.7, 0], [0, -1.7], [0, 1.7]] : [[-1.8, -1.2], [1.6, 1.5]]) props.push({ k: t > 2 ? 'planter' : 'trash', x: n.x + a * T, y: n.y + b * T, r: 0, down: 0, a: 0 }); }
  for (const l of lamps) l.k = 'lamp';
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) { // small stuff worth breaking open
    const c = CITY[j][i], shops = 'DWAOVZENFJBuv5jt$&%@*'.includes(c), t = tierAt(i, j), put = (k, where, u) => { const p = frontage(i, j, where, u, 73); if (p) street(k, p.x / T, p.y / T); };
    if (shops) for (const [w, u] of [['bottom', 6], ['bottom', 10], ['bottom', 18], ['bottom', 25], ['top', 5], ['top', 12], ['top', 26]]) if (rnd() < .6) put('meter', w, u);
    if (shops && rnd() < .8) put('vend', 'bottom', 15); if (shops && rnd() < .5) put('vend', 'top', 17); if (c === 'b' || c === 'g') for (const a of [4, 22]) street('vend', bX(i, j) + a, bY(i, j) + 4);
    if (c === 'J') continue; if (t >= 2 && shops && rnd() < (t > 3 ? .7 : 1)) { put('atm', 'bottom', 21); if (rnd() < .5) put('atm', 'top', 9); }
  }
  // buyers and gangs stand on open ground, close enough to the street to drive up to
  const used = new Set(), openAt = (x, y) => { const i = idx(x, y), q = ground[i]; return !solid[i] && !bmap[i] && q !== G.WATER && q !== G.ROAD; }, all = (x, y, w, h) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!openAt(a, b)) return false; return true; };
  const find = (area, on, w, h, lo, hi) => { // an empty rectangle in the right kind of block, with a clear way to the sidewalk
    for (const c of on) for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) {
      if (CITY[j][i] !== c || tierAt(i, j) !== area || used.has(j * NBX + i)) continue; const X = bX(i, j), Y = bY(i, j); let best = null, bs = 99;
      for (let b = 0; b <= 30 - h; b++) for (let a = 0; a <= 30 - w; a++) { const d = 30 - b - h, s = Math.min(b, d) + Math.abs(a + w / 2 - 15) * .02; if (s >= bs || Math.min(b, d) < lo || Math.min(b, d) > hi || !(b <= d ? all(X + a, Y, w, b + h) : all(X + a, Y + b, w, h + d))) continue; bs = s; best = { x: (X + a + w / 2) * T, y: (Y + b + h / 2) * T }; }
      if (best) { used.add(j * NBX + i); return best; }
    } return null;
  };
  world.buyers = BUYERS.map(b => ({ ...b, ...(b.on ? find(b.area, b.on, 7, 4, 0, 6) : world.fence) })).filter(b => b.x);
  [['TedDP', 3], ['KyCYw', 3], ['TCfPD', 3]].forEach(([on, n], g) => { for (let k = 0; k < n; k++) { const h = find(g, on, 6, 5, 2, 12); if (!h) continue; h.g = g; world.hangs.push(h); street('stash', h.x / T, h.y / T); h.stash = objects[objects.length - 1]; props.push({ k: 'barrel', x: h.x + 34, y: h.y - 20, r: 0, down: 0, a: 0 }, { k: 'trash', x: h.x - 36, y: h.y + 14, r: 0, down: 0, a: 0 }); } });
  for (let i = parkSpots.length; i--;) if ([...world.buyers, ...world.hangs].some(q => Math.abs(q.x - parkSpots[i].x) < 78 && Math.abs(q.y - parkSpots[i].y) < 62)) parkSpots.splice(i, 1);
  // pool halls, piers and the fight club. The halls get their building numbers at the very end, so old saves still fit
  const held = [], hallAt0 = []; for (const [n, l, name, roof, area] of [[0, [[5, 14], [4, 13], [3, 15]], 'Corner Pocket', '#5a3a34'], [3, [[8, 21], [10, 19]], 'The Break Room', '#3f5a52'], [5, [[15, 20], [13, 13], [15, 13]], 'Side Pocket', '#4a4a6a'], [7, [[23, 10], [24, 12], [21, 9]], 'High Score', '#5a2f5a'], [9, [[20, 21], [17, 19], [21, 17]], 'Last Call', '#2f4f63']]) {
    let q = null; for (const [i, j] of l) { if (used.has(j * NBX + i)) continue; const X = bX(i, j), Y = bY(i, j); let bs = 99; for (let b = 2; b <= 15; b++) for (let a = 1; a <= 11; a++) { const d = 30 - b - 13, s = Math.min(b, d) + Math.abs(a - 6) * .02; if (d < 2 || s >= bs || !all(X + a - 1, Y + b - 1, 20, 15) || !(b <= d ? all(X + a + 3, Y, 12, b) : all(X + a + 3, Y + b + 13, 12, d))) continue; bs = s; q = { x: X + a, y: Y + b, flip: b <= d, i, j, name, roof }; } if (q) { used.add(j * NBX + i); break; } }
    if (!q) continue; hallAt0.push(q); for (let y = q.y - 1; y < q.y + 14; y++) for (let x = q.x - 1; x < q.x + 19; x++) { bmap[idx(x, y)] = 65535; held.push(idx(x, y)); } for (let k = parkSpots.length; k--;) { const p = parkSpots[k]; if (p.x > (q.x - 3) * T && p.x < (q.x + 21) * T && p.y > (q.y - 4) * T && p.y < (q.y + 17) * T) parkSpots.splice(k, 1); } for (let k = props.length; k--;) { const p = props[k]; if (p.x > (q.x - 1) * T && p.x < (q.x + 19) * T && p.y > (q.y - 1) * T && p.y < (q.y + 14) * T) props.splice(k, 1); }
  }
  for (const q of hallAt0) for (let n = canopies.length; n--;) { // a pool hall where the pumps used to be: the roof and the pumps go, and the shop next door is a liquor store
    const c = canopies[n]; if (c.x > (q.x + 20) * T || c.x + c.w < (q.x - 2) * T || c.y > (q.y + 15) * T || c.y + c.h < (q.y - 2) * T) continue; canopies.splice(n, 1); for (let k = props.length; k--;) { const p = props[k]; if (p.k === 'pump' && p.x > c.x - 8 && p.x < c.x + c.w + 8 && p.y > c.y - 8 && p.y < c.y + c.h + 8) props.splice(k, 1); }
    const b = buildings.find(b => b && b.name === 'Gas & Go' && Math.abs(b.y * T + 15 * T - c.y) < 40 && Math.abs(b.x * T - c.x) < 80); if (b) { b.name = 'Lucky Liquor'; b.roof = '#4a6a4a'; }
  }
  for (const c of canopies) for (let y = (c.y / T | 0) - 3; y < (c.y + c.h) / T + 3; y++) for (let x = (c.x / T | 0) - 3; x < (c.x + c.w) / T + 3; x++) { const k = idx(x, y); if (!bmap[k]) { bmap[k] = 65535; held.push(k); } } // and nothing else goes under a gas station roof
  world.piers = []; world.rings = []; for (const n of [0, 2, 3, 4, 7, 9, 11, 13]) { // walk out from home until there's a straight bit of shore with a street behind it
    const h = world.homes[n]; if (!h) continue; const cx = h.park.x / T | 0, cy = h.park.y / T | 0, W0 = (x, y) => inMap(x, y) && y < CITYH && ground[idx(x, y)] === G.WATER; let best = null, bs = 1e9; for (let y = Math.max(30, cy - 210); y < Math.min(CITYH - 30, cy + 210); y += 3) for (let x = Math.max(30, cx - 210); x < Math.min(MW - 30, cx + 210); x += 3) { const D = Math.hypot(x - cx, y - cy); if (D >= bs || W0(x, y) || solid[idx(x, y)] || bmap[idx(x, y)] || ground[idx(x, y)] === G.ROAD) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let ok = 1; for (let k = 3; k < 25 && ok; k++) for (const w of [-6, -3, 0, 3, 6]) if (!W0(x + dx * k + dy * w, y + dy * k + dx * w)) { ok = 0; break; } if (!ok || world.boats.some(b => Math.hypot(b.x / T - x - dx * 10, b.y / T - y - dy * 10) < 17)) continue; let road = 0; for (let k = 1; k < 34; k++) { const q = idx(x - dx * k, y - dy * k); if (solid[q] || bmap[q] || ground[q] === G.WATER) break; if (ground[q] === G.ROAD) { road = 1; break; } } if (!road || world.piers.some(p => Math.hypot(p.x / T - x, p.y / T - y) < 90)) continue; bs = D; best = { x, y, dx, dy }; break; } }
    if (!best) continue; const { x, y, dx, dy } = best; for (let k = -1; k <= 19; k++) for (let w = k > 15 ? -5 : -2; w <= (k > 15 ? 5 : 2); w++) { const q = idx(x + dx * k + dy * w, y + dy * k + dx * w); if (k < 0 && ground[q] !== G.WATER) continue; ground[q] = G.WOOD; solid[q] = 0; under[q] = 255; } world.piers.push({ x: (x + dx * 17.5 + .5) * T, y: (y + dy * 17.5 + .5) * T, a: Math.atan2(dy, dx), len: 250, n }); lamps.push({ x: (x + dx * 14 + dy * 2 + .5) * T, y: (y + dy * 14 + dx * 2 + .5) * T, k: 'lamp' });
  }
  for (const t of [1, 3, 5, 7, 9, 11]) { const q = find(t, 'PFwuNZdGoIKpbcakTDC', 13, 12, 2, 12); if (q) world.rings.push({ ...q, t, i: world.rings.length }); } for (const q of world.rings) { for (let k = props.length; k--;) if (Math.abs(props[k].x - q.x) < 104 && Math.abs(props[k].y - q.y) < 96) props.splice(k, 1); for (let k = parkSpots.length; k--;) if (Math.abs(parkSpots[k].x - q.x) < 130 && Math.abs(parkSpots[k].y - q.y) < 120) parkSpots.splice(k, 1); }
  world.blacks = [{ ...world.black, t: 1 }]; for (const t of [3, 6, 9, 12]) { const q = find(t, 'wuNZGoIKbcakTDCgYsSdFpP', 8, 6, 0, 9); if (q) world.blacks.push({ x: q.x, y: q.y + 12, t, van: 1 }); } // more places to find the black market as the city opens up
  for (const q of world.blacks) if (q.van) { for (let k = props.length; k--;) if (Math.abs(props[k].x - q.x) < 80 && Math.abs(props[k].y - q.y) < 62) props.splice(k, 1); for (let k = parkSpots.length; k--;) if (Math.abs(parkSpots[k].x - q.x) < 96 && Math.abs(parkSpots[k].y - q.y) < 88) parkSpots.splice(k, 1); for (let y = q.y - 50; y <= q.y - 30; y += 10) for (let x = q.x - 32; x <= q.x + 18; x += 10) solid[idx(x / T | 0, y / T | 0)] = S.PROP; }
  { // trees and bushes in the space between the sidewalk and the buildings
    const keep = [...world.rings, ...hallAt0.map(q => ({ x: (q.x + 9) * T, y: (q.flip ? q.y - 3 : q.y + 16) * T })), ...world.homes.map(h => h.park), ...world.carlots, ...world.carlots.map(l => l.out), world.chop, ...world.blacks, ...world.buyers, ...world.hangs].filter(Boolean), railEnd = (bY(5, 9) + 34) * T, clear = (x, y) => !(y < railEnd + 60 && Math.abs(x - railX(y)) < 150) && !keep.some(q => Math.abs(q.x - x) < 96 && Math.abs(q.y - y) < 420 || Math.abs(q.y - y) < 60 && Math.abs(q.x - x) < 200);
    for (let y = 2; y < CITYH - 2; y++) for (let x = 2; x < MW - 2; x++) { const k = idx(x, y); if (under[k] !== 255 || solid[k] || bmap[k] || blockTile(x, y) >= 0) continue; const g = ground[k], e = edges[owner[k]], p = e && e.cut ? .055 : wild.has(k) ? g === G.GRASS ? .05 : .004 : g === G.GRASS ? .034 : g === G.WALK ? .02 : g === G.SAND || g === G.LOT ? .008 : 0; if (rnd() < p && clear(x * T, y * T)) { let near = false; for (let b = -3; b <= 3 && !near; b++) for (let a = -3; a <= 3; a++) if (treeAt.has(k + a + b * MW) || Math.abs(a) < 2 && Math.abs(b) < 2 && ground[k + a + b * MW] === G.ROAD) { near = true; break; } if (!near) tree(x, y); } }
  }
  for (const k of held) bmap[k] = 0;
  // water edge is solid
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (ground[idx(x, y)] === G.WATER && !solid[idx(x, y)]) solid[idx(x, y)] = S.PROP;
  world.red = stamp('redline', 60, CITYH + 100, {}); world.studio = stamp('studio', 220, CITYH + 100, {}); world.red.deep = world.studio.deep = 1; world.lv = {};
  { let x = 14, y = CITYH + 16; for (const [k, [op, w, h, , , o]] of Object.entries(LEVELS)) { if (x + w > MW - 14) { x = 14; y += 44; } if (y > CITYH + 60 && x < 260 && x + w > 40) x = 260; const b = world.lv[k] = k === 'jew1' ? florist() : stamp('lv_' + k, x, y, {}); if (k !== 'jew1') Object.assign(b, { deep: 1, op: op, key: k }, o || {}); x += w + 14; } }
  world.halls = hallAt0.map(q => { BT = niceAt(q.i, q.j); return stamp('hall', q.x, q.y, { name: q.name, roof: q.roof, open: true, flip: q.flip, tier: 1 }); });
})();
const allSpots = parkSpots.slice(), solid0 = solid.slice(), streetN = objects.length;
/* ---------- which floor plan goes where: decided by the save file, so two people online see the same rooms ---------- */
function mixN(a, b) { let n = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35); n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); return (n ^ n >>> 13) >>> 0; }
const homeLay = n => { const l = PLANS[world.homes[n].b.plan].length, c = st.lay && st.lay[n]; return c >= 0 ? c % l : mixN(st.seed || 1, 900 + n) % l; };
function denSpots(b) { // where the front and back doors ended up in this floor plan, and the two who stand outside
  const mine = doors.filter(d => d.b === b.id), y1 = b.y + b.h - 1; b.front = mine.find(d => d.kind === 'D' && (d.y / T | 0) === y1); b.back = mine.find(d => d.kind === 'L');
  for (const s of [-1, 1]) b.spawns.push({ k: 'G', out: 1, x: b.front.x + s * 34, y: (y1 + 2.4) * T, dead: false });
}
let layN = 0; // goes up every time the rooms change
function layOut(seed, homesToo) {
  doors.length = 0; lasers.length = 0; objects.length = streetN; doorAt.clear(); glassAt.clear(); solid.set(solid0); const n = {}, real = buildings.filter(b => b && !b.tower);
  for (const b of real) if (!b.home) { const L = PLANS[b.plan].length, c = n[b.plan] = (n[b.plan] === undefined ? mixN(seed, b.plan.length * 31 + b.plan.charCodeAt(1)) : n[b.plan]) + 1 + (mixN(seed, b.id) % 5 === 0 ? 1 : 0); fillPlan(b, c % L, b.deep || b.still ? 0 : mixN(seed, b.id + 5000) % 2); if (b.den) denSpots(b); } // neighbours never get the same one twice in a row
  { const b = world.lv.yac1; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (!x || !y || x === b.w - 1 || y === b.h - 1) solid[idx(b.x + x, b.y + y)] = S.FENCE; } // you can see over the rail
  world.homes.forEach((h, k) => fillPlan(h.b, homesToo ? homeLay(k) : 0)); // homes go last, so changing one doesn't renumber the other doors
  settle(real);
}
function changeHome() { // new rooms in a place you own. All homes are redone in order, so doors keep the same numbers on both devices
  const l = world.homes.map(h => h.b), is = q => !!buildings[q.b].home; for (let i = doors.length; i--;) if (is(doors[i])) doors.splice(i, 1); for (const m of [doorAt, glassAt]) for (const [k, q] of m) if (is(q)) m.delete(k); l.forEach((b, k) => fillPlan(b, homeLay(k))); settle(l);
}
const wallish = s => s === S.WALL || s === S.GLASS || s === S.DOOR || s === S.VAULT;
function settle(list) {
  for (const d of doors) { const k = d.tiles[0]; d.hz = d.w !== d.h ? d.w > d.h : wallish(solid[k - 1]) && wallish(solid[k + 1]); } // which way the wall runs, for doors one tile wide too
  for (const b of list) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const i = idx(b.x + x, b.y + y); solid0[i] = solid[i]; } layN++;
  parkSpots.length = 0; for (const p of allSpots) { const v = Math.abs(Math.sin(p.a)) > .5, a = v ? 1 : 2, b = v ? 2 : 1; let bad = false; for (let y = -b; y <= b; y++) for (let x = -a; x <= a; x++) if (solid0[idx((p.x / T | 0) + x, (p.y / T | 0) + y)]) bad = true; for (const d of doors) if (Math.abs(d.x - p.x) < 52 && Math.abs(d.y - p.y) < 60) bad = true; if (!bad) parkSpots.push(p); } // no cars parked inside walls or in front of doors
}
layOut(1);
for (const b of buildings) if (b && !b.street) { const t = tierAt(...cellOf(b.x + b.w / 2, b.y + b.h / 2)); b.tier = b.op ? 2 + Math.min(4, Math.max(0, Object.keys(LEVELS).findIndex(k => LEVELS[k][0] === b.op) >> 2)) : b.deep ? 3 : 1 + Math.min(t, WORTH.length - 1); } // richer the further you get

/* ---------- geometry helpers ---------- */
const tileAt = (x, y) => { const a = x / T | 0, b = y / T | 0; return x >= 0 && y >= 0 && a < MW && b < MH ? solid[b * MW + a] : S.WALL; };
const bAt = (x, y) => { const a = x / T | 0, b = y / T | 0; return inMap(a, b) ? bmap[b * MW + a] : 0; };
// walk a ray through the grid; returns distance to the first tile where test() is true (or max)
function ray(x, y, dx, dy, max, test) {
  let tx = x / T | 0, ty = y / T | 0;
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const ddx = dx ? Math.abs(T / dx) : 1e9, ddy = dy ? Math.abs(T / dy) : 1e9;
  let mx = dx ? ((dx > 0 ? (tx + 1) * T - x : x - tx * T) / Math.abs(dx)) : 1e9;
  let my = dy ? ((dy > 0 ? (ty + 1) * T - y : y - ty * T) / Math.abs(dy)) : 1e9;
  let d = 0;
  for (let n = 0; n < 400; n++) {
    if (mx < my) { d = mx; mx += ddx; tx += sx; } else { d = my; my += ddy; ty += sy; }
    if (d >= max) return max;
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH || test(solid[ty * MW + tx])) return d;
  }
  return max;
}
function los(x0, y0, x1, y1, test) { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy); return d < 1 || ray(x0, y0, dx / d, dy / d, d, test || isOpaque) >= d; }
