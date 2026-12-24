// REDLINE - who the police want. Playing alone there's one case: yours. Online each player has their own, and
// you only share one if you were in on the same crime: in the same car, in the building being robbed, or right there.
'use strict';
let cur = null, held = null; // the case the heat numbers belong to right now, and one a cop is holding on to
const CASE = () => ({ heat: 0, heatGoal: 0, respond: 0, onWay: 0, unseen: false, lastSeen: 99, lost: { x: 0, y: 0 }, lk: { x: 0, y: 0 }, mark: null, force: 0, lastLevel: 0, rammer: null, ramT: 6, blockT: 6, calmT: 0, huntT: 0, copT: 0, cT: 0, fT: 0, cTurn: false, foot: new Int16Array(FW * FW).fill(-1), fx: 0, fy: 0, carF: new Int16Array(CW * CH).fill(-1), carG: new Int16Array(CW * CH).fill(-1) });
function putAway(c) { c.heat = heat; c.heatGoal = heatGoal; c.respond = respond; c.onWay = onWay; c.unseen = unseen; c.lastSeen = lastSeen; c.lost = lost; c.lk = lk; c.mark = mark; c.force = force; c.lastLevel = lastLevel; c.rammer = rammer; c.ramT = ramT; c.blockT = blockT; c.calmT = calmT; c.huntT = huntT; c.copT = copT; c.cT = cT; c.fT = fT; c.cTurn = cTurn; c.foot = foot; c.fx = fx; c.fy = fy; c.carF = carF; c.carG = carG; }
function takeOut(c) { heat = c.heat; heatGoal = c.heatGoal; respond = c.respond; onWay = c.onWay; unseen = c.unseen; lastSeen = c.lastSeen; lost = c.lost; lk = c.lk; mark = c.mark; force = c.force; lastLevel = c.lastLevel; rammer = c.rammer; ramT = c.ramT; blockT = c.blockT; calmT = c.calmT; huntT = c.huntT; copT = c.copT; cT = c.cT; fT = c.fT; cTurn = c.cTurn; foot = c.foot; fx = c.fx; fy = c.fy; carF = c.carF; carG = c.carG; }
const root = c => { while (c && c.to) c = c.to; return c; }; // two cases that became one
function openCase(c) { c = root(c); if (!c || c === cur) return; if (cur) putAway(cur); takeOut(c); cur = c; }
function asCase(q, c, f) { // run a rule as if this player was "you", with the police numbers that go with it
  const o = P, h = held; P = q; held = c; openCase(c || q.cs); try { return f(); } finally { P = o; held = h; openCase(held || P.cs); }
}
const split = () => !!MATE && !!cur, ours = o => !cur || root(o.cs) === cur, inOn = q => !cur || root(q.cs) === cur; // ours: this cop belongs to the open case
const heatOf = c => c === cur ? heat : c ? c.heat : 0, others = () => ALL.filter(q => q !== P), sharing = q => { const c = root(q.cs); return ALL.filter(o => o !== q && root(o.cs) === c); }; // sharing: who else is wanted for the same thing
function eachCase(f) { // once for every manhunt that's going on
  if (!split()) return f(); for (const q of MATES) if (heatOf(root(q.cs)) <= 0 && sharing(q).length) leaveCase(q); // it's over, so the next crime counts for whoever does it
  const done = new Set(); for (const q of ALL) { const c = root(q.cs); if (done.has(c)) continue; done.add(c); asCase(q, c, f); }
}
function joinCase(q, c, quiet) { // turns out this player was in on it
  c = root(c); if (!split() || q.dead || !c || root(q.cs) === c) return; const o = root(q.cs); putAway(cur); const was = c.heat;
  if (o.heat > 0) { if (!o.unseen) c.unseen = false; c.respond = Math.min(c.respond, o.respond); } c.heat = Math.max(c.heat, o.heat); c.heatGoal = Math.max(c.heatGoal, o.heatGoal); c.force = c.force || o.force ? 1 : 0; c.lastSeen = Math.min(c.lastSeen, o.lastSeen); if (!was && o.heat > 0) { c.lost = o.lost; c.lk = o.lk; c.mark = o.mark; }
  for (const l of [cars, people]) for (const k of l) if (root(k.cs) === o) k.cs = c; o.to = c; q.cs = c; q.seenT = time; if (cur === o) cur = c; takeOut(cur);
  if (c.heat > 0) as(q, () => { quiet || hooks.toast('You were in on it. The cops want you too.'); snd.play('up'); }); hooks.changed();
}
function leaveCase(q) { // they're off the hook, whatever the others are doing
  if (!split()) return; const c = root(q.cs), o = sharing(q)[0]; if (!o) { asCase(q, null, forget); return; }
  if (cur === c) { if (mark === q) mark = o; } else if (c.mark === q) c.mark = o; for (const l of [people, buildings]) for (const k of l) if (k && k.who === q) k.who = o;
  newCase(q); q.cs.calmT = time + 45; openCase(held || P.cs); hooks.changed();
}
const newCase = q => { q.cs = CASE(); q.cs.mark = q; };
function rope(riding) { // who's with you when it happens. Being seen with someone only counts if you're in the same car
  if (!split()) return; const b = bAt(P.x, P.y); for (const o of others()) { if (o.dead || root(o.cs) === cur) continue;
    if ((o.car && o.car === P.car) || !riding && (b && bAt(o.x, o.y) === b && !buildings[b].home) || !riding && !o.car && !P.car && hyp(o.x - P.x, o.y - P.y) < 130) joinCase(o, cur); }
}
function slipAway() { // the cops went after one of you and haven't seen the other for a while
  if (!split() || heat <= 0 || holding()) return; const l = ALL.filter(q => root(q.cs) === cur); if (l.length < 2) return; for (const q of l) if (q !== mark && !q.dead && time - (q.seenT || 0) > 15 && hyp(q.x - mark.x, q.y - mark.y) > 900) { const n = nameOf(mark); leaveCase(q); as(q, () => hooks.toast('You slipped away. They’re still after ' + n + '.')); return; }
}
function suspects(o) { // who this cop or cop car is after
  const c = root(o.cs), l = duo().filter(q => !q.dead && root(q.cs) === c); if (heatOf(c) > 0 && l.length) return l;
  for (const q of duo()) if (!q.dead && heatOf(root(q.cs)) > 0 && hyp(q.x - o.x, q.y - o.y) < 700) { o.cs = root(q.cs); return [q]; } return [];
}
const culprit = o => o.who && ALL.includes(o.who) && !o.who.dead ? o.who : P;
function twoCases() { for (const q of ALL) newCase(q); putAway(ME.cs); cur = ME.cs; held = null; for (const l of [cars, people]) for (const k of l) k.cs = cur; }
function oneCase() { // back to playing alone
  if (!cur) return; P = ME; held = null; openCase(ME.cs); mark = ME; for (const l of [cars, people, buildings]) for (const k of l) if (k) { k.cs = null; if (k.who) k.who = ME; } cur = null; ME.cs = null;
}
