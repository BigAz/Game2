// REDLINE - stash bags, car trunks and how many guns you can carry.
// Loot goes in a bag, not your pocket. A bag is worth nothing until the pawn shop buys it.
'use strict';
const BAGMAX = 6;   // how much fits in one bag
const BAGS = 2;     // how many bags you can carry; the second one takes a hand
const HANDGUNS = 2, LONGGUNS = 2; // what you can carry on you; the rest stays in your trunk or a locker

const bagFill = b => b.items.reduce((s, i) => s + i.w, 0), bagWorth = b => b.items.reduce((s, i) => s + i.v, 0), worth = l => l.reduce((s, b) => s + bagWorth(b), 0);
const bagText = b => { const n = {}; for (const i of b.items) n[i.n] = (n[i.n] || 0) + 1; const l = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => v > 1 ? v + ' × ' + k : k); return l.slice(0, 4).join(', ') + (l.length > 4 ? ' and more' : ''); };
const trunkOf = c => c.mine ? st.trunk : (c.trunk = c.trunk || []), trunkCap = c => c.mine ? trunkHas(myCar()) : c.swap ? 12 : CARS[c.type].trunk; // the second car on a job is cleared out in the back, so it holds more than any truck
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

/* ---------- guns on you ---------- */
const isLong = g => !g.melee && !g.hand;
const carried = () => GUNS.filter(g => g.melee || st.carry.includes(g.id));
const canCarry = id => { const l = isLong(gunOf(id)); return st.carry.filter(q => isLong(gunOf(q)) === l).length < (l ? LONGGUNS : HANDGUNS); };
function gainGun(id) { st.guns[id] = 1; if (st.carry.includes(id)) return true; if (!canCarry(id)) return false; st.carry.push(id); return true; }
function stowGun(id) { st.carry = st.carry.filter(q => q !== id); if (P.gun === id) { P.gun = 'fists'; P.reload = 0; } }
const handsFull = () => st.bags.length > 1;

/* ---------- filling, dropping, stowing ---------- */
function addLoot(it) {
  let b = st.bags.find(q => bagFill(q) + it.w <= BAGMAX + .01);
  if (!b) {
    if (st.bags.length >= BAGS) { hooks.toast(live() && lvAt(P) && spotsOf(lvAt(P).key, 'u').length ? 'Both bags are full. Send them down the chute.' : 'Both bags are full. Put them in a trunk.'); return false; }
    b = { items: [], id: Math.floor(R() * 2 ** 48).toString(36) }; st.bags.push(b);
    if (handsFull()) { hooks.toast('Second bag takes a hand. Pistols only until you stow it.'); if (isLong(G0())) { P.gun = carried().find(g => g.hand)?.id || 'fists'; P.reload = 0; } }
    if (!st.tips.bag) { st.tips.bag = 1; hooks.tip('Loot goes in a bag. Put bags in a trunk, then sell them at the pawn shop. Go down holding one and it stays where you fell. Hold G to throw one.'); }
  }
  b.items.push(it); kindTip(it); if (it.h && live()) { const k = 'b' + (ME.pid || 0); setRun({ [k]: (jobRun()[k] || 0) + it.v }); } return true; // who bagged how much tonight
}
function dropBag() { if (P.car || P.dead) return; const b = st.bags.pop(); if (!b) { hooks.toast('You’re not carrying a bag.'); return; } dropPick({ k: 'bag', bag: b, x: Math.round(P.x + Math.cos(P.a) * 16), y: Math.round(P.y + Math.sin(P.a) * 16), t: 900 }); snd.play('thud'); hooks.toast('Dropped a bag.'); hooks.changed(); }

