// REDLINE - Gerald, and the crew you put together through him. They wait outside whatever place you live in.
'use strict';
const crewOf = id => CREW.find(q => q.id === id), geraldHere = () => st.hm >= 1;
let palSpots = [], palKey = '';
function findPalSpots() { // open ground next to where your car parks, clear of doors and of the car itself
  const h = homeNow().park, out = [], s0 = idx(h.x / T | 0, h.y / T | 0), seen = new Set([s0]), q = [s0], free = k => !solid[k] && !bmap[k] && ground[k] !== G.ROAD && ground[k] !== G.WATER && allow[k];
  for (let n = 0; n < q.length && q.length < 1500 && out.length < CREWMAX + 1; n++) {
    const k = q[n], x = (k % MW + .5) * T, y = ((k / MW | 0) + .5) * T, D = hyp(x - h.x, y - h.y);
    if (D > 50 && Math.abs(x - h.x) > 30 && [1, -1, MW, -MW, MW + 1, MW - 1, 1 - MW, -1 - MW].every(d => free(k + d)) && !doors.some(d => hyp(d.x - x, d.y - y) < 48) && !props.some(p => hyp(p.x - x, p.y - y) < 20) && (out.length ? hyp(out[0].x - x, out[0].y - y) < 80 : 1) && out.every(o => hyp(o.x - x, o.y - y) > 25)) out.push({ x, y });
    for (const d of [1, -1, MW, -MW]) if (!seen.has(k + d) && free(k + d)) { seen.add(k + d); q.push(k + d); }
  }
  return out;
}
const geraldAt = () => palSpots[0] || homeNow().park;
function palsTick() {
  if (!geraldHere() || titleish()) return; const key = st.hm + ':' + st.crew.join() + tale().out;
  if (key !== palKey) { palKey = key; palSpots = findPalSpots(); people = people.filter(p => p.kind !== 'pal' || p.buyer); }
  const g = geraldAt(), D = hyp(g.x - P.x, g.y - P.y); if (D > 1100) { if (people.some(p => p.kind === 'pal' && !p.buyer)) people = people.filter(p => p.kind !== 'pal' || p.buyer); return; } if (people.some(p => p.kind === 'pal' && !p.buyer)) return;
  const put = (i, o) => { const s = palSpots[i]; if (s) mkP('pal', s.x, s.y, { hx: s.x, hy: s.y, a: i ? Math.atan2(g.y - s.y, g.x - s.x) : Math.PI / 2, ...o }); };
  put(0, { name: 'Gerald', shirt: '#8a6a2a', cap: '#4b3728', hair: '#8c8478', skin: '#8d5a3c', boss: 1 }); if (tale().out) { const s = palSpots[st.crew.length + 1] || { x: g.x + 26, y: g.y + 8 }; palSpots[st.crew.length + 1] = s; put(st.crew.length + 1, { name: 'Tino', shirt: '#3f6a4a', hair: '#1d1714', skin: '#c99773' }); } st.crew.forEach((id, i) => { const c = crewOf(id); put(i + 1, { name: c.name, shirt: c.shirt, hair: c.hair || '#1d1714', cap: c.cap, hood: c.hood, skin: c.skin }); });
}
function palAI(p, dt, D) { // stand around, look at whoever is talking
  if (hyp(p.x - p.hx, p.y - p.hy) > 7) { move(p, p.hx, p.hy, 50, dt); return; } const g = p.buyer ? { x: p.x, y: p.y + 60 } : geraldAt(), a = D < 150 && !P.dead ? Math.atan2(P.y - p.y, P.x - p.x) : p.boss ? Math.PI / 2 + Math.sin(time * .4) * .8 : Math.atan2(g.y - p.y, g.x - p.x) + Math.sin(time * .5 + p.hx) * .4; p.a += clamp(angd(p.a, a), -3 * dt, 3 * dt);
}
function geraldAct() { if (!geraldHere()) return null; const p = people.find(p => p.boss); return p && hyp(p.x - P.x, p.y - P.y) < 34 ? payAct(p) || { k: 'gerald', x: p.x, y: p.y, label: st.met ? 'Talk to Gerald' : 'Meet Gerald', hold: 0 } : null; }
hooks.gerald = () => {
  if (hunted()) { hooks.toast('Gerald won’t talk with cops around. Lose them first.'); return; } if (st.met) { hooks.shop('crew'); return; }
  talkReset(); cardsAll(GERALD_MEET, () => { if (!st.met) hooks.others('met Gerald. He has work for all of you.'); st.met = 1; gpsHold = null; gpsPick = 0; gpsT = 0; save(); hooks.changed(); setMode('play'); hooks.shop('crew'); });
};
function crewClick(what, id) { // hire, bring along, or leave at home
  const c = crewOf(id); if (what === 'ch') { if (st.cash < c.price || st.paid[id]) return; st.cash -= c.price; st.paid[id] = 1; snd.play('win'); hooks.others('hired ' + c.name + '.'); if (st.crew.length < CREWMAX) st.crew.push(id); }
  else if (what === 'cb') { if (st.crew.length < CREWMAX && !st.crew.includes(id)) { st.crew.push(id); hooks.others('put ' + c.name + ' on the crew.'); } snd.play('click'); } else { if (st.crew.includes(id)) hooks.others('took ' + c.name + ' off the crew.'); st.crew = st.crew.filter(q => q !== id); snd.play('click'); }
}
