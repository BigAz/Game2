// REDLINE - melee weapons and gun mods.
'use strict';
const meleeOf = id => MELEE.find(m => m.id === id) || MELEE[0], ownMelee = m => !m.price && m.id !== 'crowbar' || !!st.tools[m.id], meleeNow = () => { const m = meleeOf(st.mel); return ownMelee(m) ? m : MELEE[0]; };
const fistGuns = {}, fistGun = () => { const m = meleeNow(); const w = m.id === 'hands' && st.tools.belt, k = m.id + (w ? '+' : ''); return fistGuns[k] || (fistGuns[k] = { ...GUNS[0], ...m, ...(w ? { dmg: Math.round((m.dmg || GUNS[0].dmg) * 1.6) } : {}), id: 'fists', melee: 1, turn: m.id === 'sledge' ? 4.5 : 7 }); };
function nextMelee() { const l = MELEE.filter(ownMelee); if (l.length < 2) return; st.mel = l[(l.findIndex(m => m.id === meleeNow().id) + 1) % l.length].id; snd.play('click'); hooks.toast(meleeNow().name); }

/* ---------- mods ---------- */
const modsOf = id => (st.mods && st.mods[id]) || [], modCost = (g, m) => Math.max(m.min, Math.round(Math.min(g.price, 160000) * m.k / 10) * 10), modCache = new Map();
function modGun(id) { // the gun with everything you bolted onto it
  const l = modsOf(id), g = gunOf(id); if (!l.length) return g; const key = id + l.join(); let q = modCache.get(key); if (q) return q; q = { ...g }; const has = m => l.includes(m);
  if (has('sup')) { q.quiet = 1; q.sup = 1; q.len += 5; q.snd = 'pip'; } if (has('sight')) { q.spread *= .5; q.far = (q.far || 1) * 1.15; q.turn *= 1.08; q.dot = 1; } if (has('mag')) q.mag = Math.round(q.mag * 1.5); if (has('grip')) { q.kick *= .5; q.turn *= 1.16; q.reload *= .78; } if (has('ap')) { q.dmg *= 1.25; q.ap = 1; }
  modCache.set(key, q); return q;
}
function swing(g) { // one hit with whatever is in your hand
  P.cool = g.rate; P.swing = 1; snd.play('swing'); const hx = P.x + Math.cos(P.a) * g.reach, hy = P.y + Math.sin(P.a) * g.reach; let hit = 0;
  for (const p of people) if (!p.dead && p.kind !== 'pal' && p.kind !== 'ally' && hyp(p.x - hx, p.y - hy) < g.r) { const quiet = (p.kind === 'guard' || (p.kind === 'gang' && p.role !== 'boss' && (buildings[p.b] || {}).den)) && !p.mad; hurt(p, quiet ? 999 : g.dmg, P.a, 1, g.stun ? { s: g.stun } : 0); hit = 1; if (!g.sweep) break; }
  if (hit) { snd.play('thud'); if (!g.quiet) noise(P.x, P.y, 70); }
  for (const r of [8, 16, g.reach + 6]) { const x = P.x + Math.cos(P.a) * r, y = P.y + Math.sin(P.a) * r; if (tileAt(x, y) === S.GLASS) { breakGlass(idx(x / T | 0, y / T | 0), P.a); break; } }
}
function fireGun(g) { // one pull of the trigger, or one round of a burst
  st.mags[g.id]--; P.flash = g.quiet ? .015 : .05; for (let k = 0; k < (g.pellets || 1); k++) shoot(P, P.a + (R() - .5) * 2 * g.spread * (P.aim ? .6 : 1), g, g.dmg, 0); P.w += (R() - .5) * g.kick * .5; cam.shake = Math.max(cam.shake, g.kick * (g.quiet ? .4 : .7)); snd.play(gunSound(g)); if (!g.bow) part(P.x + Math.cos(P.a) * 9, P.y + Math.sin(P.a) * 9, 1, { v: 70, a: P.a + Math.PI / 2, arc: .7, c: '#c9a04a', r: 1.2, life: .5, k: 1 });
  noise(P.x, P.y, g.quiet ? 75 : 380); if (patrolSees(g.quiet ? 150 : 340)) crime(24); else if (people.some(p => !p.dead && p.kind === 'cop' && seen(p))) crime(4); if (heat > 0 && copEyes()) goDeadly('You opened fire. They’re shooting back.'); const b = inB(); if (b && !b.tower && !b.home && !g.quiet) b_hot(b);
}
function burstTick(dt, g) { if (!(P.bq > 0)) return; if ((P.bt -= dt) > 0) return; if (st.mags[g.id] > 0 && g.burst) fireGun(g); P.bq--; P.bt = .07; }