/* ---------- throwing them: hold G, let go ---------- */
let chg = -1; const TAP = .17, power = () => clamp((chg - TAP) / .6, 0, 1), flying = k => k.dur && (k.f || 0) < k.dur;
const over = s => !s || s === S.FENCE || s === S.PROP || s === S.BROKEN || s === S.OPEN || s === S.ROCK, lands = s => !s || s === S.BROKEN || s === S.OPEN; // a bag clears fences and counters, not walls
function bagPath(x, y, a, pw) { // the whole flight, worked out when you let go. It bounces off walls
  let dx = Math.cos(a), dy = Math.sin(a), left = 55 + 215 * pw, run = 0, n = 0, ok = [x, y], okN = 1, okRun = 0; const pts = [[x, y]], free = (u, v) => over(tileAt(u, v)) && allow[idx(u / T | 0, v / T | 0)];
  while (left > 0) {
    const u = x + dx * 4, v = y + dy * 4; if (!free(u, v)) { if (++n > 4) break; const hx = !free(u, y), hy = !free(x, v); if (hx || !hy) dx = -dx; if (hy || !hx) dy = -dy; pts.push([x, y]); left = Math.min(left * .4, 50); continue; }
    x = u; y = v; left -= 4; run += 4; if (lands(tileAt(x, y))) { ok = [x, y]; okN = pts.length; okRun = run; }
  }
  pts.length = okN; pts.push(ok); return { pts, len: okRun };
}
function bagAt(k) { // where it is in the air, and how high
  const s = clamp((k.f || 0) / k.dur, 0, 1); let d = (1 - (1 - s) ** 1.4) * k.len, i = 1; for (; i < k.pts.length; i++) { const [a, b] = k.pts[i - 1], [c, e] = k.pts[i], l = hyp(c - a, e - b); if (d <= l || i === k.pts.length - 1) { const q = l ? Math.min(1, d / l) : 1; return { x: a + (c - a) * q, y: b + (e - b) * q, z: Math.sin(Math.PI * s) * k.h }; } d -= l; } return { x: k.x, y: k.y, z: 0 };
}
function throwBag(pw) {
  const b = st.bags.pop(); if (!b) return; const { pts, len } = bagPath(P.x, P.y, P.ma, pw), [x, y] = pts[pts.length - 1], r = n => Math.round(n * 10) / 10;
  dropPick({ k: 'bag', bag: b, x: r(x), y: r(y), t: 900, pts: pts.map(q => q.map(r)), len: r(len), dur: r(.18 + len / 330), h: 8 + 16 * pw, by: ME.pid || 0 }); P.swing = 1; snd.play('swing'); hooks.changed();
}
function letGo() { // G came up: a tap drops it, a hold throws it
  if (chg < 0) return; const c = chg, pw = power(); chg = -1; if (mode !== 'play' || P.car || P.dead) return; if (c < TAP) dropBag(); else throwBag(pw);
}
function bagsTick(dt) {
  if (chg >= 0) { if (mode !== 'play' || P.dead || P.car || !st.bags.length || !keys.g) chg = -1; else chg += dt; }
  const me = ME.pid || 0; for (const k of pickups) if (k.k === 'bag' && flying(k)) {
    k.f = (k.f || 0) + dt; const q = bagAt(k);
    if (k.by !== me && !ME.dead && !ME.car && st.bags.length < BAGS && hyp(q.x - ME.x, q.y - ME.y) < 17) { k.t = -1; st.bags.push(k.bag); NET.ev('px', k.id); if (handsFull() && isLong(G0())) ME.gun = 'fists'; snd.play('grab'); hooks.toast('Nice catch.'); NET.to(NET.pal(k.by), 'to', NET.myName() + ' caught it.'); hooks.changed(); continue; }
    if (flying(k)) continue; snd.play('thud', k.x, k.y); part(k.x, k.y, 6, { v: 45, c: '#8f8a7c', r: 1.6, life: .4, k: 2 }); if (k.by !== me) continue;
    for (const c of cars) { if (c.boom || c.fire || c.ai || hyp(c.vx, c.vy) > 25) continue; const l = c.L / 2; if (hyp(c.x - Math.cos(c.a) * l - k.x, c.y - Math.sin(c.a) * l - k.y) < 24 && trunkOf(c).length < trunkCap(c)) { k.t = -1; NET.ev('px', k.id); trunkOf(c).push(k.bag); NET.trunk(c); snd.play('door'); hooks.toast('Right in the trunk.'); break; } }
  }
}
function spillBags() { // you went down: they land around you, and anyone can pick them up
  const l = st.bags; st.bags = []; l.forEach((b, i) => { const a = P.a + 2 + i * 2.2; let x = P.x + Math.cos(a) * 15, y = P.y + Math.sin(a) * 15; if (!lands(tileAt(x, y))) { x = P.x; y = P.y; } dropPick({ k: 'bag', bag: b, x: Math.round(x), y: Math.round(y), t: 900, lost: 1 }); });
}
function drawBag(k) {
  const q = flying(k) ? bagAt(k) : { x: k.x, y: k.y, z: 0 }, s = 1 + q.z * .018, x = q.x, y = q.y - q.z; g.fillStyle = `rgba(0,0,0,${.4 - q.z * .008})`; rr(g, x - 9 + q.z * .3, q.y - 4 + q.z * .3, 21, 12, 4); g.fill(); g.save(); g.translate(x, y); if (q.z) g.rotate((k.f || 0) * 7); g.scale(s, s);
  g.fillStyle = '#3b4034'; rr(g, -11, -6, 21, 12, 4); g.fill(); g.fillStyle = '#4b5142'; g.fillRect(-7, -4.6, 13, 1.6); g.strokeStyle = `rgba(243,234,212,${q.z ? .8 : .45 + Math.sin(blink * 4) * .25})`; g.lineWidth = 1.2; rr(g, -11, -6, 21, 12, 4); g.stroke(); g.restore();
}
function drawThrow() { // where it's going to land
  if (chg < TAP || P.car || P.dead) return; const { pts, len } = bagPath(P.x, P.y, P.ma, power()), [x, y] = pts[pts.length - 1], k = { pts, len, dur: 1, h: 8 + 16 * power() }; g.fillStyle = 'rgba(255,225,74,.9)'; for (let i = 1; i < 14; i++) { k.f = i / 14; const q = bagAt(k); g.beginPath(); g.arc(q.x, q.y - q.z, 1.5, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,225,74,.9)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, 11, 8, 0, 0, TAU); g.stroke();
}

