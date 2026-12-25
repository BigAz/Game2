// REDLINE - the big map on the pause screen. Zoom it with the wheel, two fingers, the buttons or + and -, and drag it around.
'use strict';
const BM = { k: 1, x: 0, y: 0, S: 1.2, top: 8, m: [], on: null, ids: new Map(), pin: null, skip: 0, a: null, raf: 0 }; // k: how far in. x, y: the top left corner of what you see, in tiles

/* ---------- moving around it ---------- */
const bmFit = (k, x, y) => { k = clamp(k, 1, BM.top); if (k < 1.02) k = 1; return { k, x: clamp(x, 0, MW - MW / k), y: clamp(y, 0, CITYH - CITYH / k) }; },
  bmMid = (k, cx, cy) => bmFit(k, cx - MW / k / 2, cy - CITYH / k / 2), bmPart = (x, y) => { const r = $('bigmap').getBoundingClientRect(); return [(x - r.x) / r.width, (y - r.y) / r.height]; }, // where on the picture that is, 0 to 1
  bmTile = (x, y) => { const [u, v] = bmPart(x, y); return [BM.x + u * MW / BM.k, BM.y + v * CITYH / BM.k]; };
function bmSet(v) { BM.k = v.k; BM.x = v.x; BM.y = v.y; BM.a = null; bmLater(); }
function bmTo(v, ms) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { bmSet(v); return; } BM.a = { k0: BM.k, x0: BM.x, y0: BM.y, ...v, t: performance.now(), ms }; bmLater(); } // slide there
function bmLater() { if (!BM.raf) BM.raf = requestAnimationFrame(bmStep); }
function bmStep() {
  BM.raf = 0; const a = BM.a; if (a) {
    const t = mode === 'pause' ? clamp((performance.now() - a.t) / a.ms, 0, 1) : 1, e = 1 - (1 - t) ** 3; if (t >= 1) { BM.k = a.k; BM.x = a.x; BM.y = a.y; BM.a = null; } else {
      BM.k = Math.exp(lerp(Math.log(a.k0), Math.log(a.k), e)); const f = Math.abs(a.k - a.k0) < 1e-4 ? e : (1 / a.k0 - 1 / BM.k) / (1 / a.k0 - 1 / a.k); BM.x = lerp(a.x0, a.x, f); BM.y = lerp(a.y0, a.y, f); } // the spot you zoom on stays put
    if (BM.a) BM.raf = requestAnimationFrame(bmStep); }
  if (mode === 'pause') bmPaint();
}
const bmGoal = () => BM.a || BM;
function bmBy(f, u, v, ms) { const g = bmGoal(), k = clamp(g.k * f, 1, BM.top), x = g.x + u * MW / g.k, y = g.y + v * CITYH / g.k; bmTo(bmFit(k, x - u * MW / k, y - v * CITYH / k), ms); } // zoom, and keep that part of the picture where it is
function bmBtn(d) { const g = bmGoal(), f = d > 0 ? 1.7 : 1 / 1.7; if (d > 0 && g.k === 1 && !deepAt(P)) bmTo(bmMid(2.2, P.x / T, P.y / T), 260); else bmBy(f, .5, .5, 220); } // the first step in goes to where you are
function bmShow(m) { // bring a place into view if it's off the edge
  const g = bmGoal(); if (!m || g.k === 1) return; const u = (m.x / T - g.x) / (MW / g.k), v = (m.y / T - g.y) / (CITYH / g.k); if (u < .1 || u > .9 || v < .1 || v > .9) bmTo(bmMid(g.k, m.x / T, m.y / T), 320);
}
function bmOpen() { BM.ids.clear(); BM.skip = 0; if (deepAt(P)) bmSet(bmFit(1, 0, 0)); else bmSet(bmMid(BM.k, P.x / T, P.y / T)); } // it stays as far in as you left it, with you in the middle
function bmKey(k, e) { if (e.ctrlKey || e.metaKey || e.altKey) return false; const d = k === '+' || k === '=' ? 1 : k === '-' || k === '_' ? -1 : 0; if (!d) return false; bmBtn(d); return true; }

