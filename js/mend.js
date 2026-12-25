// REDLINE - keeps the picture going, whatever happens. The other half of oops.js, loaded last.
'use strict';
function camFix() { // the camera adds up its own numbers, so a single bad one would stay bad for good
  if (!Number.isFinite(mouse.x + mouse.y)) { mouse.x = view.w / 2; mouse.y = view.h / 2; } if (okNum(cam.x, cam.y, cam.z, cam.shake) && cam.z > .15 && cam.z < 40) return;
  oops('camera', [cam.x, cam.y, cam.z, cam.shake].join()); if (!(cam.z > .15 && cam.z < 40)) cam.z = 2.3 * (view.s || 1); if (!Number.isFinite(cam.shake)) cam.shake = 0; if (!okNum(cam.x, cam.y)) { const q = okNum(P.x, P.y) ? P : OOPS.good || homeNow().spot; cam.x = q.x; cam.y = q.y; }
}

/* ---------- drawing ---------- */
function tidy(c) { for (let i = 0; i < 16; i++) c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.setLineDash([]); c.shadowBlur = 0; } // nothing left over from a frame that got cut short
for (const n of ['nearTick', 'moodTick', 'drawGround', 'drawSnow', 'drawSink', 'sight', 'drawObj', 'drawBars', 'drawTown', 'drawFun', 'drawHeist', 'drawDens', 'drawSafe', 'drawProp', 'drawBag', 'drawThrow', 'person', 'drawCar', 'carSnow', 'glowUnder', 'drawShot', 'drawStar', 'drawLines', 'drawFame', 'drawMoving', 'drawOver', 'drawRoofs', 'drawAir', 'drawBolt', 'drawNvg', 'shutterTick', 'hud', 'palTags', 'evBlip', 'deepMap', 'opMap', 'wxMap', 'roofSnow']) {
  const f = window[n]; if (typeof f !== 'function') { console.warn('no ' + n); continue; } window[n] = function (...a) { try { return f.apply(this, a); } catch (e) { oops('drawing, ' + n, e); for (let i = 0; i < 16; i++) g.restore(); strikeOut(n === 'person' ? a[1] : n === 'drawCar' ? a[0] : null); } }; // it skips that one thing and draws the rest
}
const drawAll = frame; frame = function (dt) {
  camFix(); for (const c of [g, roofX, darkX, lightX]) tidy(c); try { drawAll(dt); OOPS.bad = 0; } catch (e) {
    oops('frame', e); const n = ++OOPS.bad; if (n === 20) { parts = []; decals = []; bullets = []; floats.length = 0; chunks.clear(); } else if (n === 60) { people = people.filter(p => p.kind === 'pal'); cars = cars.filter(c => c.mine || ALL.some(q => q.car === c)); } else if (n === 120) pickups = pickups.filter(k => k.k === 'bag'); // still broken, so clear out whatever it could be
  }
};

/* ---------- when the browser drops the picture ---------- */
const BACK = 'redline-back'; // it happens when the computer runs low on graphics memory. The game goes on, but nothing it draws shows up. Loading again is the only way to get every picture back
function pictureLost() {
  if (OOPS.gone) return; let n = 0; try { const l = JSON.parse(sessionStorage.getItem(BACK) || '{}'), t = Date.now(); n = (l.ts || []).filter(q => t - q < 6e5).length; if (n > 2) { OOPS.gone = 1; hooks.toast('This computer is low on graphics memory. Close some tabs.'); return; } save(); sessionStorage.setItem(BACK, JSON.stringify({ slot: titleish() ? -1 : SLOT, ts: [...(l.ts || []), t].slice(-5) })); } catch (e) { return; }
  OOPS.gone = 1; oops('picture', 'lost it'); location.reload();
}
cv.addEventListener('contextrestored', () => setTimeout(pictureLost, 60)); setInterval(() => { if (document.hidden || !g.isContextLost) return; if (!g.isContextLost()) { OOPS.lost = 0; return; } if (++OOPS.lost > 1) pictureLost(); }, 1000);
function comeBack() { // right after that: straight back into the same game
  let l; try { l = JSON.parse(sessionStorage.getItem(BACK) || 'null'); if (!l || l.slot === undefined || l.slot === -1) return; sessionStorage.setItem(BACK, JSON.stringify({ ts: l.ts })); } catch (e) { return; }
  if (Date.now() - l.ts[l.ts.length - 1] > 90000) return; if (l.slot === 'online') { openOnline('Your browser ran out of graphics memory, so the game had to start over. Everything’s saved. Open the room again to keep playing.'); return; }
  const s = readSlot(l.slot); if (!s) return; SLOT = l.slot; begin(s); setMode('play'); hooks.toast('Your browser dropped the picture, so I loaded your game again.');
}
try { const l = JSON.parse(localStorage.getItem('redline-oops') || 'null'); if (l && l.b === BUILD) for (const k in l.l) OOPS.l[k] = l.l[k]; else localStorage.removeItem('redline-oops'); } catch (e) { }
setTimeout(comeBack, 0);
