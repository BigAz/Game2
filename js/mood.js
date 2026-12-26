// REDLINE - how rough or nice a place feels. 0 = The Flats: rain, trash, cracked streets. 1 = Downtown: sun, glass, clean stone.
// Everything that changes with the area (ground, roofs, trees, weather, clothes) asks here.
'use strict';
const LUX = [0, .15, .36, .62, .86, 1];         // how nice each area is, from The Flats to Downtown
const SUNNY = [0, .14, .38, .68, .93, 1];       // how much sun it gets
const TALL = [.75, .95, 1.15, 1.4, 1.55, 1.7];  // how much taller buildings get
const blend = (tbl, x, y) => { // smooth from block to block, so walking there feels like leaving the bad part of town
  const [bx, by] = unbend(x, y), u = clamp((bx - MX - BO - 15) / PITCH, 0, NBX - 1), v = clamp((by - MX - BO - 15) / PITCH, 0, NBY - 1), i = u | 0, j = v | 0, I = Math.min(NBX - 1, i + 1), J = Math.min(NBY - 1, j + 1), s = q => q * q * (3 - 2 * q), a = s(u - i), b = s(v - j), f = (p, q) => tbl[blockNice[q * NBX + p]];
  return lerp(lerp(f(i, j), f(I, j), a), lerp(f(i, J), f(I, J), a), b);
};
const luxT = (x, y) => blend(LUX, x, y), sunAt = (x, y) => clamp(blend(SUNNY, x / T, y / T) + st.hm * .015, 0, 1); // every home you buy also lets a little more sun into the whole city
const luxB = b => LUX[Math.min(5, b.area || 0)];
const hexN = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, toHex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mix2 = (a, b, t) => { const p = hexN(a), q = hexN(b); return toHex(p.map((v, i) => lerp(v, q[i], t))); };
const ramp = (a, b) => Array.from({ length: 17 }, (_, i) => mix2(a, b, i / 16)), at16 = (r, t) => r[Math.round(clamp(t, 0, 1) * 16)];
const GROUND = { // [run down, brand new]
  0: ramp('#39402c', '#6f9a45'), 1: ramp('#343437', '#5c626c'), 2: ramp('#5f5c56', '#d3d0c8'), 3: ramp('#444341', '#85878a'), 4: ramp('#1b2a30', '#2f9cc0'), 5: ramp('#6a604a', '#e6d3a0'), 10: ramp('#5f422c', '#8a6039'), 11: ramp('#7f7b6d', '#c4c2b8'), 12: ramp('#5b2c2a', '#7e3a34'), 13: ramp('#8b877f', '#dcd8cf'), 14: ramp('#56544f', '#97958e'), 15: ramp('#46515d', '#5b7389'), 16: ramp('#5b646a', '#8a949a'), 17: ramp('#8f6c46', '#c39a68'), 18: ramp('#a9a8a2', '#e9e7e0'), 19: ramp('#3b3f45', '#4a5058') };