/* ---------- drawing it ---------- */
function drawBig() { gpsT = 0; gpsTick(0); BM.m = marks(); BM.on = gps.o || null; bmPaint(); }
function bmPaint() {
  const c = $('bigmap'), W = Math.round(MW * BM.S), H = Math.round(CITYH * BM.S); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'), k = BM.k, s = BM.S * k, X = a => (a - BM.x) * s, Y = b => (b - BM.y) * s, u = 1 + Math.min(.45, (k - 1) * .2), vw = MW / k, vh = CITYH / k, F = (n, w = 600) => `${w} ${n * u}px "Saira Condensed","Arial Narrow",sans-serif`, img = q => x.drawImage(q, BM.x, BM.y, vw, vh, 0, 0, W, H);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = k > 1.25; img(mapC);
  const sharp = clamp((k - 1.25) / .6, 0, 1); if (sharp) { // up close, the streets and buildings get drawn properly
    x.save(); x.globalAlpha = sharp; x.lineCap = x.lineJoin = 'round'; const x0 = (BM.x - 12) * T, y0 = (BM.y - 12) * T, x1 = (BM.x + vw + 12) * T, y1 = (BM.y + vh + 12) * T, es = edges.filter(e => !e.gone && !e.cut && e.bb && e.bb[0] < x1 && e.bb[2] > x0 && e.bb[1] < y1 && e.bb[3] > y0), st = k > 3.5 ? 2 : 4, rings = nodes.filter(n => n.ring && n.arms.length && n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1), way = new Path2D();
    for (const e of es) { way.moveTo(X(e.x[0] / T), Y(e.y[0] / T)); for (let i = st; i < e.n; i += st) way.lineTo(X(e.x[i] / T), Y(e.y[i] / T)); way.lineTo(X(e.x[e.n] / T), Y(e.y[e.n] / T)); }
    for (const [r, o, col] of [[WALKW, RING + 32, '#424140'], [KERB, RING, '#686662']]) { x.strokeStyle = x.fillStyle = col; x.lineWidth = r * 2 / T * s; x.stroke(way); for (const n of rings) { x.beginPath(); x.arc(X(n.x / T), Y(n.y / T), o / T * s, 0, TAU); x.fill(); } }
    x.fillStyle = '#3a4230'; for (const n of rings) { x.beginPath(); x.arc(X(n.x / T), Y(n.y / T), ISLE / T * s, 0, TAU); x.fill(); }
    x.fillStyle = '#201e21'; x.strokeStyle = '#46424a'; x.lineWidth = Math.min(3, .5 * k); for (const b of buildings) if (b && b.y + b.h <= CITYH && b.x < BM.x + vw && b.x + b.w > BM.x && b.y < BM.y + vh && b.y + b.h > BM.y) { const l = x.lineWidth / 2; x.fillRect(X(b.x), Y(b.y), b.w * s, b.h * s); x.strokeRect(X(b.x) + l, Y(b.y) + l, b.w * s - l * 2, b.h * s - l * 2); }
    x.restore(); }
  img(lockC); wxMap(x, (a, b) => [X(a), Y(b)]);
  if (gps.pts.length) { x.beginPath(); for (const p of gps.pts) x.lineTo(X(p.x / T), Y(p.y / T)); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = 'rgba(20,10,24,.8)'; x.lineWidth = 11 * u; x.stroke(); x.strokeStyle = GPSC; x.lineWidth = 6 * u; x.stroke(); }
  x.textAlign = 'center'; for (const [n, i, q] of DISTRICTS) {
    const [a, b] = labAt(i, q, 3, 9), h = HOMES.findIndex(h => h.opens.includes(n)), shut = h > openTier(); x.font = F(30); x.fillStyle = shut ? 'rgba(243,234,212,.42)' : 'rgba(243,234,212,.75)'; x.fillText(n, X(a), Y(b));
    if (shut && n !== 'The Cut') { x.font = F(29, 700); x.fillStyle = 'rgba(255,122,104,.75)'; x.fillText(HOMES[h].name + ', ' + usd(HOMES[h].price), X(a), Y(b) + 34 * u); }
  }
  bmMarks(x, X, Y, u, F);
  x.globalCompositeOperation = 'destination-out'; for (const [d, a, b, e, f] of [[BM.x, 0, 0, 1, 0], [MW - vw - BM.x, W, 0, -1, 0], [BM.y, 0, 0, 0, 1], [CITYH - vh - BM.y, 0, H, 0, -1]]) { // it fades out on the sides where there's more to see
    const z = Math.min(1, d * s / 70); if (z <= .01) continue; const G = x.createLinearGradient(a, b, a + e * 70, b + f * 70); for (let i = 0; i <= 4; i++) G.addColorStop(i / 4, `rgba(0,0,0,${z * (1 - i / 4) ** 2})`); x.fillStyle = G; if (e) x.fillRect(e > 0 ? 0 : W - 70, 0, 70, H); else x.fillRect(0, f > 0 ? 0 : H - 70, W, 70);
  }
  x.globalCompositeOperation = 'source-over'; if (!deepAt(P)) { x.save(); x.translate(X(P.x / T), Y(P.y / T)); x.rotate(P.car ? P.car.a : P.a); x.scale(1.42 * u, 1.42 * u); x.fillStyle = '#fff'; x.strokeStyle = '#0d0c0e'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, -7); x.lineTo(-4, 0); x.lineTo(-8, 7); x.closePath(); x.stroke(); x.fill(); x.restore(); }
  const g = bmGoal(); $('mzin').disabled = g.k >= BM.top - .01; $('mzout').disabled = $('mzme').disabled = g.k === 1; if (deepAt(P)) $('mzme').disabled = true;
}
function bmMarks(x, X, Y, u, F) { // the round icons, and their names wherever there's room
  x.font = F(29, 700); const L = BM.m, used = L.map(m => [X(m.x / T) - 20 * u, Y(m.y / T) - 20 * u, 40 * u, 40 * u]), hits = r => used.reduce((n, q) => n + (r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && r[1] < q[1] + q[3] && q[1] < r[1] + r[3]), 0);
  for (const m of L) {
    const a = X(m.x / T), b = Y(m.y / T), on = BM.on && BM.on.l === m.l && BM.on.pal === m.pal, q = (on ? 23 : 18) * u, ic = mapIcon(m); x.fillStyle = on ? '#fff6e4' : '#0d0c0e'; x.beginPath(); x.arc(a, b, q + 3, 0, TAU); x.fill(); x.fillStyle = m.c; x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); x.fillStyle = '#17161a';
    if (ic === '$') { x.font = F(29, 800); x.fillText('$', a, b + 10 * u); x.font = F(29, 700); } else { x.save(); x.translate(a - q * .66, b - q * .66); x.scale(q * 1.32 / 24, q * 1.32 / 24); x.fill(iconP(ic), 'evenodd'); x.restore(); }
    const w = x.measureText(m.l).width / u, spots = [[0, -29], [0, 49], [w / 2 + 28, 10], [-w / 2 - 28, 10], [w / 2 + 18, -22], [-w / 2 - 18, -22], [w / 2 + 18, 42], [-w / 2 - 18, 42], [0, -60], [0, 82]]; if (m.low) spots.unshift(spots.splice(1, 1)[0]);
    const box = q => [a + (q[0] - w / 2) * u, b + (q[1] - 26) * u, w * u, 32 * u], at = spots.reduce((p, q) => hits(box(q)) < hits(box(p)) ? q : p); used.push(box(at)); x.lineWidth = 6 * u; x.lineJoin = 'round'; x.strokeStyle = 'rgba(10,9,12,.9)'; x.strokeText(m.l, a + at[0] * u, b + at[1] * u); x.fillStyle = '#f3ead4'; x.fillText(m.l, a + at[0] * u, b + at[1] * u);
  }
}

