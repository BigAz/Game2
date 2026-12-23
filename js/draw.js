// REDLINE - how it looks: ground, lighting, line of sight, roofs, sprites, HUD.
'use strict';
const cv = document.getElementById('game'), g = cv.getContext('2d', { alpha: false });
const view = { w: 1280, h: 720, k: 1, s: 1 };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const roofC = mk(2, 2), roofX = roofC.getContext('2d'), darkC = mk(2, 2), darkX = darkC.getContext('2d'), lightC = mk(2, 2), lightX = lightC.getContext('2d');
let vig = null, quality = 1;
function resize() {
  view.w = innerWidth; view.h = innerHeight; view.k = Math.min(devicePixelRatio || 1, Math.sqrt((quality ? 1.6e6 : 7e5) / (view.w * view.h))); view.s = Math.max(view.w / 1280, view.h / 720);
  cv.width = view.w * view.k | 0; cv.height = view.h * view.k | 0; roofC.width = cv.width; roofC.height = cv.height; darkC.width = view.w / 2 | 0; darkC.height = view.h / 2 | 0; lightC.width = view.w / 4 | 0; lightC.height = view.h / 4 | 0;
  vig = mk(view.w / 4, view.h / 4); const x = vig.getContext('2d'), q = x.createRadialGradient(vig.width / 2, vig.height / 2, vig.height * .42, vig.width / 2, vig.height / 2, vig.width * .66); q.addColorStop(0, 'rgba(8,7,10,0)'); q.addColorStop(1, 'rgba(8,7,10,.72)'); x.fillStyle = q; x.fillRect(0, 0, vig.width, vig.height);
}
addEventListener('resize', resize); resize();
const h2 = (x, y, k = 0) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 974711) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = i => clamp(Math.round((n >> i & 255) * f), 0, 255); return `rgb(${c(16)},${c(8)},${c(0)})`; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