function nearTrunk() { // you have to stand behind the car
  if (P.car) return null; for (const c of cars) { if (c.boom || c.fire || c.ai || hyp(c.vx, c.vy) > 25) continue; const r = c.L / 2 + 7; if (hyp(c.x - Math.cos(c.a) * r - P.x, c.y - Math.sin(c.a) * r - P.y) < 17) return c; } return null;
}
function trunkAct() {
  for (const k of pickups) if (k.k === 'bag' && !flying(k) && hyp(k.x - P.x, k.y - P.y) < 24) return { k: 'bag', o: k, x: k.x, y: k.y, label: st.bags.length >= BAGS ? 'Your hands are full' : 'Pick up bag, $' + bagWorth(k.bag), hold: st.bags.length >= BAGS ? 0 : .3 };
  const c = nearTrunk(); if (!c) return null; const t = trunkOf(c), room = trunkCap(c) - t.length;
  if (st.bags.length && room > 0) return { k: 'stow', c, x: c.x, y: c.y, label: 'Put ' + (st.bags.length > 1 ? 'bags' : 'bag') + ' in trunk, ' + t.length + ' of ' + trunkCap(c) + ' full', hold: .5 };
  if (st.bags.length || t.length || c.mine) return { k: 'trunk', c, x: c.x, y: c.y, label: st.bags.length ? 'Trunk is full. Open it' : 'Open trunk', hold: 0 };
  return null;
}
function stowBags(c) { const t = trunkOf(c); let n = 0; while (st.bags.length && t.length < trunkCap(c)) { t.push(st.bags.shift()); n++; } NET.trunk(c); snd.play('door'); hooks.toast(plural(n, 'bag') + ' in the trunk.' + (c.mine ? '' : ' Don’t lose this car.')); if (c.mine) hooks.others('put ' + plural(n, 'bag') + ' in the trunk.'); hooks.changed(); }

