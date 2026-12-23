// REDLINE - upgrades for the cars you own. Each car keeps its own in the save: q.u = { eng, arm, tire, box }.
'use strict';
const lvl = (q, id) => (q.u && q.u[id]) || 0, trunkHas = q => CARS[q.t].trunk + lvl(q, 'box'), tuneBase = q => Math.max(1800, CARS[q.t].price), tuneCost = (q, t) => Math.round(tuneBase(q) * t.cost[lvl(q, t.id)] / 10) * 10, paintCost = q => Math.max(120, Math.round(tuneBase(q) * .03 / 10) * 10);
const tunedStats = q => { const k = CARS[q.t], e = lvl(q, 'eng'), t = lvl(q, 'tire'); return { acc: k.acc * (1 + .13 * e), max: k.max * (1 + .075 * e), turn: k.turn * (1 + .06 * t), hold: 1 + .3 * t, hp: k.hp * (1 + .4 * lvl(q, 'arm')) }; };
function tune(c) { // put your upgrades on the car in the street
  const q = myCar(); if (!c.mine || !q || c.type !== q.t) return; const s = tunedStats(q), f = c.max0 ? c.hp / c.max0 : 1; Object.assign(c, { acc: s.acc, max: s.max, turn: s.turn, hold: s.hold, max0: s.hp, hp: s.hp * f, col: q.c });
}
const retune = () => { for (const c of cars) if (c.mine && !c.boom) tune(c); };
const canTune = () => P.car && P.car.mine && !P.pass && (hyp(P.x - world.used.x, P.y - world.used.y) < 70 || hyp(P.x - world.apex.x, P.y - world.apex.y) < 70 || (world.chop && hyp(P.x - world.chop.x, P.y - world.chop.y) < 60));
function tuneRows(line, btn, head, done, pic) {
  const q = myCar(), dots = (n, m) => '●'.repeat(n) + '○'.repeat(m - n);
  for (const t of TUNES) { const n = lvl(q, t.id), m = t.cost.length; line(t.name + '  ' + dots(n, m), t.text, n >= m ? done('Maxed out') : btn('tu:' + t.id, usd(tuneCost(q, t)), st.cash < tuneCost(q, t))); }
  head('Paint, ' + usd(paintCost(q))); line('Color', '', PAINTS.map((c, i) => `<button class="sw" data-buy="tp:${i}" style="background:${c}" aria-label="Paint ${i + 1}" ${st.cash < paintCost(q) || q.c === c ? 'disabled' : ''}></button>`).join(''), { pic });
}
function tuneClick(a, b) {
  st.cars = st.cars.slice(); const q = st.cars[st.car] = { ...myCar(), u: { ...(myCar().u || {}) } };
  if (a === 'tu') { const t = TUNES.find(t => t.id === b), n = lvl(q, b); if (n >= t.cost.length || st.cash < tuneCost(q, t)) return; st.cash -= tuneCost(q, t); q.u[b] = n + 1; snd.play('win'); if (b === 'eng') louNews('engine'); } else { if (st.cash < paintCost(q)) return; st.cash -= paintCost(q); q.c = PAINTS[+b]; snd.play('up'); }
  if (P.car && P.car.mine && a === 'tu' && b === 'arm') P.car.hp = P.car.max0; retune();
}