/* ---------- textures ---------- */
const grit = mk(256, 256); { const x = grit.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (Math.random() - .5) * 90 | 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); x.globalAlpha = .5; x.filter = 'blur(1px)'; x.drawImage(grit, 0, 0); }
const glow = (r, gr, b, p = 1.8) => { const c = mk(128, 128), x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(${r},${gr},${b},${Math.pow(1 - i / 8, p)})`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return c; };
const GL = { lamp: glow(255, 168, 84), warm: glow(255, 206, 140), white: glow(225, 232, 240), red: glow(255, 50, 40), blue: glow(60, 110, 255), teal: glow(60, 220, 200), pink: glow(255, 80, 140), green: glow(120, 230, 110), fire: glow(255, 140, 50) };
const beam = (r, gr, b) => { const c = mk(256, 160), x = c.getContext('2d'), d = x.createImageData(256, 160); for (let j = 0; j < 160; j++) for (let i = 0; i < 256; i++) { const u = i / 256, v = Math.abs(j - 80) / (10 + u * 66), a = Math.max(0, 1 - v * v) * Math.pow(1 - u, 1.25) * Math.min(1, u * 14 + .2), k = (j * 256 + i) * 4; d.data[k] = r; d.data[k + 1] = gr; d.data[k + 2] = b; d.data[k + 3] = a * 255; } x.putImageData(d, 0, 0); return c; };
const HEADB = beam(255, 232, 190), TORCH = beam(238, 240, 235);

/* ---------- ground, baked in chunks ---------- */
const CS = 16, CRES = 2.5, chunks = new Map(); let chunkTick = 0;
function dirty(x, y) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) chunks.delete(((x + i) / CS | 0) + ',' + ((y + j) / CS | 0)); }
const GCOL = { 0: '#3b4431', 1: '#36373a', 2: '#6a6863', 3: '#4a4a49', 4: '#1d2c33', 5: '#6f664f', 10: '#6b4a31', 11: '#8b887c', 12: '#5b2c2a', 13: '#94908a', 14: '#5e5c57', 15: '#46515d', 16: '#5b646a' };
function bake(cx, cy) {
  const c = mk(CS * T * CRES, CS * T * CRES), x = c.getContext('2d'); x.scale(CRES, CRES); x.translate(-cx * CS * T, -cy * CS * T);
  const X0 = cx * CS - 2, Y0 = cy * CS - 2, X1 = X0 + CS + 4, Y1 = Y0 + CS + 4, at = (a, i, j) => inMap(i, j) ? a[idx(i, j)] : 0;
  const each = f => { for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) if (inMap(i, j)) f(i, j, idx(i, j), i * T, j * T); };
  each((i, j, k, px, py) => {
    const q = ground[k], r = h2(i, j); x.fillStyle = GCOL[q]; x.fillRect(px, py, T + .5, T + .5);
    if (q === G.GRASS) { x.fillStyle = r < .5 ? 'rgba(20,26,14,.22)' : 'rgba(120,120,70,.12)'; x.beginPath(); x.ellipse(px + r * 16, py + h2(i, j, 1) * 16, 9, 6, r * 6, 0, TAU); x.fill(); x.strokeStyle = 'rgba(132,138,84,.3)'; x.lineWidth = .7; for (let n = 0; n < 4; n++) { const a = px + h2(i, j, n + 3) * 16, b = py + h2(i, j, n + 9) * 16; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 1.2, b - 3); x.stroke(); } }
    if (q === G.WALK) { x.strokeStyle = 'rgba(24,22,22,.35)'; x.lineWidth = .8; if (i % 2 === 0) { x.beginPath(); x.moveTo(px, py); x.lineTo(px, py + T); x.stroke(); } if (j % 2 === 0) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + T, py); x.stroke(); } if (r < .12) { x.fillStyle = 'rgba(20,18,18,.25)'; x.beginPath(); x.arc(px + 8, py + 8, 1.6, 0, TAU); x.arc(px + 13, py + 4, 1.1, 0, TAU); x.fill(); } }
    if (q === G.WOOD) { x.fillStyle = `rgba(20,10,4,${.06 + h2(0, j) * .16})`; x.fillRect(px, py, T, 7.6); x.strokeStyle = 'rgba(24,12,6,.5)'; x.lineWidth = .6; x.beginPath(); x.moveTo(px, py + .3); x.lineTo(px + T, py + .3); x.moveTo(px, py + 8); x.lineTo(px + T, py + 8); const s = h2(i, j, 5) * 16; x.moveTo(px + s, py); x.lineTo(px + s, py + 8); x.stroke(); }
    if (q === G.TILE || q === G.MARBLE) { if ((i + j) & 1) { x.fillStyle = q === G.TILE ? 'rgba(38,46,46,.42)' : 'rgba(60,54,50,.22)'; x.fillRect(px, py, T, T); } x.strokeStyle = 'rgba(20,20,20,.25)'; x.lineWidth = .6; x.strokeRect(px, py, T, T); if (q === G.TILE && r < .2) { x.fillStyle = 'rgba(40,30,16,.24)'; x.beginPath(); x.ellipse(px + 8, py + 8, 7, 4, r * 20, 0, TAU); x.fill(); } }
    if (q === G.RED || q === G.BLUE) { x.strokeStyle = 'rgba(255,220,170,.07)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py + 8); x.lineTo(px + 8, py); x.lineTo(px + 16, py + 8); x.lineTo(px + 8, py + 16); x.closePath(); x.stroke(); }
    if (q === G.CONC || q === G.LOT) { if (r < .05) { x.fillStyle = 'rgba(14,13,14,.2)'; x.beginPath(); x.ellipse(px + 8, py + 8, 6 + r * 100, 4 + r * 40, r * 40, 0, TAU); x.fill(); } }
    if (q === G.WATER) { x.strokeStyle = 'rgba(150,180,185,.13)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + r * 6, py + 4 + r * 8); x.quadraticCurveTo(px + 8, py + r * 8, px + 15, py + 5 + r * 8); x.stroke(); }
  });
  // roads: worn paint, kerbs, cracks
  each((i, j, k, px, py) => {
    const q = ground[k]; if (q !== G.ROAD) return; const ru = (i - MX) % PITCH, rv = (j - MX) % PITCH, vert = ru < 6, hor = rv < 6, r = h2(i, j, 2);
    x.fillStyle = `rgba(${r < .5 ? '10,10,12' : '120,120,125'},${.05 + r * .05})`; x.fillRect(px, py, T, T);
    if (!(vert && hor)) {
      const u = vert ? ru : rv, v = vert ? rv : ru; x.fillStyle = 'rgba(196,150,60,.62)';
      if (u === 3 && v >= 8 && v <= 37) { if (vert) { x.fillRect(px - 1.7, py, 1.1, T); x.fillRect(px + .7, py, 1.1, T); } else { x.fillRect(px, py - 1.7, T, 1.1); x.fillRect(px, py + .7, T, 1.1); } }
      if (v === 6 || v === 39) { x.fillStyle = `rgba(205,200,186,${.35 + r * .25})`; if (vert) { x.fillRect(px + 2, py + 2, 4.5, 12); x.fillRect(px + 10, py + 2, 4.5, 12); } else { x.fillRect(px + 2, py + 2, 12, 4.5); x.fillRect(px + 2, py + 10, 12, 4.5); } }
      const tr = u === 1 || u === 4; if (tr) { x.fillStyle = 'rgba(10,10,12,.13)'; x.fillRect(px, py, T, T); }
    }
    if (r > .982) { x.strokeStyle = 'rgba(12,11,13,.6)'; x.lineWidth = .8; x.beginPath(); x.moveTo(px, py + r * 5); x.lineTo(px + 6, py + 7); x.lineTo(px + 11, py + 5); x.lineTo(px + 17, py + 13); x.moveTo(px + 6, py + 7); x.lineTo(px + 4, py + 15); x.stroke(); }
    if (r < .007) { x.fillStyle = '#28282b'; x.beginPath(); x.arc(px + 8, py + 8, 6, 0, TAU); x.fill(); x.strokeStyle = 'rgba(130,125,118,.5)'; x.lineWidth = .9; x.stroke(); x.beginPath(); x.moveTo(px + 4, py + 6); x.lineTo(px + 12, py + 6); x.moveTo(px + 4, py + 10); x.lineTo(px + 12, py + 10); x.stroke(); }
  });
  each((i, j, k, px, py) => { // kerb line and gutter
    if (ground[k] !== G.WALK) return; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(ground, i + a, j + b) === G.ROAD) { const e = (o, w, col) => { x.fillStyle = col; if (a) x.fillRect(a > 0 ? px + T - w + o : px - o, py, w, T); else x.fillRect(px, b > 0 ? py + T - w + o : py - o, T, w); }; e(2.4, 2.4, 'rgba(8,8,10,.5)'); e(0, 2, '#8b8880'); }
  });
  each((i, j, k, px, py) => { // puddles and litter
    const q = ground[k]; if (bmap[k] || (q !== G.ROAD && q !== G.LOT && q !== G.WALK)) return; const r = h2(i, j, 7);
    if (r < .016) { // standing water that picks up the sky
      const w = 15 + r * 1300, hh = 7 + r * 420, blob = (k, dx, dy) => { x.beginPath(); for (let n = 0; n <= 14; n++) { const a = n / 14 * TAU, q = (.8 + h2(n % 14, i, j) * .4) * k; x.lineTo(px + 8 + dx + Math.cos(a) * w * q, py + 8 + dy + Math.sin(a) * hh * q); } x.closePath(); };
      x.save(); x.lineJoin = 'round'; blob(1, 0, 0); x.fillStyle = 'rgba(20,24,30,.35)'; x.fill(); const q = x.createLinearGradient(px, py - hh, px, py + hh); q.addColorStop(0, 'rgba(128,150,170,.42)'); q.addColorStop(.6, 'rgba(66,82,100,.4)'); q.addColorStop(1, 'rgba(40,50,62,.4)'); blob(.88, 0, 0); x.fillStyle = q; x.fill(); x.clip(); x.strokeStyle = 'rgba(215,228,238,.3)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(px + 4, py + 5, w * .5, hh * .35, 0, 3.3, 5.6); x.stroke(); x.restore();
    }
    if (r > .975) { x.save(); x.translate(px + 8, py + 8); x.rotate(r * 900); x.fillStyle = pick2(['#8f8a7c', '#7b6a52', '#6a7478', '#8a3f35'], i + j); x.fillRect(-2.5, -1.8, 5, 3.6); x.restore(); }
  });
  { // parking bays
    x.strokeStyle = 'rgba(190,186,172,.34)'; x.lineWidth = 1; for (const [a, b, w] of world.lots) { if (a > X1 || a + w < X0 || b > Y1 || b + 5 < Y0) continue; for (let n = 0; n <= w; n += 3) { x.beginPath(); x.moveTo((a + n) * T, (b + .3) * T); x.lineTo((a + n) * T, (b + 3.8) * T); x.stroke(); } } }
  x.fillStyle = 'rgba(8,8,12,.34)'; each((i, j, k, px, py) => { const s = solid0[k]; if (s === S.WALL) x.fillRect(px + 3, py + 3, T + (bmap[k] ? 4 : 0), T + 5); else if (s === S.PROP && bmap[k]) x.fillRect(px + 1.5, py + 2, T, T + 1); });
  each((i, j, k, px, py) => { // furniture merges with its neighbours
    const f = furn[k]; if (!f) return; const c0 = String.fromCharCode(f), L = at(furn, i - 1, j) === f, Rr = at(furn, i + 1, j) === f, U = at(furn, i, j - 1) === f, D = at(furn, i, j + 1) === f, m = 1.2;
    const a = px + (L ? 0 : m), b = py + (U ? 0 : m), w = T - (L ? 0 : m) - (Rr ? 0 : m), h = T - (U ? 0 : m) - (D ? 0 : m);
    const col = { c: '#7a5b3c', s: '#574536', b: '#7d8086', t: '#6d4a2e', o: '#5a3f3a', k: '#8f9290', d: '#5f4a37', p: '#3c4431' }[c0]; x.fillStyle = col; x.fillRect(a, b, w, h); x.fillStyle = 'rgba(255,240,210,.14)'; if (!U) x.fillRect(a, b, w, 1.4); if (!L) x.fillRect(a, b, 1.2, h); x.fillStyle = 'rgba(0,0,0,.3)'; if (!D) x.fillRect(a, b + h - 1.6, w, 1.6); if (!Rr) x.fillRect(a + w - 1.2, b, 1.2, h);
    if (c0 === 's') for (let n = 0; n < 4; n++) { x.fillStyle = pick2(['#8a3f35', '#b08a3f', '#4f7378', '#8f8a7c', '#5f7a4b', '#a5643a'], (h2(i, j, n) * 99) | 0); x.fillRect(px + 1.8 + n * 3.4, py + 3, 2.7, 4); x.fillRect(px + 1.8 + n * 3.4, py + 9.4, 2.7, 4); }
    if (c0 === 'b') { if (!U) { x.fillStyle = '#c9c4b6'; rr(x, px + 2, py + 2.5, 12, 6, 2); x.fill(); } else { x.fillStyle = 'rgba(70,40,40,.45)'; x.fillRect(a, py + 2, w, h - 2); } }
    if (c0 === 'o') { x.fillStyle = 'rgba(255,225,200,.1)'; rr(x, px + 2, py + 2, 12, 12, 3); x.fill(); }
    if (c0 === 'k' && h2(i, j) < .4) { x.strokeStyle = '#3a3c3d'; x.lineWidth = 1.2; x.beginPath(); x.arc(px + 5, py + 5, 2.4, 0, TAU); x.moveTo(px + 13.4, py + 11); x.arc(px + 11, py + 11, 2.4, 0, TAU); x.stroke(); }
    if (c0 === 'p') { x.fillStyle = '#4c5b36'; for (let n = 0; n < 7; n++) { x.beginPath(); x.ellipse(px + 8 + Math.cos(n * .9) * 4.5, py + 8 + Math.sin(n * .9) * 4.5, 5, 2.4, n * .9, 0, TAU); x.fill(); } }
    if (c0 === 't' && h2(i, j) < .35) { x.fillStyle = '#b7b1a2'; x.beginPath(); x.arc(px + 8, py + 8, 3.4, 0, TAU); x.fill(); }
    if (c0 === 'd' && h2(i, j) < .6) { x.fillStyle = '#b5b0a0'; x.fillRect(px + 4, py + 4, 5, 6.5); }
  });
  each((i, j, k, px, py) => {
    const s = solid0[k]; if (s === S.WALL) { const b = buildings[bmap[k]]; x.fillStyle = b && b.tower ? shade(b.roof, .8) : '#a49a88'; x.fillRect(px, py, T + .3, T + .3); x.fillStyle = 'rgba(30,24,20,.5)'; const n = (a, b2) => at(solid0, i + a, j + b2) === S.WALL; if (!n(0, 1)) x.fillRect(px, py + T - 3, T, 3); if (!n(1, 0)) x.fillRect(px + T - 1.6, py, 1.6, T); x.fillStyle = 'rgba(255,248,230,.2)'; if (!n(0, -1)) x.fillRect(px, py, T, 1.4); if (!n(-1, 0)) x.fillRect(px, py, 1.4, T); }
    if (solid[k] === S.FENCE) { x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; const hz = at(solid, i - 1, j) === S.FENCE || at(solid, i + 1, j) === S.FENCE, line = (o, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); if (hz) { x.moveTo(px, py + 8 + o); x.lineTo(px + T, py + 8 + o); } else { x.moveTo(px + 8 + o, py); x.lineTo(px + 8 + o, py + T); } x.stroke(); }; line(3, 'rgba(0,0,0,.35)', 2); line(0, '#8d8f8c', 1.3); x.fillStyle = '#a4a5a0'; if ((i + j) % 2 === 0) { x.beginPath(); x.arc(px + 8, py + 8, 1.9, 0, TAU); x.fill(); } }
  });
  x.globalCompositeOperation = 'overlay'; x.globalAlpha = .34; x.drawImage(grit, cx * CS * T, cy * CS * T); x.globalAlpha = .2; x.drawImage(grit, 0, 0, 40, 40, cx * CS * T, cy * CS * T, 256, 256);
  return c;
}
const pick2 = (a, n) => a[n % a.length];
function drawGround(x0, y0, x1, y1) {
  chunkTick++; const a = Math.floor(x0 / 256), b = Math.floor(y0 / 256), c = Math.floor(x1 / 256), d = Math.floor(y1 / 256); let made = 0;
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) { const k = i + ',' + j; let q = chunks.get(k); if (!q) { q = { c: bake(i, j) }; chunks.set(k, q); made++; } q.t = chunkTick; g.drawImage(q.c, i * 256, j * 256, 256.4, 256.4); }
  if (!made) { const ax = P.car ? P.car.vx : P.vx || 0, ay = P.car ? P.car.vy : P.vy || 0, i = Math.floor((cam.x + Math.sign(ax) * ((x1 - x0) / 2 + 128)) / 256), j = Math.floor((cam.y + Math.sign(ay) * ((y1 - y0) / 2 + 128)) / 256); for (const k of [[i, Math.floor(cam.y / 256)], [Math.floor(cam.x / 256), j], [i, j]]) if (!chunks.has(k + '')) { chunks.set(k + '', { c: bake(k[0], k[1]), t: chunkTick }); break; } }
  if (chunks.size > 46) { let o = null, ot = 1e12; for (const [k, q] of chunks) if (q.t < ot) { ot = q.t; o = k; } chunks.delete(o); }
}

/* ---------- roofs with height ---------- */
const SIGNC = { 'Second Chance Pawn': 'red', 'Zippy Mart': 'teal', 'Lucky Liquor': 'green', 'Loud & Clear Guns': 'red', "Hank's Hardware": 'lamp' };
const signOf = b => b.name && !b.tower && b.plan !== 'mansion' && !b.home ? (SIGNC[b.name] || pick2(['pink', 'teal', 'lamp', 'blue'], b.id)) : null;
const SIGNHEX = { red: '#ff6a58', teal: '#7ff0dc', green: '#b5f29a', lamp: '#ffc98a', pink: '#ff9dbf', blue: '#a5c2ff' };
const litB = b => b.tower ? 0 : /house/.test(b.plan) ? h2(b.id, 4) < .6 : 1;
function roofOf(b) {
  if (b.rc) return b.rc; const w = b.w * T, h = b.h * T, c = mk(w * 1.8, h * 1.8), x = c.getContext('2d'); x.scale(1.8, 1.8);
  x.fillStyle = b.roof; x.fillRect(0, 0, w, h);
  if (/house|mansion/.test(b.plan)) { // pitched shingles
    const v = w >= h, m = v ? h / 2 : w / 2; x.fillStyle = 'rgba(0,0,0,.24)'; if (v) x.fillRect(0, m, w, m); else x.fillRect(m, 0, m, h); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 1; for (let i = 5; i < (v ? h : w); i += 6) { x.beginPath(); if (v) { x.moveTo(0, i); x.lineTo(w, i); } else { x.moveTo(i, 0); x.lineTo(i, h); } x.stroke(); } x.strokeStyle = 'rgba(255,235,210,.22)'; x.lineWidth = 2.5; x.beginPath(); if (v) { x.moveTo(0, m); x.lineTo(w, m); } else { x.moveTo(m, 0); x.lineTo(m, h); } x.stroke();
    x.fillStyle = '#4a3a34'; x.fillRect(w * .7, h * .22, 16, 14); x.fillStyle = '#171315'; x.fillRect(w * .7 + 3, h * .22 + 3, 10, 8);
  } else { // flat tar roof with units, vents and stains
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(${i % 2 ? '0,0,0' : '255,240,220'},${i % 2 ? .1 : .035})`; x.beginPath(); x.ellipse(h2(b.id, i) * w, h2(b.id, i, 1) * h, 14 + h2(b.id, i, 2) * 40, 8 + h2(b.id, i, 3) * 22, h2(b.id, i, 4) * 3, 0, TAU); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 1; for (let i = 48; i < w; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    const n = 2 + (w * h / 26000 | 0); for (let i = 0; i < n; i++) { const a = 16 + h2(b.id, i, 11) * (w - 64), d = 16 + h2(b.id, i, 12) * (h * .55), t = h2(b.id, i, 13); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(a + 5, d + 6, 28, 22); x.fillStyle = '#7f8482'; x.fillRect(a, d, 28, 22); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(a, d, 28, 2); if (t < .55) { x.fillStyle = '#34383a'; x.beginPath(); x.arc(a + 14, d + 11, 8.5, 0, TAU); x.fill(); x.strokeStyle = '#8f9492'; x.lineWidth = 1.4; for (let q = 0; q < 3; q++) { x.beginPath(); x.moveTo(a + 14 + Math.cos(q * 1.05) * 8, d + 11 + Math.sin(q * 1.05) * 8); x.lineTo(a + 14 - Math.cos(q * 1.05) * 8, d + 11 - Math.sin(q * 1.05) * 8); x.stroke(); } } else { x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1.2; for (let q = 4; q < 20; q += 3.4) { x.beginPath(); x.moveTo(a + 3, d + q); x.lineTo(a + 25, d + q); x.stroke(); } } }
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 9; x.strokeRect(5, 5, w - 10, h - 10); x.strokeStyle = shade(b.roof, 1.28); x.lineWidth = 5; x.strokeRect(2.5, 2.5, w - 5, h - 5);
  }
  const s = signOf(b), nm = b.name.toUpperCase();
  if (s) { let fs = 25; x.font = `800 italic ${fs}px "Saira Condensed","Arial Narrow",sans-serif`; while (x.measureText(nm).width > w - 34 && fs > 9) { fs--; x.font = `800 italic ${fs}px "Saira Condensed","Arial Narrow",sans-serif`; } const tw = x.measureText(nm).width; b.sr = [w / 2 - tw / 2 - 20, (b.flip ? 14 : h - 14 - fs - 8) - 9, tw + 40, fs + 26]; const ty = b.flip ? 14 : h - 14 - fs - 8; x.fillStyle = '#17161a'; x.fillRect(w / 2 - tw / 2 - 9, ty, tw + 18, fs + 8); x.strokeStyle = SIGNHEX[s]; x.lineWidth = 1.4; x.strokeRect(w / 2 - tw / 2 - 7, ty + 2, tw + 14, fs + 4); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = SIGNHEX[s]; x.shadowBlur = 12; x.fillStyle = SIGNHEX[s]; x.fillText(nm, w / 2, ty + fs / 2 + 5); x.fillText(nm, w / 2, ty + fs / 2 + 5); x.shadowBlur = 0; }
  else if (b.name) { x.font = '700 22px "Saira Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(225,215,195,.5)'; x.fillText(nm, w / 2, h / 2 + 8); }
  x.globalCompositeOperation = 'overlay'; x.globalAlpha = .3; for (let i = 0; i < w; i += 256) for (let j = 0; j < h; j += 256) x.drawImage(grit, i, j);
  return b.rc = c;
}
const HF = b => b.tower ? .16 + h2(b.id, 9) * .16 : /house/.test(b.plan) ? .085 : .11;
function drawRoofs(X, x0, y0, x1, y1, night) {
  const list = []; for (const b of buildings) { if (!b) continue; const a = b.x * T, c = b.y * T; if (a > x1 || c > y1 || a + b.w * T < x0 || c + b.h * T < y0) continue; list.push(b); }
  const dist = b => { const a = clamp(cam.x, b.x * T, (b.x + b.w) * T) - cam.x, c = clamp(cam.y, b.y * T, (b.y + b.h) * T) - cam.y; return a * a + c * c; }; list.sort((a, b) => dist(b) - dist(a));
  for (const b of list) {
    const s = 1 + HF(b), a0 = b.x * T, b0 = b.y * T, a1 = a0 + b.w * T, b1 = b0 + b.h * T, u = v => cam.x + (v - cam.x) * s, w = v => cam.y + (v - cam.y) * s, A0 = u(a0), A1 = u(a1), B0 = w(b0), B1 = w(b1), lit = litB(b);
    const face = (p, q, P0, Q0, vert, sh, out) => { // p,q = base edge ends; P0,Q0 = roof edge ends
      X.fillStyle = shade(b.roof, sh); X.beginPath(); X.moveTo(...p); X.lineTo(...q); X.lineTo(...Q0); X.lineTo(...P0); X.fill();
      const n = vert ? b.h : b.w, pt = (t, z) => [lerp(lerp(p[0], q[0], t), lerp(P0[0], Q0[0], t), z), lerp(lerp(p[1], q[1], t), lerp(P0[1], Q0[1], t), z)], quad = (t0, t1, z0, z1) => { const m = pt(t0, z0), e = pt(t1, z0), r = pt(t1, z1), o = pt(t0, z1); X.moveTo(...m); X.lineTo(...e); X.lineTo(...r); X.lineTo(...o); X.closePath(); };
      if (b.tower) { const fl = Math.round(HF(b) * 22); for (const on of [0, 1]) { X.beginPath(); for (let i = 1; i + 1.6 < n; i += 2.4) for (let f = 0; f < fl; f++) if ((h2(b.id * 7 + out, i * 10 | 0, f) < .26 ? 1 : 0) === on) quad(i / n, (i + 1.4) / n, (f + .3) / fl, (f + .78) / fl); X.fillStyle = on ? (night > .4 ? 'rgba(255,205,130,.95)' : 'rgba(200,190,160,.5)') : 'rgba(16,20,28,.6)'; X.fill(); } }
      else { X.beginPath(); let dq = []; for (let i = 0; i < n; i++) { const k = vert ? idx(out > 0 ? b.x + b.w - 1 : b.x, b.y + i) : idx(b.x + i, out > 0 ? b.y + b.h - 1 : b.y), sd = solid0[k]; if (sd === S.GLASS) quad(i / n, (i + 1) / n, .12, .72); else if (sd === S.DOOR) dq.push(i); } X.fillStyle = lit ? 'rgba(255,205,130,.85)' : 'rgba(30,40,52,.85)'; X.fill(); X.beginPath(); for (const i of dq) quad(i / n, (i + 1) / n, 0, .74); X.fillStyle = '#2b2220'; X.fill(); }
    };
    if (A0 > a0) face([a0, b0], [a0, b1], [A0, B0], [A0, B1], 1, .62, -1); if (A1 < a1) face([a1, b0], [a1, b1], [A1, B0], [A1, B1], 1, .5, 1);
    if (B0 > b0) face([a0, b0], [a1, b0], [A0, B0], [A1, B0], 0, .7, -1); if (B1 < b1) face([a0, b1], [a1, b1], [A0, B1], [A1, B1], 0, .56, 1);
    X.drawImage(roofOf(b), A0, B0, A1 - A0, B1 - B0);
  }
}