/* ---------- selling ---------- */
const nearCars = () => cars.filter(c => !c.boom && (c === P.car || hyp(c.x - P.x, c.y - P.y) < 150) && trunkOf(c).length);
const hunted = () => heat > 0;
const sellable = () => [...st.bags, ...nearCars().flatMap(trunkOf)];

/* ---------- older saves ---------- */
function fixSave(s) {
  if (!s.fit || !s.fit.own) s.fit = newFit();
  s.mods = s.mods || {}; s.mel = s.mel || (s.tools && s.tools.crowbar ? 'crowbar' : 'hands'); s.job = s.job || {}; s.dens = s.dens || {}; if (!s.did) { s.did = {}; if (s.job.s === 'done') s.did[s.job.id || 'jewel'] = { n: s.job.n || 1, cool: s.job.cool || 0 }; } if (['case', 'gear', 'plan'].includes(s.job.s) || s.job.s && s.job.s !== 'done' && !s.job.p) { const g = s.gear || {}, was = s.job.s, id = s.job.id || 'jewel'; s.job = { id, s: 'prep', f: was === 'case' ? s.job.f || {} : {}, p: { ...(was === 'case' ? {} : { case: 1 }), ...(id === 'laundry' && g.picks ? { picks: 1 } : {}) }, way: id === 'laundry' ? 'quiet' : s.job.way || 'loud', c: 0, cg: 0, run: null }; if (s.job.p.case && s.job.p.picks) s.job.s = 'ready'; } if (s.job.s === 'live') s.job = { ...s.job, s: 'ready', run: null }; delete s.job.cp;
  s.race = s.race || { w: 0, sl: 0, d: 0, n: 0, at: 0, j: 0 }; s.hunt = s.hunt || null; s.kits = s.kits || {}; s.tale = { ...NEWTALE(), ...s.tale }; s.seed = s.seed || 1 + (Math.random() * 1e9 | 0); s.lay = s.lay || [];
  if (!s.carry) { s.carry = []; for (const g of GUNS) if (!g.melee && s.guns && s.guns[g.id]) { const l = isLong(g); if (s.carry.filter(q => isLong(gunOf(q)) === l).length < 2) s.carry.push(g.id); } }
  if (s.bag && s.bag.length) { s.bags = [{ items: s.bag.slice(0, BAGMAX) }]; } delete s.bag; s.bags = s.bags || []; s.trunk = s.trunk || []; s.stash = s.stash || { cash: 0, bags: [] }; s.tips = s.tips || {};
  if (s.tools) for (const [k, v] of [['bag2', 500], ['bag3', 2200]]) if (s.tools[k]) { s.cash += v; delete s.tools[k]; } // bag upgrades are gone, so you get the money back
  if (s.map === 3) { const to = [0, 1, 2, 3, 5, 12], l = s.lay || [], n = []; l.forEach((v, i) => { if (v !== null && v !== undefined) n[to[i]] = v; }); s.lay = n; s.hm = to[s.hm] || 0; s.map = 4; s.grew = 1; } // the city got a lot bigger, and the homes moved around
  if (s.map !== 4) { delete s.job; delete s.home; delete s.key; s.hm = 0; s.guns = { fists: 1, pistol: 1, ...s.guns }; if (!s.carry.length) s.carry = ['pistol']; s.ammo = { pistol: 36, ...s.ammo }; s.trunk = s.trunk.slice(0, 3); s.map = 4; } s.crew = s.crew || []; s.paid = s.paid || {}; s.gear = s.gear || {}; if (!s.pock) { s.pock = {}; for (const q of BLACK) if (!q.keep && s.gear[q.id]) { s.pock[q.id] = 5; delete s.gear[q.id]; } if (s.gear.cloner) { s.pock.cracker = 5; delete s.gear.cloner; } } /* black market things used to last forever. Now they work one time, so you get five of each one you had */ if (s.mate && s.mate.cash === undefined) { s.stash.cash += s.cash; s.cash = s.mate.cash = 0; s.moved = 1; } /* online saves from when all the money was shared: it goes in the safe */ delete s.x; delete s.y; return s; // from the old story version: keep your money, guns and bags, start at the garage
}
