// REDLINE - the world: tiles, buildings, rooms, windows, doors.
'use strict';
const T = 16;                      // tile size in world pixels
const MW = 674, MH = 554;          // map size in tiles
const MX = 14, PITCH = 40, NBX = 16, NBY = 13;

// ground kinds
const G = { GRASS: 0, ROAD: 1, WALK: 2, LOT: 3, WATER: 4, SAND: 5, MOON: 6, WOOD: 10, TILE: 11, RED: 12, MARBLE: 13, CONC: 14, BLUE: 15, STEEL: 16 };
// what stands on a tile
const S = { NONE: 0, WALL: 1, GLASS: 2, BROKEN: 3, DOOR: 4, OPEN: 5, PROP: 6, TREE: 7, VAULT: 8, FENCE: 9, ROCK: 10, GATE: 11 }; // GATE = the barriers around parts of the city you haven't unlocked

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

/* ---------- floor plans ----------
 # wall   W window   D door   L locked door   K keycard door   V vault door   H hangar gate
 . floor  (space) outside
 c counter s shelf b bed t table o sofa k kitchen d desk p plant m-crate
 R register C glass case S safe l laptop T tv j dresser m crate X the big score Y shop / stash spot
 v your safe (only in homes)
 N clerk G guard g heavy guard B boss with keycard h resident   z laser across   Z laser up-down */