/* ---------- mouse and fingers ---------- */
{
  const c = $('bigmap'), I = BM.ids, two = () => { const [a, b] = [...I.values()]; return { d: Math.max(20, hyp(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }, hold = () => { const q = two(), [a, b] = bmTile(q.x, q.y); BM.pin = { d: q.d, k: BM.k, a, b }; };
  c.addEventListener('pointerdown', e => { if (e.button > 0) return; if (!I.size) BM.skip = 0; I.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch (x) { } if (I.size === 2) { BM.a = null; BM.skip = 1; hold(); } });
  c.addEventListener('pointermove', e => {
    const p = I.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (I.size === 1 && !BM.skip) { if (hyp(e.clientX - p.x0, e.clientY - p.y0) < (e.pointerType === 'mouse' ? 5 : 11)) return; BM.skip = 1; c.classList.add('drag'); } // a small wobble still counts as a click
    p.x = e.clientX; p.y = e.clientY; const r = c.getBoundingClientRect(); if (I.size === 1) { bmSet(bmFit(BM.k, BM.x - dx / r.width * MW / BM.k, BM.y - dy / r.height * CITYH / BM.k)); return; }
    if (I.size !== 2 || !BM.pin) return; const q = two(), [u, v] = bmPart(q.x, q.y), k = clamp(BM.pin.k * q.d / BM.pin.d, 1, BM.top); bmSet(bmFit(k, BM.pin.a - u * MW / k, BM.pin.b - v * CITYH / k));
  });
  const off = e => { if (!I.delete(e.pointerId)) return; if (I.size === 2) hold(); if (!I.size) c.classList.remove('drag'); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(k, off);
  c.parentNode.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1), [u, v] = bmPart(e.clientX, e.clientY); if (d) bmBy(Math.exp(-clamp(d, -240, 240) * (e.ctrlKey ? .01 : .0024)), clamp(u, 0, 1), clamp(v, 0, 1), 130); }, { passive: false });
  c.addEventListener('gesturestart', e => e.preventDefault()); // Safari's own pinch
  c.onclick = e => { // click a place to drive there, or anywhere else to drop a pin
    if (BM.skip) { BM.skip = 0; return; } const [a, b] = bmTile(e.clientX, e.clientY), x = a * T, y = b * T; gpsKeep(); const l = GPSTO(); let k = -1, bd = (TC.on && BM.k > 1.5 ? 22 : 15) / c.getBoundingClientRect().width * MW * T / BM.k; l.forEach((m, i) => { if (m && !m.pin) { const d = hyp(m.x - x, m.y - y); if (d < bd) { bd = d; k = i; } } });
    if (k >= 0) { gpsSet(k); snd.play('click'); drawPause(); return; }
    if (!isOpenAt(x, y)) { const q = $('p-go').querySelector('p'); if (q) q.textContent = 'That part of town isn’t open yet.'; snd.play('fail'); return; }
    myPin = { x, y }; gpsSet(GPSTO().findIndex(m => m && m.pin)); snd.play('click'); drawPause();
  };
  $('mzin').onclick = () => { snd.play('click'); bmBtn(1); }; $('mzout').onclick = () => { snd.play('click'); bmBtn(-1); }; $('mzme').onclick = () => { snd.play('click'); if (!deepAt(P)) bmTo(bmMid(bmGoal().k, P.x / T, P.y / T), 320); };
}
