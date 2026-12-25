// REDLINE - lightning. The flash comes first, and the thunder follows after as long as it would take to reach you.
// Only where it's raining hard. Online the host picks when, so all of you see the same one.
'use strict';
const SKY = { t: 24, k: 0, q: [], cut: null }; // k = how lit up the city is right now, 0 to 1. cut = where a close one knocked the street lights out
function strike(d, seed) { // d: 0 is right on top of you, 1 is miles away
  if (titleish() || mood.wet < .35 || deepAt(ME)) return; const r = n => h2(seed, n, 7); SKY.q.push({ t: 0, d, seed, boom: 0, on: [0, .09 + r(3) * .07, .24 + r(4) * .16], amp: [1, .55 + r(5) * .3, .85 * (r(6) > .35 ? 1 : 0)] });
  if (d < .24) SKY.cut = { x: cam.x + (r(1) - .5) * 700, y: cam.y + (r(2) - .5) * 460, t: 2.6 };
}
function skyTick(dt) {
  if (!guest() && !titleish() && (SKY.t -= dt) <= 0) { const big = wxA('storm') > .5; SKY.t = big ? 5 + R() * 10 : 15 + R() * 34; const d = R() < (big ? .36 : .22) ? R() * .22 : .25 + R() * .75, s = R() * 1e6 | 0; NET.all('lg', d, s); strike(d, s); if (big && d < .24) wxZap(); }
  let k = 0; for (const q of SKY.q) { q.t += dt; if (!q.boom && q.t > .1 + q.d * 3.4) { q.boom = 1; snd.thunder(q.d); if (q.d < .24) cam.shake = Math.max(cam.shake, 3.4 - q.d * 8); } let v = 0; if (OPT.flash) q.on.forEach((t0, i) => { const u = q.t - t0; if (u >= 0) v = Math.max(v, q.amp[i] * Math.exp(-u / (i === 2 ? .2 : .075))); }); else v = .3 * Math.max(0, 1 - Math.abs(q.t - .45) / .45); q.v = v; k = Math.max(k, v * (1 - q.d * .55)); }
  SKY.q = SKY.q.filter(q => q.t < 6); SKY.k = k; if (SKY.cut && (SKY.cut.t -= dt) <= 0) SKY.cut = null;
}
const lampCut = l => WX.out && wxOut(l.x, l.y) || SKY.cut && hyp(l.x - SKY.cut.x, l.y - SKY.cut.y) < 430 && (SKY.cut.t > 1.5 || Math.sin(blink * 41 + l.x) > -.2); // out for a second, then they flicker back on
function drawBolt() { // the whole city lights up for a blink
  const lit = SKY.k * (1 - indoor * .8); if (lit > .02) { g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(186,206,255,${.2 * lit})`; g.fillRect(0, 0, view.w, view.h); g.globalCompositeOperation = 'source-over'; }
}
