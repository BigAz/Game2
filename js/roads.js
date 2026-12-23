// REDLINE - the streets. Junctions are nodes, and a curved road runs between each pair. Traffic, people on the
// sidewalk, the police, the GPS and the drawing all follow these same curves.
'use strict';
const LANE = 23, KERB = 48, WALKW = 80, RDS = 8;  // pixels from the middle of the road: a lane, the kerb, the far side of the sidewalk. RDS = how far apart the points on a curve are
const RING = 160, ISLE = 62;                      // roundabouts: the outside kerb, and the island in the middle
const PI2 = Math.PI * 2, nodes = [], edges = [], nodeOf = new Map(); // a node: { x, y, e: [edges] }. an edge: { a, b, x, y, tx, ty (points along it), len }
const hr = (a, b, k) => { let n = Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263) + Math.imul(k + 3, 974711) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const ROUND = new Set(['3,5', '1,9', '10,2', '9,5', '12,7', '14,4', '10,10', '3,1']); // junctions that are roundabouts
const NOBRIDGE = new Set([3, 6, 8, 11]);           // rows where the road stops at the river
const THRU = [[3, 6, 'S'], [11, 1, 'S'], [7, 2, 'C'], [13, 2, 'S'], [10, 5, 'S'], [10, 8, 'C'], [2, 9, 'S'], [12, 4, 'S'], [1, 7, 'S']]; // blocks with a road winding through them. S goes top to bottom, C goes round a corner
const WIND = [5, 5, 5, 4.6, 4.8, 2.6];             // how much the streets wander in each area. Downtown is the straightest