const PLANS = {
  houseA: [
    '###WWW##WWW##',
    '#bb...#kkk.k#',
    '#bb.h.#.....#',
    'W.....D..tt.W',
    'Wj....D..tt.W',
    '#.....#.....#',
    '####DD##DD###',
    '#...........#',
    'W.oo.....l..W',
    'W.oo..T.....W',
    '#...........#',
    '###WW#LL#WW##'],
  houseB: [
    '####WW###WW##',
    '#k.k..#..bb.#',
    '#k....#.hbb.#',
    'W..tt.#.....W',
    'W..tt.D.....W',
    '#.....D....j#',
    '#.....#######',
    '#.....#..S..#',
    'W.....D.....#',
    'W.T...D..l..W',
    '#...oo#.....#',
    '##LL####WW###'],
  houseC: [
    '##WWW###WWW##',
    '#..T....oo..#',
    '#.......oo..#',
    'W.tt........W',
    'W.tt....h...W',
    '#...........#',
    '###DD####DD##',
    '#bb...#.....#',
    '#bb...#k....W',
    'W....j#k.tt.W',
    '#..l..#k....#',
    '##WW####LL###'],
  mart: [
    '####################',
    '#m.m#.S..#.ssssss..#',
    '#...#....#.........#',
    '#...D....#.ssssss..#',
    '#...D.X..#.........#',
    '#m.m#....L.ssssss..W',
    '#####....L.........W',
    '#..N.....#.ssssss..W',
    '#.cccRcRc#.........#',
    '#..................W',
    'W..................W',
    'W..ss..ss..ss..ss..W',
    '#..................#',
    '##WWWW###DD###WWWW##'],
  shop: [
    '####WW########',
    '#s.sm#...N...#',
    '#....D.......#',
    '#m...D.cccRc.W',
    '######.......W',
    '#............#',
    'W..tt...tt...W',
    'W..tt...tt...W',
    '#............#',
    '#WWW##DD##WWW#'],
  ammo: [
    '################',
    '#ss.ss.ss.ss.ss#',
    '#......N.......#',
    '#.ccccccccccc..#',
    '#......Y.......W',
    'W..............W',
    'W..CC..CC..CC..W',
    '#..............#',
    '#WWWW##DD##WWWW#'],
  hardware: [
    '################',
    '#..N...#m.m.m.m#',
    '#.cccc.#.......#',
    '#..Y...D.......#',
    'W......D.......W',
    'W..............W',
    'W.ssss..ssss.s.W',
    '#..............#',
    '#WWWW##DD##WWWW#'],
  garage: [
    '####WW########',
    '#bb...v.s..s.#',
    '#bb..........#',
    '#........t...W',
    'W........t...W',
    '#....Y.......#',
    '#............#',
    '#o.........ss#',
    '#o..k........#',
    '#####DDDD#####'],
  hometrailer: [
    '##WW###WW#####',
    '#bb..#.....k.#',
    '#bb..D...Y.k.W',
    '#....D.......W',
    '#....#.....o.#',
    '#v...#.t...o.#',
    '##WW####DD####'],
  apartment: [
    '###WWW####WWW#####',
    '#bb...v#..kkkk...#',
    '#bb....#.........#',
    '#......D...tt....W',
    'W......D...tt....W',
    '#......#.........#',
    '########....Y....#',
    '#.oo.............#',
    'W.oo...t.........W',
    'W..........oo....W',
    '#..........oo....#',
    '###WWW###DD##WWW##'],
  rowhouse: [
    '####WWW#####WWWW######',
    '#bbb...v#..kkkkkk....#',
    '#bbb....#............#',
    '#.......D....ttt.....W',
    'W.......D....ttt.....W',
    '#..p....#............#',
    '#####DD##............#',
    '#....................#',
    'W.ooo........Y.......W',
    'W.ooo....t...........W',
    '#....................#',
    '#.p................p.#',
    '####WWWW##DD##WWWW####'],
  hillhouse: [
    '####WWWW######WWWWW#######',
    '#bbb.....v#..kkkkkkkk....#',
    '#bbb......#..............#',
    '#.........D....tttt......W',
    'W.........D....tttt......W',
    '#..p......#..............#',
    '######DD###..............#',
    '#........................#',
    'W..oooo........Y.........W',
    'W..........tt............W',
    'W..oooo....tt.......p....W',
    '#........................#',
    '#.p....................p.#',
    '####WWWWW###DDDD##WWWW####'],
  condo: [
    '####WWWWWW######WWWWWWWW####',
    '#bbbb.....v#...kkkkkkkkk...#',
    '#bbbb......#...............#',
    '#..........D...............W',
    'W..........D.....ttttt.....W',
    'W..p....p..#.....ttttt.....W',
    '#..........#...............#',
    '#####DD#####...............#',
    '#..........................#',
    'W..ooooo..........Y........W',
    'W.............tt...........W',
    'W..ooooo......tt......p....W',
    '#..........................#',
    '#.p......................p.#',
    '####WWWWWW##DDDD##WWWWWW####'],
  pawnshop: [
    '######WW##########',
    '#ss.ss.ss.ss.ss..#',
    '#................#',
    '#.......N........W',
    '#..cccccccccccc..W',
    '#.......Y........W',
    '#................#',
    'W..ss..ss..ss..s.W',
    'W..ss..ss..ss..s.W',
    '#................#',
    '##WWW###DD###WWW##'],
  warehouse: [
    '############################',
    '#mm..ss..mm..ss....#d.l..S.#',
    '#ss..mm..ss..mm....#.......#',
    '#..................D.......#',
    '#..........G.......D...G...#',
    '#mm..ss..mm..ss....#.......#',
    '#ss..mm..ss..mm....#########',
    '#..........................#',
    '#..........................#',
    '#..ss..ss..mm..mm..ss..ss..#',
    '#..ss..ss..ss..ss..ss..ss..#',
    '#..............G...........#',
    '#..........................#',
    '###WW###LL####LLLL###WW#####'],
  office: [
    '####WWWW####WWWW####WWWW####',
    '#d.l.d.#..tttt..#.l.d..d...#',
    '#......#..tttt..#..........#',
    'W......D........D....d.l...W',
    'W.l.d..D........D..........W',
    '#......####DD####..d.d..S..#',
    '###DD###........#####DD#####',
    '#..........G...............#',
    'W..p......................pW',
    'W....d.d.d......d.d.d......W',
    'W....l.d.d......d.l.d......W',
    '#..........................#',
    '#..oo.........R........oo..#',
    'W.........cccccccc.........W',
    'W..p.....................p.W',
    '#..........................#',
    '###WWWWWW####LL####WWWWWW###'],
  mansion: [
    '####WWW#####WWWW#####WWW####',
    '#bbb...j#..........#j...bb.#',
    '#bbb....#..tttttt..#....bb.#',
    'W.......#..tttttt..#.......W',
    'W...h...D..........D..l....W',
    '#.......D....G.....D.......#',
    '#...j...#..........#...S...#',
    '#####DD#####....#######DD###',
    '#..........................#',
    'W....p........G.......p....W',
    'W..........................W',
    '#####..####LL######..#######',
    '#...........#kkkkk.........#',
    'W..oo....G..#..........tt..W',
    'W..oo.......#....tt....tt..W',
    '#......T....D....tt........#',
    'W...........D..............W',
    '#..C.....C..#....G.........#',
    '######LL######L###WWWW######'],
  jewelry: [
    '########################',
    '#S..S#.....l..#..m..m..#',
    '#....#..d.....#........#',
    '#....V........D....G...#',
    '#.X..V..G.....D........#',
    '#....#........#........#',
    '#S..S####LL#######DD####',
    '#......zzzzzzz.........#',
    '#..N...................#',
    '#.ccRccccccccccRcccccc.#',
    'W......................W',
    'W..CCCC...CCCC...CCCC..W',
    'W..CCCC...CCCC...CCCC..W',
    'W..........G...........W',
    '#..CCCC........p.CCCC..#',
    '#......................#',
    '##WWWWWW###DD###WWWWWW##'],
  bank: [
    '############################',
    '#S.S.S.S#.........#d.l.d.l.#',
    '#.......#...g.....#........#',
    '#.......#.........D........#',
    '#..XX...V.........D...G....#',
    '#..XX...V..zzzzzzz#........#',
    '#.......#.........#d.d.d.S.#',
    '#S.S.S.S#....G....####LL####',
    '#########.........L........#',
    '#.......#.........L...m..m.#',
    '#..d.l..D.........#........#',
    '#.......D....zzzzz##########',
    '######LL###.......#........#',
    '#.........####LL###.....d..#',
    '#...N......N......D...N....#',
    '#.................D........#',
    '#ccRcccRcccRcccRcc####LL####',
    'W..........................W',
    'W..p....................p..W',
    '#......G...........G.......#',
    'W....cc....cc....cc....cc..W',
    'W..........................W',
    '#..p....................p..#',
    '####WWWWW###DDDD###WWWWW####'],
  museum: [
    '############################',
    '#...........#..#...........#',
    '#..P..P..P..#..#..P..P..P..#',
    '#...........#..#...........#',
    'W.....G.....D..D.....G.....W',
    'W...........D..D...........W',
    '#..P..P..P..#..#..P..P..P..#',
    '#...........#..#...........#',
    '#####DD######DD######DD#####',
    '#..........................#',
    '#zzzzzzzz..........zzzzzzzz#',
    '#.........G.....g..........#',
    '#####..######DD######..#####',
    '#.......#..........#.......#',
    'W..P....#...zzzz...#....P..W',
    'W.......#..........#.......W',
    'W..P....#...XX.....#....P..W',
    'W.......#...XX.....#.......W',
    '#..P....#..........#....P..#',
    '#.......####LLLL####.......#',
    '#.......G..........G.......#',
    '#..p....................p..#',
    '#..........................#',
    '####WWWWWWW##LL##WWWWWWW####'],
  trailer: [
    '##WW###WW#####',
    '#bb..#.....k.#',
    '#bb..D...t.k.W',
    '#..j.D.T.....W',
    '#....#.....l.#',
    '#....#.h.....#',
    '##WW####DD####'],
  motel: [
    '##############################',
    '#m.S.#bb..T#bb..T#bb..T#bb..T#',
    '#....#bb...#bb...#bb...#bb...#',
    '#....D.....#.....#.....#.....#',
    '#.N..D.....#...h.#.....#..h..#',
    '#cRcc#j....#j....#j....#j....#',
    '#....#.....#.....#.....#.....#',
    '#....#.....#.....#.....#.....#',
    '#WDD##WLL###WLL###WLL###WLL###'],
  club: [
    '##########################',
    '#S.m#.....#ss.ss.ss.ss...#',
    '#...#.....#.....N........#',
    '#.d.L..G..#.ccRcccccRcc..#',
    '#.l.L.....D..............#',
    '#...#.....D..............#',
    '######DD###......oo..oo..#',
    '#......................t.#',
    '#.oo....q...q........oo..#',
    '#.tt......q....q.........#',
    '#.oo.................oo..#',
    '#........q...q.........t.#',
    '#.oo.................oo..#',
    '#.tt.....................#',
    '#.oo..........G..........#',
    '#........................#',
    '##WWWW#####DDDD#####WWWW##'],
  liquor: [
    '####################',
    '#m.m.m#..l..#..T...#',
    '#.....#.....#......#',
    '#.....#..XX.L......#',
    '#.....D.....L..tt..#',
    '#m....D.....#..tt..#',
    '#m..S.#######......#',
    '#######....G.......W',
    '#.N................W',
    '#.cRcccccc...ss.ss.#',
    'W............ss.ss.W',
    'W..ss..ss....ss.ss.W',
    'W..ss..ss..........W',
    '#..................#',
    '###WWWW###DD##WWW###'],
};

