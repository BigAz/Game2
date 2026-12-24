// REDLINE - upgrades for the cars you own. Each car keeps its own in the save: q.u = { eng, arm, tire, box }.
'use strict';
const lvl = (q, id) => (q.u && q.u[id]) || 0, trunkHas = q => CARS[q.t].trunk + lvl(q, 'box'), tuneBase = q => clamp(CARS[q.t].price, 1800, 900000), tuneCost = (q, t) => Math.round(tuneBase(q) * t.cost[lvl(q, t.id)] / 10) * 10, paintCost = q => Math.max(120, Math.round(tuneBase(q) * .03 / 10) * 10);
const tunedStats = q => { const k = CARS[q.t], e = lvl(q, 'eng'), t = lvl(q, 'tire'); return { acc: k.acc * (1 + .13 * e), max: k.max * (1 + .075 * e), turn: k.turn * (1 + .06 * t), hold: 1 + .3 * t, hp: k.hp * (1 + .4 * lvl(q, 'arm')) }; };
function tune(c) { // put your upgrades on the car in the street
  const q = myCar(); if (!c.mine || !q || c.type !== q.t) return; const s = tunedStats(q), f = c.max0 ? c.hp / c.max0 : 1; Object.assign(c, { acc: s.acc, max: s.max, turn: s.turn, hold: s.hold, max0: s.hp, hp: s.hp * f, col: q.c });
}
const retune = () => { for (const c of cars) if (c.mine && !c.boom) tune(c); };
const canTune = () => P.car && P.car.mine && !P.pass && (world.carlots.some(l => hyp(P.x - l.x, P.y - l.y) < 70) || (world.chop && hyp(P.x - world.chop.x, P.y - world.chop.y) < 60));
function tuneClick(a, b) {
  st.cars = st.cars.slice(); const q = st.cars[st.car] = { ...myCar(), u: { ...(myCar().u || {}) } };
  if (a === 'tu') { const t = TUNES.find(t => t.id === b), n = lvl(q, b); if (n >= t.cost.length || st.cash < tuneCost(q, t)) return; st.cash -= tuneCost(q, t); q.u[b] = n + 1; snd.play('win'); hooks.others('upgraded the car: ' + t.name.toLowerCase() + '.'); if (b === 'eng') louNews('engine'); } else { if (st.cash < paintCost(q)) return; st.cash -= paintCost(q); q.c = PAINTS[+b]; snd.play('up'); hooks.others('painted the car.'); }
  if (P.car && P.car.mine && a === 'tu' && b === 'arm') P.car.hp = P.car.max0; retune();
}