function addNode(x, y, o) { const n = Object.assign({ id: nodes.length, x, y, e: [] }, o); nodes.push(n); return n; }
function addEdge(a, b, px, py, o) { // px, py: a rough curve. It gets evened out into points RDS apart
  const cum = [0]; for (let i = 1; i < px.length; i++) cum.push(cum[i - 1] + Math.sqrt((px[i] - px[i - 1]) ** 2 + (py[i] - py[i - 1]) ** 2)); const len = cum[cum.length - 1], n = Math.max(2, Math.round(len / RDS)), x = [], y = [], tx = [], ty = [];
  for (let i = 0, k = 0; i <= n; i++) { const s = len * i / n; while (k < cum.length - 2 && cum[k + 1] < s) k++; const t = (s - cum[k]) / (cum[k + 1] - cum[k] || 1); x.push(px[k] + (px[k + 1] - px[k]) * t); y.push(py[k] + (py[k + 1] - py[k]) * t); }
  for (let i = 0; i <= n; i++) { const p = Math.max(0, i - 1), q = Math.min(n, i + 1), dx = x[q] - x[p], dy = y[q] - y[p], l = Math.sqrt(dx * dx + dy * dy) || 1; tx.push(dx / l); ty.push(dy / l); }
  const e = Object.assign({ id: edges.length, a, b, x, y, tx, ty, n, len, ra: 0, rb: 0, cut: 0, gone: 0, blocks: [] }, o); edges.push(e); return e;
}
const smoothstep = (t, a, b) => a + (b - a) * t * t * (3 - 2 * t);
function planRoads() { // where every street goes. It's the same city every time
  const W = PITCH * T, base = i => (MX + 3 + i * PITCH) * T, soft = d => { const L = 5.7 * T, q = Math.abs(d) / L; return d / Math.pow(1 + q * q * q * q, .25); }, bl = (i, j) => i >= 0 && j >= 0 && i < NBX && j < NBY ? [[i, j]] : [];
  for (let j = 0; j < NBY; j++) for (let i = 0; i <= NBX; i++) {
    const river = i === 6 || i === 7, ring = ROUND.has(i + ',' + j), w = WIND[Math.min(5, tierAt(Math.min(i, NBX - 1), j))], jy = ring ? 0 : (hr(i === 7 ? 6 : i, j, 2) * 2 - 1) * w, jx = river || ring ? 0 : (hr(i, j, 1) * 2 - 1) * w;
    nodeOf.set(i + ',' + j, addNode(base(i) + jx * T, base(j) + jy * T, { i, j, ring, rot: river || ring ? 0 : Math.tan((hr(i, j, 3) * 2 - 1) * .34 * w / 5) }));
  }
  const N = (i, j) => nodeOf.get(i + ',' + j), herm = (a, b, m0, m1, t) => (2 * t * t * t - 3 * t * t + 1) * a + (t * t * t - 2 * t * t + t) * m0 + (3 * t * t - 2 * t * t * t) * b + (t * t * t - t * t) * m1;
  for (let j = 0; j < NBY; j++) for (let i = 0; i <= NBX; i++) for (const d of [0, 1]) { // d: 0 = goes right, 1 = goes down
    const A = N(i, j), B = d ? N(i, j + 1) : N(i + 1, j); if (!A || !B) continue; const river = d ? i === 6 || i === 7 : i === 6, w = WIND[Math.min(5, tierAt(Math.min(i, NBX - 1), j))], k = hr(i, j, 5 + d), bump = river || k < .3 ? 0 : (k > .65 ? 1 : -1) * (.5 + hr(i, j, 8 + d) * .5) * w * T, px = [], py = [];
    const a0 = d ? A.x - base(i) : A.y - base(j), b0 = d ? B.x - base(i) : B.y - base(j), l = d ? B.y - A.y : B.x - A.x, s0 = (d ? -1 : 1) * A.rot * l, s1 = (d ? -1 : 1) * B.rot * l;
    for (let q = 0; q <= 120; q++) { const t = q / 120, u = (d ? A.y : A.x) + l * t, v = soft(herm(a0, b0, s0, s1, t) + bump * 16 * t * t * (1 - t) * (1 - t)) + (d ? base(i) : base(j)); px.push(d ? v : u); py.push(d ? u : v); }
    px[0] = A.x; py[0] = A.y; px[120] = B.x; py[120] = B.y; addEdge(A.id, B.id, px, py, { i, j, d, gone: !d && i === 6 && NOBRIDGE.has(j) ? 1 : 0, blocks: d ? [...bl(i - 1, j), ...bl(i, j)] : [...bl(i, j - 1), ...bl(i, j)] });
  }
  const E = (i, j, d) => edges.find(e => e.i === i && e.j === j && e.d === d && !e.gone), keep = new Set();
  for (const [i, j, k] of THRU) { // a road through the block: cut two of its streets where it joins them
    const split = (e, f) => { const m = Math.round(e.n * f), M = addNode(e.x[m], e.y[m], { mid: 1 }), g = (p, q) => [e.x.slice(p, q + 1), e.y.slice(p, q + 1)]; e.gone = 1; for (const [p, q, a, b] of [[0, m, e.a, M.id], [m, e.n, M.id, e.b]]) keep.add(addEdge(a, b, ...g(p, q), { i: e.i, j: e.j, d: e.d, half: 1, blocks: e.blocks }).id); return { M, tx: e.tx[m], ty: e.ty[m] }; };
    const top = k === 'S' ? E(i, j, 0) : E(i, j, 1), bot = E(i, j + 1, 0); if (!top || !bot) continue; const p = split(top, k === 'S' ? .4 : .52), q = split(bot, k === 'S' ? .6 : .46), P0 = p.M, P1 = q.M, l = Math.sqrt((P1.x - P0.x) ** 2 + (P1.y - P0.y) ** 2) * (k === 'S' ? .62 : .6), px = [], py = [];
    const c0 = [P0.x + (k === 'S' ? -p.ty : p.ty) * l, P0.y + (k === 'S' ? p.tx : -p.tx) * l], c1 = [P1.x + q.ty * l, P1.y - q.tx * l]; for (let n = 0; n <= 100; n++) { const t = n / 100, u = 1 - t, f = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; px.push(f(P0.x, c0[0], c1[0], P1.x)); py.push(f(P0.y, c0[1], c1[1], P1.y)); }
    keep.add(addEdge(P0.id, P1.id, px, py, { thru: 1, blocks: [[i, j]] }).id);
  }
  // take some streets out, so not every corner is a crossroads. What's left there is a footpath
  const live = () => edges.filter(e => !e.gone && !e.cut), low = e => Math.min(...e.blocks.map(([a, b]) => tierAt(a, b))), whole = () => { // is every part of town still one piece, with no dead ends?
    for (let t = 0; t <= 5; t++) { const l = live().filter(e => low(e) <= t), deg = new Map(), up = new Map(), root = n => { while (up.get(n) !== n) n = up.get(n); return n; }; for (const e of l) for (const n of [e.a, e.b]) { deg.set(n, (deg.get(n) || 0) + 1); if (!up.has(n)) up.set(n, n); } for (const e of l) up.set(root(e.a), root(e.b)); if (new Set([...up.keys()].map(root)).size > 1) return false; for (const [n, d] of deg) if (d < 2 && !(l.length < live().length)) return false; } return true; };
  const used = {}, pickCut = edges.filter(e => !e.gone && !keep.has(e.id) && e.blocks.length === 2 && !(e.i === 6) && !(e.i === 7 && e.d)).map(e => [hr(e.i, e.j, 20 + e.d), e]).sort((a, b) => a[0] - b[0]);
  for (const [, e] of pickCut) { if (live().length < edges.filter(q => !q.gone).length * .845) break; if (nodes[e.a].ring || nodes[e.b].ring || e.blocks.some(([a, b]) => (used[a + ',' + b] || 0) > 0)) continue; const deg = n => live().filter(q => q.a === n || q.b === n).length; if (deg(e.a) < 3 || deg(e.b) < 3) continue; e.cut = 1; if (!whole()) { e.cut = 0; continue; } for (const [a, b] of e.blocks) used[a + ',' + b] = 1; }
  for (const e of edges) if (!e.gone && !e.cut) { nodes[e.a].e.push(e); nodes[e.b].e.push(e); }
  for (const n of nodes) { // in order around the junction, and how far from the middle each street's own part starts
    const out = e => { const k = Math.min(6, e.n), f = e.a === n.id; return f ? Math.atan2(e.y[k] - e.y[0], e.x[k] - e.x[0]) : Math.atan2(e.y[e.n - k] - e.y[e.n], e.x[e.n - k] - e.x[e.n]); };
    n.arms = n.e.map(e => ({ e, a: out(e), r: 0 })).sort((p, q) => p.a - q.a); const m = n.arms.length;
    n.arms.forEach((p, k) => { const q = n.arms[(k + 1) % m]; p.gap = m < 2 ? 9 : (q.a - p.a + PI2 * 2) % PI2 || PI2; const r = n.ring ? RING + 46 : p.gap < 2.6 ? Math.max(118, WALKW / Math.tan(p.gap / 2) + 36) : 100; p.r = Math.max(p.r, r); q.r = Math.max(q.r, r); }); for (const p of n.arms) { if (p.e.a === n.id) p.e.ra = p.r; else p.e.rb = p.r; }
  }
}

