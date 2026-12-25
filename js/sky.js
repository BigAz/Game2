// REDLINE - lightning. The flash comes first, and the thunder follows after as long as it would take to reach you.
// Only where it's raining hard. Online the host picks when, so all of you see the same one.
'use strict';
const SKY = { t: 24, k: 0, q: [], cut: null }; // k = how lit up the city is right now, 0 to 1. cut = where a close one knocked the street lights out
function strike(d, seed) { // d: 0 is right on top of you, 1 is miles away
  if (titleish() || mood.wet < .35 || deepAt(ME)) return; const r = n => h2(seed, n, 7), b = d < .24 ? { a: r(1), y: .3 + r(2) * .45 } : null; SKY.q.push({ t: 0, d, seed, boom: 0, b, on: [0, .09 + r(3) * .07, .24 + r(4) * .16], amp: [1, .55 + r(5) * .3, .85 * (r(6) > .35 ? 1 : 0)] });
  if (d < .24) SKY.cut = { x: cam.x + (r(1) - .5) * 700, y: cam.y + (r(2) - .5) * 460, t: 2.6 };
}
function skyTick(dt) {
  if (!guest() && !titleish() && (SKY.t -= dt) <= 0) { const big = wxA('storm') > .5; SKY.t = big ? 5 + R() * 10 : 15 + R() * 34; const d = R() < (big ? .36 : .22) ? R() * .22 : .25 + R() * .75, s = R() * 1e6 | 0; NET.all('lg', d, s); strike(d, s); if (big && d < .24) wxZap(); }
  let k = 0; for (const q of SKY.q) { q.t += dt; if (!q.boom && q.t > .1 + q.d * 3.4) { q.boom = 1; snd.thunder(q.d); if (q.d < .24) cam.shake = Math.max(cam.shake, 3.4 - q.d * 8); } let v = 0; if (OPT.flash) q.on.forEach((t0, i) => { const u = q.t - t0; if (u >= 0) v = Math.max(v, q.amp[i] * Math.exp(-u / (i === 2 ? .2 : .075))); }); else v = .3 * Math.max(0, 1 - Math.abs(q.t - .45) / .45); q.v = v; k = Math.max(k, v * (1 - q.d * .55)); }
  SKY.q = SKY.q.filter(q => q.t < 6); SKY.k = k; if (SKY.cut && (SKY.cut.t -= dt) <= 0) SKY.cut = null;
}
const lampCut = l => WX.out && wxOut(l.x, l.y) || SKY.cut && hyp(l.x - SKY.cut.x, l.y - SKY.cut.y) < 430 && (SKY.cut.t > 1.5 || Math.sin(blink * 41 + l.x) > -.2); // out for a second, then they flicker back on
function drawBolt() { // on the screen, over everything: only for the close ones, and only for a blink
  const lit = SKY.k * (1 - indoor * .8); if (lit > .02) { g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(186,206,255,${.2 * lit})`; g.fillRect(0, 0, view.w, view.h); g.globalCompositeOperation = 'source-over'; }
  if (indoor > .5) return; for (const q of SKY.q) { if (!q.b || !(q.v > .12) || q.t > .7) continue; const r = n => h2(q.seed, n, 11), x1 = view.w * (.12 + q.b.a * .76), y1 = view.h * q.b.y, x0 = x1 + (r(0) - .5) * view.w * .3, n = 15, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lerp(x0, x1, t) + (r(i + 20) - .5) * 58 * Math.sin(t * Math.PI), lerp(-20, y1, t) + (r(i + 50) - .5) * 16]); }
    const line = (l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }, arms = [4, 7, 10].map((k, j) => { const o = [pts[k]], s = r(j + 80) > .5 ? 1 : -1; for (let i = 1; i < 6; i++) o.push([o[i - 1][0] + s * (9 + r(j * 9 + i + 90) * 26), o[i - 1][1] + 8 + r(j * 9 + i + 120) * 22]); return o; });
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = clamp(q.v * 1.2, 0, 1); for (const a of arms) { line(a, 7, 'rgba(90,120,255,.16)'); line(a, 1.5, 'rgba(210,222,255,.8)'); } line(pts, 26, 'rgba(80,110,255,.13)'); line(pts, 11, 'rgba(130,160,255,.28)'); line(pts, 3.4, '#f4f7ff'); g.globalAlpha *= .8; g.drawImage(GL.white, x1 - 110, y1 - 110, 220, 220); g.restore(); }
}