/* ---------- what you can see ---------- */
let poly = [];
function sight(ex, ey, x0, y0, x1, y1) {
  const a0 = clamp(x0 / T | 0, 1, MW - 2), b0 = clamp(y0 / T | 0, 1, MH - 2), a1 = clamp(x1 / T | 0, 1, MW - 2), b1 = clamp(y1 / T | 0, 1, MH - 2), ang = [], max = hyp(x1 - x0, y1 - y0);
  const add = (x, y) => { const a = Math.atan2(y - ey, x - ex); ang.push(a - .0004, a, a + .0004); }; for (let i = -16; i < 16; i++) ang.push(i * Math.PI / 16);
  for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) { const k = idx(x, y), a = isOpaque(solid[k - MW - 1]), b = isOpaque(solid[k - MW]), c = isOpaque(solid[k - 1]), d = isOpaque(solid[k]), n = a + b + c + d; if (n === 1 || n === 3 || (n === 2 && a === d)) add(x * T, y * T); }
  ang.sort((a, b) => a - b); poly = []; let last = -9; for (const a of ang) { if (a - last < 1e-5) continue; last = a; const dx = Math.cos(a), dy = Math.sin(a), d = ray(ex, ey, dx, dy, max, isOpaque); poly.push(ex + dx * d, ey + dy * d); }
}
const polyPath = c => { c.beginPath(); c.moveTo(poly[0], poly[1]); for (let i = 2; i < poly.length; i += 2) c.lineTo(poly[i], poly[i + 1]); c.closePath(); };