const FLOORS = { houseA: G.WOOD, houseB: G.WOOD, houseC: G.WOOD, mart: G.TILE, shop: G.TILE, ammo: G.CONC, hardware: G.CONC, garage: G.CONC, hometrailer: G.WOOD, apartment: G.WOOD, rowhouse: G.WOOD, hillhouse: G.WOOD, condo: G.MARBLE, pawnshop: G.WOOD, warehouse: G.CONC, office: G.BLUE, mansion: G.RED, jewelry: G.MARBLE, bank: G.MARBLE, museum: G.MARBLE, liquor: G.WOOD, trailer: G.WOOD, motel: G.BLUE, club: G.CONC };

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
  vend: { name: 'vending machine', smash: 4, grabs: 3, cash: [35, 80], pocket: 1 },
  atm: { name: 'ATM', smash: 10, grabs: 6, val: 520, w: 2 },
};

function stamp(plan, ox, oy, o) {
  let rows = PLANS[plan];
  if (o.flip) rows = rows.slice().reverse();
  const h = rows.length, w = rows[0].length, id = buildings.length;
  const b = { id, plan, flip: !!o.flip, x: ox, y: oy, w, h, name: o.name || '', roof: o.roof || '#7a4a44', sign: o.sign, job: o.job, tier: o.tier || 1, open: !!o.open, home: o.home, spawns: [], live: false, alarm: 0, resetAt: 0, shop: o.shop, hf: o.hf, safe: o.safe };
  buildings.push(b);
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
    ground[i] = FLOORS[plan]; bmap[i] = id; solid[i] = S.NONE; furn[i] = 0;
    const cx = (tx + .5) * T, cy = (ty + .5) * T;
    if (c === '#') solid[i] = S.WALL;
    else if (c === 'W') { solid[i] = S.GLASS; if (!seen.has(key(x, y))) { const g = group(x, y).map(([a, d]) => idx(ox + a, oy + d)); const rec = { tiles: g, b: id }; g.forEach(k => glassAt.set(k, rec)); } }
    else if ('DLKVH'.includes(c)) {
      solid[i] = c === 'V' ? S.VAULT : S.DOOR;
      if (!seen.has(key(x, y))) {
        const g = group(x, y), xs = g.map(q => q[0]), ys = g.map(q => q[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const d = { id: doors.length, kind: c, lock: c === 'D' ? 0 : 1, lock0: c === 'D' ? 0 : 1, open: false, t: 0, b: id, tiles: g.map(([a, e]) => idx(ox + a, oy + e)), x: (ox + (x0 + x1 + 1) / 2) * T, y: (oy + (y0 + y1 + 1) / 2) * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T, prog: 0, heat: 0 };
        doors.push(d); d.tiles.forEach(k => doorAt.set(k, d));
      }
    }
    else if ('csbtokdp'.includes(c)) { solid[i] = S.PROP; furn[i] = c.charCodeAt(0); }
    else if (LOOT[c] && c !== 'X') {
      solid[i] = S.PROP; furn[i] = 0;
      objects.push({ t: c, x: cx, y: cy, b: id, got: false, prog: 0 });
    }
    else if (c === 'X') {
      if (!seen.has(key(x, y))) {
        const g = group(x, y), mx = g.reduce((s, q) => s + q[0], 0) / g.length, my = g.reduce((s, q) => s + q[1], 0) / g.length;
        const ob = { t: 'X', x: (ox + mx + .5) * T, y: (oy + my + .5) * T, b: id, got: false, prog: 0 };
        objects.push(ob); b.score = ob;
      }
      solid[i] = S.PROP;
    }
    else if (c === 'v') { solid[i] = S.PROP; b.box = { x: cx, y: cy }; }
    else if (c === 'Y') b.spot = { x: cx, y: cy };
    else if ('NGgBhq'.includes(c)) b.spawns.push({ k: c, x: cx, y: cy, dead: false });
    else if (c === 'z' && !seen.has(key(x, y))) {
      const g = group(x, y), xs = g.map(q => q[0]);
      lasers.push({ b: id, x0: (ox + Math.min(...xs)) * T, x1: (ox + Math.max(...xs) + 1) * T, y: cy, ph: rnd() * 3 });
    }
  }
  return b;
}
function solidBlock(x, y, w, h, roof, name, o) {
  const id = buildings.length;
  buildings.push({ id, plan: 'tower', x, y, w, h, name: name || '', roof, spawns: [], tier: 1, live: false, alarm: 0, tower: true, ...o });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = idx(x + i, y + j); solid[k] = S.WALL; bmap[k] = id; ground[k] = G.CONC; }
}
const fillG = (x, y, w, h, g) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inMap(i, j)) ground[idx(i, j)] = g; };
function tree(x, y) { const i = idx(x, y); if (solid[i] || bmap[i] || ground[i] === G.ROAD) return; solid[i] = S.TREE; const t = { x: (x + .5) * T, y: (y + .5) * T, r: 24 + rnd() * 14, h: (rnd() * 3) | 0, i, hp: 220, down: 0, a: 0 }; trees.push(t); treeAt.set(i, t); }
function fence(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (!solid[i] && !bmap[i]) solid[i] = S.FENCE; } }
const park = (x, y, a) => parkSpots.push({ x: x * T, y: y * T, a });