/* ---------- finding your way along them ---------- */
function edgeAt(e, s) { const u = s / e.len * e.n, i = Math.max(0, Math.min(e.n - 1, Math.floor(u))), t = u - i; return { x: e.x[i] + (e.x[i + 1] - e.x[i]) * t, y: e.y[i] + (e.y[i + 1] - e.y[i]) * t, tx: e.tx[i] + (e.tx[i + 1] - e.tx[i]) * t, ty: e.ty[i] + (e.ty[i + 1] - e.ty[i]) * t }; }
function roadP(e, dir, s, off) { const q = edgeAt(e, dir > 0 ? s : e.len - s), tx = q.tx * dir, ty = q.ty * dir; return { x: q.x - ty * off, y: q.y + tx * off, tx, ty }; } // off: to the right of the way you're going
const edgeOpen = e => !e.gone && e.blocks.some(([i, j]) => blockOpen(i, j)), endOf = (e, dir) => nodes[dir > 0 ? e.b : e.a], armR = (e, n) => e.a === n.id ? e.ra : e.rb;
function onRoad(x, y, far = 1e9, any) { // the closest spot on any street
  let best = null, bd = far; for (const e of edges) { if (e.gone || e.cut && !any || !e.bb || x < e.bb[0] - bd || x > e.bb[2] + bd || y < e.bb[1] - bd || y > e.bb[3] + bd) continue; let k = -1, kd = bd * bd; for (let i = 0; i <= e.n; i += 4) { const d = (e.x[i] - x) ** 2 + (e.y[i] - y) ** 2; if (d < kd) { kd = d; k = i; } } if (k < 0) continue; for (let i = Math.max(0, k - 3); i <= Math.min(e.n, k + 3); i++) { const d = (e.x[i] - x) ** 2 + (e.y[i] - y) ** 2; if (d < kd) { kd = d; k = i; } } bd = Math.sqrt(kd); best = { e, k, s: k / e.n * e.len, x: e.x[k], y: e.y[k], tx: e.tx[k], ty: e.ty[k], d: bd }; }
  return best;
}
function turnPath(n, e, dir, f, fdir) { // the line a car takes through a junction, from its lane to the next one
  const p = roadP(e, dir, e.len - armR(e, n), LANE), q = roadP(f, fdir, armR(f, n), LANE), pts = [];
  if (n.ring) { let a = Math.atan2(p.y - n.y, p.x - n.x), b = Math.atan2(q.y - n.y, q.x - n.x), da = ((a - b) % TAU + TAU) % TAU; const r = (RING + ISLE) / 2, m = Math.max(3, Math.round(da * 4)); pts.push(p); for (let k = 0; k <= m; k++) { const t = a - .3 - (da - .6) * k / m; if (da > .7) pts.push({ x: n.x + Math.cos(t) * r, y: n.y + Math.sin(t) * r }); } pts.push(q); }
  else { const l = Math.hypot(q.x - p.x, q.y - p.y), k = e === f ? 90 : l * .4; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, g = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; pts.push({ x: g(p.x, p.x + p.tx * k, q.x - q.tx * k, q.x), y: g(p.y, p.y + p.ty * k, q.y - q.ty * k, q.y) }); } }
  let len = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].s = len; } return { pts, len, bend: Math.abs(angd(Math.atan2(p.ty, p.tx), Math.atan2(q.ty, q.tx))) };
}
function alongPts(t, s) { const l = t.pts; let i = 1; while (i < l.length - 1 && l[i].s < s) i++; const a = l[i - 1], b = l[i], k = (s - a.s) / (b.s - a.s || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }

/* ---------- laying them on the map ---------- */
let owner = null, under = null; // which street a tile belongs to, and what the ground was before the street went on top
function corner(n, k, hw) { // the rounded bit between two streets that meet, as a polygon. hw: how far out from the middle of the road
  const A = n.arms[k], B = n.arms[(k + 1) % n.arms.length], at = (p, s) => roadP(p.e, p.e.a === n.id ? 1 : -1, s, 0);
  if (n.ring) { const R0 = RING + hw - KERB, out = []; for (const s of [-1, 1]) { const p = at(A, R0 + 40), f = Math.asin(hw / R0), px = p.x - p.ty * hw * s, py = p.y + p.tx * hw * s, c = Math.sqrt(R0 * R0 - hw * hw), ang = A.a + s * (f + .24); out.push([[n.x, n.y], [px, py], ...quadPts(px, py, n.x + Math.cos(A.a) * c - Math.sin(A.a) * hw * s, n.y + Math.sin(A.a) * c + Math.cos(A.a) * hw * s, n.x + Math.cos(ang) * R0, n.y + Math.sin(ang) * R0)]); } return out; }
  if (n.arms.length === 2 && A.gap > Math.PI + .2) { const s = 74, p = at(A, s), q = at(B, s), px = p.x - p.ty * hw, py = p.y + p.tx * hw, qx = q.x + q.ty * hw, qy = q.y - q.tx * hw, D = p.tx * q.ty - p.ty * q.tx, t = Math.abs(D) > .12 ? ((qx - px) * q.ty - (qy - py) * q.tx) / D : 0; return [[[n.x, n.y], [px, py], ...quadPts(px, py, t ? px + p.tx * t : (px + qx) / 2, t ? py + p.ty * t : (py + qy) / 2, qx, qy)]]; } // the outside of a bend
  if (A.gap >= 2.6 || n.arms.length < 2) return []; const s = hw / Math.tan(A.gap / 2) + (n.arms.length === 2 ? 70 : 42), p = at(A, Math.min(s, A.e.len * .45)), q = at(B, Math.min(s, B.e.len * .45)), px = p.x - p.ty * hw, py = p.y + p.tx * hw, qx = q.x + q.ty * hw, qy = q.y - q.tx * hw, D = p.tx * q.ty - p.ty * q.tx; let cx = (px + qx) / 2, cy = (py + qy) / 2;
  if (Math.abs(D) > .15) { const t = ((qx - px) * q.ty - (qy - py) * q.tx) / D; if (t < 0 && t > -400) { cx = px + p.tx * t; cy = py + p.ty * t; } } return [[[n.x, n.y], [px, py], ...quadPts(px, py, cx, cy, qx, qy)]];
}
function quadPts(ax, ay, cx, cy, bx, by) { const o = []; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; o.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]); } return o; }
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const blockTile = (x, y) => { const u = x - MX - BO, v = y - MX - BO; if (u < 0 || v < 0) return -1; const i = Math.floor(u / PITCH), j = Math.floor(v / PITCH); return i < NBX && j < NBY && u - i * PITCH < 30 && v - j * PITCH < 30 ? j * NBX + i : -1; }; // -1: a tile between the blocks
function layRoads() { // after the blocks are built: put the streets, sidewalks and everything beside them on the ground
  const N = MW * MH; owner = new Int16Array(N).fill(-1); under = new Uint8Array(N).fill(255); const rd = new Float32Array(N).fill(1e9), kind = new Uint8Array(N), T2 = T / 2; // kind: 1 road, 2 sidewalk
  for (const e of edges) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i <= e.n; i++) { a = Math.min(a, e.x[i]); b = Math.min(b, e.y[i]); c = Math.max(c, e.x[i]); d = Math.max(d, e.y[i]); } e.bb = [a, b, c, d]; }
  for (const e of edges) if (!e.gone) for (let i = 0; i <= e.n; i += 2) { const cx = e.x[i] / T | 0, cy = e.y[i] / T | 0; for (let y = cy - 6; y <= cy + 6; y++) for (let x = cx - 6; x <= cx + 6; x++) { if (!inMap(x, y)) continue; const k = y * MW + x, d = Math.sqrt((x * T + T2 - e.x[i]) ** 2 + (y * T + T2 - e.y[i]) ** 2), w = e.cut ? d + 24 : d; if (w < rd[k]) { rd[k] = w; owner[k] = e.id; } const q = e.cut ? d <= 25 ? 2 : 0 : d <= KERB ? 1 : d <= WALKW ? 2 : 0; if (q && (!kind[k] || q < kind[k])) kind[k] = q; } }
  for (const n of nodes) { if (!n.arms.length) continue; const cx = n.x / T | 0, cy = n.y / T | 0, r = 16, own = n.arms[0].e.id, hit = (l, x, y) => l.some(p => inPoly(p, x, y)), inR = n.arms.flatMap((_, k) => corner(n, k, KERB)), inW = n.arms.flatMap((_, k) => corner(n, k, WALKW));
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (!inMap(x, y)) continue; const k = y * MW + x, X = x * T + T2, Y = y * T + T2, d = Math.hypot(X - n.x, Y - n.y); if (d <= (n.ring ? RING : KERB) || hit(inR, X, Y)) kind[k] = 1; else if (kind[k] !== 1 && (d <= (n.ring ? RING + WALKW - KERB : WALKW) || hit(inW, X, Y))) kind[k] = 2; if (n.ring && d <= ISLE) kind[k] = 3; if (kind[k] && owner[k] < 0) owner[k] = own; } }
  // everything between the blocks belongs to the nearest street
  const Q = new Int32Array(N); let h = 0, t = 0; for (let k = 0; k < N; k++) if (kind[k] && owner[k] >= 0) Q[t++] = k; const got = kind.slice(); while (h < t) { const k = Q[h++], x = k % MW, y = k / MW | 0; for (let q = 0; q < 4; q++) { const u = x + (q === 0) - (q === 1), v = y + (q === 2) - (q === 3), m = v * MW + u; if (!inMap(u, v) || got[m] || blockTile(u, v) >= 0) continue; got[m] = 9; owner[m] = owner[k]; Q[t++] = m; } }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { // the ground of the block on that side carries on up to the sidewalk
    const k = y * MW + x; if (blockTile(x, y) >= 0) { if (kind[k]) clearTile(k, x, y); } else ground[k] = apron(k, x, y);
    if (kind[k]) { under[k] = kind[k] === 3 ? G.GRASS : ground[k]; ground[k] = kind[k] === 1 ? G.ROAD : kind[k] === 2 ? G.WALK : G.GRASS; }
  }
}
function apron(k, x, y) {
  const e = owner[k] >= 0 && edges[owner[k]]; if (!e) return G.WATER; const X = (x + .5) * T, Y = (y + .5) * T; let n = 0, nd = 1e18; for (let i = 0; i <= e.n; i += 2) { const d = (e.x[i] - X) ** 2 + (e.y[i] - Y) ** 2; if (d < nd) { nd = d; n = i; } } if (n + 2 > e.n) n = e.n;
  const by = MX + BO + (NBY - 1) * PITCH; if (y >= by) return ground[k]; // the beach has already been drawn
  if (blockTile(x, MX + BO) === 6) return G.WATER; const right = e.tx[n] * (Y - e.y[n]) - e.ty[n] * (X - e.x[n]) > 0, past = !e.thru && (!e.d && (e.i === 0 && n === 0 && X < e.x[0] || e.i === NBX - 1 && n === e.n && X > e.x[e.n]) || e.d && e.j === 0 && n === 0 && Y < e.y[0]);
  const i = e.thru ? e.blocks[0][0] : e.d ? right ? e.i - 1 : e.i : e.i, j = e.thru ? e.blocks[0][1] : e.d ? e.j : right ? e.j : e.j - 1;
  if (past || i < 0 || j < 0 || i >= NBX) return Math.sqrt(nd) < 150 + Math.sin(x * .23) * 14 + Math.sin(y * .19) * 14 ? G.SAND : G.WATER; // the edge of town
  const c = CITY[j][i], bx = MX + BO + i * PITCH, b0 = MX + BO + j * PITCH; if (c === 'R') return G.WATER; if (c === 'b') return y < by - 2 ? G.SAND : G.WOOD; const m = Math.max(b0, Math.min(b0 + 29, y)) * MW + Math.max(bx, Math.min(bx + 29, x)), g = under[m] !== 255 ? under[m] : ground[m];
  return bmap[m] || g === G.WATER || g === G.CONC || g === G.WOOD || g === G.MARBLE ? [G.LOT, G.SAND, G.LOT, G.GRASS, G.GRASS, G.WALK][Math.min(5, tierAt(i, j))] : g;
}
function clearTile(k, x, y) { if (bmap[k]) return; solid[k] = S.NONE; const t = treeAt.get(k); if (t) { trees.splice(trees.indexOf(t), 1); treeAt.delete(k); } } // a road goes through here now
function clearRoadside() { // nothing left standing in the middle of a new road
  const bad = (x, y) => { const k = (y / T | 0) * MW + (x / T | 0); return under[k] !== 255; };
  for (const l of [props, parkSpots, wrecks]) for (let i = l.length; i--;) if (bad(l[i].x, l[i].y)) l.splice(i, 1);
}
function kerbSpot(e, side, s, off) { const p = roadP(e, side, side > 0 ? s : e.len - s, off); return { x: p.x, y: p.y, a: Math.atan2(p.ty, p.tx) }; } // side 1: right of the street as it runs, -1: left
function sideOf(i, j, where) { const l = edges.filter(e => !e.gone && !e.cut && !e.thru && e.d === 0 && e.i === i && e.j === (where === 'bottom' ? j + 1 : j)); return l.length ? { l, side: where === 'bottom' ? -1 : 1 } : null; } // the street along the top or bottom of a block
function frontage(i, j, where, u, off) { // u: how far along the block, in tiles
  const q = sideOf(i, j, where); if (!q) return null; const X = (MX + BO + i * PITCH + u) * T; let best = null, bd = 60; for (const e of q.l) for (let k = 0; k <= e.n; k += 2) { const s = k / e.n * e.len; if (s < e.ra + 10 || s > e.len - e.rb - 10) continue; const d = Math.abs(e.x[k] - X); if (d < bd) { bd = d; best = kerbSpot(e, q.side, s, off); } } return best;
}