/* ---------- sprites ---------- */
function person(c, p, o = {}) {
  c.save(); c.translate(p.x, p.y);
  if (p.dead) { c.rotate(p.a); c.scale(1 + p.fall * .5, 1); }
  c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(1.5, 2.5, 8, 6.5, 0, 0, TAU); c.fill(); if (!p.dead) c.rotate(p.a);
  const sw = Math.sin(p.walk * .13), mv = o.moving ? 1 : 0, sh = p.flash > 0 && !p.player ? '#e9d9c8' : p.shirt, dk = p.flash > 0 && !p.player ? '#c9a99a' : shade(p.shirt, .66);
  c.fillStyle = '#1d1b1c'; c.beginPath(); c.ellipse(sw * 5 * mv, -3.2, 4.3, 2.3, 0, 0, TAU); c.ellipse(-sw * 5 * mv, 3.2, 4.3, 2.3, 0, 0, TAU); c.fill();
  const gun = p.dead ? null : p.player ? (P.car ? null : P.gun) : p.gun, up = p.st === 'up' && !p.dead;
  c.lineCap = 'round'; c.lineWidth = 4.4; c.strokeStyle = dk; c.beginPath(); // arms
  let hands;
  if (up) { c.moveTo(0, -6.5); c.lineTo(6, -8.5); c.moveTo(0, 6.5); c.lineTo(6, 8.5); hands = [[7, -8.8], [7, 8.8]]; }
  else if (gun && gun !== 'fists') { const lng = gun !== 'pistol'; c.moveTo(0, -6); c.lineTo(lng ? 11 : 9, -1); c.moveTo(0, 6); c.lineTo(lng ? 6 : 9, 1.6); hands = [[lng ? 11.5 : 9.6, -.8], [lng ? 6.6 : 9.6, 1.6]]; }
  else { const pu = p.player ? P.swing : 0, k = sw * 3.4 * mv; c.moveTo(0, -6.5); c.lineTo(3 + k, -7.4); c.moveTo(0, 6.5); c.lineTo(3 - k + pu * 9, 7.4 - pu * 5); hands = [[3.8 + k, -7.5], [3.8 - k + pu * 10, 7.5 - pu * 5.5]]; }
  c.stroke(); if (p.player && st.tools.crowbar && P.gun === 'fists') { c.strokeStyle = '#7e2620'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(hands[1][0] - 2, hands[1][1]); c.lineTo(hands[1][0] + 10, hands[1][1] - 3); c.stroke(); }
  if (gun && gun !== 'fists') { const L = { pistol: 6, smg: 9, shotgun: 15, rifle: 16 }[gun], s0 = gun === 'pistol' ? 9 : 5; c.fillStyle = '#121214'; c.fillRect(s0, -.9, L + 1, 2.2); if (gun === 'shotgun') { c.fillStyle = '#5c3b22'; c.fillRect(s0 - 1, -1.2, 5, 2.8); c.fillRect(s0 + 7, -1.3, 4, 3); } if (gun === 'smg' || gun === 'rifle') { c.fillRect(s0 + 3, .5, 2.4, 4); } c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(s0 + 2, -.8, L - 2, .6); }
  c.fillStyle = p.skin; for (const h of hands) { c.beginPath(); c.arc(h[0], h[1], 2, 0, TAU); c.fill(); }
  c.fillStyle = sh; c.beginPath(); c.ellipse(-.4, 0, 4.9, 8.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(-2.4, 0, 2.7, 7.4, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .7; c.beginPath(); c.ellipse(-.4, 0, 4.9, 8.6, 0, 0, TAU); c.stroke();
  if (p.player) { c.fillStyle = '#8c2a24'; c.fillRect(-1.2, -8, 2, 16); } if (p.kind === 'cop') { c.fillStyle = '#c9b36a'; c.beginPath(); c.arc(2.6, -4, 1.1, 0, TAU); c.fill(); if (p.swat) { c.fillStyle = '#0e1013'; rr(c, -3.6, -5, 6.6, 10, 1.6); c.fill(); } }
  c.fillStyle = p.skin; c.beginPath(); c.ellipse(.9, 0, 4.4, 4, 0, 0, TAU); c.fill(); c.fillStyle = p.cap || (p.hood ? dk : p.hair); c.beginPath(); c.ellipse(p.hood ? -.2 : -.5, 0, p.hood ? 4.7 : 4.1, 4.4, 0, 0, TAU); c.fill(); if (p.cap) { c.beginPath(); c.ellipse(3.3, 0, 2.7, 3.3, 0, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(-1.4, -1.4, 1.8, 1.4, 0, 0, TAU); c.fill();
  if (p.umb && !p.dead && p.st === 'idle') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(2, 3, 12.5, 0, TAU); c.fill(); c.fillStyle = p.umb; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); } c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .7; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); } c.stroke(); }
  c.restore();
}
const carCache = new Map();
function carSprite(c) {
  const key = c.type + (c.boom ? 'x' : c.col) + (c.dent * 3 | 0); if (carCache.has(key)) return carCache.get(key); const L = c.L, W = c.W, q = mk((L + 8) * 4, (W + 8) * 4), x = q.getContext('2d'), burnt = c.boom, col = burnt ? '#1c1a1a' : c.col; x.scale(4, 4); x.translate(L / 2 + 4, W / 2 + 4);
  const hl = L / 2, hw = W / 2, van = c.type === 'van', pu = c.type === 'pickup', sp = c.type === 'sport', body = () => { x.beginPath(); x.moveTo(-hl + 2, -hw + .8); x.quadraticCurveTo(0, -hw - .5, hl - 6, -hw + .6); x.quadraticCurveTo(hl, -hw + 1.6, hl, -hw * (sp ? .35 : .5)); x.lineTo(hl, hw * (sp ? .35 : .5)); x.quadraticCurveTo(hl, hw - 1.6, hl - 6, hw - .6); x.quadraticCurveTo(0, hw + .5, -hl + 2, hw - .8); x.quadraticCurveTo(-hl, hw - 1.4, -hl, hw - 4); x.lineTo(-hl, -hw + 4); x.quadraticCurveTo(-hl, -hw + 1.4, -hl + 2, -hw + .8); x.closePath(); };
  x.fillStyle = '#0f0f11'; for (const a of [-hl * .6, hl * .58]) for (const b of [-hw + .1, hw - 2.3]) x.fillRect(a - 4, b, 8, 2.2);
  body(); const gr = x.createLinearGradient(0, -hw, 0, hw); gr.addColorStop(0, shade(col, 1.45)); gr.addColorStop(.18, shade(col, 1.08)); gr.addColorStop(.75, shade(col, .92)); gr.addColorStop(1, shade(col, .55)); x.fillStyle = gr; x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = .7; x.stroke();
  const r0 = van ? -hl + 3 : pu ? -2 : -hl * .52, r1 = van ? hl - 14 : sp ? hl * .12 : hl * .2, wf = van ? hl - 7 : hl * .44, rb = van ? -hl + 1.4 : pu ? -5.5 : -hl * .74;
  x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = .6; x.beginPath(); x.moveTo(wf + 1, -hw * .62); x.lineTo(hl - 2.5, -hw * .5); x.moveTo(wf + 1, hw * .62); x.lineTo(hl - 2.5, hw * .5); x.stroke(); x.fillStyle = 'rgba(255,255,255,.09)'; x.fillRect(wf + 1, -hw * .5, hl - wf - 4, hw * .45);
  const glass = burnt ? '#0b0a0a' : '#141b22'; x.fillStyle = glass; rr(x, rb, -hw + 2.1, wf - rb, W - 4.2, 3.4); x.fill();
  if (!burnt) { x.fillStyle = 'rgba(150,185,205,.34)'; x.beginPath(); x.moveTo(r1 + 1, -hw + 4); x.lineTo(wf - .8, -hw + 3); x.lineTo(wf - 2, 0); x.lineTo(r1 + 1, 0); x.fill(); }
  const rg = x.createLinearGradient(0, -hw, 0, hw); rg.addColorStop(0, shade(col, 1.3)); rg.addColorStop(1, shade(col, .78)); x.fillStyle = rg; rr(x, r0, -hw + 3.5, r1 - r0, W - 7, 2.4); x.fill();
  if (pu) { x.fillStyle = '#1e1c1c'; x.fillRect(-hl + 2.4, -hw + 2.6, hl - 9.4, W - 5.2); x.strokeStyle = 'rgba(255,255,255,.1)'; for (let i = -hw + 5; i < hw - 3; i += 2.6) { x.beginPath(); x.moveTo(-hl + 3, i); x.lineTo(-7.6, i); x.stroke(); } }
  if (sp && !burnt) { x.fillStyle = 'rgba(235,225,205,.7)'; x.fillRect(-hl + 1, -2.6, r0 + hl - 1, 1.8); x.fillRect(-hl + 1, .8, r0 + hl - 1, 1.8); x.fillRect(r0, -2.6, r1 - r0, 1.8); x.fillRect(r0, .8, r1 - r0, 1.8); x.fillRect(wf + .5, -2.6, hl - wf - 1.6, 1.8); x.fillRect(wf + .5, .8, hl - wf - 1.6, 1.8); }
  if (c.type === 'police' && !burnt) { x.fillStyle = '#c9cdd0'; rr(x, r0, -hw + 3.5, r1 - r0, W - 7, 2.4); x.fill(); x.fillStyle = '#c9cdd0'; x.fillRect(-7, -hw + .6, 12, 1.8); x.fillRect(-7, hw - 2.4, 12, 1.8); x.fillStyle = '#101114'; x.fillRect(-3.4, -hw + 4, 4, W - 8); x.fillStyle = '#a02020'; x.fillRect(-2.8, -hw + 4.4, 2.8, W / 2 - 5); x.fillStyle = '#2b46b8'; x.fillRect(-2.8, .6, 2.8, W / 2 - 5); }
  if (!burnt) { x.fillStyle = '#fff2cf'; rr(x, hl - 2.6, -hw + 2.2, 2, 4, 1); x.fill(); rr(x, hl - 2.6, hw - 6.2, 2, 4, 1); x.fill(); x.fillStyle = '#a3211c'; x.fillRect(-hl + .5, -hw + 2.2, 1.6, 4.4); x.fillRect(-hl + .5, hw - 6.6, 1.6, 4.4); }
  x.save(); body(); x.clip(); x.fillStyle = 'rgba(60,42,26,.26)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse((h2(i, 3, L) - .5) * L, (h2(i, 5, L) - .5 > 0 ? 1 : -1) * hw * .86, 3 + h2(i, 6) * 4, 1.6, 0, 0, TAU); x.fill(); } const dn = (c.dent * 3 | 0) * 5; x.strokeStyle = 'rgba(12,10,10,.6)'; x.lineWidth = .8; for (let i = 0; i < dn; i++) { const a = (h2(i, 9) - .5) * L, b = (h2(i, 8) - .5) * W; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 3, b + 1.5); x.lineTo(a + 1, b + 3.4); x.stroke(); } x.globalCompositeOperation = 'overlay'; x.globalAlpha = .4; x.drawImage(grit, 0, 0, 120, 60, -hl, -hw, L, W); x.restore();
  carCache.set(key, q); return q;
}
function drawCar(c) { g.save(); g.translate(c.x, c.y); g.save(); g.translate(2.5, 3.5); g.rotate(c.a); g.fillStyle = 'rgba(0,0,0,.42)'; rr(g, -c.L / 2, -c.W / 2, c.L, c.W, 5); g.fill(); g.restore(); g.rotate(c.a); if (c.steer && !c.boom) { g.fillStyle = '#0c0c0e'; for (const s of [-1, 1]) { g.save(); g.translate(c.L * .29, s * (c.W / 2 - 1.2)); g.rotate(c.steer * .4); g.fillRect(-4, -1.5, 8, 3); g.restore(); } } g.drawImage(carSprite(c), -c.L / 2 - 4, -c.W / 2 - 4, c.L + 8, c.W + 8); g.restore(); }
const treeC = [0, 1, 2].map(n => { const c = mk(160, 160), x = c.getContext('2d'); x.translate(80, 80); for (let r = 0; r < 4; r++) for (let i = 0; i < 26 - r * 5; i++) { const a = h2(i, r, n) * TAU, d = Math.sqrt(h2(i, r, n + 5)) * (66 - r * 14); x.fillStyle = ['#1c2417', '#28321e', '#364227', '#455231'][r]; x.beginPath(); x.ellipse(Math.cos(a) * d - r * 3, Math.sin(a) * d - r * 4, 13 - r * 2, 9 - r, a, 0, TAU); x.fill(); } return c; });
function drawObj(o) {
  const x = o.x, y = o.y; g.save(); g.translate(x, y);
  const box = (w, h, c) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-w / 2 + 1.5, -h / 2 + 2, w, h); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,245,220,.18)'; g.fillRect(-w / 2, -h / 2, w, 1.3); };
  if (o.t === 'C') { box(16, 16, '#4a3a2c'); g.fillStyle = o.got || o.cracked ? '#23282b' : '#8fb4bb'; g.fillRect(-6.4, -6.4, 12.8, 12.8); if (!o.got) { for (let i = 0; i < 4; i++) { g.fillStyle = ['#f0cf72', '#e8e4d8', '#d9785e', '#f0cf72'][i]; g.beginPath(); g.arc(-3.4 + (i % 2) * 6.6, -3 + (i >> 1) * 6, 1.5, 0, TAU); g.fill(); } } if (!o.got && !o.cracked) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-5, 1); g.lineTo(1, -5); g.stroke(); } if (o.got || o.cracked) { g.strokeStyle = 'rgba(200,225,230,.6)'; g.lineWidth = .7; g.beginPath(); g.moveTo(-6, -2); g.lineTo(-1, 1); g.lineTo(2, -6); g.moveTo(-1, 1); g.lineTo(5, 5); g.stroke(); } }
  else if (o.t === 'R') { box(16, 16, '#7a5b3c'); box(11, 9, '#2a2c2f'); g.fillStyle = o.got ? '#111' : '#8fd0a0'; g.fillRect(-4, -3, 6, 2.4); if (o.got) { g.fillStyle = '#4b4e50'; g.fillRect(-5, 4, 10, 4); } }
  else if (o.t === 'S') { box(14, 14, '#3e4448'); g.strokeStyle = '#8d979c'; g.lineWidth = 1.2; g.strokeRect(-5, -5, 10, 10); g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.stroke(); if (o.got) { g.fillStyle = '#0b0c0d'; g.fillRect(-4.6, -4.6, 9.2, 9.2); } }
  else if (o.t === 'l') { box(16, 14, '#5f4a37'); if (!o.got) { g.fillStyle = '#24272b'; g.fillRect(-5, -4.6, 10, 5); g.fillStyle = '#8fb8cf'; g.fillRect(-4.2, -4, 8.4, 3.4); g.fillStyle = '#51565b'; g.fillRect(-5, .6, 10, 4.4); } }
  else if (o.t === 'T') { box(16, 8, '#4d3b2c'); if (!o.got) { g.fillStyle = '#0f1114'; g.fillRect(-7.4, -2, 14.8, 3); g.fillStyle = '#6fa0c4'; g.fillRect(-6.6, .4, 13.2, .9); } }
  else if (o.t === 'j') { box(14, 11, '#6d4a2e'); g.fillStyle = '#c9a25a'; g.fillRect(-1, 2.6, 2, 1.2); if (!o.got) { g.fillStyle = '#8c2a3a'; g.fillRect(-4, -3.4, 6, 4); } }
  else if (o.t === 'm') { if (!o.got) { box(14, 14, '#80613c'); g.strokeStyle = 'rgba(30,18,8,.6)'; g.lineWidth = 1; g.strokeRect(-5.4, -5.4, 10.8, 10.8); g.beginPath(); g.moveTo(-5, -5); g.lineTo(5, 5); g.stroke(); } else { g.fillStyle = 'rgba(60,45,28,.6)'; g.fillRect(-6, -6, 12, 3); } }
  else if (o.t === 'P') { box(15, 11, '#a58a4d'); g.fillStyle = o.got ? '#2a2622' : pick2(['#40606b', '#7c4236', '#5c6a3e'], x | 0); g.fillRect(-5.6, -3.6, 11.2, 7.2); }
  else if (o.t === 'X') { box(20, 14, '#46362a'); if (!o.got) { const j = JOBS.find(q => q.id === buildings[o.b].job); g.fillStyle = j ? '#c0352b' : '#c9b26a'; g.fillRect(-6, -4, 12, 8); g.fillStyle = '#f1dfb4'; g.fillRect(-1.4, -4, 2.8, 8); } }
  g.restore();
}