const FURN = { c: ramp('#6f5238', '#d8d1c2'), s: ramp('#54432f', '#c4bfb2'), b: ramp('#70727a', '#d9dde2'), t: ramp('#64452b', '#b8895a'), o: ramp('#563b34', '#5f8f92'), k: ramp('#858884', '#eceeee'), d: ramp('#5a4631', '#cbbfa8'), p: ramp('#3a412f', '#8f8d86'), h: ramp('#4a423c', '#b9b4a8'), F: ramp('#3b4a34', '#7a8f6a') };
const INWALL = ramp('#93897a', '#e6e3da');
const mood = { sun: 0, wet: 1, night: 1 };
function moodTick(dt) { // the weather where you are right now
  const big = !titleish() && live(), s = titleish() ? 0 : sunAt(cam.x, cam.y) * (big ? .1 : 1) * (1 - .82 * wxA('fog') - .94 * wxA('storm') - .5 * wxA('snow')), far = Math.abs(s - mood.sun) > .5; mood.sun = far && mood.x !== undefined && hyp(cam.x - mood.x, cam.y - mood.y) > 700 ? s : lerp(mood.sun, s, 1 - Math.exp(-dt * .9)); mood.x = cam.x; mood.y = cam.y;
  mood.wet = clamp(1 - mood.sun * 1.75, 0, big ? .45 : 1) * (1 + .55 * wxA('storm')) * (1 - .85 * wxA('fog')) * (1 - wxA('snow')); mood.night = nightNow() * (1 - .93 * mood.sun); // it never really gets dark in the good part of town, except on a big night
}
/* ---------- roofs ---------- */
const FLATROOF = ['#dedbd2', '#c3c9cb', '#a9b7bd', '#d3c3a8', '#b7bfae', '#cdb9a8'], HOUSEROOF = ['#a5603f', '#5d6b75', '#b3794a', '#7b8a86', '#8d4f3c', '#6a6f7d'];
function roofCol(b) { // richer areas swap the brown tar for clean modern roofs
  if (b.rcol) return b.rcol; const l = luxB(b), t = clamp((l - .3) / .55, 0, 1); if (b.plain || b.street) return b.rcol = b.roof; const nice = b.tower ? b.roof : /house|villa|mansion/.test(b.plan) ? HOUSEROOF[(h2(b.id, 71) * 6) | 0] : FLATROOF[(h2(b.id, 71) * 6) | 0];
  return b.rcol = l < .3 ? mix2(b.roof, '#4a4038', .22 * (1 - l)) : mix2(b.roof, nice, t * .85);
}
function roofExtras(b, x, w, h) { // what's lying around up there
  const l = luxB(b), r = (i, k) => h2(b.id, i, 40 + k), big = w * h;
  if (l < .3) { // patched, rusty, a blue tarp over the leak
    for (let i = 0; i < 3 + big / 16000; i++) { x.save(); x.translate(r(i, 0) * w, r(i, 1) * h); x.rotate(r(i, 2) * .4 - .2); x.fillStyle = ['rgba(28,24,22,.5)', 'rgba(108,62,34,.42)', 'rgba(150,140,120,.2)'][i % 3]; x.fillRect(-14, -9, 20 + r(i, 3) * 26, 14 + r(i, 4) * 14); x.restore(); }
    if (r(9, 0) < .4) { x.save(); x.translate(w * (.25 + r(9, 1) * .4), h * (.25 + r(9, 2) * .35)); x.rotate(r(9, 3) - .5); x.fillStyle = '#2f5f8c'; x.fillRect(-22, -15, 46, 32); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; for (let i = -14; i < 20; i += 9) { x.beginPath(); x.moveTo(i, -15); x.lineTo(i, 17); x.stroke(); } x.fillStyle = '#6a625a'; for (const [a, c] of [[-20, -13], [18, -12], [-19, 11], [18, 12]]) x.fillRect(a, c, 5, 5); x.restore(); }
    return;
  }
  if (l < .55) return; const pitched = /house|villa|mansion/.test(b.plan);
  const solar = (a, c, n, m) => { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(a + 3, c + 4, n * 17 - 2, m * 25 - 2); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { x.fillStyle = '#1f3f66'; x.fillRect(a + i * 17, c + j * 25, 15, 23); x.strokeStyle = 'rgba(160,200,235,.5)'; x.lineWidth = .7; x.beginPath(); x.moveTo(a + i * 17 + 7.5, c + j * 25); x.lineTo(a + i * 17 + 7.5, c + j * 25 + 23); for (let q = 6; q < 23; q += 6) { x.moveTo(a + i * 17, c + j * 25 + q); x.lineTo(a + i * 17 + 15, c + j * 25 + q); } x.stroke(); x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(a + i * 17, c + j * 25, 15, 4); } };
  if (pitched) { if (r(1, 0) < .6) solar(w * .12, h * .1, Math.min(5, w * .3 / 17 | 0), 1); return; }
  const garden = (a, c, W, H) => { x.fillStyle = '#8b6a45'; x.fillRect(a - 3, c - 3, W + 6, H + 6); x.fillStyle = '#7fa653'; x.fillRect(a, c, W, H); for (let i = 0; i < W * H / 260; i++) { x.fillStyle = ['#5f8a3d', '#8fb865', '#4f7a36', '#c98f9f'][i % 4]; x.beginPath(); x.arc(a + 6 + r(i, 5) * (W - 12), c + 6 + r(i, 6) * (H - 12), 4 + r(i, 7) * 5, 0, TAU); x.fill(); } };
  const kind = (r(2, 0) * 4) | 0; if (b.pad) { const m = Math.min(w, h) * .24; x.fillStyle = '#4b5158'; x.beginPath(); x.arc(w / 2, h / 2, m + 9, 0, TAU); x.fill(); x.strokeStyle = '#f2efe6'; x.lineWidth = 4; x.beginPath(); x.arc(w / 2, h / 2, m, 0, TAU); x.stroke(); x.fillStyle = '#f2efe6'; x.fillRect(w / 2 - 18, h / 2 - 24, 8, 48); x.fillRect(w / 2 + 10, h / 2 - 24, 8, 48); x.fillRect(w / 2 - 12, h / 2 - 4, 24, 8); garden(w * .08, h * .08, w * .18, h * .3); garden(w * .74, h * .6, w * .18, h * .3); return; }
  if (b.tower && kind === 0) { x.fillStyle = '#e9e4d6'; x.fillRect(w * .16, h * .2, w * .6, h * .5); x.fillStyle = '#39aecd'; rr(x, w * .22, h * .27, w * .34, h * .34, 8); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(w * .25, h * .32, w * .12, 2); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f6f2e6' : '#e59a5b'; x.fillRect(w * .61, h * (.27 + i * .09), 18, 7); } }
  else if (kind < 2) garden(w * .1, h * .16, w * .34, h * .4); else if (kind === 2) solar(w * .1, h * .16, Math.min(9, w * .4 / 17 | 0), Math.max(1, Math.min(3, h * .5 / 25 | 0))); else { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(w * .14 + 4, h * .2 + 5, w * .3, h * .34); x.fillStyle = '#9fd0de'; x.fillRect(w * .14, h * .2, w * .3, h * .34); x.strokeStyle = '#f4f2ea'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(w * (.14 + i * .075), h * .2); x.lineTo(w * (.14 + i * .075), h * .54); x.stroke(); } x.strokeRect(w * .14, h * .2, w * .3, h * .34); }
}
/* ---------- sunlight: long shadows from every building and tree, drawn into the light ---------- */
function sunShadows(X, sun, night) {
  if (sun < .12) return; const a = sun * lerp(.46, .3, night), dx = .82, dy = .6; X.fillStyle = `rgba(66,78,122,${a})`; X.beginPath();
  for (const b of near.buildings) { if (b.street) continue; const l = Math.min(150, 26 + HF(b) * 190), x0 = b.x * T, y0 = b.y * T, x1 = x0 + b.w * T, y1 = y0 + b.h * T, u = dx * l, v = dy * l; X.moveTo(x0, y1); X.lineTo(x0 + u, y1 + v); X.lineTo(x1 + u, y1 + v); X.lineTo(x1 + u, y0 + v); X.lineTo(x1, y0); X.lineTo(x1, y1); X.closePath(); }
  X.fill('nonzero'); X.beginPath(); for (const t of near.trees) if (!t.down) { X.moveTo(t.x + 13 + t.r * .8, t.y + 10); X.ellipse(t.x + 13, t.y + 10, t.r * .8, t.r * .6, .6, 0, TAU); } X.fill();
}
const SHIRTS = [['#5a4b3d', '#3f4e57', '#6b5a52', '#4a5140', '#6a3f39', '#77716a', '#373a4a'], ['#ece7da', '#9fc0d4', '#26303d', '#d8b98a', '#6fa39a', '#e2a79a', '#3d5a80', '#f0f0ee']];
const shirtAt = (x, y) => { const l = luxT(x / T, y / T); return pick(SHIRTS[R() < l * 1.1 - .1 ? 1 : 0]); };