const ROOFS = ['#6b443b', '#4e5a61', '#665a44', '#495c53', '#705a50', '#564d62'];
const CITY = [ // one letter per block, see BLOCK below for what each letter builds. 1 to 5 are the homes you can buy
  'QwYmyIRMPH4HlHUH',
  'wKyXIwRHHMHPHHMa',
  'T1CwKyRPHHfHHPHH',
  'TTDEFTRVOVVDOaHN',
  'HDAHDPROVBVVGHvD',
  'TSHdWHRDV5PJOHHF',
  'DuFPTDRVOPVOVnEa',
  'HeDTHERcVODVhDHZ',
  'HNFODHRODVPOVHAH',
  'DHPEfCRHODZHHCHD',
  'O2HDcHRD3HEDNHZP',
  'TYwNHORHFCHOHLwH',
  'bbbbbbRbbbbbbbbb'];
// neighbourhood names, by block
const districtAt = (i, j) => i < 0 || j < 0 || i >= NBX || j >= NBY ? '' : i === 6 ? 'The Cut' : j === 12 ? 'Sundown Beach' : i < 6 ? j < 3 ? 'Northside Yards' : j < 8 ? 'The Flats' : 'Southgate' : j < 3 ? 'Founders Hill' : i > 12 ? 'Eastbank' : j < 9 ? 'Downtown' : 'Lower East';
const DISTRICTS = [['Northside Yards', 1.5, 1.35], ['The Flats', 4, 7.15], ['Southgate', 3.2, 9.4], ['The Cut', 6.5, 6.4], ['Founders Hill', 11, 1.2], ['Downtown', 9.8, 6.7], ['Eastbank', 14.4, 6.4], ['Lower East', 10.4, 10.5], ['Sundown Beach', 11, 12.4]];
const BLOCK = {
  H(x, y) { // four houses, each with a yard
    fillG(x, y, 30, 30, G.GRASS);
    const kinds = ['houseA', 'houseB', 'houseC'];
    [[1, 2, 1], [16, 2, 1], [1, 16, 0], [16, 16, 0]].forEach(([a, b, f]) => stamp(rpick(kinds), x + a, y + b, { flip: !!f, roof: rpick(ROOFS), tier: 1 }));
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
  J(x, y) { fillG(x, y, 30, 30, G.LOT); stamp('jewelry', x + 3, y + 10, { name: 'Lumen Jewelers', roof: '#3f6470', tier: 4, open: true }); lot(x + 1, y + 1, 28); },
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
  S(x, y) { // where you start
    fillG(x, y, 30, 30, G.LOT); home(0, 'garage', x + 11, y + 18, '#5a4a3f', x + 5, y + 25);
    solidBlock(x + 1, y + 1, 12, 12, '#6a5572'); solidBlock(x + 16, y + 2, 13, 10, '#7b6a4c'); props.push({ k: 'barrel', x: (x + 9) * T, y: (y + 20) * T, r: 0, down: 0, a: 0 });
  },
  1(x, y) { fillG(x, y, 30, 30, G.SAND); home(1, 'hometrailer', x + 9, y + 15, '#8d8f8a', x + 5, y + 24, .05); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 26, y + 6, x + 26, y + 24); for (const [a, b] of [[3, 4], [22, 5], [12, 7], [23, 26]]) tree(x + a, y + b); props.push({ k: 'barrel', x: (x + 18) * T, y: (y + 25) * T, r: 0, down: 0, a: 0 }); },
  2(x, y) { fillG(x, y, 30, 30, G.LOT); home(2, 'apartment', x + 10, y + 16, '#6b443b', x + 5, y + 24, .12); solidBlock(x + 1, y + 1, 13, 11, '#6d5a4e'); solidBlock(x + 16, y + 1, 13, 11, '#5d5560'); lot(x + 1, y + 13, 8); },
  3(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x + 1, y + 15, 7, 15, G.LOT); home(3, 'rowhouse', x + 8, y + 15, '#495c53', x + 4, y + 24, .1); stamp('houseA', x + 1, y + 2, { flip: true, roof: rpick(ROOFS) }); stamp('houseC', x + 16, y + 2, { flip: true, roof: rpick(ROOFS) }); fillG(x + 17, y + 28, 4, 2, G.WALK); for (const a of [9, 13, 24, 28]) tree(x + a, y + 28); },
  4(x, y) { fillG(x, y, 30, 30, G.GRASS); fillG(x, y + 14, 6, 16, G.LOT); home(4, 'hillhouse', x + 3, y + 4, '#54433f', x + 3, y + 24, .1); fillG(x + 14, y + 18, 4, 12, G.WALK); fillG(x + 20, y + 20, 8, 6, G.WATER); fence(x, y, x + 29, y); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); for (const a of [8, 11, 19, 23, 27]) tree(x + a, y + 28); },
  5(x, y) { fillG(x, y, 30, 30, G.WALK); solidBlock(x + 1, y + 1, 28, 9, '#4e6570', 'Meridian Heights', { hf: .3 }); home(5, 'condo', x + 1, y + 12, '#3d4a55', x + 26, y + 28.6, .16, 0); tree(x + 2, y + 28); tree(x + 9, y + 28); },
  A(x, y) {
    fillG(x, y, 30, 30, G.LOT);
    stamp('ammo', x + 1, y + 20, { name: 'Loud & Clear Guns', roof: '#5a5f45', open: true, shop: 'guns', tier: 2 });
    stamp('hardware', x + 12, y + 1, { flip: true, name: "Hank's Hardware", roof: '#b08434', open: true, shop: 'tools' });
    lot(x + 1, y + 13, 28); lot(x + 19, y + 24, 10);
  },
  D(x, y) {
    fillG(x, y, 30, 30, G.WALK);
    const n = ['Dot’s Diner', 'Stitch Clothing', 'Vinyl Hour', 'Noodle Bar', 'Corner Books', 'Petal Florist', 'Tony’s Slice', 'Fade Barbers', 'Ink & Iron', 'Quick Loans'];
    [[0, 1, 1], [16, 1, 1], [0, 19, 0], [16, 19, 0]].forEach(([a, b, f]) => stamp('shop', x + a, y + b, { flip: !!f, name: n[(shopN++) % n.length], roof: rpick(['#a34e4a', '#3f7a78', '#c18a3a', '#5c6f97', '#7d5a7a']), open: true }));
    fillG(x, y + 12, 30, 6, G.LOT); tree(x + 14, y + 12); tree(x + 15, y + 17);
  },
  O(x, y) {
    fillG(x, y, 30, 30, G.WALK);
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
  R(x, y) { // the river; the streets on each side become bridges
    fillG(x - 1, y - 1, 32, 32, G.WATER); for (let k = 0; k < 2; k++) if (rnd() < .7) world.boats.push({ x: (x + 6 + rnd() * 18) * T, y: (y + 6 + k * 13 + rnd() * 6) * T, a: rnd() < .5 ? Math.PI / 2 : -Math.PI / 2 + .1, c: rpick(['#7a3b32', '#d8d3c6', '#3f5a68']) });
  },
  T(x, y) { // trailer park
    fillG(x, y, 30, 30, G.SAND); [[1, 2, 1], [16, 2, 1], [1, 12, 0], [16, 12, 0], [1, 22, 0], [16, 22, 0]].forEach(([a, b, f]) => stamp('trailer', x + a, y + b, { flip: !!f, roof: rpick(['#8d8f8a', '#7f8b8c', '#8c7f6a', '#6f7a72']), hf: .05 }));
    fence(x, y + 10, x + 5, y + 10); fence(x + 22, y + 10, x + 29, y + 10); tree(x + 15, y + 20); tree(x, y + 29); tree(x + 29, y + 20); park(x + 9, y + 10.5, 0); park(x + 20, y + 20.4, 0);
    props.push({ k: 'barrel', x: (x + 14.5) * T, y: (y + 10.5) * T, r: 0, down: 0, a: 0 });
  },
  N(x, y) { fillG(x, y, 30, 30, G.LOT); stamp('motel', x, y + 2, { name: rpick(['Starlite Motel', 'The Palms Motel']), roof: '#7a5548', tier: 1, open: true }); lot(x + 1, y + 14, 28); lot(x + 1, y + 22, 28); tree(x, y + 29); tree(x + 29, y + 29); },
  F(x, y) { // gas station: don't shoot the pumps
    fillG(x, y, 30, 30, G.LOT); stamp('shop', x + 8, y + 1, { name: 'Gas & Go', roof: '#8c3a30', open: true }); canopies.push({ x: (x + 5) * T, y: (y + 15) * T, w: 20 * T, h: 8 * T });
    for (const a of [9, 15, 21]) for (const b of [17, 21]) props.push({ k: 'pump', x: (x + a) * T, y: (y + b) * T, r: 0, down: 0, a: 0 });
    park(x + 3, y + 4, Math.PI / 2); park(x + 26, y + 4, -Math.PI / 2);
  },
  V(x, y) { // downtown towers
    fillG(x, y, 30, 30, G.WALK); const c = ['#4a5a68', '#5c6470', '#3f4d58', '#6b6259', '#54606a'], t = () => ({ hf: .28 + rnd() * .16 });
    if (rnd() < .5) { solidBlock(x + 1, y + 1, 13, 13, rpick(c), '', t()); solidBlock(x + 16, y + 1, 13, 18, rpick(c), '', t()); solidBlock(x + 1, y + 16, 13, 13, rpick(c), '', t()); tree(x + 18, y + 23); tree(x + 22, y + 26); tree(x + 27, y + 22); }
    else { solidBlock(x + 2, y + 2, 26, 11, rpick(c), rpick(['Pike Tower', 'Halcyon', 'Union Trust']), t()); solidBlock(x + 2, y + 17, 11, 11, rpick(c), '', t()); solidBlock(x + 17, y + 17, 11, 11, rpick(c), '', t()); tree(x + 15, y + 15); tree(x + 15, y + 27); }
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
    fillG(x, y, 30, 30, G.LOT); solidBlock(x + 1, y + 1, 12, 7, '#a0702e', 'Used cars', { hf: .1 }); fence(x, y, x + 29, y); world.lots.push([x + 1, y + 11, 27], [x + 1, y + 18, 27]);
    ['hatch', 'sedan', 'wagon', 'pickup', 'van', 'muscle', 'sedan', 'hatch', 'wagon'].forEach((t, i) => showCar(t, x + 2.5 + i * 3, y + 13)); world.used = { x: (x + 20) * T, y: (y + 6) * T }; world.usedOut = { x: (x + 15) * T, y: (y + 25) * T, a: Math.PI / 2 };
  },
  v(x, y) { // the expensive one
    fillG(x, y, 30, 30, G.WALK); fillG(x + 2, y + 11, 26, 11, G.MARBLE); solidBlock(x + 2, y + 1, 26, 8, '#23272c', 'Apex Motors', { hf: .16 });
    ['suv', 'coupe', 'sport', 'lux', 'super', 'hyper'].forEach((t, i) => showCar(t, x + 4.5 + i * 4.2, y + 14)); world.apex = { x: (x + 15) * T, y: (y + 19.5) * T }; world.apexOut = { x: (x + 15) * T, y: (y + 26) * T, a: Math.PI / 2 }; tree(x + 1, y + 28); tree(x + 28, y + 28);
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
  b(x, y) { // beach
    fillG(x, y, 30, 30, G.SAND); fillG(x, y, 30, 3, G.WOOD); for (let i = -2; i < 32; i++) { const e = 19 + Math.round(Math.sin((x + i) * .21) * 1.6 + Math.sin((x + i) * .07) * 1.4); fillG(x + i, y + e, 1, 30 - e, G.WATER); } // the shore, one long wavy line
    for (let k = 0; k < 7; k++) { const a = 1 + k * 4 + (rnd() * 2 | 0), b = 4 + (rnd() * 4 | 0); if (ground[idx(x + a, y + b)] === G.SAND && !solid[idx(x + a, y + b)]) { tree(x + a, y + b); const t = trees[trees.length - 1]; t.h = 3; t.r = 26; } }
    for (let k = 0; k < 5; k++) props.push({ k: 'umbrella', x: (x + 3 + k * 6 + rnd() * 2) * T, y: (y + 11 + rnd() * 2) * T, r: 0, down: 0, a: 0, c: rpick(['#a33d33', '#3f7a78', '#c18a3a', '#5c6f97']) });
  },
  n(x, y) { fillG(x, y, 30, 30, G.LOT); const b = stamp('club', x + 2, y + 3, { name: 'Club Velvet', roof: '#3a2440', tier: 3, open: true }); b.dance = { x: (x + 9) * T, y: (y + 10) * T, w: 10, h: 6 }; lot(x + 1, y + 23, 28); },
  L(x, y) { fillG(x, y, 30, 30, G.LOT); solidBlock(x + 5, y + 5, 20, 20, '#3f4240', 'State property'); fence(x, y, x + 29, y); fence(x, y + 29, x + 29, y + 29); fence(x, y, x, y + 29); fence(x + 29, y, x + 29, y + 29); },
  E(x, y) {
    fillG(x, y, 30, 30, G.LOT);
    stamp('liquor', x + 5, y + 14, { name: 'Lucky Liquor', roof: '#4d5a3c', tier: 2, open: true });
    stamp('shop', x + 1, y + 1, { flip: true, name: 'Check Cashing', roof: '#6b5a3a', open: true }); solidBlock(x + 17, y + 1, 12, 9, '#5a4a45');
    lot(x + 1, y + 11, 20);
  },
};
let shopN = 0;
function home(n, plan, x, y, roof, px, py, hf, pa) { const b = stamp(plan, x, y, { name: '', roof, home: n + 1, open: true, shop: 'home', hf: hf || .09 }); world.homes[n] = { b, spot: b.spot, park: { x: px * T, y: py * T, a: pa === undefined ? Math.PI / 2 : pa } }; }
function showCar(type, x, y) { wrecks.push({ x: x * T, y: y * T, a: -Math.PI / 2, type, col: rpick(NICE[type] || PAINT), clean: 1 }); for (let j = -1; j <= 1; j++) solid[idx(x | 0, (y + j) | 0)] = S.PROP; }
const streetAt = new Map();
function street(t, x, y) { const i = idx(x | 0, y | 0); if (solid[i] || bmap[i] || ground[i] === G.ROAD) return; solid[i] = S.PROP; const o = { t, x: ((x | 0) + .5) * T, y: ((y | 0) + .5) * T, b: STREET, got: false, tile: i, tier: 1 + tierAt((x - MX) / PITCH | 0, (y - MX) / PITCH | 0) }; objects.push(o); streetAt.set(i, o); }
function lot(x, y, w) { for (let i = 0; i + 2 < w; i += 3) if (rnd() < .5) park(x + i + 1.5, y + 2, rnd() < .5 ? Math.PI / 2 : -Math.PI / 2); world.lots.push([x, y, w]); }

const world = { lots: [], boats: [], homes: [] };
const tierAt = (i, j) => { const d = districtAt(i, j), n = HOMES.findIndex(h => h.opens.includes(d)); return n < 0 ? HOMES.length : n; }; // which home opens this block
const PAINT = ['#6e2a27', '#2e4656', '#54564f', '#7a745f', '#26282b', '#8b8d8a', '#3a4b3a', '#7d5a2e', '#4a3a55'];
const NICE = { junker: ['#6b4a34', '#5a5a4a', '#4f4038'], muscle: ['#8a2620', '#1d2a44', '#c0692a', '#23252a'], suv: ['#1f2226', '#d8d5cc', '#3f4a3a'], coupe: ['#a32c26', '#dcd9d0', '#27435c'], sport: ['#c22a20', '#d9a520', '#1f5f7a', '#e8e4da'], lux: ['#17181c', '#dedbd2', '#3a2a30'], super: ['#d6b11e', '#c8361f', '#2a7a5c', '#d9dde0'], hyper: ['#d3231b', '#12141a', '#e6e6e6'] };
buildings.push({ id: 1, plan: 'street', x: -999, y: -999, w: 1, h: 1, name: '', tower: 1, street: 1, tier: 1, spawns: [], roof: '#000', live: false, alarm: 0 }); // stands in for loot that isn't inside anything
const STREET = 1;
(function build() {
  ground.fill(G.WATER);
  const cw = NBX * PITCH + 6, ch = NBY * PITCH + 6;
  fillG(MX - 6, MX - 6, cw + 12, ch + 12, G.SAND);
  fillG(MX - 2, MX - 2, cw + 4, ch + 4, G.WALK);
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) {
    const x = MX + i * PITCH, y = MX + j * PITCH;
    BLOCK[CITY[j][i]](x + 8, y + 8);
  }
  for (let i = 0; i <= NBX; i++) fillG(MX + i * PITCH, MX, 6, ch, G.ROAD);
  for (let j = 0; j <= NBY; j++) fillG(MX, MX + j * PITCH, cw, 6, G.ROAD);
  // street lamps and kerb parking
  for (let j = 0; j <= NBY; j++) for (let i = 0; i <= NBX; i++) {
    const x = MX + i * PITCH, y = MX + j * PITCH;
    if (i < NBX) lamps.push({ x: (x + 15) * T, y: (y + 6.6) * T }, { x: (x + 31) * T, y: (y - .6) * T });
    if (j < NBY) lamps.push({ x: (x + 6.6) * T, y: (y + 15) * T }, { x: (x - .6) * T, y: (y + 31) * T });
  }
  for (const l of lamps) l.k = 'lamp';
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) if (CITY[j][i] === 'R') { const x = MX + i * PITCH, y = MX + j * PITCH; fillG(x + 6, y + 6, 1, 34, G.WALK); fillG(x + 39, y + 6, 1, 34, G.WALK); fillG(x + 6, y + 6, 34, 1, G.WALK); fillG(x + 6, y + 39, 34, 1, G.WALK); } // riverside paths and bridge walkways
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) { // street furniture on the kerb
    const x = MX + i * PITCH, y = MX + j * PITCH;
    for (const [a, b, r] of [[10, 6.7, 0], [22, 6.7, 0], [27, 39.3, 0], [12, 39.3, 0], [6.7, 11, 1], [6.7, 26, 1], [39.3, 20, 1], [39.3, 33, 1]]) if (rnd() < .62 && CITY[j][i] !== 'R') props.push({ k: rpick(['hydrant', 'bin', 'bin', 'mail', 'bench']), x: (x + a) * T, y: (y + b) * T, r, down: 0, a: 0 });
  }
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NBX; i++) { // small stuff worth breaking open
    const x = MX + i * PITCH, y = MX + j * PITCH, c = CITY[j][i], shops = 'DWAOVZENFJBuv5'.includes(c), t = tierAt(i, j);
    if (shops) for (const [a, b] of [[14, 38], [18, 38], [26, 38], [33, 38], [13, 7], [20, 7], [34, 7]]) if (rnd() < .6) street('meter', x + a, y + b);
    if (shops && rnd() < .8) street('vend', x + 24, y + 38); if (shops && rnd() < .5) street('vend', x + 25, y + 7); if (c === 'b') { street('vend', x + 12, y + 9); street('vend', x + 30, y + 9); }
    if (t >= 2 && shops) { street('atm', x + 29, y + 38); if (rnd() < .5) street('atm', x + 17, y + 7); }
  }
  // water edge is solid
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (ground[idx(x, y)] === G.WATER && !solid[idx(x, y)]) solid[idx(x, y)] = S.PROP;
})();
for (let i = parkSpots.length; i--;) { const p = parkSpots[i], v = Math.abs(Math.sin(p.a)) > .5, a = v ? 1 : 2, b = v ? 2 : 1; let bad = false; for (let y = -b; y <= b; y++) for (let x = -a; x <= a; x++) if (solid[idx((p.x / T | 0) + x, (p.y / T | 0) + y)]) bad = true; for (const d of doors) if (Math.abs(d.x - p.x) < 52 && Math.abs(d.y - p.y) < 60) bad = true; if (bad) parkSpots.splice(i, 1); } // no cars parked inside walls or in front of doors
const solid0 = solid.slice();
for (const b of buildings) if (b && !b.street) { const t = tierAt((b.x - MX) / PITCH | 0, (b.y - MX) / PITCH | 0); b.tier = 1 + Math.min(t, WORTH.length - 1); } // richer the further you get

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