/* ---------- the frame ---------- */
let indoor = 0, blink = 0;
const nightNow = () => { const h = st.clock; return h < 5.5 || h > 19.5 ? 1 : h < 7.5 ? 1 - (h - 5.5) / 2 : h > 17.5 ? (h - 17.5) / 2 : 0; };
const jailWet = () => 1;
function frame(dt) {
  const car = P.car, zt = (car ? 1.62 - clamp(hyp(car.vx, car.vy) / 340, 0, 1) * .36 : lerp(2.35, 2.75, indoor)) * view.s * (mode === 'title' ? .62 : 1); cam.z = lerp(cam.z, zt, 1 - Math.exp(-dt * 3));
  if (mode !== 'title') { const lead = car ? .32 : 0, mx = car ? 0 : (mouse.x - view.w / 2) / cam.z * .22, my = car ? 0 : (mouse.y - view.h / 2) / cam.z * .22, k = 1 - Math.exp(-dt * 7); cam.x = lerp(cam.x, P.x + (P.vx || 0) * lead + mx, k); cam.y = lerp(cam.y, P.y + (P.vy || 0) * lead + my, k); }
  cam.shake *= Math.exp(-dt * 8); const z = cam.z, K = view.k, sx = (R() - .5) * cam.shake, sy = (R() - .5) * cam.shake, VW = view.w / z, VH = view.h / z, x0 = cam.x - VW / 2, y0 = cam.y - VH / 2, x1 = x0 + VW, y1 = y0 + VH, night = nightNow();
  const inn = mode !== 'title' && bAt(P.x, P.y) && !car ? 1 : 0; indoor = lerp(indoor, inn, 1 - Math.exp(-dt * 9)); blink += dt;
  const W = (c, k) => c.setTransform(k * z, 0, 0, k * z, k * (view.w / 2 - cam.x * z + sx), k * (view.h / 2 - cam.y * z + sy)), on = (x, y, r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r;
  W(g, K); drawGround(x0 - 4, y0 - 4, x1 + 4, y1 + 4);
  if (mode !== 'title') sight(P.x, P.y, x0 - 40, y0 - 40, x1 + 40, y1 + 40);
  for (const d of decals) { if (!on(d.x, d.y, 40)) continue; const a = clamp((45 - (d.t || 0)) / 8, 0, 1); g.save(); g.translate(d.x, d.y); g.rotate(d.a); if (d.k === 'skid') { g.fillStyle = `rgba(8,8,10,${.2 * a})`; g.fillRect(-4, -1.5, 8, 3); } else if (d.k === 'glass') { g.fillStyle = `rgba(190,220,225,${.6 * a})`; for (let i = 0; i < 6; i++) g.fillRect(h2(i, 1) * 16 - 8, h2(i, 2) * 16 - 8, 1.6, 1.1); } else if (d.k === 'burn') { g.globalAlpha = .7 * a; g.drawImage(BURN, -46, -46, 92, 92); } else { const r = Math.min(1, (d.t || 0) / 3) * 9 + 2; g.fillStyle = `rgba(70,16,14,${.5 * a})`; g.beginPath(); g.ellipse(0, 0, r, r * .75, 0, 0, TAU); g.ellipse(r * .7, 3, r * .4, r * .3, 0, 0, TAU); g.fill(); } g.restore(); }
  // doors and glass
  for (const [k, q] of glassAt) { if (k !== q.tiles[0] || !on((k % MW) * T, (k / MW | 0) * T, 90)) continue; for (const i of q.tiles) { const x = (i % MW) * T, y = (i / MW | 0) * T, vert = solid0[i - 1] !== S.WALL && solid0[i - 1] !== S.GLASS; g.fillStyle = '#8f8674'; g.fillRect(x, y, T, T); if (solid[i] === S.GLASS) { g.fillStyle = 'rgba(150,196,208,.8)'; if (vert) g.fillRect(x + 5.5, y, 5, T); else g.fillRect(x, y + 5.5, T, 5); g.fillStyle = 'rgba(255,255,255,.5)'; if (vert) g.fillRect(x + 6.4, y + 3, 1, 7); else g.fillRect(x + 3, y + 6.4, 7, 1); } else { g.fillStyle = '#2e2c2b'; if (vert) g.fillRect(x + 5.5, y, 5, T); else g.fillRect(x, y + 5.5, T, 5); g.fillStyle = 'rgba(190,220,225,.7)'; g.fillRect(x + 6, y + 6, 2.4, 1.6); g.fillRect(x + 9, y + 9.4, 1.6, 2); } } }
  for (const d of doors) { if (!on(d.x, d.y, 40)) continue; const hz = d.w > d.h, s = d.s || 0, w = hz ? d.w : d.h; g.save(); g.translate(d.x, d.y); if (!hz) g.rotate(Math.PI / 2); const c = d.kind === 'V' ? '#7f8a8f' : d.lock ? '#5a4634' : '#7d5a3a'; for (const e of [-1, 1]) { const o = e * (w / 4 + s * w * .22), ww = w / 2 * (1 - s * .72); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(o - ww / 2, -2, ww, 7); g.fillStyle = c; g.fillRect(o - ww / 2, -3.4, ww, 6.8); g.fillStyle = 'rgba(255,240,210,.2)'; g.fillRect(o - ww / 2, -3.4, ww, 1.2); } if (d.lock) { g.fillStyle = '#c9a25a'; g.fillRect(-1.6, -1.6, 3.2, 3.2); } if (d.kind === 'V') { g.strokeStyle = '#c3cbce'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke(); } g.restore(); }
  for (const o of objects) if (on(o.x, o.y, 20)) drawObj(o);
  for (const b of buildings) if (b && b.spot && on(b.spot.x, b.spot.y, 40)) { g.strokeStyle = `rgba(240,214,160,${.45 + Math.sin(blink * 3) * .2})`; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); g.arc(b.spot.x, b.spot.y, 13, 0, TAU); g.stroke(); g.setLineDash([]); }
  if (world.chop && on(world.chop.x, world.chop.y, 80)) { g.strokeStyle = 'rgba(232,190,90,.6)'; g.lineWidth = 2; g.setLineDash([9, 6]); g.strokeRect(world.chop.x - 34, world.chop.y - 22, 68, 44); g.setLineDash([]); g.fillStyle = 'rgba(232,190,90,.6)'; g.font = '700 11px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('SELL CARS', world.chop.x, world.chop.y + 4); }
  for (const l of lamps) if (on(l.x, l.y, 20)) { g.fillStyle = '#1c1d20'; g.beginPath(); g.arc(l.x, l.y, 2.6, 0, TAU); g.fill(); }
  for (const k of pickups) if (on(k.x, k.y, 10)) { const c = { cash: '#7fae74', ammo: '#c9a25a', med: '#d8d3c6' }[k.k]; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(k.x - 4, k.y - 2, 10, 7); g.fillStyle = c; g.fillRect(k.x - 5, k.y - 3.5, 10, 7); g.fillStyle = k.k === 'med' ? '#b3261e' : 'rgba(0,0,0,.35)'; g.fillRect(k.x - 1, k.y - 2.6, 2, 5); g.fillRect(k.x - 2.8, k.y - 1, 5.6, 1.8); }
  const vis = p => { p.vis = lerp(p.vis, p.sees || mode === 'title' ? 1 : 0, Math.min(1, dt * 10)); return p.vis > .03 && on(p.x, p.y, 20); };
  for (const pass of [1, 0]) for (const p of people) if (!!p.dead === !!pass && vis(p)) { g.globalAlpha = p.vis; person(g, p, { moving: time - (p.moved || 0) < .1 }); if (p.kind === 'guard' && !p.mad && p.sus > .02) { g.lineWidth = 2; g.strokeStyle = '#e8c14f'; g.beginPath(); g.arc(p.x, p.y - 17, 4, -Math.PI / 2, -Math.PI / 2 + TAU * p.sus); g.stroke(); } if (p.call > 0 && p.st !== 'up' && !p.dead) { g.fillStyle = '#e8d6b0'; g.font = '700 9px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('CALLING ' + Math.ceil(p.call), p.x, p.y - 14); } g.globalAlpha = 1; }
  for (const c of cars) if (on(c.x, c.y, 40)) drawCar(c);
  if (mode !== 'title' && !car) { if (P.dead) { P.fall = 1; } person(g, P, { moving: hyp(P.vx || 0, P.vy || 0) > 12 && !P.dead }); }
  for (const p of parts) if (p.k !== 3 && on(p.x, p.y, 20)) { const a = 1 - p.t / p.life; g.globalAlpha = p.k === 2 ? a * .4 : a; g.fillStyle = p.c; if (p.k === 1) g.fillRect(p.x - p.r, p.y - p.r / 2, p.r * 2, p.r); else { g.beginPath(); g.arc(p.x, p.y, p.r + p.grow * p.t, 0, TAU); g.fill(); } } g.globalAlpha = 1;
  // tree tops lean away from the camera like the roofs do
  for (const t of trees) if (on(t.x, t.y, 50)) { const x = cam.x + (t.x - cam.x) * 1.09, y = cam.y + (t.y - cam.y) * 1.09, r = t.r; g.fillStyle = '#2a211b'; g.lineWidth = 5; g.strokeStyle = '#2a211b'; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(x, y); g.stroke(); g.globalAlpha = hyp(P.x - x, P.y - y) < r ? .35 : 1; g.drawImage(treeC[t.h], x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2); g.globalAlpha = 1; }
  // rain ripples on the ground
  if (indoor < .5) { g.strokeStyle = 'rgba(190,208,220,.3)'; g.lineWidth = .7; for (let i = 0; i < 26; i++) { const f = (blink * 2.6 + i / 26) % 1, s = Math.floor(blink * 2.6 + i / 26), x = x0 + h2(i, s, 3) * VW, y = y0 + h2(i, s, 4) * VH; if (bAt(x, y)) continue; g.globalAlpha = 1 - f; g.beginPath(); g.ellipse(x, y, 1 + f * 5, .8 + f * 4, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1; }

  /* light: one small canvas, multiplied over the ground */
  const LK = .25, amb = [lerp(186, 98, night), lerp(190, 108, night), lerp(196, 138, night)].map(Math.round); W(lightX, LK); lightX.globalCompositeOperation = 'source-over'; lightX.fillStyle = `rgb(${amb})`; lightX.fillRect(x0 - 9, y0 - 9, VW + 18, VH + 18); lightX.globalCompositeOperation = 'lighter';
  const L = (s, x, y, r, a) => { lightX.globalAlpha = a; lightX.drawImage(GL[s], x - r, y - r, r * 2, r * 2); }, bl = [], lit = (s, x, y, r, a, b) => { if (!on(x, y, r)) return; L(s, x, y, r, a); if (b) bl.push([s, x, y, r * .55, b]); };
  for (const b of buildings) if (b && litB(b) && on((b.x + b.w / 2) * T, (b.y + b.h / 2) * T, b.w * 9)) { lightX.globalAlpha = 1; const fl = b.alarm > 0 && Math.sin(blink * 10) > 0; lightX.fillStyle = fl ? 'rgb(190,50,40)' : /house/.test(b.plan) ? `rgb(${lerp(70, 112, night) | 0},${lerp(60, 92, night) | 0},${lerp(44, 40, night) | 0})` : `rgb(${lerp(60, 138, night) | 0},${lerp(60, 124, night) | 0},${lerp(56, 88, night) | 0})`; lightX.fillRect(b.x * T + 6, b.y * T + 6, b.w * T - 12, b.h * T - 12); const s = signOf(b); if (s && night > .2) lit(s, (b.x + b.w / 2) * T, (b.flip ? b.y - 1 : b.y + b.h + 1) * T, 120, .5 * night, .16); }
  if (night > .1) { for (const l of lamps) { const dead = h2(l.x | 0, l.y | 0) < .1, fl = h2(l.x | 0, l.y | 0, 2) < .12 && Math.sin(blink * 23 + l.x) * Math.sin(blink * 7) > .3; if (!dead && !fl) lit('lamp', l.x, l.y, 150, .95 * night, .2 * night); }
    for (const [k, q] of glassAt) if (k === q.tiles[0] && litB(buildings[q.b])) { const m = q.tiles[q.tiles.length >> 1]; lit('warm', (m % MW + .5) * T, ((m / MW | 0) + .5) * T, 66, .42 * night); } }
  for (const c of cars) { if (c.boom || !on(c.x, c.y, 220)) continue; const ca = Math.cos(c.a), sa = Math.sin(c.a); if ((c.ai || c === car) && night > .1) { lightX.save(); lightX.translate(c.x + ca * c.L * .46, c.y + sa * c.L * .46); lightX.rotate(c.a); lightX.globalAlpha = .9 * night; lightX.drawImage(HEADB, 0, -62, 190, 124); lightX.restore(); bl.push(['warm', c.x + ca * c.L * .48 - sa * 6, c.y + sa * c.L * .48 + ca * 6, 13, .55], ['warm', c.x + ca * c.L * .48 + sa * 6, c.y + sa * c.L * .48 - ca * 6, 13, .55]); lit('red', c.x - ca * c.L * .5, c.y - sa * c.L * .5, c.brake || c.thr < 0 ? 44 : 26, .7, .3); } if (c.cop && heat > 0) { const f = Math.sin(blink * 13 + c.id * 9) > 0; lit(f ? 'red' : 'blue', c.x, c.y, 150, .9, .5); } if (c.fire) lit('fire', c.x + ca * 14, c.y + sa * 14, 80, .9, .5); }
  if (mode !== 'title' && !car && !P.dead) { lightX.save(); lightX.translate(P.x, P.y); lightX.rotate(P.a); lightX.globalAlpha = .5 * Math.max(night, indoor * .7); lightX.drawImage(TORCH, 4, -52, 175, 104); lightX.restore(); L('white', P.x, P.y, 52, .28); if (P.flash > 0) lit('fire', P.x + Math.cos(P.a) * 20, P.y + Math.sin(P.a) * 20, 80, .8, .5); }
  for (const p of people) if (p.muz > 0 && p.vis > .1) lit('fire', p.x + Math.cos(p.a) * 18, p.y + Math.sin(p.a) * 18, 80, 1, .8); for (const p of parts) if (p.k === 3) lit('fire', p.x, p.y, 60, .35 * (1 - p.t / p.life));
  lightX.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'low'; g.drawImage(lightC, 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; W(g, K);
  // things that glow on their own
  g.globalCompositeOperation = 'lighter'; for (const p of parts) if (p.k === 3) { const a = 1 - p.t / p.life, r = (p.r + p.grow * p.t) * 2.4; g.globalAlpha = a * .8; g.drawImage(GL.fire, p.x - r, p.y - r, r * 2, r * 2); } for (const [s, x, y, r, a] of bl) { g.globalAlpha = a; g.drawImage(GL[s], x - r, y - r, r * 2, r * 2); }
  g.globalAlpha = 1; g.lineCap = 'round'; for (const b of bullets) { g.strokeStyle = b.team ? 'rgba(255,150,90,.9)' : 'rgba(255,226,150,.95)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); g.stroke(); } g.globalCompositeOperation = 'source-over';
  for (const p of [...people, P]) { const m = p.player ? P.flash > 0 && !car : p.muz > 0 && p.vis > .1; if (!m) continue; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = '#ffe9b0'; const e = p.player ? { pistol: 16, smg: 15, shotgun: 21, rifle: 22 }[P.gun] || 14 : p.gun === 'pistol' ? 16 : 15, q = P.gun === 'shotgun' && p.player ? 1.6 : 1; g.beginPath(); g.moveTo(e, -1.6 * q); g.lineTo(e + 12 * q, 0); g.lineTo(e, 1.6 * q); g.lineTo(e + 5, 5 * q); g.lineTo(e + 1, 0); g.lineTo(e + 5, -5 * q); g.fill(); g.restore(); }

  /* dark: everything out of sight. Outside it is a dim shade, inside it is black */
  if (mode !== 'title') { darkX.setTransform(1, 0, 0, 1, 0, 0); darkX.globalCompositeOperation = 'source-over'; darkX.clearRect(0, 0, darkC.width, darkC.height); darkX.fillStyle = `rgba(5,5,8,${lerp(.42, 1, indoor)})`; darkX.fillRect(0, 0, darkC.width, darkC.height); W(darkX, .5); darkX.globalCompositeOperation = 'destination-out'; darkX.fillStyle = darkX.strokeStyle = '#000'; polyPath(darkX); darkX.fill(); darkX.lineJoin = 'round'; darkX.lineWidth = lerp(8, 25, indoor); darkX.stroke(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(darkC, 0, 0, cv.width, cv.height); }
  /* roofs, with holes cut where you can see in through a window or door */
  if (indoor < .97) { roofX.setTransform(1, 0, 0, 1, 0, 0); roofX.globalCompositeOperation = 'source-over'; roofX.clearRect(0, 0, roofC.width, roofC.height); W(roofX, K); drawRoofs(roofX, x0 - 60, y0 - 60, x1 + 60, y1 + 60, night); roofX.globalCompositeOperation = 'source-atop'; roofX.fillStyle = `rgba(10,13,26,${lerp(.06, .36, night)})`; roofX.fillRect(x0 - 9, y0 - 9, VW + 18, VH + 18);
    roofX.globalCompositeOperation = 'source-atop'; for (const l of lamps) if (night > .1 && on(l.x, l.y, 90) && h2(l.x | 0, l.y | 0) >= .1) { roofX.globalAlpha = .2 * night; roofX.drawImage(GL.lamp, l.x - 120, l.y - 120, 240, 240); } roofX.globalAlpha = 1; for (const b of buildings) if (b && b.sr && b.rc && on((b.x + b.w / 2) * T, (b.y + b.h / 2) * T, b.w * 10)) { const s = 1 + HF(b), X = cam.x + (b.x * T - cam.x) * s, Y = cam.y + (b.y * T - cam.y) * s, [a, c, w, h] = b.sr; if (h2(b.id, 3) < .3 && Math.sin(blink * 31) * Math.sin(blink * 3.1 + b.id) > .55) continue; roofX.drawImage(b.rc, a * 1.8, c * 1.8, w * 1.8, h * 1.8, X + a * s, Y + c * s, w * s, h * s); }
    if (mode !== 'title') { roofX.globalCompositeOperation = 'destination-out'; roofX.fillStyle = '#000'; polyPath(roofX); roofX.fill(); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - indoor; g.drawImage(roofC, 0, 0); g.globalAlpha = 1; }
  // lamp heads hang over the street
  W(g, K); if (indoor < .5) for (const l of lamps) if (on(l.x, l.y, 20)) { const x = cam.x + (l.x - cam.x) * 1.12, y = cam.y + (l.y - cam.y) * 1.12; g.strokeStyle = '#17181b'; g.lineWidth = 2; g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(x, y); g.stroke(); g.fillStyle = night > .2 && h2(l.x | 0, l.y | 0) >= .1 ? '#ffdca6' : '#55585a'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  g.setTransform(K, 0, 0, K, 0, 0);
  if (indoor < .9) { g.strokeStyle = 'rgba(196,212,226,.2)'; g.lineWidth = 1.2; g.beginPath(); const n = quality ? 120 : 60; for (let i = 0; i < n; i++) { const f = (blink * 1.9 + h2(i, 1)) % 1, s = Math.floor(blink * 1.9 + h2(i, 1)), x = h2(i, s, 5) * view.w, y = h2(i, s, 6) * view.h, dx = x - view.w * .5, dy = y - view.h * .56, k = 1.35 - f * .35, q = k - .05; g.moveTo(view.w * .5 + dx * k, view.h * .56 + dy * k); g.lineTo(view.w * .5 + dx * q, view.h * .56 + dy * q); } g.globalAlpha = 1 - indoor; g.stroke(); g.globalAlpha = 1; }
  g.drawImage(vig, 0, 0, view.w, view.h); if (quality) { g.globalCompositeOperation = 'overlay'; g.globalAlpha = .09; const ox = R() * 256 | 0, oy = R() * 256 | 0; for (let y = -oy; y < view.h; y += 512) for (let x = -ox; x < view.w; x += 512) g.drawImage(grit, x, y, 512, 512); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (P.hurt > 0 || P.hp < 28 && mode === 'play') { const a = Math.max(P.hurt * .5, P.hp < 28 ? .22 + Math.sin(blink * 5) * .1 : 0); const q = g.createRadialGradient(view.w / 2, view.h / 2, view.h * .3, view.w / 2, view.h / 2, view.w * .62); q.addColorStop(0, 'rgba(140,16,12,0)'); q.addColorStop(1, `rgba(140,16,12,${a})`); g.fillStyle = q; g.fillRect(0, 0, view.w, view.h); }
  if (mode === 'play') hud(dt);
}
const BURN = glow(12, 10, 10, 1);

/* ---------- HUD ---------- */
const mapC = mk(MW, MH); { const x = mapC.getContext('2d'), d = x.createImageData(MW, MH), col = { 0: [58, 66, 48], 1: [104, 102, 98], 2: [66, 65, 64], 3: [56, 55, 56], 4: [22, 34, 42], 5: [88, 82, 64] }; for (let i = 0; i < MW * MH; i++) { const c = bmap[i] ? [32, 30, 33] : col[ground[i]] || [60, 60, 60]; d.data.set([...c, 255], i * 4); } x.putImageData(d, 0, 0); }
function marks() { const m = [], b = (n, c, l) => m.push({ x: (n.x + n.w / 2) * T, y: (n.y + n.h / 2) * T, c, l }); for (const q of buildings) if (q && q.shop) b(q, q.shop === 'stash' ? '#7fd0c4' : '#e0b45a', q.shop === 'stash' ? 'Garage' : q.shop === 'guns' ? 'Guns' : 'Tools'); m.push({ ...world.chop, c: '#e0b45a', l: 'Chop shop' }); const o = goal(); if (o) m.push({ x: o.x, y: o.y, c: '#ff4a38', l: o.l, big: 1 }); return m; }
function goal() { const h = world.home, hm = { x: (h.x + h.w / 2) * T, y: (h.y + h.h / 2) * T, l: 'Garage' }; if (!st.home || st.key) return hm; const j = JOBS[st.job]; if (!j) return null; const b = jobB[j.id]; return { x: (b.x + b.w / 2) * T, y: (b.y + b.h / 2) * T, l: j.place }; }
let needle = 0;
function hud(dt) {
  const F = (s, w = 700) => `${w} ${s}px "Saira Condensed","Arial Narrow",sans-serif`, H = view.h, Wd = view.w; g.textBaseline = 'alphabetic';
  // tachometer = police heat
  const x = 92, y = H - 88, r = 66, a0 = Math.PI * .75, a1 = Math.PI * 2.25, A = v => lerp(a0, a1, v); needle = lerp(needle, heat / 100 + (heat > 60 ? (R() - .5) * .03 : 0), 1 - Math.exp(-dt * 6));
  g.fillStyle = 'rgba(14,13,16,.82)'; g.beginPath(); g.arc(x, y, r + 14, 0, TAU); g.fill(); g.strokeStyle = 'rgba(214,204,184,.3)'; g.lineWidth = 1.5; g.stroke(); g.lineCap = 'butt'; g.lineWidth = 7; g.strokeStyle = 'rgba(214,204,184,.18)'; g.beginPath(); g.arc(x, y, r, a0, A(.6)); g.stroke(); g.strokeStyle = heat > 60 ? '#ff3b2a' : '#8e2219'; g.beginPath(); g.arc(x, y, r, A(.6), a1); g.stroke();
  for (let i = 0; i <= 20; i++) { const a = A(i / 20), m = i % 4 === 0; g.strokeStyle = i >= 12 ? '#ff8a78' : '#d8cfba'; g.lineWidth = m ? 2.4 : 1; g.beginPath(); g.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3)); g.lineTo(x + Math.cos(a) * (r - (m ? 9 : 5)), y + Math.sin(a) * (r - (m ? 9 : 5))); g.stroke(); if (m) { g.font = F(16, 800); g.fillStyle = i >= 12 ? '#ff8a78' : '#e8dfc9'; g.textAlign = 'center'; g.fillText(i / 4, x + Math.cos(a) * (r - 20), y + Math.sin(a) * (r - 20) + 5); } }
  const na = A(clamp(needle, 0, 1.02)); g.strokeStyle = '#ff3b2a'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(na) * 10, y - Math.sin(na) * 10); g.lineTo(x + Math.cos(na) * (r - 10), y + Math.sin(na) * (r - 10)); g.stroke(); g.fillStyle = '#d8cfba'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.font = F(13, 600); g.fillStyle = heat > 0 && lastSeen > 5 ? '#e8c14f' : '#a9a08c'; g.fillText(heat > 0 ? lastSeen > 5 ? 'cooling' : 'heat' : 'clean', x, y + 30);
  // health, armor, stamina
  const bx = 184; g.textAlign = 'left'; const bar = (yy, v, c, w = 168, h = 10) => { g.fillStyle = 'rgba(14,13,16,.82)'; g.fillRect(bx - 2, yy - 2, w + 4, h + 4); g.fillStyle = c; g.fillRect(bx, yy, w * clamp(v, 0, 1), h); }; bar(H - 34, P.hp / 100, P.hp < 30 ? '#ff3b2a' : '#c9543f'); if (st.armor > 0) bar(H - 50, st.armor / 100, '#7e9aa8'); if (P.stam < .98 && !P.car) bar(H - 18, P.stam, '#d8cfba', 168, 4);
  // money, gun, bag
  g.textAlign = 'right'; const tx = (s, X, Y, f, c) => { g.font = f; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, X + 1.5, Y + 1.5); g.fillStyle = c; g.fillText(s, X, Y); };
  tx('$' + st.cash.toLocaleString('en-US'), Wd - 22, 48, F(40, 800), '#dfe6c4'); const G1 = G0(); tx(G1.melee ? st.tools.crowbar ? 'Crowbar' : 'Fists' : G1.name + '  ' + (P.reload > 0 ? 'reloading' : (st.mags[G1.id] || 0) + ' / ' + (st.ammo[G1.id] || 0)), Wd - 22, 76, F(22, 600), '#e8dfc9'); tx('Bag ' + bagUse() + ' / ' + bagCap() + (st.key ? '  +  the score' : ''), Wd - 22, 100, F(18, 600), bagUse() >= bagCap() ? '#ff8a78' : '#b9b09b');
  // minimap
  const S0 = 168, mx = Wd - S0 - 20, my = H - S0 - 20, q = 1.35, mm = marks(); g.save(); g.beginPath(); g.roundRect(mx, my, S0, S0, 8); g.fillStyle = '#16222a'; g.fill(); g.clip(); g.globalAlpha = .92; g.imageSmoothingEnabled = false; g.drawImage(mapC, mx + S0 / 2 - P.x / T * q, my + S0 / 2 - P.y / T * q, MW * q, MH * q); g.imageSmoothingEnabled = true; g.globalAlpha = 1;
  for (const c of cars) if (c.cop) { g.fillStyle = Math.sin(blink * 12) > 0 ? '#ff4a38' : '#6f93ff'; g.fillRect(mx + S0 / 2 + (c.x - P.x) / T * q - 2.5, my + S0 / 2 + (c.y - P.y) / T * q - 2.5, 5, 5); } for (const p of people) if (p.kind === 'cop' && !p.dead) { g.fillStyle = '#6f93ff'; g.fillRect(mx + S0 / 2 + (p.x - P.x) / T * q - 1.5, my + S0 / 2 + (p.y - P.y) / T * q - 1.5, 3, 3); }
  for (const m of mm) { let dx = (m.x - P.x) / T * q, dy = (m.y - P.y) / T * q; const o = Math.max(Math.abs(dx), Math.abs(dy)), lim = S0 / 2 - 8; if (o > lim) { if (!m.big && m.l !== 'Garage') continue; dx *= lim / o; dy *= lim / o; } g.fillStyle = '#0d0c0e'; g.beginPath(); g.arc(mx + S0 / 2 + dx, my + S0 / 2 + dy, m.big ? 7 : 5, 0, TAU); g.fill(); g.fillStyle = m.c; g.beginPath(); g.arc(mx + S0 / 2 + dx, my + S0 / 2 + dy, m.big ? 5 : 3.4, 0, TAU); g.fill(); }
  g.translate(mx + S0 / 2, my + S0 / 2); g.rotate(P.car ? P.car.a : P.a); g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -4.6); g.lineTo(-2.6, 0); g.lineTo(-5, 4.6); g.fill(); g.restore(); g.strokeStyle = 'rgba(214,204,184,.35)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(mx, my, S0, S0, 8); g.stroke();
  // prompt next to the thing itself
  const scr = (wx, wy) => [(wx - cam.x) * cam.z + Wd / 2, (wy - cam.y) * cam.z + H / 2];
  if (mini) { const [px, py] = scr(mini.o.x, mini.o.y), R0 = 46, B0 = Math.PI * .85, B1 = Math.PI * 2.15, cy = py - 66; g.fillStyle = 'rgba(14,13,16,.92)'; g.beginPath(); g.arc(px, cy, R0 + 14, 0, TAU); g.fill(); g.lineCap = 'butt'; g.lineWidth = 9; g.strokeStyle = 'rgba(214,204,184,.2)'; g.beginPath(); g.arc(px, cy, R0, B0, B1); g.stroke(); g.strokeStyle = '#ff3b2a'; g.beginPath(); g.arc(px, cy, R0, lerp(B0, B1, clamp(mini.z - mini.w, 0, 1)), lerp(B0, B1, clamp(mini.z + mini.w, 0, 1))); g.stroke(); const a = lerp(B0, B1, mini.p); g.strokeStyle = mini.f > 0 ? mini.good ? '#9fe08a' : '#ff8a78' : '#fff0d2'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, cy); g.lineTo(px + Math.cos(a) * (R0 + 4), cy + Math.sin(a) * (R0 + 4)); g.stroke(); for (let i = 0; i < 3; i++) { g.fillStyle = i < mini.hits ? '#9fe08a' : 'rgba(214,204,184,.25)'; g.beginPath(); g.arc(px - 14 + i * 14, cy + 24, 4.4, 0, TAU); g.fill(); } g.font = F(17); g.textAlign = 'center'; g.fillStyle = '#e8dfc9'; g.fillText('Press E in the red', px, cy + 46); }
  else if (act) { const [px] = scr(P.x, P.y); g.font = F(19); const w = g.measureText(act.label).width + 50, X = clamp(px - w / 2, 10, Wd - w - 10), Y = Math.min(H - 60, scr(P.x, P.y)[1] + (P.car ? 58 : 40)); g.fillStyle = 'rgba(14,13,16,.9)'; g.beginPath(); g.roundRect(X, Y, w, 32, 6); g.fill(); if (act.p > 0) { g.save(); g.clip(); g.fillStyle = '#a32a20'; g.fillRect(X, Y, w * act.p, 32); g.restore(); } g.fillStyle = '#e8dfc9'; g.beginPath(); g.roundRect(X + 6, Y + 6, 20, 20, 4); g.fill(); g.fillStyle = '#17161a'; g.textAlign = 'center'; g.font = F(17, 800); g.fillText('E', X + 16, Y + 22); g.textAlign = 'left'; g.font = F(19); g.fillStyle = '#f3ead4'; g.fillText(act.label, X + 34, Y + 22); }
  // two crosshairs: thin ring = mouse, heavy one = where the gun really points
  const [cx, cy] = scr(P.x + Math.cos(P.a) * P.ad, P.y + Math.sin(P.a) * P.ad), G2 = G0(), mX = mouse.x, mY = mouse.y; let hot = false; if (!G2.melee) for (const p of people) if (!p.dead && p.sees && Math.abs(angd(P.a, Math.atan2(p.y - P.y, p.x - P.x))) < 9 / Math.max(12, hyp(p.x - P.x, p.y - P.y))) { hot = true; break; }
  const off = hyp(cx - mX, cy - mY); if (off > 16) { g.strokeStyle = 'rgba(240,230,205,.28)'; g.lineWidth = 1.2; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(mX, mY); g.stroke(); g.setLineDash([]); }
  const cross = (col, w) => { g.strokeStyle = col; g.lineWidth = w; const s = 5 + (G2.spread || 0) * P.ad * cam.z * .5 + Math.max(0, P.flash) * 60; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + a * s, cy + b * s); g.lineTo(cx + a * (s + 9), cy + b * (s + 9)); } g.stroke(); }; if (!G2.melee) { cross('rgba(0,0,0,.6)', 5); cross(hot ? '#ff3b2a' : '#fff0d2', 2.6); }
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3.4; g.beginPath(); g.arc(mX, mY, 11, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,240,210,.85)'; g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#fff0d2'; g.beginPath(); g.arc(mX, mY, 1.6, 0, TAU); g.fill();
}
