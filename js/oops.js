// REDLINE - when something breaks. One bad person, car or sign is never allowed to stop the game or the picture.
'use strict';
const OOPS = { n: 0, l: {}, bad: 0, lost: 0, good: null };
function oops(w, e) { // remember what went wrong, so it can be fixed
  OOPS.n++; const k = w + ': ' + String(e && e.message || e).slice(0, 140), q = OOPS.l[k]; if (q) { q.n++; if (q.n % 500 === 0) oopsKeep(); return; } if (Object.keys(OOPS.l).length > 24) return;
  OOPS.l[k] = { n: 1, at: String(e && e.stack || '').split('\n').map(s => { const m = /(\w+)\.js[^:]*:(\d+)/.exec(s); return m ? m[1] + ' ' + m[2] : ''; }).filter(Boolean).slice(0, 4).join(', ') }; console.error('Redline, ' + w, e); oopsKeep();
}
const oopsKeep = () => { try { localStorage.setItem('redline-oops', JSON.stringify({ b: typeof BUILD === 'undefined' ? 0 : BUILD, l: OOPS.l })); } catch (e) { } },
  oopsText = () => Object.entries(OOPS.l).map(([k, q]) => `${k} (${q.at}) x${q.n}`).join('\n');
function safe(w, f, bad) { try { return f(); } catch (e) { oops(w, e); if (bad) try { bad(e); } catch (x) { } } }
const strikeOut = o => { if (o && o !== P && !o.player && (o.oops = (o.oops || 0) + 1) > 3) o.gone = 1; }; // three strikes and it leaves the city

/* ---------- numbers that went bad ---------- */
const okNum = (...l) => l.every(Number.isFinite);
function mendCar(c) { // back where you last were if it's yours, gone if it isn't
  if (Number.isFinite(c.x + c.y + c.a + c.vx + c.vy)) return false; const L = OOPS.good; oops('lost car', c.type + ' ' + (c.ai || (c === ME.car ? 'yours' : 'parked'))); c.vx = c.vy = c.f = c.steer = c.thr = c.st = 0; if (!Number.isFinite(c.a)) c.a = 0; if ((c === ME.car || c.mine) && L) { c.x = L.x; c.y = L.y; } else if (!Number.isFinite(c.x + c.y)) { c.x = c.y = 0; c.gone = 1; } return true;
}
function checkUp() { // after every step: nobody is allowed to be nowhere
  const L = OOPS.good; for (const c of cars) mendCar(c);
  for (const p of people) if (!Number.isFinite(p.x + p.y + p.a)) { oops('lost person', p.kind + ' ' + (p.ev || p.role || '')); p.x = p.y = p.a = 0; p.gone = 1; }
  if (ME.gun !== 'fists' && !gunOf(ME.gun)) { oops('lost gun', ME.gun); st.carry = st.carry.filter(gunOf); ME.gun = 'fists'; }
  if (!Number.isFinite(ME.x + ME.y) && L) { oops('lost you', ME.car ? ME.car.type : 'on foot'); ME.x = L.x; ME.y = L.y; } for (const k of ['vx', 'vy', 'a', 'w', 'ma', 'ad', 'md']) if (ME[k] !== undefined && !Number.isFinite(ME[k])) { oops('bad ' + k, 'you'); ME[k] = k === 'ad' || k === 'md' ? 100 : 0; }
  if (Number.isFinite(ME.x + ME.y) && !ME.dead) OOPS.good = { x: ME.x, y: ME.y };
}
